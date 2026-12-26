// Onde fica cada lote, visto de cima, e quem é vizinho de quem. As regras e a cena leem a mesma planta.
import { AREAS_PRONTAS, VIZINHOS, type AreaId } from './precos.ts';
import type { Cidade, Endereco, Erguido } from './cidade.ts';
import { moradias } from './cidade.ts';

/** Medidas da caixa e das faixas de papelão que os lotes ocupam. */
export const BORDA = { x: 1.92, z0: -2.4, esp: 0.045, larga: 1.2 } as const;
export const PORTAO_Z = -4.3;
const RUAS = [1.42, -0.08, -1.58], FILAS = [1.62, 0.47, -0.68, -1.83], FAIXA = BORDA.x + BORDA.esp + BORDA.larga / 2, FUNDOS = BORDA.z0 - BORDA.esp - BORDA.larga / 2;
/** Centro de cada lote. O terceiro número diz para onde a rua não está: 1 direita, -1 esquerda. */
export const MAPA: Partial<Record<AreaId, readonly (readonly [x: number, z: number, lado: 1 | -1])[]>> = {
  // de quem está mais perto do jogador para o fundo
  caixa: RUAS.flatMap((z) => [[-0.98, z, -1], [0.98, z, 1]] as const),
  esquerda: FILAS.map((z) => [-FAIXA, z, -1] as const),
  direita: FILAS.map((z) => [FAIXA, z, 1] as const),
  // nos fundos, os lotes das pontas olham para fora: a caixa esconderia quem ficasse do lado de dentro
  fundos: [[-0.62, FUNDOS, -1], [0.62, FUNDOS, 1], [-1.7, FUNDOS, 1], [1.7, FUNDOS, -1]],
  varanda: [-0.98, -2.24].flatMap((z) => [[-0.86, PORTAO_Z + z, -1], [0.86, PORTAO_Z + z, 1], [-2.3, PORTAO_Z + z, -1], [2.3, PORTAO_Z + z, 1]] as const),
};
export const temChao = (a: AreaId): boolean => AREAS_PRONTAS.includes(a);
const ponto = (o: Endereco) => MAPA[o.area]?.[o.lote];
export function distancia(a: Endereco, b: Endereco): number { const p = ponto(a), q = ponto(b); return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : Infinity; }
export const mesmo = (a: Endereco, b: Endereco): boolean => a.area === b.area && a.lote === b.lote;
const perto = (de: Endereco, l: readonly Erguido[]): Erguido[] => l.filter((x) => !mesmo(x, de)).map((x) => [distancia(de, x), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/** As `n` moradias mais próximas de um endereço, sem contar a dele. */
export const casasPerto = (c: Cidade, de: Endereco, n: number, l = moradias(c)): Erguido[] => perto(de, l).slice(0, n);
const lado = (de: Endereco, l: readonly Erguido[]): Erguido[] => perto(de, l).slice(0, VIZINHOS.quantas).filter((x) => distancia(de, x) <= VIZINHOS.longe);
/** As moradias cujo lote encosta neste. É sempre de mão dupla: se uma é vizinha, a outra também é. */
export function vizinhas(c: Cidade, de: Endereco, l = moradias(c)): Erguido[] {
  return perto(de, l).filter((x) => distancia(de, x) <= VIZINHOS.longe && (lado(de, l).includes(x) || lado(x, [...l, { ...de, predio: x.predio }]).some((y) => mesmo(y, de))));
}
