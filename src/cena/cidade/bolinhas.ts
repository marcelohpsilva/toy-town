// As bolinhas de gude: pilhas na porta das casas, voo até o contador e estouro do monte. Todas saem de uma malha só.
import * as THREE from 'three';
import { Revoada, enviar, type Lugar } from './revoada';

const LOTACAO = 280, RAIO = 0.052;
/** Vidro e redemoinho de cada bolinha. */
const CORES = [['#bfeaff', '#2f62d9'], ['#ffe9a8', '#e3202c'], ['#d6f7c9', '#1f8f4a'], ['#ffd6e8', '#8a4be0'], ['#fff3d6', '#ff7a24'], ['#c9fff4', '#0f8fa0']] as const;
/** Monte de porta: dez embaixo e seis em cima, com o bico virado para quem olha. */
const PILHA: readonly Lugar[] = [
  ...[4, 3, 2, 1].flatMap((n, l) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 2.02, 1, (l - 1) * 1.76] as const)),
  ...[3, 2, 1].flatMap((n, l) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 2.02, 2.62, (l - 0.68) * 1.76] as const)),
].map(([x, y, z]) => [x * RAIO, y * RAIO, z * RAIO]);

function material(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, ...(env ? { envMap: env, envMapIntensity: 0.75 } : {}) });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 redemoinho; varying vec3 vRede; varying vec3 vOnde;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvRede = redemoinho; vOnde = position / ${RAIO};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRede; varying vec3 vOnde;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat a = atan(vOnde.z, vOnde.x) + vOnde.y * 2.6; float faixa = smoothstep(0.1, 0.42, sin(a * 2.0)) * smoothstep(1.0, 0.72, abs(vOnde.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vRede, faixa);')
      .replace('#include <opaque_fragment>', 'float miolo = pow(saturate(dot(normalize(vViewPosition), normal)), 3.0); outgoingLight += diffuseColor.rgb * 0.16 * miolo;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'gude';
  return m;
}

export class Bolinhas extends Revoada {
  readonly malha: THREE.InstancedMesh;
  private rede: THREE.InstancedBufferAttribute;
  private pares = CORES.map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)] as const);

  constructor(env: THREE.Texture | null) {
    super(PILHA, RAIO);
    const g = new THREE.SphereGeometry(RAIO, 14, 10);
    this.rede = new THREE.InstancedBufferAttribute(new Float32Array(LOTACAO * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    g.setAttribute('redemoinho', this.rede);
    this.malha = new THREE.InstancedMesh(g, material(env), LOTACAO);
    this.malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LOTACAO * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malha.castShadow = true; this.malha.frustumCulled = false; this.malha.count = 0; this.malha.raycast = () => {};
  }
  private o = new THREE.Object3D(); private i = 0;
  protected comecar(): void { this.i = 0; }
  protected por(p: THREE.Vector3, escala: number, cor: number, giro: number): void {
    if (this.i >= LOTACAO) return;
    const { o, malha } = this, [vidro, rede] = this.pares[cor % 6];
    o.position.copy(p); o.scale.setScalar(escala); o.rotation.set(giro * 1.7 + cor, cor * 1.3, giro); o.updateMatrix();
    malha.setMatrixAt(this.i, o.matrix); malha.setColorAt(this.i, vidro); this.rede.setXYZ(this.i, rede.r, rede.g, rede.b); this.i++;
  }
  protected terminar(): void { enviar(this.malha, this.i, this.rede); }
}
