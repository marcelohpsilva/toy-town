// Liga tudo: cena, sons, oficina e caderno. A interface em React só conversa com esta classe.
import type { Anim, Tela } from './cena/mundo';
import { Mundo } from './cena/mundo';
import { Caderno } from './nucleo/caderno';
import { Encomendas } from './som/encomendas';
import { planejarFala } from './som/fala';
import { ABERTURA, Motor, ordemDeFabricacao } from './som/motor';
import { receita, type NomeSom } from './som/receitas';

export type Aba = Tela | 'sons';
export interface MedidaDaCena { qps: number; pior: number; triangulos: number; pecas: number; nitidez: number }
export interface Estado {
  fase: 'carregando' | 'entrada' | 'jogo';
  aba: Aba; tela: Tela; anim: Anim;
  /** Muda a cada recomeço, para a barrinha de tempo reiniciar. */
  vez: number;
  duracao: number;
  girar: boolean;
  detalhe: Mundo['detalhe'];
  sonsProntos: number; sonsTotal: number;
  /** Milissegundos desde o toque no link: primeiro quadro, Bolinhas pronta e todos os sons prontos. */
  abriuEm: number; bolinhasEm: number; sonsEm: number;
}

export class Jogo {
  readonly mundo: Mundo;
  readonly motor = new Motor();
  readonly caderno = new Caderno();
  private oficina: Encomendas;
  private ouvintes = new Set<() => void>();
  estado: Estado;
  medidas: Record<string, MedidaDaCena> = {};
  private antes = 0;
  private rodando = true;
  private faltaParaAbrir = new Set<NomeSom>(ABERTURA);
  private primeiroQuadro = 0;

  constructor(palco: HTMLElement) {
    this.mundo = new Mundo(palco, null);
    this.mundo.som = this.motor;
    this.mundo.escolher('palhaco', 'guardado');
    const ordem = ordemDeFabricacao();
    this.estado = { fase: 'carregando', aba: 'palhaco', tela: 'palhaco', anim: 'guardado', vez: 0, duracao: 1, girar: false, detalhe: 'auto', sonsProntos: 0, sonsTotal: ordem.length, abriuEm: 0, bolinhasEm: 0, sonsEm: 0 };
    this.mundo.aoMudar = (tela, anim) => { this.medir(); this.mudar({ tela, anim, vez: this.estado.vez + 1, duracao: anim === 'correr' ? this.mundo.duracao() * 12 : this.mundo.duracao() }); };
    this.mundo.palco.aoTocar = (x, y) => { if (this.estado.fase === 'jogo') this.mundo.cutucar(x, y); else this.entrar(); };
    this.caderno.aoMudar = () => { this.aplicarPreferencias(); this.avisar(); };
    this.aplicarPreferencias();
    void this.caderno.ligarBanco();

    this.oficina = new Encomendas((e) => {
      if (e.tipo === 'malha') { this.mundo.receberNivel(e.nivel, e.malhas); if (e.nivel === 0) this.mudar({ bolinhasEm: performance.now() }); return; }
      this.motor.guardar(e.nome, e.variacao, e.onda);
      this.faltaParaAbrir.delete(e.nome);
      const n = ++this.estado.sonsProntos;
      if (n === this.estado.sonsTotal) this.mudar({ sonsEm: performance.now() });
      else if (n % 24 === 0) this.avisar();
    });
    ordem.forEach(([nome, variacao], i) => {
      if (i === ABERTURA.length) this.oficina.pedir({ tipo: 'malha', nivel: 0 });
      if (i === 20) this.oficina.pedir({ tipo: 'malha', nivel: 1 });
      this.oficina.pedir({ tipo: 'som', nome, variacao });
    });

    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.medir(); this.motor.pausar(); } else { this.antes = 0; void this.motor.retomar(); } });
    window.addEventListener('pageshow', () => void this.motor.retomar());
    // depois de uma ligação ou da tela bloqueada, o iPhone só devolve o áudio num toque
    for (const ev of ['touchend', 'click'] as const) window.addEventListener(ev, () => { if (this.motor.ctx && !this.motor.ligado) void this.motor.retomar(); }, { passive: true });
    const comecar = () => requestAnimationFrame(this.quadro);
    void Promise.race([this.mundo.preparar(), new Promise((r) => setTimeout(r, 3000))]).then(comecar, comecar);
  }

  // ---------- quadro a quadro ----------
  private quadro = (agora: number): void => {
    if (!this.rodando) return;
    requestAnimationFrame(this.quadro);
    const passou = this.antes ? agora - this.antes : 16.7;
    this.antes = agora;
    this.mundo.avancar(Math.min(0.05, passou / 1000));
    this.mundo.desenhar();
    if (passou < 1000) this.mundo.palco.contar(passou);
    if (this.estado.fase !== 'carregando') return;
    const t = performance.now();
    this.primeiroQuadro ||= t;
    if (!this.faltaParaAbrir.size || t - this.primeiroQuadro > 2500) this.mudar({ fase: 'entrada', abriuEm: t });
  };
  /** Para os testes, que andam o relógio na mão. */
  parar(): void { this.rodando = false; }

  // ---------- comandos da interface ----------
  /** O primeiro toque: libera o áudio e solta o palhaço. */
  entrar(): void {
    if (this.estado.fase !== 'entrada') return;
    this.mudar({ fase: 'jogo' });
    const abrir = () => this.mundo.escolher('palhaco', 'surpresa');
    // o som precisa estar ligado quando a mola saltar, mas a cena não espera por ele para sempre
    void Promise.race([this.motor.ligar(), new Promise((r) => setTimeout(r, 350))]).then(abrir, abrir);
  }
  abrirAba(aba: Aba): void {
    if (aba === this.estado.aba) return;
    const m = this.mundo;
    m.quieto = aba === 'sons';
    this.motor.calar(0.12);
    this.mudar({ aba });
    if (aba === 'sons') { this.motor.musica(false); m.escolher(m.tela === 'juntos' ? 'palhaco' : m.tela, 'parado'); }
    else { m.escolher(aba, aba === 'juntos' ? 'encontro' : 'parado'); if (aba !== 'juntos') this.motor.musica(m.comMusica); }
  }
  atuar(anim: Anim): void {
    this.motor.calar(0.08);
    this.motor.musica(this.mundo.comMusica);
    this.mundo.escolher(this.mundo.tela, anim);
  }
  /** Mesa de sons: mostra o dono do som e toca. Devolve a variação que saiu. */
  provar(nome: NomeSom, variacao?: number): number {
    const r = receita(nome), m = this.mundo, tela: Tela = r.dono === 'Bolinhas' ? 'bolinhas' : r.dono === 'Palhaço de mola' ? 'palhaco' : m.tela;
    this.motor.calar(0.03);
    if (nome === 'musica') { this.motor.musica(!this.motor.tocandoMusica); return 1; }
    this.motor.musica(false);
    if (tela !== m.tela) m.escolher(tela, 'parado');
    const t = this.motor.tocar(nome, { variacao });
    if (!t) return 0;
    if (r.fala && r.dono === 'Palhaço de mola') m.palhaco.falar(planejarFala(r.fala, t.variacao));
    else if (r.dono === 'Bolinhas') m.bolinhas.cutucar();
    else if (r.dono === 'Palhaço de mola') m.palhaco.cutucar('corpo');
    return t.variacao;
  }
  girar(sim: boolean): void { this.mundo.palco.girar = sim; this.mudar({ girar: sim }); }
  detalhar(detalhe: Mundo['detalhe']): void { this.mundo.detalhe = detalhe; this.mundo.acertarDetalhe(); this.mundo.palco.zerarMedida(); this.mudar({ detalhe }); }

  private aplicarPreferencias(): void {
    const { pref } = this.caderno, v = this.motor.volumes;
    v.efeitos = pref.efeitos; v.vozes = pref.vozes; v.musica = pref.musica;
    this.motor.mudo = pref.mudo;
    if (this.motor.mesmoNoSilencioso !== pref.mesmoNoSilencioso) this.motor.tocarNoSilencioso(pref.mesmoNoSilencioso);
    this.motor.acertarVolumes();
    const quer = pref.musica > 0.01;
    if (quer !== this.mundo.comMusica) { this.mundo.comMusica = quer; if (this.estado?.fase === 'jogo' && this.estado.aba !== 'sons') this.motor.musica(quer); }
  }

  // ---------- medições ----------
  /** Anota o desempenho da cena que está terminando. */
  private medir(): void {
    const { palco, tela, anim } = this.mundo, m = palco.medida;
    if (!this.estado || this.estado.fase !== 'jogo' || !palco.medidaValida) return;
    this.medidas[`${tela}/${anim}`] = { qps: Math.round(m.qps), pior: Math.round(m.pior), triangulos: m.triangulos, pecas: m.chamadas, nitidez: m.nitidez };
    this.caderno.medir(this.relatorio());
  }
  relatorio(): Record<string, unknown> {
    const ios = navigator.userAgent.match(/OS (\d+[_\d]*) like Mac/)?.[1]?.replaceAll('_', '.');
    return { quando: new Date().toISOString(), aparelho: ios ? `iOS ${ios}` : navigator.platform, tela: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, primeiroQuadroEmMs: Math.round(this.primeiroQuadro), abriuEmMs: Math.round(this.estado.abriuEm), bolinhasEmMs: Math.round(this.estado.bolinhasEm), sonsEmMs: Math.round(this.estado.sonsEm), oficinaMs: Math.round(this.oficina.gasto), detalhe: this.estado.detalhe, cenas: this.medidas };
  }

  // ---------- avisos para o React ----------
  private mudar(e: Partial<Estado>): void { this.estado = { ...this.estado, ...e }; for (const f of this.ouvintes) f(); }
  private avisar(): void { this.estado = { ...this.estado }; for (const f of this.ouvintes) f(); }
  ouvir = (f: () => void): (() => void) => { this.ouvintes.add(f); return () => this.ouvintes.delete(f); };
}
