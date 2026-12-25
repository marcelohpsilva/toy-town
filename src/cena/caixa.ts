// A caixa de papelão: a primeira casa da cidade. Quem montou não reparou que ela está de cabeça para baixo.
import * as THREE from 'three';
import { tela } from '../nucleo/desenho';
import { TAU, limitar, sorteio } from '../nucleo/matematica';
import { grupo, malha, material } from '../nucleo/pecas';

const L = 1.9, A = 1.08, P = 1.2, E = 0.035;
/** Porta recortada na frente: posição do meio, largura e altura. */
const PORTA = { x: 0.32, l: 0.6, a: 0.8 };
const PX = 460;

/** Papelão: fibras, ondas de dentro aparecendo e amassados. */
function papelao(l: number, a: number, desenhar?: (x: CanvasRenderingContext2D, w: number, h: number) => void, semente = 3): THREE.CanvasTexture {
  const w = Math.round(l * PX), h = Math.round(a * PX);
  const t = tela(w, h, (x) => {
    const R = sorteio(semente);
    x.fillStyle = '#cf9f66'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 7) { x.fillStyle = `rgba(120,76,32,${0.03 + 0.035 * R()})`; x.fillRect(i, 0, 3, h); }
    for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,228,184,.14)' : 'rgba(110,68,28,.13)'; x.fillRect(R() * w, R() * h, 6 + 26 * R(), 1.4); }
    for (let i = 0; i < 7; i++) { const gx = R() * w, gy = R() * h, r = 40 + 90 * R(), g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, 'rgba(104,62,24,.13)'); g.addColorStop(1, 'rgba(104,62,24,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    desenhar?.(x, w, h);
  }, !!desenhar);
  t.anisotropy = 4;
  return t;
}
/** Risco de giz de cera: grosso, falhado e torto. */
function giz(x: CanvasRenderingContext2D, cor: string, esp: number, pontos: [number, number][], R: () => number): void {
  x.strokeStyle = cor; x.lineCap = x.lineJoin = 'round';
  for (let k = 0; k < 3; k++) { x.globalAlpha = 0.62; x.lineWidth = esp * (0.55 + 0.45 * R()); x.beginPath(); pontos.forEach(([a, b], i) => { const u = a + (R() - 0.5) * esp * 0.7, v = b + (R() - 0.5) * esp * 0.7; if (i) x.lineTo(u, v); else x.moveTo(u, v); }); x.stroke(); }
  x.globalAlpha = 1;
}
const arco = (cx: number, cy: number, r: number, de = 0, ate = TAU, n = 22): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = de + ((ate - de) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

function frente(x: CanvasRenderingContext2D, w: number, h: number): void {
  const R = sorteio(12), u = PX;
  // impresso de fábrica, de cabeça para baixo
  x.save(); x.translate(w * 0.27, h * 0.19); x.rotate(Math.PI);
  x.fillStyle = 'rgba(58,40,28,.82)'; x.strokeStyle = 'rgba(58,40,28,.82)';
  x.font = `${u * 0.105}px "Lilita One", "Arial Black", sans-serif`; x.textAlign = 'center'; x.fillText('ESTE LADO', 0, 0); x.fillText('PARA CIMA', 0, u * 0.115);
  for (const s of [-1, 1]) { const cx = s * u * 0.37, y = -u * 0.09; x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + u * 0.07, y + u * 0.085); x.lineTo(cx + u * 0.028, y + u * 0.085); x.lineTo(cx + u * 0.028, y + u * 0.2); x.lineTo(cx - u * 0.028, y + u * 0.2); x.lineTo(cx - u * 0.028, y + u * 0.085); x.lineTo(cx - u * 0.07, y + u * 0.085); x.fill(); }
  x.restore();
  // o resto é giz de cera: janela com cortina, sol, flores e o número da casa
  const jx = w * 0.23, jy = h * 0.55, j = u * 0.15;
  x.fillStyle = 'rgba(120,205,245,.55)'; x.fillRect(jx - j, jy - j, 2 * j, 2 * j);
  giz(x, '#2f62d9', 9, [[jx - j, jy - j], [jx + j, jy - j], [jx + j, jy + j], [jx - j, jy + j], [jx - j, jy - j]], R); giz(x, '#2f62d9', 7, [[jx, jy - j], [jx, jy + j]], R); giz(x, '#2f62d9', 7, [[jx - j, jy], [jx + j, jy]], R);
  giz(x, '#d7263d', 9, [[jx - j * 1.25, jy - j * 1.12], [jx - j * 0.75, jy - j * 0.55], [jx - j * 1.05, jy + j * 0.2]], R); giz(x, '#d7263d', 9, [[jx + j * 1.25, jy - j * 1.12], [jx + j * 0.75, jy - j * 0.55], [jx + j * 1.05, jy + j * 0.2]], R);
  for (const [fx, cor, al] of [[0.06, '#d7263d', 0.17], [0.4, '#8a4be0', 0.13], [0.455, '#f0a800', 0.19]] as const) { const cx = w * fx, cy = h - u * al; giz(x, '#3f9a35', 7, [[cx, h], [cx + 3, cy]], R); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; giz(x, cor, 11, arco(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 6, 0, TAU, 8), R); } x.fillStyle = '#ffd23c'; x.beginPath(); x.arc(cx, cy, 8, 0, TAU); x.fill(); }
  const sx = w * 0.92, sy = h * 0.17; giz(x, '#f0a800', 10, arco(sx, sy, 24), R); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; giz(x, '#f0a800', 7, [[sx + Math.cos(a) * 35, sy + Math.sin(a) * 35], [sx + Math.cos(a) * 54, sy + Math.sin(a) * 54]], R); }
  // moldura da porta e número
  const px = (PORTA.x + L / 2) * u, pl = (PORTA.l / 2 + 0.035) * u, py = h - (PORTA.a + 0.035) * u;
  giz(x, '#d7263d', 11, [[px - pl, h], [px - pl, py], [px + pl, py], [px + pl, h]], R);
  giz(x, '#d7263d', 10, [[px - 16, py - 58], [px + 2, py - 74], [px + 2, py - 20]], R);
}
function lado(x: CanvasRenderingContext2D, w: number, h: number): void {
  // guarda-chuva e taça de transporte, também invertidos
  x.fillStyle = x.strokeStyle = 'rgba(58,40,28,.72)'; x.lineWidth = 9; x.lineCap = 'round';
  x.save(); x.translate(w * 0.3, h * 0.4); x.rotate(Math.PI); x.beginPath(); x.arc(0, 0, 62, Math.PI, 0); x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 66); x.arc(14, 66, 14, Math.PI, 0, true); x.stroke(); x.restore();
  x.save(); x.translate(w * 0.68, h * 0.4); x.rotate(Math.PI); x.beginPath(); x.moveTo(-40, -52); x.lineTo(40, -52); x.quadraticCurveTo(40, 22, 0, 26); x.quadraticCurveTo(-40, 22, -40, -52); x.fill(); x.beginPath(); x.moveTo(0, 22); x.lineTo(0, 72); x.moveTo(-28, 76); x.lineTo(28, 76); x.stroke(); x.restore();
}
/** UV plano: a posição na chapa vira posição na textura. */
function mapear(g: THREE.BufferGeometry, l: number, a: number, x0 = -l / 2, y0 = 0): THREE.BufferGeometry {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - x0) / l; uv[i * 2 + 1] = (p.getY(i) - y0) / a; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

export class Caixa {
  readonly raiz = grupo();
  private abas: { g: THREE.Group; base: number; v: number; a: number; s: number }[] = [];
  private folha = grupo();
  private anguloDaPorta = 0; private vPorta = 0;
  /** Quanto a porta deve estar aberta, de 0 a 1. */
  porta = 0;
  private bate = 9;
  private treme = 0;

  constructor() {
    const kraft = (map: THREE.Texture) => material(0xffffff, 0.95, { map }), borda = material('#b27f47', 1);
    const R = this.raiz, tFrente = papelao(L, A, frente), tLado = papelao(P, A, lado, 7), tLiso = papelao(L, A, undefined, 9);
    // frente com a porta recortada
    const f = new THREE.Shape([[-L / 2, 0], [PORTA.x - PORTA.l / 2, 0], [PORTA.x - PORTA.l / 2, PORTA.a], [PORTA.x + PORTA.l / 2, PORTA.a], [PORTA.x + PORTA.l / 2, 0], [L / 2, 0], [L / 2, A], [-L / 2, A]].map(([a, b]) => new THREE.Vector2(a, b)));
    const chapa = (forma: THREE.Shape, tex: THREE.Texture, l: number, x0?: number) => { const g = mapear(new THREE.ExtrudeGeometry(forma, { depth: E, bevelEnabled: false }), l, A, x0); return new THREE.Mesh(g, [kraft(tex), borda]); };
    const por = (m: THREE.Mesh, x: number, y: number, z: number, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; R.add(m); return m; };
    por(chapa(f, tFrente, L), 0, 0, P / 2 - E);
    const ret = (l: number) => new THREE.Shape([[-l / 2, 0], [l / 2, 0], [l / 2, A], [-l / 2, A]].map(([a, b]) => new THREE.Vector2(a, b)));
    por(chapa(ret(P), tLado, P), L / 2 - E, 0, 0, Math.PI / 2); por(chapa(ret(P), tLado, P), -L / 2 + E, 0, 0, -Math.PI / 2); por(chapa(ret(L), tLiso, L), 0, 0, -P / 2 + E, Math.PI);
    // por dentro é escuro, senão a porta parece pintada
    const oco = new THREE.Mesh(new THREE.BoxGeometry(L - 2.2 * E, A - 0.02, P - 2.2 * E), material('#7a5229', 1, { side: THREE.BackSide })); oco.position.y = A / 2 + 0.005; oco.receiveShadow = true; R.add(oco);
    // a porta é o pedaço que saiu do buraco: a mesma chapa, presa por uma dobra
    const fl = new THREE.Shape([[0, 0.012], [PORTA.l - 0.012, 0.012], [PORTA.l - 0.012, PORTA.a - 0.012], [0, PORTA.a - 0.012]].map(([a, b]) => new THREE.Vector2(a, b)));
    const pm = chapa(fl, tFrente, L, -(PORTA.x - PORTA.l / 2) - L / 2);
    pm.castShadow = pm.receiveShadow = true;
    const maca = malha(new THREE.SphereGeometry(0.034, 14, 10), material('#ffc629', 0.35), PORTA.l - 0.09, PORTA.a * 0.46, E + 0.02);
    this.folha.add(pm, maca); this.folha.position.set(PORTA.x - PORTA.l / 2, 0, P / 2 - E); R.add(this.folha);
    // quatro abas de cima, cada uma caída do seu jeito
    const aba = (l: number, c: number, x: number, z: number, ry: number, base: number, s: number) => {
      const g = new THREE.Group(), giro = new THREE.Group(), forma = new THREE.Shape([[-l / 2 + 0.012, 0], [l / 2 - 0.012, 0], [l / 2 - 0.03, c], [-l / 2 + 0.03, c]].map(([a, b]) => new THREE.Vector2(a, b)));
      const m = new THREE.Mesh(mapear(new THREE.ExtrudeGeometry(forma, { depth: E * 0.8, bevelEnabled: false }), l, A), [kraft(tLiso), borda]); m.castShadow = m.receiveShadow = true;
      giro.add(m); g.add(giro); g.position.set(x, A, z); g.rotation.y = ry; R.add(g);
      this.abas.push({ g: giro, base, v: 0, a: base, s });
    };
    aba(L, 0.46, 0, P / 2 - E, 0, 1.6, 1); aba(L, 0.5, 0, -P / 2 + E, Math.PI, 0.62, -1); aba(P, 0.5, L / 2 - E, 0, Math.PI / 2, 1.35, 0.6); aba(P, 0.5, -L / 2 + E, 0, -Math.PI / 2, 1.6, -0.7);
    // fita adesiva de um conserto antigo
    const fita = malha(new THREE.PlaneGeometry(0.13, 0.36), material('#e9dcae', 0.35, { transparent: true, opacity: 0.72 }), -L / 2 + 0.34, A * 0.93, P / 2 + 0.003); fita.rotation.z = 0.5; fita.castShadow = false; R.add(fita);
    R.traverse((o) => { o.userData.parte ??= 'caixa'; });
    this.folha.traverse((o) => { o.userData.parte = 'porta'; });
    R.userData.quem = 'caixa';
  }
  /** Chacoalha: alguém bateu, ou alguém lá dentro não gostou. */
  sacudir(forca = 1): void { this.bate = 0; this.treme = forca; for (const a of this.abas) a.v += 5 * forca * a.s; }
  avancar(dt: number): void {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vPorta += (-150 * (this.anguloDaPorta - 1.95 * this.porta) - 13 * this.vPorta) * h; this.anguloDaPorta += this.vPorta * h;
      for (const a of this.abas) { a.v += (-120 * (a.a - a.base) - 6 * a.v) * h; a.a += a.v * h; }
    }
    this.anguloDaPorta = limitar(this.anguloDaPorta, -0.02, 2.4);
    this.folha.rotation.y = -this.anguloDaPorta;
    for (const a of this.abas) a.g.rotation.x = limitar(a.a, 0.02, 2.75);
    this.bate += dt;
    const k = this.treme * Math.exp(-this.bate * 5), c = Math.cos(this.bate * 26);
    this.raiz.scale.set(1 + 0.03 * k * c, 1 - 0.05 * k * c, 1 + 0.03 * k * c);
    this.raiz.rotation.z = 0.02 * k * Math.sin(this.bate * 31);
  }
}
