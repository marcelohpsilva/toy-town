// O monte de sucata: diminui a cada punhado, treme quando alguém cava e cospe coisas que ninguém pediu.
import * as THREE from 'three';
import { TAU, limitar, sorteio, suave, trilha } from '../../nucleo/matematica';
import { Cola, PANO, encaixe, grupo, malha, verniz } from '../../nucleo/pecas';
import type { Forma } from '../../regras/conteudo';
import { MONTE_EM as M } from './planta';
import { CORES_DE_SUCATA, ENTULHO, pecinha, type Entulho } from './pecinhas';

const PECAS = 96;
const guardadas = new Map<string, THREE.BufferGeometry>();
const peca = (f: Entulho, cor: string): THREE.BufferGeometry => { const k = f + cor; let g = guardadas.get(k); if (!g) guardadas.set(k, (g = pecinha(f, cor))); return g; };

/** Todas as peças numa malha só, da base para o topo: mostrar menos sucata é só parar de desenhar antes. */
function montanha(): { geo: THREE.BufferGeometry; ate: number[] } {
  const R = sorteio(19), c = new Cola(), l: { y: number; f: Entulho; cor: string; m: THREE.Matrix4 }[] = [];
  for (let i = 0; i < PECAS; i++) {
    // mais peças embaixo; as de cima ficam mais em pé
    const h = 1 - Math.sqrt(1 - (i / PECAS) * 0.985), a = i * 2.39996 + R() * 0.5, r = M.r * (1 - h) ** 0.82 * (0.9 + 0.16 * R()), y = M.alto * h * 0.94, f = ENTULHO[Math.floor(R() * ENTULHO.length)], s = 0.98 + 0.4 * R(), cai = (1 - h) * 0.5 + 0.2 * R();
    l.push({ y, f, cor: CORES_DE_SUCATA[Math.floor(R() * CORES_DE_SUCATA.length)], m: encaixe(Math.cos(a) * r, y + 0.01, Math.sin(a) * r, 0, -a, 0).multiply(encaixe(0, 0, 0, (R() - 0.5) * 0.9, 0, -0.75 * cai - 0.25)).multiply(encaixe(0, 0, 0, 0, R() * TAU, 0, s)) });
  }
  l.sort((a, b) => a.y - b.y);
  const ate = [0]; let n = 0;
  for (const p of l) { const g = peca(p.f, p.cor); c.por(g, 0xffffff, p.m, undefined); n += g.index!.count; ate.push(n); }
  // a cola não guarda o acabamento de peças prontas: copia o de cada uma
  const geo = c.geometria(), acab = new Float32Array(geo.getAttribute('position').count * 2); let k = 0;
  for (const p of l) { const a = peca(p.f, p.cor).getAttribute('acab'); acab.set(a.array as Float32Array, k * 2); k += a.count; }
  geo.setAttribute('acab', new THREE.BufferAttribute(acab, 2));
  return { geo, ate };
}

interface Estilhaco { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; g: THREE.Vector3; t: number }

export class Monte {
  readonly raiz = grupo(M.x, 0, M.z);
  private pecas: THREE.Mesh; private miolo: THREE.Mesh; private ate: number[];
  private cheio = 1; private mostra = 1; private idade = 9; private cresce = 9;
  private voam: Estilhaco[] = [];
  private mat: THREE.Material;
  private achado: { m: THREE.Mesh; t: number; dura: number; de: THREE.Vector3 } | null = null;
  readonly voadoras = grupo();

  constructor(env: THREE.Texture | null) {
    const { geo, ate } = montanha();
    this.mat = verniz(env); this.ate = ate;
    this.pecas = malha(geo, this.mat);
    // miolo escuro, para ninguém ver a grama por entre as peças
    const m = new THREE.ConeGeometry(M.r * 0.86, M.alto * 0.92, 18, 4), p = m.getAttribute('position'), R = sorteio(4);
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.14 * (R() - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) + M.alto * 0.46, p.getZ(i) * k); }
    m.computeVertexNormals();
    this.miolo = malha(new Cola().por(m, '#6d5136', undefined, PANO).geometria(), this.mat); this.miolo.castShadow = false;
    this.raiz.add(this.miolo, this.pecas);
    this.raiz.traverse((o) => { o.userData.parte = 'monte'; });
    // o dedo acerta o volume, não cada parafuso
    const alvo = new THREE.Mesh(new THREE.ConeGeometry(M.r * 1.12, M.alto * 1.35, 12), new THREE.MeshBasicMaterial({ visible: false })); alvo.position.y = M.alto * 0.62; alvo.userData.parte = 'monte'; this.raiz.add(alvo);
    this.pecas.raycast = this.miolo.raycast = () => {};
    this.encher(1, true);
  }
  /** De 0 a 1. */
  encher(u: number, ja = false): void { if (u > this.cheio && !ja) this.cresce = 0; this.cheio = limitar(u, 0, 1); if (ja) this.mostra = this.cheio; }
  get topo(): THREE.Vector3 { return new THREE.Vector3(M.x, 0.12 + M.alto * this.mostra, M.z); }

  /** Alguém enfiou a mão: treme e espalha. */
  cavar(): void {
    this.idade = 0;
    for (let i = 0; i < 7; i++) this.lancar(ENTULHO[Math.floor(Math.random() * ENTULHO.length)], this.topo, 1);
  }
  /** Sacode sem tirar nada. */
  tremer(): void { this.idade = 0; }
  /** Uma peça salta de um ponto e some no chão. */
  lancar(f: Entulho, de: THREE.Vector3, forca: number, vx = 0): void {
    let e = this.voam.find((x) => x.t > 1.1);
    if (!e) { if (this.voam.length >= 22) return; this.voam.push((e = { m: malha(peca(f, CORES_DE_SUCATA[0]), this.mat), p: new THREE.Vector3(), v: new THREE.Vector3(), g: new THREE.Vector3(), t: 9 })); e.m.raycast = () => {}; this.voadoras.add(e.m); }
    const a = Math.random() * TAU, h = 0.4 + 0.9 * Math.random();
    e.m.geometry = peca(f, CORES_DE_SUCATA[Math.floor(Math.random() * 8)]); e.t = 0;
    e.p.copy(de); e.v.set(Math.cos(a) * h * forca + vx, (2 + 1.4 * Math.random()) * forca, Math.sin(a) * h * 0.8 * forca); e.g.set(6 + 9 * Math.random(), 5 * Math.random(), 8 * Math.random());
  }

  /** A coisa encontrada sobe girando até perto do vidro. */
  mostrar(f: Forma, cor: string, de = this.topo): void {
    if (this.achado) this.voadoras.remove(this.achado.m);
    const m = malha(peca(f, cor), this.mat); m.castShadow = false; m.raycast = () => {}; this.voadoras.add(m);
    this.achado = { m, t: 0, dura: 1.5, de: de.clone() };
  }
  get mostrando(): boolean { return !!this.achado; }

  /** `vitrine` é o ponto, perto do vidro, onde a coisa se exibe. */
  avancar(dt: number, vitrine: THREE.Vector3): void {
    this.idade += dt; this.cresce += dt;
    const passo = this.cheio > this.mostra ? 0.5 : 1.4; this.mostra += limitar(this.cheio - this.mostra, -passo * dt, passo * dt);
    const f = this.mostra <= 0.001 ? 0.06 : 0.16 + 0.84 * this.mostra, n = Math.max(2, Math.round(f * PECAS));
    this.pecas.geometry.setDrawRange(0, this.ate[n]);
    this.miolo.visible = f > 0.3; this.miolo.scale.set(0.62 + 0.38 * f, Math.max(0.05, f * 1.02 - 0.12), 0.62 + 0.38 * f);
    const u = this.idade, k = Math.exp(-u * 6.5), v = this.cresce, g = v < 1 ? Math.exp(-v * 5) * Math.sin(v * 26) : 0;
    this.raiz.scale.set(1 + 0.09 * k * Math.cos(u * 30) + 0.05 * g, 1 - 0.17 * k * Math.cos(u * 30) - 0.1 * g, 1 + 0.09 * k * Math.cos(u * 30) + 0.05 * g);
    this.raiz.rotation.z = 0.05 * k * Math.sin(u * 41);
    for (const e of this.voam) {
      e.t += dt; e.m.visible = e.t < 1.1;
      if (!e.m.visible) continue;
      e.v.y -= 9.5 * dt; e.p.addScaledVector(e.v, dt);
      if (e.p.y < 0.03) { e.p.y = 0.03; e.v.y *= -0.35; e.v.x *= 0.6; e.v.z *= 0.6; e.g.multiplyScalar(0.5); }
      e.m.position.copy(e.p); e.m.rotation.x += e.g.x * dt; e.m.rotation.y += e.g.y * dt; e.m.rotation.z += e.g.z * dt; e.m.scale.setScalar(1.15 * (1 - suave((e.t - 0.75) / 0.35)) + 0.001);
    }
    const a = this.achado;
    if (a) {
      a.t += dt;
      const vai = suave(a.t / 0.34), sai = suave((a.t - a.dura) / 0.3), m = a.m;
      m.position.lerpVectors(a.de, vitrine, vai); m.position.y += 0.35 * Math.sin(vai * Math.PI) - 1.1 * sai * sai;
      m.scale.setScalar(trilha(a.t, 0, 0.6, 0.3, 1.5, 0.42, 1.2, 0.52, 1.3) * (1 - 0.7 * sai)); m.rotation.set(0.75, a.t * 3.1, 0.25 * Math.sin(a.t * 5));
      if (a.t > a.dura + 0.3) { this.voadoras.remove(m); this.achado = null; }
    }
  }
}
