// O rumo de quem chega: morador, que paga o imposto inteiro, ou trabalhador, que paga metade e ajuda a caixa onde mora.
// O efeito vale só na caixa dele e não soma com outro igual. Em greve, ninguém trabalha.
import { RUMO, type AreaId } from './precos.ts';
import { QUE_CHEGAM, type Tipo } from './conteudo/index.ts';
import type { Cidade, Morador, Rumo } from './cidade.ts';

export const podeEscolher = (t: Tipo): boolean => QUE_CHEGAM.includes(t);
export const trabalha = (m: Pick<Morador, 'rumo'>): boolean => m.rumo === 'trabalhador';
/** Há um trabalhador deste tipo ajudando esta caixa agora? */
export function ajuda(c: Cidade, area: AreaId, t: Tipo): boolean {
  const ids = new Set((c.areas[area] ?? []).map((p) => p?.morador)); return c.moradores.some((m) => m.tipo === t && trabalha(m) && !m.greve && m.levado === null && ids.has(m.id));
}
/** Quanto falta para poder trocar de novo. Zero: já pode. */
export const esperaDoRumo = (c: Cidade, m: Morador): number => (m.trocou === undefined ? 0 : Math.max(0, m.trocou + RUMO.troca - c.relogio));
const achar = (c: Cidade, id: number): Morador | undefined => c.esperando.find((m) => m.id === id) ?? c.moradores.find((m) => m.id === id);
/** A primeira escolha é livre. Depois que ele tem casa, trocar é grátis, uma vez por dia. */
export function escolherRumo(c: Cidade, id: number, rumo: Rumo): boolean {
  const m = achar(c, id);
  if (!m || !podeEscolher(m.tipo) || (m.rumo ?? null) === rumo) return false;
  const mora = c.moradores.includes(m), muda = (m.rumo ?? 'morador') !== rumo;
  if (mora && muda && esperaDoRumo(c, m) > 0) return false;
  if (mora && muda) m.trocou = c.relogio;
  m.rumo = rumo; return true;
}
