// O vidro da tela: alguns brinquedos descobrem que tem gente do outro lado e batem, carimbam ou colam coisas nele.
import * as THREE from 'three';
import type { NoVidro } from '../bonecos/boneco';
import { caminhoEstrela, desenharMulta, tela } from '../nucleo/desenho';
import { TAU, sorteio, suave, trilha } from '../nucleo/matematica';

/** Distância do vidro até a câmera. */
const D = 0.5;
interface Coisa { tipo: NoVidro; m: THREE.Mesh; t: number; x: number; y: number; giro: number; saiu: number; dur: number; k: number }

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
    return (this.mapas[t] ??= t === 'carimbo' ? borracha() : t === 'nariz' ? mancha('255,214,208', 0.75) : t === 'bafo' ? mancha('255,255,255', 0.62) : batida());
  }

  /** Em que lugar do vidro um ponto da cena aparece. */
  atras(p: THREE.Vector3): [number, number] {
    const l = this.camera.worldToLocal(p.clone()), h = Math.tan((this.camera.fov * Math.PI) / 360) * Math.max(0.01, -l.z);
    return [l.x / (h * this.camera.aspect), l.y / h];
  }
  /** O contrário de `atras`: o ponto da cena que fica atrás daquele lugar do vidro, a certa distância da câmera. */
  noMundo(x: number, y: number, longe: number, em: THREE.Vector3): THREE.Vector3 { const h = Math.tan((this.camera.fov * Math.PI) / 360) * longe; return this.camera.localToWorld(em.set(x * h * this.camera.aspect, y * h, -longe)); }
  /** `x` e `y` vão de -1 a 1 dentro da parte livre da tela. */
  por(tipo: NoVidro, x = 0, y = 0, cutucadas = 5, { motivo = 'dedo', tamanho = 1, dura }: { motivo?: 'dedo' | 'olho'; tamanho?: number; dura?: number } = {}): void {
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
    this.coisas.push({ tipo, m, t: 0, x, y, giro: tipo === 'bilhete' ? -0.07 : tipo === 'carimbo' ? 0.2 - 0.4 * ((this.coisas.length * 0.618) % 1) : 0, saiu: 0, dur: { bilhete: dura ?? 7.5, carimbo: 6, nariz: 3.2, bafo: 2.4, toc: 0.24 }[tipo], k: tamanho });
  }
  private tirar(o: Coisa): void { this.grupo.remove(o.m); (o.m.material as THREE.Material).dispose(); }
  limpar(): void { for (const o of this.coisas) this.tirar(o); this.coisas = []; }
  get tem(): NoVidro[] { return this.coisas.map((o) => o.tipo); }

  /** O dedo arranca o que estiver colado. Devolve o que saiu. */
  tocar(raio: THREE.Raycaster): NoVidro | null {
    for (let i = this.coisas.length - 1; i >= 0; i--) {
      const o = this.coisas[i];
      if (o.saiu || o.tipo === 'toc' || o.tipo === 'bafo' || !raio.intersectObject(o.m, false).length) continue;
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
      else { largura = 0.55; s = 0.6 + 0.6 * suave(t / 0.12); op = 1 - suave((t - 0.1) / 0.14); }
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
