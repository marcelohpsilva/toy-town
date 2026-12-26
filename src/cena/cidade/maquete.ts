// A maquete da primeira cidade: uma caixa de papelão aberta, com ruas de giz no fundo, e a varanda trancada lá atrás.
import * as THREE from 'three';
import { caminhoEstrela, tela } from '../../nucleo/desenho';
import { TAU, sorteio } from '../../nucleo/matematica';
import { arco, giz, mapear, papelao } from '../../nucleo/papelao';
import { ACO, Cola, TINTA, encaixe, grupo, malha, material, verniz } from '../../nucleo/pecas';
import { CAIXA as C, FILA, LOTE, LOTES, PORTAO, RAMPA, TRAVESSAS } from './planta';

/** Altura da aba que faz de letreiro. */
export const ABA = 0.5;
const L = C.x * 2, P = C.z1 - C.z0, PX = 250, CORES = ['#d7263d', '#2f62d9', '#2f9a35', '#f0a800', '#8a4be0', '#ee6a1f'];
type Ctx = CanvasRenderingContext2D;

/** Texto grosso de giz de cera: cada letra torta, com falhas por onde aparece o papelão. `ate` diz quantas letras já foram escritas. Devolve onde a última delas ficou. */
export function escritaDeGiz(x: Ctx, texto: string, cx: number, cy: number, corpo: number, largura: number, cores = CORES, semente = 4, ate = Infinity): number {
  const c = document.createElement('canvas'), R = sorteio(semente + texto.length * 7), y = c.getContext('2d')!;
  c.width = x.canvas.width; c.height = Math.ceil(corpo * 1.7);
  y.font = `400 ${corpo}px "Lilita One","Arial Black",sans-serif`; y.textBaseline = 'middle'; y.lineJoin = 'round';
  const letras = [...texto], w = letras.map((l) => y.measureText(l).width + corpo * 0.045), total = w.reduce((s, v) => s + v, 0), k = Math.min(1, largura / total);
  let u = cx - (total * k) / 2, onde = u;
  letras.forEach((l, i) => {
    if (i < ate) onde = u + (w[i] * k) / 2;
    y.save(); y.translate(u + (w[i] * k) / 2, c.height / 2 + (R() - 0.5) * corpo * 0.07); y.rotate((R() - 0.5) * 0.13); y.scale(k, Math.min(1, k * 1.25)); y.textAlign = 'center';
    y.fillStyle = y.strokeStyle = cores[i % cores.length]; y.lineWidth = corpo * 0.035; if (i < ate) { y.fillText(l, 0, 0); y.strokeText(l, 0, 0); } y.restore();
    u += w[i] * k;
  });
  y.globalCompositeOperation = 'destination-out'; y.lineCap = 'round';
  for (let i = 0; i < (total * k) / 3.2; i++) { y.globalAlpha = 0.16 + 0.42 * R(); y.lineWidth = 0.7 + 1.7 * R(); const a = cx - (total * k) / 2 + R() * total * k, b = c.height * (0.1 + 0.8 * R()), t = corpo * (0.12 + 0.3 * R()); y.beginPath(); y.moveTo(a, b); y.lineTo(a + t, b - t * (0.55 + 0.3 * R())); y.stroke(); }
  x.drawImage(c, 0, cy - c.height / 2);
  return onde;
}
/** Preenche uma área com rabiscos de giz, como criança pintando dentro da linha. */
function pintarDeGiz(x: Ctx, cor: string, x0: number, y0: number, w: number, h: number, R: () => number, forca = 0.5): void {
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.strokeStyle = cor; x.lineCap = 'round';
  for (let u = -h; u < w; u += 9) { x.globalAlpha = forca * (0.45 + 0.55 * R()); x.lineWidth = 5 + 5 * R(); x.beginPath(); x.moveTo(x0 + u + R() * 5, y0 + h); x.lineTo(x0 + u + h * 0.8 + R() * 5, y0); x.stroke(); }
  x.restore();
}
const florDeGiz = (x: Ctx, cx: number, cy: number, r: number, cor: string, R: () => number) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; giz(x, cor, r * 0.75, arco(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.4, 0, TAU, 8), R); } x.fillStyle = '#ffd23c'; x.beginPath(); x.arc(cx, cy, r * 0.55, 0, TAU); x.fill(); };

/** O chão: seis lotes riscados, uma rua com faixa e o que sobrou da caixa de giz. */
function chao(x: Ctx, w: number, h: number): void {
  const R = sorteio(21), X = (v: number) => (v + C.x) * PX, Z = (v: number) => (v - C.z0) * PX;
  // rua principal e travessas
  pintarDeGiz(x, '#7d8798', X(-0.21), 0, 0.42 * PX, h, R, 0.75);
  for (const z of TRAVESSAS) pintarDeGiz(x, '#7d8798', 0, Z(z - 0.13), w, 0.26 * PX, R, 0.62);
  for (let z = C.z0 + 0.12; z < C.z1; z += 0.36) giz(x, '#fff8e7', 9, [[X(0), Z(z)], [X(0), Z(z + 0.17)]], R);
  for (const s of [-1, 1]) for (const [a, b] of [[C.z0, TRAVESSAS[1] - 0.15], [TRAVESSAS[1] + 0.15, TRAVESSAS[0] - 0.15], [TRAVESSAS[0] + 0.15, C.z1]]) giz(x, '#fff8e7', 6, [[X(s * 0.22), Z(a + 0.06)], [X(s * 0.22), Z(b - 0.05)]], R);
  LOTES.forEach((l, i) => {
    const cor = CORES[i], a = X(l.lado * LOTE.perto), b = X(l.lado * LOTE.longe), t = Z(l.z - LOTE.tras), d = Z(l.z + LOTE.frente), e = Math.min(a, b), g = Math.abs(b - a);
    pintarDeGiz(x, i % 2 ? '#7fc65a' : '#92cf6b', e, t, g, d - t, R, 0.5);
    giz(x, cor, 9, [[e, t], [e + g, t + 3], [e + g - 2, d], [e + 2, d - 2], [e, t]], R);
    escritaDeGiz(x, String(i + 1), X(l.x + l.lado * 0.68), Z(l.z + 0.44), 62, 90, ['#fff8e7'], 30 + i);
    florDeGiz(x, X(l.x - l.lado * 0.05), Z(l.z + 0.5), 13, CORES[(i + 3) % 6], R);
  });
  // faixa de pedestres na entrada e um caminho de pegadas de urso
  for (let i = 0; i < 5; i++) giz(x, '#fff8e7', 15, [[X(-0.15 + i * 0.075), Z(C.z1 - 0.22)], [X(-0.15 + i * 0.075), Z(C.z1 - 0.03)]], R);
}
/** Parede do fundo: céu, sol e morros. */
function fundo(x: Ctx, w: number, h: number): void {
  const R = sorteio(9);
  pintarDeGiz(x, '#7cc7ee', 0, 0, w, h * 0.72, R, 0.42);
  for (const [cx, r, cor] of [[0.12, 0.62, '#5fb14a'], [0.42, 0.5, '#7fc65a'], [0.74, 0.66, '#5fb14a'], [1, 0.45, '#7fc65a']] as const) { x.save(); x.beginPath(); x.ellipse(w * cx, h * 1.12, w * 0.24, h * r, 0, 0, TAU); x.clip(); pintarDeGiz(x, cor, 0, 0, w, h, R, 0.85); x.restore(); }
  const sx = w * 0.955, sy = h * 0.22; x.fillStyle = 'rgba(255,205,60,.9)'; x.beginPath(); x.arc(sx, sy, 21, 0, TAU); x.fill(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; giz(x, '#f0a800', 6, [[sx + Math.cos(a) * 28, sy + Math.sin(a) * 28], [sx + Math.cos(a) * 42, sy + Math.sin(a) * 42]], R); }
}
/** A aba do fundo, em pé: o letreiro da cidade. */
function letreiro(x: Ctx, w: number, h: number, nome: string): void {
  const R = sorteio(12), b = h * 0.085;
  giz(x, '#fff8e7', 9, [[b, b], [w - b, b + 2], [w - b, h - b], [b, h - b - 2], [b, b]], R);
  for (const [cx, cor] of [[b * 2.6, '#f0a800'], [w - b * 2.6, '#f0a800']] as const) { x.fillStyle = cor; caminhoEstrela(x, cx, h / 2, h * 0.17); x.fill(); }
  if (nome) nomeNaAba(x, w, h, nome);
}
const nomeNaAba = (x: Ctx, w: number, h: number, nome: string, ate?: number): number => escritaDeGiz(x, nome.toUpperCase(), w / 2, h * 0.52, h * 0.72, w * 0.8, ['#d7263d', '#2f62d9', '#fff8e7', '#7a3fc6', '#ffcb2e', '#2f9a35'], 8, ate);
/** Segundos por letra, quando alguém escreve o nome na hora. */
const LETRA = 0.095;
function lateral(x: Ctx, w: number, h: number, vira: number): void {
  const R = sorteio(15 + vira);
  pintarDeGiz(x, '#7cc7ee', 0, 0, w, h * 0.66, R, 0.34);
  for (const [u, v, r] of [[0.16, 0.34, 22], [0.5, 0.22, 26], [0.83, 0.4, 20]]) { const cx = (vira ? 1 - u : u) * w, cy = v * h; x.fillStyle = 'rgba(255,255,255,.82)'; for (const [a, b, k] of [[0, 0, 1], [-1, 0.25, 0.72], [1.05, 0.2, 0.78], [0.45, -0.4, 0.7]]) { x.beginPath(); x.arc(cx + a * r, cy + b * r, r * k, 0, TAU); x.fill(); } }
  for (const [u, v] of [[0.32, 0.22], [0.37, 0.32], [0.68, 0.16]]) giz(x, '#1b2747', 4, [[u * w - 13, v * h - 7], [u * w, v * h], [u * w + 13, v * h - 7]], R);
  pintarDeGiz(x, '#7fc65a', 0, h * 0.82, w, h * 0.2, R, 0.75);
}
/** Aba da frente: tapete de entrada de um lado, sala de espera da oficina do outro. */
function rampa(x: Ctx, _w: number, h: number): void {
  const R = sorteio(33), X = (v: number) => (v + C.x) * PX;
  for (const [a, b] of [[-0.02, 0.2], [0.02, 0.56]]) giz(x, '#fff8e7', 10, [[X(a - 0.09), h * (b + 0.16)], [X(a), h * b], [X(a + 0.09), h * (b + 0.16)]], R);
  FILA.forEach((f, i) => { const cx = X(f.x), cy = (f.z - C.z1) * PX; pintarRoda(x, cx, cy, 58, ['#ff8f6b', '#ffd23c', '#7cc7ee'][i], R); giz(x, ['#d7263d', '#f0a800', '#2f62d9'][i], 8, arco(cx, cy, 58, 0, TAU, 26), R); });
  escritaDeGiz(x, 'OFICINA', X(1.12), h * 0.87, 38, 330, ['#1b2747'], 6);
}
function pintarRoda(x: Ctx, cx: number, cy: number, r: number, cor: string, R: () => number): void { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip(); pintarDeGiz(x, cor, cx - r, cy - r, 2 * r, 2 * r, R, 0.7); x.restore(); }

export class Maquete {
  readonly grupo = grupo();
  /** O portão balança quando alguém tenta abrir. */
  readonly portao = grupo();
  private tranco = 9;
  private placaDoFundo: THREE.MeshStandardMaterial;
  private nome = '';
  /** O nome sendo escrito agora: a aba ainda lisa, o tempo e quantas letras já saíram. */
  private escrita: { lisa: HTMLCanvasElement; t: number; letras: number } | null = null;
  private toco: THREE.Mesh;
  private bandeiras: THREE.InstancedMesh;

  constructor(env: THREE.Texture | null) {
    const G = this.grupo, borda = material('#b27f47', 1), kraft = (map: THREE.Texture) => material(0xffffff, 0.95, { map }), v = verniz(env);
    const chapa = (l: number, a: number, dentro: THREE.Texture, forma?: THREE.Shape) => {
      const s = forma ?? new THREE.Shape([[-l / 2, 0], [l / 2, 0], [l / 2, a], [-l / 2, a]].map(([p, q]) => new THREE.Vector2(p, q)));
      const m = new THREE.Mesh(mapear(new THREE.ExtrudeGeometry(s, { depth: C.esp, bevelEnabled: false }), l, a), [kraft(dentro), borda]);
      m.castShadow = m.receiveShadow = true; m.userData.parte = 'papelao';
      return m;
    };
    // chão
    const piso = malha(new THREE.PlaneGeometry(L, P), kraft(papelao(L, P, chao, 5, PX)), 0, C.chao, (C.z0 + C.z1) / 2);
    piso.rotation.x = -Math.PI / 2; piso.castShadow = false; piso.userData.parte = 'papelao'; G.add(piso);
    const base = malha(new THREE.BoxGeometry(L, C.chao - 0.004, P), borda, 0, (C.chao - 0.004) / 2, (C.z0 + C.z1) / 2); base.userData.parte = 'papelao'; G.add(base);
    // paredes: a chapa nasce de pé, virada para +Z
    const atras = chapa(L + 0.09, C.alto, papelao(L, C.alto, fundo, 13, PX)); atras.position.set(0, 0, C.z0 - C.esp); G.add(atras);
    for (const s of [1, -1]) {
      const t = papelao(P, C.alto, (x, w, h) => lateral(x, w, h, s > 0 ? 1 : 0), 11 + s, PX), m = chapa(P, C.alto, t);
      m.position.set(s * (C.x + C.esp), 0, (C.z0 + C.z1) / 2); m.rotation.y = -s * Math.PI / 2; G.add(m);
      // aba lateral, caída para fora
      const aba = chapa(P - 0.12, 0.62, papelao(P, 0.62, undefined, 17 + s, 120)); aba.position.set(s * (C.x + C.esp * 0.5), C.alto - 0.01, (C.z0 + C.z1) / 2); aba.rotation.set(0, -s * Math.PI / 2, 0); aba.rotateX(-2.15); G.add(aba);
    }
    const abaTras = chapa(L - 0.16, ABA, this.pintarLetreiro('')); abaTras.position.set(0, C.alto - 0.005, C.z0 - C.esp); abaTras.rotation.x = -0.16; abaTras.userData.parte = 'letreiro'; this.placaDoFundo = (abaTras.material as THREE.MeshStandardMaterial[])[0]; G.add(abaTras);
    // aba da frente deitada na grama
    const tr = papelao(L, RAMPA.z - C.z1, rampa, 29, PX), r = chapa(L - 0.05, RAMPA.z - C.z1, tr);
    // a textura foi desenhada de cima para baixo: a borda de cima da chapa é a dobra
    r.position.set(0, 0.012, RAMPA.z); r.rotation.x = -Math.PI / 2 + 0.03; G.add(r);
    // fita adesiva nos cantos
    const fita = new THREE.MeshStandardMaterial({ color: '#e8cf9a', roughness: 0.25, transparent: true, opacity: 0.72 }), tira = new Cola();
    for (const s of [1, -1]) { tira.por(new THREE.PlaneGeometry(0.16, 0.34), '#ffffff', encaixe(s * (C.x - 0.07), C.alto - 0.16, C.z0 + 0.004)); tira.por(new THREE.PlaneGeometry(0.16, 0.34), '#ffffff', encaixe(s * (C.x - 0.004), C.alto - 0.16, C.z0 + 0.08, 0, -s * Math.PI / 2)); }
    const fm = malha(tira.geometria(), fita); fm.castShadow = false; G.add(fm);
    this.toco = malha(new THREE.CapsuleGeometry(0.034, 0.2, 4, 12).rotateZ(-0.7).translate(0.09, 0.09, 0), material('#fff4dd', 0.95), -L / 2, C.alto + ABA / 2, C.z0 + 0.1); this.toco.visible = false; G.add(this.toco);
    // varal de bandeirinhas por cima do nome
    const tri = new THREE.Shape([[-0.065, 0], [0.065, 0], [0, -0.13]].map(([a, b]) => new THREE.Vector2(a, b))), n = 21, M = new THREE.Object3D(), cor = new THREE.Color();
    this.bandeiras = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri), material('#ffffff', 0.9, { side: THREE.DoubleSide }), n);
    const pontos: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1), y = C.alto - 0.02 - 0.09 * Math.abs(Math.sin(u * TAU * 1.5)); M.position.set(misturarX(u), y, C.z0 + 0.03); M.rotation.set(0.12, 0, (u - 0.5) * 0.1); M.updateMatrix(); this.bandeiras.setMatrixAt(i, M.matrix); this.bandeiras.setColorAt(i, cor.set(CORES[(i * 5) % 6])); pontos.push(new THREE.Vector3(M.position.x, y, M.position.z)); }
    this.bandeiras.castShadow = true; this.bandeiras.raycast = () => {};
    const palitos = new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), 60, 0.007, 5), '#fff4dd', undefined, TINTA);
    G.add(this.bandeiras, malha(palitos.geometria(), v));
    this.montarVaranda(v);
  }

  /** Alpendre da casa grande: degraus, tábuas e um portãozinho com cadeado. */
  private montarVaranda(v: THREE.Material): void {
    const c = new Cola(), G = grupo(PORTAO.x, 0, PORTAO.z), branco = '#fbf6ea', creme = '#efe5cc', tabua = '#c98f5a', cx = (l: number, a: number, p: number, cor: string, x: number, y: number, z: number) => c.por(new THREE.BoxGeometry(l, a, p), cor, [x, y, z], TINTA);
    cx(1.35, 0.17, 0.3, creme, 0, 0.085, 0.36); cx(1.42, 0.035, 0.34, tabua, 0, 0.185, 0.36); cx(1.35, 0.34, 0.26, creme, 0, 0.17, 0.08); cx(1.42, 0.035, 0.32, tabua, 0, 0.355, 0.1);
    for (let i = 0; i < 9; i++) cx(6.4, 0.05, 0.155, i % 2 ? '#c28752' : tabua, 0, 0.5, -0.12 - i * 0.165);
    for (let x = -3.1; x <= 3.11; x += 0.2) if (Math.abs(x) > 0.7) cx(0.16, 0.46, 0.04, x % 0.4 ? creme : branco, x, 0.23, -0.04);
    // guarda-corpo com vão no meio
    for (const s of [1, -1]) {
      for (const x of [0.66, 1.9, 3.1]) { cx(0.13, 0.82, 0.13, branco, s * x, 0.9, -0.12); c.por(new THREE.SphereGeometry(0.085, 14, 10), branco, [s * x, 1.36, -0.12], TINTA); }
      cx(2.5, 0.07, 0.09, branco, s * 1.88, 1.16, -0.12); cx(2.5, 0.055, 0.06, branco, s * 1.88, 0.66, -0.12);
      for (let x = 0.84; x < 3.05; x += 0.19) c.por(new THREE.CylinderGeometry(0.026, 0.034, 0.46, 8), branco, [s * x, 0.91, -0.12], TINTA);
    }
    // parede da casa
    for (let i = 0; i < 9; i++) c.por(new THREE.BoxGeometry(6.6, 0.24, 0.05), i % 2 ? '#8fc3dd' : '#9acbe3', encaixe(0, 0.62 + i * 0.22, -1.62, 0.09), TINTA);
    cx(1.0, 1.9, 0.08, '#d7263d', 0, 1.48, -1.57); cx(1.14, 2.0, 0.05, branco, 0, 1.5, -1.6); c.por(new THREE.SphereGeometry(0.05, 12, 9), '#f6b73c', [0.36, 1.42, -1.5], ACO); cx(0.95, 0.02, 0.4, '#8a5a34', 0, 0.535, -1.25);
    const casa = malha(c.geometria(), v); casa.userData.parte = 'varanda'; G.add(casa);
    // portão: ripas, travessa em Z e a placa
    const p = new Cola(), r = (l: number, a: number, x: number, y: number, z: number, g = 0) => p.por(new THREE.BoxGeometry(l, a, 0.035), branco, encaixe(x, y, z, 0, 0, g), TINTA);
    for (let i = 0; i < 7; i++) { const x = 0.09 + i * 0.165; r(0.12, 0.62, x, 0.36, 0); p.por(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 12, 1, false, 0, Math.PI), branco, encaixe(x, 0.67, 0, Math.PI / 2, 0, -Math.PI / 2), TINTA); }
    r(1.12, 0.075, 0.58, 0.18, -0.03); r(1.12, 0.075, 0.58, 0.56, -0.03); r(1.1, 0.07, 0.58, 0.37, -0.03, 0.34);
    const folha = malha(p.geometria(), v); folha.userData.parte = 'portao';
    const placa = malha(new THREE.PlaneGeometry(0.78, 0.39), material(0xffffff, 0.95, { map: this.placa() }), 0.58, 0.44, 0.035); placa.rotation.z = -0.035; placa.userData.parte = 'portao';
    const cad = new Cola().por(new THREE.BoxGeometry(0.13, 0.11, 0.055), '#f6b73c', [0, 0, 0], ACO).por(new THREE.TorusGeometry(0.042, 0.014, 8, 18, Math.PI), '#cfd8e1', [0, 0.055, 0], ACO).por(new THREE.CircleGeometry(0.016, 10), '#3a2418', [0, 0.008, 0.029], TINTA).por(new THREE.BoxGeometry(0.01, 0.03, 0.002), '#3a2418', [0, -0.014, 0.029], TINTA);
    const cadeado = malha(cad.geometria(), v, 1.13, 0.4, 0.05); cadeado.userData.parte = 'portao';
    this.portao.add(folha, placa, cadeado); this.portao.position.set(-0.58, 0.53, -0.1);
    G.add(this.portao); this.grupo.add(G);
  }
  private quadro: { x: Ctx; t: THREE.CanvasTexture } | null = null;
  private placa(): THREE.CanvasTexture { const t = tela(400, 200, (x) => { this.quadro ??= { x, t: null as unknown as THREE.CanvasTexture }; this.desenharPlaca(x); }, true); this.quadro!.t = t; return t; }
  private textoDaPlaca = '1.500';
  /** Muda o que está escrito no portão. */
  escreverPlaca(t: string): void { if (t === this.textoDaPlaca || !this.quadro) return; this.textoDaPlaca = t; this.desenharPlaca(this.quadro.x); this.quadro.t.needsUpdate = true; }
  private desenharPlaca(x: Ctx): void {
    const R = sorteio(3);
    x.fillStyle = '#cf9f66'; x.fillRect(0, 0, 400, 200); for (let i = 0; i < 400; i += 6) { x.fillStyle = `rgba(120,76,32,${0.05 + 0.06 * R()})`; x.fillRect(i, 0, 3, 200); }
    escritaDeGiz(x, 'VARANDA', 200, 52, 62, 360, ['#fff8e7'], 2);
    const numero = /\d/.test(this.textoDaPlaca);
    if (numero) { const g = x.createRadialGradient(76, 128, 4, 86, 138, 34); g.addColorStop(0, '#d9f7ff'); g.addColorStop(0.5, '#2f7de1'); g.addColorStop(1, '#123a86'); x.fillStyle = g; x.beginPath(); x.arc(86, 138, 32, 0, TAU); x.fill(); x.strokeStyle = '#ffd23c'; x.lineWidth = 9; x.beginPath(); x.arc(86, 138, 17, 0.4, 2.6); x.stroke(); }
    escritaDeGiz(x, this.textoDaPlaca, numero ? 232 : 200, 138, 82, numero ? 230 : 370, ['#d7263d'], 5);
  }

  private pintarLetreiro(nome: string): THREE.CanvasTexture { this.nome = nome; return papelao(L, ABA, (x, w, h) => letreiro(x, w, h, this.nome), 23, 330); }
  /** Escreve o nome da cidade na aba do fundo. */
  batizar(nome: string): void {
    if (nome === this.nome) return;
    this.escrita = null; this.toco.visible = false;
    this.placaDoFundo.map?.dispose();
    this.placaDoFundo.map = this.pintarLetreiro(nome); this.placaDoFundo.needsUpdate = true;
  }
  /** Um giz escreve o nome na hora, letra por letra. Devolve quantos segundos leva. */
  escrever(nome: string): number {
    this.batizar(''); this.nome = nome;
    const c = this.placaDoFundo.map!.image as HTMLCanvasElement, lisa = document.createElement('canvas'); lisa.width = c.width; lisa.height = c.height; lisa.getContext('2d')!.drawImage(c, 0, 0);
    this.escrita = { lisa, t: 0, letras: 0 };
    return [...nome].length * LETRA;
  }
  private correrGiz(dt: number): void {
    const e = this.escrita!, n = [...this.nome].length, mapa = this.placaDoFundo.map!, c = mapa.image as HTMLCanvasElement;
    e.t += dt;
    const k = Math.min(n, 1 + Math.floor(e.t / LETRA));
    if (k > e.letras) { e.letras = k; const x = c.getContext('2d')!; x.drawImage(e.lisa, 0, 0); this.toco.userData.x = (nomeNaAba(x, c.width, c.height, this.nome, k) / c.width - 0.5) * L; mapa.needsUpdate = true; this.toco.visible = true; }
    this.toco.position.x += (this.toco.userData.x + 0.05 * Math.sin(e.t * 47) - this.toco.position.x) * (1 - Math.exp(-dt * 34)); this.toco.position.y = C.alto + ABA * (0.52 + 0.3 * Math.sin(e.t * 61));
    if (e.t > n * LETRA + 0.05) { this.escrita = null; this.toco.visible = false; }
  }
  /** Alguém tentou abrir o portão trancado. */
  sacudirPortao(): void { this.tranco = 0; }
  avancar(dt: number, t: number): void {
    if (this.escrita) this.correrGiz(dt);
    this.tranco += dt;
    const k = this.tranco < 1.2 ? Math.exp(-this.tranco * 4) * Math.sin(this.tranco * 38) : 0;
    this.portao.rotation.y = 0.035 * k; this.portao.position.x = -0.58 + 0.018 * k;
    this.bandeiras.position.y = 0.006 * Math.sin(t * 1.7);
  }
}
const misturarX = (u: number): number => -1.86 + 3.72 * u;
export const estrelaDeGiz = (x: Ctx, cx: number, cy: number, r: number, cor: string): void => { x.fillStyle = cor; caminhoEstrela(x, cx, cy, r); x.fill(); };
