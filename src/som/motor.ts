// Toca os sons: três volumes separados, no máximo oito ao mesmo tempo e nunca a mesma variação duas vezes seguidas.
import { TAXA, esticar, type OndaCurta } from './dsp';
import { NOMES, receita, sortearVariacao, type Canal, type NomeSom } from './receitas';

export interface Pedido {
  /** Daqui a quantos segundos. */
  quando?: number;
  vol?: number;
  /** Semitons acima ou abaixo. */
  tom?: number;
  /** De dentro da caixa. */
  abafado?: boolean;
  variacao?: number;
}
interface Tocando { nome: NomeSom; fonte: AudioBufferSourceNode; ganho: GainNode; fim: number; inicio: number; baixo: boolean }
export interface Toque { nome: NomeSom; variacao: number; quando: number; dur: number }

export const MAXIMO = 8;
/** Trechos de uma sessão de áudio do Safari que os tipos padrão ainda não conhecem. */
type ComSessao = Navigator & { audioSession?: { type: string } };

export class Motor {
  ctx: AudioContext | null = null;
  private mestre: GainNode | null = null;
  private canais = {} as Record<Canal, GainNode>;
  private prontos = new Map<string, AudioBuffer>();
  private crus = new Map<string, OndaCurta>();
  private ultima: Partial<Record<NomeSom, number>> = {};
  private tocando: Tocando[] = [];
  private musicaG: GainNode | null = null;
  private querMusica = false;
  volumes: Record<Canal, number> = { efeitos: 0.9, vozes: 0.9, musica: 0.5 };
  mudo = false;
  /** Toca mesmo com a chave do iPhone no silencioso. */
  mesmoNoSilencioso = false;
  /** Chamado a cada som que começa; a mesa de sons e os testes usam. */
  aoTocar: (t: Toque) => void = () => {};

  // ---------- ligar e desligar ----------
  /** Precisa ser chamado dentro de um toque na tela: antes disso o iPhone não deixa sair som. */
  async ligar(): Promise<void> {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
      const m = (this.mestre = ctx.createGain()), seguro = ctx.createDynamicsCompressor();
      // só segura o topo quando vários sons se somam
      seguro.threshold.value = -5; seguro.knee.value = 4; seguro.ratio.value = 14; seguro.attack.value = 0.002; seguro.release.value = 0.12;
      m.connect(seguro).connect(ctx.destination);
      for (const c of ['efeitos', 'vozes', 'musica'] as const) { const g = (this.canais[c] = ctx.createGain()); g.connect(m); }
      this.acertarVolumes();
      this.sessao();
    }
    await this.retomar();
  }
  /** O iPhone interrompe o áudio em ligações, bloqueio de tela e troca de aplicativo. */
  async retomar(): Promise<void> {
    const c = this.ctx;
    if (!c || document.hidden || c.state === 'running') return;
    try { await c.resume(); } catch { /* tenta de novo no próximo toque */ }
    if (this.querMusica && !this.musicaG) this.musica(true);
  }
  pausar(): void { void this.ctx?.suspend().catch(() => {}); }
  get ligado(): boolean { return this.ctx?.state === 'running'; }

  private sessao(): void {
    const s = (navigator as ComSessao).audioSession;
    try { if (s) s.type = this.mesmoNoSilencioso ? 'playback' : 'ambient'; } catch { /* aparelho antigo */ }
  }
  static get temSessao(): boolean { return typeof navigator !== 'undefined' && 'audioSession' in navigator; }
  tocarNoSilencioso(sim: boolean): void { this.mesmoNoSilencioso = sim; this.sessao(); }

  acertarVolumes(): void {
    const c = this.ctx;
    if (!c || !this.mestre) return;
    this.mestre.gain.setTargetAtTime(this.mudo ? 0 : 1, c.currentTime, 0.02);
    for (const k of ['efeitos', 'vozes', 'musica'] as const) this.canais[k].gain.setTargetAtTime(this.volumes[k] ** 1.6, c.currentTime, 0.02);
  }

  // ---------- estoque ----------
  guardar(nome: NomeSom, variacao: number, onda: OndaCurta): void {
    this.crus.set(`${nome}:${variacao}`, onda);
    if (nome === 'musica' && this.querMusica) this.musica(true);
  }
  tem(nome: NomeSom, variacao?: number): boolean {
    if (variacao) return this.crus.has(`${nome}:${variacao}`) || this.prontos.has(`${nome}:${variacao}`);
    return Array.from({ length: receita(nome).variacoes }, (_, i) => i + 1).some((v) => this.tem(nome, v));
  }
  private buffer(nome: NomeSom, variacao: number): AudioBuffer | null {
    const k = `${nome}:${variacao}`, b = this.prontos.get(k);
    if (b) return b;
    const o = this.crus.get(k);
    if (!o || !this.ctx) return null;
    const n = this.ctx.createBuffer(1, o.length, TAXA);
    n.copyToChannel(esticar(o) as Float32Array<ArrayBuffer>, 0);
    this.prontos.set(k, n);
    this.crus.delete(k);
    return n;
  }

  // ---------- tocar ----------
  tocar(nome: NomeSom, { quando = 0, vol = 1, tom = 0, abafado = false, variacao }: Pedido = {}): Toque | null {
    const c = this.ctx;
    if (!c || c.state !== 'running') return null;
    const r = receita(nome);
    let v = variacao ?? sortearVariacao(nome, this.ultima[nome] ?? 0);
    // enquanto a oficina ainda trabalha, usa o que já existe
    if (!this.tem(nome, v)) { const l = Array.from({ length: r.variacoes }, (_, i) => i + 1).filter((x) => this.tem(nome, x)); if (!l.length) return null; v = l.find((x) => x !== this.ultima[nome]) ?? l[0]; }
    const b = this.buffer(nome, v);
    if (!b || !this.abrirVaga(!!r.baixo, quando)) return null;
    this.ultima[nome] = v;
    const t = c.currentTime + Math.max(0, quando), f = c.createBufferSource(), g = c.createGain(), taxa = 2 ** (tom / 12) * (nome === 'musica' ? 1 : 1 + (Math.random() - 0.5) * 0.02);
    f.buffer = b;
    f.playbackRate.value = taxa;
    g.gain.value = vol;
    if (abafado) {
      const p = c.createBiquadFilter();
      p.type = 'lowpass'; p.frequency.value = 720; p.Q.value = 1.1;
      f.connect(p).connect(g);
      g.gain.value = vol * 1.5;
    } else f.connect(g);
    g.connect(this.canais[r.canal]);
    f.start(t);
    const e: Tocando = { nome, fonte: f, ganho: g, inicio: t, fim: t + b.duration / taxa, baixo: !!r.baixo };
    this.tocando.push(e);
    f.onended = () => { this.tocando = this.tocando.filter((x) => x !== e); g.disconnect(); };
    const toque = { nome, variacao: v, quando: Math.max(0, quando), dur: b.duration / taxa };
    this.aoTocar(toque);
    return toque;
  }

  /** Garante lugar para mais um. Sons de fundo cedem a vez; o som novo de fundo desiste se tudo for importante. */
  private abrirVaga(baixo: boolean, quando: number): boolean {
    const t = this.ctx!.currentTime + quando;
    this.tocando = this.tocando.filter((x) => x.fim > this.ctx!.currentTime);
    const ativos = this.tocando.filter((x) => x.fim > t);
    if (ativos.length < MAXIMO - (this.musicaG ? 1 : 0)) return true;
    const alvo = ativos.filter((x) => x.baixo).sort((a, b) => a.inicio - b.inicio)[0] ?? (baixo ? undefined : [...ativos].sort((a, b) => a.fim - b.fim)[0]);
    if (!alvo) return false;
    this.sumir(alvo, 0.03);
    return true;
  }
  private sumir(x: Tocando, seg: number): void {
    const c = this.ctx!, g = x.ganho.gain;
    g.cancelScheduledValues(c.currentTime);
    g.setValueAtTime(g.value, c.currentTime);
    g.linearRampToValueAtTime(0, c.currentTime + seg);
    try { x.fonte.stop(c.currentTime + seg + 0.01); } catch { /* já parou */ }
    this.tocando = this.tocando.filter((y) => y !== x);
  }
  /** Cala tudo, menos a música. Com nomes, cala só aqueles sons. */
  calar(seg = 0.09, nomes?: NomeSom[]): void {
    if (this.ctx) for (const x of [...this.tocando]) if (!nomes || nomes.includes(x.nome)) this.sumir(x, seg);
  }
  get quantos(): number { const t = this.ctx?.currentTime ?? 0; return this.tocando.filter((x) => x.fim > t && x.inicio <= t).length + (this.musicaG ? 1 : 0); }

  // ---------- música ----------
  /** Liga ou corta a bandinha. O corte é seco de propósito: o silêncio faz parte da piada. */
  musica(sim: boolean): void {
    this.querMusica = sim;
    const c = this.ctx;
    if (!c) return;
    if (!sim) { const g = this.musicaG; if (g) { g.gain.setTargetAtTime(0, c.currentTime, 0.012); setTimeout(() => g.disconnect(), 200); } this.musicaG = null; this.fonteMusica?.stop(c.currentTime + 0.12); this.fonteMusica = null; return; }
    if (this.musicaG || this.volumes.musica <= 0) return;
    const b = this.buffer('musica', 1);
    if (!b || c.state !== 'running') return;
    const f = c.createBufferSource(), g = c.createGain();
    f.buffer = b;
    f.loop = true;
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, c.currentTime, 0.25);
    f.connect(g).connect(this.canais.musica);
    f.start();
    this.musicaG = g;
    this.fonteMusica = f;
  }
  /** Fita com a pilha no fim: a bandinha desacelera, desafina e para. */
  derreterMusica(seg: number): void {
    const c = this.ctx, f = this.fonteMusica, g = this.musicaG;
    this.querMusica = false;
    if (!c || !f || !g) return;
    const t = c.currentTime;
    f.playbackRate.setValueAtTime(1, t);
    f.playbackRate.linearRampToValueAtTime(0.62, t + seg * 0.45);
    f.playbackRate.linearRampToValueAtTime(0.06, t + seg);
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.setValueAtTime(g.gain.value, t + seg * 0.75);
    g.gain.linearRampToValueAtTime(0, t + seg);
    f.stop(t + seg + 0.05);
    setTimeout(() => g.disconnect(), (seg + 0.2) * 1000);
    this.musicaG = null;
    this.fonteMusica = null;
  }
  private fonteMusica: AudioBufferSourceNode | null = null;
  get tocandoMusica(): boolean { return !!this.musicaG; }

  /** Atraso entre mandar tocar e o som sair, em segundos. */
  get atraso(): number { const c = this.ctx; return c ? (c.outputLatency || c.baseLatency || 0) : 0; }
}

/** Sons do palhaço saltando da caixa. O botão Entrar espera por eles, para a primeira piada não sair muda. */
export const ABERTURA: NomeSom[] = ['tampaAbre', 'boingGrande', 'tada'];

/** Ordem de fabricação: primeiro uma variação de cada som, começando pelos que aparecem logo. */
export function ordemDeFabricacao(): [NomeSom, number][] {
  const antes: NomeSom[] = [...ABERTURA, 'clique', 'boing', 'cantarola', 'pezinho', 'musica', 'risada', 'risadinha', 'opa', 'latido', 'aperto', 'tampaFecha', 'grito', 'rangido', 'boingFundo'];
  const lista = [...antes, ...NOMES.filter((n) => !antes.includes(n))], saida: [NomeSom, number][] = [];
  const maior = Math.max(...lista.map((n) => receita(n).variacoes));
  for (let v = 1; v <= maior; v++) for (const n of lista) if (v <= receita(n).variacoes) saida.push([n, v]);
  return saida;
}
