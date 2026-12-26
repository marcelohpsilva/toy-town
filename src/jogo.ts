// Liga tudo: partida, cena, sons, oficina de fabricação e gravação. A interface em React só conversa com esta classe.
import { CenaAdivinha } from './cena/cenas/adivinha';
import type { CenaCasa } from './cena/cenas/casa';
import type { CenaCidade } from './cena/cenas/cidade';
import { CenaDeGestos } from './cena/cenas/consertos/base';
import type { CenaMultidao } from './cena/cenas/multidao';
import type { CenaOficina, Trabalho } from './cena/cenas/oficina';
import type { Anim, Tela } from './cena/mundo';
import { Mundo } from './cena/mundo';
import { Caderno } from './nucleo/caderno';
import type { NomeDaFigura } from './nucleo/figuras';
import { Guarda } from './nucleo/guarda';
import { Partida, type Acontecimento, type Ficha } from './partida';
import { lotesLivres, saldo, type Cidade, type Endereco } from './regras/cidade';
import { MISSOES, type ComodoId, type FerramentaId, type Material, type ModeloDeCasa, type Tipo } from './regras/conteudo';
import { proximoPasso, type Passo } from './regras/guia';
import type { Passagem } from './regras/tempo';
import { MINUTO, type AreaId, type Moeda, type PredioId } from './regras/precos';
import { escreverBackup, lerBackup, type Copia, type Salvo } from './regras/salvo';
import { Encomendas } from './som/encomendas';
import { ABERTURA, Motor, ordemDeFabricacao } from './som/motor';
import { receita, type Dono, type NomeSom } from './som/receitas';

export type Morador = 'snow' | 'palhaco' | 'robo' | 'urso';
export type Aba = Morador | 'cenas' | 'oficina' | 'sons';
/** Onde o jogador está: na cidade, consertando alguém, dentro de uma casa ou nos bastidores, que guardam as cenas de teste. */
export type Lugar = 'cidade' | 'oficina' | 'casa' | 'bastidores';
const abaDa = (t: Tela): Aba => (t === 'consertos' ? 'oficina' : t === 'snow' || t === 'palhaco' || t === 'robo' || t === 'urso' ? t : 'cenas');
/** O que cada tela mostra ao abrir. */
const COMECO: Partial<Record<Tela, Anim>> = { juntos: 'encontro', caixa: 'caixa', consertos: 'encaixar' };
/** Reclamações com o jogador que o botão "Dar bronca" percorre. Sozinhas, elas aparecem quando ele cutuca, gira ou some demais. */
const BRONCAS: Record<Morador, Anim[]> = { snow: ['desfeita'], palhaco: ['bronca', 'placa', 'tonto'], robo: ['multa', 'chamando', 'tonto'], urso: ['abraco', 'tonto'] };
const CASA_DO_SOM: Partial<Record<Dono, Morador>> = { Snow: 'snow', 'Palhaço de mola': 'palhaco', 'Robô de lata': 'robo', 'Urso de pelúcia': 'urso' };
const temAlgo = (s: Salvo): boolean => !!s.cidade || s.copias.some(Boolean);
export interface MedidaDaCena { qps: number; pior: number; triangulos: number; pecas: number; nitidez: number }
export interface Estado {
  fase: 'carregando' | 'entrada' | 'jogo';
  lugar: Lugar;
  /** O papel aberto por cima da cidade. */
  ficha: Ficha | null;
  /** Frase que aparece e some sozinha. */
  recado: { id: number; texto: string; figura?: NomeDaFigura } | null;
  /** As abas de papelão fecham enquanto o lugar muda. */
  cortina: boolean;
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
  /** Milissegundos desde o toque no link: primeiro quadro, Snow pronta e todos os sons prontos. */
  abriuEm: number; snowEm: number; sonsEm: number;
}

export class Jogo {
  readonly mundo: Mundo;
  readonly motor = new Motor();
  readonly caderno = new Caderno();
  readonly partida = new Partida();
  readonly guarda = new Guarda();
  private oficina: Encomendas;
  private ouvintes = new Set<() => void>();
  estado: Estado;
  medidas: Record<string, MedidaDaCena> = {};
  private antes = 0;
  private rodando = true;
  /** O banco da página chegou depois: as cidades de lá entram sem apagar as daqui. */
  private receberDaNuvem(s: Salvo): void {
    if (!temAlgo(this.partida.salvo)) { this.partida.carregar(s); return; }
    const r = this.partida.juntar(s);
    if (r.entraram.length) this.recado(`${r.entraram.join(' e ')}: cidade guardada nesta página. Está em Minhas cidades.`);
  }
  private faltaParaAbrir = new Set<NomeSom>(ABERTURA);
  private primeiroQuadro = 0;
  private lido: Promise<void>;

  constructor(palco: HTMLElement) {
    this.mundo = new Mundo(palco, null);
    this.mundo.som = this.motor;
    this.mundo.partida = this.partida;
    this.mundo.abrirFicha = (f) => this.abrirFicha(f);
    this.mundo.recado = (texto, figura) => this.recado(texto, figura);
    this.mundo.pedirOficina = (s) => this.pedirOficina(s);
    this.mundo.entrarNaCasa = (o) => this.entrarNaCasa(o);
    this.mundo.aoNotar = () => this.avisar();
    this.partida.aoMudar = () => this.guarda.gravar(this.partida.salvo);
    this.partida.ouvir((a) => {
      if (a.que === 'recolheu') this.partida.marcar(a.veio.moeda === 'sucata' ? 'esvaziou' : 'recolheu'); else if (a.que === 'corda' || a.que === 'catou' || a.que === 'remendou') this.partida.marcar(a.que);
      if (a.que !== 'passou' || a.passagem.punhados || a.passagem.trouxeram || a.passagem.enguicou || a.passagem.parou || a.passagem.quebraram.length || a.passagem.cartas.length || a.passagem.missoes.length) this.avisar();
      if (a.que === 'passou') this.noticiar(a.passagem);
    });
    this.partida.ouvir((a) => this.naOficina(a));
    this.guarda.aoMudarFora = (s) => { this.partida.carregar(s); this.recado('A cidade mudou em outra janela. Esta agora mostra a mais nova.'); };
    this.lido = this.guarda.abrir().then((s) => { if (s) this.partida.carregar(s); this.avisar(); });
    if (__ARTEFATO__) void this.lido.then(() => this.guarda.abrirNuvem()).then((s) => { if (s && temAlgo(s)) this.receberDaNuvem(s); });
    this.mundo.escolher('palhaco', 'guardado');
    const ordem = ordemDeFabricacao();
    this.estado = { fase: 'carregando', lugar: 'cidade', ficha: null, recado: null, cortina: false, aba: 'palhaco', tela: 'palhaco', anim: 'guardado', vez: 0, duracao: 0, dica: '', girar: false, detalhe: 'auto', sonsProntos: 0, sonsTotal: ordem.length, abriuEm: 0, snowEm: 0, sonsEm: 0 };
    this.mundo.antesDeMudar = () => this.medir();
    this.mundo.aoMudar = (tela, anim) => { const d = this.mundo.duracaoTotal; this.mudar({ tela, anim, vez: this.estado.vez + 1, duracao: d < 600 ? d : 0, dica: this.dica() }); };
    this.mundo.palco.aoTocar = (x, y) => { if (this.estado.fase === 'jogo') this.mundo.cutucar(x, y); else this.jogar(); };
    this.caderno.aoMudar = () => { this.aplicarPreferencias(); this.avisar(); };
    this.aplicarPreferencias();
    void this.caderno.ligarBanco();

    this.oficina = new Encomendas((e) => {
      if (e.tipo === 'malha') { this.mundo.receberNivel(e.nivel, e.malhas); if (e.nivel === 0) this.mudar({ snowEm: performance.now() }); return; }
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
      if (document.hidden) { saiu = Date.now(); this.medir(); this.motor.pausar(); this.sair(); return; }
      this.antes = 0;
      void this.motor.retomar();
      this.chegar();
      // quem foi embora no meio e voltou ouve o que os brinquedos acharam disso
      const m = saiu && this.mundo.acordado ? this.mundo.paciencia.voltou((Date.now() - saiu) / 1000) : null;
      if (m) setTimeout(() => this.mundo.reclamar(m), 700);
    });
    window.addEventListener('pageshow', () => void this.motor.retomar());
    window.addEventListener('pagehide', () => this.sair());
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
    if (this.estado.fase === 'jogo' && agora - this.batida > 250) this.bater(agora);
    if (this.estado.fase !== 'carregando') return;
    const t = performance.now();
    this.primeiroQuadro ||= t;
    if (!this.faltaParaAbrir.size || t - this.primeiroQuadro > 2500) { this.mudar({ fase: 'entrada', abriuEm: t }); this.aquecer(); }
  };
  /** Monta os outros moradores aos poucos, enquanto ninguém espera por eles, para a primeira visita não engasgar. */
  private aquecer(): void {
    // a cidade vem primeiro: é para lá que o jogador vai
    const m = this.mundo, c = () => this.cidadeEmCena, daCidade = (): void => { if (c().adiantar()) passos.unshift(daCidade); };
    const passos: (() => void)[] = [() => void c(), daCidade, () => void m.urso, () => void m.robo, () => void (m.cena('multidao') as CenaMultidao).adiantar(), () => void m.preparar()];
    const seguir = () => {
      if (!this.rodando) return;
      // nunca no meio de uma cena que o jogador está vendo
      if (document.hidden || (this.estado.fase === 'jogo' && (m.anim === 'surpresa' || this.estado.cortina || c().estreando))) { setTimeout(seguir, 500); return; }
      passos.shift()?.();
      if (passos.length) setTimeout(seguir, 350);
    };
    setTimeout(seguir, 500);
  }
  /** Para os testes, que andam o relógio na mão. */
  parar(): void { this.rodando = false; }

  // ---------- entrar no jogo ----------
  /** O primeiro toque: libera o áudio, solta o palhaço e, no susto, a caixa vira cortina. */
  private entrar(depois: () => void): void {
    if (this.estado.fase !== 'entrada') return;
    this.mudar({ fase: 'jogo' });
    const abrir = () => { this.mundo.acordado = true; this.mundo.escolher('palhaco', 'surpresa'); depois(); };
    // o som precisa estar ligado quando a mola saltar, mas a cena não espera por ele para sempre
    void Promise.race([this.motor.ligar(), new Promise((r) => setTimeout(r, 350))]).then(abrir, abrir);
  }
  jogar(): void { this.entrar(() => void Promise.all([this.lido, new Promise((r) => setTimeout(r, 1500))]).then(() => this.irParaCidade())); }
  verBastidores(): void {
    if (this.estado.fase === 'entrada') { this.mudar({ lugar: 'bastidores' }); this.entrar(() => {}); return; }
    this.sair();
    this.fecharCortina(() => { this.mudar({ lugar: 'bastidores' }); this.atuar('palhaco', 'parado'); });
  }
  /** Fecha as abas, troca o que está atrás e abre de novo. */
  private fecharCortina(troca: () => void): void {
    if (this.estado.cortina) return;
    this.mudar({ cortina: true, ficha: null });
    this.motor.tocar('abaAbre', { vol: 0.8 }); this.motor.tocar('papelao', { vol: 0.7, quando: 0.26 });
    setTimeout(() => {
      troca();
      // a cena nova desenha dois quadros antes de aparecer
      requestAnimationFrame(() => requestAnimationFrame(() => { this.motor.tocar('abaAbre', { vol: 0.6, tom: 3 }); this.mudar({ cortina: false }); }));
    }, 340);
  }

  // ---------- cidade ----------
  get cidadeEmCena(): CenaCidade { return this.mundo.cena('cidade') as CenaCidade; }
  irParaCidade(): void {
    this.fecharCortina(() => {
      const m = this.mundo, nova = !this.partida.cidade;
      m.quieto = false;
      this.mudar({ lugar: 'cidade' });
      const p = this.partida.voltar();
      m.escolher('cidade', 'parado'); this.motor.musica(m.comMusica);
      if (nova) this.estrear(); else if (p) this.contarAusencia(p);
    });
  }
  /** Não há cidade na mesa: a caixa cai no quintal e depois ganha nome. */
  private estrear(): void { const dura = this.cidadeEmCena.estrear(); setTimeout(() => { if (!this.partida.cidade) this.abrirFicha({ tipo: 'batizar' }); }, dura * 1000); }
  comecarCidade(nome: string): void {
    this.mudar({ ficha: null });
    if (this.mundo.tela === 'cidade') this.cidadeEmCena.aEscrever = true;
    this.partida.comecar(nome);
    void this.guarda.firmar();
  }
  /** Pedido no Menu. A cortina esconde a troca da cidade de verdade pela de demonstração. */
  verTutorial(): void { this.fecharCortina(() => this.abrirFicha({ tipo: 'tutorial', passo: 0 })); }
  /** Terminar e pular dão no mesmo: ele não volta sozinho, e a cidade de verdade reaparece como estava. */
  fecharTutorial(): void { this.partida.marcar('tutorial'); this.fecharCortina(() => this.cidadeEmCena.mostrarFicha(null)); }
  /** Conta o que aconteceu enquanto o jogo estava fechado, se foi tempo que valha a pena contar. */
  private contarAusencia(p: NonNullable<ReturnType<Partida['voltar']>>): void { if (p.tempo > 10 * MINUTO && (p.aluguel >= 1 || p.escavada >= 1 || p.punhados || p.enguicou || p.parou || p.quebraram.length)) this.abrirFicha({ tipo: 'volta', passagem: p }); }
  private batida = 0; private segundos = 0;
  /** Quatro vezes por segundo a cidade anda. Uma vez por segundo a interface confere os relógios; a cada meio minuto, grava. */
  private bater(agora: number): void {
    this.batida = agora;
    if (!this.partida.cidade) return;
    this.partida.passar();
    if (++this.segundos % 4 === 0) this.avisar();
    if (this.segundos % 120 === 0) this.guarda.gravar(this.partida.salvo);
  }
  private sair(): void { if (!this.partida.cidade) return; this.partida.passar(); this.guarda.gravar(this.partida.salvo); this.guarda.gravarJa(true); }
  /** O que passou e merece uma palavra, esteja o jogador onde estiver. */
  private noticiar(p: Passagem): void {
    const id = p.missoes[0];
    if (id && this.estado?.fase === 'jogo') { this.motor.tocar('tada', { vol: 0.7 }); this.recado(`Missão cumprida: ${MISSOES[id].nome}. Ganhou figurinha.`, 'missoes'); }
  }
  /** Longe da cidade, os avisos dela também chegam. Se o serviço sumiu, não há o que fazer na bancada. */
  private naOficina(a: Acontecimento): void {
    if (this.estado?.lugar !== 'oficina') return;
    if (a.que === 'passou' && a.passagem.enguicou) this.recado(`${a.passagem.enguicou.nome} enguiçou e entrou na fila.`, 'maos');
    if (a.que === 'abriu' && !this.oficinaEmCena.vale) this.sairDaOficina();
  }
  private chegar(): void {
    if (this.estado.fase !== 'jogo' || !this.partida.cidade) return;
    const p = this.partida.voltar();
    if (p && this.estado.lugar === 'cidade') this.contarAusencia(p);
  }
  abrirFicha(f: Ficha | null): void {
    if (f === this.estado.ficha) return;
    if (f?.tipo === 'carta') this.partida.ler(f.id);
    if (f?.tipo === 'cidades') this.fotografar();
    this.mudar({ ficha: f });
    if (this.estado.lugar === 'cidade' && this.mundo.tela === 'cidade') this.cidadeEmCena.mostrarFicha(f);
  }
  // ---------- a casa por dentro ----------
  get casaEmCena(): CenaCasa { return this.mundo.cena('casa') as CenaCasa; }
  private entrando = false;
  /** Da rua até a porta, e da porta para dentro. */
  entrarNaCasa(onde: Endereco): void {
    if (this.entrando || this.estado.cortina || this.estado.fase !== 'jogo' || !this.partida.cidade) return;
    const casa = this.casaEmCena, o = { area: onde.area, lote: onde.lote }, dentro = () => { this.entrando = false; if (this.estado.cortina) { this.cidadeEmCena.irAPorta(null); return; } this.fecharCortina(() => { this.cidadeEmCena.irAPorta(null); casa.preparar(o); if (!casa.vale) { this.voltarParaMesa(); return; } this.partida.marcar('entrou'); this.mudar({ lugar: 'casa' }); this.mundo.escolher('casa', 'parado'); }); };
    casa.preparar(o); casa.aoTocarComodo = (k) => { if (k) this.tocarNoComodo(k); else this.olharComodo(null); };
    if (!casa.vale) { this.abrirFicha({ tipo: 'predio', onde: o }); return; }
    if (this.mundo.tela !== 'cidade') { dentro(); return; }
    this.entrando = true; this.abrirFicha(null); this.cidadeEmCena.irAPorta(o); this.motor.tocar('portinha', { vol: 0.8 });
    setTimeout(dentro, 420);
  }
  /** O caminho de volta: a câmera começa na porta e recua até a cidade. */
  sairDaCasa(ficha: Ficha | null = null): void {
    const o = this.casaEmCena.onde;
    this.fecharCortina(() => { const c = this.cidadeEmCena; c.irAPorta(o); this.voltarParaMesa(); this.motor.tocar('portinha', { vol: 0.6 }); this.motor.musica(this.mundo.comMusica); setTimeout(() => { c.irAPorta(null); if (ficha) this.abrirFicha(ficha); }, 260); });
  }
  olharComodo(k: ComodoId | null): void { this.casaEmCena.olhar(k); this.avisar(); }
  /** Cômodo quebrado se conserta com um toque. Inteiro, o toque mostra o que dá para fazer nele. */
  tocarNoComodo(k: ComodoId): void {
    const casa = this.casaEmCena, o = casa.onde, q = casa.predio?.comodos[k];
    if (!o || !q) return;
    if (q.quebrou === null) { this.motor.tocar('clique'); this.olharComodo(casa.foco === k ? null : k); return; }
    casa.olhar(k);
    if (this.partida.consertarComodo(o, k)) this.partida.marcar('comodo'); else this.motor.tocar('semBolinhas');
    this.avisar();
  }
  reformarComodo(k: ComodoId): void { const o = this.casaEmCena.onde; if (o && this.partida.reformarComodo(o, k)) this.partida.marcar('reformou'); }
  /** O imposto muda, e a cara do morador muda junto. Devolve o valor que ficou. */
  mudarImposto(id: number, quanto: number): number | null {
    const antes = this.casaEmCena.morador?.imposto ?? 1, n = this.partida.cobrar(id, quanto);
    if (n === null) return null;
    this.motor.tocar(Math.abs(n - antes) < 1e-6 ? 'semBolinhas' : 'gude', { vol: 0.6, tom: Math.round(10 * n) - 8 });
    if (Math.abs(n - antes) > 1e-6) { this.casaEmCena.sentir(antes - n); this.partida.marcar('imposto'); }
    return n;
  }
  // ---------- oficina ----------
  get oficinaEmCena(): CenaOficina { return this.mundo.cena('oficina') as CenaOficina; }
  /** Leva o jogador para a bancada. Serve também para emendar um serviço no outro. */
  private irParaOficina(t: Trabalho): void {
    if (!this.partida.cidade || this.estado.fase !== 'jogo') return;
    this.fecharCortina(() => {
      const o = this.oficinaEmCena;
      o.preparar(t); o.aoSair = () => this.sairDaOficina();
      this.mudar({ lugar: 'oficina' });
      this.mundo.escolher('oficina', 'parado');
      if (!o.quem) this.voltarParaMesa();
    });
  }
  pedirOficina(s: number | 'corda'): void { this.irParaOficina(s === 'corda' ? { que: 'corda' } : { que: 'servico', id: s }); }
  pintar(id: number): void { this.irParaOficina({ que: 'pintura', id }); }
  /** De volta à cidade. O que ficou pela metade continua na fila, do jeito que estava. */
  sairDaOficina(ficha: Ficha | null = null): void {
    this.fecharCortina(() => { this.voltarParaMesa(); this.motor.musica(this.mundo.comMusica); if (ficha) this.abrirFicha(ficha); });
  }
  /** A interface mudou algo na cena sem passar pela partida. */
  redesenhar(): void { this.avisar(); }

  // ---------- prateleira e cópia ----------
  /** Retrato para a tampa da caixa. Precisa sair logo depois de desenhar, senão a tela já foi apagada. */
  private fotografar(): void {
    const c = this.partida.cidade, m = this.mundo;
    if (!c || m.tela !== 'cidade' || this.cidadeEmCena.estreando) return;
    const { palco } = m, margem = { ...palco.margem }, cv = document.createElement('canvas'), x = cv.getContext('2d');
    if (!x) return;
    palco.margem.topo = palco.margem.base = palco.margem.esquerda = 0; this.cidadeEmCena.mostrarFicha(null); palco.moverCamera(0); palco.moverCamera(9); m.desenhar();
    const t = palco.ren.domElement, l = Math.min(t.width, t.height * 1.1), a = l * 0.86;
    cv.width = 220; cv.height = 190; x.drawImage(t, (t.width - l) / 2, (t.height - a) * 0.36, l, a, 0, 0, 220, 190);
    Object.assign(palco.margem, margem);
    try { c.foto = cv.toDataURL('image/jpeg', 0.7); } catch { /* sem retrato: a tampa fica lisa */ }
  }
  private voltarParaMesa(): void { this.mudar({ lugar: 'cidade' }); if (this.mundo.tela !== 'cidade') this.mundo.escolher('cidade', 'parado'); }
  /** Guarda a cidade como está. Com as três vagas cheias, `vaga` diz qual sai. */
  guardarCidade(vaga?: number): Copia | null { this.fotografar(); this.cidadeEmCena.mostrarFicha(this.estado.ficha); const k = this.partida.copiar(vaga); if (k) { this.motor.tocar('flash'); void this.guarda.firmar(); } return k; }
  /** Abre uma cópia no lugar da cidade da mesa, que fica guardada à parte e pode voltar. */
  abrirCopia(id: string): void { this.fecharCortina(() => { this.fotografar(); if (this.partida.abrirCopia(id)) this.recado(`${this.partida.cidade!.nome} está de volta, do jeito que você deixou.`, 'copia'); this.voltarParaMesa(); }); }
  desfazerTroca(): void { this.fecharCortina(() => { this.partida.desfazerTroca(); this.voltarParaMesa(); }); }
  renomearCidade(nome: string): boolean { const foi = this.partida.renomear(nome); if (foi) this.motor.tocar('giz'); return foi; }
  /** Cidade nova: quem chama já guardou a atual. A caixa ganha o nome a giz. */
  comecarOutra(nome: string): void { this.fecharCortina(() => { this.voltarParaMesa(); this.comecarCidade(nome); }); }
  /** Entrega o arquivo da cópia. No iPhone abre a folha de compartilhar, que tem "Salvar em Arquivos". */
  async guardarCopia(): Promise<string> {
    this.partida.passar();
    const agora = new Date(), nome = `toy-town-${agora.toISOString().slice(0, 10)}.json`, texto = escreverBackup(this.partida.salvo, agora.getTime());
    try {
      if (__ARTEFATO__) {
        const d = (await Promise.race([(window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude?.use('downloads'), new Promise((r) => setTimeout(() => r(null), 8000))])) as { save(p: { filename: string; data: string }): Promise<unknown> } | null | undefined;
        if (!d) return 'Esta página não deixou baixar o arquivo.';
        await d.save({ filename: nome, data: texto });
        return 'Cópia entregue.';
      }
      const f = new File([texto], nome, { type: 'application/json' });
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return 'Cópia entregue.'; }
      const a = document.createElement('a'), u = URL.createObjectURL(f);
      a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000);
      return 'Cópia baixada.';
    } catch { return 'Nada foi guardado.'; }
  }
  trazerCopia(texto: string): string {
    const l = lerBackup(texto);
    if (!l.ok) return l.motivo === 'do futuro' ? 'Esta cópia é de uma versão mais nova do jogo.' : 'Este arquivo não é uma cópia do Toy Town.';
    const antes = this.partida.cidade, r = this.partida.juntar(l.salvo), e = (n: string[]) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} e ${n.at(-1)}`);
    if (!antes) this.abrirFicha({ tipo: 'cidades' });
    return [r.entraram.length ? `Chegou: ${e(r.entraram)}.` : '', r.iguais.length ? `${e(r.iguais)} já estava aqui, igual ou mais nova.` : '', r.sobraram.length ? `Não coube: ${e(r.sobraram)}. Cabem três cópias.` : ''].filter(Boolean).join(' ') || 'A cópia estava vazia.';
  }

  private numero = 0;
  /** Uma frase no alto da tela. Some sozinha, depois de um tempo que dê para ler. */
  recado(texto: string, figura?: NomeDaFigura): void { const id = ++this.numero; this.mudar({ recado: { id, texto, figura } }); setTimeout(() => { if (this.estado.recado?.id === id) this.mudar({ recado: null }); }, 1700 + texto.length * 45); }
  /** Fecha o papel quando a obra começa: o espetáculo é na cena. */
  private obra(foi: boolean): boolean { if (foi) this.abrirFicha(null); return foi; }
  construir(onde: Endereco, tipo: PredioId, modelo?: ModeloDeCasa): boolean { return this.obra(this.partida.construir(onde, tipo, modelo)); }
  reformar(onde: Endereco, modelo: ModeloDeCasa): boolean { return this.obra(this.partida.reformar(onde, modelo)); }
  abrirAbaDaCaixa(area: AreaId): boolean { return this.obra(this.partida.abrirAba(area)); }
  subirPrefeitura(): boolean { return this.obra(this.partida.subirPrefeitura() !== null); }
  construirOficina(): boolean { return this.obra(this.partida.construirOficina()); }
  /** Fabricado, o brinquedo já está na bancada: falta só o último gesto, e ele é do jogador. */
  fabricar(t: Tipo): void { const s = this.partida.fabricar(t); if (s) this.pedirOficina(s.id); }
  morar(id: number, onde: Endereco): void { if (this.obra(this.partida.morar(id, onde))) this.motor.tocar('mudanca', { vol: 0.6 }); }
  /** Falta casa: abre os lotes vagos ou, sem nenhum, o que dá mais terreno. */
  irConstruir(): void { const c = this.partida.cidade; if (c) this.abrirFicha(lotesLivres(c).length ? { tipo: 'construir', onde: null } : { tipo: 'missoes' }); }
  /** Aqui o papel fica: quem melhora uma vez costuma querer outra. */
  melhorar(onde: Endereco): boolean { return this.partida.melhorar(onde); }
  comprar(f: FerramentaId): boolean { return this.partida.comprar(f); }
  get passo(): Passo | null { const c = this.partida.cidade; return c ? proximoPasso(c) : null; }
  /** A cidade que a tela mostra: a do jogador ou, durante o tutorial, a de demonstração. */
  get cidadeNaTela(): Cidade | null { return (this.mundo.tela === 'cidade' ? this.cidadeEmCena.demonstracao : null) ?? this.partida.cidade; }
  /** O que os contadores mostram: o que ainda voa só conta quando chega. */
  private naMao(moeda: Moeda): number { const c = this.cidadeNaTela; return Math.max(0, Math.floor((c ? saldo(c, moeda) : 0) + 1e-6) - this.mundo.aCaminho[moeda]); }
  get bolinhas(): number { return this.naMao('bolinhas'); }
  get sucata(): number { return this.naMao('sucata'); }
  private visto: Partial<Record<Material, number>> = {};
  /** Um tipo de sucata no contador. Do que ainda voa não se sabe o tipo: o número espera, e nunca passa do que já há. */
  material(m: Material): number {
    const c = this.cidadeNaTela, tem = Math.floor((c?.recursos[m] ?? 0) + 1e-6), voa = this.mundo.aCaminho.sucata, antes = this.visto[m] ?? tem;
    return (this.visto[m] = voa > 0 ? Math.max(tem - voa, Math.min(antes, tem)) : tem);
  }
  /** Modo de teste: o jogador some por este tempo. Dá para desfazer. */
  private antesDeFaltar: string | null = null;
  faltar(tempo: number): void {
    this.antesDeFaltar ??= JSON.stringify(this.partida.salvo);
    this.abrirFicha(null);
    const p = this.partida.faltar(tempo);
    if (p) this.abrirFicha({ tipo: 'volta', passagem: p });
  }
  /** Modo de teste: força um humor, uma quebra ou uma cena da rua. A cidade de antes fica guardada para desfazer. */
  forcar(que: Parameters<Partida['forcar']>[0]): void { this.antesDeFaltar ??= JSON.stringify(this.partida.salvo); this.partida.forcar(que); this.motor.tocar('clique'); this.abrirFicha(null); }
  chamarSnow(): void { const c = this.partida.cidade; if (!c) return; this.antesDeFaltar ??= JSON.stringify(this.partida.salvo); c.snow.espera = 0; this.abrirFicha(null); }
  get faltou(): boolean { return this.antesDeFaltar !== null; }
  desfazerFalta(): void { if (!this.antesDeFaltar) return; const s = JSON.parse(this.antesDeFaltar) as Salvo; if (s.cidade) s.cidade.visto = Date.now(); this.antesDeFaltar = null; this.partida.carregar(s); this.partida.aoMudar(); }

  // ---------- bastidores ----------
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
    const d = c instanceof CenaDeGestos ? c.dica : m.tela === 'multidao' ? 'Toque em alguém. Depois toque na grama.' : m.tela === 'caixa' ? (m.anim === 'caixa' && m.vez ? 'Dá para salvar o urso: toque nela a tempo.' : '') : m.tela !== 'juntos' && m.tela !== 'adivinha' && m.anim === 'parado' ? 'Toque nos bonecos. Arraste para girar.' : '';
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
    return { quando: new Date().toISOString(), aparelho: ios ? `iOS ${ios}` : navigator.platform, tela: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, primeiroQuadroEmMs: Math.round(this.primeiroQuadro), abriuEmMs: Math.round(this.estado.abriuEm), snowEmMs: Math.round(this.estado.snowEm), sonsEmMs: Math.round(this.estado.sonsEm), oficinaMs: Math.round(this.oficina.gasto), detalhe: this.estado.detalhe, adivinha: (this.mundo.visitada('adivinha') as CenaAdivinha | null)?.placar ?? null, cenas: this.medidas };
  }

  // ---------- avisos para o React ----------
  private mudar(e: Partial<Estado>): void { this.estado = { ...this.estado, ...e }; for (const f of this.ouvintes) f(); }
  private avisar(): void { this.estado = { ...this.estado }; for (const f of this.ouvintes) f(); }
  ouvir = (f: () => void): (() => void) => { this.ouvintes.add(f); return () => this.ouvintes.delete(f); };
}
