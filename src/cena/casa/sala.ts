// A sala de estar de papelão, igual para os dez, com o papel de parede e a tralha de cada um. Base secreta, não casa de boneca.
// Medidas em palmos. A janela é um furo de verdade: o quintal aparece por ela.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { caminhoEstrela, rabisco, tela } from '../../nucleo/desenho';
import { TAU, sorteio } from '../../nucleo/matematica';
import { ACO, Cola, PAPEL, encaixe as e, malha, type Acabamento } from '../../nucleo/pecas';
import type { Tipo } from '../../regras/conteudo';
import { materialDeCena } from '../teatro/coisas';
import { JANELA } from './moveis';

export const SALA = { tras: 2.75, frente: 3.05, fundo: -2.6, boca: 1.5, alto: 4.15 } as const;
type Desenha = (x: CanvasRenderingContext2D, R: () => number) => void;
interface Estilo { parede: string; chao: string; tapete: readonly [string, string]; moldura: string; telha: string; estampa: Desenha }
const L = 256;
const bola = (x: CanvasRenderingContext2D, u: number, v: number, r: number, cor: string) => { x.fillStyle = cor; for (const du of [-L, 0, L]) for (const dv of [-L, 0, L]) { x.beginPath(); x.arc(u + du, v + dv, r, 0, TAU); x.fill(); } };
/** Cada parede conta quem mora ali antes de ele aparecer. */
const ESTILOS: Record<Tipo, Estilo> = {
  // planta de invento, com quadriculado e contas que ninguém pediu
  robo: { parede: '#2d5fa8', chao: '#8f9aa6', tapete: ['#ffd23c', '#20242f'], moldura: '#8c9aa8', telha: '#d7263d', estampa: (x, R) => {
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2; for (let i = 0; i < L; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, L); x.moveTo(0, i); x.lineTo(L, i); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = 4; for (const [u, v, r] of [[64, 70, 30], [186, 176, 40]]) { x.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = r * (Math.floor(i / 2) % 2 ? 1 : 0.78); x.lineTo(u + q * Math.cos(a), v + q * Math.sin(a)); } x.closePath(); x.stroke(); x.beginPath(); x.arc(u, v, r * 0.34, 0, TAU); x.stroke(); }
    for (let i = 0; i < 5; i++) rabisco(x, R, 20, 206 + i * 9, 60 + R() * 50, 206 + i * 9, 3, 5);
  } },
  // noite de pijama: lua, estrelas e listras fofas
  urso: { parede: '#33407c', chao: '#b98a55', tapete: ['#ffb3c7', '#fff4dd'], moldura: '#8a5a3a', telha: '#5b3f8c', estampa: (x, R) => {
    x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < L; i += 64) x.fillRect(i, 0, 32, L);
    for (let i = 0; i < 9; i++) { x.fillStyle = i % 3 ? '#ffe9a8' : '#ffffff'; caminhoEstrela(x, 24 + R() * 208, 24 + R() * 208, 6 + R() * 9); x.fill(); }
    x.fillStyle = '#ffe07a'; x.beginPath(); x.arc(128, 122, 30, 0.6, 4.4); x.quadraticCurveTo(112, 128, 152, 140); x.fill();
  } },
  // lona de circo
  palhaco: { parede: '#ffd23c', chao: '#d3a05c', tapete: ['#2f7de1', '#ff5fa8'], moldura: '#d7263d', telha: '#ffc629', estampa: (x) => {
    x.fillStyle = '#e3202c'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 32, L);
    for (const [u, v, cor] of [[48, 60, '#ffffff'], [176, 124, '#2f7de1'], [112, 200, '#ffffff'], [240, 220, '#2f7de1']] as const) bola(x, u, v, 9, cor);
  } },
  // mapa de operações
  soldado: { parede: '#6f8f4a', chao: '#8a7350', tapete: ['#d7263d', '#fff4dd'], moldura: '#4c6a34', telha: '#5c7a3c', estampa: (x, R) => {
    for (let i = 0; i < 16; i++) bola(x, R() * L, R() * L, 14 + R() * 26, i % 2 ? 'rgba(62,92,44,.55)' : 'rgba(176,186,112,.45)');
    x.setLineDash([12, 9]); x.strokeStyle = '#fff4dd'; x.lineWidth = 5; x.beginPath(); x.moveTo(30, 220); x.bezierCurveTo(60, 120, 170, 210, 196, 74); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#d7263d'; x.lineWidth = 8; x.beginPath(); x.moveTo(182, 50); x.lineTo(212, 80); x.moveTo(212, 50); x.lineTo(182, 80); x.stroke();
  } },
  // parede de blocos, nenhuma fileira da mesma cor
  mecanico: { parede: '#f08a24', chao: '#9aa4ad', tapete: ['#2f7de1', '#ffc629'], moldura: '#2f7de1', telha: '#43b649', estampa: (x) => {
    const C = ['#e3202c', '#ffc629', '#2f7de1', '#43b649', '#ff7a24', '#fff4dd', '#8a4be0'];
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const u = i * 64 + (j % 2 ? 32 : 0), v = j * 32, cor = C[(i * 3 + j * 2 + 9) % 7]; x.fillStyle = cor; x.fillRect(u + 1, v + 1, 62, 30); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(u + 1, v + 1, 62, 5); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(u + 1, v + 27, 62, 4); }
  } },
  // camarim
  boneca: { parede: '#ff9ac2', chao: '#e7c9a0', tapete: ['#ffffff', '#ff5fa8'], moldura: '#ffc21f', telha: '#ff5fa8', estampa: (x) => {
    x.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < L; i += 32) x.fillRect(i, 0, 8, L);
    for (const [u, v] of [[64, 64], [192, 192]]) { x.fillStyle = '#e8387f'; x.beginPath(); x.moveTo(u, v + 24); x.bezierCurveTo(u - 40, v - 6, u - 20, v - 34, u, v - 12); x.bezierCurveTo(u + 20, v - 34, u + 40, v - 6, u, v + 24); x.fill(); }
    x.fillStyle = '#ffffff'; caminhoEstrela(x, 192, 64, 15); x.fill(); caminhoEstrela(x, 64, 192, 15); x.fill();
  } },
  // pista pela parede toda
  carrinho: { parede: '#58b8ea', chao: '#5a626c', tapete: ['#20242f', '#ffffff'], moldura: '#e3202c', telha: '#e3202c', estampa: (x) => {
    x.fillStyle = '#4b535d'; x.fillRect(0, 96, L, 66); x.fillStyle = '#ffffff'; for (let i = 0; i < L; i += 64) x.fillRect(i + 8, 125, 34, 8);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#20242f'; x.fillRect(i * 16, 88, 16, 8); x.fillStyle = i % 2 ? '#20242f' : '#ffffff'; x.fillRect(i * 16, 162, 16, 8); }
    bola(x, 60, 40, 14, '#ffffff'); bola(x, 80, 34, 18, '#ffffff'); bola(x, 100, 42, 13, '#ffffff');
  } },
  // estúdio: fundo escuro, fachos de luz
  articulado: { parede: '#4a3a6b', chao: '#c98a4a', tapete: ['#ff7a24', '#ffd23c'], moldura: '#20242f', telha: '#20242f', estampa: (x) => {
    for (const [u, cor] of [[40, 'rgba(255,220,120,.3)'], [140, 'rgba(255,150,200,.26)'], [220, 'rgba(130,220,255,.26)']] as const) { x.fillStyle = cor; x.beginPath(); x.moveTo(u, 0); x.lineTo(u + 46, L); x.lineTo(u - 46, L); x.fill(); }
    x.fillStyle = '#ffd23c'; for (const [u, v] of [[30, 60], [120, 180], [210, 90]]) { caminhoEstrela(x, u, v, 11); x.fill(); }
  } },
  // manchas de massa, com marcas de dedo
  massinha: { parede: '#fff1c9', chao: '#d9b98a', tapete: ['#43b649', '#ff8fd0'], moldura: '#8a4be0', telha: '#43b649', estampa: (x, R) => {
    const C = ['#ff7ac0', '#5cc8ff', '#ffc629', '#7ad86a', '#b48aff'];
    for (let i = 0; i < 11; i++) { const u = R() * L, v = R() * L, r = 12 + R() * 16; bola(x, u, v, r, C[i % 5]); bola(x, u + r * 0.8, v + r * 0.5, r * 0.6, C[i % 5]); bola(x, u - r * 0.2, v - r * 0.2, r * 0.3, 'rgba(255,255,255,.35)'); }
  } },
  // ninho: folhas, ovos e uma pegada
  dinossauro: { parede: '#3f9a5a', chao: '#a97c4a', tapete: ['#ff7a24', '#fff4dd'], moldura: '#7a4a22', telha: '#2f7a3a', estampa: (x, R) => {
    x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const u = R() * L, v = R() * L, a = R() * TAU; x.strokeStyle = i % 2 ? '#2f7a3a' : '#63be74'; x.lineWidth = 13; x.beginPath(); x.moveTo(u, v); x.lineTo(u + 34 * Math.cos(a), v + 34 * Math.sin(a)); x.stroke(); }
    for (const [u, v] of [[70, 80], [190, 190]]) { x.fillStyle = '#fff4dd'; x.beginPath(); x.ellipse(u, v, 17, 22, 0.2, 0, TAU); x.fill(); bola(x, u - 5, v - 4, 4, '#8fd6a0'); bola(x, u + 6, v + 6, 5, '#8fd6a0'); }
  } },
};

const papelDeParede = (t: Tipo, s: Estilo): THREE.CanvasTexture => { const x = tela(L, L, (c) => { c.fillStyle = s.parede; c.fillRect(0, 0, L, L); s.estampa(c, sorteio(t.length * 7 + 3)); }); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1 / 2.3, 1 / 2.3); return x; };
const papelao = (cor: string): THREE.CanvasTexture => { const x = tela(L, L, (c) => { const R = sorteio(12); c.fillStyle = cor; c.fillRect(0, 0, L, L); for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? 'rgba(60,34,10,.07)' : 'rgba(255,240,210,.06)'; c.fillRect(0, i * 8, L, 8); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(60,34,10,${0.03 + R() * 0.05})`; c.beginPath(); c.ellipse(R() * L, R() * L, 6 + R() * 26, 3 + R() * 8, 0, 0, TAU); c.fill(); } }); x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; };
const caixa = (l: number, a: number, f: number, r = 0.02) => new RoundedBoxGeometry(l, a, f, 1, Math.min(r, l / 2.1, a / 2.1, f / 2.1));

/** Monta a casca de uma casa. Cada tipo só é montado na primeira visita. */
const PRONTAS = new Map<Tipo, THREE.Group>();
export function sala(t: Tipo, env: THREE.Texture | null): THREE.Group {
  const ja = PRONTAS.get(t);
  if (ja) return ja;
  const s = ESTILOS[t], g = new THREE.Group(), { tras, frente, fundo, boca, alto } = SALA;
  const liso = (geo: THREE.BufferGeometry, map: THREE.Texture, lado: THREE.Side = THREE.FrontSide) => { const m = malha(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: lado })); m.castShadow = false; g.add(m); return m; };
  // parede do fundo, com o furo da janela
  const f = new THREE.Shape([[-tras, 0], [tras, 0], [tras, alto], [-tras, alto]].map(([a, b]) => new THREE.Vector2(a, b))), { x: jx, y: jy, l: jl, a: ja2 } = JANELA;
  f.holes.push(new THREE.Path([[jx - jl / 2, jy - ja2 / 2], [jx - jl / 2, jy + ja2 / 2], [jx + jl / 2, jy + ja2 / 2], [jx + jl / 2, jy - ja2 / 2]].map(([a, b]) => new THREE.Vector2(a, b))));
  const papel = papelDeParede(t, s), tFundo = liso(new THREE.ShapeGeometry(f), papel); tFundo.position.z = fundo; tFundo.userData.parte = 'parede';
  // paredes dos lados, abertas para a frente
  for (const l of [-1, 1]) {
    const d = boca - fundo, w = Math.hypot(d, frente - tras), geo = new THREE.PlaneGeometry(w, alto), uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * alto);
    const m = liso(geo, papel); m.position.set((l * (tras + frente)) / 2, alto / 2, (fundo + boca) / 2); m.rotation.y = -l * (Math.PI / 2 - Math.atan2(frente - tras, d)); m.userData.parte = 'parede';
  }
  const chaoT = papelao(s.chao), geo = new THREE.PlaneGeometry(frente * 2.02, boca - fundo + 0.02), chao = liso(geo, chaoT); chaoT.repeat.set(2, 1.4); chao.rotation.x = -Math.PI / 2; chao.position.z = (boca + fundo) / 2; chao.userData.parte = 'chao';
  // tapete: dois aros de cor, no meio da sala, onde a cena acontece
  const tapT = tela(L, L, (c) => { c.clearRect(0, 0, L, L); for (let i = 0; i < 5; i++) { c.fillStyle = s.tapete[i % 2]; c.beginPath(); c.arc(L / 2, L / 2, L * (0.49 - i * 0.09), 0, TAU); c.fill(); } c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 3; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(L / 2, L / 2, L * (0.03 + i * 0.022), 0, TAU); c.stroke(); } });
  const tap = malha(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ map: tapT, roughness: 1, transparent: true, alphaTest: 0.5 })); tap.rotation.x = -Math.PI / 2; tap.scale.set(1.95, 1.05, 1); tap.position.set(0, 0.012, 0.28); tap.castShadow = false; g.add(tap);
  // a casca por fora: papelão grosso em volta da boca, com fita adesiva e o telhado de duas abas
  const k = new Cola(), T: Acabamento = PAPEL, B = '#c9995c', C = '#dcb27c', w = frente * 2 + 0.36;
  k.por(caixa(w, 0.3, boca - fundo + 0.3), B, [0, -0.16, (boca + fundo) / 2], T);
  for (const l of [-1, 1]) { k.por(caixa(0.2, alto + 0.3, 0.16), s.moldura, [l * (frente + 0.1), alto / 2 - 0.02, boca + 0.02], T).por(caixa(0.09, alto + 0.24, 0.17), C, [l * (frente + 0.2), alto / 2, boca - 0.02], T); }
  k.por(caixa(w, 0.2, 0.2), s.moldura, [0, -0.02, boca + 0.1], T);
  // a testeira sai da frente quando o jogador mexe no telhado
  const cima = new Cola().por(caixa(w, 0.24, 0.18), s.moldura, [0, alto + 0.1, boca + 0.02], T);
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) cima.por(caixa(3.72, 0.1, 1.5), i % 2 ? '#fff4dd' : s.telha, e(l * 1.62, alto + 0.86, boca - 0.6 - i * 1.42, 0, 0, -l * 0.42), T);
  cima.por(caixa(5.4, 1.5, 0.08), C, e(0, alto + 0.2, boca - 0.1), T);
  const testeira = malha(cima.geometria(), materialDeCena(env)); testeira.castShadow = false; testeira.name = 'testeira'; testeira.userData.parte = 'parede'; g.add(testeira);
  // caixilho da janela, feito de palitos de picolé
  for (const [x, y, a, b] of [[0, ja2 / 2 + 0.06, jl + 0.34, 0.14], [0, -ja2 / 2 - 0.08, jl + 0.44, 0.16], [-jl / 2 - 0.07, 0, 0.13, ja2 + 0.12], [jl / 2 + 0.07, 0, 0.13, ja2 + 0.12]]) k.por(caixa(a, b, 0.14, 0.05), '#f0d2a0', [jx + x, jy + y, fundo + 0.04], T);
  // rodapé de régua e pedaços de fita
  k.por(caixa(tras * 2, 0.16, 0.05), '#ffd86b', [0, 0.08, fundo + 0.03], T); for (let i = 0; i < 27; i++) k.por(caixa(0.014, i % 5 ? 0.05 : 0.1, 0.01, 0.003), '#4a3a14', [-tras + 0.12 + i * 0.205, 0.13, fundo + 0.062], T);
  for (const [x, y, r] of [[1.9, 3.7, 0.7], [-2.5, 3.75, -0.7], [2.5, 0.7, -0.6]]) k.por(caixa(0.5, 0.16, 0.008, 0.003), '#f4ecd2', e(x, y, fundo + 0.012, 0, 0, r), [0, 0.35]);
  const m = malha(k.geometria(), materialDeCena(env)); m.castShadow = false; m.userData.parte = 'parede'; g.add(m);
  // as coisas dele na parede do fundo, à direita da janela
  const x = malha(PERTENCES[t]().geometria(), materialDeCena(env)); x.position.set(0.55, 2.72, fundo + 0.06); x.userData.parte = 'parede'; g.add(x);
  PRONTAS.set(t, g);
  return g;
}

const cil = (r: number, a: number, n = 18) => new THREE.CylinderGeometry(r, r, a, n), esf = (r: number, n = 12) => new THREE.SphereGeometry(r, n, 9), aro = (r: number, q: number, arco = TAU) => new THREE.TorusGeometry(r, q, 7, 20, arco), D = Math.PI / 2;
const BR: Acabamento = [0, 0.22], quadro = (k: Cola, x: number, y: number, l: number, a: number, cor: string, fundo = '#fffdf4', r = 0) => k.por(caixa(l, a, 0.06, 0.02), cor, e(x, y, 0, 0, 0, r), BR).por(caixa(l - 0.12, a - 0.12, 0.07, 0.01), fundo, e(x, y, 0, 0, 0, r), PAPEL);
/** O objeto que diz de quem é a casa, mesmo com ele fora. */
const PERTENCES: Record<Tipo, () => Cola> = {
  // prateleira com parafusos em ordem de tamanho, e um torto que ele já separou
  robo: () => { const k = new Cola().por(caixa(1.9, 0.08, 0.34), '#c98a4a', [0, -0.3, 0.14], PAPEL).por(caixa(1.9, 0.08, 0.34), '#c98a4a', [0, 0.42, 0.14], PAPEL); for (let i = 0; i < 7; i++) { const a = 0.16 + i * 0.045, x = -0.8 + i * 0.26; k.por(cil(0.035, a, 8), '#c8d3dc', e(x, -0.26 + a / 2, 0.14, 0, 0, i === 5 ? 0.4 : 0), ACO).por(cil(0.075, 0.05, 6), '#8c9aa8', e(x - (i === 5 ? 0.09 : 0), -0.24 + a, 0.14, 0, 0, i === 5 ? 0.4 : 0), ACO); } for (const [x, cor] of [[-0.6, '#e3202c'], [0, '#ffc629'], [0.6, '#43b649']] as const) k.por(cil(0.17, 0.3), cor, [x, 0.61, 0.14], BR).por(cil(0.175, 0.05), '#c8d3dc', [x, 0.78, 0.14], ACO).por(caixa(0.2, 0.14, 0.01, 0.003), '#fffdf4', [x, 0.6, 0.315], PAPEL); return k; },
  // lua acesa e três medalhas de soneca
  urso: () => { const k = new Cola().por(cil(0.46, 0.08, 28), '#ffe07a', e(-0.45, 0.2, 0.05, D), BR).por(cil(0.36, 0.09, 28), '#33407c', e(-0.24, 0.32, 0.055, D), PAPEL); for (let i = 0; i < 3; i++) k.por(caixa(0.1, 0.34, 0.02, 0.005), ['#e3202c', '#2f7de1', '#43b649'][i], [0.36 + i * 0.32, 0.3, 0.02], PAPEL).por(cil(0.13, 0.04, 20), '#ffc21f', e(0.36 + i * 0.32, 0.06, 0.04, D), ACO); return k.por(caixa(1.1, 0.07, 0.05), '#8a5a3a', [0.68, 0.5, 0.02], PAPEL); },
  // máscaras de teatro e uma buzina
  palhaco: () => { const k = new Cola(); for (const [x, cor, s] of [[-0.5, '#ffffff', 1], [0.35, '#ff9ac2', -1]] as const) k.por(cil(0.34, 0.07, 26), cor, e(x, 0.2, 0.04, D), BR).por(esf(0.055), '#1b2747', [x - 0.12, 0.29, 0.08], BR).por(esf(0.055), '#1b2747', [x + 0.12, 0.29, 0.08], BR).por(aro(0.15, 0.03, Math.PI), '#d7263d', e(x, s > 0 ? 0.13 : 0, 0.08, 0, 0, s > 0 ? Math.PI : 0), BR).por(esf(0.075), '#e3202c', [x, 0.2, 0.1], BR); return k.por(new THREE.ConeGeometry(0.2, 0.42, 18), '#ffc21f', e(1.05, 0.1, 0.12, 0, 0, D), ACO).por(esf(0.13), '#1b2747', [1.34, 0.1, 0.12], BR); },
  // bandeira, apito e a lista de chamada com um nome só
  soldado: () => quadro(new Cola(), 0.5, 0.12, 0.8, 0.95, '#4c6a34').por(caixa(0.07, 0.07, 0.02, 0.005), '#43b649', [0.24, 0.42, 0.04], PAPEL).por(caixa(0.36, 0.05, 0.02, 0.005), '#1b2747', [0.55, 0.42, 0.04], PAPEL).por(caixa(0.5, 0.012, 0.02, 0.003), '#b9b09a', [0.5, 0.2, 0.04], PAPEL).por(caixa(0.5, 0.012, 0.02, 0.003), '#b9b09a', [0.5, 0.02, 0.04], PAPEL).por(caixa(0.5, 0.012, 0.02, 0.003), '#b9b09a', [0.5, -0.16, 0.04], PAPEL).por(cil(0.03, 1.3, 8), '#c98a4a', e(-0.75, 0.1, 0.08, 0, 0, 0.12), PAPEL).por(caixa(0.7, 0.44, 0.03, 0.01), '#d7263d', e(-0.46, 0.56, 0.08, 0, 0, 0.12), PAPEL).por(cil(0.11, 0.035, 5), '#ffc21f', e(-0.46, 0.56, 0.1, D), BR),
  // painel de chaves, cada uma de uma cor que não combina
  mecanico: () => { const k = new Cola().por(caixa(1.9, 1.05, 0.05), '#dfae6e', [0, 0.12, 0], PAPEL); for (let i = 0; i < 5; i++) { const x = -0.74 + i * 0.37, a = 0.36 + 0.1 * (i % 3), cor = ['#e3202c', '#43b649', '#ff8fd0', '#2f7de1', '#ffc629'][i]; k.por(caixa(0.09, a, 0.05), cor, [x, 0.16, 0.06], BR).por(aro(0.09, 0.04, 4.6), '#c8d3dc', e(x, 0.2 + a / 2 + 0.06, 0.06, 0, 0, 2.4), ACO); } return k; },
  // o espelho dela, e um retrato dela, e outro
  boneca: () => { const k = new Cola().por(cil(0.5, 0.06, 32), '#ffc21f', e(-0.4, 0.15, 0.02, D, 0, 0, 1, 1, 1.25), ACO).por(cil(0.42, 0.07, 32), '#cfeeff', e(-0.4, 0.15, 0.025, D, 0, 0, 1, 1, 1.25), [0.6, 0.12]); for (const [x, y] of [[0.55, 0.42], [0.95, -0.12]]) quadro(k, x, y, 0.5, 0.58, '#e8387f', '#ffe3ef').por(esf(0.11), '#f4bf98', [x, y + 0.04, 0.05], PAPEL).por(esf(0.15), '#8a4b22', e(x, y + 0.09, 0.02, 0, 0, 0, 1, 1, 0.5), PAPEL); return k; },
  // três troféus de segundo lugar, muito bem escondidos atrás do primeiro
  carrinho: () => { const k = new Cola().por(caixa(1.8, 0.08, 0.36), '#20242f', [0, -0.2, 0.14], PAPEL); for (const [x, s, cor] of [[0, 1.35, '#ffc21f'], [-0.62, 0.8, '#c8d3dc'], [0.62, 0.8, '#c8d3dc']] as const) k.por(caixa(0.26 * s, 0.1 * s, 0.2 * s), '#7a4a22', [x, -0.11, 0.14], PAPEL).por(cil(0.04 * s, 0.16 * s, 10), cor, [x, 0.02 * s, 0.14], ACO).por(new THREE.CylinderGeometry(0.17 * s, 0.08 * s, 0.24 * s, 16), cor, [x, 0.2 * s, 0.14], ACO).por(aro(0.09 * s, 0.022 * s), cor, [x - 0.18 * s, 0.22 * s, 0.14], ACO).por(aro(0.09 * s, 0.022 * s), cor, [x + 0.18 * s, 0.22 * s, 0.14], ACO); return k; },
  // cartazes dos filmes dele: em todos, a mesma pose
  articulado: () => { const k = new Cola(); for (const [x, cor, r] of [[-0.62, '#ff7a24', 0.04], [0.1, '#2f7de1', -0.03], [0.82, '#d7263d', 0.05]] as const) quadro(k, x, 0.15, 0.62, 0.92, '#20242f', cor, r).por(caixa(0.1, 0.34, 0.02, 0.01), '#1b2747', [x, 0.08, 0.05], PAPEL).por(esf(0.08), '#1b2747', [x, 0.34, 0.05], PAPEL).por(caixa(0.36, 0.07, 0.02, 0.01), '#1b2747', e(x + 0.03, 0.22, 0.05, 0, 0, 0.6), PAPEL).por(caixa(0.4, 0.05, 0.02, 0.005), '#fff4dd', [x, -0.2, 0.05], PAPEL); return k; },
  // marcas das mãos dela, e de quem ela abraçou
  massinha: () => { const k = new Cola(); for (const [x, y, cor, r] of [[-0.6, 0.2, '#ff7ac0', 0.2], [0.1, 0.42, '#5cc8ff', -0.3], [0.7, 0.1, '#ffc629', 0.1]] as const) { k.por(cil(0.2, 0.06, 18), cor, e(x, y, 0.03, D), [0, 0.6]); for (let i = 0; i < 4; i++) { const a = r + D + (i - 1.5) * 0.42; k.por(esf(0.075), cor, e(x + 0.28 * Math.cos(a), y + 0.28 * Math.sin(a), 0.03, 0, 0, 0, 1, 1, 0.5), [0, 0.6]); } k.por(esf(0.075), cor, e(x + 0.24 * Math.cos(r - 0.3), y + 0.24 * Math.sin(r - 0.3), 0.03, 0, 0, 0, 1, 1, 0.5), [0, 0.6]); } return k; },
  // osso de borracha, e o desenho de um meteoro com um X em cima
  dinossauro: () => quadro(new Cola(), 0.6, 0.15, 0.9, 0.8, '#7a4a22', '#bfe6ff').por(esf(0.14), '#8a5a3a', e(0.62, 0.2, 0.05, 0, 0, 0, 1, 1, 0.4), PAPEL).por(new THREE.ConeGeometry(0.12, 0.34, 10), '#ff7a24', e(0.78, 0.36, 0.045, 0, 0, -0.8), PAPEL).por(caixa(0.7, 0.07, 0.02, 0.01), '#d7263d', e(0.6, 0.15, 0.08, 0, 0, 0.7), PAPEL).por(caixa(0.7, 0.07, 0.02, 0.01), '#d7263d', e(0.6, 0.15, 0.08, 0, 0, -0.7), PAPEL).por(cil(0.09, 0.8, 12), '#fff4dd', e(-0.5, 0.15, 0.1, 0, 0, D + 0.25), [0, 0.6]).por(esf(0.14), '#fff4dd', [-0.92, 0.16, 0.1], [0, 0.6]).por(esf(0.14), '#fff4dd', [-0.86, -0.04, 0.1], [0, 0.6]).por(esf(0.14), '#fff4dd', [-0.08, 0.34, 0.1], [0, 0.6]).por(esf(0.14), '#fff4dd', [-0.14, 0.14, 0.1], [0, 0.6]),
};
