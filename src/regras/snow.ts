// A Snow apronta: quando ela vem, que artes faz, o que cada uma estraga e quem reclama depois. São visitas leves, fora da conta das catástrofes.
import { SNOW } from './precos.ts';
import { abriga, casaDe, dado, moradias, moradorDe, quebradosDaCasa, receber, type Carta, type Cidade, type Endereco, type Erguido, type Montinho, type Morador } from './cidade.ts';
import type { ComodoId } from './conteudo/index.ts';
import { reclamarDaSnow } from './correio.ts';
import { adversarios } from './humor.ts';
import { vizinhas } from './mapa.ts';
import { novoMontinho } from './quintal.ts';

/** Uma arte: revira o lixo, derruba a cerca, rola no quintal, late na janela ou corre com alguém na boca. */
export type Arte = { que: 'lixo' } | { que: 'cerca' | 'rola' | 'late'; onde: Endereco } | { que: 'leva'; onde: Endereco; quem: number };
/** O que a arte deu: sucata espalhada, um cômodo no chão ou um tiro do lança-bolinhas, que às vezes acerta o vizinho. */
export interface Feito { montinhos: Montinho[]; quebrou: ComodoId | null; espantada: boolean; acertou: number | null }

export const snowPronta = (c: Cidade): boolean => c.snow.espera <= 0;
/** Os dados dela contam as visitas, e não as horas: duas visitas seguidas nunca saem iguais por acaso do relógio. */
const sorte = (c: Cidade, ...assunto: (string | number)[]): number => dado(c, 0, 'snow', c.snow.visitas, ...assunto);
const um = <T,>(l: readonly T[], x: number): T => l[Math.min(l.length - 1, Math.floor(x * l.length))];
/** Quem mora ali tem alarme de galinha: ouviu a Snow de longe e está escondido. */
const escondido = (x: Erguido): boolean => x.predio.utensilios.includes('alarme');

/** Escolhe uma ou duas artes. Nunca repete as da última visita se houver outra coisa para aprontar. */
export function planejar(c: Cidade): Arte[] {
  const casas = moradias(c).filter((x) => moradorDe(c, x.predio)), quer = 1 + (sorte(c, 'duas') < SNOW.duas ? 1 : 0), l: Arte[] = [];
  const nomes: Arte['que'][] = casas.length ? ['lixo', 'leva', 'cerca', 'rola', 'late'] : ['lixo'], novas = nomes.filter((n) => !c.snow.ultimas.includes(n));
  // na primeira visita com gente em casa, a piada é ela correndo com alguém na boca
  const fila = (novas.length ? novas : nomes).map((n) => [n === 'leva' && c.snow.visitas < 3 ? -1 : sorte(c, n), n] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const que of fila) {
    if (l.length >= quer) break;
    if (que === 'lixo') { l.push({ que }); continue; }
    const cabe = que === 'leva' ? casas.filter((x) => !escondido(x)) : casas;
    if (!cabe.length) continue;
    const x = um(cabe, sorte(c, que, 'onde')), onde = { area: x.area, lote: x.lote };
    l.push(que === 'leva' ? { que, onde, quem: x.predio.morador! } : { que, onde });
  }
  c.snow.ultimas = l.map((a) => a.que);
  // quem está na boca vem por último: é o final da cena
  return l.sort((a, b) => Number(a.que === 'leva') - Number(b.que === 'leva'));
}

/** Cerca e quintal só caem inteiros quando a casa está em ordem e ela não exagerou no resto da cidade. */
function desarruma(c: Cidade, x: Erguido, k: ComodoId): ComodoId | null {
  const dela = moradias(c).reduce((n, y) => n + quebradosDaCasa(y.predio).filter((q) => y.predio.comodos[q].snow).length, 0);
  if (quebradosDaCasa(x.predio).length || dela >= SNOW.juntas) return null;
  Object.assign(x.predio.comodos[k], { quebrou: c.relogio, snow: true });
  return k;
}
/** A arte acontece. Casa com lança-bolinhas se defende sozinha, com a pontaria que tem. */
export function aprontar(c: Cidade, a: Arte): Feito {
  const f: Feito = { montinhos: [], quebrou: null, espantada: false, acertou: null };
  if (a.que === 'lixo') { for (let i = 0; i < SNOW.lixo.montinhos; i++) { const m = novoMontinho(c, false, SNOW.lixo.vale); if (m) f.montinhos.push(m); } return f; }
  const p = c.areas[a.onde.area]?.[a.onde.lote];
  if (!p || !abriga(p)) return f;
  const x: Erguido = { ...a.onde, predio: p };
  if (p.utensilios.includes('lancaBolinhas')) {
    f.espantada = true;
    const v = sorte(c, 'mira', a.que) < SNOW.mira.erra ? moradorDe(c, vizinhas(c, x).find((y) => moradorDe(c, y.predio))?.predio) : undefined;
    if (v) { v.humor = Math.max(0, v.humor - SNOW.mira.tira); f.acertou = v.id; }
    return f;
  }
  if (a.que === 'cerca') f.quebrou = desarruma(c, x, 'cerca');
  if (a.que === 'rola' && c.prefeitura >= SNOW.pesaDesde) f.quebrou = desarruma(c, x, 'quintal');
  return f;
}
/** Quem foi solto com um toque agradece com o que tinha no bolso. Largado, só resmunga. */
export function soltar(c: Cidade, id: number, resgatado: boolean): number {
  const m = c.moradores.find((x) => x.id === id);
  if (!m || !resgatado) return 0;
  m.humor = Math.min(100, m.humor + SNOW.resgate.humor);
  return receber(c, 'sucata', SNOW.resgate.sucata);
}
/** Um susto, e ela larga o que tinha na boca. */
export const derrubar = (c: Cidade): number => receber(c, 'sucata', SNOW.sucata);

/** Ela foi embora. Marca a próxima visita e, às vezes, alguém escreve reclamando. */
export function irEmbora(c: Cidade, vitima: number | null = null): Carta | null {
  const conta = sorte(c, 'volta');
  c.snow.espera = SNOW.de + conta * (SNOW.ate - SNOW.de);
  c.snow.visitas++;
  // as brigas entre vizinhos vêm antes: enquanto a primeira carta não chegou, ninguém fala da Snow
  if (!c.marcos.includes('primeiraCarta') || c.snow.cartas >= SNOW.cartas || sorte(c, 'carta') >= SNOW.chance) return null;
  const livres = c.moradores.filter((m) => !c.cartas.some((k) => k.de === m.id && !k.elogio)), m: Morador | undefined = livres.find((x) => x.id === vitima) ?? (livres.length ? um(livres, sorte(c, 'quem')) : undefined), casa = m && casaDe(c, m.id);
  return m && casa ? reclamarDaSnow(c, m, adversarios(c, casa, m)[0] ?? null) : null;
}
