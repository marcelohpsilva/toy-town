// O quartel: a tropa, o treino e o escudo. O escudo guarda a hora em que acaba, na idade da cidade; ele não impede a Snow de vir, só de levar.
import { QUARTEL, type AreaId } from './precos.ts';
import { lugarDaCaixa } from './mapa.ts';
import { ARMAS, type ArmaId } from './conteudo/index.ts';
import { achar, caixasAbertas, pagar, type Boneco, type Cidade, type Preco, type Soldado } from './cidade.ts';

const nivelDoQuartel = (c: Cidade): number => Math.min(QUARTEL.niveis.length, achar(c, 'quartel')?.predio.nivel ?? 0);
/** Dois soldados por caixa aberta: o nível do quartel não entra mais nesta conta. */
export const lotacao = (c: Cidade): number => (nivelDoQuartel(c) ? QUARTEL.porPosto * caixasAbertas(c).length : 0);
export const cabeSoldado = (c: Cidade): boolean => c.tropa.length < lotacao(c);
/** Quem guarda esta caixa, e quem está no quartel à espera de um posto. */
export const daGuarda = (c: Cidade, area: AreaId): Soldado[] => c.tropa.filter((s) => s.posto === area);
export const semPosto = (c: Cidade): Soldado[] => c.tropa.filter((s) => s.posto === undefined);
/** O posto mais vazio, para onde vai quem ninguém mandou. */
const maisVazio = (c: Cidade): AreaId | undefined => caixasAbertas(c).filter((a) => c.postos.includes(a) && daGuarda(c, a).length < QUARTEL.porPosto).sort((a, b) => daGuarda(c, a).length - daGuarda(c, b).length)[0];
export const podePosto = (c: Cidade, area: AreaId): boolean => !!achar(c, 'quartel') && !!c.areas[area] && !c.postos.includes(area);
/** Ergue o posto num canto da caixa, sem gastar lote. Quem estava sobrando no quartel já vai para lá. */
export function erguerPosto(c: Cidade, area: AreaId): boolean {
  if (!podePosto(c, area) || !pagar(c, { quanto: QUARTEL.posto, moeda: 'sucata' })) return false;
  c.postos.push(area); for (const s of semPosto(c).slice(0, QUARTEL.porPosto)) s.posto = area; return true;
}
/** Manda um soldado para um posto com lugar. */
export function mandar(c: Cidade, id: number, area: AreaId): boolean {
  const s = c.tropa.find((x) => x.id === id);
  if (!s || s.posto === area || !c.postos.includes(area) || daGuarda(c, area).length >= QUARTEL.porPosto) return false;
  s.posto = area; return true;
}
/** Os mais perto desta caixa, para vir correndo quando ela não tem guarda. */
export function maisPerto(c: Cidade, area: AreaId): Soldado[] {
  const o = lugarDaCaixa(area), q = achar(c, 'quartel')?.area ?? 'encomenda', longe = (s: Soldado) => { const l = lugarDaCaixa(s.posto ?? q); return Math.hypot(l.x - o.x, l.z - o.z); };
  return [...c.tropa].sort((a, b) => longe(a) - longe(b) || a.id - b.id).slice(0, QUARTEL.porPosto);
}
/** Quanto dura um escudo inteiro. Vem só do nível do quartel, nunca do tamanho da tropa. */
export const escudoInteiro = (c: Cidade): number => { const n = nivelDoQuartel(c); return n ? QUARTEL.niveis[n - 1].escudo : 0; };
const vale = (c: Cidade): boolean => c.tropa.length > 0 && nivelDoQuartel(c) > 0;
export const protegida = (c: Cidade): boolean => vale(c) && c.escudo > c.relogio;
/** Milissegundos de escudo que ainda faltam. */
export const escudoResta = (c: Cidade): number => (vale(c) ? Math.max(0, c.escudo - c.relogio) : 0);
/** Só se paga a parte que falta. Null quando não há o que recarregar. */
export function precoDaRecarga(c: Cidade): Preco | null {
  const cheio = escudoInteiro(c), falta = cheio - escudoResta(c);
  return !vale(c) || falta < 1000 ? null : { quanto: Math.max(1, Math.ceil((QUARTEL.niveis[nivelDoQuartel(c) - 1].recarga * falta) / cheio - 1e-9)), moeda: 'sucata' };
}
/** O escudo volta ao tempo máximo. Os tempos nunca se somam. */
export function recarregar(c: Cidade): boolean { const p = precoDaRecarga(c); if (!p || !pagar(c, p)) return false; c.escudo = c.relogio + escudoInteiro(c); return true; }
/** O brinquedo da oficina veste a farda. O primeiro já chega com o escudo cheio. */
export function alistar(c: Cidade, b: Boneco): Soldado {
  const posto = maisVazio(c), s: Soldado = { ...b, arma: 'tenis', junta: 0, ...(posto ? { posto } : {}) }, primeiro = !c.tropa.length;
  c.tropa.push(s);
  if (primeiro) c.escudo = Math.max(c.escudo, c.relogio + escudoInteiro(c));
  return s;
}
export const ensina = (c: Cidade, a: ArmaId): boolean => nivelDoQuartel(c) >= ARMAS[a].nivel;
/** Troca o tiro do soldado, quantas vezes quiser. */
export function treinar(c: Cidade, id: number, a: ArmaId): boolean {
  const s = c.tropa.find((x) => x.id === id);
  if (!s || s.arma === a || !ensina(c, a) || !pagar(c, { quanto: QUARTEL.treino, moeda: 'sucata' })) return false;
  s.arma = a; return true;
}
