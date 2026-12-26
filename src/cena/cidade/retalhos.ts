// Retalhos de que as construções de sucata são feitas: palitos, fósforos, lápis, latas e tampinhas. Cada função cola a peça onde mandarem.
import * as THREE from 'three';
import { TAU } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, type Acabamento } from '../../nucleo/pecas';

export const MADEIRA: Acabamento = [0, 0.7], PLASTICO: Acabamento = [0, 0.24], LATA: Acabamento = [0.55, 0.42];
/** Palitos desbotados pelo sol: madeira crua e restos de tinta. */
export const PALITOS = ['#e6c48f', '#d9a866', '#e9d9a6', '#c98f55', '#93bccb', '#d98876', '#e6c48f', '#a9c48a'];
export type V = readonly [x: number, y: number, z: number];
const cilindro = (r: number, h: number, n: number, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const CIMA = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
/** Leva uma peça de altura 1, em pé e centrada, para o vão entre dois pontos. `giro` é em volta do próprio eixo. */
export function entre(a: V, b: V, giro = 0, larg = 1, fundo = larg): THREE.Matrix4 {
  A.set(...a); B.set(...b).sub(A); const l = B.length();
  return new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(CIMA, B.divideScalar(l)).multiply(new THREE.Quaternion().setFromAxisAngle(CIMA, giro)), new THREE.Vector3(larg, l, fundo));
}
/** Palito de sorvete em pé, com a base em `x, y, z`. */
export const palito = (c: Cola, x: number, y: number, z: number, h: number, cor: string, { ry = 0, rz = 0, larg = 0.09, esp = 0.022 } = {}): Cola => c.por(new THREE.CapsuleGeometry(larg / 2, Math.max(0.01, h - larg), 3, 10).scale(1, 1, esp / larg), cor, encaixe(x, y, z, 0, ry, rz).multiply(encaixe(0, h / 2, 0)), MADEIRA);
/** Fósforo de um ponto a outro, com a cabeça no segundo. */
export const fosforo = (c: Cola, a: V, b: V, r = 0.013): Cola => c.por(new THREE.BoxGeometry(2 * r, 1, 2 * r), '#ecd3a0', entre(a, b), MADEIRA).por(new THREE.SphereGeometry(r * 1.75, 9, 7), '#d7263d', encaixe(...b, 0, 0, 0, 1, 1.35, 1), PANO);
/** Lápis de um ponto a outro. A borracha fica no segundo; a ponta, no primeiro. */
export function lapis(c: Cola, a: V, b: V, cor: string, r = 0.027): Cola {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), l = v.length(), em = (u: number): V => [a[0] + (v.x * u) / l, a[1] + (v.y * u) / l, a[2] + (v.z * u) / l];
  return c.por(cilindro(r, 1, 6), cor, entre(em(0.07), em(l - 0.07)), TINTA).por(cilindro(r * 0.2, 1, 6, r), '#f0c890', entre(em(0), em(0.07)), MADEIRA).por(cilindro(r * 1.04, 1, 12), '#cfd8e1', entre(em(l - 0.07), em(l - 0.03)), ACO).por(cilindro(r * 0.98, 1, 12), '#ff8fa8', entre(em(l - 0.03), em(l)), BORRACHA);
}
/** Tampinha de garrafa deitada, com a borda serrilhada para baixo. */
export function tampa(c: Cola, cor: string, m: THREE.Matrix4, miolo = '#fff4dd'): Cola {
  c.por(cilindro(0.1, 0.03, 18, 0.092), cor, m.clone().multiply(encaixe(0, 0.026, 0)), LATA).por(cilindro(0.072, 0.006, 16), miolo, m.clone().multiply(encaixe(0, 0.043, 0)), TINTA);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.por(new THREE.CylinderGeometry(0.009, 0.018, 0.03, 5, 1, true), cor, m.clone().multiply(encaixe(Math.cos(a) * 0.099, 0.014, Math.sin(a) * 0.099)), LATA); }
  return c;
}
/** Canudo listrado de um ponto a outro. */
export const canudo = (c: Cola, a: V, b: V, r = 0.026, cores: readonly [string, string] = ['#e3202c', '#ffffff'], n = 7): Cola => { for (let i = 0; i < n; i++) { const p = (u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; c.por(cilindro(r, 1, 12), cores[i % 2], entre(p(i / n), p((i + 1) / n)), PLASTICO); } return c; };
/** Botão grande, virado para +Z: serve de janela acesa. */
export function botao(c: Cola, cor: string, m: THREE.Matrix4, r = 0.085): Cola {
  c.por(cilindro(r, 0.026, 22), cor, m.clone().multiply(encaixe(0, 0, 0.013, Math.PI / 2)), PLASTICO).por(new THREE.TorusGeometry(r * 0.88, r * 0.15, 7, 22), cor, m.clone().multiply(encaixe(0, 0, 0.028)), PLASTICO);
  for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) c.por(cilindro(r * 0.15, 0.006, 9), '#5a3a18', m.clone().multiply(encaixe(p * r * 0.3, q * r * 0.3, 0.026, Math.PI / 2)), PANO);
  return c;
}
/** Rodinha de carrinho deitada. */
export function rodinha(c: Cola, cor: string, m: THREE.Matrix4, r = 0.1): Cola {
  c.por(new THREE.TorusGeometry(r * 0.72, r * 0.32, 8, 18), '#2b3142', m.clone().multiply(encaixe(0, r * 0.32, 0, Math.PI / 2)), BORRACHA).por(cilindro(r * 0.5, r * 0.5, 14), cor, m.clone().multiply(encaixe(0, r * 0.3, 0)), PLASTICO).por(cilindro(r * 0.17, r * 0.6, 10), '#fff4dd', m.clone().multiply(encaixe(0, r * 0.32, 0)), TINTA);
  return c;
}
/** Engrenagem virada para +Z, com `n` dentes. */
export function engrenagem(cor: string, r = 0.13, n = 10, acab: Acabamento = LATA): Cola {
  const c = new Cola().por(new THREE.TorusGeometry(r * 0.72, r * 0.22, 6, 22), cor, encaixe(0, 0, 0, 0, 0, 0, 1, 1, 0.8), acab).por(new THREE.TorusGeometry(r * 0.24, r * 0.12, 6, 12), cor, undefined, acab);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.por(new THREE.BoxGeometry(r * 0.24, r * 0.26, r * 0.3), cor, encaixe(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, 0, 0, 0, a), acab); }
  for (let i = 0; i < 4; i++) c.por(new THREE.BoxGeometry(r * 1.3, r * 0.17, r * 0.2), cor, encaixe(0, 0, 0, 0, 0, (i / 4) * Math.PI), acab);
  return c;
}
/** Estrela de cinco pontas virada para +Z. */
export function estrela(r: number, fundo = 0.012): THREE.BufferGeometry {
  const s = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * 0.46 : r; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
  return new THREE.ExtrudeGeometry(s, { depth: fundo, bevelEnabled: false });
}
/** Lata aberta em cima, de cantos redondos: parede, fundo e rótulo. */
export function lataAberta(c: Cola, larg: number, fundo: number, alto: number, cor: string, m: THREE.Matrix4): Cola {
  const volta = (w: number, d: number, r: number, s: THREE.Shape | THREE.Path) => { s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.absarc(w - r, -d + r, r, -Math.PI / 2, 0, false); s.lineTo(w, d - r); s.absarc(w - r, d - r, r, 0, Math.PI / 2, false); s.lineTo(-w + r, d); s.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-w, -d + r); s.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5, false); return s; };
  const w = larg / 2, d = fundo / 2, r = Math.min(w, d) * 0.62, e = 0.014, deita = m.clone().multiply(encaixe(0, 0, 0, -Math.PI / 2));
  /** Anel entre duas folgas, para dentro da medida da lata, erguido do fundo. */
  const anel = (fora: number, dentro: number | null, h: number, cor: string, y: number, acab: Acabamento) => { const s = volta(w - fora, d - fora, r - fora, new THREE.Shape()) as THREE.Shape; if (dentro !== null) s.holes.push(volta(w - dentro, d - dentro, r - dentro, new THREE.Path())); c.por(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }), cor, deita.clone().multiply(encaixe(0, 0, y)), acab); };
  anel(0, e / 2, alto, cor, 0, TINTA); anel(e / 2, e, alto, '#cfd8e1', 0, LATA); anel(e, null, 0.012, '#7c8894', 0, LATA);
  anel(-0.008, null, 0.012, '#dfe7ee', -0.002, ACO); anel(-0.008, e, 0.016, '#e8eef3', alto - 0.008, ACO);
  return c;
}
