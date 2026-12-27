// As três casas que vieram com as classes: a lata de biscoito, a de blocos de encaixar e o videogame velho. Um modelo só de cada, sem mudar com o nível.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TAU } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, type Acabamento } from '../../nucleo/pecas';
import { LATA, PLASTICO, botao } from './retalhos';

export type CasaNova = 'lata' | 'blocos' | 'console';
/** Altura em que o telhado assenta e a da saída de fumaça. */
export const TELHADO: Record<CasaNova, number> = { lata: 0.66, blocos: 0.63, console: 0.6 };
const caixa = (l: number, a: number, p: number, r = 0.02) => new RoundedBoxGeometry(l, a, p, 2, r), VIDRO: Acabamento = [0.1, 0.12];
const arco = (l: number, a: number): THREE.Shape => { const f = new THREE.Shape(); f.moveTo(-l, 0); f.lineTo(-l, a); f.absarc(0, a, l, Math.PI, 0, true); f.lineTo(l, 0); return f; };
/** Chapa recortada e encurvada em volta de um cilindro. */
const curva = (f: THREE.Shape, r: number): THREE.BufferGeometry => { const g = new THREE.ShapeGeometry(f, 12), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r; p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r); } g.computeVertexNormals(); return g; };

/** Blocos com pino quadrado, como os do mecânico: desenho do jogo. */
function bloco(c: Cola, l: number, a: number, p: number, cor: string, x: number, y: number, z: number, pinos = 0): void {
  c.por(caixa(l - 0.006, a - 0.006, p - 0.006, 0.012), cor, [x, y + a / 2, z], PLASTICO);
  for (let i = 0; i < pinos; i++) c.por(caixa(0.06, 0.03, 0.06, 0.01), cor, [x + (i - (pinos - 1) / 2) * (l / pinos), y + a + 0.012, z], PLASTICO);
}
export const CORPO: Record<CasaNova, (cor: string) => THREE.BufferGeometry> = {
  lata: (cor) => {
    const c = new Cola(), R = 0.35, H = 0.64;
    c.por(new THREE.CylinderGeometry(R, R, H, 40, 1), '#d3dbe3', [0, H / 2, 0], LATA).por(new THREE.CylinderGeometry(R + 0.004, R + 0.004, H - 0.1, 40, 1, true), cor, [0, H / 2, 0], TINTA);
    for (const y of [0.014, 0.05, H - 0.05, H - 0.014]) c.por(new THREE.TorusGeometry(R + 0.003, 0.012, 7, 40), '#eef3f7', encaixe(0, y, 0, Math.PI / 2), ACO);
    // faixa creme com biscoitos desenhados: ninguém tirou o rótulo
    c.por(new THREE.CylinderGeometry(R + 0.007, R + 0.007, 0.13, 40, 1, true), '#fff1d2', [0, 0.5, 0], TINTA);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, m = encaixe(Math.sin(a) * (R + 0.008), 0.5, Math.cos(a) * (R + 0.008), 0, a); c.por(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 16), '#d59a50', m.clone().multiply(encaixe(0, 0, 0.002, Math.PI / 2)), PANO); for (const [u, v] of [[0.014, 0.012], [-0.016, 0.006], [0.004, -0.018]]) c.por(new THREE.SphereGeometry(0.007, 6, 5), '#5a3216', m.clone().multiply(encaixe(u, v, 0.006)), TINTA); }
    c.por(curva(arco(0.115, 0.23), R + 0.008), '#fff1d2', undefined, TINTA).por(curva(arco(0.092, 0.222), R + 0.012), '#8a4b2a', undefined, TINTA).por(new THREE.SphereGeometry(0.018, 10, 8), '#ffd23c', [0.055, 0.15, R + 0.014], ACO);
    for (const a of [0.86, -0.86]) { const m = encaixe(Math.sin(a) * (R + 0.008), 0.27, Math.cos(a) * (R + 0.008), 0, a); c.por(new THREE.CircleGeometry(0.082, 22), '#fff1d2', m, TINTA).por(new THREE.CircleGeometry(0.064, 22), '#ffe58a', m.clone().multiply(encaixe(0, 0, 0.004)), VIDRO).por(new THREE.BoxGeometry(0.128, 0.01, 0.006), '#fff1d2', m.clone().multiply(encaixe(0, 0, 0.007)), TINTA).por(new THREE.BoxGeometry(0.01, 0.128, 0.006), '#fff1d2', m.clone().multiply(encaixe(0, 0, 0.007)), TINTA); }
    // capacho de tampinha e uma chave de abrir lata, enrolada, de escultura no jardim
    c.por(new THREE.CylinderGeometry(0.13, 0.14, 0.02, 22), '#d7263d', [0, 0.012, R + 0.15], TINTA).por(new THREE.TorusGeometry(0.055, 0.012, 7, 18), '#c3ced8', encaixe(0.38, 0.24, 0.22, 0, 0.5), ACO).por(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 7), '#c3ced8', [0.38, 0.1, 0.22], ACO);
    return c.geometria();
  },
  blocos: (cor) => {
    const c = new Cola(), cores = [cor, '#ffc629', '#2f7de1', '#43b649', '#e3202c', '#ff7a24'], L = 0.72, P = 0.56, A = 0.115;
    c.por(caixa(L + 0.14, 0.03, P + 0.16, 0.012), '#5fb04a', [0, 0.015, 0], PLASTICO);
    for (let f = 0; f < 5; f++) {
      const y = 0.03 + f * A, d = f % 2 ? 0.12 : 0, topo = f === 4 ? 2 : 0;
      for (let i = 0; i < 3; i++) for (const s of [1, -1]) bloco(c, 0.13, A, P / 3 - 0.002, cores[(f * 2 + i + (s > 0 ? 1 : 0)) % 6], s * (L / 2 - 0.065), y, -P / 3 + (i * P) / 3, topo ? 1 : 0);
      for (let i = 0; i < 3; i++) bloco(c, L / 3 - 0.09, A, 0.12, cores[(f + i * 2) % 6], -0.16 + i * 0.16, y, -P / 2 + 0.06);
      // na frente, o vão da porta à esquerda e o da janela à direita
      const vao = f < 3; if (vao) bloco(c, 0.08, A, 0.12, cores[(f + 4) % 6], 0.04 + d * 0.1, y, P / 2 - 0.06); if (!vao) { bloco(c, 0.24, A, 0.12, cores[(f + 1) % 6], -0.12, y, P / 2 - 0.06, topo); bloco(c, 0.24, A, 0.12, cores[(f + 3) % 6], 0.12, y, P / 2 - 0.06, topo); } if (vao && f !== 1 && f !== 2) bloco(c, 0.2, A, 0.12, cores[(f + 5) % 6], 0.19, y, P / 2 - 0.06);
    }
    c.por(caixa(0.2, 0.34, 0.05, 0.02), '#fff4dd', [-0.12, 0.2, P / 2 - 0.05], PLASTICO).por(new THREE.SphereGeometry(0.02, 10, 8), '#e3202c', [-0.05, 0.19, P / 2 - 0.015], TINTA);
    c.por(caixa(0.2, 0.22, 0.03, 0.01), '#bfeaff', [0.19, 0.26, P / 2 - 0.05], VIDRO).por(new THREE.BoxGeometry(0.2, 0.014, 0.04), '#fff4dd', [0.19, 0.26, P / 2 - 0.045], PLASTICO).por(new THREE.BoxGeometry(0.014, 0.22, 0.04), '#fff4dd', [0.19, 0.26, P / 2 - 0.045], PLASTICO);
    // jardim de encaixe: uma árvore de três peças e um degrau
    bloco(c, 0.2, 0.05, 0.1, '#ffc629', -0.12, 0.03, P / 2 + 0.02); bloco(c, 0.06, 0.09, 0.06, '#8a5a2b', 0.36, 0.03, P / 2 + 0.03); bloco(c, 0.17, 0.09, 0.13, '#2f9a35', 0.35, 0.12, P / 2 + 0.03); bloco(c, 0.1, 0.09, 0.09, '#43b649', 0.35, 0.21, P / 2 + 0.03, 1);
    return c.geometria();
  },
  console: (cor) => {
    const c = new Cola(), L = 0.8, P = 0.58, A = 0.46;
    // o aparelho em pé, com o cartucho de telhado; a tela virou janela
    c.por(caixa(L, 0.1, P, 0.03), '#4a4f5e', [0, 0.05, 0], PLASTICO).por(caixa(L - 0.04, A, P - 0.05, 0.05), '#e9e4d6', [0, 0.1 + A / 2, 0], PLASTICO).por(caixa(L - 0.02, 0.05, P - 0.03, 0.02), cor, [0, 0.13, 0], PLASTICO);
    const z = (P - 0.05) / 2;
    c.por(caixa(0.36, 0.27, 0.03, 0.03), '#2b2f3a', [0.15, 0.36, z], PLASTICO).por(caixa(0.29, 0.2, 0.02, 0.012), '#7be0b0', [0.15, 0.36, z + 0.012], VIDRO);
    // na tela, um joguinho parado na mesma fase desde sempre
    for (const [a, b, k] of [[-0.11, -0.07, '#1b5e4a'], [-0.07, -0.07, '#1b5e4a'], [-0.03, -0.07, '#1b5e4a'], [0.01, -0.07, '#1b5e4a'], [0.09, -0.07, '#1b5e4a'], [0.11, -0.07, '#1b5e4a'], [-0.06, -0.03, '#e3202c'], [-0.06, 0.005, '#ffd9b0'], [0.05, 0.03, '#ffd23c'], [0.09, 0.03, '#ffd23c']] as const) c.por(new THREE.BoxGeometry(0.032, 0.032, 0.006), k, [0.15 + a, 0.36 + b, z + 0.025], TINTA);
    c.por(new THREE.ExtrudeGeometry(arco(0.1, 0.24), { depth: 0.03, bevelEnabled: false }), cor, [-0.22, 0.1, z], PLASTICO).por(new THREE.SphereGeometry(0.018, 10, 8), '#ffd23c', [-0.16, 0.22, z + 0.036], ACO);
    botao(c, '#e3202c', encaixe(-0.05, 0.16 + 0.02, z + 0.004), 0.034); botao(c, '#ffc629', encaixe(0.03, 0.18, z + 0.004), 0.034); for (let i = 0; i < 5; i++) c.por(new THREE.BoxGeometry(0.012, 0.05, 0.006), '#4a4f5e', [0.2 + i * 0.026, 0.18, z + 0.004], PLASTICO);
    // o controle de capacho, com o fio que não chega à tomada
    const m = encaixe(-0.2, 0.03, P / 2 + 0.16, 0, 0.12); c.por(caixa(0.3, 0.05, 0.16, 0.024), '#4a4f5e', m, PLASTICO).por(new THREE.BoxGeometry(0.07, 0.014, 0.024), '#1b2030', m.clone().multiply(encaixe(-0.08, 0.03, 0)), BORRACHA).por(new THREE.BoxGeometry(0.024, 0.014, 0.07), '#1b2030', m.clone().multiply(encaixe(-0.08, 0.03, 0)), BORRACHA);
    for (const [x, k] of [[0.06, '#e3202c'], [0.11, '#ffc629']] as const) c.por(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 14), k, m.clone().multiply(encaixe(x, 0.03, 0)), PLASTICO);
    c.por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.06, 0.03, 0.42], [0.1, 0.014, 0.5], [0.24, 0.014, 0.4], [0.38, 0.014, 0.44], [0.41, 0.014, 0.3], [0.36, 0.05, 0.2]].map(([a, b, d]) => new THREE.Vector3(a, b, d))), 40, 0.01, 6), '#2b2f3a', undefined, BORRACHA);
    return c.geometria();
  },
};
export const TAMPO: Record<CasaNova, (cor: string) => THREE.BufferGeometry> = {
  lata: () => {
    const c = new Cola(), R = 0.4, m = encaixe(0, 0.02, 0, 0.05, 0, -0.07), n = (x: number, y: number, z: number) => m.clone().multiply(encaixe(x, y, z));
    c.por(new THREE.CylinderGeometry(R, R, 0.07, 40), '#17a398', n(0, 0.03, 0), TINTA).por(new THREE.TorusGeometry(R, 0.016, 7, 40), '#eef3f7', n(0, 0, 0).multiply(encaixe(0, 0, 0, Math.PI / 2)), ACO).por(new THREE.CylinderGeometry(0.24, 0.27, 0.025, 34), '#fff1d2', n(0, 0.075, 0), TINTA);
    c.por(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14), '#c3ced8', n(-0.2, 0.15, -0.08), LATA).por(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 18), '#e3202c', n(-0.2, 0.26, -0.08), TINTA).por(new THREE.TorusGeometry(0.06, 0.013, 7, 20), '#eef3f7', n(0.06, 0.1, 0.05).multiply(encaixe(0, 0, 0, 1.2, 0.3)), ACO);
    return c.geometria();
  },
  blocos: (cor) => { const c = new Cola(); for (let i = 0; i < 4; i++) { const w = 0.8 - i * 0.19; for (const s of [1, -1]) if (w > 0.2) bloco(c, w / 2, 0.075, 0.66, i % 2 ? '#fff4dd' : cor, (s * w) / 4, i * 0.075, 0, i === 3 ? 0 : 0); } bloco(c, 0.12, 0.2, 0.12, '#8a4be0', 0.2, 0.1, -0.14, 1); for (const z of [-0.2, 0, 0.2]) bloco(c, 0.13, 0.05, 0.12, '#ffc629', 0, 0.29, z, 1); return c.geometria(); },
  console: (cor) => {
    const c = new Cola();
    c.por(caixa(0.52, 0.05, 0.2, 0.016), '#2b2f3a', [0, -0.01, -0.02], PLASTICO).por(caixa(0.44, 0.3, 0.1, 0.02), '#5b6070', encaixe(0, 0.13, -0.02, -0.08), PLASTICO).por(caixa(0.32, 0.18, 0.02, 0.01), cor, encaixe(0, 0.15, 0.036, -0.08), TINTA).por(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 18), '#ffd23c', encaixe(-0.06, 0.15, 0.048, Math.PI / 2 - 0.08), TINTA).por(new THREE.BoxGeometry(0.12, 0.03, 0.01), '#fff4dd', encaixe(0.07, 0.18, 0.046, -0.08), TINTA).por(new THREE.BoxGeometry(0.09, 0.024, 0.01), '#fff4dd', encaixe(0.07, 0.13, 0.05, -0.08), TINTA);
    for (let i = 0; i < 5; i++) c.por(new THREE.BoxGeometry(0.03, 0.03, 0.104), '#494e5c', encaixe(-0.16 + i * 0.08, 0.265, -0.03, -0.08), PLASTICO);
    // antena de coelho com bombril
    for (const s of [1, -1]) c.por(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6), '#c3ced8', encaixe(0.29 + s * 0.07, 0.16, -0.14, 0, 0, -s * 0.42), ACO).por(new THREE.IcosahedronGeometry(0.03, 1), '#9aa6b2', [0.29 + s * 0.14, 0.32, -0.14], ACO);
    c.por(new THREE.SphereGeometry(0.05, 14, 8, 0, TAU, 0, Math.PI / 2), '#2b2f3a', [0.29, 0, -0.14], PLASTICO); return c.geometria();
  },
};
