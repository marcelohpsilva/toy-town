// Cordão com peso: pontos ligados que balançam sozinhos. Serve para a touca, os braços moles e o que mais ficar pendurado.
import * as THREE from 'three';

const d = new THREE.Vector3(), antes = new THREE.Vector3();

export class Cordao {
  /** Pontos no mundo. O primeiro fica preso. */
  readonly p: THREE.Vector3[];
  private ant: THREE.Vector3[];
  private sobra = 0;
  constructor(readonly n: number, private peso = 9, private ar = 1.6) {
    this.p = Array.from({ length: n }, () => new THREE.Vector3());
    this.ant = this.p.map((v) => v.clone());
  }
  /** Recomeça esticado a partir de `origem`. */
  soltar(origem: THREE.Vector3, direcao: THREE.Vector3, elo: number): void {
    this.p.forEach((v, i) => { v.copy(origem).addScaledVector(direcao, elo * i); this.ant[i].copy(v); });
    this.sobra = 0;
  }
  /** `elo` é o tamanho de cada pedaço. `segura(p, i)` empurra o ponto para fora do que ele não pode atravessar. */
  mover(dt: number, origem: THREE.Vector3, elo: number, segura?: (p: THREE.Vector3, i: number) => void): void {
    const H = 1 / 120, { p, ant, n } = this;
    antes.copy(p[0]);
    this.sobra = Math.min(0.1, this.sobra + dt);
    const passos = Math.floor(this.sobra / H), freio = Math.exp(-this.ar * H);
    this.sobra -= passos * H;
    for (let q = 1; q <= passos; q++) {
      p[0].lerpVectors(antes, origem, q / passos);
      for (let i = 1; i < n; i++) { d.subVectors(p[i], ant[i]).multiplyScalar(freio); ant[i].copy(p[i]); p[i].add(d); p[i].y -= this.peso * H * H; }
      for (let r = 0; r < 4; r++) for (let i = 1; i < n; i++) {
        d.subVectors(p[i], p[i - 1]);
        const l = d.length() || 1e-6, erro = (l - elo) / l;
        if (i === 1) p[i].addScaledVector(d, -erro); else { p[i].addScaledVector(d, -erro * 0.5); p[i - 1].addScaledVector(d, erro * 0.5); }
        segura?.(p[i], i);
      }
    }
    p[0].copy(origem);
  }
  /** Empurrão repentino. */
  empurrar(i: number, x: number, y: number, z: number): void { this.ant[i].x -= x; this.ant[i].y -= y; this.ant[i].z -= z; }
}
