// A sucata: coisinhas que caíram atrás do sofá e que os brinquedos chamam de matéria-prima.
import * as THREE from 'three';
import { TAU } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, placa, type Acabamento } from '../../nucleo/pecas';
import type { Forma } from '../../regras/conteudo';

const rolo = (r: number, h: number, n = 18, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), PLASTICO: Acabamento = [0, 0.22], MADEIRA: Acabamento = [0, 0.7];
/** Peças que só enchem o monte. */
export type Entulho = Forma | 'lata' | 'regua' | 'mola' | 'bloco' | 'rolha' | 'clipe';
type Fazer = (cor: string) => Cola;
const pinos = (c: Cola, r: number, y: number, cor: string) => { for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) c.por(rolo(r * 0.2, 0.012, 10), cor, [x * r * 0.3, y, z * r * 0.3], PANO); };

const FAZER: Record<Entulho, Fazer> = {
  tampinha: (cor) => {
    const c = new Cola().por(rolo(0.105, 0.028, 16, 0.098), cor, [0, 0.028, 0], ACO).por(rolo(0.078, 0.006, 14), '#fff4dd', [0, 0.045, 0], TINTA);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.por(new THREE.CylinderGeometry(0.01, 0.019, 0.03, 5, 1, true), cor, [Math.cos(a) * 0.104, 0.015, Math.sin(a) * 0.104], ACO); }
    return c;
  },
  botao: (cor) => { const c = new Cola().por(rolo(0.115, 0.03, 18), cor, [0, 0.016, 0], PLASTICO).por(new THREE.TorusGeometry(0.1, 0.017, 5, 18), cor, encaixe(0, 0.034, 0, Math.PI / 2), PLASTICO); pinos(c, 0.1, 0.031, '#3a2418'); return c; },
  dado: (cor) => {
    const c = new Cola().por(new THREE.BoxGeometry(0.15, 0.15, 0.15), '#fffaf0', [0, 0.075, 0], PLASTICO), p = new THREE.CircleGeometry(0.016, 10);
    const face = (n: readonly (readonly [number, number])[], m: THREE.Matrix4) => { for (const [a, b] of n) c.por(p, cor, m.clone().multiply(encaixe(a * 0.042, b * 0.042, 0.0762)), TINTA); }, M = (rx: number, ry: number) => encaixe(0, 0.075, 0, rx, ry, 0);
    face([[-1, -1], [0, 0], [1, 1]], M(-Math.PI / 2, 0)); face([[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], M(0, 0)); face([[0, 0]], M(0, Math.PI / 2)); face([[-1, 1], [1, -1]], M(0, -Math.PI / 2)); face([[-1, -1], [1, 1], [-1, 1], [1, -1]], M(0, Math.PI));
    return c;
  },
  engrenagem: (cor) => { const c = new Cola().por(new THREE.TorusGeometry(0.08, 0.034, 5, 16), cor, encaixe(0, 0.03, 0, Math.PI / 2), ACO); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; c.por(new THREE.BoxGeometry(0.042, 0.05, 0.036), cor, encaixe(Math.cos(a) * 0.122, 0.03, Math.sin(a) * 0.122, 0, -a), ACO); } return c.por(new THREE.TorusGeometry(0.03, 0.013, 5, 9), cor, encaixe(0, 0.03, 0, Math.PI / 2), ACO).por(new THREE.BoxGeometry(0.13, 0.03, 0.026), cor, [0, 0.03, 0], ACO); },
  pilha: () => new Cola().por(rolo(0.052, 0.15), '#1d2636', encaixe(-0.03, 0.052, 0, 0, 0, Math.PI / 2), TINTA).por(rolo(0.0528, 0.07), '#d9864a', encaixe(0.08, 0.052, 0, 0, 0, Math.PI / 2), ACO).por(rolo(0.02, 0.025, 10), '#cfd8e1', encaixe(0.126, 0.052, 0, 0, 0, Math.PI / 2), ACO).por(new THREE.BoxGeometry(0.075, 0.006, 0.03), '#ffc629', [-0.03, 0.104, 0], TINTA),
  lapis: (cor) => new Cola().por(rolo(0.03, 0.2, 6), cor, encaixe(-0.02, 0.03, 0, 0, 0, Math.PI / 2), TINTA).por(rolo(0.03, 0.06, 6, 0.008), '#f0c890', encaixe(-0.15, 0.03, 0, 0, 0, Math.PI / 2), MADEIRA).por(rolo(0.009, 0.016, 6, 0.002), '#2b2b33', encaixe(-0.186, 0.03, 0, 0, 0, Math.PI / 2), TINTA).por(rolo(0.031, 0.03, 12), '#cfd8e1', encaixe(0.09, 0.03, 0, 0, 0, Math.PI / 2), ACO).por(rolo(0.029, 0.03, 12), '#ff8fa8', encaixe(0.118, 0.03, 0, 0, 0, Math.PI / 2), BORRACHA),
  roda: (cor) => { const c = new Cola().por(new THREE.TorusGeometry(0.088, 0.04, 7, 16), '#2b3142', encaixe(0, 0.04, 0, Math.PI / 2), BORRACHA).por(rolo(0.062, 0.052, 14), cor, [0, 0.04, 0], PLASTICO).por(rolo(0.022, 0.066, 10), '#fff4dd', [0, 0.04, 0], TINTA); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.por(new THREE.BoxGeometry(0.02, 0.07, 0.024), '#2b3142', encaixe(Math.cos(a) * 0.126, 0.04, Math.sin(a) * 0.126, 0, -a), BORRACHA); } return c; },
  parafuso: () => { const c = new Cola().por(rolo(0.022, 0.17, 10), '#aab6c2', encaixe(0.03, 0.05, 0, 0, 0, Math.PI / 2), ACO).por(rolo(0.056, 0.034, 6), '#cfd8e1', encaixe(-0.07, 0.05, 0, 0, 0, Math.PI / 2), ACO); for (let i = 0; i < 5; i++) c.por(new THREE.TorusGeometry(0.023, 0.007, 4, 9), '#8796a6', encaixe(i * 0.024, 0.05, 0, 0, Math.PI / 2 + 0.12), ACO); return c; },
  meia: (cor) => {
    const c = new Cola(), faixa = (i: number) => (i % 2 ? '#fff8e7' : cor);
    for (let i = 0; i < 6; i++) c.por(rolo(0.05, 0.034, 10, 0.052), faixa(i), encaixe(0.02 + 0.014 * Math.sin(i), 0.055, -0.13 + i * 0.033, Math.PI / 2, 0, 0, 1.15, 1, 0.75), PANO);
    c.por(new THREE.SphereGeometry(0.058, 10, 7), cor, encaixe(0.03, 0.052, 0.07, 0, 0, 0, 1.15, 0.8, 1), PANO);
    for (let i = 0; i < 4; i++) c.por(rolo(0.05, 0.034, 10), faixa(i), encaixe(0.075 + i * 0.032, 0.05, 0.085, 0, 0, Math.PI / 2, 0.75, 1, 1.05), PANO);
    return c.por(new THREE.SphereGeometry(0.052, 10, 7), cor, encaixe(0.19, 0.05, 0.085, 0, 0, 0, 0.8, 0.8, 1.05), PANO);
  },
  carretel: (cor) => { const c = new Cola(); for (const y of [0.014, 0.156]) c.por(rolo(0.092, 0.028, 16), '#d9a566', [0, y, 0], MADEIRA); c.por(rolo(0.052, 0.13, 12), cor, [0, 0.085, 0], PANO); for (let i = 0; i < 4; i++) c.por(new THREE.TorusGeometry(0.053, 0.011, 4, 12), cor, encaixe(0, 0.044 + i * 0.027, 0, Math.PI / 2), PANO); return c; },
  lata: (cor) => { const c = new Cola().por(rolo(0.11, 0.2, 16), '#cfd8e1', encaixe(0, 0.11, 0, 0, 0, Math.PI / 2), ACO).por(rolo(0.1115, 0.13, 16, 0.1115), cor, encaixe(0, 0.11, 0, 0, 0, Math.PI / 2), TINTA); for (const x of [-0.1, 0.1]) c.por(new THREE.TorusGeometry(0.107, 0.009, 4, 16), '#aab6c2', encaixe(x, 0.11, 0, 0, Math.PI / 2), ACO); return c.por(rolo(0.05, 0.002, 14), '#fff4dd', encaixe(0, 0.11, 0.112, Math.PI / 2), TINTA); },
  regua: (cor) => { const c = new Cola().por(new THREE.BoxGeometry(0.42, 0.016, 0.085), cor, [0, 0.01, 0], TINTA); for (let i = 0; i < 13; i++) c.por(new THREE.BoxGeometry(0.005, 0.003, i % 3 ? 0.022 : 0.036), '#2b3142', [-0.19 + i * 0.0315, 0.0195, 0.03 - (i % 3 ? 0 : 0.007)], TINTA); return c; },
  mola: () => { const p = Array.from({ length: 60 }, (_, i) => { const u = i / 59, a = u * TAU * 5.5; return new THREE.Vector3(-0.11 + 0.22 * u, 0.055 + Math.cos(a) * 0.05, Math.sin(a) * 0.05); }); return new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 62, 0.0095, 4), '#aebccb', undefined, ACO); },
  bloco: (cor) => { const c = new Cola().por(new THREE.BoxGeometry(0.19, 0.095, 0.13), cor, [0, 0.048, 0], PLASTICO); for (const x of [-0.058, 0, 0.058]) for (const z of [-0.031, 0.031]) c.por(rolo(0.02, 0.024, 8), cor, [x, 0.105, z], PLASTICO); return c; },
  rolha: () => new Cola().por(rolo(0.06, 0.14, 14, 0.052), '#c99a62', encaixe(0, 0.058, 0, 0, 0, Math.PI / 2), MADEIRA).por(rolo(0.053, 0.003, 14), '#a87540', encaixe(-0.071, 0.058, 0, 0, 0, Math.PI / 2), MADEIRA),
  clipe: (cor) => { const l = (r: number, x0: number, x1: number) => [new THREE.Vector3(x0, 0.01, r), new THREE.Vector3(x1, 0.01, r), new THREE.Vector3(x1 + r, 0.01, 0), new THREE.Vector3(x1, 0.01, -r), new THREE.Vector3(x0, 0.01, -r)]; return new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...l(0.045, -0.08, 0.07), new THREE.Vector3(-0.1, 0.012, -0.012), new THREE.Vector3(-0.06, 0.014, 0.024), new THREE.Vector3(0.04, 0.014, 0.022)]), 30, 0.0095, 4), cor, undefined, ACO); },
};
export const CORES_DE_SUCATA = ['#e3202c', '#2f7de1', '#ffc629', '#43b649', '#ff7a24', '#8a4be0', '#14b8a6', '#ff6fae'];
/** Uma pecinha deitada no chão, com uns 20 centésimos de comprimento. */
export const pecinha = (f: Entulho, cor = CORES_DE_SUCATA[0]): THREE.BufferGeometry => FAZER[f](cor).geometria();
export const ENTULHO = Object.keys(FAZER) as Entulho[];

/** Chave de corda, do tamanho das costas do robô. O eixo é +X e a borboleta fica na ponta. */
export function chaveDeCorda(cor = '#f6b73c'): Cola {
  const c = new Cola().por(rolo(0.04, 0.3, 14), cor, encaixe(0.15, 0, 0, 0, 0, Math.PI / 2), ACO).por(rolo(0.062, 0.04, 14), cor, encaixe(0.02, 0, 0, 0, 0, Math.PI / 2), ACO);
  for (const s of [1, -1]) c.por(new THREE.TorusGeometry(0.115, 0.036, 9, 26), cor, encaixe(0.36, 0, s * 0.125, 0, Math.PI / 2, 0, 1, 0.82, 1), ACO);
  return c.por(placa(0.08, 0.1, 0.03, 0.05), cor, [0.3, 0, 0], ACO);
}
