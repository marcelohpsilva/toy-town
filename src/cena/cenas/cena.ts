// O que toda cena sabe fazer. O Mundo cuida do relógio, dos sons e do dedo; a cena cuida de quem está nela.
import type * as THREE from 'three';
import type { Motivo } from '../paciencia';
import type { Anim, Mundo } from '../mundo';

/** O que está embaixo do dedo. `dado` diz qual deles, quando há vários iguais. */
export interface Alvo { quem: string | null; parte: string; ponto: THREE.Vector3 | null; objeto: THREE.Object3D | null; dado?: number }

export abstract class Cena {
  constructor(protected readonly m: Mundo) {}
  /** Põe os bonecos no lugar e enquadra. `trocou` diz se o jogador veio de outra cena. */
  abstract entrar(anim: Anim, trocou: boolean): void;
  sair(): void {}
  abstract duracao(anim: Anim): number;
  abstract avancar(dt: number, t: number, anim: Anim): void;
  /** Quantas vezes a animação repete antes da próxima. O parado repete para sempre. */
  voltas(anim: Anim): number { return anim === 'parado' ? Infinity : 1; }
  depois(_anim: Anim): Anim { return 'parado'; }
  /** Cena que desenha os bonecos juntos diz ela mesma quem está embaixo do dedo. */
  alvo(_px: number, _py: number): Alvo | null { return null; }
  /** Resposta ao toque. Falso deixa a resposta comum de cada boneco acontecer. */
  tocar(_alvo: Alvo): boolean { return false; }
  /** Animação com que o brinquedo reclama do jogador, se ele souber reclamar disso. */
  queixa(_motivo: Motivo): Anim | null { return null; }
  /** O dedo encostou: verdadeiro se a cena quer o dedo para ela, em vez de girar a câmera. */
  pegar(_x: number, _y: number): boolean { return false; }
  arrastar(_x: number, _y: number): void {}
  soltar(_x: number, _y: number): void {}
}
