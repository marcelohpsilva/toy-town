// Liga tudo: cena, sons, oficina e caderno. A interface em React só conversa com esta classe.
import { CenaAdivinha } from './cena/cenas/adivinha';
import { CenaConsertos } from './cena/cenas/consertos';
import type { CenaMultidao } from './cena/cenas/multidao';
import type { Anim, Tela } from './cena/mundo';
import { Mundo } from './cena/mundo';
import { Caderno } from './nucleo/caderno';
import { Encomendas } from './som/encomendas';
import { ABERTURA, Motor, ordemDeFabricacao } from './som/motor';
import { receita, type Dono, type NomeSom } from './som/receitas';

export type Morador = 'bolinhas' | 'palhaco' | 'robo' | 'urso';
export type Aba = Morador | 'cenas' | 'oficina' | 'sons';
const abaDa = (t: Tela): Aba => (t === 'consertos' ? 'oficina' : t === 'juntos' || t === 'caixa' || t === 'multidao' || t === 'adivinha' ? 'cenas' : t);
/** O que cada tela mostra ao abrir. */
const COMECO: Partial<Record<Tela, Anim>> = { juntos: 'encontro', caixa: 'caixa', consertos: 'encaixar' };
/** Reclamações com o jogador que o botão "Dar bronca" percorre. Sozinhas, elas aparecem quando ele cutuca, gira ou some demais. */
const BRONCAS: Record<Morador, Anim[]> = { bolinhas: ['desfeita'], palhaco: ['bronca', 'placa', 'tonto'], robo: ['multa', 'chamando', 'tonto'], urso: ['abraco', 'tonto'] };
const CASA_DO_SOM: Partial<Record<Dono, Morador>> = { Bolinhas: 'bolinhas', 'Palhaço de mola': 'palhaco', 'Robô de lata': 'robo', 'Urso de pelúcia': 'urso' };
export interface MedidaDaCena { qps: number; pior: number; triangulos: number; pecas: number; nitidez: number }
export interface Estado {
  fase: 'carregando' | 'entrada' | 'jogo';
  aba: Aba; tela: Tela; anim: Anim;
  /** Muda a cada recomeço, para a barrinha de tempo reiniciar. */
  vez: number;
  /** Quanto dura a cena inteira. Zero quando ela não tem fim. */
  duracao: number;
  /** Frase curta que ajuda na primeira vez. */
  dica: string;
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
    this.estado = { fase: 'carregando', aba: 'palhaco', tela: 'palhaco', anim: 'guardado', vez: 0, duracao: 0, dica: '', girar: false, detalhe: 'auto', sonsProntos: 0, sonsTotal: ordem.length, abriuEm: 0, bolinhasEm: 0, sonsEm: 0 };
    this.mundo.antesDeMudar = () => this.medir();
    this.mundo.aoMudar = (tela, anim) => { const d = this.mundo.duracaoTotal; this.mudar({ tela, anim, vez: this.estado.vez + 1, duracao: d < 600 ? d : 0, dica: this.dica() }); };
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

    let saiu = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saiu = Date.now(); this.medir(); this.motor.pausar(); return; }
      this.antes = 0;
      void this.motor.retomar();
      // quem foi embora no meio e voltou ouve o que os brinquedos acharam disso
      const m = saiu && this.mundo.acordado ? this.mundo.paciencia.voltou((Date.now() - saiu) / 1000) : null;
      if (m) setTimeout(() => this.mundo.reclamar(m), 700);
    });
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
    if (!this.faltaParaAbrir.size || t - this.primeiroQuadro > 2500) { this.mudar({ fase: 'entrada', abriuEm: t }); this.aquecer(); }
  };
  /** Monta os outros moradores aos poucos, enquanto ninguém espera por eles, para a primeira visita não engasgar. */
  private aquecer(): void {
    const m = this.mundo, passos = [() => void m.robo, () => void m.urso, () => (m.cena('multidao') as CenaMultidao).adiantar(), () => void m.preparar()];
    const seguir = () => {
      if (!this.rodando) return;
      // nunca no meio do primeiro salto do palhaço
      if (document.hidden || (this.estado.fase === 'jogo' && m.anim === 'surpresa')) { setTimeout(seguir, 500); return; }
      passos.shift()?.();
      if (passos.length) setTimeout(seguir, 350);
    };
    setTimeout(seguir, 500);
  }
  /** Para os testes, que andam o relógio na mão. */
  parar(): void { this.rodando = false; }

  // ---------- comandos da interface ----------
  /** O primeiro toque: libera o áudio e solta o palhaço. */
  entrar(): void {
    if (this.estado.fase !== 'entrada') return;
    this.mudar({ fase: 'jogo' });
    const abrir = () => { this.mundo.acordado = true; this.mundo.escolher('palhaco', 'surpresa'); };
    // o som precisa estar ligado quando a mola saltar, mas a cena não espera por ele para sempre
    void Promise.race([this.motor.ligar(), new Promise((r) => setTimeout(r, 350))]).then(abrir, abrir);
  }
  private ultimas: Partial<Record<Aba, [Tela, Anim]>> = {};
  abrirAba(aba: Aba): void {
    if (aba === this.estado.aba) return;
    const m = this.mundo;
    this.motor.calar(0.12);
    if (aba === 'sons') {
      m.quieto = true;
      this.mudar({ aba });
      this.motor.musica(false);
      m.escolher(m.tela in BRONCAS ? m.tela : 'palhaco', 'parado');
      return;
    }
    const [tela, anim] = this.ultimas[aba] ?? (aba === 'cenas' ? ['juntos', 'encontro'] : aba === 'oficina' ? ['consertos', 'encaixar'] : [aba, 'parado']);
    this.atuar(tela, anim);
  }
  /** Mostra uma cena. Sem animação, mostra o começo dela. */
  atuar(tela: Tela, anim: Anim = COMECO[tela] ?? 'parado'): void {
    const m = this.mundo, aba = abaDa(tela);
    m.quieto = false;
    this.motor.calar(0.08);
    if (aba === 'cenas' || aba === 'oficina') this.ultimas[aba] = [tela, anim];
    if (aba !== this.estado.aba) this.mudar({ aba });
    m.escolher(tela, anim);
    // quem precisa de silêncio corta a bandinha na própria partitura
    this.motor.musica(m.comMusica);
  }
  private vezDaBronca: Partial<Record<Tela, number>> = {};
  darBronca(): void {
    const t = this.mundo.tela, l = t in BRONCAS ? BRONCAS[t as Morador] : null;
    if (l) this.atuar(t, l[(this.vezDaBronca[t] = (this.vezDaBronca[t] ?? -1) + 1) % l.length]);
  }
  /** Brincadeira de adivinhar quem está na caixa. */
  get adivinha(): CenaAdivinha { return this.mundo.cena('adivinha') as CenaAdivinha; }
  palpitar(q: Morador): void { if (this.mundo.tela === 'adivinha') this.adivinha.palpitar(q); }
  ehBronca(): boolean { const { tela, anim } = this.estado; return tela in BRONCAS && BRONCAS[tela as Morador].includes(anim); }
  private vistas: Record<string, number> = {};
  /** Dica da cena que acabou de abrir. Cada uma aparece no máximo duas vezes. */
  private dica(): string {
    const m = this.mundo, c = m.cena(m.tela);
    if (this.estado.fase !== 'jogo' || this.estado.aba === 'sons' || m.anim === 'surpresa') return '';
    const d = c instanceof CenaConsertos ? c.dica : m.tela === 'multidao' ? 'Toque em alguém. Depois toque na grama.' : m.tela === 'caixa' ? (m.anim === 'caixa' && m.vez ? 'Dá para salvar o urso: toque nela a tempo.' : '') : m.tela !== 'juntos' && m.tela !== 'adivinha' && m.anim === 'parado' ? 'Toque nos bonecos. Arraste para girar.' : '';
    return d && (this.vistas[d] = (this.vistas[d] ?? 0) + 1) <= 2 ? d : '';
  }
  /** Mesa de sons: mostra o dono do som e toca. Devolve a variação que saiu. */
  provar(nome: NomeSom, variacao?: number): number {
    const m = this.mundo, casa = CASA_DO_SOM[receita(nome).dono];
    this.motor.calar(0.03);
    if (nome === 'musica') { this.motor.musica(!this.motor.tocandoMusica); return 1; }
    this.motor.musica(false);
    if (casa && casa !== m.tela) m.escolher(casa, 'parado');
    const t = m.dizer(nome, { variacao });
    if (!t) return 0;
    if (casa && !receita(nome).fala) m[casa].cutucar('corpo');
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
    return { quando: new Date().toISOString(), aparelho: ios ? `iOS ${ios}` : navigator.platform, tela: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, primeiroQuadroEmMs: Math.round(this.primeiroQuadro), abriuEmMs: Math.round(this.estado.abriuEm), bolinhasEmMs: Math.round(this.estado.bolinhasEm), sonsEmMs: Math.round(this.estado.sonsEm), oficinaMs: Math.round(this.oficina.gasto), detalhe: this.estado.detalhe, adivinha: (this.mundo.visitada('adivinha') as CenaAdivinha | null)?.placar ?? null, cenas: this.medidas };
  }

  // ---------- avisos para o React ----------
  private mudar(e: Partial<Estado>): void { this.estado = { ...this.estado, ...e }; for (const f of this.ouvintes) f(); }
  private avisar(): void { this.estado = { ...this.estado }; for (const f of this.ouvintes) f(); }
  ouvir = (f: () => void): (() => void) => { this.ouvintes.add(f); return () => this.ouvintes.delete(f); };
}
