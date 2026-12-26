// A mobília da casa: seis cômodos, três níveis cada, o defeito de cada um e o remendo de blocos do mecânico. Tudo tralha de gente grande.
// Medidas em palmos, com a base no chão. Cada móvel é uma malha só, no mesmo material dos objetos de cena.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ACO, BORRACHA, Cola, PANO, PAPEL, encaixe as e, malha, type Acabamento } from '../../nucleo/pecas';
import { TAU, sorteio } from '../../nucleo/matematica';
import type { ComodoId, UtensilioId } from '../../regras/conteudo';
import { materialDeCena } from '../teatro/coisas';

const caixa = (l: number, a: number, f: number, r = 0.03) => new RoundedBoxGeometry(l, a, f, 2, Math.min(r, l / 2.05, a / 2.05, f / 2.05));
const cil = (r1: number, r2: number, a: number, n = 16) => new THREE.CylinderGeometry(r1, r2, a, n);
const bola = (r: number, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const aro = (r: number, t: number, arco = TAU, n = 18) => new THREE.TorusGeometry(r, t, 7, n, arco);
const cone = (r: number, a: number, n = 14) => new THREE.ConeGeometry(r, a, n);
const BRILHA: Acabamento = [0, 0.2], MADEIRA: Acabamento = [0, 0.7], c = () => new Cola();
type Molde = () => Cola;

/** Onde fica cada cômodo dentro da sala de estar, em palmos, e o que a câmera enquadra quando alguém cuida dele. */
export const LUGAR: Record<ComodoId, { x: number; y: number; z: number; giro: number; ve: { x: number; y: number; z: number; l: number; a: number } }> = {
  sala: { x: 0.12, y: 0, z: -1.95, giro: 0, ve: { x: 0.12, y: 0.95, z: -1.9, l: 1.35, a: 1.15 } },
  quarto: { x: -2.05, y: 0, z: -1.15, giro: 0.5, ve: { x: -1.85, y: 0.75, z: -1.1, l: 1.3, a: 1.1 } },
  cozinha: { x: 2.05, y: 0, z: -1.05, giro: -0.42, ve: { x: 1.85, y: 0.8, z: -1, l: 1.3, a: 1.1 } },
  telhado: { x: 0, y: 4.05, z: -0.75, giro: 0, ve: { x: 0, y: 3.75, z: -0.8, l: 2.1, a: 1.15 } },
  cerca: { x: -1.75, y: 1.55, z: -4.1, giro: 0, ve: { x: -1.75, y: 2.45, z: -2.6, l: 0.86, a: 0.8 } },
  quintal: { x: -1.75, y: 1.55, z: -3.3, giro: 0, ve: { x: -1.75, y: 2.25, z: -2.6, l: 0.86, a: 0.8 } },
};
/** A janela, na parede do fundo. É por ela que se vê o quintal e que as coisas saem voando. */
export const JANELA = { x: -1.75, y: 2.35, l: 1.55, a: 1.35 };

const almofada = (l: number, a: number, f: number) => caixa(l, a, f, Math.min(l, a, f) * 0.42);
function sofa(k: Cola, cor: string, claro: string, ac: Acabamento = PANO): Cola {
  return k.por(caixa(1.7, 0.34, 0.72, 0.1), cor, [0, 0.27, 0], ac).por(caixa(1.7, 0.72, 0.26, 0.12), cor, [0, 0.66, -0.28], ac).por(caixa(0.26, 0.58, 0.74, 0.12), cor, [-0.82, 0.42, 0], ac).por(caixa(0.26, 0.58, 0.74, 0.12), cor, [0.82, 0.42, 0], ac)
    .por(almofada(0.68, 0.2, 0.6), claro, [-0.35, 0.5, 0.05], ac).por(almofada(0.68, 0.2, 0.6), claro, [0.35, 0.5, 0.05], ac);
}
const MOVEIS: Record<ComodoId, readonly [Molde, Molde, Molde]> = {
  sala: [
    () => { // caixa de fósforo, com a lixa de lado e palitos no lugar dos pés
      const k = c().por(caixa(1.75, 0.32, 0.72, 0.02), '#f3c64a', [0, 0.36, 0], PAPEL).por(caixa(1.76, 0.18, 0.02, 0.005), '#7a3d2c', [0, 0.36, 0.36], [0, 1]).por(caixa(1.75, 0.66, 0.2, 0.02), '#e8b431', [0, 0.78, -0.3], PAPEL).por(cil(0.2, 0.2, 0.02, 20), '#d7263d', e(0, 0.84, -0.19, Math.PI / 2), PAPEL).por(cil(0.13, 0.13, 0.022, 20), '#fff4dd', e(0, 0.84, -0.188, Math.PI / 2), PAPEL)
        .por(caixa(0.18, 0.46, 0.72, 0.02), '#f7d673', [-0.86, 0.5, 0], PAPEL).por(caixa(0.18, 0.46, 0.72, 0.02), '#f7d673', [0.86, 0.5, 0], PAPEL).por(almofada(1.5, 0.14, 0.6), '#fff4dd', [0, 0.57, 0.04], PANO);
      for (const [x, z] of [[-0.75, 0.28], [0.75, 0.28], [-0.75, -0.3], [0.75, -0.3]]) k.por(caixa(0.05, 0.22, 0.05, 0.01), '#e9c98f', [x, 0.12, z], MADEIRA).por(bola(0.05, 8), '#d7263d', [x, 0.03, z], BRILHA);
      return k;
    },
    () => { const k = sofa(c(), '#ffd23c', '#4fb85a'), R = sorteio(4); for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 1.5, y = 0.14 + R() * 0.26; k.por(bola(0.03 + R() * 0.03, 6), '#d99a00', e(x, y, 0.352, 0, 0, 0, 1, 1, 0.3), BORRACHA); } return k.por(almofada(0.4, 0.34, 0.16), '#ff6f91', e(-0.52, 0.78, 0.02, -0.25, 0.2, 0.3), PANO); },
    () => { // cinema: o celular velho na parede, a pipoca e o sofá de veludo
      const k = sofa(c(), '#a3223f', '#c93a57').por(caixa(1.95, 1.2, 0.1, 0.12), '#20242f', [0, 2.05, -0.56], BRILHA).por(caixa(1.62, 1.02, 0.02, 0.02), '#7fd6ff', [0, 2.05, -0.5], BRILHA).por(cil(0.06, 0.06, 0.02, 14), '#3a4150', e(0.89, 2.05, -0.5, Math.PI / 2), BRILHA);
      k.por(caixa(1.62, 0.34, 0.021, 0.01), '#58b548', [0, 1.72, -0.499], BRILHA).por(cil(0.17, 0.17, 0.022, 18), '#ffd23c', e(0.5, 2.32, -0.499, Math.PI / 2), BRILHA).por(caixa(0.34, 0.3, 0.022, 0.02), '#e3202c', [-0.32, 1.95, -0.498], BRILHA).por(cil(0.002, 0.26, 0.2, 4), '#fff4dd', e(-0.32, 2.18, -0.51, 0, Math.PI / 4, 0, 1, 1, 0.1), BRILHA);
      k.por(cil(0.17, 0.12, 0.3, 14), '#ffffff', [0.98, 0.17, 0.45], PAPEL); for (let i = 0; i < 4; i++) k.por(caixa(0.05, 0.29, 0.02, 0.005), '#e3202c', e(0.98 + 0.15 * Math.sin(i * 0.8 - 1.2), 0.17, 0.45 + 0.15 * Math.cos(i * 0.8 - 1.2), 0, i * 0.8 - 1.2), PAPEL); for (let i = 0; i < 9; i++) k.por(bola(0.055, 7), i % 3 ? '#fffaf0' : '#ffe9a8', [0.98 + 0.09 * Math.cos(i * 2.4), 0.34 + 0.03 * (i % 3), 0.45 + 0.09 * Math.sin(i * 2.4)], PANO);
      return k;
    },
  ],
  quarto: [
    () => { // lata de sardinha, com a tampa enrolada na cabeceira
      const k = c().por(caixa(1.05, 0.36, 1.8, 0.17), '#b9c6d2', [0, 0.2, 0], ACO).por(caixa(0.92, 0.05, 1.66, 0.02), '#8c9aa8', [0, 0.385, 0], ACO).por(cil(0.15, 0.15, 0.94, 18), '#d5dfe8', e(0, 0.52, -0.86, 0, 0, Math.PI / 2), ACO).por(cil(0.06, 0.06, 0.96, 12), '#8c9aa8', e(0, 0.52, -0.86, 0, 0, Math.PI / 2), ACO).por(aro(0.11, 0.025), '#ffd23c', e(0.5, 0.62, -0.8, 0, Math.PI / 2), ACO);
      return k.por(almofada(0.86, 0.2, 1.1), '#3f8fe0', [0, 0.48, 0.28], PANO).por(almofada(0.72, 0.18, 0.4), '#fffdf6', [0, 0.52, -0.52], PANO).por(caixa(0.88, 0.05, 0.16, 0.02), '#ffffff', [0, 0.57, -0.18], PANO);
    },
    () => { // luva de forno: dorme-se dentro
      const k = c().por(almofada(1.15, 0.42, 1.75), '#e3202c', [0, 0.24, 0.05], PANO).por(almofada(0.42, 0.36, 0.8), '#e3202c', e(0.62, 0.24, 0.12, 0, -0.5), PANO).por(caixa(1.2, 0.3, 0.3, 0.12), '#fff4dd', [0, 0.3, 0.85], PANO).por(almofada(0.8, 0.22, 0.42), '#fffdf6', [0, 0.52, 0.72], PANO).por(aro(0.13, 0.035), '#fff4dd', e(0.62, 0.42, 0.98, 1.57), PANO);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 1; j++) k.por(bola(0.028, 6), '#fff4dd', [i * 0.2, 0.445, j * 0.3 - 0.1], PANO); return k;
    },
    () => { // beliche com escorregador de régua
      const k = c(); for (const [x, z] of [[-0.5, -0.8], [0.5, -0.8], [-0.5, 0.8], [0.5, 0.8]]) k.por(cil(0.05, 0.05, 1.75, 6), '#ffc629', [x, 0.87, z], MADEIRA).por(cone(0.05, 0.13, 6), '#e9c98f', [x, 1.81, z], MADEIRA);
      for (const [y, cor] of [[0.36, '#3f8fe0'], [1.22, '#ff7a24']] as const) k.por(caixa(1.05, 0.1, 1.7, 0.03), '#dfae6e', [0, y, 0], MADEIRA).por(almofada(0.92, 0.18, 1.1), cor, [0, y + 0.13, 0.22], PANO).por(almofada(0.74, 0.16, 0.38), '#fffdf6', [0, y + 0.14, -0.55], PANO);
      k.por(caixa(1.62, 0.05, 0.42, 0.015), '#ffe07a', e(1.02, 0.66, 0.5, 0, 0, -0.78), BRILHA); for (let i = 0; i < 13; i++) k.por(caixa(0.015, 0.012, i % 3 ? 0.1 : 0.2, 0.003), '#7a4f14', new THREE.Matrix4().multiplyMatrices(e(1.02, 0.66, 0.5, 0, 0, -0.78), e(-0.74 + i * 0.12, 0.03, 0.2 - (i % 3 ? 0.05 : 0.1)))); return k;
    },
  ],
  cozinha: [
    () => { // mesa de tampinha sobre um carretel, com um dedal de sopa
      const k = c().por(cil(0.56, 0.56, 0.09, 30), '#2f7de1', [0, 0.72, 0], BRILHA).por(cil(0.48, 0.48, 0.02, 30), '#dff0ff', [0, 0.77, 0], BRILHA).por(cil(0.2, 0.2, 0.56, 16), '#e3202c', [0, 0.38, 0], PANO).por(cil(0.34, 0.34, 0.08, 18), '#dfae6e', [0, 0.04, 0], MADEIRA).por(cil(0.34, 0.34, 0.08, 18), '#dfae6e', [0, 0.64, 0], MADEIRA); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; k.por(bola(0.035, 6), '#1f5fb8', [Math.cos(a) * 0.57, 0.72, Math.sin(a) * 0.57], BRILHA); }
      return k.por(cil(0.13, 0.1, 0.19, 14), '#c8d3dc', [-0.12, 0.87, 0.1], ACO).por(cil(0.1, 0.1, 0.02, 14), '#ff9d3c', [-0.12, 0.95, 0.1], BRILHA).por(caixa(0.05, 0.03, 0.4, 0.01), '#e9c98f', e(0.2, 0.795, 0.08, 0, 0.5), MADEIRA);
    },
    () => { // pia de casca de noz, torneira de canudo
      const k = c().por(caixa(1.25, 0.72, 0.62, 0.06), '#7cc6a4', [0, 0.38, 0], BRILHA).por(caixa(1.32, 0.09, 0.7, 0.03), '#fff4dd', [0, 0.78, 0], BRILHA).por(bola(0.33, 18), '#a9703c', e(-0.18, 0.82, 0.02, 0, 0, 0, 1.15, 0.5, 0.85), MADEIRA).por(bola(0.28, 18), '#8fd8ff', e(-0.18, 0.9, 0.02, 0, 0, 0, 1.1, 0.28, 0.8), BRILHA);
      k.por(cil(0.035, 0.035, 0.56, 10), '#e3202c', [-0.18, 1.08, -0.26], BRILHA).por(cil(0.035, 0.035, 0.26, 10), '#ffffff', e(-0.18, 1.34, -0.14, Math.PI / 2 - 0.2), BRILHA).por(bola(0.04, 8), '#e3202c', [-0.18, 1.35, -0.26], BRILHA);
      for (const x of [-0.31, 0.31]) k.por(caixa(0.52, 0.5, 0.03, 0.02), '#65b391', [x, 0.36, 0.31], BRILHA).por(cil(0.05, 0.05, 0.04, 14), '#ffd23c', e(x + (x < 0 ? 0.17 : -0.17), 0.42, 0.34, Math.PI / 2), BRILHA);
      return k.por(cil(0.16, 0.16, 0.03, 18), '#ffffff', e(0.42, 0.95, -0.16, 1.2), BRILHA).por(cil(0.16, 0.16, 0.03, 18), '#ff9ac2', e(0.42, 0.93, -0.06, 1.2), BRILHA);
    },
    () => { // máquina de panqueca: chapa, canhão e muita confiança
      const k = c().por(caixa(1.1, 0.85, 0.7, 0.12), '#ff7a24', [0, 0.45, 0], BRILHA).por(caixa(0.7, 0.4, 0.03, 0.04), '#fff4dd', [-0.1, 0.5, 0.35], BRILHA).por(cil(0.36, 0.4, 0.1, 22), '#3a3f4a', [-0.1, 0.93, 0], ACO).por(cil(0.3, 0.3, 0.05, 20), '#f3cf8e', [-0.1, 1, 0], PAPEL).por(cil(0.16, 0.2, 0.62, 16), '#c8d3dc', e(0.42, 1.2, 0, 0, 0, -0.55), ACO).por(aro(0.17, 0.04), '#e3202c', e(0.58, 1.46, 0, Math.PI / 2 - 0.55, 0.0, 0), BRILHA);
      k.por(bola(0.055, 10), '#e3202c', [-0.3, 0.58, 0.37], BRILHA).por(bola(0.055, 10), '#43b649', [-0.1, 0.58, 0.37], BRILHA).por(bola(0.055, 10), '#2f7de1', [0.1, 0.58, 0.37], BRILHA).por(aro(0.12, 0.02, Math.PI), '#20242f', e(-0.1, 0.36, 0.37, Math.PI, 0, 0), BRILHA); for (let i = 0; i < 5; i++) k.por(cil(0.22, 0.22, 0.045, 18), i % 2 ? '#e9b86a' : '#f3cf8e', [-0.86, 0.03 + i * 0.047, 0.36], PAPEL); return k.por(caixa(0.1, 0.05, 0.1, 0.02), '#fff3b0', [-0.86, 0.28, 0.36], BRILHA);
    },
  ],
  telhado: [
    () => { const k = c().por(caixa(6, 0.06, 2.6, 0.01), '#fffdf4', undefined, PAPEL); for (let i = 0; i < 9; i++) k.por(caixa(6, 0.012, 0.025, 0.003), '#8fc0ee', [0, -0.034, -1.05 + i * 0.27], PAPEL); return k.por(caixa(0.03, 0.013, 2.6, 0.003), '#ff7a8a', [-2.1, -0.035, 0], PAPEL).por(cil(0.09, 0.09, 0.07, 14), '#d3a56c', [-2.6, 0, -0.6], PAPEL).por(cil(0.09, 0.09, 0.07, 14), '#d3a56c', [-2.6, 0, 0.6], PAPEL); },
    () => { // telhas de cartas de baralho
      const k = c().por(caixa(6, 0.05, 2.6, 0.01), '#c9b48c', [0, 0.05, 0], PAPEL); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = -2.7 + i * 0.9 + (j % 2 ? 0.2 : -0.1), z = -0.8 + j * 0.8, verm = (i + j) % 2 === 0; k.por(caixa(0.82, 0.03, 0.98, 0.03), '#ffffff', e(x, -0.02 - 0.02 * j, z, 0.05, 0.04 * Math.sin(i * 5 + j)), PAPEL); if (verm) k.por(cil(0.14, 0.14, 0.02, 4), '#e3202c', e(x, -0.045 - 0.02 * j, z, 0.05, 0), PAPEL); else k.por(bola(0.11, 10), '#20242f', e(x, -0.04 - 0.02 * j, z + 0.05, 0, 0, 0, 1, 0.12, 1), PAPEL).por(cone(0.12, 0.02, 3), '#20242f', [x, -0.045 - 0.02 * j, z - 0.1], PAPEL); } return k;
    },
    () => c().por(caixa(6, 0.05, 2.6, 0.01), '#33405e', [0, 0.06, 0], PAPEL).por(caixa(6, 0.07, 0.1, 0.02), '#dfae6e', [0, 0.02, -1.1], MADEIRA).por(caixa(6, 0.07, 0.1, 0.02), '#dfae6e', [0, 0.02, 1.1], MADEIRA).por(cil(0.1, 0.13, 0.6, 14), '#ffc629', e(1.75, -0.4, 0.35, 0.7, 0, 0.35), ACO).por(cil(0.075, 0.1, 0.4, 14), '#e3202c', e(1.6, -0.72, 0.68, 0.7, 0, 0.35), BRILHA).por(cil(0.13, 0.13, 0.05, 14), '#e3202c', e(1.86, -0.15, 0.12, 0.7, 0, 0.35), BRILHA),
  ],
  cerca: [
    () => { const k = c(); for (let i = 0; i < 9; i++) k.por(caixa(0.2, 1, 0.05, 0.09), ['#f0d2a0', '#e9c98f', '#f6deb6'][i % 3], e(-1.12 + i * 0.28, 0.42 + 0.03 * Math.sin(i * 4), 0, 0, 0, 0.05 * Math.sin(i * 7)), MADEIRA); return k.por(caixa(2.6, 0.12, 0.05, 0.05), '#ff9ac2', [0, 0.55, 0.05], MADEIRA).por(caixa(2.6, 0.12, 0.05, 0.05), '#ffd23c', [0, 0.25, 0.05], MADEIRA); },
    () => { const k = c(), L = ['#e3202c', '#ff7a24', '#ffc629', '#43b649', '#2f7de1', '#8a4be0', '#ff5fa8']; for (let i = 0; i < 10; i++) k.por(cil(0.11, 0.11, 0.9, 6), L[i % 7], [-1.15 + i * 0.255, 0.42, 0], BRILHA).por(cone(0.11, 0.22, 6), '#f3dcae', [-1.15 + i * 0.255, 0.98, 0], MADEIRA).por(cone(0.045, 0.09, 6), L[i % 7], [-1.15 + i * 0.255, 1.05, 0], BRILHA); return k.por(caixa(2.6, 0.08, 0.05, 0.02), '#fff4dd', [0, 0.4, 0.12], PAPEL); },
    () => { const k = c(); for (const [x, cor] of [[-0.92, '#ffd86b'], [0.92, '#9ee2ff']] as const) { k.por(caixa(0.85, 0.9, 0.05, 0.02), cor, [x, 0.45, 0], BRILHA); for (let i = 0; i < 8; i++) k.por(caixa(0.015, i % 4 ? 0.1 : 0.2, 0.012, 0.003), '#4a3a14', [x - 0.35 + i * 0.1, 0.9 - (i % 4 ? 0.05 : 0.1), 0.03]); } return k.por(cil(0.06, 0.06, 1.25, 12), '#e3202c', [-0.46, 0.6, 0], BRILHA).por(cil(0.06, 0.06, 1.25, 12), '#e3202c', [0.46, 0.6, 0], BRILHA).por(bola(0.1), '#ffc629', [-0.46, 1.27, 0], BRILHA).por(bola(0.1), '#ffc629', [0.46, 1.27, 0], BRILHA); },
  ],
  quintal: [
    () => { const k = c().por(caixa(3, 0.1, 1.5, 0.04), '#a4754a', [0, -0.04, 0], [0, 1]), R = sorteio(9); for (let i = 0; i < 12; i++) k.por(bola(0.05 + R() * 0.05, 7), i % 2 ? '#b98a5e' : '#8f633c', [(R() - 0.5) * 2.4, 0.02, (R() - 0.5) * 1.2], [0, 1]); return k.por(caixa(0.05, 0.3, 0.05, 0.01), '#4c9a2e', e(0.5, 0.14, 0.2, 0, 0, 0.3)).por(caixa(0.05, 0.24, 0.05, 0.01), '#4c9a2e', e(0.56, 0.12, 0.2, 0, 0, -0.4)); },
    () => { const k = c().por(caixa(3, 0.22, 1.5, 0.05), '#4fae46', [0, 0, 0], PANO), R = sorteio(6); for (let i = 0; i < 40; i++) k.por(bola(0.05, 6), i % 2 ? '#3d9636' : '#66c25a', e((R() - 0.5) * 2.8, 0.1, (R() - 0.5) * 1.3, 0, 0, 0, 1, 0.5, 1), PANO); for (const [x, z, cor] of [[-0.5, 0.3, '#ff5fa8'], [0.4, 0.1, '#ffd23c'], [0.05, 0.42, '#ffffff']] as const) k.por(cil(0.015, 0.015, 0.3, 5), '#2f7a28', [x, 0.24, z]).por(bola(0.08, 9), cor, [x, 0.42, z], PANO); return k; },
    () => { const k = c().por(caixa(3, 0.22, 1.5, 0.05), '#4fae46', [0, 0, 0], PANO).por(cil(0.72, 0.66, 0.24, 32), '#2f7de1', [0.05, 0.22, 0.1], BRILHA).por(cil(0.63, 0.63, 0.03, 32), '#8fe3ff', [0.05, 0.32, 0.1], BRILHA).por(aro(0.69, 0.045), '#ffffff', e(0.05, 0.34, 0.1, 1.57), BRILHA).por(caixa(0.7, 0.05, 0.2, 0.02), '#ffd86b', [-0.72, 0.62, 0.1], BRILHA).por(cil(0.03, 0.03, 0.6, 8), '#e3202c', [-0.98, 0.32, 0.02], BRILHA).por(cil(0.03, 0.03, 0.6, 8), '#e3202c', [-0.98, 0.32, 0.18], BRILHA); return k.por(aro(0.14, 0.05), '#ff7a24', e(0.3, 0.37, 0.2, 1.57), BRILHA); },
  ],
};

/** O remendo: blocos que não combinam com nada. Na casa do desafeto, todos da pior cor que ele tinha na maleta. */
const BONITAS = ['#e3202c', '#ffc629', '#2f7de1', '#43b649', '#ff8fd0', '#8a4be0', '#ff7a24'], FEIAS = ['#8f8a2a', '#7d7a24', '#9a8f3a'];
const bloco = (k: Cola, cor: string, x: number, y: number, z: number, giro = 0, l = 0.3, a = 0.17, f = 0.17): Cola => { const M = e(x, y, z, 0, giro), em = (m: THREE.Matrix4) => new THREE.Matrix4().multiplyMatrices(M, m); return k.por(caixa(l, a, f, 0.02), cor, em(e(0, a / 2, 0)), BRILHA).por(caixa(l * 0.3, 0.05, f * 0.5, 0.012), cor, em(e(-l * 0.24, a + 0.02, 0)), BRILHA).por(caixa(l * 0.3, 0.05, f * 0.5, 0.012), cor, em(e(l * 0.24, a + 0.02, 0)), BRILHA); };
/** Onde os blocos entram em cada cômodo: lugar, giro e tamanho. A ordem é a do encaixe. */
export const BLOCOS: Record<ComodoId, readonly (readonly [number, number, number, number, number])[]> = {
  sala: [[-0.55, 0.02, 0.42, 0, 1.25], [-0.15, 0.02, 0.42, 0.06, 1.25], [0.25, 0.02, 0.42, 0, 1.25], [-0.36, 0.24, 0.42, 0, 1.25], [0.06, 0.24, 0.42, 0, 1.25], [0.62, 0.62, 0.1, 0.5, 1.2]],
  quarto: [[0.1, 0.02, 0.98, 0, 1.3], [-0.32, 0.02, 0.98, 0, 1.3], [0.46, 0.02, 0.9, 0.7, 1.3], [-0.1, 0.25, 0.98, 0, 1.3], [0.3, 0.25, 0.97, 0, 1.3], [0.1, 0.48, 0.97, 0, 1.3]],
  cozinha: [[-0.2, 0.02, 0.44, 0, 1.3], [0.2, 0.02, 0.44, 0, 1.3], [0, 0.25, 0.44, 0, 1.3], [-0.34, 0.25, 0.42, 0.3, 1.3], [0.36, 0.25, 0.42, -0.3, 1.3], [0.05, 0.48, 0.42, 0, 1.3]],
  telhado: [[0.1, -0.2, 0.5, 0, 1.9], [0.62, -0.2, 0.5, 0, 1.9], [-0.42, -0.2, 0.5, 0, 1.9], [0.36, -0.2, 0.16, 0, 1.9], [-0.16, -0.2, 0.16, 0, 1.9], [0.1, -0.2, 0.84, 0, 1.9]],
  cerca: [[-0.1, 0, 0.12, 0, 1.3], [0.26, 0, 0.12, 0, 1.3], [-0.1, 0.22, 0.12, 0, 1.3], [0.26, 0.22, 0.12, 0, 1.3], [0.08, 0.44, 0.12, 0, 1.3], [0.08, 0.66, 0.12, 0, 1.3]],
  quintal: [[0, 0.1, 0.4, 0, 1.4], [0.42, 0.1, 0.4, 0, 1.4], [-0.4, 0.1, 0.4, 0, 1.4], [0.2, 0.1, 0.12, 0, 1.4], [-0.2, 0.1, 0.12, 0, 1.4], [0, 0.1, 0.66, 0, 1.4]],
};
/** `quantos` blocos já encaixados. */
function remendo(k: ComodoId, tipo: 1 | 2, quantos: number, semente: number): Cola { const l = tipo === 2 ? FEIAS : BONITAS, f = c(); BLOCOS[k].slice(0, quantos).forEach(([x, y, z, g, t], i) => bloco(f, l[(i * 2 + semente) % l.length], x, y, z, g, 0.3 * t, 0.17 * t, 0.17 * t)); return f; }

const UTENS: Record<UtensilioId, Molde> = {
  tapaOuvidos: () => c().por(aro(0.42, 0.05, Math.PI), '#20242f', [0, 0.5, 0], BRILHA).por(cil(0.24, 0.24, 0.2, 20), '#ffb300', e(-0.42, 0.36, 0, 0, 0, Math.PI / 2), BRILHA).por(cil(0.24, 0.24, 0.2, 20), '#ffb300', e(0.42, 0.36, 0, 0, 0, Math.PI / 2), BRILHA).por(cil(0.2, 0.2, 0.1, 20), '#fff4dd', e(-0.3, 0.36, 0, 0, 0, Math.PI / 2), PANO).por(cil(0.2, 0.2, 0.1, 20), '#fff4dd', e(0.3, 0.36, 0, 0, 0, Math.PI / 2), PANO),
  gnomo: () => c().por(cil(0.16, 0.24, 0.36), '#2f7de1', [0, 0.18, 0], BRILHA).por(bola(0.17), '#f4bf98', [0, 0.48, 0], BRILHA).por(cone(0.21, 0.48), '#e3202c', [0, 0.79, 0], BRILHA).por(bola(0.16), '#ffffff', e(0, 0.38, 0.08, 0, 0, 0, 1, 1.2, 0.8), PANO).por(bola(0.045), '#ff9a7a', [0, 0.5, 0.17], BRILHA).por(bola(0.02, 8), '#1d1a26', [-0.06, 0.55, 0.14], BRILHA).por(bola(0.02, 8), '#1d1a26', [0.06, 0.55, 0.14], BRILHA),
  balde: () => c().por(cil(0.3, 0.23, 0.42, 20), '#4fa3ff', [0, 0.21, 0], BRILHA).por(aro(0.3, 0.025), '#dff0ff', e(0, 0.42, 0, 1.57), BRILHA).por(cil(0.27, 0.27, 0.02, 20), '#9fe0ff', [0, 0.38, 0], BRILHA).por(aro(0.15, 0.06), '#ff7a24', e(0, 0.42, 0, 1.45), BRILHA).por(aro(0.3, 0.015, Math.PI), '#c8d3dc', e(0, 0.42, 0, 0.6), ACO),
  sugestoes: () => c().por(caixa(0.55, 0.5, 0.36, 0.03), '#c98a4a', [0, 0.42, 0], MADEIRA).por(caixa(0.34, 0.04, 0.12, 0.01), '#20242f', [0, 0.675, 0]).por(caixa(0.22, 0.3, 0.012, 0.004), '#ffffff', e(0.02, 0.74, 0, 0, 0, 0.1), PAPEL).por(cil(0.05, 0.05, 0.03, 12), '#ffd23c', e(0, 0.44, 0.19, Math.PI / 2), ACO).por(caixa(0.1, 0.18, 0.1, 0.01), '#a9703c', [-0.18, 0.09, 0], MADEIRA).por(caixa(0.1, 0.18, 0.1, 0.01), '#a9703c', [0.18, 0.09, 0], MADEIRA).por(bola(0.05, 6), '#fffdf4', [0.05, 0.03, 0.2], PAPEL).por(bola(0.04, 6), '#fffdf4', [-0.08, 0.03, 0.24], PAPEL),
  muro: () => c().por(caixa(1.05, 0.75, 0.05, 0.02), '#8fd8ff', [0, 0.45, 0], PAPEL).por(caixa(1.05, 0.26, 0.055, 0.02), '#ffe0a0', [0, 0.2, 0], PAPEL).por(cil(0.11, 0.11, 0.06, 18), '#ffc21f', e(-0.3, 0.64, 0, Math.PI / 2), PAPEL).por(caixa(0.05, 0.36, 0.06, 0.015), '#a9703c', e(0.26, 0.42, 0, 0, 0, -0.12), PAPEL).por(bola(0.15, 10), '#2f8a3a', e(0.22, 0.62, 0, 0, 0, 0.2, 1.4, 0.45, 0.25), PAPEL).por(caixa(0.06, 0.1, 0.3, 0.01), '#d3a56c', [-0.4, 0.05, 0], PAPEL).por(caixa(0.06, 0.1, 0.3, 0.01), '#d3a56c', [0.4, 0.05, 0], PAPEL),
  karaoke: () => c().por(cil(0.3, 0.3, 0.62, 20), '#c8d3dc', [0, 0.32, 0], ACO).por(cil(0.31, 0.31, 0.3, 20), '#e3202c', [0, 0.32, 0], BRILHA).por(cil(0.13, 0.13, 0.03, 18), '#20242f', e(0, 0.34, 0.3, Math.PI / 2), BRILHA).por(aro(0.13, 0.03), '#ffd23c', [0, 0.34, 0.31], ACO).por(cil(0.025, 0.02, 0.36, 8), '#20242f', e(0.34, 0.7, 0.1, 0, 0, -0.5), BRILHA).por(bola(0.09), '#8c9aa8', [0.43, 0.88, 0.1], ACO),
  varal: () => { const k = c().por(cil(0.03, 0.04, 1.05, 8), '#dfae6e', [-0.5, 0.52, 0], MADEIRA).por(cil(0.03, 0.04, 1.05, 8), '#dfae6e', [0.5, 0.52, 0], MADEIRA).por(cil(0.008, 0.008, 1, 5), '#ffffff', e(0, 0.98, 0, 0, 0, Math.PI / 2)); for (const [x, cor] of [[-0.3, '#e3202c'], [0, '#43b649'], [0.29, '#8a4be0']] as const) k.por(caixa(0.12, 0.36, 0.05, 0.04), cor, [x, 0.8, 0], PANO).por(caixa(0.22, 0.12, 0.05, 0.05), cor, [x + 0.05, 0.62, 0], PANO); return k; },
  holofote: () => c().por(cil(0.02, 0.02, 0.7, 6), '#59636d', e(-0.12, 0.33, 0.05, 0, 0, -0.3), ACO).por(cil(0.02, 0.02, 0.7, 6), '#59636d', e(0.12, 0.33, 0.05, 0, 0, 0.3), ACO).por(cil(0.02, 0.02, 0.7, 6), '#59636d', e(0, 0.33, -0.12, 0.3), ACO).por(cil(0.1, 0.1, 0.5, 14), '#20242f', e(-0.08, 0.82, 0, 0, 0, -1.1), BRILHA).por(cil(0.22, 0.12, 0.2, 18), '#e3202c', e(0.22, 0.97, 0, 0, 0, -1.1), BRILHA).por(cil(0.2, 0.2, 0.02, 18), '#fff6b8', e(0.31, 1.015, 0, 0, 0, -1.1), BRILHA),
  alarme: () => c().por(bola(0.2), '#ffe07a', [0, 0.2, 0], BRILHA), lancaBolinhas: () => c().por(cil(0.1, 0.14, 0.5), '#2f62d9', e(0, 0.3, 0, 0, 0, 0.8), BRILHA), placaSolar: () => c().por(caixa(0.7, 0.04, 0.5), '#2f62d9', e(0, 0.4, 0, 0.6), BRILHA), ventilador: () => c().por(cil(0.3, 0.3, 0.08), '#dff0ff', e(0, 0.4, 0, 1.57), BRILHA),
};

const PRONTOS = new Map<string, THREE.BufferGeometry>();
const guardar = (k: string, faz: () => Cola): THREE.BufferGeometry => { let g = PRONTOS.get(k); if (!g) PRONTOS.set(k, (g = faz().geometria())); return g; };
export const movel = (k: ComodoId, nivel: 1 | 2 | 3, env: THREE.Texture | null): THREE.Mesh => malha(guardar(`${k}${nivel}`, MOVEIS[k][nivel - 1]), materialDeCena(env));
export const blocosDoRemendo = (k: ComodoId, tipo: 1 | 2, quantos: number, semente: number, env: THREE.Texture | null): THREE.Mesh => malha(guardar(`r${k}${tipo}${quantos}${semente % 7}`, () => remendo(k, tipo, quantos, semente % 7)), materialDeCena(env));
export const utensilio = (u: UtensilioId, env: THREE.Texture | null): THREE.Mesh => malha(guardar(`u${u}`, UTENS[u]), materialDeCena(env));
export const BLOCOS_POR_REMENDO = 6;
