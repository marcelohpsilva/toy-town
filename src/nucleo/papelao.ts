// Papelão de caixa de mudança e giz de cera: a matéria-prima da primeira cidade.
import * as THREE from 'three';
import { tela } from './desenho';
import { TAU, sorteio } from './matematica';

/** Pontos de textura por unidade de papelão. */
export const PX = 460;

/** Papelão: fibras, ondas de dentro aparecendo e amassados. `px` é a nitidez, em pontos por unidade. */
export function papelao(l: number, a: number, desenhar?: (x: CanvasRenderingContext2D, w: number, h: number) => void, semente = 3, px = PX): THREE.CanvasTexture {
  const w = Math.round(l * px), h = Math.round(a * px);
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
export function giz(x: CanvasRenderingContext2D, cor: string, esp: number, pontos: [number, number][], R: () => number): void {
  x.strokeStyle = cor; x.lineCap = x.lineJoin = 'round';
  for (let k = 0; k < 3; k++) { x.globalAlpha = 0.62; x.lineWidth = esp * (0.55 + 0.45 * R()); x.beginPath(); pontos.forEach(([a, b], i) => { const u = a + (R() - 0.5) * esp * 0.7, v = b + (R() - 0.5) * esp * 0.7; if (i) x.lineTo(u, v); else x.moveTo(u, v); }); x.stroke(); }
  x.globalAlpha = 1;
}
export const arco = (cx: number, cy: number, r: number, de = 0, ate = TAU, n = 22): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = de + ((ate - de) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
/** UV plano: a posição na chapa vira posição na textura. */
export function mapear(g: THREE.BufferGeometry, l: number, a: number, x0 = -l / 2, y0 = 0): THREE.BufferGeometry {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - x0) / l; uv[i * 2 + 1] = (p.getY(i) - y0) / a; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
