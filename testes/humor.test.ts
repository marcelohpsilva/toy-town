// O humor e o imposto: a tabela da simulação que decidiu os números, e as espertezas que não podem render.
import { describe, expect, it } from 'vitest';
import { cobrar } from '../src/regras/casa';
import { clima, impostoCobrado, recomendado, rendaDoPredio, type Cidade, type Morador, type Predio } from '../src/regras/cidade';
import { LISTA_DE_COMODOS, PERSONAGENS, TIPOS, relacao, type Tipo } from '../src/regras/conteudo';
import { alvo, causa, farol, indicadores, pontosDoImposto, rumo } from '../src/regras/humor';
import { vizinhas } from '../src/regras/mapa';
import { DIA, HORA, HUMOR, MINUTO } from '../src/regras/precos';
import { anda, casa, nova, papelaoCheio, poe } from './ajuda';

const aqui = { area: 'caixa', lote: 0 } as const, onde = (p: Predio) => ({ ...aqui, predio: p });
/** Quinze dias com os consertos em dia e os desejos de lado, como na simulação. Devolve o humor e quanto rendeu, em relação a cobrar o recomendado com humor normal. */
function viver(c: Cidade, p: Predio, m: Morador, dias = 15): { humor: number; rende: number } {
  let ganhou = 0;
  const cheio = recomendado('caixa', p, m.tipo) * 24 * dias;
  for (let i = 0; i < (dias * DIA) / HUMOR.passo; i++) {
    for (const x of Object.values(c.areas).flat()) if (x) for (const k of LISTA_DE_COMODOS) x.comodos[k].quebrou = null;
    for (const q of c.moradores) { q.desejo = null; q.sofreu = null; }
    const antes = p.guardado; anda(c, HUMOR.passo, true); ganhou += p.guardado - antes;
  }
  return { humor: m.humor, rende: ganhou / cheio };
}
function sozinho(tipo: Tipo, imposto: number, prepara: (c: Cidade, p: Predio) => void = () => {}) { const c = nova(); poe(c, 0); const { p, m } = casa(c, 'caixa', 0, tipo); m.imposto = imposto; prepara(c, p); return { c, p, m }; }

describe('a tabela da seção 4', () => {
  it.each([['recomendado, sem brigas', 1, 65, 1], ['30% acima', 1.3, 41, 1.3], ['40% acima', 1.4, 33, 1.12]] as const)('%s', (_, imposto, humor, rende) => {
    const { c, p, m } = sozinho('urso', imposto), r = viver(c, p, m);
    expect(r.humor).toBeCloseTo(humor, 0); expect(r.rende).toBeGreaterThan(rende - 0.05); expect(r.rende).toBeLessThan(rende + 0.06);
  });
  it('50% acima, sem brigas: greve, e quase nada', () => {
    const { c, p, m } = sozinho('urso', 1.5); let greve = 0, ganhou = 0;
    // aqui os cômodos que ele quebra de raiva ficam quebrados: é o que derruba o humor de 25 para a greve
    for (let i = 0; i < 20 * 24; i++) { m.desejo = null; const a = p.guardado; anda(c, HORA); if (i > 10 * 24) { ganhou += p.guardado - a; if (clima(m) === 'greve') greve++; } }
    expect(greve).toBeGreaterThan(9 * 24); expect(ganhou).toBeLessThan(1);
  });
  it('50% acima, casa toda reformada e bons vizinhos: 57 e 150%', () => {
    const { c, p, m } = sozinho('urso', 1.5, (d, q) => { for (const k of LISTA_DE_COMODOS) q.comodos[k].nivel = 3; for (const l of [1, 2, 3]) if (vizinhas(d, aqui).length < 2) { casa(d, 'caixa', l, 'massinha'); } });
    c.moradores.filter((q) => q.tipo === 'massinha').forEach((q) => { q.imposto = 1; });
    const a = alvo(c, onde(p), m); // 65 − 40 + 12 de conforto + 12 de amigos − 2 por massinha na calçada
    expect(a).toBeGreaterThanOrEqual(45); expect(a).toBeLessThanOrEqual(57); const r = viver(c, p, m); expect(r.rende).toBeCloseTo(1.5, 1);
  });
  it('com o desafeto ao lado: 50 e 100% no recomendado, 42 e 110% com 10% a mais', () => {
    for (const [imposto, humor, rende] of [[1, 50, 1], [1.1, 42, 1.1]] as const) {
      const { c, p, m } = sozinho('urso', imposto, (d) => casa(d, 'caixa', vizinha(d), 'palhaco')), r = viver(c, p, m);
      expect(r.humor).toBeCloseTo(humor, 0); expect(r.rende).toBeCloseTo(rende, 1);
    }
  });
});
/** O lote que encosta no primeiro. */
function vizinha(c: Cidade): number { for (let l = 1; l < 6; l++) { const d = structuredClone(c); casa(d, 'caixa', l, 'urso'); if (vizinhas(d, aqui).length) return l; } throw new Error('ninguém encosta'); }

describe('imposto', () => {
  it('de graça soma 20, metade soma 10, e cada 10% acima tira 8', () => { expect([0, 0.5, 1, 1.1, 1.3, 2].map((x) => Math.round(pontosDoImposto('urso', x)))).toEqual([20, 10, 0, -8, -24, -80]); });
  it('do soldado não se cobra; cobrando, vale a conta do baixo com 10 pontos a menos, e pouco nunca agrada mais que nada', () => {
    const { p, m } = sozinho('soldado', 0); expect(recomendado('caixa', p, 'soldado')).toBe(0); expect(impostoCobrado('caixa', p, m)).toBe(0); m.imposto = 1; expect(impostoCobrado('caixa', p, m)).toBeCloseTo(3);
    expect(pontosDoImposto('soldado', 0)).toBe(0); expect(pontosDoImposto('soldado', 0.1)).toBe(-10); expect(pontosDoImposto('soldado', 1.1)).toBeCloseTo(-18);
  });
  it('vai de zero ao dobro, em passos de 10%', () => { const { c, m } = sozinho('urso', 1); expect([cobrar(c, m.id, -3), cobrar(c, m.id, 9), cobrar(c, m.id, 1.26), cobrar(c, 999, 1)]).toEqual([0, 2, expect.closeTo(1.3), null]); });
  it('cada nível de cômodo acima do primeiro aumenta o recomendado em 2%', () => { const { p } = sozinho('urso', 1), r = recomendado('caixa', p, 'urso'); p.comodos.sala.nivel = 3; p.comodos.cerca.nivel = 2; expect(recomendado('caixa', p, 'urso') / r).toBeCloseTo(1.06); });
  it('subir o imposto um segundo antes de recolher não rende nada a mais', () => {
    const a = sozinho('urso', 1), b = sozinho('urso', 1); anda(a.c, 5 * HORA); anda(b.c, 5 * HORA - 1000); cobrar(b.c, b.m.id, 2); anda(b.c, 1000);
    expect(b.p.guardado - a.p.guardado).toBeLessThan(0.01);
  });
  it('baixar e subir de novo logo depois não tira a carta', () => {
    const { c, m } = sozinho('urso', 1.3); m.humor = 44; anda(c, 10 * MINUTO); expect(c.cartas).toHaveLength(1); const { id } = c.cartas[0];
    cobrar(c, m.id, 0); anda(c, 5 * MINUTO); cobrar(c, m.id, 1.3); anda(c, HORA); expect(c.cartas.map((k) => k.id)).toEqual([id]);
    cobrar(c, m.id, 0); m.desejo = null; for (let i = 0; i < 6 * 12; i++) { m.desejo = null; for (const k of LISTA_DE_COMODOS) c.areas.caixa![0]!.comodos[k].quebrou = null; anda(c, 5 * MINUTO); } expect(m.humor).toBeGreaterThan(55); expect(c.cartas).toEqual([]);
  });
  it('alternar entre o dobro e o recomendado não passa do que rende cobrar 30% a mais', () => {
    const fixo = sozinho('urso', 1.3), base = viver(fixo.c, fixo.p, fixo.m, 20).rende;
    for (const [alto, baixo] of [[2, 6], [4, 12], [8, 24]]) { const { c, p, m } = sozinho('urso', 1); let ganhou = 0; for (let h = 0; h < 20 * 24; h++) { cobrar(c, m.id, h % (alto + baixo) < alto ? 2 : 1); const a = p.guardado; for (const k of LISTA_DE_COMODOS) p.comodos[k].quebrou = null; m.desejo = null; anda(c, HORA); ganhou += p.guardado - a; } expect(ganhou / (recomendado('caixa', p, 'urso') * 480)).toBeLessThan(base * 1.06); }
  });
});

describe('humor', () => {
  it('sobe 3 por hora, desce 5, e a greve só acaba acima de 30', () => {
    const { c, p, m } = sozinho('urso', 0); m.humor = 40; anda(c, 2 * HORA); expect(m.humor).toBeCloseTo(46); cobrar(c, m.id, 2); anda(c, 2 * HORA); expect(m.humor).toBeCloseTo(36);
    m.humor = 20.2; anda(c, HUMOR.passo); expect(m.greve).toBe(true); expect(rendaDoPredio(c, 'caixa', p)).toBe(0); cobrar(c, m.id, 0); for (const k of LISTA_DE_COMODOS) p.comodos[k].quebrou = null; anda(c, 3 * HORA); expect([m.greve, m.humor > 25]).toEqual([true, true]); anda(c, HORA); expect(m.greve).toBe(false);
  });
  it('a causa de verdade é o indicador que mais tira, e ele explica em uma linha', () => {
    const { c, p, m } = sozinho('palhaco', 1.8), i = indicadores(c, onde(p), m); expect(causa(i)).toBe('imposto'); expect(i.imposto.frase).toBe('O imposto está 80% acima do recomendado.'); expect(farol(i.imposto.pontos)).toBe('vermelho'); expect(rumo(50, alvo(c, onde(p), m))).toBe(-1);
    for (const k of Object.values(i)) expect(k.frase.length).toBeLessThan(80);
  });
  it('os desafetos formam uma roda: cada um odeia um, e ninguém implica com o próprio amigo', () => { for (const t of TIPOS) { const x = PERSONAGENS[t]; expect(new Set([t, x.desafeto, x.implica, x.amigo]).size).toBe(4); expect([relacao(t, x.desafeto), relacao(t, x.implica), relacao(t, x.amigo)]).toEqual([2, 1, -1]); } });
  it('com o jogo fechado ninguém cai abaixo de 25, e depois de dois dias o humor para', () => {
    const { c, m } = sozinho('urso', 2); anda(c, 10 * DIA, false); expect(m.humor).toBe(25); expect(m.greve).toBe(false);
    const d = sozinho('urso', 1); d.m.humor = 24; anda(d.c, 5 * MINUTO, false); expect(d.m.humor).toBeGreaterThanOrEqual(24);
  });
  it('passar de uma vez dá o mesmo que passar aos pedaços, aberto ou fechado', () => {
    const foto = (c: Cidade) => JSON.stringify({ m: c.moradores.map((m) => [m.humor.toFixed(4), m.greve, m.desejo, m.sofreu]), q: Object.values(c.areas).flat().map((p) => p?.comodos), k: c.cartas.map((k) => [k.texto, k.motivos]) }).split('},');
    for (const aberto of [false, true]) { const a = papelaoCheio(); for (const [i, m] of a.moradores.entries()) { m.tipo = TIPOS[i % 10]; m.imposto = PERSONAGENS[m.tipo].imposto === 'zero' ? 0 : 1 + (i % 4) / 10; } const b = structuredClone(a); a.partida.proxima = b.partida.proxima = 1e12; anda(a, 30 * HORA, aberto); for (let i = 0; i < 30 * 60; i++) anda(b, MINUTO, aberto); expect(foto(b).filter((x, i) => x !== foto(a)[i])).toEqual([]); }
  });
  it('uma cidade abandonada por dez dias volta ao normal só com sucata', () => {
    const c = papelaoCheio(); for (const [i, m] of c.moradores.entries()) { m.tipo = TIPOS[i % 10]; m.imposto = PERSONAGENS[m.tipo].imposto === 'zero' ? 0 : 1; } c.bolinhas = 0; anda(c, 10 * DIA, false);
    const quebrados = () => Object.values(c.areas).flat().reduce((s, p) => s + (p ? LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou !== null).length : 0), 0); expect(quebrados()).toBeLessThanOrEqual(5); expect(Math.min(...c.moradores.map((m) => m.humor))).toBeGreaterThanOrEqual(25);
    for (let i = 0; i < 48; i++) { anda(c, HORA); for (const p of Object.values(c.areas).flat()) if (p) for (const k of LISTA_DE_COMODOS) p.comodos[k].quebrou = null; }
    expect(c.moradores.filter((m) => m.humor < 40).length).toBeLessThan(c.moradores.length / 4); expect(c.moradores.every((m) => !m.greve)).toBe(true);
  });
});
