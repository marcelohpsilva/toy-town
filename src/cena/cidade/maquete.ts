// A maquete da primeira cidade: uma caixa de papelão com ruas de giz, três abas que caem e viram terreno, e a varanda lá atrás.
import * as THREE from 'three';
import { caminhoEstrela, tela } from '../../nucleo/desenho';
import { TAU, janela, limitar, sorteio, suave, trilha } from '../../nucleo/matematica';
import { arco, giz, mapear, papelao } from '../../nucleo/papelao';
import { ACO, Cola, TINTA, caixaPintada, encaixe, grupo, malha, material, verniz } from '../../nucleo/pecas';
import { lapis } from './retalhos';
import type { Cidade } from '../../regras/cidade';
import { ABAS, PREFEITURA, type AreaId, type Moeda } from '../../regras/precos';
import { CAIXA as C, FAIXA, FILA, LOTE, LOTES, PISO, PORTAO, RAMPA, TRAVESSAS, type Lote } from './planta';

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
  LOTES.filter((l) => l.area === 'caixa').forEach((l, i) => {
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

/** Um lote de uma faixa, riscado numa folha de papelão só dele. `h` corre do fundo para a frente. */
function loteDaFaixa(x: Ctx, w: number, h: number, l: Lote): void {
  const R = sorteio(50 + l.lote * 7 + l.area.length), cor = CORES[l.lote % 6], lateral = l.area !== 'fundos', X = (v: number) => w / 2 + v * PX, Z = (v: number) => h / 2 + v * PX;
  // a ruazinha fica do lado da dobra
  if (lateral) { const a = X(l.lado * -0.6), b = X(l.lado * -0.46); pintarDeGiz(x, '#7d8798', Math.min(a, b), 0, Math.abs(b - a), h, R, 0.62); } else pintarDeGiz(x, '#7d8798', 0, Z(0.44), w, h, R, 0.62);
  const [x0, x1, z0, z1] = lateral ? [Math.min(X(l.lado * -0.43), X(l.lado * 0.55)), Math.max(X(l.lado * -0.43), X(l.lado * 0.55)), Z(-0.53), Z(0.53)] : [w * 0.05, w * 0.95, Z(-0.54), Z(0.41)];
  pintarDeGiz(x, l.lote % 2 ? '#7fc65a' : '#92cf6b', x0, z0, x1 - x0, z1 - z0, R, 0.5);
  giz(x, cor, 9, [[x0, z0], [x1, z0 + 3], [x1 - 2, z1], [x0 + 2, z1 - 2], [x0, z0]], R);
  // cada lote ganha um rabisco no canto: estrela, sol, flor ou caracol
  const cx = X(-l.lado * 0.31), cy = Z(lateral ? -0.36 : -0.38), r = 17, tinta = CORES[(l.lote + 3) % 6];
  if (l.lote === 0) { x.fillStyle = tinta; caminhoEstrela(x, cx, cy, r * 1.35); x.fill(); } else if (l.lote === 1) { giz(x, '#f0a800', 7, arco(cx, cy, r * 0.7), R); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; giz(x, '#f0a800', 5, [[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r * 1.6]], R); } }
  else if (l.lote === 2) florDeGiz(x, cx, cy, r * 0.85, tinta, R); else giz(x, '#fff8e7', 6, Array.from({ length: 26 }, (_, i): [number, number] => { const u = i / 25; return [cx + Math.cos(u * TAU * 2.4) * r * 1.3 * u, cy + Math.sin(u * TAU * 2.4) * r * 1.3 * u]; }), R);
}
/** Os oito lotes da varanda, riscados de giz nas tábuas. */
function chaoDaVaranda(x: Ctx, w: number): void {
  const R = sorteio(77), e = w / (2 * PISO.x);
  LOTES.filter((l) => l.area === 'varanda').forEach((l, i) => {
    const X = (v: number) => (l.x + l.lado * v + PISO.x) * e, Z = (v: number) => (l.z + v - PORTAO.z + PISO.fundo) * e, a = X(-0.6), b = X(0.7), x0 = Math.min(a, b), x1 = Math.max(a, b), z0 = Z(-0.56), z1 = Z(0.54), cor = CORES[i % 6];
    pintarDeGiz(x, i % 2 ? '#fff8e7' : '#ffe9b0', x0, z0, x1 - x0, z1 - z0, R, 0.34);
    giz(x, cor, 7, [[x0, z0], [x1, z0 + 2], [x1 - 2, z1], [x0 + 2, z1 - 2], [x0, z0]], R);
    florDeGiz(x, X(-0.34), Z(-0.36), 9, CORES[(i + 3) % 6], R);
  });
  for (let v = -2.7; v < -0.1; v += 0.3) giz(x, '#fff8e7', 6, [[PISO.x * e, (v + PISO.fundo) * e], [PISO.x * e, (v + 0.14 + PISO.fundo) * e]], R);
}
/** O dinheiro do preço, desenhado: uma engrenagem para a sucata, uma bola de vidro para a bolinha. */
function moedaDeGiz(x: Ctx, moeda: Moeda, cx: number, cy: number, r: number): void {
  if (moeda === 'bolinhas') { const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.12, cx, cy, r); g.addColorStop(0, '#d9f7ff'); g.addColorStop(0.5, '#2f7de1'); g.addColorStop(1, '#123a86'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = '#ffd23c'; x.lineWidth = r * 0.28; x.beginPath(); x.arc(cx, cy, r * 0.53, 0.4, 2.6); x.stroke(); return; }
  x.fillStyle = '#5a6675'; x.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU + 0.1, q = i % 4 < 2 ? r : r * 0.74; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill();
  x.fillStyle = '#dfe7ee'; x.beginPath(); x.arc(cx, cy, r * 0.54, 0, TAU); x.fill(); x.fillStyle = '#5a6675'; x.beginPath(); x.arc(cx, cy, r * 0.24, 0, TAU); x.fill();
}
/** Placa pintada à mão, com o nome da área e o preço. O que ainda não existe ganha a faixa de obra. */
function placaDeObra(x: Ctx, titulo: string, texto: string, moeda: Moeda, emObras: boolean): void {
  const R = sorteio(3);
  x.fillStyle = '#cf9f66'; x.fillRect(0, 0, 400, 200); for (let i = 0; i < 400; i += 6) { x.fillStyle = `rgba(120,76,32,${0.05 + 0.06 * R()})`; x.fillRect(i, 0, 3, 200); }
  escritaDeGiz(x, titulo, 200, 52, 62, 360, ['#fff8e7'], 2);
  const w = Math.min(230, texto.length * 45); moedaDeGiz(x, moeda, 200 - w / 2 - 26, 134, 34); escritaDeGiz(x, texto, 222, 134, 82, 230, ['#d7263d'], 5);
  if (emObras) { x.save(); x.beginPath(); x.rect(0, 176, 400, 24); x.clip(); x.fillStyle = '#ffd23c'; x.fillRect(0, 176, 400, 24); x.fillStyle = '#1b2747'; for (let i = -1; i < 12; i++) { x.beginPath(); x.moveTo(i * 40, 200); x.lineTo(i * 40 + 20, 200); x.lineTo(i * 40 + 44, 176); x.lineTo(i * 40 + 24, 176); x.fill(); } x.restore(); }
}
const numero = (n: number): string => n.toLocaleString('pt-BR');

type AbaId = (typeof ABAS)[number];
/** Abertura de uma aba, em segundos: a parede bate no chão, os lotes estalam um a um e acaba. */
export const ABRE = { bate: 0.62, lotes: 0.82, cada: 0.12, fim: 1.6 } as const;
/** Abertura do portão: o cadeado salta e a folha cai para a frente, por cima dos degraus. */
export const PORTAO_ABRE = { cadeado: 0.25, bate: 0.85, lotes: 1.0, fim: 1.8 } as const;
/** Comprimento da dobra que fica no alto de cada parede, o ângulo dela em repouso e para onde vai o letreiro quando a parede do fundo cai. */
const DOBRA = 0.62, PENDE = 2.6, RECUA = -(FAIXA.larga + 0.03), DEITA = Math.PI / 2;
/** Tempo de uma aba fechada. Aberta há muito tempo é `ABRE.fim`. */
interface Folha { parede: THREE.Group; dobra: THREE.Object3D | null; pisos: THREE.Group; t: number }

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
  private folhas = {} as Record<AbaId, Folha>;
  /** Letreiro, bandeirinhas e giz: andam juntos quando a parede do fundo cai. */
  private painel = grupo(0, C.alto + ABA / 2, C.z0 - C.esp); private estacas: THREE.Mesh;
  private fitas: { m: THREE.Mesh; de: AbaId }[] = [];
  private borda = material('#b27f47', 1);
  private riscos: THREE.Mesh; private cadeado: THREE.Mesh; private naPorta: THREE.Mesh; private noPortao: THREE.Mesh;
  /** Tempo desde que o portão abriu. Negativo: trancado. */
  private aberto = -1;

  constructor(env: THREE.Texture | null) {
    const G = this.grupo, { borda } = this, v = verniz(env);
    const chapa = (l: number, a: number, dentro: THREE.Texture) => {
      const s = new THREE.Shape([[-l / 2, 0], [l / 2, 0], [l / 2, a], [-l / 2, a]].map(([p, q]) => new THREE.Vector2(p, q)));
      const m = new THREE.Mesh(mapear(new THREE.ExtrudeGeometry(s, { depth: C.esp, bevelEnabled: false }), l, a), [kraft(dentro), borda]);
      m.castShadow = m.receiveShadow = true; m.userData.parte = 'papelao';
      return m;
    };
    // chão
    const piso = malha(new THREE.PlaneGeometry(L, P), kraft(papelao(L, P, chao, 5, PX)), 0, C.chao, (C.z0 + C.z1) / 2);
    piso.rotation.x = -Math.PI / 2; piso.castShadow = false; piso.userData.parte = 'papelao'; G.add(piso);
    const base = malha(new THREE.BoxGeometry(L, C.chao - 0.004, P), borda, 0, (C.chao - 0.004) / 2, (C.z0 + C.z1) / 2); base.userData.parte = 'papelao'; G.add(base);
    // paredes: cada uma é uma dobradiça no chão, pelo lado de fora. A chapa nasce de pé, virada para dentro
    const folha = (a: AbaId, x: number, z: number, giro: number, parede: THREE.Mesh, dobra: THREE.Mesh | null): void => {
      const g = grupo(0, 0, 0, parede), eixo = grupo(x, 0, z, g), pisos = grupo(); eixo.rotation.y = giro; pisos.visible = false;
      if (dobra) { dobra.position.set(0, C.alto - 0.01, 0); g.add(dobra); }
      g.userData.aba = a; this.folhas[a] = { parede: g, dobra, pisos, t: -1 }; G.add(eixo, pisos);
    };
    for (const s of [1, -1]) folha(s > 0 ? 'direita' : 'esquerda', s * (C.x + C.esp), (C.z0 + C.z1) / 2, -s * DEITA, chapa(P, C.alto, papelao(P, C.alto, (x, w, h) => lateral(x, w, h, s > 0 ? 1 : 0), 11 + s, PX)), chapa(P - 0.12, DOBRA, papelao(P, DOBRA, undefined, 17 + s, 120)));
    folha('fundos', 0, C.z0 - C.esp, 0, chapa(L + 0.09, C.alto, papelao(L, C.alto, fundo, 13, PX)), chapa(L - 0.16, DOBRA, papelao(L, DOBRA, undefined, 19, 120)));
    // a dobra do fundo fica escondida atrás do letreiro até a parede cair
    this.folhas.fundos.dobra!.visible = false;
    const D = this.painel, letras = chapa(L - 0.16, ABA, this.pintarLetreiro('')); letras.position.set(0, -ABA / 2 - 0.005, 0); letras.rotation.x = -0.16; letras.userData.parte = 'letreiro'; this.placaDoFundo = (letras.material as THREE.MeshStandardMaterial[])[0]; D.add(letras); G.add(D);
    // aba da frente deitada na grama
    const tr = papelao(L, RAMPA.z - C.z1, rampa, 29, PX), r = chapa(L - 0.05, RAMPA.z - C.z1, tr);
    // a textura foi desenhada de cima para baixo: a borda de cima da chapa é a dobra
    r.position.set(0, 0.012, RAMPA.z); r.rotation.x = -Math.PI / 2 + 0.03; G.add(r);
    // fita adesiva nos cantos: rasga quando uma das duas paredes cai
    const fita = new THREE.MeshStandardMaterial({ color: '#e8cf9a', roughness: 0.25, transparent: true, opacity: 0.72 });
    for (const s of [1, -1]) { const t = new Cola().por(new THREE.PlaneGeometry(0.16, 0.34), '#ffffff', encaixe(s * (C.x - 0.07), C.alto - 0.16, C.z0 + 0.004)).por(new THREE.PlaneGeometry(0.16, 0.34), '#ffffff', encaixe(s * (C.x - 0.004), C.alto - 0.16, C.z0 + 0.08, 0, -s * Math.PI / 2)), m = malha(t.geometria(), fita); m.castShadow = false; this.fitas.push({ m, de: s > 0 ? 'direita' : 'esquerda' }); G.add(m); }
    this.toco = malha(new THREE.CapsuleGeometry(0.034, 0.2, 4, 12).rotateZ(-0.7).translate(0.09, 0.09, 0), material('#fff4dd', 0.95), -L / 2, 0, C.esp + 0.1); this.toco.visible = false; D.add(this.toco);
    // varal de bandeirinhas por cima do nome
    const tri = new THREE.Shape([[-0.065, 0], [0.065, 0], [0, -0.13]].map(([a, b]) => new THREE.Vector2(a, b))), n = 21, M = new THREE.Object3D(), cor = new THREE.Color();
    this.bandeiras = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri), material('#ffffff', 0.9, { side: THREE.DoubleSide }), n);
    const pontos: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1), y = -ABA / 2 - 0.02 - 0.09 * Math.abs(Math.sin(u * TAU * 1.5)); M.position.set(misturarX(u), y, C.esp + 0.03); M.rotation.set(0.12, 0, (u - 0.5) * 0.1); M.updateMatrix(); this.bandeiras.setMatrixAt(i, M.matrix); this.bandeiras.setColorAt(i, cor.set(CORES[(i * 5) % 6])); pontos.push(new THREE.Vector3(M.position.x, y, M.position.z)); }
    this.bandeiras.castShadow = true; this.bandeiras.raycast = () => {};
    D.add(this.bandeiras, malha(new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), 60, 0.007, 5), '#fff4dd', undefined, TINTA).geometria(), v));
    // depois que a parede cai, quem segura o letreiro são dois lápis
    const e = new Cola(); for (const s of [1, -1]) lapis(e, [s * 1.45, 0, C.z0 - C.esp + RECUA - 0.03], [s * 1.45, C.alto + ABA * 0.72, C.z0 - C.esp + RECUA - 0.06], s > 0 ? '#ffc629' : '#2f7de1', 0.045);
    this.estacas = malha(e.geometria(), v); this.estacas.visible = false; G.add(this.estacas);
    [this.riscos, this.cadeado, this.naPorta, this.noPortao] = this.montarVaranda(v);
    for (const x of ABAS) this.porAba(x);
  }

  /** Alpendre da casa grande: degraus, tábuas e um portãozinho com cadeado. */
  private montarVaranda(v: THREE.Material): [riscos: THREE.Mesh, cadeado: THREE.Mesh, naPorta: THREE.Mesh, noPortao: THREE.Mesh] {
    const c = new Cola(), G = grupo(PORTAO.x, 0, PORTAO.z), branco = '#fbf6ea', creme = '#efe5cc', tabua = '#c98f5a', parede = -(PISO.fundo + 0.14), cx = (l: number, a: number, p: number, cor: string, x: number, y: number, z: number) => c.por(new THREE.BoxGeometry(l, a, p), cor, [x, y, z], TINTA);
    cx(1.35, 0.17, 0.3, creme, 0, 0.085, 0.36); cx(1.42, 0.035, 0.34, tabua, 0, 0.185, 0.36); cx(1.35, 0.34, 0.26, creme, 0, 0.17, 0.08); cx(1.42, 0.035, 0.32, tabua, 0, 0.355, 0.1);
    for (let i = 0; i * 0.165 < PISO.fundo; i++) cx(2 * PISO.x, 0.05, 0.155, i % 2 ? '#c28752' : tabua, 0, 0.5, -0.12 - i * 0.165);
    for (let x = -3.1; x <= 3.11; x += 0.2) if (Math.abs(x) > 0.7) cx(0.16, 0.46, 0.04, x % 0.4 ? creme : branco, x, 0.23, -0.04);
    // guarda-corpo com vão no meio
    const pilar = (x: number, z: number) => { cx(0.13, 0.82, 0.13, branco, x, 0.9, z); c.por(new THREE.SphereGeometry(0.085, 14, 10), branco, [x, 1.36, z], TINTA); };
    for (const s of [1, -1]) {
      for (const x of [0.66, 1.9, 3.1]) pilar(s * x, -0.12);
      cx(2.5, 0.07, 0.09, branco, s * 1.88, 1.16, -0.12); cx(2.5, 0.055, 0.06, branco, s * 1.88, 0.66, -0.12);
      for (let x = 0.84; x < 3.05; x += 0.19) c.por(new THREE.CylinderGeometry(0.026, 0.034, 0.46, 8), branco, [s * x, 0.91, -0.12], TINTA);
      // dos lados, só o corrimão: as casas ficam à vista
      cx(0.09, 0.07, PISO.fundo - 0.1, branco, s * 3.13, 1.16, -PISO.fundo / 2 - 0.1); pilar(s * 3.13, -PISO.fundo / 2 - 0.1);
    }
    // parede da casa
    for (let i = 0; i < 9; i++) c.por(new THREE.BoxGeometry(2 * PISO.x + 0.2, 0.24, 0.05), i % 2 ? '#8fc3dd' : '#9acbe3', encaixe(0, 0.62 + i * 0.22, parede, 0.09), TINTA);
    cx(1.0, 1.9, 0.08, '#d7263d', 0, 1.48, parede + 0.05); cx(1.14, 2.0, 0.05, branco, 0, 1.5, parede + 0.02); c.por(new THREE.SphereGeometry(0.05, 12, 9), '#f6b73c', [0.36, 1.42, parede + 0.12], ACO);
    const casa = malha(c.geometria(), v); casa.userData.parte = 'varanda'; G.add(casa);
    // os lotes de giz só aparecem com o portão aberto
    const riscos = new THREE.Mesh(new THREE.PlaneGeometry(2 * PISO.x, PISO.fundo), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false })); riscos.rotation.x = -Math.PI / 2; riscos.position.set(0, PISO.y + 0.004, -PISO.fundo / 2); riscos.receiveShadow = true; riscos.visible = false; riscos.userData.parte = 'varanda'; G.add(riscos);
    // portão: ripas, travessa em Z e a placa
    const p = new Cola(), r = (l: number, a: number, x: number, y: number, z: number, g = 0) => p.por(new THREE.BoxGeometry(l, a, 0.035), branco, encaixe(x, y, z, 0, 0, g), TINTA);
    for (let i = 0; i < 7; i++) { const x = 0.09 + i * 0.165; r(0.12, 0.62, x, 0.36, 0); p.por(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 12, 1, false, 0, Math.PI), branco, encaixe(x, 0.67, 0, Math.PI / 2, 0, -Math.PI / 2), TINTA); }
    r(1.12, 0.075, 0.58, 0.18, -0.03); r(1.12, 0.075, 0.58, 0.56, -0.03); r(1.1, 0.07, 0.58, 0.37, -0.03, 0.34);
    const folha = malha(p.geometria(), v); folha.userData.parte = 'portao';
    const placa = (nivel: number, titulo: string, emObras: boolean) => { const q = PREFEITURA[nivel - 1], m = malha(new THREE.PlaneGeometry(0.78, 0.39), material(0xffffff, 0.95, { map: tela(400, 200, (x) => placaDeObra(x, titulo, numero(q.preco), q.moeda, emObras), true) })); m.userData.parte = 'portao'; return m; };
    const noPortao = placa(2, 'VARANDA', false); noPortao.position.set(0.58, 0.44, 0.035); noPortao.rotation.z = -0.035;
    const cad = new Cola().por(new THREE.BoxGeometry(0.13, 0.11, 0.055), '#f6b73c', [0, 0, 0], ACO).por(new THREE.TorusGeometry(0.042, 0.014, 8, 18, Math.PI), '#cfd8e1', [0, 0.055, 0], ACO).por(new THREE.CircleGeometry(0.016, 10), '#3a2418', [0, 0.008, 0.029], TINTA).por(new THREE.BoxGeometry(0.01, 0.03, 0.002), '#3a2418', [0, -0.014, 0.029], TINTA);
    const cadeado = malha(cad.geometria(), v); cadeado.userData.parte = 'portao';
    this.portao.add(folha, noPortao, cadeado); this.portao.position.set(-0.58, 0.53, -0.1);
    // com a varanda aberta, a próxima meta vai para a porta da casa grande
    const naPorta = placa(3, 'CANTEIRO', true); naPorta.position.set(0, 1.12, parede + 0.3); naPorta.rotation.x = -0.42; naPorta.scale.setScalar(1.5); naPorta.visible = false;
    G.add(this.portao, naPorta); this.grupo.add(G);
    this.porPortao(-1, [riscos, cadeado, naPorta, noPortao]);
    return [riscos, cadeado, naPorta, noPortao];
  }

  // ---------- o que já abriu ----------
  /** Põe tudo como a cidade diz, sem cerimônia. */
  ajustar(c: Cidade | null): void {
    for (const a of ABAS) { const f = this.folhas[a], quer = !!c?.areas[a]; if (quer !== f.t >= 0) { f.t = quer ? ABRE.fim : -1; this.porAba(a); } }
    if (!!c?.areas.varanda !== this.aberto >= 0) { this.aberto = c?.areas.varanda ? PORTAO_ABRE.fim : -1; this.porPortao(); }
  }
  /** Uma área nova: a parede cai para fora, ou o portão desaba nos degraus. */
  abrir(area: AreaId): void { if (area === 'varanda') { this.aberto = 0; this.porPortao(); } else if (area in this.folhas) { this.folhas[area as AbaId].t = 0; this.porAba(area as AbaId); } }
  /** Um cutucão na parede que está pronta para cair. */
  balancarAba(a: AbaId): void { const f = this.folhas[a]; if (f.t < 0) f.parede.userData.tranco = 0; }

  private pisar(a: AbaId): void {
    const f = this.folhas[a];
    if (f.pisos.children.length) return;
    for (const l of LOTES.filter((x) => x.area === a)) {
      const larg = a === 'fundos' ? (l.lote < 2 ? 1.15 : FAIXA.fundos - 1.15) : FAIXA.larga, fundo = a === 'fundos' ? FAIXA.larga : 1.15, x = a === 'fundos' ? Math.sign(l.x) * (l.lote < 2 ? 1.15 / 2 : (1.15 + FAIXA.fundos) / 2) : l.x;
      const topo = kraft(papelao(larg, fundo, (c, w, h) => { c.save(); c.translate((l.x - x) * PX, 0); loteDaFaixa(c, w, h, l); c.restore(); }, 60 + l.lote, PX)), m = malha(caixaPintada(larg - 0.012, 0.03, fundo - 0.012, 2), [this.borda, topo], x, FAIXA.chao - 0.015, l.z);
      m.castShadow = false; m.userData.parte = 'papelao'; f.pisos.add(m);
    }
  }
  private porAba(a: AbaId): void {
    const f = this.folhas[a], t = f.t, d = f.dobra!, abre = t >= 0;
    // hesita, cai e quica uma vez
    const cai = limitar((t - 0.14) / (ABRE.bate - 0.14), 0, 1), v = t - ABRE.bate, quica = v > 0 ? 0.13 * Math.exp(-v * 8) * Math.abs(Math.sin(v * 15)) : 0, teta = abre ? DEITA * cai * cai - 0.07 * janela(t, 0, 0.16, 0.07) - quica : 0;
    // a ponta da dobra arrasta no chão enquanto a parede desce
    const fi = teta > DEITA - 0.001 ? DEITA : Math.min(PENDE, Math.acos(limitar((-C.alto * Math.cos(teta)) / DOBRA, -1, 1)));
    f.parede.rotation.x = -teta; d.rotation.x = teta - fi; f.parede.position.y = -0.012 * cai;
    f.pisos.visible = t > ABRE.lotes; if (abre) this.pisar(a);
    f.pisos.children.forEach((m, i) => { const u = (t - ABRE.lotes - i * ABRE.cada) / 0.3; m.visible = u > 0; const s = trilha(u, 0, 0.2, 0.55, 1.08, 1, 1); m.scale.set(s, 1, s); });
    if (a === 'fundos') {
      // o letreiro dá uma pirueta e finca o pé na beira do terreno novo
      const u = limitar((t - 0.16) / 0.78, 0, 1), k = suave(u), p = t - 0.94, q = p > 0 ? Math.exp(-p * 7) * Math.sin(p * 30) * 0.12 : 0;
      this.painel.position.set(0, C.alto + ABA / 2 + 1.15 * Math.sin(Math.PI * u), C.z0 - C.esp + RECUA * k); this.painel.rotation.x = -TAU * k + q; d.visible = abre; this.estacas.visible = u >= 1;
    }
    for (const x of this.fitas) x.m.visible = this.folhas.fundos.t < 0 && this.folhas[x.de].t < 0;
  }
  private porPortao(t = this.aberto, [riscos, cadeado, naPorta, noPortao] = [this.riscos, this.cadeado, this.naPorta, this.noPortao]): void {
    const abre = t >= 0, u = limitar((t - PORTAO_ABRE.cadeado) / (PORTAO_ABRE.bate - PORTAO_ABRE.cadeado), 0, 1), v = t - PORTAO_ABRE.bate, w = limitar(t / 0.7, 0, 1);
    this.portao.rotation.set(2.0 * u * u - (v > 0 ? 0.16 * Math.exp(-v * 7) * Math.abs(Math.sin(v * 14)) : 0), 0, 0); this.portao.position.x = -0.58;
    // o cadeado salta girando e some na grama
    cadeado.visible = !abre || t < 0.7; cadeado.position.set(1.13 + 0.8 * w, 0.4 + (abre ? 2.2 * w - 3.2 * w * w : 0), 0.05 + 1.1 * w); cadeado.rotation.set(9 * w, 0, 7 * w);
    noPortao.visible = !abre || t < PORTAO_ABRE.bate + 0.1; naPorta.visible = riscos.visible = t > PORTAO_ABRE.lotes;
    if (riscos.visible) { const m = riscos.material as THREE.MeshStandardMaterial; m.map ??= tela(1024, Math.round((1024 * PISO.fundo) / (2 * PISO.x)), chaoDaVaranda); m.opacity = suave((t - PORTAO_ABRE.lotes) / 0.6); const k = trilha(t - PORTAO_ABRE.lotes, 0, 0.2, 0.3, 1.65, 0.45, 1.5); naPorta.scale.setScalar(k); }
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
    this.toco.position.x += (this.toco.userData.x + 0.05 * Math.sin(e.t * 47) - this.toco.position.x) * (1 - Math.exp(-dt * 34)); this.toco.position.y = ABA * (0.02 + 0.3 * Math.sin(e.t * 61));
    if (e.t > n * LETRA + 0.05) { this.escrita = null; this.toco.visible = false; }
  }
  /** Alguém tentou abrir o portão trancado. */
  sacudirPortao(): void { this.tranco = 0; }
  avancar(dt: number, t: number): void {
    if (this.escrita) this.correrGiz(dt);
    this.tranco += dt;
    for (const a of ABAS) {
      const f = this.folhas[a], g = f.parede;
      if (f.t >= 0 && f.t < ABRE.fim) { f.t = Math.min(ABRE.fim, f.t + dt); this.porAba(a); }
      if (f.t < 0 && g.userData.tranco !== undefined) { const u = (g.userData.tranco += dt), k = Math.exp(-u * 5) * Math.sin(u * 30) * 0.09; g.rotation.x = -Math.abs(k); if (u > 1) { g.userData.tranco = undefined; g.rotation.x = 0; } }
    }
    const k = this.tranco < 1.2 ? Math.exp(-this.tranco * 4) * Math.sin(this.tranco * 38) : 0;
    if (this.aberto < 0) { this.portao.rotation.y = 0.035 * k; this.portao.position.x = -0.58 + 0.018 * k; }
    else { if (this.aberto < PORTAO_ABRE.fim) { this.aberto = Math.min(PORTAO_ABRE.fim, this.aberto + dt); this.porPortao(); } this.naPorta.rotation.z = 0.06 * k; }
    this.bandeiras.position.y = 0.006 * Math.sin(t * 1.7);
  }
}
const kraft = (map: THREE.Texture): THREE.MeshStandardMaterial => material(0xffffff, 0.95, { map });
const misturarX = (u: number): number => -1.86 + 3.72 * u;
export const estrelaDeGiz = (x: Ctx, cx: number, cy: number, r: number, cor: string): void => { x.fillStyle = cor; caminhoEstrela(x, cx, cy, r); x.fill(); };
