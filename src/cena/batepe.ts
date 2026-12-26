// A reclamação em coro: cada brinquedo respira fundo, bate o pé e vira as costas, do jeito dele.
import { fazer } from '../bonecos/boneco';
import { cruzar, encarar } from '../bonecos/palhaco/gestos';
import type { Contexto } from '../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../bonecos/palhaco/rosto';
import { olhar as olharRobo } from '../bonecos/robo/gestos';
import type { CtxRobo } from '../bonecos/robo/modelo';
import { CARAS_ROBO } from '../bonecos/robo/rosto';
import { olhar as olharUrso } from '../bonecos/urso/gestos';
import type { CtxUrso } from '../bonecos/urso/modelo';
import { CARAS_URSO } from '../bonecos/urso/rosto';
import { janela, misturar, suave, trilha } from '../nucleo/matematica';
import { CORO as R } from './coro';

/** `t` é o tempo da cena; `u`, o mesmo tempo com o atraso de cada um; `vira`, quanto ele já está de costas. */
function forcas(t: number, u: number) {
  const k = suave(u / 0.16) * (1 - suave((t - R.fim + 0.5) / 0.4)), pisca = janela(t, R.pisca, R.pisca + 0.07, 0.04), respira = trilha(t, R.respira, 0, R.bate - 0.1, 1, R.bate, 0), v = t - R.bate, bate = v > 0 ? Math.exp(-v * 7) * Math.cos(v * 24) : 0;
  return { k, pisca, respira, bate, grita: janela(t, R.bate - 0.02, R.bate + 0.4, 0.05), pe: Math.max(0, trilha(t, R.respira + 0.1, 0, R.bate - 0.06, 1, R.bate, 0)) };
}
export function bravoRobo(x: CtxRobo, t: number, u: number, vira: number): void {
  const { p, m } = x, f = forcas(t, u);
  olharRobo(x, f.k * (1 - vira), 0.85); p.cabP += 0.3 * vira; p.amassa *= 1 + 0.12 * f.respira - 0.2 * f.bate; fazer(p, CARAS_ROBO.bravo, f.k); x.boca = f.grita > 0.3 ? 'riso' : f.k > 0.3 ? 'brava' : 'sorriso';
  p.palpE *= 1 - f.pisca; p.palpD *= 1 - f.pisca; p.cy += 0.05 * f.respira - 0.05 * f.bate; p.p1y += 0.2 * f.pe; p.rola -= 0.09 * f.pe; p.tampa += 0.4 * Math.max(0, f.bate); p.frente += 0.12 * f.grita - 0.08 * f.respira; p.treme = 0.5 * f.grita;
  for (const i of [0, 1]) Object.assign(m[i], { x: misturar(m[i].x, 0.12, f.k), y: misturar(m[i].y, 0.22, f.k), z: (i ? -1 : 1) * misturar(0.6, 0.56, f.k), livre: 1 });
}
export function bravoUrso(x: CtxUrso, t: number, u: number, vira: number): void {
  const { p, m } = x, f = forcas(t, u);
  olharUrso(x, f.k * (1 - vira), 0.8); p.cabP += 0.3 * vira; fazer(p, CARAS_URSO.bravo, f.k); p.boca = 0.8 * f.grita;
  p.palpE *= 1 - f.pisca; p.palpD *= 1 - f.pisca; p.barriga += 0.7 * f.respira; p.cy += 0.04 * f.respira; p.p1y += 0.17 * f.pe; p.rola -= 0.1 * f.pe; p.amassa *= 1 + 0.12 * f.respira - 0.24 * f.bate; p.frente += 0.12 * f.grita;
  for (const i of [0, 1]) Object.assign(m[i], { x: misturar(m[i].x, 0.16, f.k), y: misturar(m[i].y, 0.05, f.k), z: (i ? -1 : 1) * misturar(0.5, 0.42, f.k), dobra: misturar(m[i].dobra, 0.3, f.k) });
}
export function bravoPalhaco(x: Contexto, t: number, u: number, vira: number): void {
  const { p, m } = x, f = forcas(t, u);
  encarar(x, f.k * (1 - vira)); p.cabP += 0.3 * vira; fazerCara(p, CARAS.bravo, f.k); p.boca = misturar(p.boca, 0.9, f.grita); if (f.pisca > 0.5) p.palpE = p.palpD = 0;
  cruzar(m, f.k); p.alt += 0.32 * f.respira - 0.45 * f.grita; p.s1y += 0.16 * f.pe; p.s1r += 0.2 * f.pe; p.freio = 0.5 * f.k; p.chY += 0.3 * Math.max(0, f.bate); p.bAperta *= 1 - 0.16 * f.bate;
}
/** Quanto cada um já virou as costas no instante t. */
export const deCostas = (t: number, atraso: number): number => suave((t - R.costas - atraso * 0.5) / 0.42) * (1 - suave((t - R.fim + 0.45) / 0.4));
