// Gestos que o palhaço repete em várias animações: mãos, braços cruzados e o olhar para o jogador.
import { limitar, misturar } from '../../nucleo/matematica';
import type { Contexto, PoseMao } from './modelo';

export const mao = (o: Partial<PoseMao>): PoseMao => ({ esp: 'corpo', x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, dobra: 0.1, aponta: 0, abre: 0.4, polegar: 0.1, ...o });
/** Passa de uma pose de mão para outra. Se os espaços forem diferentes, troca no meio; a mão desliza sozinha. */
export function levar(a: PoseMao, b: PoseMao, k: number): PoseMao {
  if (k <= 0) return a;
  if (k >= 1) return b;
  if (a.esp !== b.esp) return k < 0.5 ? a : b;
  const r = { ...b };
  for (const n of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'dobra', 'aponta', 'abre', 'polegar'] as const) r[n] = misturar(a[n], b[n], k);
  return r;
}

/** Olha para a câmera, dividindo entre cabeça e pupilas. */
export function encarar(x: Contexto, k = 1): void {
  x.p.cabY = misturar(x.p.cabY, x.olhoY * 0.62, k);
  x.p.cabP = misturar(x.p.cabP, x.olhoP * 0.5, k);
  x.p.olhoX = misturar(x.p.olhoX, limitar(x.olhoY * 0.7, -1, 1), k);
  x.p.olhoY = misturar(x.p.olhoY, limitar(x.olhoP * 0.7, -1, 1), k);
}

/** Braços abertos ao lado do corpo, palmas para a câmera. */
export const aberto = (s: number, alto = 0.25, largo = 0.78): PoseMao => mao({ x: 0.16, y: alto, z: s * largo, rx: s * 1.05, rz: -0.1, abre: 0.9, dobra: 0.02, polegar: 0 });

/** Braços cruzados, com força k. */
export function cruzar(m: PoseMao[], k: number): void {
  m[0] = levar(m[0], mao({ x: 0.36, y: 0.13, z: -0.17, rx: -1.5, rz: -0.25, dobra: 0.7, polegar: 0.7 }), k);
  m[1] = levar(m[1], mao({ x: 0.42, y: 0.05, z: 0.17, rx: 1.5, rz: -0.25, dobra: 0.7, polegar: 0.7 }), k);
}
