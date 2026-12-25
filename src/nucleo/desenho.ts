// Texturas desenhadas em código. Nada aqui vem de arquivo de imagem.
import * as THREE from 'three';
import { TAU, sorteio } from './matematica';

type Desenho = (x: CanvasRenderingContext2D, w: number, h: number) => void;
/** A letra do jogo pode chegar depois da cena: quem tem texto se redesenha quando ela chega. */
const letra = (): Promise<unknown> | undefined => (typeof document !== 'undefined' && document.fonts?.load ? document.fonts.load('400 60px "Lilita One"') : undefined);

export function tela(w: number, h: number, desenhar: Desenho, comLetra = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  desenhar(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (comLetra) void letra()?.then(() => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); desenhar(x, w, h); t.needsUpdate = true; }).catch(() => {});
  return t;
}

export function caminhoEstrela(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, dentro = 0.46, giro = -Math.PI / 2): void {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = giro + (i / 10) * TAU, q = i % 2 ? r * dentro : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  x.closePath();
}
export function formaEstrela(r: number, dentro = 0.48): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * dentro : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  return s;
}

/** Traço à mão: uma linha que treme um pouco. */
export function rabisco(x: CanvasRenderingContext2D, R: () => number, x0: number, y0: number, x1: number, y1: number, treme: number, passos = 14): void {
  x.beginPath();
  for (let i = 0; i <= passos; i++) { const u = i / passos; x.lineTo(x0 + (x1 - x0) * u + (R() - 0.5) * treme * 0.5, y0 + (y1 - y0) * u + (R() - 0.5) * treme); }
  x.stroke();
}

/** Face de um bloco de letras de madeira, como os do letreiro. */
export const faceDeBloco = (l: string, cor: string): THREE.CanvasTexture => tela(256, 256, (x) => {
  x.fillStyle = cor; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#fff8e7'; x.beginPath(); x.roundRect(28, 28, 200, 200, 22); x.fill();
  const R = sorteio(l.charCodeAt(0));
  x.strokeStyle = 'rgba(150,110,60,.13)';
  for (let i = 0; i < 16; i++) { x.lineWidth = 1 + R() * 2; rabisco(x, R, 0, i * 16 + 6, 256, i * 16 + 10, 5); }
  x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 170px "Lilita One","Arial Black",sans-serif';
  x.fillText(l, 128, 138);
}, true);

const TINTA_CANETA = '#2b3a67';
/** Letras inventadas: parecem escrita, mas não dizem nada. */
export function escritaInventada(x: CanvasRenderingContext2D, R: () => number, x0: number, y: number, larg: number, alt: number): void {
  let u = x0;
  x.lineCap = x.lineJoin = 'round';
  while (u < x0 + larg - alt) {
    const n = 2 + Math.floor(R() * 4);
    x.beginPath(); x.moveTo(u, y);
    for (let i = 0; i < n && u < x0 + larg - alt * 0.7; i++) {
      const w = alt * (0.42 + R() * 0.35), h = alt * (R() < 0.3 ? 1.25 : 0.7), k = R();
      if (k < 0.35) x.bezierCurveTo(u, y - h * 1.3, u + w, y - h * 1.3, u + w, y);
      else if (k < 0.65) { x.lineTo(u + w * 0.5, y - h); x.lineTo(u + w, y); }
      else x.bezierCurveTo(u + w * 1.3, y - h, u - w * 0.3, y - h, u + w, y);
      u += w;
    }
    x.stroke();
    u += alt * 0.55;
  }
}

/** Papel que o robô imprime: linhas e mais linhas de queixas. */
export const papelDeQueixas = (): THREE.CanvasTexture => {
  const t = tela(256, 512, (x) => {
    x.fillStyle = '#fffdf4'; x.fillRect(0, 0, 256, 512);
    const R = sorteio(17);
    x.strokeStyle = TINTA_CANETA; x.lineWidth = 5;
    for (let i = 0; i < 10; i++) {
      const y = 44 + i * 51;
      if (i % 5 === 3) { // uma carinha triste entre as queixas
        x.beginPath(); x.arc(128, y - 10, 18, 0, TAU); x.stroke(); x.beginPath(); x.arc(121, y - 15, 1.5, 0, TAU); x.arc(135, y - 15, 1.5, 0, TAU); x.stroke(); x.beginPath(); x.arc(128, y + 3, 9, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
      } else escritaInventada(x, R, 26, y, 150 + R() * 60, 22);
    }
    x.fillStyle = 'rgba(60,80,120,.12)';
    for (const u of [9, 247]) for (let y = 12; y < 512; y += 25.6) { x.beginPath(); x.arc(u, y, 4.5, 0, TAU); x.fill(); }
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Multa para quem cutucou demais: um dedo proibido e um risquinho por cutucada. */
/** `motivo`: "dedo" para quem cutuca demais, "olho" para quem viu tudo e não falou nada. */
export function desenharMulta(x: CanvasRenderingContext2D, w: number, h: number, cutucadas: number, motivo: 'dedo' | 'olho' = 'dedo', semente = 5): void {
  const R = sorteio(semente + cutucadas * 13);
  x.clearRect(0, 0, w, h);
  // papel picotado em cima e embaixo
  x.fillStyle = '#fffdf4'; x.beginPath();
  const d = w / 22;
  for (let i = 0; i <= 22; i++) x.lineTo(i * d, i % 2 ? 0 : 10);
  for (let i = 22; i >= 0; i--) x.lineTo(i * d, i % 2 ? h : h - 10);
  x.fill();
  x.lineCap = x.lineJoin = 'round';
  if (motivo === 'olho') {
    // um olho arregalado e uma boca com zíper
    const k = w / 420;
    x.save(); x.translate(w / 2, h * 0.2); x.scale(k, k); x.strokeStyle = '#1b2747'; x.lineWidth = 9;
    x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(0, 0, 108, 66, 0, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#2f7de1'; x.beginPath(); x.arc(0, 2, 45, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#1b2747'; x.beginPath(); x.arc(0, 2, 22, 0, TAU); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(15, -13, 11, 0, TAU); x.fill();
    for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) { x.beginPath(); x.moveTo(Math.sin(a) * 100, -Math.cos(a) * 72); x.lineTo(Math.sin(a) * 124, -Math.cos(a) * 100); x.stroke(); }
    x.translate(0, 122); x.strokeStyle = '#d7263d'; x.lineWidth = 11; x.beginPath(); x.moveTo(-92, 0); x.quadraticCurveTo(0, 16, 92, 0); x.stroke();
    x.lineWidth = 8; for (let i = -4; i <= 4; i++) { const y = 8 - 0.5 * i * i; x.beginPath(); x.moveTo(i * 20, y - 15); x.lineTo(i * 20, y + 15); x.stroke(); }
    x.restore();
  } else {
  // dedo proibido
  x.save(); x.translate(w / 2, h * 0.265);
  const k = w / 420; x.scale(k, k);
  x.fillStyle = '#ffd9b8'; x.strokeStyle = '#1b2747'; x.lineWidth = 9;
  x.beginPath(); x.moveTo(-16, 64); x.lineTo(-16, -52); x.quadraticCurveTo(-16, -72, 2, -72); x.quadraticCurveTo(20, -72, 20, -52); x.lineTo(20, -8);
  x.quadraticCurveTo(38, -20, 46, -2); x.quadraticCurveTo(62, -12, 68, 6); x.quadraticCurveTo(84, 0, 86, 20); x.lineTo(84, 52); x.quadraticCurveTo(80, 84, 40, 88); x.lineTo(16, 88); x.quadraticCurveTo(-12, 88, -34, 52); x.lineTo(-52, 24); x.quadraticCurveTo(-52, 4, -34, 14); x.lineTo(-16, 34); x.fill(); x.stroke();
  x.strokeStyle = '#d7263d'; x.lineWidth = 19; x.beginPath(); x.arc(12, 6, 116, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(-70, -76); x.lineTo(94, 88); x.stroke();
  x.restore();
  }
  // queixas
  x.strokeStyle = TINTA_CANETA; x.lineWidth = w * 0.0125;
  for (let i = 0; i < 3; i++) escritaInventada(x, R, w * 0.1, h * (0.575 + i * 0.065), w * (0.78 - (i === 2 ? 0.3 : 0)), h * 0.034);
  // a conta das cutucadas, de cinco em cinco
  x.strokeStyle = '#d7263d'; x.lineWidth = w * 0.02;
  const n = Math.min(20, Math.max(1, cutucadas)), g = Math.ceil(n / 5), larg = w * 0.17, x0 = w * 0.5 - (g * larg) / 2;
  for (let i = 0; i < n; i++) {
    const q = Math.floor(i / 5), u = i % 5, cx = x0 + q * larg + w * 0.02, y = h * 0.775;
    if (u < 4) rabisco(x, R, cx + u * w * 0.03, y, cx + u * w * 0.03 + 2, y + h * 0.075, 5, 5); else rabisco(x, R, cx - w * 0.015, y + h * 0.062, cx + w * 0.108, y + h * 0.012, 5, 6);
  }
  // carimbo e assinatura
  x.save(); x.translate(w * 0.8, h * 0.885); x.rotate(-0.25); x.globalAlpha = 0.82; x.fillStyle = '#d7263d'; caminhoEstrela(x, 0, 0, w * 0.072); x.fill(); x.restore();
  x.strokeStyle = TINTA_CANETA; x.lineWidth = w * 0.0125; escritaInventada(x, R, w * 0.1, h * 0.93, w * 0.42, h * 0.042);
}
