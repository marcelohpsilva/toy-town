// A língua corporal que os dez brinquedos têm em comum. As cenas são escritas uma vez, nestas palavras; cada corpo traduz do jeito dele.
// Medidas em palmos do próprio brinquedo. As mãos se medem em braços: 1 é o braço todo esticado, a partir do ombro, e z positivo é para fora.
import { limitar, misturar } from '../nucleo/matematica';

export type Cara = 'normal' | 'feliz' | 'gargalha' | 'bravo' | 'furioso' | 'susto' | 'triste' | 'sono' | 'dorme' | 'sonso' | 'orgulho' | 'esforco' | 'desconfiado';

export interface Pose {
  /** Passeio pela cena. */
  x: number; y: number; z: number; giro: number;
  /** 0 em pé, 1 agachado. */
  abaixa: number; frente: number; rola: number; gira: number;
  /** Altura do corpo: abaixo de 1 achata e alarga. */
  amassa: number; pesc: number; cabP: number; cabY: number; cabT: number;
  boca: number; larga: number; riso: number; palpE: number; palpD: number; sobE: number; sobD: number; raiva: number; olhoX: number; olhoY: number; pupila: number;
  p1x: number; p1y: number; p1r: number; p2x: number; p2y: number; p2r: number;
  /** O corpo inteiro tomba para a frente ou para o lado. */
  tomba: number; tombaZ: number; treme: number;
  // o que só alguns têm
  /** Urso: barriga cheia e bolha de sono. */
  barriga: number; bolha: number;
  /** Palhaço: caixa fechada, mola esticada, manivela e chapéu no ar. */
  fecha: number; mola: number; manivela: number; chapeu: number;
  /** Robô: antena caída e lata quente. */
  antena: number; calor: number;
  /** Carrinho: giro das rodas. Dinossauro: rabo para o lado e para cima. */
  roda: number; rabo: number; raboY: number;
  /** Massinha: cresce e engorda, medidos em vezes. */
  alto: number; largo: number;
}
export const POSE: Readonly<Pose> = {
  x: 0, y: 0, z: 0, giro: 0, abaixa: 0, frente: 0, rola: 0, gira: 0, amassa: 1, pesc: 0, cabP: 0, cabY: 0, cabT: 0,
  boca: 0, larga: 1, riso: 0.35, palpE: 0.9, palpD: 0.9, sobE: 0.2, sobD: 0.2, raiva: 0, olhoX: 0, olhoY: 0, pupila: 1,
  p1x: 0, p1y: 0, p1r: 0, p2x: 0, p2y: 0, p2r: 0, tomba: 0, tombaZ: 0, treme: 0,
  barriga: 0, bolha: 0, fecha: 0, mola: 0, manivela: 0, chapeu: 0, antena: 0, calor: 0, roda: 0, rabo: 0, raboY: 0, alto: 1, largo: 1,
};
/** Estas mudam de uma vez, sem amaciar. */
export const DIRETO = new Set<keyof Pose>(['x', 'y', 'z', 'giro', 'roda', 'manivela', 'treme', 'tomba', 'tombaZ', 'mola']);

export interface MaoG { em: 'ombro' | 'cabeca' | 'raiz'; x: number; y: number; z: number; /** 0 caída ao lado do corpo, 1 no lugar pedido. */ k: number }
export interface Gesto {
  p: Pose; m: [MaoG, MaoG]; cara: Cara; forca: number;
  /** Para onde fica o jogador e o outro brinquedo: para o lado +Z e para cima. */
  olhoY: number; olhoP: number; outroY: number; outroP: number;
  /** Peças que caíram, em palmos do tronco: a cabeça (lugar e tombo) e cada braço (ombro e pulso). Só os sete novos se desmontam assim. */
  fora: { cabeca: readonly [x: number, y: number, z: number, rola: number, vira: number] | null; bracos: [BracoFora | null, BracoFora | null] };
}
export type BracoFora = readonly [ox: number, oy: number, oz: number, px: number, py: number, pz: number];
export const novoGesto = (): Gesto => ({ p: { ...POSE }, m: [{ em: 'ombro', x: 0, y: -1, z: 0.1, k: 0 }, { em: 'ombro', x: 0, y: -1, z: 0.1, k: 0 }], cara: 'normal', forca: 1, olhoY: 0, olhoP: 0, outroY: 0, outroP: 0, fora: { cabeca: null, bracos: [null, null] } });

export const CARAS: Record<Cara, Partial<Pose>> = {
  normal: {},
  feliz: { riso: 1, palpE: 0.82, palpD: 0.82, sobE: 0.5, sobD: 0.5, boca: 0.12 },
  gargalha: { riso: 1, palpE: 0.05, palpD: 0.05, sobE: 0.9, sobD: 0.9, boca: 0.85, larga: 1.15 },
  bravo: { riso: -0.8, palpE: 0.62, palpD: 0.62, sobE: -0.5, sobD: -0.5, raiva: 0.9 },
  furioso: { riso: -0.9, palpE: 0.72, palpD: 0.72, sobE: -0.6, sobD: -0.6, raiva: 1.2, boca: 0.5, larga: 1.1, pupila: 0.8 },
  susto: { riso: -0.1, palpE: 1.25, palpD: 1.25, sobE: 1.1, sobD: 1.1, raiva: -0.3, boca: 0.6, larga: 0.6, pupila: 0.6 },
  triste: { riso: -0.7, palpE: 0.65, palpD: 0.65, sobE: 0.5, sobD: 0.5, raiva: -1 },
  sono: { riso: 0.1, palpE: 0.38, palpD: 0.3, sobE: 0.2, sobD: 0.1, raiva: -0.5 },
  dorme: { riso: 0.3, palpE: 0, palpD: 0, sobE: 0, sobD: 0, raiva: -0.5 },
  sonso: { riso: 0.6, palpE: 0.75, palpD: 0.95, sobE: 0.1, sobD: 0.9, raiva: -0.4, olhoX: 0.7, olhoY: 0.4 },
  orgulho: { riso: 0.9, palpE: 0.04, palpD: 0.04, sobE: 0.8, sobD: 0.8, raiva: -0.2 },
  esforco: { riso: -0.5, palpE: 0.1, palpD: 0.1, sobE: -0.3, sobD: -0.3, raiva: 0.5, larga: 0.7 },
  desconfiado: { riso: -0.2, palpE: 0.5, palpD: 0.85, sobE: -0.4, sobD: 0.8, raiva: 0.2, larga: 0.75 },
};

// ---------- gestos curtos, para as cenas lerem como roteiro ----------
/** Mão `i` (0 é a do lado +Z) num ponto medido em braços. */
export function mao(g: Gesto, i: 0 | 1, x: number, y: number, z: number, k = 1, em: MaoG['em'] = 'ombro'): void {
  const h = g.m[i];
  if (k <= 0) return;
  if (h.k > 0.001 && h.em === em) { h.x = misturar(h.x, x, k); h.y = misturar(h.y, y, k); h.z = misturar(h.z, z, k); h.k = Math.max(h.k, k); } else Object.assign(h, { em, x, y, z, k });
}
export const maos = (g: Gesto, x: number, y: number, z: number, k = 1): void => { mao(g, 0, x, y, z, k); mao(g, 1, x, y, z, k); };
export const cara = (g: Gesto, c: Cara, forca = 1): void => { if (forca > 0.03) { g.cara = c; g.forca = forca; } };
/** Olha para a câmera ou para o outro, dividindo entre a cabeça e as pupilas. */
export function encara(g: Gesto, k = 1, outro = false): void {
  const y = outro ? g.outroY : g.olhoY, q = outro ? g.outroP : g.olhoP;
  g.p.cabY = misturar(g.p.cabY, limitar(y * 0.7, -1.1, 1.1), k); g.p.cabP = misturar(g.p.cabP, q * 0.5, k);
  g.p.olhoX = misturar(g.p.olhoX, limitar(y * 0.6, -1, 1), k); g.p.olhoY = misturar(g.p.olhoY, limitar(q * 0.7, -1, 1), k);
}
/** Braços cruzados de quem está de mal. */
export function cruza(g: Gesto, k = 1): void { mao(g, 0, 0.5, -0.28, -0.42, k); mao(g, 1, 0.56, -0.4, -0.38, k); }
export const naCintura = (g: Gesto, k = 1): void => maos(g, 0.08, -0.55, 0.32, k);
