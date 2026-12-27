// As casas: uma de papelão pintada de giz e uma dentro de um carretel de linha, com o que cada nível pendura nelas. E a plaquinha dos lotes vazios.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tela } from '../../nucleo/desenho';
import { TAU, limitar, sorteio, suave, trilha } from '../../nucleo/matematica';
import { arco, giz } from '../../nucleo/papelao';
import { ACO, Cola, PANO, TINTA, caixaPintada, encaixe, grupo, malha, material, type Acabamento } from '../../nucleo/pecas';
import type { ModeloDeCasa } from '../../regras/conteudo';
import { CORES_DE_CASA, Construcao, alcance, guardar, tintaDaCidade, type Jeito } from './construcao';
import { CORPO, TAMPO, TELHADO } from './casas-novas';
import { escritaDeGiz } from './giz';
import { MADEIRA, estrela, tampa } from './retalhos';

const W = 0.74, H = 0.46, D = 0.58, CUME = 0.3, E = 0.032, U = 430, VIDRO: Acabamento = [0, 0.14];

// ---------- casa de papelão ----------
/** Recortes da folha onde a casa inteira é desenhada: x, y, largura e altura, em unidades da casa. */
const FOLHA = { frente: [0, 0, W, H + CUME], lado: [0.8, 0, D, H], telhado: [0.8, 0.52, 0.72, 0.56], liso: [1.42, 0, 0.3, 0.4] } as const, FW = 1.76, FH = 1.12;
type Recorte = keyof typeof FOLHA;
function desenharCasa(x: CanvasRenderingContext2D, cor: string, semente: number): void {
  const R = sorteio(semente), u = U;
  x.fillStyle = '#d3a56c'; x.fillRect(0, 0, FW * u, FH * u);
  for (let i = 0; i < FW * u; i += 6) { x.fillStyle = `rgba(120,76,32,${0.03 + 0.04 * R()})`; x.fillRect(i, 0, 3, FH * u); }
  // frente: porta redonda em cima, janela com cortina, coração e tijolinhos
  const w = W * u, h = (H + CUME) * u, px = w * 0.31, pl = 0.115 * u, pa = 0.3 * u;
  x.fillStyle = cor; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(px - pl, h); x.lineTo(px - pl, h - pa); x.arc(px, h - pa, pl, Math.PI, 0); x.lineTo(px + pl, h); x.fill(); x.globalAlpha = 1;
  giz(x, '#fff8e7', 5, [[px - pl, h], [px - pl, h - pa], ...arco(px, h - pa, pl, Math.PI, TAU, 10), [px + pl, h]], R); giz(x, 'rgba(255,248,231,.7)', 4, [[px, h - 6], [px, h - pa - pl * 0.8]], R);
  const jx = w * 0.72, jy = h - 0.245 * u, j = 0.095 * u; x.fillStyle = 'rgba(140,214,250,.9)'; x.fillRect(jx - j, jy - j, 2 * j, 2 * j);
  giz(x, cor, 6, [[jx - j, jy - j], [jx + j, jy - j], [jx + j, jy + j], [jx - j, jy + j], [jx - j, jy - j]], R); giz(x, cor, 4, [[jx, jy - j], [jx, jy + j]], R); giz(x, cor, 4, [[jx - j, jy], [jx + j, jy]], R);
  giz(x, '#fff8e7', 5, [[jx - j * 0.9, jy - j * 0.85], [jx - j * 0.4, jy - j * 0.2], [jx - j * 0.85, jy + j * 0.3]], R); giz(x, '#fff8e7', 5, [[jx + j * 0.9, jy - j * 0.85], [jx + j * 0.4, jy - j * 0.2], [jx + j * 0.85, jy + j * 0.3]], R);
  const cx = w / 2, cy = h - (H + 0.11) * u; x.fillStyle = '#e3202c'; x.beginPath(); x.moveTo(cx, cy + 20); x.bezierCurveTo(cx - 34, cy - 4, cx - 18, cy - 24, cx, cy - 8); x.bezierCurveTo(cx + 18, cy - 24, cx + 34, cy - 4, cx, cy + 20); x.fill();
  for (const [a, b] of [[0.52, 0.06], [0.88, 0.05], [0.55, 0.4], [0.93, 0.37], [0.07, 0.42]]) giz(x, 'rgba(150,84,40,.8)', 4, [[a * w, h - b * u], [a * w + 26, h - b * u], [a * w + 26, h - b * u - 13], [a * w, h - b * u - 13], [a * w, h - b * u]], R);
  // lado: uma florzinha e outra janela
  const lx = FOLHA.lado[0] * u, lw = D * u, lh = H * u, gx = lx + lw * 0.5, gy = lh * 0.42; x.fillStyle = 'rgba(140,214,250,.9)'; x.beginPath(); x.arc(gx, gy, 36, 0, TAU); x.fill(); giz(x, cor, 6, arco(gx, gy, 37), R); giz(x, cor, 4, [[gx - 36, gy], [gx + 36, gy]], R); giz(x, cor, 4, [[gx, gy - 36], [gx, gy + 36]], R);
  for (const q of [0.16, 0.86]) { const fx = lx + lw * q; giz(x, '#3f9a35', 5, [[fx, lh], [fx, lh - 42]], R); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; giz(x, q < 0.5 ? '#ffcb2e' : '#ff6fae', 7, arco(fx + Math.cos(a) * 8, lh - 50 + Math.sin(a) * 8, 4, 0, TAU, 6), R); } }
  // telhado: telhas em escama, pintadas sem muita paciência
  const [tx, ty, tw, th] = FOLHA.telhado.map((v) => v * u); x.fillStyle = cor; x.globalAlpha = 0.86; x.fillRect(tx, ty, tw, th); x.globalAlpha = 1;
  for (let l = 0; l < 6; l++) for (let c = -1; c < 9; c++) giz(x, l % 2 ? 'rgba(255,248,231,.75)' : 'rgba(255,248,231,.55)', 4, arco(tx + (c + (l % 2 ? 0.5 : 0)) * (tw / 8) + tw / 16, ty + l * (th / 6), tw / 17, 0, Math.PI, 8), R);
}
function parte(g: THREE.BufferGeometry, r: Recorte, uv: (x: number, y: number, z: number) => [number, number], m?: THREE.Matrix4): THREE.BufferGeometry {
  const a = g.index ? g.toNonIndexed() : g, p = a.getAttribute('position'), [x0, y0, w, h] = FOLHA[r], v = new Float32Array(p.count * 2);
  // `uv` devolve a posição dentro do recorte, de 0 a 1, com y para cima
  for (let i = 0; i < p.count; i++) { const [a1, b1] = uv(p.getX(i), p.getY(i), p.getZ(i)); v[i * 2] = (x0 + limitar(a1, 0.004, 0.996) * w) / FW; v[i * 2 + 1] = 1 - (y0 + (1 - limitar(b1, 0.004, 0.996)) * h) / FH; }
  a.setAttribute('uv', new THREE.BufferAttribute(v, 2));
  if (m) a.applyMatrix4(m);
  return a;
}
let casca: THREE.BufferGeometry | null = null;
function corpoDePapelao(): THREE.BufferGeometry {
  if (casca) return casca;
  const penta = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [0, H + CUME], [-W / 2, H]].map(([a, b]) => new THREE.Vector2(a, b))), chapa = () => new THREE.ExtrudeGeometry(penta, { depth: E, bevelEnabled: false });
  const naFrente = (x: number, y: number): [number, number] => [x / W + 0.5, y / (H + CUME)], incl = Math.atan2(CUME, W / 2), agua = Math.hypot(CUME, W / 2) + 0.09, l: THREE.BufferGeometry[] = [];
  l.push(parte(chapa(), 'frente', naFrente, encaixe(0, 0, D / 2 - E)), parte(chapa(), 'liso', naFrente, encaixe(0, 0, -D / 2)));
  for (const s of [1, -1]) {
    l.push(parte(new THREE.BoxGeometry(E, H, D - 0.02), 'lado', (_x, y, z) => [z / D + 0.5, y / H + 0.5], encaixe(s * (W / 2 - E / 2), H / 2, 0)));
    // cada água do telhado passa um pouco da parede; a dobra fica no cume
    l.push(parte(new THREE.BoxGeometry(agua, 0.03, D + 0.15), 'telhado', (x, _y, z) => [z / (D + 0.15) + 0.5, 0.5 - (s * x) / agua], encaixe(s * (Math.cos(incl) * agua) / 2, H + CUME + 0.012 - (Math.sin(incl) * agua) / 2, 0, 0, 0, -s * incl)));
  }
  return (casca = mergeGeometries(l.map((g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g; })));
}
const peles = new Map<string, THREE.MeshStandardMaterial>();
const pele = (cor: string): THREE.MeshStandardMaterial => { let m = peles.get(cor); if (!m) peles.set(cor, (m = material(0xffffff, 0.94, { map: tela(Math.round(FW * U), Math.round(FH * U), (x) => desenharCasa(x, cor, cor.length + parseInt(cor.slice(1, 3), 16))) }))); return m; };

/** O que veio de outra caixa: canudo na chaminé, tachinha na porta, selo de tapete e fita no telhado. */
function trecos(cor: string): THREE.BufferGeometry {
  const c = new Cola(), canudo = (r: number, h: number, n: number, m: THREE.Matrix4) => { for (let i = 0; i < n; i++) c.por(new THREE.CylinderGeometry(r, r, h / n, 14), i % 2 ? '#e3202c' : '#ffffff', m.clone().multiply(encaixe(0, (i + 0.5) * (h / n), 0)), TINTA); };
  canudo(0.045, 0.3, 6, encaixe(0.2, H + 0.12, -0.1)); for (let i = 0; i < 4; i++) c.por(new THREE.TorusGeometry(0.046, 0.009, 5, 14), '#ffffff', encaixe(0.2 + 0.006 * i * i, H + 0.425 + i * 0.013, -0.1, Math.PI / 2, 0.12 * i), TINTA); canudo(0.045, 0.12, 3, encaixe(0.235, H + 0.47, -0.1, 0, 0, -0.75));
  c.por(new THREE.SphereGeometry(0.03, 12, 9), '#ffc629', [-0.06, 0.18, D / 2 + 0.02], ACO).por(new THREE.CylinderGeometry(0.018, 0.026, 0.02, 12), '#ffc629', encaixe(-0.06, 0.18, D / 2 + 0.008, Math.PI / 2), ACO);
  // selo do correio com picote
  c.por(new THREE.BoxGeometry(0.25, 0.008, 0.17), '#fffdf4', [-0.14, 0.006, D / 2 + 0.12], PANO).por(new THREE.BoxGeometry(0.2, 0.004, 0.125), cor, [-0.14, 0.011, D / 2 + 0.12], PANO).por(new THREE.CircleGeometry(0.04, 12), '#fff4dd', encaixe(-0.14, 0.0145, D / 2 + 0.12, -Math.PI / 2), PANO);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) c.por(new THREE.CylinderGeometry(0.009, 0.009, 0.009, 7), '#7fb95c', [-0.14 - 0.11 + i * 0.0275, 0.0068, D / 2 + 0.12 + s * 0.086], PANO);
  // caixa de fósforos de caixa de correio, num palito
  c.por(new THREE.BoxGeometry(0.016, 0.24, 0.016), '#e9c893', [0.44, 0.12, D / 2 + 0.05], MADEIRA).por(new THREE.BoxGeometry(0.1, 0.06, 0.15), '#ffc629', [0.44, 0.26, D / 2 + 0.05], PANO).por(new THREE.BoxGeometry(0.086, 0.046, 0.012), '#fff4dd', [0.44, 0.26, D / 2 + 0.128], PANO).por(new THREE.BoxGeometry(0.008, 0.07, 0.03), '#e3202c', [0.496, 0.3, D / 2 + 0.03], TINTA);
  c.por(new THREE.BoxGeometry(0.1, 0.006, D + 0.156), '#ecd9a8', [0, H + CUME + 0.033, 0], [0, 0.2]);
  return c.geometria();
}

// ---------- casa de carretel ----------
/** Raio do telhado e a altura em que ele assenta. */
const RT = 0.4, TOPO = 0.645;
function corpoDeCarretel(cor: string): THREE.BufferGeometry {
  const c = new Cola(), pau = '#dfae6e', perfil: THREE.Vector2[] = [new THREE.Vector2(0.3, 0)], voltas = 11;
  for (const y of [0.045, 0.6]) c.por(new THREE.CylinderGeometry(0.385, 0.385, 0.09, 34), pau, [0, y, 0], MADEIRA).por(new THREE.TorusGeometry(0.383, 0.022, 7, 34), '#c98f4e', encaixe(0, y, 0, Math.PI / 2), MADEIRA);
  for (let i = 0; i <= voltas * 5; i++) { const u = i / (voltas * 5); perfil.push(new THREE.Vector2(0.3 + 0.022 * Math.abs(Math.sin(u * voltas * Math.PI)), 0.088 + u * 0.468)); }
  const claro = new THREE.Color(cor).lerp(new THREE.Color('#ffffff'), 0.22);
  c.por(new THREE.LatheGeometry(perfil, 34), (_x, y) => (Math.floor(((y - 0.088) / 0.468) * voltas) % 3 ? cor : claro), undefined, PANO);
  // porta de palito de sorvete, redonda em cima
  const porta = new THREE.Shape(); porta.moveTo(-0.1, 0); porta.lineTo(-0.1, 0.27); porta.absarc(0, 0.27, 0.1, Math.PI, 0, true); porta.lineTo(0.1, 0);
  c.por(new THREE.ExtrudeGeometry(porta, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }), '#f0d3a0', [-0.02, 0.09, 0.295], MADEIRA);
  for (const x of [-0.053, 0.013]) c.por(new THREE.BoxGeometry(0.006, 0.3, 0.004), '#c98f4e', [x, 0.25, 0.354], MADEIRA);
  c.por(new THREE.SphereGeometry(0.022, 12, 9), '#e3202c', [0.045, 0.24, 0.368], TINTA);
  // janelas de botão
  for (const [a, k] of [[0.86, '#ffc629'], [-0.9, '#ffc629']] as const) { const m = encaixe(Math.sin(a) * 0.318, 0.36, Math.cos(a) * 0.318, 0, a, 0); c.por(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 24), k, m.clone().multiply(encaixe(0, 0, 0.012, Math.PI / 2)), [0, 0.22]).por(new THREE.TorusGeometry(0.084, 0.014, 7, 24), k, m.clone().multiply(encaixe(0, 0, 0.03)), [0, 0.22]); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) c.por(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 9), '#5a3a18', m.clone().multiply(encaixe(p * 0.028, q * 0.028, 0.028, Math.PI / 2)), PANO); }
  // agulha espetada, com a linha solta até o chão
  c.por(new THREE.CylinderGeometry(0.008, 0.002, 0.34, 8), '#dfe7ee', encaixe(0.33, 0.33, 0.16, -0.5, 0, 0.62), ACO).por(new THREE.TorusGeometry(0.013, 0.005, 6, 12), '#dfe7ee', encaixe(0.232, 0.475, 0.08, 0, 0.9, 0.62), ACO);
  const fio = new THREE.CatmullRomCurve3([[0.232, 0.48, 0.08], [0.34, 0.5, 0.12], [0.45, 0.34, 0.2], [0.44, 0.1, 0.26], [0.42, 0.012, 0.34], [0.32, 0.012, 0.42], [0.42, 0.012, 0.47], [0.5, 0.012, 0.4]].map(([a, b, d]) => new THREE.Vector3(a, b, d)));
  c.por(new THREE.TubeGeometry(fio, 50, 0.0085, 5), cor, undefined, PANO).por(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 26), '#8a5a34', [-0.02, 0.008, 0.52], PANO).por(new THREE.TorusGeometry(0.143, 0.012, 6, 26), '#fff4dd', encaixe(-0.02, 0.014, 0.52, Math.PI / 2), PANO);
  return c.geometria();
}
/** Telhado de forminha de brigadeiro, com um alfinete de cabeça. */
function forminha(cor: string): THREE.BufferGeometry {
  const n = 44, pos: number[] = [], idx: number[] = [], aneis: [number, number][] = [[RT + 0.06, 0], [RT * 0.86, 0.09], [0.16, 0.3], [0.05, 0.335]];
  for (const [r, y] of aneis) for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = r * (1 + (i % 2 ? 0.045 : -0.045) * Math.min(1, r / 0.2)); pos.push(Math.cos(a) * q, y - (i % 2 ? 0 : 0.012), Math.sin(a) * q); }
  for (let j = 0; j < aneis.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals();
  return new Cola().por(f, (x, _y, z) => (Math.floor(((Math.atan2(z, x) + TAU + 0.01) / TAU) * 11) % 2 ? cor : '#fff4dd'), undefined, PANO).por(new THREE.CylinderGeometry(0.075, 0.085, 0.02, 20), '#fff4dd', [0, 0.336, 0], PANO).por(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 7), '#cfd8e1', [0, 0.4, 0], ACO).por(new THREE.SphereGeometry(0.048, 16, 12), '#e3202c', [0, 0.49, 0], [0, 0.14]).geometria();
}

// ---------- o que cada nível pendura ----------
/** Do nível 2 ao 6, uma novidade por vez. Quem chega ao 5 leva também tudo o que veio antes. */
function enfeites(modelo: ModeloDeCasa, nivel: number, cor: string): THREE.BufferGeometry {
  const c = new Cola(), papel = modelo === 'papelao', flor = ['#ff6fae', '#ffcb2e', '#fff4dd'], claro = '#fff4dd';
  // 2: floreira na janela
  const janela = papel ? encaixe(0.163, 0.118, D / 2 + 0.035) : encaixe(Math.sin(0.86) * 0.375, 0.225, Math.cos(0.86) * 0.375, 0, 0.86, 0), na = (x: number, y: number, z: number) => janela.clone().multiply(encaixe(x, y, z));
  c.por(new THREE.BoxGeometry(0.23, 0.06, 0.075), '#b5713a', na(0, 0, 0), MADEIRA);
  for (const [i, x] of [-0.075, 0, 0.075].entries()) { c.por(new THREE.CylinderGeometry(0.007, 0.007, 0.07, 6), '#3f9a35', na(x, 0.055, 0.005), PANO); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; c.por(new THREE.SphereGeometry(0.02, 8, 6), flor[i], na(x + Math.cos(a) * 0.024, 0.095 + Math.sin(a) * 0.024, 0.012), TINTA); } c.por(new THREE.SphereGeometry(0.016, 8, 6), i === 1 ? '#e3202c' : '#ffcb2e', na(x, 0.095, 0.026), TINTA); }
  // 3: varal de bandeirinhas na frente do telhado
  if (nivel >= 3) {
    const n = 9, l = Array.from({ length: n }, (_, i): [number, number, number] => { const u = (i / (n - 1)) * 2 - 1, cede = 0.03 * Math.sin((i % 2) * Math.PI * 0.5); if (!papel) { const a = u * 1.45; return [Math.sin(a) * 0.45, 0.59 - cede, Math.cos(a) * 0.45]; } return [u * (W / 2 + 0.05), H + CUME + 0.012 - Math.abs(u) * (CUME + 0.045) - cede, D / 2 + 0.09]; });
    c.por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map((p) => new THREE.Vector3(...p))), 36, 0.006, 5), claro, undefined, PANO);
    l.forEach(([x, y, z], i) => { c.por(new THREE.CylinderGeometry(0.038, 0.002, 0.08, 3), ['#e3202c', '#ffc629', '#2f7de1', '#43b649'][i % 4], encaixe(x, y - 0.045, z, 0, papel ? 0 : Math.atan2(x, z), 0, 1, 1, 0.22), PANO); });
  }
  // 4: toldo listrado na porta e dois arbustos de pompom
  if (nivel >= 4) {
    const [px, py, pz] = papel ? [-0.14, 0.455, D / 2 + 0.075] : [-0.02, 0.51, 0.42];
    for (let i = 0; i < 6; i++) c.por(new THREE.BoxGeometry(0.056, 0.014, 0.19), i % 2 ? claro : cor, encaixe(px - 0.14 + i * 0.056, py, pz, 0.52), PANO).por(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 10, 1, false, 0, Math.PI), i % 2 ? claro : cor, encaixe(px - 0.14 + i * 0.056, py - 0.048, pz + 0.084, Math.PI / 2, 0, -Math.PI / 2), PANO);
    for (const x of papel ? [-0.36, 0.33] : [-0.3, 0.34]) c.por(new THREE.CylinderGeometry(0.045, 0.034, 0.06, 12), '#d98555', [x, 0.03, D / 2 + 0.14], PANO).por(new THREE.IcosahedronGeometry(0.075, 2), (a, b, d) => (Math.sin(a * 190) + Math.sin(b * 170) + Math.sin(d * 180) > 0.4 ? '#7fd05a' : '#4f9f38'), [x, 0.12, D / 2 + 0.14], PANO);
  }
  // 5: antena de tampinha
  if (nivel >= 5) {
    const [x, y, z] = papel ? [-0.2, 0.63, 0.06] : [-0.27, 0.74, 0.12];
    c.por(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 7), '#8796a6', [x, y + 0.07, z], ACO); tampa(c, '#cfd8e1', encaixe(x, y + 0.17, z, 1.0, -0.4, 0, 1.15), '#f3f6f9'); c.por(new THREE.CylinderGeometry(0.006, 0.006, 0.11, 6), '#5a6675', encaixe(x - 0.03, y + 0.21, z + 0.07, 1.0, -0.4, 0), ACO).por(new THREE.SphereGeometry(0.02, 9, 7), '#e3202c', [x - 0.045, y + 0.235, z + 0.115], VIDRO);
  }
  // 6: estrela no alto
  if (nivel >= 6) {
    const y = papel ? H + CUME + 0.02 : 1.16; c.por(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 7), '#c9a24a', [0, y + 0.07, papel ? 0.2 : 0], ACO);
    for (const s of [0, Math.PI]) c.por(estrela(0.115, 0.022), '#ffcf33', encaixe(0, y + 0.23, papel ? 0.2 : 0, 0, s, 0), [0.2, 0.25]);
  }
  return c.geometria();
}

// ---------- uma casa no lote ----------
export class Casinha extends Construcao {
  private topo: THREE.Mesh | null = null; private extras: THREE.Mesh | null = null; private assento: number;
  constructor(readonly modelo: ModeloDeCasa, nivel: number, lote: number, env: THREE.Texture | null) {
    super('casa', nivel);
    const cor = CORES_DE_CASA[lote % 6], v = tintaDaCidade(env), antiga = modelo === 'papelao' || modelo === 'carretel';
    this.assento = modelo === 'papelao' || modelo === 'carretel' ? TOPO : TELHADO[modelo];
    if (modelo === 'papelao') this.corpo.add(malha(corpoDePapelao(), pele(cor)), malha(guardar(`p${cor}`, () => trecos(cor)), v));
    else if (modelo === 'carretel') { this.topo = malha(guardar(`t${cor}`, () => forminha(cor)), v, 0, TOPO, 0); this.corpo.add(malha(guardar(`c${cor}`, () => corpoDeCarretel(cor)), v), this.topo); }
    else { this.topo = malha(guardar(`t${modelo}${cor}`, () => TAMPO[modelo](cor)), v, 0, TELHADO[modelo], 0); this.corpo.add(malha(guardar(`c${modelo}${cor}`, () => CORPO[modelo](cor)), v), this.topo); }
    if (nivel > 1 && antiga) this.corpo.add((this.extras = malha(guardar(`e${modelo}${Math.min(6, nivel)}${cor}`, () => enfeites(modelo, nivel, cor)), v)));
    this.assinar();
  }
  chamine(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(this.modelo === 'papelao' ? em.set(0.3, H + 0.56, -0.1) : em.set(this.modelo === 'carretel' ? 0 : -0.2, this.assento + 0.5, 0)); }
  /** A caixa cai dobrada e abre; o carretel chega rolando. */
  protected montagem(t: number, j: Jeito): void {
    if (this.extras) this.extras.visible = t > 1.12;
    if (this.modelo === 'papelao') {
      const cai = limitar(t / 0.38, 0, 1); j.y = 3.4 * (1 - cai * cai); j.sy *= trilha(t, 0.38, 0.05, 0.55, 0.05, 0.76, 1.24, 0.92, 0.9, 1.08, 1.05, 1.24, 1); j.sx *= trilha(t, 0.38, 1.05, 0.44, 1.3, 0.55, 1.22, 0.78, 0.88, 0.94, 1.05, 1.2, 1); j.ry = 1.4 * (1 - cai);
    } else if (this.modelo !== 'carretel') {
      // cai inteira e quica; o telhado vem depois, com atraso e com força demais
      const cai = limitar(t / 0.36, 0, 1), q = t > 0.36 ? Math.exp(-(t - 0.36) * 6) * Math.cos((t - 0.36) * 24) : 0, u = limitar((t - 0.82) / 0.26, 0, 1); j.y = 3.4 * (1 - cai * cai); j.ry = 0.9 * (1 - cai); j.sy *= 1 - 0.18 * q; j.sx *= 1 + 0.09 * q;
      this.topo!.position.y = this.assento + 1.7 * (1 - u * u); this.topo!.visible = t > 0.82; if (t > 1.08) j.sy *= 1 - 0.12 * Math.exp(-(t - 1.08) * 9) * Math.cos((t - 1.08) * 28);
    } else {
      // rola de lado, bate no lugar e se endireita
      const v = suave(t / 0.62), k = suave((t - 0.62) / 0.24); j.x = 2.4 * (1 - v); j.rz = (Math.PI / 2) * (1 - k); j.y = 0.385 * (1 - k); j.sy *= trilha(t, 0.84, 1, 0.9, 0.86, 1.02, 1.06, 1.14, 1);
      const u = limitar((t - 0.9) / 0.26, 0, 1); this.topo!.position.y = TOPO + 1.6 * (1 - u * u); this.topo!.visible = t > 0.9;
    }
  }
  protected override viver(): void { if (this.extras) this.extras.visible = true; }
  protected override soltar(tranco: number): void {
    if (this.montando) return;
    const e = suave(this.torta);
    // o telhado do carretel pula com o tranco e fica pendurado quando a casa quebra
    if (this.topo) { this.topo.visible = true; this.topo.position.set(0.12 * e, this.assento - 0.05 * e + 0.22 * tranco * Math.max(0, Math.sin(tranco * 6)), 0.05 * e); this.topo.rotation.z = -0.3 * e; }
    if (this.extras) { this.extras.rotation.z = -0.1 * e; this.extras.position.y = -0.03 * e; }
  }
}

// ---------- lote vazio ----------
const cartaz = (): THREE.CanvasTexture => tela(256, 176, (x) => {
  const R = sorteio(6);
  x.fillStyle = '#fff4dd'; x.fillRect(0, 0, 256, 176); x.strokeStyle = 'rgba(160,120,70,.25)'; x.lineWidth = 2; for (let y = 20; y < 176; y += 22) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
  giz(x, '#d7263d', 9, [[10, 10], [246, 11], [245, 165], [11, 166], [10, 10]], R);
  escritaDeGiz(x, 'VAGO', 128, 50, 66, 210, ['#2f62d9'], 2);
  // o sinal de mais: aqui dá para construir
  for (let i = 0; i < 2; i++) { giz(x, '#2f9a35', 26, [[92, 121], [164, 121]], R); giz(x, '#2f9a35', 26, [[128, 88], [128, 154]], R); }
}, true);
/** Plaquinha de palito de sorvete, igual em todos os lotes vagos. */
export class Plaquinha {
  readonly raiz = grupo(); private corpo = grupo();
  private idade = 99; private nasce = 1;
  constructor(env: THREE.Texture | null, private readonly tam = 1) {
    const pau = malha(guardar('palito', () => new Cola().por(new THREE.CapsuleGeometry(0.036, 0.5, 4, 12), '#e9c893', encaixe(0, 0.2, 0, 0, 0, 0, 1, 1, 0.35), MADEIRA).geometria()), tintaDaCidade(env)), chapa = malha(guardar('chapa', () => caixaPintada(0.52, 0.357, 0.016, 4)), guardar('cartaz', () => [material('#e2c89a', 1), material(0xffffff, 0.95, { map: cartaz() })]), 0, 0.43, 0.022);
    this.corpo.add(pau, chapa); this.corpo.rotation.x = -0.16; pau.raycast = chapa.raycast = () => {};
    // o lote inteiro vale como botão, e não só a chapa
    this.raiz.add(this.corpo, alcance(0.98, 0.62, 0.8, 'placa'));
  }
  pular(): void { this.idade = 0; }
  /** Brota do chão, daqui a `falta` segundos. */
  brotar(falta = 0): void { this.nasce = -falta / 0.3; }
  avancar(dt: number, chama: number): void {
    this.idade += dt; if (this.nasce < 1 && (this.nasce += dt / 0.3) >= 1) this.pular();
    const u = this.idade, k = u < 1 ? Math.exp(-u * 5) : 0, t = this.tam * limitar(this.nasce, 0.001, 1);
    this.corpo.rotation.z = 0.24 * k * Math.sin(u * 22) + 0.05 * chama; this.raiz.scale.set(t * (1 + 0.03 * Math.abs(chama)), t * (1 + 0.07 * Math.abs(chama) - 0.2 * k * Math.cos(u * 26)), t);
  }
}
