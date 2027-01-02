// Junta quintal, bonecos, câmera e sons. Cada tela é uma cena; aqui ficam o relógio, o toque e a paciência dos brinquedos.
import * as THREE from 'three';
import { Snow, type AnimSnow } from '../bonecos/snow/modelo';
import type { MalhasSnow, Nivel } from '../bonecos/snow/gerador';
import { Palhaco, type AnimPalhaco } from '../bonecos/palhaco/modelo';
import { Robo, type AnimRobo } from '../bonecos/robo/modelo';
import { Urso, type AnimUrso } from '../bonecos/urso/modelo';
import type { Boneco } from '../bonecos/boneco';
import { Roupa, type Corpo } from '../bonecos/roupas';
import { Figura } from '../bonecos/novos/figura';
import { ehNovo, type TipoNovo } from '../bonecos/novos/partes';
import type { Tipo } from '../regras/conteudo';
import type { Endereco } from '../regras/cidade';
import type { Moeda } from '../regras/precos';
import { RETRATO } from '../nucleo/retratos';
import { RETRATOS } from './teatro/coisas';
import { TAU } from '../nucleo/matematica';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Ficha, Partida } from '../partida';
import { planejarFala, type Fala } from '../som/fala';
import type { Motor, Toque } from '../som/motor';
import { partitura, type Evento } from '../som/partituras';
import { receita, type Dono, type NomeSom } from '../som/receitas';
import { CenaAdivinha } from './cenas/adivinha';
import { CenaSnow } from './cenas/snow';
import { CenaCaixa } from './cenas/caixa';
import { CenaCidade } from './cenas/cidade';
import { CenaCasa } from './cenas/casa';
import { CenaConsertos, fazerGesto } from './cenas/consertos';
import type { Gesto } from './cenas/consertos/gesto';
import type { Alvo, Cena } from './cenas/cena';
import { Bolinhas } from './cidade/bolinhas';
import type { Revoada } from './cidade/revoada';
import { Sucata } from './cidade/sucata';
import { CenaJuntos } from './cenas/juntos';
import { CenaMultidao } from './cenas/multidao';
import { CenaOficina } from './cenas/oficina';
import { CenaPalhaco } from './cenas/palhaco';
import { CenaRobo } from './cenas/robo';
import { CenaUrso } from './cenas/urso';
import { Paciencia, type Motivo } from './paciencia';
import { Palco } from './palco';
import { Particulas } from './particulas';
import { Quintal, reflexo } from './quintal';
import { REACOES } from './reacoes';
import { Vidro } from './vidro';

export type Tela = 'cidade' | 'casa' | 'oficina' | 'snow' | 'palhaco' | 'robo' | 'urso' | 'juntos' | 'caixa' | 'consertos' | 'multidao' | 'adivinha';
/** Gestos de conserto: cada um funciona como uma animação que obedece ao dedo. */
export type AnimConserto = 'encaixar' | 'parafusar' | 'costurar' | 'corda' | 'limpar' | 'martelar' | 'pintar' | 'chave';
export type Anim = AnimSnow | AnimPalhaco | AnimRobo | AnimUrso | AnimConserto | 'coro' | 'acertou' | 'errou';
type Falante = { raiz: THREE.Object3D; falar: (f: Fala, quando?: number, vel?: number) => void };

const DONO_NOVO: Partial<Record<Dono, TipoNovo>> = { Soldado: 'soldado', 'Mecânico': 'mecanico', Boneca: 'boneca', Carrinho: 'carrinho', Articulado: 'articulado', Massinha: 'massinha', Dinossauro: 'dinossauro' };

const CENAS: Record<Tela, new (m: Mundo) => Cena> = { cidade: CenaCidade, casa: CenaCasa, oficina: CenaOficina, snow: CenaSnow, palhaco: CenaPalhaco, robo: CenaRobo, urso: CenaUrso, juntos: CenaJuntos, caixa: CenaCaixa, consertos: CenaConsertos, multidao: CenaMultidao, adivinha: CenaAdivinha };

export class Mundo {
  readonly palco: Palco;
  readonly quintal = new Quintal();
  readonly snow: Snow;
  readonly palhaco: Palhaco;
  readonly sopros = new Particulas();
  readonly vidro: Vidro;
  readonly paciencia = new Paciencia();
  tela: Tela = 'palhaco';
  anim: Anim = 'parado';
  /** Tempo desde o começo da animação e quantas vezes ela já apareceu, o que decide variações e finais raros. */
  t = 0;
  vez = 0;
  som: Motor | null = null;
  /** Bandinha ligada pelo jogador. As cenas cortam e devolvem. */
  comMusica = true;
  /** Na mesa de sons os bonecos atuam em silêncio, para não atrapalhar quem está ouvindo. */
  quieto = false;
  /** Só reclama de quem já entrou no jogo. */
  acordado = false;
  /** A partida em andamento, e o que a cidade pede para a interface: uma ficha, um recado ou a oficina. */
  partida: Partida | null = null;
  abrirFicha: (f: Ficha | null) => void = () => {};
  /** Tocaram em quem espera na oficina: o passo que falta para ele. */
  atender: (id: number) => void = () => {};
  recado: (texto: string, figura?: NomeDaFigura) => void = () => {};
  pedirOficina: (servico: number | 'corda') => void = () => {};
  entrarNaCasa: (onde: Endereco) => void = () => {};
  /** Onde fica cada contador na tela, em pixels, e quanto ainda voa até ele. */
  readonly contadores: Record<Moeda, { x: number; y: number }> = { sucata: { x: 30, y: 60 }, bolinhas: { x: 30, y: 85 } };
  readonly aCaminho: Record<Moeda, number> = { sucata: 0, bolinhas: 0 };
  /** Mudou algo que a interface mostra: o contador ou a dica do conserto. */
  aoNotar: () => void = () => {};
  antesDeMudar: () => void = () => {};
  aoMudar: (tela: Tela, anim: Anim) => void = () => {};
  private cenas: Partial<Record<Tela, Cena>> = {};
  private atual: Cena | null = null;
  private vezes: Partial<Record<string, number>> = {};
  private roteiro: Evento[] = [];
  private volta = 0;
  private prox = 0;
  private brilho: THREE.Texture | null;
  /** Reflexo do quintal, para as peças de metal. */
  get reflexo(): THREE.Texture | null { return this.brilho; }
  private nariz = new THREE.Vector3();

  constructor(caixa: HTMLElement, malhas?: MalhasSnow | null) {
    this.palco = new Palco(caixa);
    const { palco, quintal } = this, tela = palco.ren.domElement;
    this.brilho = reflexo(palco.ren);
    this.palhaco = new Palhaco(this.brilho);
    this.snow = new Snow(malhas);
    this.vidro = new Vidro(palco.camera);
    this.vidro.aoSair = (tipo, arrancado) => { if (tipo === 'bilhete') this.dizer(arrancado ? 'rasga' : 'papelCai'); else if (arrancado) this.dizer('esfrega'); };
    this.palhaco.pontoDoVidro = (x, y, longe, em) => this.vidro.noMundo(x, y, longe, em);
    this.palhaco.raiz.userData.quem = 'palhaco';
    this.snow.raiz.userData.quem = 'snow';
    this.palhaco.raiz.visible = this.snow.raiz.visible = quintal.vitima.visible = false;
    for (const r of quintal.robos) r.visible = false;
    quintal.cena.add(this.snow.raiz, this.palhaco.raiz, this.sopros.grupo, palco.camera);
    // o iPhone às vezes descarta a cena em segundo plano; na volta, só o reflexo precisa ser refeito
    tela.addEventListener('webglcontextrestored', () => {
      const novo = (this.brilho = reflexo(palco.ren));
      quintal.cena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.envMap) m.envMap = novo; });
    });
    palco.aoPegar = (x, y) => { this.paciencia.mexeu(); return this.atual?.pegar(x, y) ?? false; };
    palco.aoArrastar = (x, y) => this.atual?.arrastar(x, y);
    palco.aoSoltar = (x, y) => this.atual?.soltar(x, y);
    palco.aoGirar = (r) => { const m = this.paciencia.girou(r / TAU); if (m) this.reclamar(m); };
    for (const t of Object.keys(RETRATO) as Tipo[]) { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')?.drawImage(i, 0, 0); RETRATOS[t] = c; }; i.src = RETRATO[t]; }
    this.escolher('palhaco', 'parado');
  }

  // ---------- bonecos ----------
  private _robo: Robo | null = null;
  /** Os outros moradores só são montados quando alguém precisa deles, para o jogo abrir rápido. */
  get robo(): Robo { return (this._robo ??= this.receberBoneco(new Robo(this.brilho), 'robo')); }
  private _urso: Urso | null = null;
  get urso(): Urso { return (this._urso ??= this.receberBoneco(new Urso(this.brilho), 'urso')); }
  private figuras: Partial<Record<TipoNovo, Figura>> = {};
  /** O brinquedo de perto de cada tipo. */
  corpo(t: Tipo): Corpo { return ehNovo(t) ? (this.figuras[t] ??= this.receberBoneco(new Figura(t, this.brilho), t)) : this[t]; }
  private roupas: Partial<Record<Tipo, Roupa>> = {};
  /** O que o boneco de perto está vestindo. Só existe depois que alguém precisa trocar a cor ou o enfeite dele. */
  roupa(t: Tipo): Roupa { return (this.roupas[t] ??= new Roupa(this.corpo(t), t)); }
  /** Devolve a todos a cara de fábrica. */
  despir(): void { for (const r of Object.values(this.roupas)) { r.vestir({ cores: {}, enfeite: 'nenhum' }); r.estragar([]); } }
  private gestos: Partial<Record<AnimConserto, Gesto>> = {};
  /** Um gesto de conserto. Só existe um de cada, e quem estiver em cena usa. */
  gesto(a: AnimConserto): Gesto { return (this.gestos[a] ??= fazerGesto(a, this)); }
  private receberBoneco<T extends Boneco>(b: T, quem: string): T {
    b.raiz.userData.quem = b.cenario.userData.quem = quem;
    b.raiz.visible = b.cenario.visible = false;
    b.soprar = (tipo, ponto, direcao, forca) => this.sopros.soltar(tipo, ponto, direcao, forca);
    b.noVidro = (acao, onde = [0, 0]) => { const [x, y] = Array.isArray(onde) ? onde : this.vidro.atras(onde); this.vidro.por(acao, x, y, Math.max(5, this.paciencia.conta)); if (acao === 'toc') this.palco.tremer(0.35); };
    b.pontoDoVidro = (x, y, longe, em) => this.vidro.noMundo(x, y, longe, em);
    this.quintal.cena.add(b.raiz, b.cenario);
    return b;
  }

  receberNivel(n: Nivel, m: MalhasSnow): void {
    this.snow.receber(n, m);
    this.acertarDetalhe();
    if (n !== 0) return;
    // prepara os materiais dela agora, para a primeira troca de tela não engasgar
    const v = this.snow.raiz.visible;
    this.snow.raiz.visible = true;
    this.palco.ren.compile(this.quintal.cena, this.palco.camera);
    this.snow.raiz.visible = v || this.tela === 'snow' || this.anim === 'encontro';
  }

  // ---------- bolinhas e sucata ----------
  private _gudes: Bolinhas | null = null;
  get gudes(): Bolinhas { if (!this._gudes) { this._gudes = new Bolinhas(this.brilho); this.quintal.cena.add(this._gudes.malha); } return this._gudes; }
  private _sucata: Sucata | null = null;
  get sucata(): Sucata { if (!this._sucata) { this._sucata = new Sucata(this.brilho); this.quintal.cena.add(this._sucata.grupo); } return this._sucata; }
  /** Quem carrega cada moeda pela cena. */
  junta(moeda: Moeda): Revoada { return moeda === 'sucata' ? this.sucata : this.gudes; }
  private noContador = { sucata: new THREE.Vector3(), bolinhas: new THREE.Vector3() };
  private atrasDoContador(moeda: Moeda): THREE.Vector3 { const c = this.contadores[moeda], r = this.palco.ren.domElement.getBoundingClientRect(); return this.vidro.noMundo(((c.x - r.left) / r.width) * 2 - 1, 1 - ((c.y - r.top) / r.height) * 2, this.palco.distancia * 0.36, this.noContador[moeda]); }
  /** O ponto da cena que fica atrás de cada contador, a meio caminho da câmera. */
  readonly pontoDoContador: Record<Moeda, () => THREE.Vector3> = { sucata: () => this.atrasDoContador('sucata'), bolinhas: () => this.atrasDoContador('bolinhas') };
  /** Conta uma a uma, conforme chegam. Devolve o que chamar em cada chegada. */
  creditar(moeda: Moeda, quantas: number): (i: number, de: number) => void {
    let chegaram = 0, somadas = 0;
    this.aCaminho[moeda] += quantas; this.aoNotar();
    return (_i, de) => {
      const ate = Math.round((quantas * ++chegaram) / de);
      this.aCaminho[moeda] = Math.max(0, this.aCaminho[moeda] - (ate - somadas)); somadas = ate;
      this.aoNotar(); this.dizer(moeda === 'sucata' ? 'pecinha' : 'gude', { vol: 0.5, tom: Math.min(14, chegaram) });
    };
  }
  /** Estouram de um lugar e correm para o contador. */
  estourar(moeda: Moeda, de: THREE.Vector3, quantas: number): void { this.junta(moeda).estourar(de, quantas, this.pontoDoContador[moeda], this.creditar(moeda, quantas)); }
  /** Uma pilha inteira voa para o contador. Se ela ainda não apareceu na cena, as peças saem do mesmo lugar. */
  levar(moeda: Moeda, chave: string, de: THREE.Vector3, quantas: number): void {
    const j = this.junta(moeda), para = this.pontoDoContador[moeda], credita = this.creditar(moeda, quantas);
    if (!j.recolher(chave, para, credita)) j.entregar(de, quantas, para, credita);
  }
  /** O que estava no ar já é do jogador: o contador mostra tudo. */
  private quitar(): void { this.aCaminho.sucata = this.aCaminho.bolinhas = 0; this.aoNotar(); }
  /** Tira de cena as pilhas e o que voava. */
  recolherTudo(): void { this._gudes?.esvaziarTudo(); this._sucata?.esvaziarTudo(); this.quitar(); }

  // ---------- cenas ----------
  cena(tela: Tela): Cena { return (this.cenas[tela] ??= new CENAS[tela](this)); }
  /** A cena, se alguém já passou por ela. Não monta nada. */
  visitada(tela: Tela): Cena | null { return this.cenas[tela] ?? null; }

  escolher(tela: Tela, anim: Anim): void {
    this.antesDeMudar();
    const trocou = tela !== this.tela || !this.atual, { palco } = this, k = `${tela}/${anim}`;
    if (trocou) { this.atual?.sair(); this.vidro.limpar(); this.sopros.limpar(); for (const j of [this._gudes, this._sucata]) if (j) { j.pousar(); j.comPilhas = tela === 'cidade'; } this.quitar(); }
    this.tela = tela;
    this.anim = anim;
    this.t = 0;
    this.vez = this.vezes[k] = (this.vezes[k] ?? -1) + 1;
    palco.passo.x = palco.passo.z = 0;
    this.atual = this.cena(tela);
    this.atual.entrar(anim, trocou);
    this.acertarDetalhe();
    palco.zerarMedida();
    this.abrirRoteiro(0);
    if (trocou) this.som?.calar(0.12);
    this.aoMudar(tela, anim);
  }

  /** 0 escolhe sozinho: malha completa de perto, leve quando a câmera se afasta. */
  detalhe: 'auto' | 'completa' | 'leve' = 'auto';
  acertarDetalhe(): void {
    const longe = this.tela === 'cidade' || (this.tela === 'snow' && this.anim === 'roubo');
    this.snow.trocarNivel(this.detalhe === 'leve' || (this.detalhe === 'auto' && longe) ? 1 : 0);
  }
  duracao(): number { return this.cena(this.tela).duracao(this.anim); }
  /** Tempo total em cena, contando as repetições de quem repete. */
  get duracaoTotal(): number { const v = this.cena(this.tela).voltas(this.anim); return this.duracao() * (Number.isFinite(v) ? v : 1); }

  // ---------- sons ----------
  private abrirRoteiro(volta: number): void {
    if (volta) this.vez = this.vezes[`${this.tela}/${this.anim}`] = this.vez + 1;
    this.volta = volta;
    this.prox = 0;
    this.roteiro = partitura(this.tela, this.anim, volta, this.vez);
  }

  /** Toca o que cai entre agora e o próximo quadro, no instante exato. */
  private reger(dt: number): void {
    const som = this.som, c = this.t - this.volta * this.duracao(), adiante = Math.min(0.05, dt) + 0.004;
    while (this.prox < this.roteiro.length && this.roteiro[this.prox].t <= c + adiante) {
      const e = this.roteiro[this.prox++], falta = e.t - c;
      if (falta < -0.25) continue; // o jogo voltou do segundo plano: não despeja sons atrasados
      if (e.treme) this.palco.tremer(e.treme);
      if (!som || this.quieto) continue;
      if (e.cala) som.calar(0.05, e.cala);
      if (e.derrete) som.derreterMusica(e.derrete);
      if (e.musica !== undefined) som.musica(e.musica && this.comMusica);
      if (e.som) this.dizer(e.som, e, Math.max(0, falta) + (e.depois ?? 0));
    }
  }

  /** Quem empresta a boca para cada voz. */
  private dono(d: Dono): Falante | null {
    const b: Falante | null = d === 'Palhaço de mola' ? this.palhaco : d === 'Robô de lata' ? this._robo : d === 'Urso de pelúcia' ? this._urso : DONO_NOVO[d] ? this.figuras[DONO_NOVO[d]!] ?? null : null;
    return b?.raiz.visible ? b : null;
  }
  /** Toca um som; se for fala, a boca do dono acompanha. */
  dizer(nome: NomeSom, { vol = 1, tom = 0, abafado = false, variacao }: Partial<Evento> & { variacao?: number } = {}, quando = 0): Toque | null {
    const q = this.som?.tocar(nome, { vol, tom, abafado, quando, variacao }) ?? null, { fala, dono } = receita(nome);
    if (q && fala) this.dono(dono)?.falar(planejarFala(fala, q.variacao), quando, 2 ** (tom / 12));
    return q;
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number): void {
    this.t += dt;
    const { palco } = this, volta = Math.floor(this.t / this.duracao()), cena = this.cena(this.tela);
    if (volta !== this.volta) {
      if (volta >= cena.voltas(this.anim)) this.escolher(this.tela, cena.depois(this.anim)); else this.abrirRoteiro(volta);
    }
    const cansou = this.acordado && !this.quieto ? this.paciencia.passar(dt, this.anim === 'parado') : null;
    if (cansou) this.reclamar(cansou);
    this.reger(dt);
    palco.moverCamera(dt);
    this.quintal.ajustarNevoa(palco.distancia, palco.naCidade);
    const tv = Math.tan((palco.camera.fov * Math.PI) / 360);
    for (const b of [this._robo, this._urso]) if (b) { b.abertura.altura = tv; b.abertura.largura = tv * palco.camera.aspect; }
    this.atual!.avancar(dt, this.t, this.anim);
    this._gudes?.avancar(dt); this._sucata?.avancar(dt);
    this.sopros.avancar(dt, palco.camera);
    this.vidro.avancar(dt);
  }

  desenhar(): void { this.palco.desenhar(this.quintal.cena); }
  /** Prepara os materiais sem travar a página, enquanto o letreiro cai. */
  async preparar(): Promise<void> { this.palco.moverCamera(0); await this.palco.ren.compileAsync(this.quintal.cena, this.palco.camera); }

  // ---------- toque ----------
  raio(px: number, py: number): THREE.Raycaster {
    const { palco } = this, r = palco.ren.domElement.getBoundingClientRect(), raio = new THREE.Raycaster();
    palco.camera.updateMatrixWorld();
    raio.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2), palco.camera);
    return raio;
  }
  /** Onde um ponto do quintal aparece na tela, em pixels. */
  naTela(p: THREE.Vector3): [number, number] {
    const r = this.palco.ren.domElement.getBoundingClientRect(), q = p.clone().project(this.palco.camera);
    return [((q.x + 1) / 2) * r.width + r.left, ((1 - q.y) / 2) * r.height + r.top];
  }
  /** O que está embaixo do dedo. */
  tocarEm(px: number, py: number): Alvo {
    const { palco, quintal } = this, r = palco.ren.domElement.getBoundingClientRect();
    for (const a of this.raio(px, py).intersectObjects(quintal.cena.children, true)) {
      let o: THREE.Object3D | null = a.object, parte = '', visivel = true;
      for (let k: THREE.Object3D | null = o; k; k = k.parent) if (!k.visible || k === palco.camera) visivel = false;
      if (!visivel) continue;
      for (; o; o = o.parent) {
        if (!parte && o.userData.parte) parte = o.userData.parte;
        const quem = o.userData.quem as string | undefined;
        if (!quem) continue;
        // o nariz é menor que um dedo: um toque pertinho também vale
        if (quem === 'palhaco' && parte !== 'mao' && this.palhaco.pontaDoNariz(this.nariz)) {
          const n = this.nariz.project(palco.camera), dx = ((n.x + 1) / 2) * r.width + r.left - px, dy = ((1 - n.y) / 2) * r.height + r.top - py;
          if (Math.hypot(dx, dy) < 21) parte = 'nariz';
        }
        return { quem, parte: parte || (quem === 'snow' ? 'pelo' : 'corpo'), ponto: a.point, objeto: a.object };
      }
      if (parte === 'casa' || parte === 'grama') return { quem: parte, parte, ponto: a.point, objeto: a.object };
    }
    return { quem: null, parte: '', ponto: null, objeto: null };
  }

  private ultimaFala: NomeSom | '' = '';
  /** Sorteia uma fala sem repetir a anterior. */
  sortear(l: readonly NomeSom[]): NomeSom { const o = l.length > 1 ? l.filter((x) => x !== this.ultimaFala) : l; return (this.ultimaFala = o[Math.floor(Math.random() * o.length)]) as NomeSom; }

  /** Um toque curto: tudo responde com movimento e som. */
  cutucar(px: number, py: number): string {
    if (this.vidro.tocar(this.raio(px, py))) return 'vidro';
    const alvo = this.atual!.alvo(px, py) ?? this.tocarEm(px, py), { quem, parte } = alvo;
    if (!quem) return '';
    if (!this.atual!.tocar(alvo)) REACOES[quem]?.(this, alvo);
    if (quem !== 'casa' && quem !== 'grama' && quem !== 'snow' && quem !== 'lugar') { const m = this.paciencia.tocou(); if (m) this.reclamar(m); }
    return parte;
  }

  /** O brinquedo fala com quem está do outro lado do vidro. */
  reclamar(motivo: Motivo): boolean {
    const a = this.anim === 'parado' && !this.quieto ? this.cena(this.tela).queixa(motivo) : null;
    if (!a) return false;
    this.som?.calar(0.08);
    this.escolher(this.tela, a);
    return true;
  }
}
