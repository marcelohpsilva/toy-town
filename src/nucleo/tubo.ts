// Tubo que se redesenha a cada quadro: serve para a mola, os braços de pano, as meias e os lábios.
import * as THREE from 'three';

const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), bn = new THREE.Vector3();

export class Tubo {
  readonly geometria = new THREE.BufferGeometry();
  private pos: Float32Array;
  private nor: Float32Array;
  readonly pontos: Float32Array;

  /** `fechado` emenda o fim no começo, como um aro. */
  constructor(readonly aneis: number, readonly lados: number, cor: (u: number) => THREE.ColorRepresentation, private fechado = false) {
    const v = aneis * lados;
    this.pos = new Float32Array(v * 3);
    this.nor = new Float32Array(v * 3);
    this.pontos = new Float32Array(aneis * 3);
    const cores = new Float32Array(v * 3), c = new THREE.Color(), idx: number[] = [];
    for (let i = 0; i < aneis; i++) {
      c.set(cor(i / (aneis - 1)));
      for (let j = 0; j < lados; j++) c.toArray(cores, (i * lados + j) * 3);
    }
    const ultimo = fechado ? aneis : aneis - 1;
    for (let i = 0; i < ultimo; i++) for (let j = 0; j < lados; j++) {
      const k = (i + 1) % aneis, m = (j + 1) % lados;
      const p = i * lados + j, q = k * lados + j, r = k * lados + m, s = i * lados + m;
      idx.push(p, r, q, p, s, r);
    }
    const g = this.geometria;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    g.setIndex(idx);
    // o tubo se mexe muito: uma esfera folgada evita recalcular o contorno a cada quadro
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 9);
  }

  /** Coloca o ponto i do caminho. Chame `refazer` depois de todos. */
  ponto(i: number, x: number, y: number, z: number): void {
    const p = this.pontos, k = i * 3;
    p[k] = x; p[k + 1] = y; p[k + 2] = z;
  }

  refazer(raio: number | ((u: number) => number), achatar = 1): void {
    const { aneis: N, lados: L, pontos: p, pos, nor } = this;
    n.set(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const i0 = this.fechado ? (i + N - 1) % N : Math.max(0, i - 1), i1 = this.fechado ? (i + 1) % N : Math.min(N - 1, i + 1);
      a.fromArray(p, i0 * 3); b.fromArray(p, i1 * 3);
      t.subVectors(b, a);
      if (t.lengthSq() < 1e-12) t.set(0, 1, 0);
      t.normalize();
      if (i === 0) { n.set(Math.abs(t.x) < 0.8 ? 1 : 0, 0, Math.abs(t.x) < 0.8 ? 0 : 1); }
      n.addScaledVector(t, -n.dot(t));
      if (n.lengthSq() < 1e-8) n.set(t.y, -t.x, 0.01).addScaledVector(t, -n.dot(t));
      n.normalize();
      bn.crossVectors(t, n);
      const u = i / (N - 1), r = typeof raio === 'number' ? raio : raio(u), k = i * 3;
      for (let j = 0; j < L; j++) {
        const w = (j / L) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), q = (i * L + j) * 3;
        const nx = n.x * c + bn.x * s, ny = n.y * c + bn.y * s, nz = n.z * c + bn.z * s;
        nor[q] = nx; nor[q + 1] = ny; nor[q + 2] = nz;
        pos[q] = p[k] + nx * r * achatar; pos[q + 1] = p[k + 1] + ny * r; pos[q + 2] = p[k + 2] + nz * r;
      }
    }
    this.geometria.attributes.position.needsUpdate = true;
    this.geometria.attributes.normal.needsUpdate = true;
  }
}
