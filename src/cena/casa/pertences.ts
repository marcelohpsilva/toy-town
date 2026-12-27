// O que o inquilino traz: dois ou três objetos por casa, na parede e no chão. Os móveis são da casa e mostram o nível; isto aqui é dele e muda com ele.
// Medidas em palmos. Quatro lugares: a parede do meio, a do canto, e o chão dos dois lados do sofá.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { caminhoEstrela, tela } from '../../nucleo/desenho';
import { TAU } from '../../nucleo/matematica';
import { ACO, Cola, PANO, PAPEL, encaixe as e, malha, type Acabamento } from '../../nucleo/pecas';
import type { Tipo } from '../../regras/conteudo';
import { materialDeCena } from '../teatro/coisas';
import { movel } from './moveis';

type Lugar = 'meio' | 'canto' | 'esquerda' | 'direita' | 'teto';
const ONDE: Record<Lugar, [number, number, number]> = { meio: [0.55, 2.72, -2.54], canto: [2.08, 2.55, -2.54], esquerda: [-1.14, 0, -2.2], direita: [1.44, 0, -2.2], teto: [0, 3.45, -2.54] };
const BR: Acabamento = [0, 0.22], D = Math.PI / 2;
const caixa = (l: number, a: number, f: number, r = 0.02) => new RoundedBoxGeometry(l, a, f, 1, Math.min(r, l / 2.1, a / 2.1, f / 2.1));
const cil = (r: number, a: number, n = 18, r2 = r) => new THREE.CylinderGeometry(r, r2, a, n), esf = (r: number, n = 12) => new THREE.SphereGeometry(r, n, 9), aro = (r: number, q: number, arco = TAU) => new THREE.TorusGeometry(r, q, 7, 20, arco);
const moldura = (k: Cola, x: number, y: number, l: number, a: number, cor: string, fundo = '#fffdf4', r = 0) => k.por(caixa(l, a, 0.06, 0.02), cor, e(x, y, 0, 0, 0, r), BR).por(caixa(l - 0.12, a - 0.12, 0.07, 0.01), fundo, e(x, y, 0, 0, 0, r), PAPEL);

/** O que é desenhado ou escrito vai num papel à parte, com o seu próprio desenho. */
interface Papel { l: number; a: number; x?: number; y?: number; z?: number; giro?: number; desenha: (x: CanvasRenderingContext2D, w: number, h: number) => void }
interface Coisa { em: Lugar; feito: (k: Cola) => Cola; papeis?: Papel[] }
const letra = (x: CanvasRenderingContext2D, t: string, u: number, v: number, tam: number, cor = '#1b2747') => { x.fillStyle = cor; x.textAlign = 'center'; x.font = `400 ${tam}px "Lilita One","Arial Black",sans-serif`; x.fillText(t, u, v); };
const fundo = (x: CanvasRenderingContext2D, w: number, h: number, cor: string) => { x.fillStyle = cor; x.fillRect(0, 0, w, h); };
const disco = (x: CanvasRenderingContext2D, u: number, v: number, r: number, cor: string, ry = r) => { x.fillStyle = cor; x.beginPath(); x.ellipse(u, v, r, ry, 0, 0, TAU); x.fill(); };
const olhos = (x: CanvasRenderingContext2D, u: number, v: number, d: number, r: number) => { for (const s of [-1, 1]) { disco(x, u + s * d, v, r, '#ffffff'); disco(x, u + s * d, v + r * 0.1, r * 0.55, '#1b2747'); } };

const LATA = '#eef3f6';
const COISAS: Record<Tipo, Coisa[]> = {
  robo: [
    { em: 'direita', feito: (k) => { // a geladeira da família, com a foto dela mesma na porta
      k.por(caixa(0.74, 1.72, 0.58, 0.08), LATA, [0, 0.9, 0], BR).por(caixa(0.7, 0.02, 0.02, 0.005), '#8c9aa8', [0, 1.24, 0.29], PAPEL).por(caixa(0.05, 0.3, 0.05, 0.02), '#8c9aa8', [-0.27, 1.45, 0.31], ACO).por(caixa(0.05, 0.42, 0.05, 0.02), '#8c9aa8', [-0.27, 0.95, 0.31], ACO);
      for (const x of [-0.25, 0.25]) k.por(cil(0.05, 0.08, 10), '#59636d', [x, 0.03, 0.12], BR); return k;
    }, papeis: [{ l: 0.42, a: 0.5, x: 0.08, y: 0.88, z: 0.305, giro: -0.06, desenha: (x, w, h) => { fundo(x, w, h, '#ffc21f'); x.fillStyle = '#bfe6ff'; x.fillRect(16, 16, w - 32, h - 32); x.fillStyle = LATA; x.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.62); x.fillStyle = '#8c9aa8'; x.fillRect(w * 0.3, h * 0.4, w * 0.4, 4); x.fillRect(w * 0.35, h * 0.27, 6, 20); x.fillRect(w * 0.35, h * 0.45, 6, 30); x.fillStyle = '#e8387f'; x.beginPath(); const u = w * 0.55, v = h * 0.62; x.moveTo(u, v + 14); x.bezierCurveTo(u - 24, v - 6, u - 10, v - 20, u, v - 7); x.bezierCurveTo(u + 10, v - 20, u + 24, v - 6, u, v + 14); x.fill(); } }] },
    { em: 'canto', feito: (k) => k, papeis: [{ l: 0.95, a: 1.05, giro: 0.02, desenha: (x, w, h) => { // calendário só com dias úteis
      fundo(x, w, h, '#fffdf4'); x.fillStyle = '#d7263d'; x.fillRect(0, 0, w, h * 0.22); letra(x, 'TRABALHO', w / 2, h * 0.16, w * 0.16, '#ffffff'); ['S', 'T', 'Q', 'Q', 'S'].forEach((d, i) => letra(x, d, w * (0.14 + i * 0.18), h * 0.34, w * 0.1, '#d7263d')); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { x.fillStyle = j < 2 || (j === 2 && i < 3) ? '#a6e39a' : '#dfe8f0'; x.fillRect(w * (0.07 + i * 0.18), h * (0.4 + j * 0.145), w * 0.14, h * 0.11); } } }] },
    { em: 'meio', feito: (k) => { // parafusos em ordem de tamanho, e um torto que ele já separou
      k.por(caixa(1.7, 0.08, 0.34), '#c98a4a', [-0.1, 0, 0.14], PAPEL); for (let i = 0; i < 6; i++) { const a = 0.18 + i * 0.05, x = -0.76 + i * 0.26, r = i === 4 ? 0.4 : 0; k.por(cil(0.035, a, 8), '#c8d3dc', e(x, 0.04 + a / 2, 0.14, 0, 0, r), ACO).por(cil(0.075, 0.05, 6), '#8c9aa8', e(x - (r ? 0.09 : 0), 0.06 + a, 0.14, 0, 0, r), ACO); } return k;
    } },
  ],
  urso: [
    { em: 'canto', feito: (k) => { // rede feita de meia, com outra soneca marcada
      for (const s of [-1, 1]) k.por(esf(0.07), '#8a5a3a', [s * 0.62, 0.32, 0.12], PANO).por(cil(0.018, 0.3, 6), '#fff4dd', e(s * 0.52, 0.2, 0.16, 0, 0, s * 0.75), PANO);
      for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; k.por(esf(0.17, 14), i % 2 ? '#e3202c' : '#fff4dd', e(u * 0.4, -0.12 + 0.22 * u * u, 0.24, 0, 0, u * 0.7, 0.42, 0.8 - 0.25 * u * u, 1), PANO); } return k.por(esf(0.12), '#43b649', e(0.46, 0.12, 0.24, 0, 0, 0.5, 1, 0.8, 1), PANO);
    } },
    { em: 'direita', feito: (k) => { ['#ff9ac2', '#fffdf6', '#8fd8ff', '#ffe07a', '#c9a6ff', '#fffdf6', '#ff9d5c'].forEach((cor, i) => k.por(esf(0.42, 20), cor, e(0.07 * Math.sin(i * 2.1), 0.13 + i * 0.225, 0, 0.05 * Math.cos(i), i * 0.4, 0.08 * Math.sin(i * 1.7), 1, 0.36, 0.72), PANO)); return k; } },
    { em: 'meio', feito: (k) => k.por(cil(0.46, 0.08, 28), '#ffe07a', e(-0.5, 0.2, 0.02, D), BR).por(cil(0.37, 0.09, 28), '#33407c', e(-0.28, 0.33, 0.025, D), PAPEL).por(cil(0.42, 0.09, 30), '#8a5a3a', e(0.45, 0.1, 0.03, D), PAPEL),
      papeis: [{ l: 0.72, a: 0.72, x: 0.45, y: 0.1, z: 0.08, desenha: (x, w, h) => { // relógio parado de propósito: três da manhã, para sempre
        x.clearRect(0, 0, w, h); disco(x, w / 2, h / 2, w * 0.48, '#fffdf4'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; disco(x, w / 2 + w * 0.39 * Math.sin(a), h / 2 - h * 0.39 * Math.cos(a), i % 3 ? 5 : 9, '#1b2747'); } x.strokeStyle = '#1b2747'; x.lineCap = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(w / 2, h * 0.22); x.lineTo(w / 2, h / 2); x.lineTo(w * 0.7, h / 2); x.stroke(); letra(x, 'Zzz', w * 0.4, h * 0.76, w * 0.19, '#2f7de1'); } }] },
  ],
  palhaco: [
    { em: 'direita', feito: (k) => { // a plateia: pedras pintadas, em três fileiras, todas adorando
      const C = ['#ff8fd0', '#8fd8ff', '#ffe07a', '#a6e39a', '#ff9d5c', '#c9a6ff']; for (let j = 0; j < 3; j++) { k.por(caixa(1, 0.26 * (3 - j), 0.24, 0.02), j % 2 ? '#e3202c' : '#fff4dd', [0, 0.13 * (3 - j), -0.24 + j * 0.25], PAPEL); for (let i = 0; i < 4; i++) { const x = -0.36 + i * 0.24, y = 0.26 * (3 - j) + 0.1, z = -0.24 + j * 0.25; k.por(esf(0.12), C[(i * 2 + j) % 6], e(x, y, z, 0, 0, 0, 1, 0.92, 0.9), PAPEL); for (const s of [-1, 1]) k.por(esf(0.022, 7), '#1b2747', [x + s * 0.042, y + 0.03, z + 0.1], BR); k.por(aro(0.04, 0.011, Math.PI), '#d7263d', e(x, y - 0.02, z + 0.105, 0, 0, Math.PI), BR); } } return k;
    } },
    { em: 'canto', feito: (k) => k, papeis: [{ l: 0.98, a: 1.2, giro: -0.03, desenha: (x, w, h) => { fundo(x, w, h, '#2f7de1'); x.strokeStyle = '#ffd23c'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); letra(x, 'HOJE', w / 2, h * 0.17, w * 0.17, '#ffd23c'); for (const [a, b, r, c] of [[0.24, 0.42, 26, '#ff7a24'], [0.76, 0.42, 26, '#ff7a24']] as const) disco(x, w * a, h * b, r, c); disco(x, w / 2, h * 0.45, w * 0.25, '#ffffff'); olhos(x, w / 2, h * 0.42, w * 0.09, w * 0.05); disco(x, w / 2, h * 0.49, w * 0.06, '#e3202c'); x.strokeStyle = '#d7263d'; x.lineWidth = 8; x.beginPath(); x.arc(w / 2, h * 0.49, w * 0.13, 0.3, Math.PI - 0.3); x.stroke(); letra(x, 'EU', w / 2, h * 0.8, w * 0.24, '#ffffff'); letra(x, 'de novo', w / 2, h * 0.91, w * 0.12, '#ffd23c'); } }] },
    { em: 'meio', feito: (k) => { for (const [x, cor, s] of [[-0.45, '#ffffff', 1], [0.4, '#ff9ac2', -1]] as const) k.por(cil(0.34, 0.07, 26), cor, e(x, 0.2, 0.04, D), BR).por(esf(0.055), '#1b2747', [x - 0.12, 0.29, 0.08], BR).por(esf(0.055), '#1b2747', [x + 0.12, 0.29, 0.08], BR).por(aro(0.15, 0.03, Math.PI), '#d7263d', e(x, s > 0 ? 0.13 : 0, 0.08, 0, 0, s > 0 ? Math.PI : 0), BR).por(esf(0.075), '#e3202c', [x, 0.2, 0.1], BR); return k; } },
  ],
  soldado: [
    { em: 'meio', feito: (k) => moldura(k, 0.1, 0, 1.9, 1.15, '#4c6a34'), papeis: [{ l: 1.76, a: 1.02, x: 0.1, z: 0.05, desenha: (x, w, h) => { // o mapa da guerra: a cidade de um lado, a Snow do outro
      fundo(x, w, h, '#f2e6bd'); x.strokeStyle = '#8fae6a'; x.lineWidth = 4; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((w * i) / 6, 0); x.lineTo((w * i) / 6, h); x.stroke(); } disco(x, w * 0.22, h * 0.45, w * 0.13, '#a6cf86', h * 0.24); disco(x, w * 0.78, h * 0.5, w * 0.14, '#ffffff', h * 0.26); letra(x, 'NÓS', w * 0.22, h * 0.5, h * 0.15, '#33532a'); letra(x, 'ELA', w * 0.78, h * 0.56, h * 0.17, '#d7263d'); x.setLineDash([14, 10]); x.strokeStyle = '#d7263d'; x.lineWidth = 7; for (const d of [-0.2, 0, 0.2]) { x.beginPath(); x.moveTo(w * 0.63, h * (0.5 + d)); x.quadraticCurveTo(w * 0.5, h * (0.3 + d * 2), w * 0.36, h * (0.45 + d * 0.5)); x.stroke(); } x.setLineDash([]); for (const [u, v, c] of [[0.15, 0.25, '#2f7de1'], [0.3, 0.66, '#2f7de1'], [0.5, 0.2, '#ffc629'], [0.52, 0.8, '#ffc629'], [0.86, 0.26, '#d7263d'], [0.68, 0.78, '#d7263d']] as const) disco(x, w * u, h * v, 11, c); letra(x, 'plano: água', w * 0.5, h * 0.95, h * 0.11); } }] },
    { em: 'canto', feito: (k) => { // o patinho do batalhão, condecorado por bravura na banheira
      k.por(caixa(1, 0.08, 0.5), '#8a7350', [0, -0.42, 0.22], PAPEL).por(esf(0.3, 18), '#ffd23c', e(0, -0.14, 0.26, 0, 0, 0, 1.15, 0.82, 0.9), BR).por(esf(0.2, 16), '#ffd23c', [-0.18, 0.18, 0.3], BR).por(esf(0.09), '#ff7a24', e(-0.36, 0.14, 0.34, 0, 0, 0, 1.2, 0.5, 1), BR).por(esf(0.035, 8), '#1b2747', [-0.24, 0.24, 0.47], BR);
      return k.por(caixa(0.09, 0.16, 0.02, 0.005), '#d7263d', [0.04, 0.02, 0.53], PANO).por(cil(0.085, 0.03, 18), '#ffc21f', e(0.04, -0.1, 0.545, D), ACO);
    } },
  ],
  mecanico: [
    { em: 'meio', feito: (k) => moldura(k, 0.05, 0.1, 1.5, 1.1, '#ffc629', '#2d5fa8'), papeis: [{ l: 1.38, a: 0.98, x: 0.05, y: 0.1, z: 0.05, giro: Math.PI, desenha: (x, w, h) => { // a planta da casa. Está de cabeça para baixo, e ele constrói por ela
      fundo(x, w, h, '#2d5fa8'); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.strokeRect(w * 0.27, h * 0.42, w * 0.46, h * 0.42); x.beginPath(); x.moveTo(w * 0.2, h * 0.44); x.lineTo(w * 0.5, h * 0.14); x.lineTo(w * 0.8, h * 0.44); x.stroke(); x.strokeRect(w * 0.44, h * 0.6, w * 0.13, h * 0.24); x.strokeRect(w * 0.32, h * 0.52, w * 0.08, h * 0.12); letra(x, 'ESTE LADO P/ CIMA', w / 2, h * 0.96, h * 0.09, '#ffd23c'); } }] },
    { em: 'direita', feito: (k) => { // o pote cresce a cada conserto
      k.por(cil(0.4, 1.16, 24), '#bfe6ff', [0, 0.6, 0], [0.1, 0.08]).por(cil(0.36, 0.12, 24), '#d7263d', [0, 1.24, 0], BR); const C = ['#e3202c', '#ffc629', '#2f7de1', '#43b649', '#ff8fd0', '#8a4be0']; for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 0.09 + (i % 8) * 0.125; k.por(caixa(0.2, 0.12, 0.13, 0.015), C[(i * 5) % 6], e(0.36 * Math.cos(a), y, 0.36 * Math.sin(a), 0.3 * Math.sin(i), -a + D, 0.5 * Math.cos(i * 3)), BR); } return k;
    }, papeis: [{ l: 0.6, a: 0.34, y: 0.66, z: 0.5, desenha: (x, w, h) => { fundo(x, w, h, '#fffdf4'); letra(x, 'peças que', w / 2, h * 0.42, h * 0.3); letra(x, 'SOBRARAM', w / 2, h * 0.8, h * 0.34, '#d7263d'); } }] },
    { em: 'canto', feito: (k) => { for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38, a = 0.42 + 0.12 * (i % 2), cor = ['#e3202c', '#43b649', '#ff8fd0'][i]; k.por(caixa(0.1, a, 0.05), cor, [x, 0, 0.06], BR).por(aro(0.1, 0.045, 4.6), '#c8d3dc', e(x, a / 2 + 0.08, 0.06, 0, 0, 2.4), ACO); } return k; } },
  ],
  boneca: [
    { em: 'meio', feito: (k) => moldura(k, 0.12, 0.05, 1.56, 1.3, '#ffc21f'), papeis: [{ l: 1.42, a: 1.16, x: 0.12, y: 0.05, z: 0.05, desenha: (x, w, h) => { // o retrato enorme dela, pintado por ela
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd8ff'); g.addColorStop(1, '#ffd3e6'); x.fillStyle = g; x.fillRect(0, 0, w, h); disco(x, w / 2, h * 0.47, w * 0.28, '#8a4b22', h * 0.36); x.fillStyle = '#e8387f'; x.beginPath(); x.moveTo(w * 0.24, h); x.quadraticCurveTo(w / 2, h * 0.62, w * 0.76, h); x.fill(); disco(x, w / 2, h * 0.5, w * 0.19, '#f4bf98', h * 0.26); disco(x, w / 2, h * 0.27, w * 0.2, '#8a4b22', h * 0.1); olhos(x, w / 2, h * 0.49, w * 0.08, w * 0.042); disco(x, w * 0.39, h * 0.6, 15, '#ff9ac2'); disco(x, w * 0.61, h * 0.6, 15, '#ff9ac2'); x.strokeStyle = '#d7263d'; x.lineWidth = 7; x.beginPath(); x.arc(w / 2, h * 0.59, w * 0.06, 0.2, Math.PI - 0.2); x.stroke(); x.fillStyle = '#ffc21f'; caminhoEstrela(x, w * 0.15, h * 0.18, 26); x.fill(); caminhoEstrela(x, w * 0.86, h * 0.24, 20); x.fill(); } }] },
    { em: 'direita', feito: (k) => { // armário aberto: só sapatos esquerdos
      k.por(caixa(0.98, 1.66, 0.08), '#ffd3e6', [0, 0.85, -0.2], PAPEL); for (const x of [-0.49, 0.49]) k.por(caixa(0.07, 1.7, 0.44), '#e8387f', [x, 0.86, 0], BR); for (let j = 0; j < 4; j++) k.por(caixa(1, 0.06, 0.44), '#e8387f', [0, 0.05 + j * 0.53, 0], BR);
      const C = ['#e3202c', '#ffc21f', '#8a4be0', '#2f7de1', '#43b649', '#ff7a24', '#1b2747', '#ffffff', '#ff5fa8']; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = -0.29 + i * 0.29, y = 0.08 + j * 0.53, c = C[j * 3 + i]; k.por(esf(0.09, 12), c, e(x - 0.035, y + 0.07, 0.12, 0, 0.28, 0, 0.85, 0.72, 1.35), BR).por(caixa(0.12, 0.09, 0.12, 0.03), c, e(x + 0.01, y + 0.13, -0.02, 0.3, 0.28), BR).por(cil(0.025, 0.14, 8), '#1b2747', [x + 0.015, y + 0.07, -0.07], BR); } return k;
    } },
    { em: 'canto', feito: (k) => k.por(cil(0.42, 0.06, 32), '#ffc21f', e(0.05, 0.1, 0.02, D, 0, 0, 1, 1, 1.25), ACO).por(cil(0.34, 0.07, 32), '#cfeeff', e(0.05, 0.1, 0.025, D, 0, 0, 1, 1, 1.25), [0.6, 0.12]).por(caixa(0.05, 0.4, 0.01, 0.004), '#ffffff', e(-0.05, 0.14, 0.066, 0, 0, -0.6), BR) },
  ],
  carrinho: [
    { em: 'meio', feito: (k) => { // troféus que ele mesmo se deu: três primeiros lugares
      k.por(caixa(1.9, 0.08, 0.36), '#e3202c', [0, -0.34, 0.14], PAPEL); for (const [x, s, cor] of [[0, 1.5, '#ffc21f'], [-0.62, 1.05, '#ffc21f'], [0.62, 1.05, '#ffc21f']] as const) k.por(caixa(0.26 * s, 0.1 * s, 0.2 * s), '#7a4a22', [x, -0.25, 0.14], PAPEL).por(cil(0.04 * s, 0.16 * s, 10), cor, [x, -0.12 * s, 0.14], ACO).por(cil(0.17 * s, 0.24 * s, 16, 0.08 * s), cor, [x, 0.06 * s, 0.14], ACO).por(aro(0.09 * s, 0.022 * s), cor, [x - 0.18 * s, 0.08 * s, 0.14], ACO).por(aro(0.09 * s, 0.022 * s), cor, [x + 0.18 * s, 0.08 * s, 0.14], ACO); return k;
    }, papeis: [{ l: 1.3, a: 0.24, y: -0.52, z: 0.3, desenha: (x, w, h) => { fundo(x, w, h, '#fffdf4'); letra(x, '1º, por mim mesmo', w / 2, h * 0.74, h * 0.62); } }] },
    { em: 'direita', feito: (k) => { for (let i = 0; i < 3; i++) { k.por(aro(0.34, 0.15), '#2a2d36', e(0.04 * Math.sin(i * 2), 0.16 + i * 0.29, 0, D), [0, 0.85]); for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; k.por(caixa(0.06, 0.2, 0.05, 0.01), '#1b1d24', e(0.48 * Math.cos(a), 0.16 + i * 0.29, 0.48 * Math.sin(a), 0, -a), [0, 0.9]); } } k.por(cil(0.36, 0.14, 24), '#e3202c', [0, 0.98, 0], PANO); return k.por(caixa(0.86, 0.6, 0.16, 0.08), '#e3202c', [0, 1.2, -0.28], PANO).por(caixa(0.86, 0.14, 0.17, 0.06), '#ffffff', [0, 1.2, -0.275], PANO); } },
  ],
  articulado: [
    { em: 'direita', feito: (k) => k.por(caixa(0.86, 1.95, 0.08, 0.05), '#ffc21f', e(0, 1.02, -0.1, -0.05), ACO).por(caixa(0.7, 1.78, 0.09, 0.03), '#cfeeff', e(0, 1.02, -0.095, -0.05), [0.55, 0.1]).por(caixa(0.06, 1, 0.01, 0.004), '#ffffff', e(-0.12, 1.2, -0.04, -0.05, 0, -0.5), BR).por(caixa(0.05, 0.6, 0.01, 0.004), '#ffffff', e(0.06, 0.9, -0.035, -0.05, 0, -0.5), BR).por(caixa(0.5, 0.06, 0.4), '#8a5a3a', [0, 0.03, 0], PAPEL) },
    { em: 'esquerda', feito: (k) => { // ligado de dia, com ou sem ele
      for (const s of [-1, 0, 1]) k.por(cil(0.025, 1, 6), '#20242f', e(s * 0.16, 0.48, s ? 0.1 : -0.12, s ? -0.18 : 0.2, 0, s * 0.3), ACO); return k.por(cil(0.03, 0.7, 8), '#20242f', [0, 1.2, 0], ACO).por(cil(0.26, 0.4, 20, 0.16), '#20242f', e(0.06, 1.66, 0.08, D - 0.3, 0, -0.5), BR).por(cil(0.23, 0.02, 20), '#fff3b0', e(0.16, 1.61, 0.26, D - 0.3, 0, -0.5), BR);
    } },
    { em: 'meio', feito: (k) => { for (const [x, cor, r] of [[-0.42, '#ff7a24', 0.04], [0.4, '#2f7de1', -0.03]] as const) moldura(k, x, 0.1, 0.7, 1, '#20242f', cor, r).por(caixa(0.1, 0.36, 0.02, 0.01), '#1b2747', [x, 0.05, 0.05], PAPEL).por(esf(0.085), '#1b2747', [x, 0.32, 0.05], PAPEL).por(caixa(0.4, 0.07, 0.02, 0.01), '#1b2747', e(x + 0.03, 0.2, 0.05, 0, 0, 0.6), PAPEL).por(caixa(0.44, 0.05, 0.02, 0.005), '#fff4dd', [x, -0.26, 0.05], PAPEL); return k; } },
  ],
  massinha: [
    { em: 'teto', feito: (k) => { // marcas de mão no teto. Ninguém pergunta como
      for (const [x, y, cor, r] of [[-2.1, 0.06, '#ff7ac0', 0.2], [-0.5, 0.12, '#5cc8ff', -0.3], [0.35, -0.02, '#ff7ac0', 0.4], [1.25, 0.14, '#ffc629', 0.1], [2.15, 0, '#7ad86a', -0.2]] as const) { k.por(cil(0.17, 0.05, 18), cor, e(x, y, 0.03, D), [0, 0.6]); for (let i = 0; i < 4; i++) { const a = r + D + (i - 1.5) * 0.42; k.por(esf(0.066), cor, e(x + 0.25 * Math.cos(a), y + 0.25 * Math.sin(a), 0.03, 0, 0, 0, 1, 1, 0.5), [0, 0.6]); } k.por(esf(0.066), cor, e(x + 0.21 * Math.cos(r - 0.3), y + 0.21 * Math.sin(r - 0.3), 0.03, 0, 0, 0, 1, 1, 0.5), [0, 0.6]); } return k;
    } },
    { em: 'direita', feito: (k) => { // era para ser um vaso. Saiu chaleira. Tem uma flor dentro mesmo assim
      const A: Acabamento = [0, 0.55]; k.por(caixa(0.62, 0.7, 0.5, 0.05), '#fff1c9', [0, 0.35, 0], PAPEL).por(esf(0.36, 20), '#b48aff', e(0, 1.02, 0, 0, 0, 0.05, 1.05, 0.9, 1), A).por(cil(0.07, 0.42, 12, 0.11), '#b48aff', e(0.46, 1.12, 0, 0, 0, -0.85), A).por(aro(0.2, 0.055), '#ff7ac0', e(-0.42, 1.06, 0, 0, 0, 0), A).por(cil(0.18, 0.08, 18), '#ff7ac0', [-0.02, 1.34, 0], A);
      k.por(cil(0.025, 0.5, 8), '#43b649', e(0.02, 1.58, 0, 0, 0, -0.1), A); for (let i = 0; i < 6; i++) k.por(esf(0.085, 10), '#ff7a24', [0.05 + 0.13 * Math.cos((i / 6) * TAU), 1.86 + 0.13 * Math.sin((i / 6) * TAU), 0.02], A); return k.por(esf(0.08, 10), '#ffd23c', [0.05, 1.86, 0.07], A);
    } },
    { em: 'meio', feito: (k) => moldura(k, 0.1, -0.1, 1.2, 0.9, '#8a4be0', '#8fd8ff').por(esf(0.2), '#ff7ac0', e(-0.12, -0.1, 0.05, 0, 0, 0, 1.2, 1, 0.4), PAPEL).por(esf(0.14), '#ffc629', e(0.26, -0.22, 0.05, 0, 0, 0, 1.4, 0.8, 0.4), PAPEL).por(esf(0.1), '#7ad86a', e(0.36, 0.1, 0.05, 0, 0, 0, 1, 1.3, 0.4), PAPEL) },
  ],
  dinossauro: [
    { em: 'direita', feito: (k) => { // cadeira que já quebrou sete vezes, com remendo de tudo o que havia
      const M: Acabamento = [0, 0.7]; for (const [x, z, r] of [[-0.3, -0.22, 0], [0.3, -0.22, 0.05], [-0.3, 0.24, 0], [0.3, 0.24, -0.08]]) k.por(cil(0.05, 0.62, 8), '#c98a4a', e(x, 0.3, z, 0, 0, r), M); k.por(caixa(0.86, 0.12, 0.7, 0.04), '#dfae6e', e(0, 0.62, 0, 0, 0, 0.05), M).por(caixa(0.1, 1.05, 0.1), '#c98a4a', e(-0.34, 1.1, -0.28, -0.06), M).por(caixa(0.1, 1.05, 0.1), '#c98a4a', e(0.34, 1.1, -0.28, -0.06), M).por(caixa(0.86, 0.22, 0.09), '#dfae6e', [0, 1.5, -0.31], M).por(caixa(0.86, 0.16, 0.09), '#dfae6e', e(0, 1.12, -0.29, 0, 0, 0.14), M);
      for (const [x, y, z, r, cor] of [[0.3, 0.42, 0.3, 0.3, '#d9d4c0'], [-0.3, 0.2, 0.3, -0.3, '#d9d4c0'], [0.1, 1.5, -0.25, 0.7, '#f3b98f'], [0.1, 1.5, -0.245, -0.7, '#f3b98f'], [-0.2, 0.69, 0.1, 0, '#2f7de1']] as const) k.por(caixa(0.3, 0.1, 0.05), cor, e(x, y, z, 0, 0, r), PAPEL); return k;
    } },
    { em: 'esquerda', feito: (k) => k.por(cil(0.34, 0.06, 22), '#c98a4a', [0, 0.74, 0], PAPEL).por(cil(0.06, 0.72, 10), '#8a5a3a', [0, 0.37, 0], PAPEL).por(cil(0.22, 0.04, 20), '#8a5a3a', [0, 0.02, 0], PAPEL).por(cil(0.07, 0.09, 14, 0.05), '#ffffff', [0, 0.82, 0.02], BR).por(aro(0.03, 0.01), '#ffffff', [0.085, 0.82, 0.02], BR).por(cil(0.1, 0.015, 16), '#ff9ac2', [0, 0.775, 0.02], BR) },
    { em: 'canto', feito: (k) => k, papeis: [{ l: 1.25, a: 1.25, x: -0.05, y: -0.1, z: -0.045, desenha: (x, w, h) => { // o buraco na parede, no formato exato da cauda
      x.clearRect(0, 0, w, h); const rabo = (k: number) => { x.beginPath(); x.moveTo(w * 0.06, h * (0.92 + k)); x.bezierCurveTo(w * 0.05, h * (0.5 - k), w * 0.4, h * (0.42 - k), w * 0.62, h * (0.3 - k)); x.quadraticCurveTo(w * 0.8, h * (0.2 - k), w * (0.93 + k), h * (0.06 - k)); x.quadraticCurveTo(w * (0.92 + k), h * 0.36, w * 0.74, h * (0.52 + k)); x.bezierCurveTo(w * 0.6, h * (0.68 + k), w * 0.5, h * (0.7 + k), w * 0.46, h * (0.94 + k)); x.closePath(); }; x.lineJoin = 'round'; rabo(0); x.strokeStyle = '#c9995c'; x.lineWidth = 26; x.stroke(); x.fillStyle = '#9fd8ff'; x.fill(); x.save(); rabo(0); x.clip(); x.fillStyle = '#5fbf57'; x.fillRect(0, h * 0.6, w, h * 0.4); disco(x, w * 0.42, h * 0.5, 16, '#ffffff'); disco(x, w * 0.52, h * 0.47, 20, '#ffffff'); x.restore();
    } }] },
    { em: 'meio', feito: (k) => moldura(k, 0, 0.15, 1.1, 0.9, '#7a4a22', '#bfe6ff').por(esf(0.16), '#8a5a3a', e(0.02, 0.2, 0.05, 0, 0, 0, 1, 1, 0.4), PAPEL).por(new THREE.ConeGeometry(0.14, 0.38, 10), '#ff7a24', e(0.2, 0.38, 0.045, 0, 0, -0.8), PAPEL).por(caixa(0.8, 0.07, 0.02, 0.01), '#d7263d', e(0, 0.15, 0.08, 0, 0, 0.7), PAPEL).por(caixa(0.8, 0.07, 0.02, 0.01), '#d7263d', e(0, 0.15, 0.08, 0, 0, -0.7), PAPEL) },
  ],
};

/** Monta tudo o que é deste inquilino. O que fica na parede do meio sobe quando a televisão do último nível chega. */
export function pertences(t: Tipo, env: THREE.Texture | null): THREE.Group {
  const g = new THREE.Group(), mat = materialDeCena(env);
  for (const c of COISAS[t]) {
    const o = new THREE.Group(), k = c.feito(new Cola()); o.position.set(...ONDE[c.em]); o.name = c.em; o.userData.parte = 'parede'; o.rotation.y = c.em === 'direita' ? -0.3 : c.em === 'esquerda' ? 0.3 : 0;
    if (k.vazia) k.por(caixa(0.05, 0.05, 0.05), '#8c9aa8', [0, 0.5, 0.02], ACO);
    o.add(malha(k.geometria(), mat));
    for (const p of c.papeis ?? []) { const w = 256, h = Math.round((256 * p.a) / p.l), T = tela(p.l > 1.3 ? w * 2 : w, p.l > 1.3 ? h * 2 : h, (x) => { if (p.l > 1.3) x.scale(2, 2); p.desenha(x, w, h); }, true), m = malha(new THREE.PlaneGeometry(p.l, p.a), new THREE.MeshStandardMaterial({ map: T, roughness: 0.85, transparent: true, alphaTest: 0.4 })); m.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0.02); m.rotation.z = p.giro ?? 0; m.castShadow = false; o.add(m); }
    g.add(o);
  }
  // o beliche da tropa é a mesma régua do quarto no último nível
  if (t === 'soldado') for (const [x, giro] of [[-1.95, 0.35], [1.95, -0.35]]) { const b = movel('quarto', 3, env); b.position.set(x, 0, -1.3); b.rotation.y = giro; b.userData.parte = 'parede'; g.add(b); }
  return g;
}
