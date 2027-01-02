// O que o dono pôs no terreno: a cerca e o quintal, com o nível de cada um à vista. Muda só quando o nível muda.
import * as THREE from 'three';
import { sorteio } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import type { Predio } from '../../regras/cidade';
import { abriga } from '../../regras/cidade';
import { CORES_DE_CASA, guardar, tintaDaCidade } from './construcao';
import { LATA, MADEIRA, PALITOS, PLASTICO, fosforo, lapis, palito } from './retalhos';
import { LOTE, LOTES } from './planta';

const F = LOTE.meia - 0.05, T = -LOTE.tras + 0.05, B = LOTE.frente - 0.06;
/** Os cantos por onde a cerca passa, com x para longe da rua: do fundo, pela lateral de fora, até o meio da frente. O lado da rua fica aberto. */
const VOLTA: readonly [number, number][] = [[-F, T], [F, T], [F, B], [0.34, B]];
function pontos(passo: number): { x: number; z: number; ry: number }[] {
  const l: { x: number; z: number; ry: number }[] = [];
  for (let i = 0; i < VOLTA.length - 1; i++) { const [a, b] = VOLTA[i], [c, d] = VOLTA[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / passo)); for (let k = 0; k < n; k++) l.push({ x: a + ((c - a) * (k + 0.5)) / n, z: b + ((d - b) * (k + 0.5)) / n, ry: Math.abs(c - a) > 0.01 ? 0 : Math.PI / 2 }); }
  return l;
}
/** 1: fósforos tortos e um barbante. 2: palitos de sorvete, com travessa. 3: régua inteira, com lápis nas esquinas. */
function cerca(c: Cola, nivel: number, s: number, cor: string): void {
  const R = sorteio(nivel * 7 + 3);
  if (nivel === 1) {
    const l = pontos(0.44); for (const p of l) { const t = 0.1 * (R() - 0.5); fosforo(c, [p.x * s, 0, p.z], [p.x * s + t, 0.15 + 0.05 * R(), p.z + 0.06 * (R() - 0.5)], 0.011); }
    for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], q = new THREE.CatmullRomCurve3([[a.x, 0.13, a.z], [(a.x + b.x) / 2, 0.075, (a.z + b.z) / 2], [b.x, 0.13, b.z]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))); c.por(new THREE.TubeGeometry(q, 6, 0.005, 4), '#e9d9b0', undefined, PANO); }
  } else if (nivel === 2) {
    pontos(0.125).forEach((p, i) => palito(c, p.x * s, 0, p.z, 0.19 + 0.02 * (i % 2), PALITOS[i % PALITOS.length], { ry: p.ry, larg: 0.07, esp: 0.018 }));
    for (let i = 0; i < 3; i++) { const [a, b] = VOLTA[i], [d, e] = VOLTA[i + 1]; c.por(new THREE.BoxGeometry(Math.hypot(d - a, e - b), 0.026, 0.014), cor, encaixe((s * (a + d)) / 2, 0.11, (b + e) / 2 + (i === 1 ? 0 : 0.016), 0, i === 1 ? Math.PI / 2 : 0), MADEIRA); }
  } else {
    for (let i = 0; i < 3; i++) {
      const [a, b] = VOLTA[i], [d, e] = VOLTA[i + 1], l = Math.hypot(d - a, e - b), m = encaixe((s * (a + d)) / 2, 0.13, (b + e) / 2, 0, i === 1 ? -s * Math.PI / 2 : 0);
      c.por(new THREE.BoxGeometry(l, 0.17, 0.022), '#ffd23c', m, PLASTICO).por(new THREE.BoxGeometry(l, 0.03, 0.03), cor, m.clone().multiply(encaixe(0, 0.09, 0)), PLASTICO);
      for (let k = 0; k < l / 0.075 - 1; k++) c.por(new THREE.BoxGeometry(0.007, k % 5 ? 0.04 : 0.075, 0.026), '#1b2747', m.clone().multiply(encaixe(-l / 2 + 0.05 + k * 0.075, 0.058 - (k % 5 ? 0.02 : 0.0375), 0)), TINTA);
    }
    for (const [x, z] of VOLTA) lapis(c, [x * s, 0, z], [x * s, 0.36, z], cor, 0.026);
  }
}
/** 2: a casinha e a tigela do bicho. 3: a churrasqueira, e uma cadeira de praia. */
function quintal(c: Cola, nivel: number, s: number, cor: string): void {
  const x = -0.62 * s, R = sorteio(nivel + 11);
  // um tufo de mato e uma pedra: o quintal de quem não faz nada
  for (let i = 0; i < 5; i++) palito(c, x + 0.05 * (i - 2), 0, -0.16 + 0.03 * (i % 2), 0.08 + 0.05 * R(), i % 2 ? '#5fae45' : '#7fc65a', { rz: 0.25 * (i - 2) * 0.4, larg: 0.02, esp: 0.012 });
  if (nivel < 2) { c.por(new THREE.DodecahedronGeometry(0.06, 0), '#aab4b0', encaixe(x + 0.13, 0.03, -0.1, 0, 0.5, 0, 1.3, 0.7, 1), PANO); return; }
  // casinha de bicho: caixa de fósforos com telhado de carta
  const m = encaixe(x, 0, -0.36, 0, 0.25 * s), n = (a: number, b: number, d: number) => m.clone().multiply(encaixe(a, b, d));
  c.por(new THREE.BoxGeometry(0.24, 0.17, 0.2), '#e6b36a', n(0, 0.085, 0), PANO).por(new THREE.CircleGeometry(0.056, 18), '#3a2318', n(0, 0.085, 0.102), PANO).por(new THREE.BoxGeometry(0.112, 0.06, 0.002), '#3a2318', n(0, 0.042, 0.1015), PANO);
  for (const k of [1, -1]) c.por(new THREE.BoxGeometry(0.17, 0.014, 0.26), cor, n(k * 0.068, 0.205, 0).multiply(encaixe(0, 0, 0, 0, 0, -k * 0.55)), PANO);
  c.por(new THREE.CylinderGeometry(0.05, 0.062, 0.035, 18), '#2f7de1', [x + 0.17 * s, 0.018, -0.17], PLASTICO).por(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 16), '#a8692f', [x + 0.17 * s, 0.036, -0.17], PANO);
  if (nivel < 3) return;
  // churrasqueira: meia lata sobre três clipes. A brasa é papel vermelho.
  const g = encaixe(-0.7 * s, 0, 0.42), q = (a: number, b: number, d: number) => g.clone().multiply(encaixe(a, b, d));
  c.por(new THREE.CylinderGeometry(0.13, 0.08, 0.09, 22), '#3a3f4a', q(0, 0.21, 0), LATA).por(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 20), '#ff6a2a', q(0, 0.252, 0), [0, 0.3]);
  for (let i = -3; i <= 3; i++) c.por(new THREE.BoxGeometry(0.24 - 0.012 * i * i, 0.006, 0.008), '#c8d3dc', q(0, 0.262, i * 0.031), ACO);
  for (const a of [0.5, 2.6, 4.7]) c.por(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), '#7b8794', q(Math.cos(a) * 0.075, 0.085, Math.sin(a) * 0.075), ACO);
  c.por(new THREE.SphereGeometry(0.03, 10, 7), '#8a4b2a', q(-0.04, 0.28, 0.02).multiply(encaixe(0, 0, 0, 0, 0.5, 0, 1.6, 0.8, 0.8)), PANO).por(new THREE.SphereGeometry(0.03, 10, 7), '#a5602c', q(0.05, 0.28, -0.03).multiply(encaixe(0, 0, 0, 0, -0.4, 0, 1.5, 0.8, 0.8)), PANO);
}

/** A cerca e o quintal de um lote, prontos para desenhar. A chave diz tudo o que muda. */
export function doTerreno(p: Predio, i: number): { chave: string; geometria: THREE.BufferGeometry } | null {
  if (!abriga(p)) return null; const l = LOTES[i], a = p.comodos.cerca.nivel, b = p.comodos.quintal.nivel, chave = `terreno${a}${b}${l.lado}${i}`;
  return { chave, geometria: guardar(chave, () => { const c = new Cola(), cor = CORES_DE_CASA[i]; cerca(c, a, l.lado, cor); quintal(c, b, l.lado, cor); return c.geometria(); }) };
}
/** Uma malha por terreno. */
export class Terrenos {
  readonly grupo = grupo();
  private malhas: (THREE.Mesh | null)[] = LOTES.map(() => null); private chaves: string[] = LOTES.map(() => '');
  /** Cercas no chão: a Snow passou. Ela mesma se levanta depois. */
  private tombo: number[] = LOTES.map(() => 99);
  constructor(private readonly env: THREE.Texture | null) {}
  ajustar(lotes: readonly (Predio | null)[]): void {
    LOTES.forEach((l, i) => {
      const p = lotes[i], q = p && doTerreno(p, i), k = q ? q.chave : ''; if (k === this.chaves[i]) return;
      this.chaves[i] = k; if (this.malhas[i]) this.grupo.remove(this.malhas[i]!); this.malhas[i] = null; if (!q) return;
      const m = malha(q.geometria, tintaDaCidade(this.env), l.x, l.y, l.z); m.raycast = () => {}; this.grupo.add(m); this.malhas[i] = m;
    });
  }
  derrubar(i: number): void { this.tombo[i] = 0; }
  avancar(dt: number): void { this.tombo.forEach((t, i) => { const m = this.malhas[i]; if (t > 9) { if (m && m.rotation.x) m.rotation.set(0, 0, 0); return; } const u = (this.tombo[i] = t + dt); if (m) { const k = u < 7 ? Math.min(1, u / 0.25) : Math.max(0, 1 - (u - 7) / 1.2); m.rotation.x = -0.045 * k + 0.05 * Math.exp(-u * 4) * Math.sin(u * 24); m.rotation.z = 0.05 * k; } }); }
}
