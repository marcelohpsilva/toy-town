// Muitos bonecos com poucas peças enviadas ao aparelho: cada um se mexe sozinho, mas peças iguais são desenhadas juntas.
import * as THREE from 'three';
import { pintavel } from '../nucleo/tinta';

/** Mudança de cor de um boneco: giro da cor (radianos), força e brilho. Branco e cinza não mudam. */
export type Matiz = readonly [giro: number, forca: number, brilho: number];

/** O mesmo material, com a cor de cada ponto girada por boneco. */
function comMatiz(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const novo = m.clone(), antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m);
  novo.onBeforeCompile = (s, r) => {
    antes(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 matiz;')
      .replace('#include <color_vertex>', `#include <color_vertex>
{ vec3 c = vColor.rgb; const vec3 k = vec3(0.57735); float a = cos(matiz.x), b = sin(matiz.x);
  c = c * a + cross(k, c) * b + k * dot(k, c) * (1.0 - a); float l = dot(c, vec3(0.3333)); vColor.rgb = max(vec3(0.0), mix(vec3(l), c, matiz.y) * matiz.z); }`);
  };
  novo.customProgramCacheKey = () => `${chave()}|matiz`;
  return novo;
}

interface Lote { im: THREE.InstancedMesh; matiz: THREE.InstancedBufferAttribute | null; tinta: THREE.InstancedBufferAttribute | null; lama: THREE.InstancedBufferAttribute | null; n: number }
const SEM_TINTA = [1, 1, 1, 0];

/** Todos os bonecos de um tipo. O primeiro empresta as formas e os materiais; os outros só dizem onde cada peça está. */
export class Turma {
  readonly grupo = new THREE.Group();
  private lotes: Lote[] = [];
  private bonecos: { raiz: THREE.Object3D; matiz: Matiz }[] = [];

  /**
   * `sombra` diz se vale a pena uma peça fazer sombra: só as grandes, porque a sombra dobra o trabalho.
   * Com `matiz`, a cor do boneco inteiro gira; com `tinta`, cada pedaço tem a sua, dada por uma `Roupa`.
   */
  constructor(molde: THREE.Object3D, private readonly lotacao: number, sombra: (parte: string) => boolean, cor: 'matiz' | 'tinta' = 'matiz') {
    const porPeca = new Map<string, number>(), vezes: number[] = [], chave = (m: THREE.Mesh) => `${m.geometry.uuid}|${(m.material as THREE.Material).uuid}|${m.userData.base ?? ''}`;
    let i = 0;
    molde.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial, k = chave(m);
      let l = porPeca.get(k);
      if (l === undefined) {
        porPeca.set(k, (l = this.lotes.length));
        const colorido = mat.vertexColors === true && mat.isMeshStandardMaterial && cor === 'matiz', pinta = mat.isMeshStandardMaterial && cor === 'tinta', geo = m.geometry.clone();
        const im = new THREE.InstancedMesh(geo, colorido ? comMatiz(mat) : pinta ? pintavel(mat, (m.userData.base as string | null) ?? null, true) : mat, 1);
        im.castShadow = m.castShadow && sombra(String(m.userData.parte ?? '')); im.receiveShadow = false; im.frustumCulled = false; im.raycast = () => {};
        const um = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(n), n);
        this.lotes.push({ im, matiz: colorido ? um(3) : null, tinta: pinta ? um(4) : null, lama: pinta ? um(1) : null, n: 0 });
        vezes.push(0);
      }
      vezes[l]++;
      i++;
    });
    // agora se sabe quantas vezes cada peça aparece num boneco
    this.lotes.forEach((l, j) => {
      const n = vezes[j] * lotacao, { im } = l;
      im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
      for (const a of ['matiz', 'tinta', 'lama'] as const) if (l[a]) im.geometry.setAttribute(a, (l[a] = new THREE.InstancedBufferAttribute(new Float32Array(n * l[a].itemSize), l[a].itemSize).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute));
      im.count = 0;
      this.grupo.add(im);
    });
    this.pecas = i;
    molde.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.userData.lote = porPeca.get(chave(m)); this.moldes.push(m); });
  }
  /** Quantas peças um boneco tem. */
  readonly pecas: number;
  private moldes: THREE.Mesh[] = [];

  /** Mais um na turma. As formas dele são trocadas pelas do molde, e a memória volta para o aparelho. */
  entrar(raiz: THREE.Object3D, matiz: Matiz = [0, 1, 1]): void {
    if (this.bonecos.length >= this.lotacao) return;
    let i = 0;
    raiz.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const k = this.moldes[i++]; m.userData.lote = k.userData.lote; if (m !== k) { m.geometry.dispose(); m.geometry = k.geometry; m.material = k.material; } });
    this.bonecos.push({ raiz, matiz });
  }

  /** Leva a posição de cada peça visível para o aparelho. Chame depois de mexer os bonecos. */
  atualizar(): void {
    for (const l of this.lotes) l.n = 0;
    for (const b of this.bonecos) if (b.raiz.visible) { b.raiz.updateMatrixWorld(); this.levar(b.raiz, b.matiz); }
    for (const l of this.lotes) {
      const { im } = l;
      im.count = l.n; im.visible = l.n > 0;
      im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, l.n * 16); im.instanceMatrix.needsUpdate = true;
      for (const a of [l.matiz, l.tinta, l.lama]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * a.itemSize); a.needsUpdate = true; }
    }
  }
  private levar(o: THREE.Object3D, matiz: Matiz): void {
    const q = o.userData.lote as number | undefined;
    if (q !== undefined) {
      const l = this.lotes[q];
      o.matrixWorld.toArray(l.im.instanceMatrix.array as Float32Array, l.n * 16);
      if (l.matiz) (l.matiz.array as Float32Array).set(matiz, l.n * 3);
      if (l.tinta) { const t = o.userData.tinta as THREE.Vector4 | null, a = l.tinta.array as Float32Array; if (t) t.toArray(a, l.n * 4); else a.set(SEM_TINTA, l.n * 4); l.lama!.setX(l.n, (o.userData.lama as { value: number } | undefined)?.value ?? 0); }
      l.n++;
    }
    for (const f of o.children) if (f.visible) this.levar(f, matiz);
  }
  get tamanho(): number { return this.bonecos.length; }
  soltar(): void { for (const l of this.lotes) { l.im.dispose(); l.im.geometry.dispose(); } }
}
