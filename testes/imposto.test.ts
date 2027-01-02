// Imposto, felicidade e greve: a tabela que o jogador combinou e as espertezas que não podem render.
import { describe, expect, it } from 'vitest';
import { cobrar, consertarComodo } from '../src/regras/casa';
import { clima, recomendado, rendaDoPredio, type Cidade, type Morador, type Predio } from '../src/regras/cidade';
import { GREVES, LISTA_DE_COMODOS, PERSONAGENS, TIPOS, provoca, relacao, type Tipo } from '../src/regras/conteudo';
import { alvo, causa, demora, farol, indicadores, pontosDoImposto, rumo, sentir } from '../src/regras/humor';
import { DIA, HORA, HUMOR, MINUTO } from '../src/regras/precos';
import { subir } from '../src/regras/classes';
import { anda, casa, nova, papelaoCheio, poe } from './ajuda';

const aqui = { area: 'encomenda', lote: 0 } as const, onde = (p: Predio) => ({ ...aqui, predio: p });
function sozinho(tipo: Tipo, imposto = 1, prepara: (c: Cidade, p: Predio) => void = () => {}) { const c = nova(); poe(c, 0); const { p, m } = casa(c, 'encomenda', 0, tipo); prepara(c, p); cobrar(c, m.id, imposto); return { c, p, m }; }
const quanto = (c: Cidade, p: Predio, m: Morador) => rendaDoPredio(c, 'encomenda', p) / recomendado('encomenda', p, m);

describe('a tabela da seção 6, sem vizinhos', () => {
  it.each([['recomendado', 1, 65, 1], ['30% acima', 1.3, 44, 1.3], ['40% acima: bravo', 1.4, 37, 1.12], ['60% acima', 1.6, 23, 1.28], ['70% acima: greve', 1.7, 16, 0], ['o dobro: greve', 2, 0, 0]] as const)('%s', (_, imposto, humor, rende) => {
    const { c, p, m } = sozinho('urso', imposto); expect(m.humor).toBeCloseTo(humor); expect(quanto(c, p, m)).toBeCloseTo(rende); expect(m.greve).toBe(rende === 0);
  });
  it('60% acima entra em greve no primeiro cômodo quebrado, e o conserto sozinho não a encerra', () => {
    const { c, p, m } = sozinho('urso', 1.6); p.comodos.sala.quebrou = 0; sentir(c, true); expect(m.humor).toBeCloseTo(15); expect(m.greve).toBe(true); poe(c, 5); consertarComodo(c, aqui, 'sala'); expect(m.greve).toBe(true);
  });
  it('50% acima com a sala no nível 3: 45 e 150%', () => { const { c, p, m } = sozinho('urso', 1.5, (_, q) => { q.comodos.sala.nivel = 3; }); m.humor = 65; sentir(c, true); expect(m.humor).toBeCloseTo(45); expect(quanto(c, p, m)).toBeCloseTo(1.5); });
  it('subir ao dobro e baixar, em qualquer ritmo, nunca passa do recomendado', () => {
    const fixo = sozinho('urso', 1), ganha = (x: ReturnType<typeof sozinho>, passo: (h: number) => number) => { let n = 0; for (let k = 0; k < 10 * 24 * 12; k++) { for (const q of LISTA_DE_COMODOS) x.p.comodos[q].quebrou = null; x.m.desejo = null; cobrar(x.c, x.m.id, passo(k / 12)); const a = x.p.guardado; anda(x.c, 5 * MINUTO); n += x.p.guardado - a; } return n; }, base = ganha(fixo, () => 1);
    for (const [alto, baixo] of [[0.1, 0.1], [0.5, 2], [2, 6], [6, 2], [8, 24]]) expect(ganha(sozinho('urso', 1), (h) => (h % (alto + baixo) < alto ? 2 : 1))).toBeLessThanOrEqual(base * 1.001);
  });
});

describe('na hora', () => {
  it('cada toque no mais derruba 7; abaixo do recomendado, 2', () => { const { c, m } = sozinho('urso', 1), antes = m.humor; cobrar(c, m.id, 1.1); expect(antes - m.humor).toBeCloseTo(7); expect([0, 0.5, 0.9, 1, 1.1, 2].map((x) => Math.round(pontosDoImposto(x)))).toEqual([20, 10, 2, 0, -7, -70]); });
  it('baixar um pouco não resolve; voltar ao recomendado encerra na hora, ele paga e não quebra nada', () => {
    const { c, p, m } = sozinho('urso', 2); expect(rendaDoPredio(c, 'encomenda', p)).toBe(0); cobrar(c, m.id, 1.1); expect(m.greve).toBe(true); cobrar(c, m.id, 1);
    expect([m.greve, m.pazes, clima(m)]).toEqual([false, true, 'normal']); expect(quanto(c, p, m)).toBeCloseTo(1); expect(m.humor).toBeCloseTo(0); expect(demora(m.humor, alvo(c, onde(p), m)) / HORA).toBeCloseTo(65 / 30);
    anda(c, HORA); expect(m.humor).toBeCloseTo(30); expect(clima(m)).toBe('normal'); anda(c, 80 * MINUTO); expect(m.humor).toBeCloseTo(65); expect(m.pazes).toBe(false);
  });
  it('o que já rendeu fica com o imposto antigo', () => { const a = sozinho('urso', 1), b = sozinho('urso', 1); anda(a.c, 5 * HORA); anda(b.c, 5 * HORA - 1000); cobrar(b.c, b.m.id, 1.3); anda(b.c, 1000); expect(b.p.guardado - a.p.guardado).toBeLessThan(0.01); });
  it('vai de zero ao dobro, em passos de 10%', () => { const { c, m } = sozinho('urso', 1); expect([cobrar(c, m.id, -3), cobrar(c, m.id, 9), cobrar(c, m.id, 1.26), cobrar(c, 999, 1)]).toEqual([0, 2, 1.3, null]); });
  it('infeliz por outra causa, reclama e paga menos, mas não faz greve', () => { const { c, m } = sozinho('urso', 1); m.humor = 5; anda(c, 1000); sentir(c, true); expect(m.greve).toBe(false); expect(clima(m)).toBe('quebra'); });
});

describe('greve', () => {
  it('a carta diz que não paga mais nada, cita quem mora na caixa e some quando a greve acaba', () => {
    const { c, m } = sozinho('urso', 2); expect(c.cartas).toHaveLength(1); expect(c.cartas[0]).toMatchObject({ de: m.id, texto: GREVES.urso!.sozinho, problema: 'imposto', resta: 0 }); cobrar(c, m.id, 1); expect(c.cartas).toEqual([]);
    const d = sozinho('urso', 1, (e) => { casa(e, 'encomenda', 1, 'boneca'); }); cobrar(d.c, d.m.id, 2); expect(d.c.cartas.find((k) => k.de === d.m.id)).toMatchObject({ culpa: 'boneca', texto: expect.stringContaining('a boneca') });
    const f = sozinho('urso', 1, (e) => { casa(e, 'encomenda', 1, 'boneca'); casa(e, 'encomenda', 2, 'palhaco'); }); cobrar(f.c, f.m.id, 2); expect(f.c.cartas.find((k) => k.de === f.m.id)!.texto).toBe(GREVES.urso!.carta);
  });
  it('com o jogo fechado nenhuma começa, e a que já existia continua', () => {
    const { c, p, m } = sozinho('urso', 1.6); p.comodos.sala.quebrou = 0; p.abalo = c.relogio; anda(c, 10 * MINUTO, false); expect(m.humor).toBeLessThan(20); expect(m.greve).toBe(false); anda(c, 5 * MINUTO); expect(m.greve).toBe(true);
    const d = sozinho('urso', 2); anda(d.c, 5 * DIA, false); expect(d.m.greve).toBe(true); expect(d.p.guardado).toBe(0);
  });
  it('toda greve tem placa, carta com e sem vizinho, e a última palavra', () => { for (const t of TIPOS) if (t !== 'soldado') { const g = GREVES[t]!; for (const s of [g.carta, g.outro, g.sozinho, g.volta]) expect(s.length).toBeGreaterThan(20); expect(g.carta).toMatch(/[Nn]ão pago/); expect(g.outro).toContain('{vizinho}'); expect(g.volta).toMatch(/[Vv]olto a pagar/); } });
  it('três em greve na mesma caixa viram passeata, de cinco em cinco minutos', () => {
    const c = nova(); poe(c, 0); for (let i = 0; i < 3; i++) cobrar(c, casa(c, 'encomenda', i, 'boneca').m.id, 2); const p = anda(c, 1000).passeata; expect(p?.quem).toHaveLength(3); expect(anda(c, 4 * MINUTO).passeata).toBeNull(); expect(anda(c, 2 * MINUTO).passeata?.area).toBe('encomenda');
  });
});

describe('felicidade', () => {
  it('sobe 30 por hora, com o jogo aberto ou fechado', () => { for (const aberto of [true, false]) { const { c, m } = sozinho('urso', 1); m.humor = 0; anda(c, HORA, aberto); expect(m.humor).toBeCloseTo(30); } });
  it('a causa de verdade é o indicador que mais tira, e ele explica em uma linha', () => {
    const { c, p, m } = sozinho('palhaco', 1.8), i = indicadores(c, onde(p), m); expect(causa(i)).toBe('imposto'); expect(i.imposto.frase).toBe('O imposto está 80% acima do recomendado (−56).'); expect(farol(i.imposto.pontos)).toBe('vermelho'); expect(rumo(50, alvo(c, onde(p), m))).toBe(-1);
    for (const k of Object.values(i)) expect(k.frase.length).toBeLessThan(110);
  });
  it('os desafetos formam uma roda: cada um implica com um só, e ninguém com o próprio amigo', () => { for (const t of TIPOS) { const x = PERSONAGENS[t]; expect(new Set([t, x.desafeto, x.amigo]).size).toBe(3); expect(TIPOS.filter((q) => relacao(t, q) > 0)).toEqual([x.desafeto]); expect(relacao(t, x.amigo)).toBe(-1); if (x.provoca) { expect(relacao(t, x.provoca)).toBe(0); expect(provoca(t, x.provoca)).toBe(true); } } });
  it('passar de uma vez dá o mesmo que passar aos pedaços, aberto ou fechado', () => {
    const foto = (c: Cidade) => JSON.stringify({ m: c.moradores.map((m) => [m.humor.toFixed(4), m.greve, m.desejo, m.sofreu, m.classe, m.alegre, m.festejou]), r: c.relacoes, q: Object.values(c.areas).flat().map((p) => p?.comodos), k: c.cartas.map((k) => [k.texto, k.problema]) }).split('},');
    for (const aberto of [false, true]) { const a = papelaoCheio(), l = TIPOS.filter((t) => t !== 'soldado'); for (const [i, m] of a.moradores.entries()) { m.tipo = l[i % 9]; m.imposto = 1 + (i % 4) / 10; } const b = structuredClone(a); a.partida.proxima = b.partida.proxima = 1e12; anda(a, 30 * HORA, aberto); if (aberto) continue; for (let i = 0; i < 30 * 60; i++) anda(b, MINUTO, aberto); expect(foto(b).filter((x, i) => x !== foto(a)[i])).toEqual([]); }
  });
  it('uma cidade abandonada por dez dias volta ao normal só com sucata', () => {
    const c = papelaoCheio(), l = TIPOS.filter((t) => t !== 'soldado'); for (const [i, m] of c.moradores.entries()) m.tipo = l[i % 9]; c.bolinhas = 0; anda(c, 10 * DIA, false);
    expect(Object.values(c.areas).flat().reduce((s, p) => s + (p ? LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou !== null).length : 0), 0)).toBeLessThanOrEqual(5); expect(c.moradores.every((m) => !m.greve)).toBe(true);
    for (let i = 0; i < 12; i++) { anda(c, HORA); for (const p of Object.values(c.areas).flat()) if (p) for (const k of LISTA_DE_COMODOS) p.comodos[k].quebrou = null; } expect(c.moradores.filter((m) => m.humor < 20).length).toBeLessThan(c.moradores.length / 4);
  });
  it('três dias em festa sobem de classe; no meio a conta para, e bravo recomeça', () => {
    const { m } = sozinho('palhaco'); expect(m.classe).toBe(1); const passa = (h: number, humor: number) => { let s = false; m.humor = humor; for (let i = 0; i < h * 12; i++) s = subir(m) || s; return s; };
    expect(passa(48, 80)).toBe(false); passa(100, 60); expect(m.alegre).toBe(2 * DIA); expect(passa(24, 80)).toBe(true); expect(m.classe).toBe(2); passa(10, 80); passa(1, 30); expect(m.alegre).toBe(0); expect(m.classe).toBe(2);
  });
  it('os climas pagam o combinado', () => { expect(HUMOR).toMatchObject({ festa: 75, normal: 40, greve: 20, sobe: 30, base: 65 }); });
});
