// Tira de papel que sai de uma fenda, dobra com o peso e se amontoa no chão.
import * as THREE from 'three';
import { TAU } from './matematica';

const v = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), l = new THREE.Vector3();

export class Fita {
  readonly geometria = new THREE.BufferGeometry();
  private pos: Float32Array; private nor: Float32Array; private uv: Float32Array;
  /** `n` pedaços ao longo do papel. A textura anda junto com ele. */
  constructor(readonly n: number, readonly largura: number, private porMetro = 1) {
    const idx: number[] = [];
    this.pos = new Float32Array((n + 1) * 6); this.nor = new Float32Array((n + 1) * 6); this.uv = new Float32Array((n + 1) * 4);
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = this.geometria;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  }
  /**
   * O papel sai de `origem` na direção `dir` (horizontal), com `comprimento` já impresso, e cai até `chao`.
   * `lado` é a direção da largura. `vento` balança a ponta.
   */
  desenhar(origem: THREE.Vector3, dir: THREE.Vector3, lado: THREE.Vector3, comprimento: number, chao: number, vento = 0): void {
    const passo = comprimento / this.n;
    v.copy(origem);
    let dobra = 0;
    for (let i = 0; i <= this.n; i++) {
      const s = i * passo;
      // sai reto, tomba com o peso e, no chão, faz ondas
      let ang = -(Math.min(1, s / 0.42) ** 1.2) * (Math.PI / 2) * 0.97 + vento * s;
      const noChao = v.y <= chao + 0.012;
      if (noChao) dobra += passo;
      if (dobra > 0) ang = 0.5 * Math.cos(dobra * TAU * 1.9);
      t.copy(dir).multiplyScalar(Math.cos(ang)).setY(dir.y * Math.cos(ang) + Math.sin(ang));
      if (i) v.addScaledVector(t, passo);
      if (v.y < chao + 0.01) v.y = chao + 0.01 + 0.0006 * i;
      n.crossVectors(lado, t).normalize();
      l.copy(lado).multiplyScalar(this.largura / 2);
      const k = i * 6, u = i * 4;
      this.pos[k] = v.x - l.x; this.pos[k + 1] = v.y - l.y; this.pos[k + 2] = v.z - l.z;
      this.pos[k + 3] = v.x + l.x; this.pos[k + 4] = v.y + l.y; this.pos[k + 5] = v.z + l.z;
      for (const o of [0, 3]) { this.nor[k + o] = n.x; this.nor[k + o + 1] = n.y; this.nor[k + o + 2] = n.z; }
      const w = (comprimento - s) * this.porMetro;
      this.uv[u] = 1; this.uv[u + 1] = w; this.uv[u + 2] = 0; this.uv[u + 3] = w;
    }
    const a = this.geometria.attributes;
    a.position.needsUpdate = a.normal.needsUpdate = a.uv.needsUpdate = true;
  }
}
