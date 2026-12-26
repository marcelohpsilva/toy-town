// O ritmo combinado, conferido por um jogador de mentira que usa as regras de verdade.
import { describe, expect, it } from 'vitest';
import { precoDaAba, precoDaPrefeitura } from '../src/regras/cidade';
import { acoes, melhoriaBoa, meta, proximoPasso, sugestao } from '../src/regras/guia';
import { abrirAba, subirPrefeitura } from '../src/regras/obras';
import { AREAS, PREFEITURA } from '../src/regras/precos';
import { simularComeco, simularJogo, type Ritmo } from '../src/regras/simulacao';
import { caixaPronta, erguer, nova, papelaoCheio } from './ajuda';

const meio = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const cidades = (o: Parameters<typeof simularComeco>[0], n = 15) => Array.from({ length: n }, (_, i) => simularComeco({ ...o, semente: 3 + i * 101 }));
const direto = { dias: 1, horas: [9], primeira: 60 }, minutos = (l: ReturnType<typeof cidades>, k: keyof Ritmo) => meio(l.map((r) => r.ritmo[k] ?? 999));

describe('ritmo do começo', () => {
  const l = cidades(direto);
  it('bate com o pedido: caixa em 12, primeira aba em 14, doze lotes em 30 e varanda em 40', () => {
    for (const [k, pedido] of [['caixa', 12], ['aba1', 14], ['doze', 30], ['varanda', 40]] as const) expect(Math.abs(minutos(l, k) - pedido), `${k}: ${minutos(l, k).toFixed(1)}`).toBeLessThan(3);
  });
  it('antes da varanda nunca falta o que fazer', () => { for (const r of l) { expect(r.vazio).toBeLessThanOrEqual(4); expect(r.ocioso.filter((m) => m < r.ritmo.varanda!).length * 2).toBeLessThan(60 * 5); } });
  it('quem não melhora nada também chega, sem travar', () => { for (const r of cidades({ ...direto, melhora: false }, 8)) expect(r.ritmo.varanda).toBeLessThan(48); });
  it('quem não conserta ninguém nem dá corda também chega', () => { for (const r of cidades({ ...direto, primeira: 80, conserta: false, corda: false }, 6)) expect(r.ritmo.varanda).toBeLessThan(70); });
  it('com duas partidas por dia, a prefeitura 3 fica para o dia 4', () => { const d = meio(cidades({ dias: 7 }, 9).map((r) => r.prefeitura3 ?? 99)); expect(d).toBeGreaterThan(3.7); expect(d).toBeLessThan(5.2); });
});

describe('guia', () => {
  it('depois do primeiro barraco sugere a mineradora, e a caixa ensina as quatro', () => {
    const c = nova(), ordem: string[] = []; c.sucata = 1e4;
    while (sugestao(c)) { const s = sugestao(c)!; ordem.push(s); erguer(c, s); }
    expect(ordem.slice(0, 2)).toEqual(['barraco', 'mineradora']); expect(new Set(ordem)).toEqual(new Set(['barraco', 'mineradora', 'torre', 'quartel'])); expect(ordem).toHaveLength(6);
  });
  it('a sugestão não obriga: quem fez outra coisa continua com um próximo passo', () => { const c = nova(); c.sucata = 1e4; erguer(c, 'quartel'); expect(sugestao(c)).toBe('barraco'); erguer(c, 'barraco'); erguer(c, 'barraco'); expect(sugestao(c)).toBe('mineradora'); });
  it('a meta caminha: caixa, três abas, varanda e canteiro em obras', () => {
    const c = nova(); expect(meta(c)).toMatchObject({ que: 'caixa', tem: 0, preco: 6 });
    const d = caixaPronta(); for (const preco of [20, 60, 150]) { expect(meta(d)).toMatchObject({ que: 'aba', preco, moeda: 'sucata' }); abrirAba(d, meta(d).abre!); }
    expect(precoDaAba(d)).toBeNull(); expect(meta(d)).toMatchObject({ que: 'prefeitura', abre: 'varanda', preco: 200, moeda: 'sucata', pronta: true }); subirPrefeitura(d);
    expect(meta(d)).toMatchObject({ que: 'prefeitura', abre: 'canteiro', preco: 20000, moeda: 'bolinhas', pronta: false }); expect(precoDaPrefeitura(3)?.quanto).toBe(20000);
  });
  it('não aponta melhoria enquanto falta construir, e depois aponta a que traz sucata', () => {
    const nada = (c: ReturnType<typeof nova>) => Object.assign(c.quintal, { montinhos: [] }) && Object.assign(c.monte, { punhados: 0 }), c = nova(); c.sucata = 1e4;
    for (const t of ['barraco', 'mineradora', 'torre'] as const) erguer(c, t);
    c.sucata = 24; nada(c); expect(acoes(c)).toContain('melhorar'); expect(melhoriaBoa(c)).toBeNull(); expect(proximoPasso(c)).not.toBe('melhorar');
    const d = papelaoCheio(); d.sucata = 60; nada(d); expect(melhoriaBoa(d)?.predio.tipo).toMatch(/torre|quartel/); d.sucata = 30; expect(melhoriaBoa(d)).toBeNull();
  });
  it('cada situação tem um próximo passo que dá para fazer', () => { for (const c of [nova(), caixaPronta(), papelaoCheio()]) { const p = proximoPasso(c); expect(p === 'cavar' || acoes(c).includes(p)).toBe(true); } });
});

it('os 180 dias seguem a tabela, com folga de conta grossa', () => {
  const { marcos } = simularJogo(); expect(marcos).toHaveLength(PREFEITURA.length); expect(AREAS.varanda.lotes).toBe(8);
  for (const m of marcos) { expect(m.dia).toBeGreaterThan(m.esperado * 0.6 - 1); expect(m.dia).toBeLessThan(m.esperado * 1.5 + 1); }
});
