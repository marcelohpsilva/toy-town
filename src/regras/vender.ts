// Vender: a construção vai embora e devolve metade do que custou. Quem morava nela nunca some.
import { VENDA } from './precos.ts';
import { abriga, moradias, receber, type Cidade, type Endereco, type Erguido, type Morador, type Predio } from './cidade.ts';
import { guardarNoEstoque, reagir, sairDeCasa, trava } from './casa.ts';
import { alvo } from './humor.ts';
import { recolher } from './obras.ts';

export interface Valor { sucata: number; bolinhas: number }
/** Mineradora que sobrou da migração volta pelo valor inteiro. */
export function valorDeVenda(p: Predio): Valor {
  if (p.desligada) return { ...p.gasto };
  const bolinhas = Math.floor(p.gasto.bolinhas * VENDA.parte);
  return p.gasto.bolinhas > 0 ? { bolinhas, sucata: VENDA.sucataPorNivel * p.nivel } : { bolinhas: 0, sucata: Math.floor(p.gasto.sucata * VENDA.parte) };
}
/** Por que não dá para vender, ou null. */
export const naoVende = (c: Cidade, p: Predio): string | null => (abriga(p) && moradias(c).length <= 1 ? 'É a última casa da cidade. Alguém precisa ter onde reclamar.' : null);
/** Para onde o morador iria: a casa vaga em que ele ficaria mais feliz, ou null para a oficina. */
export function destino(c: Cidade, x: Erguido, m: Morador): Erguido | null {
  const l = moradias(c).filter((y) => y.predio !== x.predio && y.predio.morador === null && !trava(m, y.predio)).map((y) => ({ y, a: alvo(c, y, m) })).sort((a, b) => b.a - a.a);
  return l[0]?.y ?? null;
}
export interface Venda { valor: Valor; morador: Morador | null; para: Endereco | null }
export function vender(c: Cidade, o: Endereco): Venda | null {
  const p = c.areas[o.area]?.[o.lote];
  if (!p || naoVende(c, p)) return null;
  const x: Erguido = { area: o.area, lote: o.lote, predio: p }, valor = valorDeVenda(p), m = c.moradores.find((q) => q.id === p.morador) ?? null, casa = m && destino(c, x, m);
  // o que esperava na porta não se perde
  recolher(c, o.area, o.lote);
  if (m && casa) { casa.predio.morador = m.id; delete casa.predio.vago; m.obra = null; if (m.pet && casa.area !== o.area) m.pet.desde = c.relogio; } else if (m) { sairDeCasa(c, x); m.guardado = true; c.esperando.push(m); }
  for (const u of p.utensilios) if (u) guardarNoEstoque(c, u);
  c.areas[o.area]![o.lote] = null;
  receber(c, 'sucata', valor.sucata); receber(c, 'bolinhas', valor.bolinhas);
  reagir(c);
  return { valor, morador: m, para: casa && { area: casa.area, lote: casa.lote } };
}
