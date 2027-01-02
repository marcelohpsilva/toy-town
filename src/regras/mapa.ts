// Quem é vizinho de quem. Vizinho é quem mora na mesma caixa: escolher a caixa de cada um é a decisão mais importante do jogo.
import { AREAS, BAIRROS, CAIXAS, LOTES_POR_CAIXA, type AreaId } from './precos.ts';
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

// ---------- a cidade colada ----------
export interface Lugar { x: number; z: number }
/** De um bairro ao outro: a largura da caixa e a rua, que mede um oitavo dela. */
export const PASSO = { x: 6, z: 6.5 } as const;
/** Coluna e fileira de cada caixa. São três colunas; a primeira caixa fica no centro, e as outras encostam nela na ordem em que abrem. Fileira negativa é para o fundo. */
export const CELULAS: Readonly<Record<AreaId, readonly [coluna: number, fileira: number]>> = {
  encomenda: [0, 0], sapato: [1, 0], cereal: [-1, 0], pizza: [0, -1], videogame: [1, -1], ovos: [-1, -1], cha: [1, 1], tenis: [-1, 1], ferramentas: [0, 2], chapeu: [1, 2], natal: [-1, 2], geladeira: [0, -2], televisao: [1, -2],
};
/** O pátio da oficina e do monte de sucata, na frente da prefeitura. Não é uma caixa: pertence à primeira. */
export const PATIO = [0, 1] as const;
/** Meio da caixa em Z, medido da origem dela. */
const MEIO_Z = (BORDA.z0 + BORDA.z1) / 2;
/** Onde fica, na cidade, o ponto zero de cada caixa. O da primeira é o da cidade. */
export const lugarDaCaixa = (a: AreaId): Lugar => ({ x: CELULAS[a][0] * PASSO.x, z: CELULAS[a][1] * PASSO.z });
/** A caixa que aparece fechada, no lugar dela: a próxima na ordem em que a cidade cresce. */
export const caixaFechada = (c: Cidade): AreaId | null => CAIXAS.find((a) => !c.areas[a]) ?? null;
/** O que falta para ela abrir, em duas linhas curtas. */
export function faltaParaAbrir(c: Cidade, a: AreaId): [string, string] {
  const q = AREAS[a], irma = CAIXAS[CAIXAS.indexOf(a) - 1], cheia = (x: AreaId) => !!c.areas[x]?.every(Boolean);
  if (q.abre !== null) return irma === 'encomenda' && !cheia(irma) && c.prefeitura < 2 ? ['ENCHA A', 'PRIMEIRA CAIXA'] : ['ABRE POR', `${q.abre} DE ${c.prefeitura >= 3 ? 'BOLINHAS' : 'SUCATA'}`];
  return c.prefeitura < BAIRROS[q.bairro].desde ? ['ABRE COM A', `PREFEITURA ${BAIRROS[q.bairro].desde}`] : ['ENCHA A CAIXA', 'AO LADO'];
}
/** O contorno do que já existe, contando o pátio e a caixa fechada. */
export function contorno(l: readonly AreaId[]): { x0: number; x1: number; z0: number; z1: number } {
  const q = [...l.map((a) => CELULAS[a]), PATIO], f = (i: 0 | 1, m: typeof Math.min) => m(...q.map((k) => k[i]));
  return { x0: f(0, Math.min) * PASSO.x + -BORDA.x, x1: f(0, Math.max) * PASSO.x + BORDA.x, z0: f(1, Math.min) * PASSO.z + BORDA.z0, z1: f(1, Math.max) * PASSO.z + BORDA.z1 };
}
/** A caixa da tela: a mais perto do centro. A que já está vale mesmo um pouco mais longe, para não ficar trocando em cima da rua. */
export function caixaMaisPerto(p: Lugar, abertas: readonly AreaId[], atual: AreaId | null = null, apego = 0.5): AreaId {
  const longe = ([c, f]: readonly [number, number]) => Math.max(Math.abs(p.x - c * PASSO.x) / PASSO.x, Math.abs(p.z - MEIO_Z - f * PASSO.z) / PASSO.z), d = (a: AreaId) => Math.min(longe(CELULAS[a]), a === 'encomenda' ? longe(PATIO) : Infinity);
  let melhor: AreaId = abertas[0] ?? 'encomenda', menos = Infinity;
  for (const a of abertas) { const q = d(a) - (a === atual ? apego / PASSO.x : 0); if (q < menos) { menos = q; melhor = a; } }
  return melhor;
}
