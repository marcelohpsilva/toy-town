// Soldados de tampinha: um rosto numa tampa de garrafa, duas pernas de fósforo e um capacete de dedal. Saem, acham sucata e voltam com ela na cabeça.
import * as THREE from 'three';
import { TAU, limitar, suave } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { guardar, tintaDaCidade } from './construcao';
import { Rota } from './andar';
import { pecinha } from './pecinhas';
import { MADEIRA, entre, tampa } from './retalhos';
import { caminho, chaoEm, frente, type Ponto } from './planta';

const LOTACAO = 8, QUADRIL = 0.1;
/** Cada um tem a cor de uma garrafa. */
export const FARDAS = ['#e3202c', '#2f7de1', '#ffc629', '#43b649', '#ff7a24', '#8a4be0', '#14b8a6'];
const corpoDaTampa = (cor: string): Cola => tampa(new Cola(), cor, encaixe(0, QUADRIL + 0.1, -0.02, Math.PI / 2));
/** Bigode de soldado. Capitã não usa. */
const bigode = (): Cola => { const c = new Cola(), y = QUADRIL + 0.1; for (const s of [1, -1]) c.por(new THREE.CapsuleGeometry(0.0085, 0.03, 3, 8), '#5a3216', encaixe(s * 0.021, y - 0.021, 0.034, 0, 0, s * 1.15), PANO); return c; };
/** Tudo o que não muda de cor: rosto, capacete e braços. Olha para +Z. */
function rosto(): Cola {
  const c = new Cola(), y = QUADRIL + 0.1;
  c.por(new THREE.CircleGeometry(0.073, 18), '#ffe9c9', [0, y, 0.0275], TINTA);
  for (const s of [1, -1]) c.por(new THREE.SphereGeometry(0.0135, 9, 7), '#1b2747', [s * 0.028, y + 0.012, 0.03], [0, 0.2]).por(new THREE.CapsuleGeometry(0.0045, 0.016, 3, 6), '#5a3216', encaixe(s * 0.029, y + 0.038, 0.032, 0, 0, s * 1.9), PANO);
  c.por(new THREE.SphereGeometry(0.012, 9, 7), '#f08a6b', [0, y - 0.004, 0.036], TINTA);
  // capacete de dedal, puxado para a nuca: o rosto precisa aparecer de cima
  c.por(new THREE.SphereGeometry(0.084, 18, 10, 0, TAU, 0, Math.PI / 2), '#5d8f3c', encaixe(0, y + 0.052, -0.022, -0.34, 0, 0, 1, 0.78, 0.74), [0.1, 0.5]).por(new THREE.TorusGeometry(0.084, 0.009, 6, 22), '#4a7530', encaixe(0, y + 0.053, -0.022, Math.PI / 2 - 0.34, 0, 0, 1, 0.74, 1), [0.1, 0.5]);
  for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.014, 1, 0.014), '#ecd3a0', entre([s * 0.1, y - 0.005, 0], [s * 0.128, y - 0.075, 0.03]), MADEIRA).por(new THREE.SphereGeometry(0.017, 8, 6), '#fff8e7', [s * 0.129, y - 0.08, 0.032], TINTA);
  return c;
}
/** Um soldado parado, de qualquer cor: o retrato de quem guarda um posto longe da tela. */
export const sentinela = (cor: string): THREE.BufferGeometry => {
  const c = corpoDaTampa(cor).por(rosto().geometria(), 0xffffff, undefined, [0.05, 0.45]).por(bigode().geometria(), 0xffffff, undefined, [0.05, 0.45]);
  for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.018, QUADRIL, 0.018), '#ecd3a0', [s * 0.036, QUADRIL / 2, -0.015], MADEIRA); return c.geometria();
};
/** O vigia da torre: o mesmo soldado, com uma luneta de tampa de caneta. */
export const vigia = (): THREE.BufferGeometry => {
  const c = corpoDaTampa(FARDAS[0]).por(rosto().geometria(), 0xffffff, undefined, [0.05, 0.45]).por(bigode().geometria(), 0xffffff, undefined, [0.05, 0.45]);
  for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.018, QUADRIL, 0.018), '#ecd3a0', [s * 0.036, QUADRIL / 2, -0.015], MADEIRA);
  return c.por(new THREE.CylinderGeometry(0.02, 0.026, 0.13, 14), '#2f62d9', encaixe(0.03, QUADRIL + 0.115, 0.1, Math.PI / 2), TINTA).por(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14), '#f6b73c', encaixe(0.03, QUADRIL + 0.115, 0.165, Math.PI / 2), ACO).por(new THREE.CircleGeometry(0.022, 14), '#bfeaff', encaixe(0.03, QUADRIL + 0.115, 0.1765), [0, 0.1]).geometria();
};

interface Soldado { x: number; z: number; giro: number; passo: number; carrega: boolean; some: number; pulo: number }
export class Tropa {
  readonly grupo = grupo();
  private corpo: THREE.InstancedMesh; private cara: THREE.InstancedMesh; private bigodes: THREE.InstancedMesh; private elas: readonly boolean[] = []; private perna: THREE.InstancedMesh; private carga: THREE.InstancedMesh;
  private gente: Soldado[] = []; private rotas: { rota: Rota; ate: Ponto }[] = []; private porta: Ponto | null = null; private chave = '';
  constructor(env: THREE.Texture | null) {
    const m = tintaDaCidade(env), im = (g: THREE.BufferGeometry, n = LOTACAO) => { const a = new THREE.InstancedMesh(g, m, n); a.castShadow = true; a.frustumCulled = false; a.count = 0; a.raycast = () => {}; a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.grupo.add(a); return a; };
    this.corpo = im(guardar('farda', () => corpoDaTampa('#ffffff').geometria())); this.cara = im(guardar('rosto', () => rosto().geometria())); this.bigodes = im(guardar('bigode', () => bigode().geometria()));
    this.perna = im(guardar('perna', () => new Cola().por(new THREE.BoxGeometry(0.018, QUADRIL, 0.018), '#ecd3a0', [0, -QUADRIL / 2, 0], MADEIRA).por(new THREE.SphereGeometry(0.02, 9, 7), '#d7263d', encaixe(0, -QUADRIL + 0.012, 0.008, 0, 0, 0, 1, 0.75, 1.4), PANO).geometria()), 2 * LOTACAO);
    this.carga = im(guardar('carga', () => pecinha('engrenagem', '#c3ced8')));
    const cor = new THREE.Color(); for (let i = 0; i < LOTACAO; i++) this.corpo.setColorAt(i, cor.set(FARDAS[i % FARDAS.length]));
  }
  /** De onde saem e quantos são. Null dispensa a tropa. */
  alojar(porta: Ponto | null, n = 0, elas: readonly boolean[] = []): void {
    this.elas = elas;
    const k = porta ? `${frente.patio}${porta.x.toFixed(2)},${porta.z.toFixed(2)}` : '';
    if (k !== this.chave) { this.chave = k; this.rotas = []; this.gente = []; }
    this.porta = porta;
    while (this.gente.length < n) this.gente.push({ x: porta!.x, z: porta!.z, giro: 0, passo: 0, carrega: false, some: 1, pulo: 9 });
    this.gente.length = porta ? n : 0;
  }
  /** Cada soldado tem um canto do quintal só dele. */
  private rota(i: number): Rota {
    const r = (this.rotas[i] ??= (() => { const a = i * 2.39996 + 0.7, ate = { x: Math.max(-1.7, Math.min(3.0, 0.75 + 1.9 * Math.cos(a))), z: frente.patio ? 4.9 + 0.2 * Math.sin(a * 1.7) : 2.9 }, l = caminho(this.porta!, ate) ?? [this.porta!, ate]; return { rota: new Rota(l, 0.12), ate }; })());
    return r.rota;
  }
  pular(): void { this.gente.forEach((s, i) => { s.pulo = -0.06 * i; }); }
  perto(px: number, py: number, naTela: (p: THREE.Vector3) => [number, number]): THREE.Vector3 | null {
    for (const s of this.gente) if (s.some > 0.5) { const [x, y] = naTela(P.set(s.x, chaoEm(s) + 0.15, s.z)); if (Math.hypot(x - px, y - py) < 24) return P; }
    return null;
  }
  /** `fases` diz onde cada um está na ronda, de 0 (saindo) a 1 (chegando). */
  avancar(dt: number, fases: readonly number[], parada: boolean): void {
    const { gente } = this; let k = 0, n = 0, b = 0;
    gente.forEach((s, i) => {
      const u = fases[i] ?? 0, r = this.rota(i), vai = u < 0.46, volta = u > 0.54, p = r.em(r.comprimento * (vai ? u / 0.46 : volta ? (1 - u) / 0.46 : 1)), dx = p.x - s.x, dz = p.z - s.z, andou = Math.hypot(dx, dz);
      s.x = p.x; s.z = p.z; s.passo += Math.min(andou, 0.06); s.pulo += dt;
      // quem parou para catar olha em volta; quem anda olha para onde vai
      const alvo = vai ? p.giro : volta ? p.giro + Math.PI : p.giro + 1.6 * Math.sin((u - 0.46) * 78);
      s.giro += Math.atan2(Math.sin(alvo - s.giro), Math.cos(alvo - s.giro)) * (1 - Math.exp(-10 * dt));
      s.carrega = u > 0.5; s.some = suave(Math.min(u, 1 - u) / 0.012);
      const f = s.passo * 21, bate = parada ? 0 : Math.abs(Math.sin(f)), pulo = s.pulo > 0 && s.pulo < 0.34 ? 0.16 * Math.sin((s.pulo / 0.34) * Math.PI) : 0, cata = u > 0.46 && u < 0.54 ? Math.sin(((u - 0.46) / 0.08) * Math.PI) : 0, y = chaoEm(s) + 0.022 * bate + pulo, e = 1.25 * Math.max(0.001, s.some);
      M.compose(P.set(s.x, y, s.z), Q.setFromEuler(E.set(0.5 * cata, s.giro + Math.PI / 2, 0.11 * Math.sin(f), 'YXZ')), S.setScalar(e));
      this.corpo.setMatrixAt(k, M); this.cara.setMatrixAt(k, M); if (!this.elas[i]) this.bigodes.setMatrixAt(b++, M);
      for (const l of [0, 1]) this.perna.setMatrixAt(2 * k + l, N.multiplyMatrices(M, L.compose(P.set((l ? -1 : 1) * 0.036, QUADRIL + 0.004, -0.012), Q.setFromEuler(E.set(0.75 * Math.sin(f + l * Math.PI), 0, 0)), S.setScalar(1))));
      if (s.carrega) this.carga.setMatrixAt(n++, N.multiplyMatrices(M, L.compose(P.set(0, 0.3 + 0.012 * bate, 0), Q.setFromEuler(E.set(0.14 * Math.sin(f), i, 0.1)), S.setScalar(limitar((u - 0.5) * 60, 0.01, 1) * 0.85))));
      k++;
    });
    this.corpo.count = this.cara.count = k; this.perna.count = 2 * k; this.carga.count = n; this.bigodes.count = b;
    for (const m of [this.corpo, this.cara, this.bigodes, this.perna, this.carga]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  /** Um soldado parado de prova, para as fotos dos modelos. */
  static modelo(env: THREE.Texture | null): THREE.Mesh { return malha(vigia(), tintaDaCidade(env)); }
}
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), L = new THREE.Matrix4();
