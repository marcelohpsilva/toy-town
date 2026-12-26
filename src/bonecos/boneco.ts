// O que todo morador articulado tem em comum: lugar na cena, conversa, toque, olhar e efeitos que ele solta no quintal.
import * as THREE from 'three';
import { limitar, misturar, suave } from '../nucleo/matematica';
import { grupo } from '../nucleo/pecas';
import { bocaDaFala, type Fala } from '../som/fala';

/** Nuvenzinhas, faíscas e tufos que os bonecos soltam. Quem desenha é a cena. */
export type Sopro = 'vapor' | 'poeira' | 'algodao' | 'faisca' | 'pum' | 'folha' | 'estrela' | 'ze' | 'nota' | 'gota';
/** O que um boneco pode fazer com o vidro da tela. */
export type NoVidro = 'carimbo' | 'bilhete' | 'nariz' | 'bafo' | 'toc' | 'grama' | 'espuma';

export interface Entrada<A extends string, X> {
  anim?: A; t?: number;
  /** Quantas vezes esta animação já tocou: decide os finais raros. */
  vez?: number;
  camera?: THREE.Vector3 | null; outro?: THREE.Vector3 | null;
  ajuste?: (x: X) => void;
}

/** Passa todos os campos de `atual` para perto de `alvo`. */
export function seguir<T extends object>(atual: T, alvo: T, a: number, direto?: Set<keyof T>): void {
  for (const k in alvo) {
    const i = k as keyof T;
    atual[i] = (direto?.has(i) ? alvo[i] : misturar(atual[i] as number, alvo[i] as number, a)) as T[keyof T];
  }
}
/** Mistura os campos de `cara` na pose, com força k. */
export function fazer<T extends object>(p: T, cara: Partial<T>, k = 1): void {
  for (const n in cara) { const i = n as keyof T; p[i] = misturar(p[i] as number, cara[i] as number, k) as T[keyof T]; }
}

const v = new THREE.Vector3();

export abstract class Boneco {
  readonly raiz = grupo();
  /** Fica parado no lugar dele enquanto o boneco passeia: mesas, blocos, vassouras. */
  readonly cenario = grupo();
  /** O corpo inteiro, que tomba de uma vez. */
  protected readonly tudo = grupo();
  escala = 0.42;
  readonly casa = { x: 0, z: 0, giro: 0 };
  readonly passeio = { x: 0, y: 0, z: 0, giro: 0 };
  protected relogio = 0;
  protected novo = true;
  protected cAnt = 0;
  protected ultima = '';
  private fala: { f: Fala; t0: number; vel: number } | null = null;
  protected cutucao = 9;
  protected cutucouOnde = '';
  /** Altura dos olhos, para saber de onde ele olha. */
  protected abstract alturaDosOlhos: number;

  /** Solta nuvens a partir de um ponto do boneco. */
  soprar: (tipo: Sopro, ponto: THREE.Vector3, direcao: THREE.Vector3, forca?: number) => void = () => {};
  /** `onde` é um ponto da cena, visto através do vidro, ou uma posição de -1 a 1 na tela. */
  noVidro: (acao: NoVidro, onde?: THREE.Vector3 | [number, number]) => void = () => {};

  /** Abertura da tela, em tangentes: meia largura e meia altura visíveis a um palmo da câmera. */
  readonly abertura = { largura: 0.16, altura: 0.268 };

  constructor() { this.raiz.add(this.tudo); }

  falar(f: Fala, quando = 0, vel = 1): void { this.fala = { f, t0: this.relogio + quando, vel }; }
  calar(): void { this.fala = null; }
  /** Quanto a boca abre agora por causa da fala. */
  protected voz(): { abre: number; larga: number; voz: number } {
    if (!this.fala) return { abre: 0, larga: 1, voz: 0 };
    const u = (this.relogio - this.fala.t0) * this.fala.vel;
    if (u > this.fala.f.dur) { this.fala = null; return { abre: 0, larga: 1, voz: 0 }; }
    return u < 0 ? { abre: 0, larga: 1, voz: 0 } : bocaDaFala(this.fala.f, u);
  }
  cutucar(parte: string): void { this.cutucao = 0; this.cutucouOnde = parte; }
  reiniciar(): void { this.novo = true; this.fala = null; this.cutucao = 9; }

  private vazou = 0;
  /** Solta `porSegundo` sopros de forma contínua. `f` recebe um número de 0 a 1 que nunca se repete em seguida. */
  vazar(dt: number, porSegundo: number, f: (q: number) => void): void {
    this.vazou += dt * porSegundo;
    for (; this.vazou >= 1; this.vazou--) f((this.sorte = (this.sorte + 0.618034) % 1));
  }
  private sorte = 0.3;

  /** Onde está a câmera, visto pelo boneco. */
  protected readonly camera = new THREE.Vector3(6, 1.6, 0);
  /** Ponto no caminho entre o peito dele e o vidro da tela: 0 é o boneco, 1 é a câmera. `onde` escolhe um lugar do vidro. */
  ate(k: number, onde?: [number, number]): THREE.Vector3 {
    const em = new THREE.Vector3(0.2, this.alturaDosOlhos * 0.72, 0);
    if (!onde) return em.lerp(this.camera, k);
    return em.lerp(this.raiz.worldToLocal(this.pontoDoVidro(onde[0], onde[1], (1 - k) * em.distanceTo(this.camera) * this.escala, new THREE.Vector3())), Math.min(1, k * 1.6));
  }
  /** A cena diz onde fica, no quintal, um lugar do vidro. */
  pontoDoVidro: (x: number, y: number, longe: number, em: THREE.Vector3) => THREE.Vector3 = (_x, _y, _l, em) => em;
  protected verCamera(c: THREE.Vector3 | null | undefined): void {
    if (!c) return;
    this.raiz.worldToLocal(this.camera.copy(c));
    const { casa, escala: e } = this, x = c.x - casa.x, z = c.z - casa.z, k = Math.cos(casa.giro), s = Math.sin(casa.giro);
    this.cameraCasa.set((x * k - z * s) / e, c.y / e, (z * k + x * s) / e);
  }
  /** A câmera medida a partir do lugar dele, sem contar o passeio. */
  readonly cameraCasa = new THREE.Vector3(6, 1.6, 0);

  /** Ângulos para olhar um ponto da cena: para o lado +Z e para cima. */
  protected mirar(alvo: THREE.Vector3 | null | undefined, giroMaximo = 1.25): [number, number] {
    if (!alvo) return [0, 0];
    this.raiz.worldToLocal(v.copy(alvo));
    return [limitar(Math.atan2(v.z, v.x), -giroMaximo, giroMaximo), limitar(Math.atan2(v.y - this.alturaDosOlhos, Math.hypot(v.x, v.z)), -0.7, 0.95)];
  }
  protected posicionar(): void {
    const { casa, passeio: p, escala: e, raiz, cenario } = this, c = Math.cos(casa.giro), s = Math.sin(casa.giro);
    raiz.scale.setScalar(e); cenario.scale.setScalar(e);
    raiz.position.set(casa.x + (p.x * c + p.z * s) * e, p.y * e, casa.z + (p.z * c - p.x * s) * e);
    raiz.rotation.y = casa.giro + p.giro;
    cenario.position.set(casa.x, 0, casa.z);
    cenario.rotation.y = casa.giro;
  }
  /** Marca o instante da animação e devolve quem sabe dizer se ela passou por um momento neste quadro. */
  protected passagem(anim: string, c: number): (x: number) => boolean {
    if (anim !== this.ultima) { this.cAnt = c - 1e-6; this.ultima = anim; }
    const ant = this.cAnt;
    this.cAnt = c;
    return (x) => (ant <= c ? ant < x && x <= c : x > ant || x <= c);
  }
  /** Tomba o corpo inteiro em volta de um ponto do chão. */
  protected tombar(frente: number, lado: number, pivoX: number, pivoZ: number): void {
    const t = this.tudo;
    t.rotation.set(lado, 0, -frente, 'ZXY');
    v.set(pivoX, 0, pivoZ).applyEuler(t.rotation);
    t.position.set(pivoX - v.x, -v.y, pivoZ - v.z);
  }
  get triangulos(): number {
    let n = 0;
    this.raiz.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) n += ((g.index ? g.index.count : g.attributes.position.count) / 3) * ((o as THREE.InstancedMesh).count ?? 1); });
    return Math.round(n);
  }
}

/** Sobe rápido e volta: usado para sustos e pulos curtos. */
export const salto = (u: number, dur: number): number => (u > 0 && u < dur ? Math.sin((u / dur) * Math.PI) : 0);
export const some = (u: number, dur: number): number => 1 - suave(u / dur);
