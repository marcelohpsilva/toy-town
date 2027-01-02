// A cidade colada: cada caixa no lugar dela, a caixa da tela é a mais perto do centro, e trocar de bairro não perde ninguém.
import { describe, expect, it } from 'vitest';
import { BORDA, CELULAS, PASSO, PATIO, caixaFechada, caixaMaisPerto, contorno, faltaParaAbrir, lugarDaCaixa } from '../src/regras/mapa';
import { CAIXAS } from '../src/regras/precos';
import { loteNovo } from '../src/regras/obras';
import { caixaPronta } from './ajuda';
import { montar } from './palco-falso';
import { novoSalvo } from '../src/regras/salvo';

describe('a grade', () => {
  it('são três colunas, sem duas caixas no mesmo lugar, e cada uma encosta em alguém que abriu antes', () => {
    const l = CAIXAS.map((a) => CELULAS[a]); expect(new Set([...l, PATIO].map(String)).size).toBe(14); expect(l.every(([c]) => Math.abs(c) <= 1)).toBe(true); expect(CELULAS.encomenda).toEqual([0, 0]);
    l.forEach(([c, f], i) => { if (i) expect([...l.slice(0, i), PATIO].some(([a, b]) => Math.abs(a - c) + Math.abs(b - f) === 1)).toBe(true); });
  });
  it('a rua mede cerca de um oitavo da caixa, dos dois lados', () => { const w = 2 * (BORDA.x + BORDA.esp), p = BORDA.z1 - BORDA.z0 + 2 * BORDA.esp; expect((PASSO.x - w) / w).toBeCloseTo(1 / 8, 1); expect((PASSO.z - p) / p).toBeCloseTo(1 / 8, 1); });
  it('a caixa da tela é a mais perto do centro, e em cima da rua ela não fica trocando', () => {
    for (const a of CAIXAS) expect(caixaMaisPerto({ x: lugarDaCaixa(a).x, z: lugarDaCaixa(a).z - 0.3 }, CAIXAS)).toBe(a);
    expect(caixaMaisPerto({ x: 0, z: 6 }, CAIXAS)).toBe('encomenda');
    expect(caixaMaisPerto({ x: 3.1, z: 0 }, CAIXAS, 'encomenda')).toBe('encomenda'); expect(caixaMaisPerto({ x: 3.1, z: 0 }, CAIXAS, 'sapato')).toBe('sapato'); expect(caixaMaisPerto({ x: 3.6, z: 0 }, CAIXAS, 'encomenda')).toBe('sapato');
  });
  it('a próxima aparece fechada e diz o que falta', () => {
    const c = caixaPronta(); expect(caixaFechada(c)).toBe('sapato'); expect(faltaParaAbrir(c, 'sapato')[0]).toMatch(/ABRE|ENCHA/); expect(faltaParaAbrir(c, 'pizza').join(' ')).toBe('ABRE COM A PREFEITURA 2');
    expect(contorno(['encomenda', 'sapato']).x1).toBeCloseTo(8.62); expect(contorno(['encomenda']).z1).toBeCloseTo(9.05);
  });
});
describe('trocar de bairro', () => {
  it('a origem da cena anda junto, quem sai vira retrato e quem chega ganha corpo', () => {
    const c = caixaPronta(); c.prefeito = 'urso'; c.areas.sapato = loteNovo(); const q = montar(); q.partida.carregar({ ...novoSalvo(), cidade: c }); q.cena.entrar('parado', true); q.roda(1);
    const g = q.partida.cidade!, todos = g.moradores.length, vivos = () => q.cena.elenco.gente.filter((a) => a.papel === 'mora').length, retratos = () => [...q.cena.bairros.povo.gente.values()].filter((f) => f.tam === 1 && g.moradores.some((m) => m.id === f.id)).length;
    expect(vivos()).toBe(todos); expect(retratos()).toBe(0);
    q.partida.olhar('sapato'); q.roda(0.5); expect(q.m.palco.origem).toEqual({ x: 6, z: 0 }); expect(vivos()).toBe(0); expect(retratos()).toBe(todos);
    q.partida.olhar('encomenda'); q.roda(0.5); expect(q.m.palco.origem).toEqual({ x: 0, z: 0 }); expect(vivos()).toBe(todos); expect(retratos()).toBe(0);
  });
});
