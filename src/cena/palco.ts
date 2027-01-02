// Desenha a cena: câmera com o dedo, quadros por segundo e nitidez que se ajusta ao aparelho.
import * as THREE from 'three';
import { aproximar, limitar, misturar } from '../nucleo/matematica';
import { CAMERA, Mapa } from './mapa';

export interface Enquadro {
  /** Centro do que precisa aparecer e metade da largura e da altura. */
  x: number; y: number; z: number; meiaLargura: number; meiaAltura: number;
  /** Altura e lado de onde a câmera olha, em radianos. */
  elevacao: number; lado?: number;
  /** Quanto o dedo pode girar para cada lado, em radianos. Sem isto, a câmera dá a volta inteira. */
  folga?: number;
  /** A câmera é do jogador: vale a posição dele no mapa da cidade, e o resto do enquadramento não conta. */
  mapa?: boolean;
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
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.05, 260);
  private alvo = new THREE.Vector3();
  private atual = { x: 0, y: 1, z: 0, d: 6, el: 0.2, az: 0 };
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
  /** A câmera da cidade. Cenas que pedem a câmera emprestada nunca mexem nela: ao devolver, o jogador está onde parou. */
  readonly mapa = new Mapa();
  /** A tela mostra a cidade: os dedos movem o mapa, mesmo com a câmera emprestada. */
  naCidade = false;
  /** Onde fica, na cidade, o ponto zero da cena. Muda quando a caixa da tela muda, e a câmera nem percebe. */
  readonly origem = { x: 0, z: 0 };
  /** O jogador puxou a câmera durante uma cena: ela é dele de novo. */
  aoAssumir: () => void = () => {};
  /** A câmera já chegou ao mapa: daqui em diante ela acompanha o dedo sem atraso. */
  private colada = false;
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
    this.mapa.aoGirar = (r) => this.aoGirar(r);
    this.mapa.aoMexer = () => this.assumir();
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
      if (this.naCidade && this.preso === null) { try { cv.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } const [x, y] = this.local(e); this.mapa.descer(e.pointerId, x, y, performance.now()); return; }
      if (this.preso !== null) { try { cv.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ } this.vLado = 0; this.andou = 0; this.desceu = performance.now(); return; }
      this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch { /* dedo já saiu */ }
      if (this.dedos.size === 1) { this.andou = 0; this.desceu = performance.now(); }
      if (this.dedos.size === 2) { this.pinca = meio(); this.andou = 99; }
      this.vLado = 0;
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.preso) { this.presoEm = { x: e.clientX, y: e.clientY }; this.aoArrastar(e.clientX, e.clientY); return; }
      if (this.naCidade) { const [x, y] = this.local(e); this.mapa.mover(e.pointerId, x, y, performance.now()); return; }
      const d = this.dedos.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (this.dedos.size === 1) {
        this.andou += Math.abs(dx) + Math.abs(dy);
        if (this.andou < 6) return;
        this.lado -= dx * 0.009; this.alto += dy * 0.006; this.vLado = -dx * 0.009; this.aoGirar(dx * 0.009);
      } else if (this.dedos.size === 2) {
        const m = meio();
        if (this.pinca > 0) this.zoom = limitar(this.zoom * (this.pinca / m), 0.5, this.enquadro.folga ? 1.15 : 1.7);
        this.pinca = m;
      }
    });
    const solta = (e: PointerEvent) => {
      if (this.mapa.subir(e.pointerId, performance.now(), e.type !== 'pointerup')) { if (this.naCidade) this.aoTocar(e.clientX, e.clientY); return; }
      const solto = this.dedos.delete(e.pointerId);
      // um toque cancelado pode chegar sem lugar: vale o último
      if (e.pointerId === this.preso) { const { x, y } = e.type === 'pointerup' ? { x: e.clientX, y: e.clientY } : this.presoEm; this.preso = null; this.aoSoltar(x, y); return; }
      if (!solto) return;
      if (e.type === 'pointerup' && this.andou < 8 && performance.now() - this.desceu < 450) this.aoTocar(e.clientX, e.clientY);
    };
    cv.addEventListener('pointerup', solta);
    cv.addEventListener('pointercancel', solta);
    // uma ligação ou a tela bloqueada tiram o dedo sem avisar: perder a captura também solta
    cv.addEventListener('lostpointercapture', solta);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.largarDedos(); });
    for (const q of ['blur', 'pagehide']) globalThis.addEventListener?.(q, () => this.largarDedos());
    // o Safari ainda tenta aproximar a página inteira com dois dedos ou dois toques
    for (const q of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(q, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => { if ((e as TouchEvent).touches?.length > 1) e.preventDefault(); }, { passive: false });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (this.naCidade) { const [x, y] = this.local(e); this.mapa.rodar(e.deltaY * 0.0012, x, y); return; } this.zoom = limitar(this.zoom * Math.exp(e.deltaY * 0.001), 0.5, this.enquadro.folga ? 1.15 : 1.7); }, { passive: false });
  }

  /** Esquece todos os dedos anotados e solta o que a cena estiver segurando. */
  private largarDedos(): void {
    this.dedos.clear(); this.mapa.largar();
    if (this.preso === null) return;
    this.preso = null; this.aoSoltar(this.presoEm.x, this.presoEm.y);
  }
  private local(e: { clientX: number; clientY: number }): [number, number] { const r = this.ren.domElement.getBoundingClientRect?.(); return [e.clientX - (r?.left ?? 0), e.clientY - (r?.top ?? 0)]; }
  /** O jogador pegou a câmera. Se ela estava com uma cena, ele continua de onde ela parou. */
  private assumir(): void {
    if (!this.naCidade) return;
    if (!this.colada) this.mapa.tomar(this.atual);
    this.colada = true;
    if (!this.enquadro.mapa) { this.enquadro = { ...this.enquadro, mapa: true }; this.aoAssumir(); }
  }
  get comOJogador(): boolean { return !!this.enquadro.mapa; }

  enquadrar(e: Enquadro, voltar = true): void {
    if (!e.mapa || !this.enquadro.mapa) this.colada = false;
    this.enquadro = e;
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
    const tv = Math.tan((this.camera.fov * Math.PI) / 360), th = tv * this.camera.aspect;
    if (this.naCidade) { this.naRua(dt, tv, util, utilL); return; }
    const cabe = caber(e, Math.max(e.meiaLargura / (th * utilL), e.meiaAltura / (tv * util)), tv * util), a = this.atual, k = dt ? aproximar(7, dt) : 1;
    a.x = misturar(a.x, e.x + this.passo.x, k); a.y = misturar(a.y, e.y, k); a.z = misturar(a.z, cabe.z + this.passo.z, k); a.d = misturar(a.d, cabe.d * this.zoom, k); a.el = misturar(a.el, e.elevacao, k);
    const el = a.el + this.alto, az = lado + (e.lado ?? 0);
    a.az = az; this.olhar(a.x, a.y, a.z, a.d, el, az, dt);
  }
  /** A cidade: a câmera é do jogador ou está emprestada a uma cena. As contas são no chão da cidade, e a cena recebe descontada a origem dela. */
  private naRua(dt: number, tv: number, util: number, utilL: number): void {
    const e = this.enquadro, m = this.mapa, a = this.atual, k = dt ? aproximar(7, dt) : 1;
    m.lente = { L: this.L, H: this.H, dx: -this.margem.esquerda / 2, dy: (this.margem.base - this.margem.topo) / 2, tv };
    m.avancar(dt);
    if (e.mapa) {
      if (this.colada || !dt) { this.colada = true; Object.assign(a, { x: m.x, y: CAMERA.chao + m.sobraY, z: m.z, d: m.d, el: m.el, az: m.az }); }
      else {
        const giro = Math.atan2(Math.sin(m.az - a.az), Math.cos(m.az - a.az));
        a.x = misturar(a.x, m.x, k); a.y = misturar(a.y, CAMERA.chao, k); a.z = misturar(a.z, m.z, k); a.d = misturar(a.d, m.d, k); a.el = misturar(a.el, m.el, k); a.az += giro * k;
        if (Math.hypot(a.x - m.x, a.z - m.z) < 0.01 && Math.abs(a.d - m.d) < 0.02 && Math.abs(giro) < 0.002) this.colada = true;
      }
    } else {
      const th = tv * this.camera.aspect, d = Math.max(e.meiaLargura / (th * utilL), e.meiaAltura / (tv * util)), giro = Math.atan2(Math.sin((e.lado ?? 0) - a.az), Math.cos((e.lado ?? 0) - a.az));
      a.x = misturar(a.x, e.x + this.origem.x + this.passo.x, k); a.y = misturar(a.y, e.y, k); a.z = misturar(a.z, e.z + this.origem.z + this.passo.z, k); a.d = misturar(a.d, d, k); a.el = misturar(a.el, e.elevacao, k); a.az += giro * k;
    }
    this.olhar(a.x - this.origem.x, a.y, a.z - this.origem.z, a.d, a.el, a.az, dt);
  }
  private olhar(x: number, y: number, z: number, d: number, el: number, az: number, dt: number): void {
    this.distancia = d;
    this.tremor *= Math.exp(-dt * 6);
    const tr = this.tremor * Math.min(d, 30) * 0.012, tt = performance.now(), perto = limitar(d * 0.02, 0.05, 0.5);
    // de longe, um plano de corte tão perto faria o chão piscar
    if (Math.abs(this.camera.near - perto) > 0.02) { this.camera.near = perto; this.camera.updateProjectionMatrix(); }
    this.camera.position.set(x + Math.sin(az) * Math.cos(el) * d + tr * Math.sin(tt * 0.071), Math.max(0.06, y + Math.sin(el) * d + tr * Math.cos(tt * 0.083)), z + Math.cos(az) * Math.cos(el) * d);
    this.camera.lookAt(this.alvo.set(x, y, z));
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
  sombraParada = false;
  private vezDaSombra = false; private sombraEm = 0;
  desenhar(cena: THREE.Scene): void {
    const a = performance.now(), { shadowMap } = this.ren;
    shadowMap.autoUpdate = !this.sombraAlternada;
    if (this.sombraParada) { /* de longe a sombra fica como estava: ninguém vê, e é um terço do trabalho */ } else if ((this.vezDaSombra = !this.vezDaSombra) || a - this.sombraEm > 100) { shadowMap.needsUpdate = true; this.sombraEm = a; }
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
