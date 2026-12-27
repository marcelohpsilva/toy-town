// A sala de estar de papelão, igual para os dez, com o papel de parede e a tralha de cada um. Base secreta, não casa de boneca.
// Medidas em palmos. A janela é um furo de verdade: o quintal aparece por ela.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { caminhoEstrela, tela } from '../../nucleo/desenho';
import { TAU, sorteio } from '../../nucleo/matematica';
import { Cola, PAPEL, encaixe as e, malha, type Acabamento } from '../../nucleo/pecas';
import type { Tipo } from '../../regras/conteudo';
import { materialDeCena } from '../teatro/coisas';
import { JANELA } from './moveis';
import { pertences } from './pertences';

export const SALA = { tras: 2.75, frente: 3.05, fundo: -2.6, boca: 1.5, alto: 4.15 } as const;
type Desenha = (x: CanvasRenderingContext2D, R: () => number) => void;
interface Estilo { parede: string; chao: string; tapete: readonly [string, string]; moldura: string; telha: string; estampa: Desenha }
const L = 256;
const bola = (x: CanvasRenderingContext2D, u: number, v: number, r: number, cor: string) => { x.fillStyle = cor; for (const du of [-L, 0, L]) for (const dv of [-L, 0, L]) { x.beginPath(); x.arc(u + du, v + dv, r, 0, TAU); x.fill(); } };
/** Cada parede conta quem mora ali antes de ele aparecer. */
const ESTILOS: Record<Tipo, Estilo> = {
  // planta de invento, com quadriculado e contas que ninguém pediu
  robo: { parede: '#17573f', chao: '#8f9aa6', tapete: ['#ffd23c', '#20242f'], moldura: '#8c9aa8', telha: '#d7263d', estampa: (x) => {
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#4fc48a'; x.lineWidth = 5;
    for (const l of [[[0, 40], [70, 40], [96, 66], [96, 120]], [[L, 40], [170, 40], [150, 60], [150, 100]], [[30, L], [30, 190], [60, 160]], [[30, 0], [30, 16]], [[210, 0], [210, 30]], [[210, L], [210, 220], [180, 190]]]) { x.beginPath(); l.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.stroke(); }
    for (const [u, v] of [[96, 124], [150, 104], [64, 156], [210, 34], [176, 186]]) { bola(x, u, v, 9, '#ffd23c'); bola(x, u, v, 4, '#17573f'); }
    // tabela de horário: tudo marcado, até o que não existe
    x.fillStyle = '#fffdf4'; x.fillRect(88, 136, 76, 84); x.fillStyle = '#d7263d'; x.fillRect(88, 136, 76, 14); x.fillStyle = '#1b2747'; for (let j = 0; j < 5; j++) { x.fillRect(95, 157 + j * 12, 14, 5); x.fillRect(114, 157 + j * 12, 28 + ((j * 7) % 12), 5); } x.fillStyle = '#2f9e41'; for (let j = 0; j < 5; j++) x.fillRect(153, 156 + j * 12, 7, 7);
  } },
  // noite de pijama: lua, estrelas e listras fofas
  urso: { parede: '#33407c', chao: '#b98a55', tapete: ['#ffb3c7', '#fff4dd'], moldura: '#8a5a3a', telha: '#5b3f8c', estampa: (x, R) => {
    for (const [u, v, k] of [[60, 60, 1], [196, 178, 1.15]]) for (const [a, b, r] of [[-26, 5, 15], [-8, -6, 21], [15, -2, 18], [32, 6, 12]]) bola(x, u + a * k, v + b * k, r * k, '#7d8bd0');
    for (const [u, v] of [[190, 62], [62, 190]]) { bola(x, u, v, 25, '#ffe07a'); bola(x, u + 11, v - 6, 21, '#33407c'); }
    for (let i = 0; i < 6; i++) { x.fillStyle = '#fff4dd'; caminhoEstrela(x, 20 + R() * 216, 20 + R() * 216, 4 + R() * 5); x.fill(); }
  } },
  // lona de circo
  palhaco: { parede: '#ffd23c', chao: '#d3a05c', tapete: ['#2f7de1', '#ff5fa8'], moldura: '#d7263d', telha: '#ffc629', estampa: (x) => {
    x.fillStyle = '#e3202c'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 32, L);
    for (const [u, v, cor] of [[48, 60, '#ffffff'], [176, 124, '#2f7de1'], [112, 200, '#ffffff'], [240, 220, '#2f7de1']] as const) bola(x, u, v, 9, cor);
  } },
  // mapa de operações
  soldado: { parede: '#cfc08a', chao: '#8a7350', tapete: ['#d7263d', '#fff4dd'], moldura: '#4c6a34', telha: '#5c7a3c', estampa: (x, R) => {
    for (let i = 0; i < 9; i++) bola(x, R() * L, R() * L, 14 + R() * 26, i % 3 ? 'rgba(92,132,70,.5)' : 'rgba(90,160,200,.5)');
    x.setLineDash([12, 9]); x.strokeStyle = '#7a3d2c'; x.lineWidth = 5; x.beginPath(); x.moveTo(30, 220); x.bezierCurveTo(60, 120, 170, 210, 196, 74); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#d7263d'; x.lineWidth = 8; x.beginPath(); x.moveTo(182, 50); x.lineTo(212, 80); x.moveTo(212, 50); x.lineTo(182, 80); x.stroke();
    for (const [u, v, cor] of [[40, 40, '#d7263d'], [120, 84, '#2f7de1'], [230, 160, '#ffc629'], [96, 176, '#d7263d'], [160, 226, '#2f7de1']] as const) { x.strokeStyle = '#59636d'; x.lineWidth = 3; x.beginPath(); x.moveTo(u, v); x.lineTo(u - 7, v + 17); x.stroke(); bola(x, u, v, 8, cor); bola(x, u - 2, v - 3, 2.5, '#ffffff'); }
  } },
  // parede de blocos, nenhuma fileira da mesma cor
  mecanico: { parede: '#f08a24', chao: '#9aa4ad', tapete: ['#2f7de1', '#ffc629'], moldura: '#2f7de1', telha: '#43b649', estampa: (x) => {
    const C = ['#e3202c', '#ffc629', '#2f7de1', '#43b649', '#ff7a24', '#fff4dd', '#8a4be0'];
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const u = i * 64 + (j % 2 ? 32 : 0), v = j * 32, cor = C[(i * 3 + j * 2 + 9) % 7]; x.fillStyle = cor; x.fillRect(u + 1, v + 1, 62, 30); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(u + 1, v + 1, 62, 5); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(u + 1, v + 27, 62, 4); }
  } },
  // camarim
  boneca: { parede: '#ff9ac2', chao: '#e7c9a0', tapete: ['#ffffff', '#ff5fa8'], moldura: '#ffc21f', telha: '#ff5fa8', estampa: (x) => {
    x.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < L; i += 32) x.fillRect(i, 0, 8, L);
    // espelhinhos de mão, todos virados para ela
    for (const [u, v] of [[64, 60], [192, 188]]) { x.fillStyle = '#ffc21f'; x.fillRect(u - 5, v + 22, 10, 34); x.beginPath(); x.ellipse(u, v, 24, 29, 0, 0, TAU); x.fill(); x.fillStyle = '#d8f2ff'; x.beginPath(); x.ellipse(u, v, 18, 23, 0, 0, TAU); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.moveTo(u - 8, v + 6); x.lineTo(u + 6, v - 12); x.stroke(); }
    x.fillStyle = '#ffffff'; for (const [u, v, r] of [[192, 64, 20], [64, 192, 20], [128, 128, 10], [16, 124, 8], [232, 16, 8]]) { caminhoEstrela(x, u, v, r); x.fill(); }
  } },
  // pista pela parede toda
  carrinho: { parede: '#58b8ea', chao: '#5a626c', tapete: ['#20242f', '#ffffff'], moldura: '#e3202c', telha: '#e3202c', estampa: (x) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#20242f'; x.fillRect(i * 32, j * 32, 32, 32); }
    x.fillStyle = '#e3202c'; x.fillRect(0, 128, L, 10); x.fillRect(0, L - 10, L, 10); x.fillStyle = '#4b535d'; x.fillRect(0, 158, L, 66); x.fillStyle = '#ffffff'; for (let i = 0; i < L; i += 64) x.fillRect(i + 8, 187, 34, 8);
  } },
  // estúdio: fundo escuro, fachos de luz
  articulado: { parede: '#4a3a6b', chao: '#c98a4a', tapete: ['#ff7a24', '#ffd23c'], moldura: '#20242f', telha: '#20242f', estampa: (x, R) => {
    // quarenta fotos dele, nenhuma pose repetida, segundo ele
    const C = ['#ffd23c', '#ff8fd0', '#8fd8ff', '#ff9d5c', '#a6e39a']; x.lineCap = 'round';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const u = i * 51.2 + 25.6, v = j * 64 + 32, b = (k: number) => (R() - 0.5) * k; x.fillStyle = '#ffffff'; x.fillRect(u - 21, v - 27, 42, 54); x.fillStyle = C[(i + j * 2) % 5]; x.fillRect(u - 17, v - 23, 34, 40);
      x.strokeStyle = '#1b2747'; x.lineWidth = 5; for (const [x0, y0, x1, y1] of [[0, -7, 0, 4], [0, -5, -11, -5 + b(18)], [0, -5, 11, -5 + b(18)], [0, 4, -8 + b(5), 13], [0, 4, 8 + b(5), 13]]) { x.beginPath(); x.moveTo(u + x0, v + y0); x.lineTo(u + x1, v + y1); x.stroke(); }
      x.fillStyle = '#1b2747'; x.beginPath(); x.arc(u + b(3), v - 14, 5, 0, TAU); x.fill();
    }
  } },
  // manchas de massa, com marcas de dedo
  massinha: { parede: '#fff1c9', chao: '#d9b98a', tapete: ['#43b649', '#ff8fd0'], moldura: '#8a4be0', telha: '#43b649', estampa: (x, R) => {
    const C = ['#ff7ac0', '#5cc8ff', '#ffc629', '#7ad86a', '#b48aff'];
    for (let i = 0; i < 11; i++) { const u = R() * L, v = R() * L, r = 12 + R() * 16; bola(x, u, v, r, C[i % 5]); bola(x, u + r * 0.8, v + r * 0.5, r * 0.6, C[i % 5]); bola(x, u - r * 0.2, v - r * 0.2, r * 0.3, 'rgba(255,255,255,.35)'); }
  } },
  // ninho: folhas, ovos e uma pegada
  dinossauro: { parede: '#bfe6c4', chao: '#a97c4a', tapete: ['#ff7a24', '#fff4dd'], moldura: '#7a4a22', telha: '#2f7a3a', estampa: (x) => {
    // o vulcão, no fundo, e as folhas maiores que ele
    x.fillStyle = '#8a5a3a'; x.beginPath(); x.moveTo(58, 176); x.lineTo(108, 74); x.lineTo(148, 74); x.lineTo(198, 176); x.fill(); x.fillStyle = '#ff5a24'; x.beginPath(); x.moveTo(108, 74); x.lineTo(148, 74); x.lineTo(142, 104); x.lineTo(132, 90); x.lineTo(124, 122); x.lineTo(116, 92); x.fill(); for (const [u, v, r] of [[128, 50, 13], [146, 34, 10], [112, 30, 9]]) bola(x, u, v, r, '#e8f2ea');
    const folha = (u: number, v: number, a: number, k: number, cor: string) => { x.save(); x.translate(u, v); x.rotate(a); x.fillStyle = cor; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(k * 0.5, -k * 0.2, k * 0.42, -k * 0.9, 0, -k * 1.2); x.bezierCurveTo(-k * 0.42, -k * 0.9, -k * 0.5, -k * 0.2, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -4); x.lineTo(0, -k * 1.05); x.stroke(); x.restore(); };
    for (const du of [0, L]) { folha(du, 250, 0.7, 84, '#2f7a3a'); folha(du, 250, -0.7, 84, '#43a35a'); folha(du, 252, 0, 96, '#58b86e'); }
    folha(128, 254, 1.05, 74, '#43a35a'); folha(128, 254, -1.05, 74, '#2f7a3a');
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
  const papel = papelDeParede(t, s), tFundo = liso(new THREE.ShapeGeometry(f), papel); tFundo.position.z = fundo; tFundo.userData.parte = 'parede'; tFundo.name = 'fundo';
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
  // as coisas dele: o que muda de uma casa para a outra, além do papel de parede
  g.add(pertences(t, env));
  PRONTAS.set(t, g);
  return g;
}
