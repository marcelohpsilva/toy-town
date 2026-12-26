// O que todo conserto tem em comum: dura poucos segundos e é feito com o dedo direto na peça.
import * as THREE from 'three';
import type { Mundo } from '../../mundo';
import type { Enquadro } from '../../palco';
import type { Tipo } from '../../../regras/conteudo';
import type { Alvo } from '../cena';

const plano = new THREE.Plane(), frente = new THREE.Vector3();

export abstract class Gesto {
  /** O que fazer, em poucas palavras. Aparece embaixo do título. */
  abstract readonly dica: string;
  abstract readonly enquadro: Enquadro;
  /** Segundos desde a última vez que o dedo mexeu em alguma coisa: é quando a peça se oferece. */
  protected quieto = 0;
  pronto = false;
  /** Em quem se mexe. Só muda o que acontece nos gestos que servem para qualquer brinquedo. */
  tipo: Tipo = 'urso';
  /** Nos bastidores, três cutucões estragam tudo de novo. No jogo, o que foi consertado fica consertado. */
  repete = true;
  constructor(protected readonly m: Mundo) {}
  abstract entrar(): void;
  abstract sair(): void;
  abstract avancar(dt: number, t: number): void;
  pegar(_x: number, _y: number): void {}
  arrastar(_x: number, _y: number): void {}
  soltar(_x: number, _y: number): void {}
  tocar(_a: Alvo): boolean { return false; }

  /** Estrelinhas de quem consertou alguma coisa. */
  protected estrelas(p: THREE.Vector3, n = 9): void { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; this.m.sopros.soltar('estrela', p, new THREE.Vector3(Math.cos(a), 0.55 + 0.5 * Math.sin(a), 0.35), 1.1); } }
  /** Distância, em pixels, entre o dedo e um ponto do quintal. */
  protected longe(p: THREE.Vector3, x: number, y: number): number { const [a, b] = this.m.naTela(p); return Math.hypot(a - x, b - y); }
  /** Ponto embaixo do dedo, num plano que passa por `por` e encara a câmera. */
  protected noPlano(x: number, y: number, por: THREE.Vector3, em: THREE.Vector3): THREE.Vector3 {
    const { palco } = this.m;
    palco.camera.getWorldDirection(frente).setY(0).normalize();
    plano.setFromNormalAndCoplanarPoint(frente, por);
    return this.m.raio(x, y).ray.intersectPlane(plano, em) ?? em.copy(por);
  }
}
/** Menor caminho entre dois ângulos. */
export const voltaCurta = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
