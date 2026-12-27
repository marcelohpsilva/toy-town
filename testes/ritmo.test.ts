// O ritmo combinado, conferido por um jogador de mentira que usa as regras de verdade.
import { describe, expect, it } from 'vitest';
import { acoes, melhoriaBoa, meta, naoMelhora, naoReforma, naoTroca, proximoPasso, sugestao } from '../src/regras/guia';
import { abrirCaixa } from '../src/regras/obras';
import { PREFEITURA } from '../src/regras/precos';
import { subirPrefeitura } from '../src/regras/prefeitura';
import { predios, type Cidade } from '../src/regras/cidade';
import { simularComeco, simularJogo, type Ritmo } from '../src/regras/simulacao';
import { caixaPronta, erguer, gente, nova, papelaoCheio, poe } from './ajuda';

const meio = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const cidades = (o: Parameters<typeof simularComeco>[0], n = 7) => Array.from({ length: n }, (_, i) => simularComeco({ ...o, semente: 3 + i * 101 }));
const direto = { dias: 1, horas: [9], primeira: 45 }, minutos = (l: ReturnType<typeof cidades>, k: keyof Ritmo) => meio(l.map((r) => r.ritmo[k] ?? 999));
const noTeto = (c: Cidade) => { for (const x of predios(c)) x.predio.nivel = 3; };

describe('ritmo do começo', () => {
  const l = cidades(direto);
  it('segue a primeira partida do plano', () => { for (const [k, pedido] of [['oficina', 1], ['urso', 3], ['mina', 3], ['palhaco', 5], ['robo', 6], ['carta', 6], ['quartel', 8], ['soldado', 10], ['snow', 10], ['caixa', 12], ['sapato', 20]] as const) expect(minutos(l, k), k).toBeLessThan(pedido); for (const r of l) expect(r.ritmo.caixa).toBeLessThan(15); });
  it('no começo nunca falta o que fazer por mais que uns segundos', () => { for (const r of l) expect(r.vazio).toBeLessThanOrEqual(8); });
  it('quem não conserta ninguém nem dá corda também chega à segunda caixa', () => { for (const r of cidades({ ...direto, conserta: false, corda: false }, 3)) expect(r.ritmo.sapato).toBeLessThan(30); });
});

describe('guia', () => {
  it('depois do primeiro barraco sugere a mineradora, e a caixa ensina as quatro', () => {
    const c = nova(), ordem: string[] = []; poe(c, 1e4);
    while (sugestao(c)) { const s = sugestao(c)!; ordem.push(s); erguer(c, s); }
    expect(ordem).toEqual(['barraco', 'mineradora', 'barraco', 'barraco', 'quartel', 'torre']);
  });
  it('a sugestão não obriga: quem fez outra coisa continua com um próximo passo', () => { const c = nova(); poe(c, 1e4); erguer(c, 'quartel'); expect(sugestao(c)).toBe('barraco'); erguer(c, 'barraco'); erguer(c, 'barraco'); expect(sugestao(c)).toBe('mineradora'); });
  it('a meta caminha: encher a caixa, abrir as outras duas e subir a prefeitura', () => {
    const c = nova(); expect(meta(c)).toMatchObject({ que: 'caixa', tem: 0, preco: 6 }); const d = caixaPronta(); expect(meta(d)).toMatchObject({ que: 'abrir', abre: 'sapato', preco: 30, moeda: 'sucata' }); abrirCaixa(d, 'sapato');
    const e = papelaoCheio(); expect(meta(e)).toMatchObject({ que: 'prefeitura', preco: 200, pronta: false }); noTeto(e); expect(meta(e).pronta).toBe(true); subirPrefeitura(e); expect(meta(e)).toMatchObject({ que: 'prefeitura', preco: 20000, moeda: 'bolinhas' });
  });
  it('não aponta melhoria enquanto falta construir', () => { const c = nova(); poe(c, 1e4); gente(c, 'mecanico'); for (const t of ['barraco', 'mineradora', 'torre'] as const) erguer(c, t); expect(acoes(c)).toContain('melhorar'); expect(melhoriaBoa(c)).toBeNull(); expect(melhoriaBoa(papelaoCheio())).not.toBeNull(); });
  it('cada situação tem um próximo passo que dá para fazer', () => { for (const c of [nova(), caixaPronta(), papelaoCheio()]) { const p = proximoPasso(c); expect(p === 'cavar' || acoes(c).includes(p)).toBe(true); } });
  it('todo botão que não funciona diz por quê e aonde ir', () => {
    const c = papelaoCheio(), x = predios(c)[0]; expect(naoMelhora(c, x)).toBeNull(); poe(c, 3); expect(naoMelhora(c, x)).toMatchObject({ texto: expect.stringMatching(/^Faltam \d+ de sucata$/), leva: { a: 'sucata' } }); x.predio.comodos.sala.quebrou = 0; expect(naoReforma(c, x, 'sala')).toMatchObject({ leva: { a: 'comodo' } });
    c.moradores = c.moradores.filter((m) => m.tipo !== 'mecanico'); expect(naoMelhora(c, x)).toEqual({ texto: 'Precisa de um mecânico de blocos', leva: { a: 'oficina', tipo: 'mecanico' } }); expect(naoTroca(c, x, 'blocos', null)).toEqual({ texto: 'Precisa da prefeitura 3', leva: { a: 'prefeitura' } }); x.predio.nivel = 3; expect(naoMelhora(c, x)!.texto).toMatch(/Barraco para no nível 3/);
  });
});

it('os 180 dias seguem a tabela, com folga de conta grossa', () => {
  const { marcos } = simularJogo(); expect(marcos).toHaveLength(PREFEITURA.length);
  for (const m of marcos) { expect(m.dia).toBeGreaterThan(m.esperado * 0.5 - 1); expect(m.dia).toBeLessThan(m.esperado * 1.5 + 1); }
});
