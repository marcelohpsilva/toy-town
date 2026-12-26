// As bolinhas de gude: pilhas na porta das casas, voo até o contador e estouro do monte. Todas saem de uma malha só.
import * as THREE from 'three';
import { TAU, limitar, sorteio, suave } from '../../nucleo/matematica';

const LOTACAO = 280, RAIO = 0.052, POR_PORTA = 16;
/** Vidro e redemoinho de cada bolinha. */
const CORES = [['#bfeaff', '#2f62d9'], ['#ffe9a8', '#e3202c'], ['#d6f7c9', '#1f8f4a'], ['#ffd6e8', '#8a4be0'], ['#fff3d6', '#ff7a24'], ['#c9fff4', '#0f8fa0']] as const;
/** Monte de porta: dez embaixo e seis em cima, com o bico virado para quem olha. */
const PILHA: readonly (readonly [number, number, number])[] = [
  ...[4, 3, 2, 1].flatMap((n, l) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 2.02, 1, (l - 1) * 1.76] as const)),
  ...[3, 2, 1].flatMap((n, l) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 2.02, 2.62, (l - 0.68) * 1.76] as const)),
].map(([x, y, z]) => [x * RAIO, y * RAIO, z * RAIO] as const);
/** Quem aparece primeiro: do meio para fora, embaixo antes de em cima. */
const ORDEM = PILHA.map((p, i) => ({ i, d: Math.hypot(p[0], p[2]) + p[1] * 3 })).sort((a, b) => a.d - b.d).map((x) => x.i);

interface Porta { em: THREE.Vector3; n: number; cor: number; nasceu: number[]; pula: number }
interface Voo { de: THREE.Vector3; para: () => THREE.Vector3; t: number; dura: number; alto: number; cor: number; fim: number; aoChegar?: () => void }
interface Solta { p: THREE.Vector3; v: THREE.Vector3; t: number; cor: number; vai: number; para: () => THREE.Vector3; aoChegar?: () => void; de?: THREE.Vector3 }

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

export class Bolinhas {
  readonly malha: THREE.InstancedMesh;
  /** As pilhas das portas só aparecem quando a cidade está em cena; as que voam aparecem sempre. */
  comPortas = true;
  private portas = new Map<string, Porta>();
  private voos: Voo[] = [];
  private soltas: Solta[] = [];
  private relogio = 0;
  private rede: THREE.InstancedBufferAttribute;
  private pares = CORES.map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)] as const);
  private sorte = sorteio(12);

  constructor(env: THREE.Texture | null) {
    const g = new THREE.SphereGeometry(RAIO, 14, 10);
    this.rede = new THREE.InstancedBufferAttribute(new Float32Array(LOTACAO * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    g.setAttribute('redemoinho', this.rede);
    this.malha = new THREE.InstancedMesh(g, material(env), LOTACAO);
    this.malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LOTACAO * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malha.castShadow = true; this.malha.frustumCulled = false; this.malha.count = 0; this.malha.raycast = () => {};
  }

  /** Quantas bolinhas esperam numa porta. As novas pingam uma a uma. */
  porta(chave: string, em: { x: number; y: number; z: number }, quantas: number): void {
    let p = this.portas.get(chave);
    if (!p) this.portas.set(chave, (p = { em: new THREE.Vector3(), n: 0, cor: Math.floor(this.sorte() * 6), nasceu: [], pula: 9 }));
    p.em.set(em.x, em.y, em.z);
    const n = Math.min(POR_PORTA, Math.max(0, Math.floor(quantas)));
    while (p.nasceu.length < n) p.nasceu.push(this.relogio + 0.09 * (p.nasceu.length - p.n));
    p.nasceu.length = n; p.n = n;
  }
  naPorta(chave: string): number { return this.portas.get(chave)?.n ?? 0; }
  esvaziarTudo(): void { this.portas.clear(); this.pousar(); }
  /** As que estavam no ar somem: a cena mudou. */
  pousar(): void { this.voos.length = this.soltas.length = 0; }

  /** As bolinhas de uma porta voam, em fila, para onde `para` disser. */
  recolher(chave: string, para: () => THREE.Vector3, aoChegar?: (i: number, de: number) => void): number {
    const p = this.portas.get(chave), n = p?.n ?? 0;
    if (!p || !n) return 0;
    for (let i = 0; i < n; i++) { const o = PILHA[ORDEM[n - 1 - i]]; this.voos.push({ de: new THREE.Vector3(p.em.x + o[0], p.em.y + o[1], p.em.z + o[2]), para, t: -i * 0.035, dura: 0.55 + 0.1 * this.sorte(), alto: 0.5 + 0.3 * this.sorte(), cor: p.cor + i, fim: 0.34, aoChegar: aoChegar && (() => aoChegar(i, n)) }); }
    p.nasceu.length = p.n = 0;
    return n;
  }
  /** Estouram de um ponto, quicam no chão e depois voam para o contador. */
  estourar(de: THREE.Vector3, quantas: number, para: () => THREE.Vector3, aoChegar?: (i: number, de: number) => void): void {
    const n = Math.min(24, Math.max(1, quantas)), R = this.sorte;
    for (let i = 0; i < n; i++) { const a = R() * TAU, f = 0.5 + 0.8 * R(); this.soltas.push({ p: de.clone(), v: new THREE.Vector3(Math.cos(a) * f * 0.8 + 0.25, 2.5 + 1.3 * R(), Math.sin(a) * f * 0.7), t: -0.012 * i, cor: Math.floor(R() * 6), vai: 0.62 + 0.03 * i, para, aoChegar: aoChegar && (() => aoChegar(i, n)) }); }
  }
  /** Do contador para um lugar da cidade: é o jogador pagando. */
  pagar(de: () => THREE.Vector3, para: THREE.Vector3, quantas: number, aoChegar?: (i: number, de: number) => void): void {
    const n = Math.min(14, Math.max(1, quantas));
    for (let i = 0; i < n; i++) this.voos.push({ de: de().clone(), para: () => para, t: -i * 0.04, dura: 0.5, alto: 0.2, cor: Math.floor(this.sorte() * 6), fim: 1, aoChegar: aoChegar && (() => aoChegar(i, n)) });
  }
  get voando(): number { return this.voos.length + this.soltas.length; }

  private o = new THREE.Object3D(); private i = 0;
  private por(p: THREE.Vector3, escala: number, cor: number, giro: number): void {
    if (this.i >= LOTACAO) return;
    const { o, malha } = this, [vidro, rede] = this.pares[((cor % 6) + 6) % 6];
    o.position.copy(p); o.scale.setScalar(escala); o.rotation.set(giro * 1.7 + cor, cor * 1.3, giro); o.updateMatrix();
    malha.setMatrixAt(this.i, o.matrix); malha.setColorAt(this.i, vidro); this.rede.setXYZ(this.i, rede.r, rede.g, rede.b); this.i++;
  }
  avancar(dt: number): void {
    const v = P, t = (this.relogio += dt);
    this.i = 0;
    if (this.comPortas) for (const p of this.portas.values()) for (let i = 0; i < p.n; i++) {
      // cai de um palmo, quica uma vez e assenta
      const o = PILHA[ORDEM[i]], u = t - p.nasceu[i];
      if (u < 0) continue;
      const y = u < 0.3 ? 0.5 * (1 - (u / 0.3) ** 2) : u < 0.52 ? 0.11 * Math.sin(((u - 0.3) / 0.22) * Math.PI) : 0;
      this.por(v.set(p.em.x + o[0], p.em.y + o[1] + y, p.em.z + o[2]), 1, p.cor + i, u < 0.52 ? u * 9 : 0);
    }
    this.soltas = this.soltas.filter((s) => {
      s.t += dt;
      if (s.t < 0) return true;
      if (s.t < s.vai) { s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < RAIO) { s.p.y = RAIO; s.v.y = Math.abs(s.v.y) * 0.42; s.v.x *= 0.7; s.v.z *= 0.7; } this.por(s.p, 1, s.cor, s.t * 12); return true; }
      s.de ??= s.p.clone();
      const u = limitar((s.t - s.vai) / 0.5, 0, 1);
      if (u >= 1) { s.aoChegar?.(); return false; }
      this.voar(s.de, s.para(), u, 0.45, s.cor, 0.34);
      return true;
    });
    this.voos = this.voos.filter((f) => {
      f.t += dt;
      const u = f.t / f.dura;
      if (u >= 1) { f.aoChegar?.(); return false; }
      if (u < 0) this.por(f.de, 1, f.cor, 0); else this.voar(f.de, f.para(), u, f.alto, f.cor, f.fim);
      return true;
    });
    const { malha } = this;
    malha.count = this.i; malha.visible = this.i > 0;
    for (const a of [malha.instanceMatrix, malha.instanceColor!, this.rede]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.i * a.itemSize); a.needsUpdate = true; }
  }
  private voar(de: THREE.Vector3, para: THREE.Vector3, u: number, alto: number, cor: number, fim: number): void {
    const k = u * u * (1.7 - 0.7 * u);
    P2.lerpVectors(de, para, k); P2.y += alto * Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - k);
    this.por(P2, 1 + (fim - 1) * suave(u), cor, u * 14);
  }
}
const P = new THREE.Vector3(), P2 = new THREE.Vector3();
