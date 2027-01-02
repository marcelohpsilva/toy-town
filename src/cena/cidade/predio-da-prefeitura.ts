// A prefeitura, na pracinha do meio. Nasce como uma caixa de fósforos com bandeira e cresce um pedaço por nível. O prefeito fica na sacada, dando palpite.
import * as THREE from 'three';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import type { Corpo } from '../../bonecos/roupas';
import { TAU, limitar, suave } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import type { Tipo } from '../../regras/conteudo';
import { SOZINHO, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { alcance, guardar, tintaDaCidade } from './construcao';
import { CAIXA, PRACA } from './planta';
import { LATA, MADEIRA, PLASTICO, botao, estrela, lapis, palito } from './retalhos';
import { proseia } from './jeitos';

const ANDAR = 0.27, CREME = '#fff4dd', VERM = '#d7263d', AZUL = '#2f62d9';
const andares = (n: number): number => 1 + (n >= 2 ? 1 : 0) + (n >= 5 ? 1 : 0);
const larg = (n: number): number => (n >= 7 ? 0.72 : n >= 3 ? 0.64 : 0.54);
/** A sacada: fica no primeiro andar, para o prefeito caber na tela em qualquer nível. */
const sacada = (n: number): THREE.Vector3 => new THREE.Vector3(0, n === 1 ? 0.3 : ANDAR + 0.05, n === 1 ? 0.24 : 0.33);
const topo = (n: number): number => (n === 1 ? 0.5 : andares(n) * ANDAR + 0.22);
function predio(n: number): THREE.BufferGeometry {
  const c = new Cola(), L = larg(n), P = 0.4;
  if (n === 1) {
    // a caixa de fósforos em pé, com a gaveta meio aberta: é a sacada
    c.por(new THREE.BoxGeometry(0.46, 0.5, 0.3), '#ffc629', [0, 0.25, -0.04], PANO).por(new THREE.BoxGeometry(0.464, 0.09, 0.304), '#8a4b2a', [0, 0.05, -0.04], PANO).por(new THREE.BoxGeometry(0.464, 0.035, 0.304), VERM, [0, 0.46, -0.04], PANO);
    c.por(new THREE.BoxGeometry(0.36, 0.05, 0.28), CREME, [0, 0.275, 0.2], PANO).por(new THREE.BoxGeometry(0.36, 0.09, 0.014), CREME, [0, 0.32, 0.335], PANO); for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.014, 0.09, 0.28), CREME, [s * 0.18, 0.32, 0.2], PANO);
    c.por(new THREE.BoxGeometry(0.13, 0.2, 0.01), '#8a5a2b', [0, 0.1, 0.115], MADEIRA).por(new THREE.SphereGeometry(0.012, 8, 6), '#ffd23c', [0.04, 0.1, 0.124], ACO);
    c.por(estrela(0.06, 0.012), VERM, [0, 0.41, 0.115], TINTA); return c.geometria();
  }
  // degraus de dominó
  for (let i = 0; i < 2; i++) c.por(new THREE.BoxGeometry(L + 0.1 - i * 0.1, 0.03, 0.12), i ? '#fffaf0' : '#1b2747', [0, 0.015 + i * 0.03, 0.28 - i * 0.05], PLASTICO);
  for (let a = 0; a < andares(n); a++) {
    const y = a * ANDAR, w = L - a * 0.06, p = P - a * 0.05;
    c.por(new THREE.BoxGeometry(w, ANDAR - 0.03, p), a % 2 ? '#f6e3b8' : CREME, [0, y + ANDAR / 2, -0.03], PANO).por(new THREE.BoxGeometry(w + 0.05, 0.03, p + 0.05), a === andares(n) - 1 ? VERM : AZUL, [0, y + ANDAR - 0.012, -0.03], PLASTICO);
    for (const s of [1, -1]) { botao(c, a ? '#8fd8ff' : '#ffc629', encaixe(s * (w / 2 - 0.1), y + 0.14, p / 2 - 0.026), 0.045); }
  }
  c.por(new THREE.BoxGeometry(0.15, 0.2, 0.012), '#8a5a2b', [0, 0.13, P / 2 - 0.02], MADEIRA).por(new THREE.SphereGeometry(0.013, 8, 6), '#ffd23c', [0.045, 0.12, P / 2 - 0.008], ACO);
  // a sacada sobre duas colunas de lápis
  c.por(new THREE.BoxGeometry(0.42, 0.03, 0.2), CREME, [0, ANDAR + 0.02, 0.29], PANO); for (const s of [1, -1]) lapis(c, [s * 0.19, 0.03, 0.36], [s * 0.19, ANDAR, 0.36], s > 0 ? '#2f9a35' : VERM, 0.022);
  for (let i = 0; i < 6; i++) palito(c, -0.19 + i * 0.076, ANDAR + 0.03, 0.385, 0.09, CREME, { larg: 0.02, esp: 0.014 }); c.por(new THREE.BoxGeometry(0.44, 0.016, 0.026), VERM, [0, ANDAR + 0.115, 0.385], PLASTICO);
  const y = andares(n) * ANDAR;
  // frontão de régua dobrada, e o que cada nível acrescenta em cima dele
  const f = new THREE.Shape([[-L / 2 + 0.03, 0], [L / 2 - 0.03, 0], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a, b))); c.por(new THREE.ExtrudeGeometry(f, { depth: 0.24, bevelEnabled: false }), '#ffd23c', [0, y, -0.15], PLASTICO).por(estrela(0.045, 0.01), VERM, [0, y + 0.065, 0.095], TINTA);
  if (n >= 3) for (const s of [1, -1]) { lapis(c, [s * (L / 2 + 0.02), 0, P / 2], [s * (L / 2 + 0.02), ANDAR - 0.02, P / 2], '#ffc629', 0.028); c.por(new THREE.SphereGeometry(0.038, 12, 9), '#5fae45', [s * (L / 2 + 0.02), ANDAR + 0.03, P / 2], PANO); }
  if (n >= 4) { const m = encaixe(0, ANDAR * 1.62, P / 2 + (andares(n) > 2 ? 0 : -0.045)); c.por(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), '#fffaf0', m.clone().multiply(encaixe(0, 0, 0, Math.PI / 2)), PLASTICO).por(new THREE.TorusGeometry(0.075, 0.011, 7, 26), '#c9a24a', m.clone().multiply(encaixe(0, 0, 0.008)), ACO).por(new THREE.BoxGeometry(0.008, 0.05, 0.004), '#1b2747', m.clone().multiply(encaixe(0, 0.022, 0.014)), TINTA).por(new THREE.BoxGeometry(0.034, 0.008, 0.004), '#1b2747', m.clone().multiply(encaixe(0.014, 0, 0.014)), TINTA); }
  if (n >= 6) c.por(new THREE.CylinderGeometry(0.12, 0.13, 0.09, 24), CREME, [0, y + 0.1, -0.05], PANO).por(new THREE.SphereGeometry(0.13, 22, 11, 0, TAU, 0, Math.PI / 2), '#c3ced8', [0, y + 0.145, -0.05], LATA);
  if (n >= 7) for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.13, 0.36, 0.2), '#f6e3b8', [s * (L / 2 + 0.05), 0.18, -0.1], PANO).por(new THREE.ConeGeometry(0.11, 0.14, 4), AZUL, encaixe(s * (L / 2 + 0.05), 0.43, -0.1, 0, Math.PI / 4), PLASTICO);
  if (n >= 8) { c.por(estrela(0.11, 0.022), '#ffd23c', [0, y + 0.37, -0.05], ACO); for (const s of [1, -1]) c.por(new THREE.SphereGeometry(0.036, 14, 10), '#ffd23c', [s * (L / 2 + 0.05), 0.52, -0.1], ACO); }
  return c.geometria();
}

export class PredioDaPrefeitura {
  readonly raiz = grupo(PRACA.x, CAIXA.chao, PRACA.z);
  private corpo = grupo(); private malha: THREE.Mesh; private pano: THREE.Mesh; private haste: THREE.Mesh;
  private boneco: Corpo | null = null; private quem: Tipo | null = null; private nivel = 0; private guardados = new Map<Tipo, Corpo>();
  /** De muito longe o prefeito nem aparece na sacada. */
  longe = false;
  private tranco = 9; private nasce = 9; private t = 0; private fala = 0; private vez = 6; private humor: G.Cara = 'normal';
  constructor(private readonly m: Mundo) {
    const v = tintaDaCidade(m.reflexo); this.malha = malha(new THREE.BufferGeometry(), v);
    this.haste = malha(guardar('hasteDaPrefeitura', () => palito(new Cola(), 0, 0, 0, 0.42, '#ecd3a0', { larg: 0.018, esp: 0.018 }).geometria()), v);
    this.pano = malha(guardar('panoDaPrefeitura', () => { const g = new THREE.BoxGeometry(0.22, 0.14, 0.006, 10, 1, 1).translate(0.11, 0, 0); return new Cola().por(g, (x) => (x > 0.15 ? CREME : x > 0.075 ? VERM : AZUL), undefined, PANO).geometria(); }), v);
    this.corpo.add(this.malha, this.haste, this.pano); for (const x of [this.malha, this.haste, this.pano]) x.raycast = () => {};
    this.raiz.add(this.corpo, alcance(0.9, 1.0, 0.86, 'prefeitura'));
  }
  /** `ja`: sem cerimônia. Fora da primeira caixa ela não aparece. */
  ajustar(aqui: boolean, nivel: number, quem: Tipo | null, ja: boolean): void {
    this.raiz.visible = aqui; if (!aqui) return;
    if (nivel !== this.nivel) { const cresce = this.nivel && !ja; this.nivel = nivel; this.malha.geometry = guardar(`prefeitura${nivel}`, () => predio(nivel)); this.haste.position.set(nivel === 1 ? 0.17 : -larg(nivel) / 2 + 0.05, nivel === 1 ? 0.48 : andares(nivel) * ANDAR, -0.12); this.pano.position.set(this.haste.position.x, this.haste.position.y + 0.33, -0.12); if (cresce) this.nasce = 0; }
    if (quem === this.quem) return;
    if (this.boneco) this.boneco.raiz.visible = false; this.quem = quem; this.boneco = null; if (!quem) return;
    let b = this.guardados.get(quem); if (!b) { b = fazerCorpo(quem, this.m.reflexo, true); b.raiz.traverse((o) => { o.raycast = () => {}; }); this.guardados.set(quem, b); this.corpo.add(b.raiz); }
    b.raiz.visible = true; b.escala = 0.8 * TAMANHO; b.reiniciar(); this.boneco = b;
  }
  balancar(): void { this.tranco = 0; }
  /** O prefeito abre a boca por alguns segundos, com a cara que a frase pede. */
  discursar(segundos: number, cara: G.Cara = 'orgulho'): void { this.fala = segundos; this.humor = cara; if (this.quem) this.m.dizer(VOZES[this.quem].fala[0], { vol: 0.7 }); }
  get boca(): THREE.Vector3 { const s = sacada(Math.max(1, this.nivel)); return new THREE.Vector3(PRACA.x + s.x, CAIXA.chao + s.y + 0.86, PRACA.z + s.z); }
  get alto(): number { return CAIXA.chao + topo(Math.max(1, this.nivel)) + 0.3; }
  avancar(dt: number, chama = 0): void {
    if (!this.raiz.visible) return;
    this.t += dt; this.tranco += dt; this.nasce += dt; this.fala = Math.max(0, this.fala - dt);
    const u = this.nasce, q = u < 1.8 ? Math.exp(-u * 3) : 0, k = Math.exp(-this.tranco * 5) + 0.12 * chama * Math.abs(Math.sin(this.t * 3));
    this.corpo.scale.set(1 - 0.18 * q * Math.sin(u * 17), 1 + 0.34 * q * Math.sin(u * 17) - 0.1 * k * Math.cos(this.tranco * 24), 1 - 0.18 * q * Math.sin(u * 17)); this.corpo.rotation.z = 0.05 * k * Math.sin(this.tranco * 20);
    this.pano.rotation.y = 0.3 * Math.sin(this.t * 1.7); this.pano.scale.y = 1 + 0.07 * Math.sin(this.t * 4.6);
    const b = this.boneco; if (!b) return; b.raiz.visible = !this.longe; if (this.longe) return;
    if ((this.vez -= dt) < 0 && this.m.anim === 'parado' && !this.m.quieto) { this.vez = 14 + 16 * Math.random(); const l = SOZINHO[this.quem!]; this.m.dizer(l[Math.floor(Math.random() * l.length)], { vol: 0.16 }); }
    const s = sacada(this.nivel), fala = this.fala > 0, c = this.t; b.casa.x = s.x; b.casa.z = s.z - 0.06; b.casa.giro = -Math.PI / 2;
    mover(b, dt, { t: c, camera: this.m.palco.camera.position, pose: (g) => { if (fala) { proseia(g, true, c); G.cara(g, this.humor, 0.9); } else { G.cara(g, 'orgulho', 0.6); g.p.cabY = 0.5 * Math.sin(c * 0.5); G.cruza(g, suave(limitar(Math.sin(c * 0.33) * 3, 0, 1))); } } });
    b.raiz.position.y += s.y;
  }
}
const TAMANHO = 0.31;
