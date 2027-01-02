// O que fica entre os bairros e em volta deles: asfalto, faixas, carrinhos, o gramado, a cerca e as flores. Tudo no chão da cidade, e não no da caixa da tela.
import * as THREE from 'three';
import { TAU, sorteio } from '../../nucleo/matematica';
import { BORRACHA, Cola, PAPEL, TINTA, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import { CELULAS, PASSO, PATIO, contorno } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import { tintaDaCidade } from './construcao';
import { RUA, TRAVESSAS } from './planta';
import { PLASTICO } from './retalhos';

const DEITA = -Math.PI / 2, MEIO = -0.35;
type Celula = readonly [number, number];
/** O asfalto passa por baixo de cada bairro e sobra meia rua para cada lado. Onde dois se encostam, as metades viram uma rua inteira. */
function asfalto(l: readonly Celula[]): THREE.BufferGeometry {
  const c = new Cola(), feito = new Set<string>(), uma = (k: string, f: () => void) => { if (!feito.has(k)) { feito.add(k); f(); } };
  const chapa = (x: number, z: number, w: number, h: number, y: number, cor: string) => c.por(new THREE.PlaneGeometry(w, h), cor, encaixe(x, y, z, DEITA), PAPEL);
  for (const [a, b] of l) { const x = a * PASSO.x, z = b * PASSO.z + MEIO; chapa(x, z, PASSO.x + 1.16, PASSO.z + 1.16, 0.004, '#d9d4c6'); chapa(x, z, PASSO.x + 0.72, PASSO.z + 0.72, 0.009, '#6f7787'); }
  for (const [a, b] of l) {
    const x = a * PASSO.x, z = b * PASSO.z + MEIO;
    for (const s of [0, 1]) {
      // riscos do meio da rua, dos lados e na frente
      uma(`v${a + s},${b}`, () => { const q = x + (s - 0.5) * PASSO.x; for (let i = -6; i <= 6; i++) { const w = z + i * 0.46; if (Math.abs(w - b * PASSO.z - TRAVESSAS[0]) > 0.36) chapa(q, w, 0.035, 0.24, 0.014, '#f4f1e6'); } for (let i = -3; i <= 3; i++) chapa(q + i * 0.085, b * PASSO.z + TRAVESSAS[0], 0.05, 0.36, 0.014, '#f4f1e6'); });
      uma(`h${a},${b + s}`, () => { const q = z + (s - 0.5) * PASSO.z; for (let i = -5; i <= 5; i++) { const w = x + i * 0.5; if (Math.abs(w - x) > 0.5) chapa(w, q, 0.26, 0.035, 0.014, '#f4f1e6'); } for (let i = -4; i <= 4; i++) chapa(x + i * 0.095, q, 0.055, 0.44, 0.014, '#f4f1e6'); });
    }
  }
  return c.geometria();
}

/** Um carrinho de brinquedo, branco: a cor vem de cada um. Anda para +x. */
function carro(): THREE.BufferGeometry {
  const c = new Cola(); c.por(new THREE.BoxGeometry(0.36, 0.085, 0.19), '#ffffff', [0, 0.085, 0], TINTA).por(new THREE.BoxGeometry(0.19, 0.08, 0.16), '#ffffff', [-0.02, 0.165, 0], TINTA);
  for (const [x, l] of [[0.078, 0.006], [-0.118, 0.006]]) c.por(new THREE.BoxGeometry(l, 0.055, 0.13), '#26324a', [x, 0.165, 0], [0, 0.2]);
  for (const s of [1, -1]) { c.por(new THREE.BoxGeometry(0.15, 0.05, 0.006), '#26324a', [-0.02, 0.168, s * 0.081], [0, 0.2]).por(new THREE.SphereGeometry(0.018, 6, 5), '#fff3b0', [0.18, 0.09, s * 0.06], PLASTICO); for (const x of [-0.11, 0.11]) c.por(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 12), '#23262e', encaixe(x, 0.048, s * 0.09, Math.PI / 2), BORRACHA); }
  return c.geometria();
}
interface Carro { eixo: 'x' | 'z'; em: number; u: number; v: number; freio: number }

export class Ruas {
  readonly grupo = grupo();
  private chao: THREE.Mesh; private carros: THREE.InstancedMesh; private frota: Carro[] = []; private volta = grupo(); private chave = ''; private lados = contorno(['encomenda']);
  constructor(env: THREE.Texture | null) {
    this.chao = malha(new THREE.BufferGeometry(), tintaDaCidade(env)); this.chao.castShadow = false; this.chao.userData.parte = 'rua';
    this.carros = new THREE.InstancedMesh(carro(), tintaDaCidade(env), 8); this.carros.castShadow = true; this.carros.frustumCulled = false; this.carros.raycast = () => {}; this.carros.count = 0;
    const cor = new THREE.Color(); for (let i = 0; i < 8; i++) this.carros.setColorAt(i, cor.set(['#e3202c', '#2f7de1', '#ffc629', '#43b649', '#ff7a24', '#8a4be0', '#ffffff', '#14b8a6'][i]));
    this.grupo.add(this.chao, this.carros, this.volta);
  }
  /** `l`: as caixas abertas e a fechada. Só refaz quando a cidade cresce. */
  ajustar(l: readonly AreaId[]): void {
    const k = l.join(); if (k === this.chave) return; this.chave = k; const q = this.lados = contorno(l), celulas: Celula[] = [...l.map((a) => CELULAS[a]), PATIO];
    this.chao.geometry.dispose(); this.chao.geometry = asfalto(celulas); this.cercar();
    // um ou dois carros por rua comprida, sempre em linha reta
    const R = sorteio(l.length * 3 + 1), xs = [...new Set(celulas.flatMap(([a]) => [(a - 0.5) * PASSO.x, (a + 0.5) * PASSO.x]))], zs = [...new Set(celulas.flatMap(([, b]) => [b * PASSO.z + MEIO - PASSO.z / 2, b * PASSO.z + MEIO + PASSO.z / 2]))].filter((z) => Math.abs(z - RUA.z) > 0.1);
    this.frota = []; const n = Math.min(8, 2 + Math.floor(l.length / 2));
    for (let i = 0; i < n; i++) { const eixo = i % 2 ? 'x' as const : 'z' as const, r = eixo === 'z' ? xs : zs; if (r.length) this.frota.push({ eixo, em: r[Math.floor(R() * r.length)], u: (eixo === 'z' ? q.z0 : q.x0) + R() * 12, v: (R() < 0.5 ? -1 : 1) * (0.75 + 0.5 * R()), freio: 1 }); }
  }
  /** Gramado com cerca em volta da cidade inteira, flores grandes e uma bola esquecida. */
  private cercar(): void {
    const q = this.lados, g = this.volta; for (const o of [...g.children]) { g.remove(o); (o as THREE.Mesh).geometry?.dispose(); }
    const x0 = q.x0 - 3.4, x1 = q.x1 + 3.4, z0 = q.z0 - 3, z1 = q.z1 + 7, s = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.3, 1.3], [0, 1.62], [-0.3, 1.3]].map(([a, b]) => new THREE.Vector2(a, b))), estaca = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), l: [number, number, number][] = [], R = sorteio(8), m = new THREE.Object3D(), cor = new THREE.Color();
    for (let x = x0; x <= x1; x += 0.72) l.push([x, z0, 0], [x, z1, 0]); for (let z = z0; z <= z1; z += 0.72) l.push([x0, z, Math.PI / 2], [x1, z, Math.PI / 2]);
    const c = new THREE.InstancedMesh(estaca, material('#fff8e6', 0.85), l.length); l.forEach(([x, z, ry], i) => { m.position.set(x, -0.05 - 0.06 * R(), z); m.rotation.set(0, ry, 0.03 * (R() - 0.5)); m.updateMatrix(); c.setMatrixAt(i, m.matrix); c.setColorAt(i, cor.set(['#ffffff', '#fbf4e2', '#f6eed9'][i % 3])); });
    const travessas = new Cola(); for (const y of [0.42, 1.05]) { for (const z of [z0 + 0.1, z1 - 0.05]) travessas.por(new THREE.BoxGeometry(x1 - x0, 0.14, 0.06), '#efe5cc', [(x0 + x1) / 2, y, z]); for (const x of [x0 + 0.1, x1 - 0.05]) travessas.por(new THREE.BoxGeometry(0.06, 0.14, z1 - z0), '#efe5cc', [x, y, (z0 + z1) / 2]); }
    // margaridas do tamanho de uma casa: quem é pequeno é a cidade
    const flor = new Cola().por(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 6), '#4c9a2e', [0, 0.45, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; flor.por(new THREE.SphereGeometry(1, 8, 5), '#ffffff', encaixe(Math.cos(a) * 0.27, 0.92, Math.sin(a) * 0.27, 0, -a, 0, 0.2, 0.045, 0.1)); } flor.por(new THREE.SphereGeometry(1, 12, 8), '#ffc21a', encaixe(0, 0.95, 0, 0, 0, 0, 0.16, 0.09, 0.16)).por(new THREE.SphereGeometry(1, 8, 5), '#5aa83a', encaixe(0.24, 0.3, 0, 0, 0, 0.5, 0.22, 0.03, 0.1));
    const nf = 12 + 2 * Math.round((z1 - z0) / 6), f = new THREE.InstancedMesh(flor.geometria(), material('#ffffff', 0.8, { vertexColors: true }), nf), nt = 420, t = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.34, 3), material('#ffffff', 1), nt);
    const beira = (): [number, number] => { for (;;) { const x = x0 + 0.5 + (x1 - x0 - 1) * R(), z = z0 + 0.5 + (z1 - z0 - 1) * R(); if (x < q.x0 - 1.1 || x > q.x1 + 1.1 || z < q.z0 - 1.1 || z > q.z1 + 1.1) return [x, z]; } };
    for (let i = 0; i < nf; i++) { const [x, z] = beira(); m.position.set(x, 0, z); m.rotation.set(0.3 * (R() - 0.5), R() * 6, 0.3 * (R() - 0.5)); m.scale.setScalar(0.8 + 0.7 * R()); m.updateMatrix(); f.setMatrixAt(i, m.matrix); }
    for (let i = 0; i < nt; i++) { const [x, z] = beira(); m.position.set(x, 0.1, z); m.rotation.set(0.6 * (R() - 0.5), R() * 6, 0.6 * (R() - 0.5)); m.scale.setScalar(0.5 + 0.8 * R()); m.updateMatrix(); t.setMatrixAt(i, m.matrix); t.setColorAt(i, cor.set(['#5aa330', '#7cc648', '#8fd255'][i % 3])); }
    const bola = new THREE.SphereGeometry(1.15, 28, 18), cb = new Cola().por(bola.toNonIndexed(), (x, y, z) => (Math.abs(y) > 1.09 ? '#ffffff' : ['#e3202c', '#ffffff', '#ffc629', '#ffffff', '#2f7de1', '#ffffff'][Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 5.999)])), b = malha(cb.geometria(), material('#ffffff', 0.35, { vertexColors: true }), x1 - 1.5, 1.12, q.z0 + 3); b.rotation.set(0.5, 0.4, 0.7);
    for (const o of [c, f, t]) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; o.raycast = () => {}; } b.castShadow = false;
    const tr = malha(travessas.geometria(), material('#ffffff', 0.9, { vertexColors: true })); tr.castShadow = false; tr.raycast = b.raycast = () => {}; g.add(c, tr, f, t, b);
  }
  get beira(): { x0: number; x1: number; z0: number; z1: number } { return this.lados; }
  /** `perto`: há alguém atravessando ali? Carro de brinquedo também freia. */
  avancar(dt: number, perto: (x: number, z: number) => boolean): void {
    const q = this.lados; this.frota.forEach((c, i) => {
      const [a, b] = c.eixo === 'z' ? [q.z0 - 0.8, q.z1 + 0.8] : [q.x0 - 0.8, q.x1 + 0.8], s = Math.sign(c.v), mao = 0.15 * (c.eixo === 'z' ? -s : s), fx = (u: number) => (c.eixo === 'z' ? { x: c.em + mao, z: u } : { x: u, z: c.em + mao }), adiante = fx(c.u + s * 0.5);
      c.freio += ((perto(adiante.x, adiante.z) ? 0 : 1) - c.freio) * Math.min(1, dt * 7); c.u += c.v * c.freio * dt; if (c.u > b) c.u = a; if (c.u < a) c.u = b;
      const p = fx(c.u), borda = Math.min(1, Math.min(c.u - a, b - c.u) / 0.3); M.makeRotationY(c.eixo === 'z' ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : s > 0 ? 0 : Math.PI).scale(S.setScalar(Math.max(0.001, borda))).setPosition(p.x, 0.012 + 0.006 * Math.abs(Math.sin(c.u * 31)) * c.freio, p.z); this.carros.setMatrixAt(i, M);
    });
    this.carros.count = this.frota.length; this.carros.visible = this.frota.length > 0; this.carros.instanceMatrix.needsUpdate = true;
  }
}
const M = new THREE.Matrix4(), S = new THREE.Vector3();
