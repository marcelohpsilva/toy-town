// Movimentos que o robô repete em qualquer cena: olhar em tranco, tiques e o passo duro.
import { limitar, mec, misturar, suave } from '../../nucleo/matematica';
import type { CtxRobo, MaoRobo } from './modelo';

export type Quadro = (x: CtxRobo) => void;

/** Vira para o jogador: primeiro a cabeça, em tranco, e os olhos completam. */
export function olhar({ p, olhoY, olhoP }: CtxRobo, k = 1, cabeca = 0.6): void {
  p.cabY += olhoY * cabeca * k; p.cabP += olhoP * cabeca * k;
  p.olhoX = misturar(p.olhoX, limitar(olhoY * (1 - cabeca) * 2.2, -1, 1), k); p.olhoY = misturar(p.olhoY, limitar(olhoP * (1 - cabeca) * 2.2, -1, 1), k);
}
export const mao = (h: MaoRobo, alvo: Partial<MaoRobo>): void => { Object.assign(h, alvo); };
/** Garra em pé ao lado da cabeça, pronta para acenar ou discursar. */
export const ERGUIDA = { esp: 'corpo', x: 0.16, y: 0.93, z: 0.98, garra: 0.8 } as const;
/** Pequenos cliques de quem nunca fica completamente parado. */
export function tique({ p, t }: CtxRobo, k = 1): void {
  const n = Math.floor(t / 1.7), u = t - n * 1.7, a = [0.05, -0.06, 0.02, -0.03][n % 4], b = [0.05, -0.06, 0.02, -0.03][(n + 3) % 4];
  p.cabT += k * mec(u, 0, b, 0.07, a);
  p.cy += k * 0.006 * Math.sin(t * 3.1);
}
/** Um passo: `n` conta os passos, `u` vai de 0 a 1 dentro dele. O pé de fora sobe e o corpo inteiro balança junto. */
export function passo({ p, m }: CtxRobo, n: number, u: number, S: number, k = 1, alto = 0.12): void {
  const e = suave((u - 0.12) / 0.68), par = n % 2 === 0, lado = par ? 1 : -1, ar = Math.sin(Math.PI * limitar((u - 0.08) / 0.74, 0, 1));
  const vai = S * (e - 0.5) * k, fica = S * (0.5 - e) * k;
  p.p1x += par ? fica : vai; p.p2x += par ? vai : fica;
  if (par) { p.p2y += alto * ar * k; p.p2r += 0.16 * ar * k; } else { p.p1y += alto * ar * k; p.p1r += 0.16 * ar * k; }
  p.rola -= lado * 0.11 * ar * k; p.cz += lado * 0.035 * ar * k; p.cabT += lado * 0.12 * ar * k;
  const bate = u > 0.8 ? Math.exp(-(u - 0.8) * 22) : 0;
  p.cy -= 0.018 * bate * k; p.pesc -= 0.012 * bate * k; p.tampa += 0.09 * bate * k;
  m[0].x += lado * misturar(-0.17, 0.17, e) * k; m[1].x -= lado * misturar(-0.17, 0.17, e) * k;
  m[0].z += 0.03 * k; m[1].z -= 0.03 * k;
}
