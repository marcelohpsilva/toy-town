// Quem é vizinho de quem. Vizinho é quem mora na mesma caixa: escolher a caixa de cada um é a decisão mais importante do jogo.
import { AREAS, CAIXAS, LOTES_POR_CAIXA, type AreaId } from './precos.ts';
import type { Cidade, Endereco, Erguido } from './cidade.ts';
import { caixasAbertas, moradias } from './cidade.ts';

/** Medidas do chão da caixa. As regras e a cena leem a mesma planta. */
export const BORDA = { x: 2.62, z0: -3.2, z1: 2.55, esp: 0.05 } as const;
/** Centro de cada lote, de quem está mais perto do jogador para o fundo. O terceiro número diz para onde a rua não está: 1 direita, -1 esquerda. */
export const LOTES_DA_CAIXA: readonly (readonly [x: number, z: number, lado: 1 | -1])[] = [1.6, -0.35, -2.3].flatMap((z) => [[-1.5, z, -1], [1.5, z, 1]] as const);
export const mesmo = (a: Endereco, b: Endereco): boolean => a.area === b.area && a.lote === b.lote;
export const lotesDe = (a: AreaId): Endereco[] => Array.from({ length: LOTES_POR_CAIXA }, (_, lote) => ({ area: a, lote }));
/** As outras moradias da mesma caixa. É sempre de mão dupla. */
export const vizinhas = (c: Cidade, de: Endereco, l = moradias(c)): Erguido[] => l.filter((x) => x.area === de.area && x.lote !== de.lote);
/** A caixa aberta que vem depois desta; depois da última, a primeira. */
export const seguinte = (c: Cidade, a: AreaId): AreaId | null => { const l = caixasAbertas(c), i = l.indexOf(a); return l.length > 1 ? l[(i + 1) % l.length] : null; };
/** As outras caixas do mesmo bairro, na ordem em que abrem. */
export const irmas = (a: AreaId): AreaId[] => CAIXAS.filter((x) => AREAS[x].bairro === AREAS[a].bairro);
