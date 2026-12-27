// Giz de cera: letras, preenchimento e flores. Serve à caixa da cidade, às placas e à oficina.
import { sorteio, TAU } from '../../nucleo/matematica';
import { arco, giz } from '../../nucleo/papelao';

export const CORES_DE_GIZ = ['#d7263d', '#2f62d9', '#2f9a35', '#f0a800', '#8a4be0', '#ee6a1f'];
export type Ctx = CanvasRenderingContext2D;

/** Texto grosso de giz de cera: cada letra torta, com falhas por onde aparece o papelão. `ate` diz quantas letras já foram escritas. Devolve onde a última delas ficou. */
export function escritaDeGiz(x: Ctx, texto: string, cx: number, cy: number, corpo: number, largura: number, cores = CORES_DE_GIZ, semente = 4, ate = Infinity): number {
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
export function pintarDeGiz(x: Ctx, cor: string, x0: number, y0: number, w: number, h: number, R: () => number, forca = 0.5): void {
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.strokeStyle = cor; x.lineCap = 'round';
  for (let u = -h; u < w; u += 9) { x.globalAlpha = forca * (0.45 + 0.55 * R()); x.lineWidth = 5 + 5 * R(); x.beginPath(); x.moveTo(x0 + u + R() * 5, y0 + h); x.lineTo(x0 + u + h * 0.8 + R() * 5, y0); x.stroke(); }
  x.restore();
}
export const florDeGiz = (x: Ctx, cx: number, cy: number, r: number, cor: string, R: () => number) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; giz(x, cor, r * 0.75, arco(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.4, 0, TAU, 8), R); } x.fillStyle = '#ffd23c'; x.beginPath(); x.arc(cx, cy, r * 0.55, 0, TAU); x.fill(); };

export function pintarRoda(x: Ctx, cx: number, cy: number, r: number, cor: string, R: () => number): void { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip(); pintarDeGiz(x, cor, cx - r, cy - r, 2 * r, 2 * r, R, 0.7); x.restore(); }
