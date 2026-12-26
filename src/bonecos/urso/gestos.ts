// Movimentos que o urso repete em qualquer cena: balançar, roncar, amassar e soltar algodão.
import { janela, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import type { CtxUrso, MaoUrso } from './modelo';
import { RONCO } from './tempos';

export type Quadro = (x: CtxUrso) => void;
export const mao = (h: MaoUrso, alvo: Partial<MaoUrso>): void => { Object.assign(h, alvo); };

/** Vira para o jogador, com a cabeça devagar e os olhos na frente. */
export function olhar({ p, olhoY, olhoP }: CtxUrso, k = 1, cabeca = 0.55): void {
  p.cabY += olhoY * cabeca * k; p.cabP += olhoP * cabeca * k;
  p.olhoX = misturar(p.olhoX, limitar(olhoY * (1 - cabeca) * 2.4, -1, 1), k); p.olhoY = misturar(p.olhoY, limitar(olhoP * (1 - cabeca) * 2.4, -1, 1), k);
}
/** Balanço de quem está de pé por costume. */
export function balanco({ p, t }: CtxUrso, k = 1): void {
  p.rola += 0.035 * k * Math.sin(t * 1.25); p.cabT += 0.05 * k * Math.sin(t * 1.25 - 0.8); p.barriga += 0.14 * k * (0.5 + 0.5 * Math.sin(t * 2.1)); p.cy -= 0.006 * k * (1 + Math.sin(t * 2.1));
}
/** Ronco: a barriga enche, a boca treme e, na volta, a bolha cresce no nariz. `u` vai de 0 a 1. */
export function ronco({ p, c }: CtxUrso, u: number, k = 1): void {
  if (u < 0 || u >= 1) return;
  const cheio = suave(u / 0.44) * (1 - suave((u - 0.5) / 0.46)), puxa = janela(u, 0.02, 0.42, 0.05);
  p.barriga += 0.62 * cheio * k; p.pesc += 0.02 * cheio * k; p.cabP += 0.1 * cheio * k; p.cy += 0.012 * cheio * k;
  p.boca = Math.max(p.boca, k * puxa * (0.26 + 0.1 * Math.sin(c * 74))); p.larga = 1; p.franze = Math.max(p.franze, 0.5 * puxa * k);
  p.bolha = k * trilha(u, 0, 1, 0.42, 0.16, 0.52, 0.16, 0.97, 1);
}
/** Vários roncos seguidos. Devolve verdadeiro enquanto algum acontece. */
export function roncos(x: CtxUrso, quando: readonly number[], k = 1): boolean {
  let sim = false;
  for (const q of quando) { const u = (x.c - q) / RONCO; if (u >= 0 && u < 1) { ronco(x, u, k); sim = true; } }
  return sim;
}
/** Um passo de urso: `n` conta os passos, `u` vai de 0 a 1 dentro dele. O corpo inteiro cai de um pé para o outro. */
export function passada({ p }: CtxUrso, n: number, u: number, S: number, k = 1, alto = 0.13): void {
  const e = suave(u), par = n % 2 === 0, lado = par ? 1 : -1, ar = Math.sin(Math.PI * u), vai = S * (e - 0.5) * k, fica = S * (0.5 - e) * k;
  p.p1x += par ? fica : vai; p.p2x += par ? vai : fica;
  if (par) { p.p2y += alto * ar * k; p.p2r += 0.35 * ar * k; } else { p.p1y += alto * ar * k; p.p1r += 0.35 * ar * k; }
  p.rola -= lado * 0.13 * ar * k; p.cz += lado * 0.05 * ar * k; p.cabT += lado * 0.13 * ar * k; p.cy -= 0.02 * (1 - ar) * k;
}
/** Queda de pano: bate, amassa e assenta sem quicar. */
export function amassar({ p }: CtxUrso, v: number, forca = 1): void { if (v > 0) p.amassa *= 1 - 0.24 * forca * Math.exp(-v * 7) * Math.cos(v * 17); }
/** Poeira e um tufo de algodão por alguma costura. */
export function fumf({ b }: CtxUrso, x: number, z: number, algodao = true): void {
  for (const s of [1, -1]) b.soltarDe('poeira', 'raiz', x, 0.06, z + s * 0.3, 0.3, 0.35, s, 1.1);
  if (algodao) b.soltarDe('algodao', 'raiz', x, 0.3, z, 0, 1, 0.1, 0.7);
}
