// O quartel: a tropa, o treino e o escudo. O escudo guarda a hora em que acaba, na idade da cidade; ele não impede a Snow de vir, só de levar.
import { QUARTEL } from './precos.ts';
import { ARMAS, type ArmaId } from './conteudo/index.ts';
import { achar, pagar, type Boneco, type Cidade, type Preco, type Soldado } from './cidade.ts';

const nivelDoQuartel = (c: Cidade): number => Math.min(QUARTEL.niveis.length, achar(c, 'quartel')?.predio.nivel ?? 0);
export const lugares = (nivel: number): number => (nivel ? QUARTEL.lugares + nivel - 1 : 0);
export const cabeSoldado = (c: Cidade): boolean => c.tropa.length < lugares(nivelDoQuartel(c));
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
  const s: Soldado = { ...b, arma: 'tenis', junta: 0 }, primeiro = !c.tropa.length;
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
