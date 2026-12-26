// O vidro da tela: alguns brinquedos descobrem que tem gente do outro lado e batem, carimbam ou colam coisas nele.
import * as THREE from 'three';
import type { NoVidro } from '../bonecos/boneco';
import { caminhoEstrela, desenharMulta, tela } from '../nucleo/desenho';
import { TAU, misturar, sorteio, suave, trilha } from '../nucleo/matematica';

/** Distância do vidro até a câmera. */
const D = 0.5;
interface Coisa { tipo: NoVidro; m: THREE.Mesh; t: number; x: number; y: number; giro: number; saiu: number; dur: number; k: number; de?: [number, number] }
/** Tempo de voo do torrão, do pé de quem chutou até o vidro. */
export const VOO = 0.24;

const plano = new THREE.PlaneGeometry(1, 1);
const adesivo = (map: THREE.Texture, ordem: number) => new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 1, polygonOffset: true, polygonOffsetFactor: -ordem });

const borracha = (): THREE.CanvasTexture => tela(256, 256, (x) => {
  // tinta de carimbo: falhada no meio e com borda mais forte
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = '#e3202c'; x.strokeStyle = '#e3202c'; x.lineWidth = 13;
  x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke();
  caminhoEstrela(x, 128, 130, 88); x.fill();
  const R = sorteio(77);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) { x.globalAlpha = 0.25 + R() * 0.6; x.beginPath(); x.arc(R() * 256, R() * 256, 1 + R() * 5, 0, TAU); x.fill(); }
});
const mancha = (cor: string, meio: number): THREE.CanvasTexture => tela(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, `rgba(${cor},${meio})`); g.addColorStop(0.62, `rgba(${cor},${meio * 0.82})`); g.addColorStop(1, `rgba(${cor},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
const batida = (): THREE.CanvasTexture => tela(256, 256, (x) => {
  x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = 11;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, r0 = 66, r1 = i % 2 ? 98 : 116; x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); x.stroke(); }
});

const torrao = (): THREE.CanvasTexture => tela(256, 256, (x) => {
  // terra espalhada pelo impacto, com capim preso nela
  const R = sorteio(31), lamina = (px: number, py: number, a: number, l: number, cor: string) => {
    const dx = Math.cos(a), dy = Math.sin(a), w = 5 + R() * 3, dobra = (R() - 0.5) * 22;
    x.fillStyle = cor; x.beginPath(); x.moveTo(px - dy * w, py + dx * w); x.quadraticCurveTo(px + dx * l * 0.55 - dy * (w + dobra), py + dy * l * 0.55 + dx * (w + dobra), px + dx * l, py + dy * l); x.quadraticCurveTo(px + dx * l * 0.55 + dy * (w - dobra), py + dy * l * 0.55 - dx * (w - dobra), px + dy * w, py - dx * w); x.fill();
  }, verdes = ['#4e9a2c', '#6fbf3f', '#8ad457', '#3f8425'];
  // capim que ficou amassado por baixo, para todo lado
  for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU + R() * 0.3, cima = Math.sin(a) < 0 ? 1.25 : 0.8; lamina(128 + Math.cos(a) * 30, 140 + Math.sin(a) * 24, a + (R() - 0.5) * 0.5, (58 + R() * 26) * cima, verdes[i % 4]); }
  // a terra: um borrão redondo, com pingos escorrendo
  const borda = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU, r = 44 + R() * 17; return [128 + Math.cos(a) * r * 1.18, 146 + Math.sin(a) * r * 0.86] as const; }), meio = (i: number) => { const p = borda[i % 13], q = borda[(i + 1) % 13]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const; };
  x.fillStyle = '#6f4522'; x.beginPath(); x.moveTo(...meio(12)); borda.forEach((p, i) => x.quadraticCurveTo(p[0], p[1], ...meio(i))); x.fill();
  for (const [px, l, r] of [[92, 34, 8], [138, 52, 10], [170, 28, 7]]) { x.beginPath(); x.roundRect(px - r, 168, r * 2, l + r, r); x.fill(); x.beginPath(); x.arc(px, 168 + l, r * 1.35, 0, TAU); x.fill(); }
  x.fillStyle = '#8c5c30'; x.beginPath(); x.ellipse(122, 140, 40, 24, -0.15, 0, TAU); x.fill();
  x.fillStyle = '#b07c46'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(98 + R() * 58, 128 + R() * 30, 2.5 + R() * 4, 0, TAU); x.fill(); }
  // e o tufo por cima
  for (let i = 0; i < 13; i++) lamina(88 + i * 6.6, 134 + R() * 16, -Math.PI / 2 + (i - 6) * 0.13 + (R() - 0.5) * 0.4, 62 + R() * 40, verdes[(i * 3) % 4]);
  for (let i = 0; i < 9; i++) { const a = R() * TAU, r = 92 + R() * 24; x.fillStyle = i % 2 ? '#6f4522' : verdes[i % 4]; x.beginPath(); x.arc(128 + Math.cos(a) * r, 134 + Math.sin(a) * r * 0.9, 3 + R() * 4.5, 0, TAU); x.fill(); }
});

/** Punhado de espuma: gomos redondos, bolhas maiores por cima e dois escorridos. */
const espuma = (): THREE.CanvasTexture => tela(256, 256, (x) => {
  const R = sorteio(47), bola = (cx: number, cy: number, r: number, forca = 1) => {
    const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
    g.addColorStop(0, `rgba(255,255,255,${forca})`); g.addColorStop(0.72, `rgba(240,250,255,${forca})`); g.addColorStop(0.93, `rgba(176,214,236,${forca})`); g.addColorStop(1, 'rgba(176,214,236,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  };
  for (const [px, l, r] of [[104, 62, 11], [152, 84, 13]]) for (let i = 0; i <= 8; i++) bola(px + 2 * Math.sin(i), 146 + (l * i) / 8, r * (i === 8 ? 1.25 : 0.95));
  for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 58; bola(128 + Math.cos(a) * d * 1.15, 112 + Math.sin(a) * d * 0.85, 17 + R() * 15); }
  for (let i = 0; i < 12; i++) { const a = R() * TAU; bola(128 + Math.cos(a) * 88, 112 + Math.sin(a) * 74, 4 + R() * 8); }
});

export class Vidro {
  readonly grupo = new THREE.Group();
  private coisas: Coisa[] = [];
  private mapas: Partial<Record<NoVidro, THREE.Texture>> = {};
  private multa: { c: HTMLCanvasElement; t: THREE.CanvasTexture } | null = null;
  /** Avisa quando o bilhete escorrega ou é arrancado. */
  aoSair: (tipo: NoVidro, arrancado: boolean) => void = () => {};

  constructor(private camera: THREE.PerspectiveCamera) {
    this.grupo.position.z = -D;
    camera.add(this.grupo);
  }

  /** Metade da altura e da largura visíveis, na distância do vidro. */
  private medidas(): [number, number] { const h = Math.tan((this.camera.fov * Math.PI) / 360) * D; return [h, h * this.camera.aspect]; }
  private mapa(t: NoVidro): THREE.Texture {
    return (this.mapas[t] ??= t === 'carimbo' ? borracha() : t === 'nariz' ? mancha('255,214,208', 0.75) : t === 'bafo' ? mancha('255,255,255', 0.62) : t === 'grama' ? torrao() : t === 'espuma' ? espuma() : batida());
  }

  /** Em que lugar do vidro um ponto da cena aparece. */
  atras(p: THREE.Vector3): [number, number] {
    const l = this.camera.worldToLocal(p.clone()), h = Math.tan((this.camera.fov * Math.PI) / 360) * Math.max(0.01, -l.z);
    return [l.x / (h * this.camera.aspect), l.y / h];
  }
  /** O contrário de `atras`: o ponto da cena que fica atrás daquele lugar do vidro, a certa distância da câmera. */
  noMundo(x: number, y: number, longe: number, em: THREE.Vector3): THREE.Vector3 { const h = Math.tan((this.camera.fov * Math.PI) / 360) * longe; return this.camera.localToWorld(em.set(x * h * this.camera.aspect, y * h, -longe)); }
  /** `x` e `y` vão de -1 a 1 dentro da parte livre da tela. */
  por(tipo: NoVidro, x = 0, y = 0, cutucadas = 5, { motivo = 'dedo', tamanho = 1, dura, de }: { motivo?: 'dedo' | 'olho'; tamanho?: number; dura?: number; de?: [number, number] } = {}): void {
    let map: THREE.Texture;
    if (tipo === 'bilhete') {
      if (!this.multa) { const c = document.createElement('canvas'); c.width = 420; c.height = 580; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.multa = { c, t }; }
      desenharMulta(this.multa.c.getContext('2d')!, 420, 580, cutucadas, motivo);
      this.multa.t.needsUpdate = true;
      map = this.multa.t;
      this.coisas = this.coisas.filter((o) => { if (o.tipo === 'bilhete') this.tirar(o); return o.tipo !== 'bilhete'; });
    } else map = this.mapa(tipo);
    const m = new THREE.Mesh(plano, adesivo(map, this.coisas.length));
    m.renderOrder = 20 + (tipo === 'bilhete' ? 5 : 0);
    this.grupo.add(m);
    this.coisas.push({ tipo, m, t: 0, x, y, giro: tipo === 'bilhete' ? -0.07 : tipo === 'carimbo' ? 0.2 - 0.4 * ((this.coisas.length * 0.618) % 1) : tipo === 'grama' || tipo === 'espuma' ? 1.1 * ((this.coisas.length * 0.618) % 1) - 0.55 : 0, saiu: 0, dur: { bilhete: dura ?? 7.5, carimbo: 6, nariz: 3.2, bafo: 2.4, toc: 0.24, grama: dura ?? 4, espuma: dura ?? 3 }[tipo], k: tamanho, de });
  }
  private tirar(o: Coisa): void { this.grupo.remove(o.m); (o.m.material as THREE.Material).dispose(); }
  limpar(): void { for (const o of this.coisas) this.tirar(o); this.coisas = []; }
  /** Tudo o que está colado despenca de uma vez. */
  escorrer(): void { for (const o of this.coisas) o.saiu ||= Math.max(0.001, o.t); }
  get tem(): NoVidro[] { return this.coisas.map((o) => o.tipo); }

  /** O dedo arranca o que estiver colado. Devolve o que saiu. */
  tocar(raio: THREE.Raycaster): NoVidro | null {
    for (let i = this.coisas.length - 1; i >= 0; i--) {
      const o = this.coisas[i];
      if (o.saiu || ((o.tipo === 'grama' || o.tipo === 'espuma') && o.t < VOO) || o.tipo === 'toc' || o.tipo === 'bafo' || !raio.intersectObject(o.m, false).length) continue;
      o.saiu = Math.max(0.001, o.t);
      this.aoSair(o.tipo, true);
      return o.tipo;
    }
    return null;
  }

  avancar(dt: number): void {
    if (!this.coisas.length) return;
    const [h, w] = this.medidas(), base = Math.min(h, w * 1.35);
    this.coisas = this.coisas.filter((o) => {
      o.t += dt;
      const t = o.t, mat = o.m.material as THREE.MeshBasicMaterial;
      let x = o.x * w, y = o.y * h, s = 1, giro = o.giro, op = 1, largura = 0.5, prop = 1;
      if (o.tipo === 'bilhete') {
        largura = 0.92; prop = 580 / 420;
        // bate torto, assenta, escorrega aos trancos e cai
        s = trilha(t, 0, 1.35, 0.07, 0.97, 0.14, 1);
        giro += 0.12 * Math.exp(-t * 7) * Math.cos(t * 30);
        const e = o.dur - 2.6;
        if (!o.saiu && t > e) { const v = t - e; y -= h * (0.06 * suave(v / 0.15) + 0.07 * suave((v - 0.6) / 0.15) + 2.6 * Math.max(0, v - 1.25) ** 2); giro += 0.05 * suave(v / 0.15) - 0.11 * suave((v - 0.6) / 0.15) + 0.9 * Math.max(0, v - 1.25); if (v - dt <= 1.25 && v > 1.25) this.aoSair('bilhete', false); }
      } else if (o.tipo === 'carimbo') { largura = 0.62; s = trilha(t, 0, 1.25, 0.06, 0.94, 0.13, 1); op = 0.92 * (1 - suave((t - o.dur + 0.8) / 0.8)); }
      else if (o.tipo === 'nariz') { largura = 0.5; op = 1 - suave((t - 1.2) / 2); s = 1 + 0.04 * t; }
      else if (o.tipo === 'bafo') { largura = 1.3; op = suave(t / 0.25) * (1 - suave((t - 0.7) / 1.6)); s = 0.75 + 0.25 * suave(t / 0.4); }
      else if (o.tipo === 'grama' || o.tipo === 'espuma') {
        // estala no vidro, gruda e vai escorregando cada vez mais depressa
        largura = 0.66; const u = t - VOO;
        if (u < 0 && o.de) { const v = t / VOO, k = v * v; x = misturar(o.de[0] * w, x, k); y = misturar(o.de[1] * h, y, k) + h * 0.5 * Math.sin(v * Math.PI) * (1 - v); s = misturar(0.12, 0.72, k); giro += 7 * (1 - v); }
        else { s = trilha(u, 0, 0.72, 0.04, 1.2, 0.11, 0.95, 0.2, 1); if (!o.saiu) { const v = Math.max(0, u - 0.4), q = o.dur - 0.9; y -= h * (0.05 * v + 0.03 * Math.sin(v * 5) * Math.min(1, v) + 3.4 * Math.max(0, u - q) ** 2); giro += 0.08 * Math.sin(v * 3) + 1.4 * Math.max(0, u - q); } }
      } else { largura = 0.55; s = 0.6 + 0.6 * suave(t / 0.12); op = 1 - suave((t - 0.1) / 0.14); }
      if (o.saiu) { const v = t - o.saiu; y -= h * (3.4 * v * v - 0.5 * v); x += w * 0.5 * v; giro -= 4 * v; s *= 1 + 0.5 * v; if (v > 1.1) { this.tirar(o); return false; } }
      if (t > o.dur + (o.saiu ? 9 : 0)) { this.tirar(o); return false; }
      o.m.position.set(x, y, 0);
      o.m.rotation.z = giro;
      o.m.scale.set(base * largura * s * o.k, base * largura * prop * s * o.k, 1);
      mat.opacity = op;
      return true;
    });
  }
}
