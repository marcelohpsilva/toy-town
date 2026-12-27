// Desenha a cena: câmera com o dedo, quadros por segundo e nitidez que se ajusta ao aparelho.
import * as THREE from 'three';
import { aproximar, limitar, misturar } from '../nucleo/matematica';

export interface Enquadro {
  /** Centro do que precisa aparecer e metade da largura e da altura. */
  x: number; y: number; z: number; meiaLargura: number; meiaAltura: number;
  /** Altura e lado de onde a câmera olha, em radianos. */
  elevacao: number; lado?: number;
  /** Quanto o dedo pode girar para cada lado, em radianos. Sem isto, a câmera dá a volta inteira. */
  folga?: number;
  /** Com a câmera perto, um dedo passeia pela cena, até esta distância do centro, em vez de girar. */
  passeia?: { x: number; z: number };
  /** Com a caixa inteira na tela, um dedo para o lado puxa a caixa vizinha em vez de girar a câmera. */
  desliza?: boolean;
  /** O que não pode sair da tela, do fundo até a beira da frente. Numa tela baixa a câmera escorrega e recua só o que faltar. */
  cabe?: { fundo: { y: number; z: number }; beira: { y: number; z: number } };
}
/** A menor distância, a partir de `d`, e o centro mais perto do pedido em que o fundo e a beira cabem. `meia`: tangente da metade da altura livre. */
export function caber(e: Enquadro, d: number, meia: number): { d: number; z: number } {
  if (!e.cabe) return { d, z: e.z };
  const s = Math.sin(e.elevacao), c = Math.cos(e.elevacao), { fundo, beira } = e.cabe, f = fundo.y - e.y, b = beira.y - e.y;
  for (;; d *= 1.02) {
    // até onde a beira pode ficar do centro sem passar do limite de baixo
    const z = Math.max(e.z, beira.z - (b * (c - meia * s) + meia * d) / (s + meia * c)), q = fundo.z - z;
    if (f * c - q * s <= meia * (d - q * c - f * s) || d > 60) return { d, z };
  }
}

export interface Medida { qps: number; pior: number; ms: number; triangulos: number; chamadas: number; nitidez: number }

export class Palco {
  readonly ren: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.05, 90);
  private alvo = new THREE.Vector3();
  private atual = { x: 0, y: 1, z: 0, d: 6, el: 0.2 };
  private enquadro: Enquadro = { x: 0, y: 1, z: 0, meiaLargura: 1.6, meiaAltura: 1.3, elevacao: 0.16 };
  private lado = 0; private alto = 0; private zoom = 1;
  private vLado = 0;
  private dedos = new Map<number, { x: number; y: number }>();
  private pinca = 0; private andou = 0; private desceu = 0;
  /** Espaço ocupado por botões e papéis em cima, embaixo e à esquerda, em pixels. */
  margem = { topo: 0, base: 0, esquerda: 0 };
  girar = false;
  distancia = 6;
  private L = 1; private H = 1; private nitidez: number;
  private quadros: number[] = [];
  private lento = 0;
  medida: Medida = { qps: 0, pior: 0, ms: 0, triangulos: 0, chamadas: 0, nitidez: 1 };
  aoTocar: (x: number, y: number) => void = () => {};
  /** A cena pode ficar com o dedo. Aí ele arrasta coisas em vez de girar a câmera. */
  aoPegar: (x: number, y: number) => boolean = () => false;
  aoArrastar: (x: number, y: number) => void = () => {};
  aoSoltar: (x: number, y: number) => void = () => {};
  /** O dedo empurrou a caixa para o lado: -1 pede a anterior, 1 a seguinte. Falso quando não há vizinha, e ela volta. */
  aoDeslizar: (dir: 1 | -1) => boolean = () => false;
  /** Dois dedos se fechando além do limite: o jogador quer ver a cidade inteira. */
  aoAfastar: () => void = () => {};
  /** Quanto dura o deslize, e quantos metros a caixa anda até sair da tela. */
  private static readonly DESLIZE = { sai: 0.16, entra: 0.26, longe: 8 } as const;
  private desl: { t: number; dir: 1 | -1; de: number; troca: (() => void) | null } | null = null;
  private puxa = 0; private vPuxa = 0; private afastou = 0;
  /** Troca o que está na tela com a caixa saindo por um lado e a nova entrando pelo outro. */
  deslizar(dir: 1 | -1, troca: () => void): void { this.desl?.troca?.(); this.desl = { t: 0, dir, de: this.puxa, troca }; this.puxa = 0; }
  get deslizando(): boolean { return !!this.desl; }
  /** Deslocamento da câmera, para o lado, neste quadro. */
  private lateral(dt: number): number {
    const q = this.desl, { sai, entra, longe } = Palco.DESLIZE;
    if (!q) { if (!this.dedos.size) this.puxa *= Math.exp(-dt * 14); return this.puxa; }
    q.t += dt; if (q.t < sai) { const u = q.t / sai; return q.de + (longe * q.dir - q.de) * u * u; }
    if (q.troca) { const f = q.troca; q.troca = null; f(); }
    const u = Math.min(1, (q.t - sai) / entra); if (u >= 1) this.desl = null; return -longe * q.dir * (1 - u) ** 3;
  }
  /** Quanto o dedo girou a câmera agora, em radianos. */
  aoGirar: (radianos: number) => void = () => {};
  /** O dedo que a cena pegou. Vazio é `null`, nunca um número: o iPhone numera os dedos com qualquer inteiro, até negativo. */
  private preso: number | null = null;
  /** Onde estava esse dedo pela última vez. */
  private presoEm = { x: 0, y: 0 };

  constructor(readonly caixa: HTMLElement) {
    this.ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.ren.shadowMap.enabled = true;
    this.ren.shadowMap.type = THREE.PCFShadowMap;
    this.nitidez = Math.min(devicePixelRatio || 1, 2);
    const cv = this.ren.domElement;
    cv.className = 'cena';
    cv.setAttribute('aria-label', 'Cena em 3D. Arraste para girar, toque nos bonecos para eles reagirem.');
    caixa.prepend(cv);
    new ResizeObserver(() => this.medir()).observe(caixa);
    this.medir();
    this.ouvirDedos(cv);
  }

  private medir(): void {
    this.L = this.caixa.clientWidth || 1;
    this.H = this.caixa.clientHeight || 1;
    this.novoTamanho = true;
    this.camera.aspect = this.L / this.H;
    this.camera.updateProjectionMatrix();
  }

  private ouvirDedos(cv: HTMLCanvasElement): void {
    const meio = () => { const [a, b] = [...this.dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    cv.addEventListener('pointerdown', (e) => {
      // o primeiro dedo de um toque novo: se ainda há outro anotado, o aparelho não avisou que ele saiu
      if (e.isPrimary) this.largarDedos();
      if (this.preso === null && !this.dedos.size && this.aoPegar(e.clientX, e.clientY)) { this.preso = e.pointerId; this.presoEm = { x: e.clientX, y: e.clientY }; }
      if (this.preso !== null) { try { cv.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } this.vLado = 0; this.andou = 0; this.desceu = performance.now(); return; }
      this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ }
      if (this.dedos.size === 1) { this.andou = 0; this.desceu = performance.now(); }
      if (this.dedos.size === 2) { this.pinca = meio(); this.andou = 99; this.afastou = 0; this.puxa = 0; }
      this.vLado = 0;
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.preso) { this.presoEm = { x: e.clientX, y: e.clientY }; this.aoArrastar(e.clientX, e.clientY); return; }
      const d = this.dedos.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (this.dedos.size === 1) {
        this.andou += Math.abs(dx) + Math.abs(dy);
        if (this.andou < 6) return;
        if (this.enquadro.passeia && this.zoom < 0.97) { this.passear(dx, dy); return; }
        if (this.enquadro.desliza && !this.desl) { const u = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.atual.d) / this.H; this.puxa = limitar(this.puxa - dx * u, -4, 4); this.vPuxa = 0.6 * this.vPuxa - 0.4 * dx; this.alto += dy * 0.004; return; }
        this.lado -= dx * 0.009; this.alto += dy * 0.006; this.vLado = -dx * 0.009; this.aoGirar(dx * 0.009);
      } else if (this.dedos.size === 2) {
        const m = meio();
        if (this.pinca > 0 && this.pinca > m && this.zoom >= (this.enquadro.folga ? 1.15 : 1.7) - 0.01 && (this.afastou += this.pinca - m) > 34) { this.afastou = -1e9; this.aoAfastar(); }
        if (this.pinca > 0) this.zoom = limitar(this.zoom * (this.pinca / m), 0.5, this.enquadro.folga ? 1.15 : 1.7);
        this.pinca = m;
        if (this.enquadro.passeia) this.passear(dx / 2, dy / 2);
      }
    });
    const solta = (e: PointerEvent) => {
      const solto = this.dedos.delete(e.pointerId);
      // um toque cancelado pode chegar sem lugar: vale o último
      if (e.pointerId === this.preso) { const { x, y } = e.type === 'pointerup' ? { x: e.clientX, y: e.clientY } : this.presoEm; this.preso = null; this.aoSoltar(x, y); return; }
      if (!solto) return;
      if (!this.dedos.size && this.enquadro.desliza && !this.desl && this.puxa) { const d = Math.abs(this.puxa) > 0.9 || Math.abs(this.vPuxa) > 7 ? (Math.sign(Math.abs(this.puxa) > 0.9 ? this.puxa : this.vPuxa) as 1 | -1) : 0; this.vPuxa = 0; if (d && this.aoDeslizar(d)) return; }
      if (e.type === 'pointerup' && this.andou < 8 && performance.now() - this.desceu < 450) this.aoTocar(e.clientX, e.clientY);
    };
    cv.addEventListener('pointerup', solta);
    cv.addEventListener('pointercancel', solta);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.largarDedos(); });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom = limitar(this.zoom * Math.exp(e.deltaY * 0.001), 0.5, this.enquadro.folga ? 1.15 : 1.7); }, { passive: false });
  }

  /** Esquece todos os dedos anotados e solta o que a cena estiver segurando. */
  private largarDedos(): void {
    this.dedos.clear();
    if (this.preso === null) return;
    this.preso = null; this.aoSoltar(this.presoEm.x, this.presoEm.y);
  }
  /** Arrasta a cena com o dedo: o ponto que ele tocou fica embaixo dele. */
  private passear(dx: number, dy: number): void {
    const u = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.atual.d) / this.H, az = this.lado + (this.enquadro.lado ?? 0), c = Math.cos(az), s = Math.sin(az), fundo = (dy * u) / Math.max(0.35, Math.sin(this.atual.el + this.alto));
    this.desvio.x -= c * dx * u + s * fundo; this.desvio.z -= -s * dx * u + c * fundo;
  }
  /** Quanto o dedo já arrastou a cena para fora do centro. */
  private desvio = { x: 0, z: 0 };

  enquadrar(e: Enquadro, voltar = true): void {
    this.enquadro = e;
    if (voltar || !e.passeia) this.desvio.x = this.desvio.z = 0;
    if (voltar) { this.lado = Math.atan2(Math.sin(this.lado), Math.cos(this.lado)); this.voltando = true; this.zoom = 1; }
  }
  get enquadroAtual(): Enquadro { return this.enquadro; }
  private voltando = false;
  /** Quanto a câmera acompanha quem está andando, em relação ao enquadramento. */
  readonly passo = { x: 0, z: 0 };
  /** Tremida curta da câmera, para o bóing grande. */
  tremer(forca: number): void { this.tremor = forca; }
  private tremor = 0;

  moverCamera(dt: number): void {
    const e = this.enquadro, util = Math.max(0.3, (this.H - this.margem.topo - this.margem.base) / this.H), utilL = Math.max(0.3, (this.L - this.margem.esquerda) / this.L);
    if (this.dedos.size) this.voltando = false;
    if (this.voltando) {
      const k = aproximar(6, dt);
      this.lado *= 1 - k; this.alto *= 1 - k;
      if (Math.abs(this.lado) < 0.002) this.voltando = false;
    } else if (!this.dedos.size) {
      this.lado += this.vLado; this.vLado *= Math.exp(-dt * 5);
      if (this.girar) this.lado += dt * 0.5;
    }
    this.alto = limitar(this.alto, 0.03 - e.elevacao, 1.15 - e.elevacao);
    // câmera com cerca: passa um pouco do limite enquanto o dedo puxa e volta quando ele solta
    let lado = this.lado;
    if (e.folga && Math.abs(lado) > e.folga) {
      const s = Math.sign(lado), sobra = Math.abs(lado) - e.folga;
      if (!this.dedos.size) { this.vLado = 0; this.lado = lado = s * (e.folga + sobra * (1 - aproximar(9, dt))); } else lado = s * (e.folga + 0.2 * (1 - Math.exp(-sobra / 0.35)));
    }
    if (e.passeia) { const k = limitar((1 - this.zoom) / 0.5, 0, 1); this.desvio.x = limitar(this.desvio.x, -e.passeia.x * k, e.passeia.x * k); this.desvio.z = limitar(this.desvio.z, -e.passeia.z * k, e.passeia.z * k); }
    const tv = Math.tan((this.camera.fov * Math.PI) / 360), th = tv * this.camera.aspect;
    const cabe = caber(e, Math.max(e.meiaLargura / (th * utilL), e.meiaAltura / (tv * util)), tv * util), a = this.atual, k = dt ? aproximar(7, dt) : 1;
    a.x = misturar(a.x, e.x + this.passo.x + this.desvio.x, k); a.y = misturar(a.y, e.y, k); a.z = misturar(a.z, cabe.z + this.passo.z + this.desvio.z, k); a.d = misturar(a.d, cabe.d * this.zoom, k); a.el = misturar(a.el, e.elevacao, k);
    const lat = this.lateral(dt), el = a.el + this.alto, az = lado + (e.lado ?? 0);
    this.distancia = a.d;
    this.tremor *= Math.exp(-dt * 6);
    const tr = this.tremor * a.d * 0.012, tt = performance.now();
    this.camera.position.set(a.x + lat + Math.sin(az) * Math.cos(el) * a.d + tr * Math.sin(tt * 0.071), Math.max(0.06, a.y + Math.sin(el) * a.d + tr * Math.cos(tt * 0.083)), a.z + Math.cos(az) * Math.cos(el) * a.d);
    this.camera.lookAt(this.alvo.set(a.x + lat, a.y, a.z));
    // centraliza no espaço livre entre os botões
    const desvio = (this.margem.base - this.margem.topo) / 2;
    this.camera.setViewOffset(this.L, this.H, -this.margem.esquerda / 2, desvio, this.L, this.H);
    this.camera.updateMatrixWorld();
  }

  /** Conta os quadros e, se o aparelho não acompanhar, baixa um pouco a nitidez. */
  contar(intervalo: number): void {
    const q = this.quadros;
    q.push(intervalo);
    if (q.length > 90) q.shift();
    if (q.length < 20) return;
    const soma = q.reduce((s, v) => s + v, 0), ord = [...q].sort((a, b) => b - a), lentos = ord.slice(0, Math.max(1, Math.round(q.length * 0.05)));
    this.medida.qps = (q.length * 1000) / soma;
    this.medida.pior = 1000 / (lentos.reduce((s, v) => s + v, 0) / lentos.length);
    this.medida.nitidez = this.nitidez;
    if (this.teste) {
      if (q.length < 60) return;
      // se menos nitidez não deu mais quadros, o limite é do aparelho (modo de pouca energia): devolve a nitidez
      if (this.medida.qps < this.teste.qps * 1.12) { this.limitado = true; this.nitidez = this.teste.nitidez; q.length = 0; this.medir(); }
      this.teste = null;
      return;
    }
    this.lento = this.medida.qps < 40 && !this.limitado ? this.lento + intervalo : 0;
    if (this.lento > 2500 && this.nitidez > 1.3) { this.teste = { qps: this.medida.qps, nitidez: this.nitidez }; this.nitidez = Math.max(1.25, this.nitidez - 0.35); this.lento = 0; q.length = 0; this.medir(); }
  }
  private teste: { qps: number; nitidez: number } | null = null;
  private limitado = false;

  /** Mudar o tamanho apaga o que está na tela. Por isso espera a hora de desenhar, senão a cena pisca. */
  private novoTamanho = true;
  /** Com muita coisa pequena em cena, a sombra se refaz em quadros alternados: é quase metade das chamadas de desenho, e o atraso não chega a um pixel. */
  sombraAlternada = false;
  private vezDaSombra = false; private sombraEm = 0;
  desenhar(cena: THREE.Scene): void {
    const a = performance.now(), { shadowMap } = this.ren;
    shadowMap.autoUpdate = !this.sombraAlternada;
    if ((this.vezDaSombra = !this.vezDaSombra) || a - this.sombraEm > 100) { shadowMap.needsUpdate = true; this.sombraEm = a; }
    if (this.novoTamanho) { this.novoTamanho = false; this.ren.setPixelRatio(this.nitidez); this.ren.setSize(this.L, this.H, false); }
    this.ren.render(cena, this.camera);
    this.medida.ms = misturar(this.medida.ms || performance.now() - a, performance.now() - a, 0.1);
    this.medida.triangulos = this.ren.info.render.triangles;
    this.medida.chamadas = this.ren.info.render.calls;
  }

  /** Já houve quadros suficientes para o número valer? */
  get medidaValida(): boolean { return this.quadros.length >= 60; }
  /** Volta a contar do zero, por exemplo ao trocar de cena. */
  zerarMedida(): void { this.quadros.length = 0; this.lento = 0; }
}
