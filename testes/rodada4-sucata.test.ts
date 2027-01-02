// A sucata da cidade grande: dois cantos por caixa, o triplo do valor, e os robozinhos catadores.
import { describe, expect, it } from 'vitest';
import { passar } from '../src/regras/tempo';
import { catar, cidadeGrande, montesDa, novoMontinho, passarQuintal } from '../src/regras/quintal';
import { lerCidade } from '../src/regras/salvo';
import { CATADOR, HORA, MINUTO, QUINTAL, SEGUNDO } from '../src/regras/precos';
import { predioNovo } from '../src/regras/obras';
import { novaCidade } from '../src/regras/nova';
import { sucata, type Cidade } from '../src/regras/cidade';
const cidade = (casas: number, caixas = 2): Cidade => { const c = novaCidade('t', 'T', 1e12, 5); c.areas = { encomenda: Array(6).fill(null) }; if (caixas > 1) c.areas.sapato = Array(6).fill(null); let n = casas; for (const l of Object.values(c.areas)) for (let i = 0; i < 6 && n > 0; i++, n--) l![i] = predioNovo('barraco'); c.quintal.montinhos = []; return c; };
describe('montes da cidade grande', () => {
  it('até três casas, nada muda', () => { const c = cidade(3); expect(cidadeGrande(c)).toBe(false); passarQuintal(c, 5 * MINUTO, true); expect(c.quintal.montinhos.length).toBeGreaterThan(2); expect(c.quintal.montinhos.every((m) => !m.area)).toBe(true); });
  it('com quatro, no máximo dois por caixa, e cada um vale o triplo', () => { const c = cidade(4); passarQuintal(c, 31 * SEGUNDO, true); expect(montesDa(c, 'sapato').map((m) => m.vale)).toEqual([QUINTAL.vezes]); passarQuintal(c, 20 * MINUTO, true); for (const a of ['encomenda', 'sapato'] as const) { const l = montesDa(c, a); expect(l).toHaveLength(2); expect(l.map((m) => m.lugar).sort()).toEqual([0, 1]); for (const m of l) expect(m.vale).toBe(QUINTAL.porMontinho * QUINTAL.vezes); } });
  it('recolhido um, o próximo cai em 30 segundos', () => { const c = cidade(4); passarQuintal(c, 20 * MINUTO, true); catar(c, montesDa(c, 'sapato')[0].id); passarQuintal(c, 29 * SEGUNDO, true); expect(montesDa(c, 'sapato')).toHaveLength(1); passarQuintal(c, 2 * SEGUNDO, true); expect(montesDa(c, 'sapato')).toHaveLength(2); });
  it('os que já estavam no pátio ficam até serem recolhidos, e nenhum novo nasce por cima deles', () => { const c = cidade(4); for (let i = 0; i < 5; i++) novoMontinho(c, false, 2); passarQuintal(c, 10 * MINUTO, true); expect(montesDa(c, 'encomenda')).toHaveLength(5); for (const m of montesDa(c, 'encomenda').slice(0, 4)) catar(c, m.id); passarQuintal(c, 10 * MINUTO, true); expect(montesDa(c, 'encomenda')).toHaveLength(2); });
  it('guardar e abrir não perde monte nenhum', () => { const c = cidade(4); passarQuintal(c, 20 * MINUTO, true); const d = lerCidade(JSON.parse(JSON.stringify(c)))!; expect(d.quintal).toEqual(c.quintal); });
});
describe('robozinho catador', () => {
  it('um por caixa, 20 por hora, com o jogo aberto', () => { const c = cidade(0, 2); const p = passar(c, c.visto + 2 * HORA, true); expect(p.doCatador).toBe(2 * 2 * CATADOR.porHora); });
  it('fechado também, mas só por oito horas; aos pedaços dá o mesmo', () => { const a = cidade(0), b = cidade(0), s = sucata(a); expect(passar(a, a.visto + 20 * HORA, false).doCatador).toBe(2 * CATADOR.horas * CATADOR.porHora); let n = 0; for (let i = 0; i < 20; i++) n += passar(b, b.visto + HORA, false).doCatador; expect(n).toBe(2 * CATADOR.horas * CATADOR.porHora); expect(sucata(a) - s).toBeGreaterThanOrEqual(320); });
});
