// Atalhos dos testes: cidades prontas em vários pontos do jogo.
import type { Cidade, Endereco, Predio } from '../src/regras/cidade';
import { construir } from '../src/regras/obras';
import { consertar, entregar, faltaConsertar } from '../src/regras/oficina';
import { novaCidade } from '../src/regras/nova';
import { ABAS, AREAS, HORA, type AreaId, type PredioId } from '../src/regras/precos';
import { passar } from '../src/regras/tempo';

export const T0 = 1_800_000_000_000;
export const nova = (semente = 5): Cidade => novaCidade('c1', 'Teste', T0, semente);
/** Dinheiro à vontade, para testar outra coisa. */
export const rica = (semente = 5): Cidade => { const c = nova(semente); c.sucata = c.bolinhas = 100_000; return c; };
export const anda = (c: Cidade, tempo: number, aberto = true) => passar(c, c.visto + tempo, aberto);
export const consertarTudo = (c: Cidade): void => { while (c.oficina.length) { const s = c.oficina[0]; for (const e of faltaConsertar(s)) consertar(c, s.id, e); if (!entregar(c, s.id)) throw new Error('não entregou'); } };
export const erguer = (c: Cidade, tipo: PredioId, area: AreaId = 'caixa', lote = c.areas[area]!.findIndex((x) => !x)): Predio => { const p = construir(c, area, lote, tipo); if (!p) throw new Error(`não deu para construir ${tipo} em ${area} ${lote}`); return p; };
/** Põe um morador de mentira em cada moradia vazia. */
export function povoar(c: Cidade): Cidade {
  for (const l of Object.values(c.areas)) for (const p of l) if (p && (p.tipo === 'barraco' || p.tipo === 'casa') && p.morador === null) { const id = c.proximo++; c.moradores.push({ id, tipo: id % 2 ? 'urso' : 'palhaco', nome: `Teste ${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira', consertado: c.relogio }); p.morador = id; }
  return c;
}
/** A caixa cheia do jeito que o jogo sugere, com três moradores. */
export function caixaPronta(): Cidade { const c = rica(); for (const t of ['barraco', 'mineradora', 'barraco', 'barraco', 'torre', 'quartel'] as const) erguer(c, t); return povoar(c); }
/** Os 18 lotes do papelão ocupados. */
export function papelaoCheio(): Cidade { const c = caixaPronta(); for (const a of ABAS) { c.areas[a] = Array.from({ length: AREAS[a].lotes }, () => null); for (let i = 0; i < 4; i++) erguer(c, 'barraco', a, i); } return povoar(c); }
export const em = (c: Cidade, o: Endereco): Predio => c.areas[o.area]![o.lote]!;
export { HORA };
