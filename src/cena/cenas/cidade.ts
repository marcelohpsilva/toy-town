// A cidade: caixa de papelão, sucata pelo quintal, construções e quem mora nelas. Cada toque vira uma ação da partida, e cada acontecimento da partida vira movimento e som.
import * as THREE from 'three';
import { sorteio } from '../../nucleo/matematica';
import type { NomeDaFigura } from '../../nucleo/figuras';
import { Partida, type Acontecimento, type Ficha } from '../../partida';
import { abriga, achar, cacamba, clima, forca, marteladas, podePagar, precoDeConstruir, comodosNovos, precoDoRemendo, predios, quebradosDaCasa, receber, semComeco, sucata, terraDeSucata, type Boneco, type Carta, type Cidade, type Endereco, type Erguido, type Predio, type Preco } from '../../regras/cidade';
import { nasceMorador } from '../../regras/casa';
import { carinha } from '../../regras/humor';
import { mesmo } from '../../regras/mapa';
import { alcanceDoMecanico } from '../../regras/vida';
import { BRINQUEDOS, MATERIAIS, PREDIOS, type ModeloDeCasa, type Tipo } from '../../regras/conteudo';
import { melhoriaBoa, proximoPasso, sugestao, type Passo } from '../../regras/guia';
import { novaCidade } from '../../regras/nova';
import { podeAbrirAba } from '../../regras/obras';
import type { Achado } from '../../regras/oficina';
import { snowPronta } from '../../regras/snow';
import { ABAS, FAIXAS, MONTE, OFICINA, type AreaId, type DeSucata, type PredioId } from '../../regras/precos';
import { rondas, soldados } from '../../regras/quintal';
import { novoSalvo } from '../../regras/salvo';
import type { NomeSom } from '../../som/receitas';
import { Balao } from '../cidade/baloes';
import { Barraco } from '../cidade/barraco';
import { Casinha, Plaquinha } from '../cidade/casas';
import type { Construcao } from '../cidade/construcao';
import { ABRE, Maquete, PORTAO_ABRE } from '../cidade/maquete';
import { Mineradora } from '../cidade/mineradora';
import { Elenco, type Ator } from '../cidade/moradores';
import { Oficio } from '../cidade/oficio';
import { Monte } from '../cidade/monte';
import { OficinaDaAba } from '../cidade/oficina';
import { CORES_DE_SUCATA } from '../cidade/pecinhas';
import { LATA, LOTES, MONTE_EM, OFICINA_EM, PORTAO, chaoEm, endereco, indice, lugarDoMontinho, meioDaArea, naRua, noLote, semGrama, sombra, vista, vistaDaAba, vistaDoLote, vistaDoPortao, type Ponto } from '../cidade/planta';
import { Quartel } from '../cidade/quartel';
import { Rua } from '../cidade/rua';
import { Torre } from '../cidade/torre';
import { Tropa } from '../cidade/tropa';
import { VisitaDaSnow } from '../cidade/visita-da-snow';
import { pedinte } from '../teatro/rua';
import { CORO } from '../coro';
import type { Anim, Mundo } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena, type Alvo } from './cena';

const P = new THREE.Vector3(), D = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0.3);
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Quanto tempo sem toque até a seta aparecer. */
const PACIENCIA = 6;
/** Distância, em pixels, em que um toque ainda vale para uma coisa menor que o dedo. */
const FOLGA = 30;
const estatico = (o: THREE.Object3D | null, k: string): unknown => { for (; o; o = o.parent) if (o.userData[k] !== undefined) return o.userData[k]; return undefined; };

type Molde = new (nivel: number, cor: number, env: THREE.Texture | null) => Construcao;
const MOLDES: Record<DeSucata, Molde> = { barraco: Barraco, mineradora: Mineradora, torre: Torre, quartel: Quartel };
/** Cada obra tem a própria chuva de peças, com o som no mesmo compasso. */
const OBRA: Record<DeSucata, NomeSom> = { barraco: 'obraBarraco', mineradora: 'obraMineradora', torre: 'obraTorre', quartel: 'obraQuartel' };
const CASA: Record<ModeloDeCasa, NomeSom> = { papelao: 'casaPapelao', carretel: 'casaCarretel' };
const somDaObra = (p: Pick<Predio, 'tipo' | 'modelo'>): NomeSom => (p.tipo === 'casa' ? CASA[p.modelo] : OBRA[p.tipo]);
/** O que cada construção responde quando alguém bate nela sem ter o que recolher. */
const BATE: Record<PredioId, NomeSom> = { barraco: 'papelao', mineradora: 'broca', torre: 'avista', quartel: 'corneta', casa: 'papelao' };
/** Altura do balão de aviso em cima de cada construção. */
const TOPO: Record<PredioId, number> = { barraco: 0.72, mineradora: 1.06, torre: 1.5, quartel: 0.72, casa: 0.98 };
/** Altura do telhado, para quem resolve sentar nele. */
const TELHADO: Record<PredioId, number> = { barraco: 0.52, mineradora: 0.9, torre: 1.3, quartel: 0.6, casa: 0.78 };
/** A cidade de mentira do tutorial, e o que enche os três lotes que faltam nela. */
const ENSAIO = 'tutorial', URSO = 41, ROBO = 42, ENCHE: readonly [DeSucata, number][] = [['mineradora', 1], ['torre', 3], ['quartel', 4]];

export class CenaCidade extends Cena {
  private raiz = new THREE.Group();
  private maquete: Maquete; private monte: Monte; private tropa: Tropa;
  readonly elenco: Elenco;
  private bancada: OficinaDaAba;
  private visita: VisitaDaSnow;
  readonly rua: Rua; private oficio: Oficio;
  private obras: (Construcao | null)[] = LOTES.map(() => null);
  private placas: Plaquinha[];
  /** Lotes já pagos, esperando a chuva de peças. */
  private emObra = new Set<number>();
  /** Marteladas que cada construção quebrada já levou. */
  private batidas = LOTES.map(() => 0);
  /** Balões das construções e dos montes escondidos, pela chave da pilha. */
  private avisos = new Map<string, Balao>();
  private seta = new Balao(0.34);
  private vitrine = new THREE.Vector3();
  private agenda: { falta: number; faz: () => void }[] = [];
  private ocioso = 0; private fumaca = 1; private quem = ''; private atencao = 4; private pensa = 0;
  private emCena = false;
  /** Montinhos que o jogador já viu cair. */
  private vistos = new Set<number>();
  /** O relógio dos soldados, corrido quadro a quadro: o das regras só anda quatro vezes por segundo. */
  private ronda = 0;
  /** Tempo da abertura, quando a caixa cai no quintal pela primeira vez. Negativo: já passou. */
  private estreia = -1;
  private ficha: Ficha | null = null;
  /** A cidade de mentira onde o tutorial se representa, com as regras de verdade. A do jogador espera, intacta. */
  private ensaio: Partida | null = null;
  /** O passo do tutorial para o qual o ensaio já está armado. */
  private armado = -1;
  /** Quem está escolhendo casa na demonstração, e a casa que ele olha. */
  private muda: { id: number; onde: Endereco | null } | null = null;
  /** Para onde a seta do tutorial aponta. */
  private mira: { x: number; y: number; z: number } | null = null;
  /** O tutorial está para subir. Até lá a cena não aceita toques. */
  private vaiEnsinar = false;

  constructor(m: Mundo) {
    super(m);
    const env = m.reflexo;
    this.maquete = new Maquete(env); this.monte = new Monte(env); this.elenco = new Elenco(m); this.tropa = new Tropa(env); this.bancada = new OficinaDaAba(env); this.rua = new Rua(m, this.elenco); this.visita = new VisitaDaSnow(m, this.elenco, {
      apronta: (a) => m.partida?.snowApronta(a) ?? null, solta: (id, salvo) => { m.partida?.snowSolta(id, salvo); }, vai: (v) => { m.partida?.snowVai(v); }, sacode: (i) => this.obras[i]?.balancar(), recado: (t) => m.recado(t, 'aviso'),
      lixo: (de) => { this.monte.tremer(); this.monte.lancar(sorte(['tampinha', 'botao', 'lata', 'bloco', 'rolha', 'engrenagem'] as const), de, 0.8); },
    }); this.oficio = new Oficio(m, this.elenco, (i) => { const v = this.obras[i], p = this.predio(i); return v && p ? LOTES[i].y + TELHADO[p.tipo] * LOTES[i].jeito.tam : 0; });
    this.placas = LOTES.map((l, i) => { const p = new Plaquinha(env, l.jeito.tam), o = noLote(i, 'placa'); p.raiz.position.set(o.x, l.y, o.z); p.raiz.rotation.y = -l.lado * 0.1; p.raiz.userData.lote = i; p.raiz.visible = false; return p; });
    this.raiz.add(this.maquete.grupo, this.monte.raiz, this.monte.voadoras, this.elenco.grupo, this.tropa.grupo, this.bancada.raiz, this.bancada.banco, this.rua.grupo, this.oficio.grupo, this.visita.grupo, this.seta.sprite, ...this.placas.map((p) => p.raiz));
    this.raiz.visible = false; m.quintal.cena.add(this.raiz);
    this.elenco.aoChegar = (a) => this.chegou(a);
    this.elenco.chama = (a) => this.chamando(a);
    this.elenco.trambolho.aoDespejar = (de, cheio) => this.despejar(de, cheio);
    m.partida?.ouvir((a) => this.acontecer(a));
  }
  /** A cidade que está em cena: a do jogador ou a do tutorial. */
  get cidade(): Cidade | null { return (this.ensaio ?? this.m.partida)?.cidade ?? null; }
  /** Só durante o tutorial: a interface mostra os números daqui. */
  get demonstracao(): Cidade | null { return this.ensaio?.cidade ?? null; }
  private agendar(falta: number, faz: () => void): void { this.agenda.push({ falta, faz }); }
  private predio(i: number): Predio | null { const l = LOTES[i]; return this.cidade?.areas[l.area]?.[l.lote] ?? null; }
  /** O meio da construção, na altura de quem olha. */
  private noAlto(i: number, y = 0.5): THREE.Vector3 { const o = noLote(i, 'casa'); return P.set(o.x, LOTES[i].y + y, o.z); }

  // ---------- entrar e sair ----------
  entrar(anim: Anim, trocou: boolean): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = this.m.palco.sombraAlternada = true;
    if (trocou) {
      q.esconderCidade(true); for (const r of q.robos) r.visible = false;
      this.enquadrar();
      this.refazer(this.quem !== (this.cidade?.id ?? ''));
    }
    if (anim === 'coro') this.elenco.comecarCoro();
  }
  override sair(): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = this.m.palco.sombraAlternada = false; this.agenda = []; this.emObra.clear(); this.ficha = null;
    this.ensaio = this.mira = this.lar = this.muda = null; this.armado = -1; this.vaiEnsinar = false;
    this.visita.parar(); this.elenco.trambolho.estacionar(); this.rua.parar(); this.oficio.parar(); this.foco = null;
    q.esconderCidade(false); q.cortarGrama(null);
  }
  duracao(anim: Anim): number { return anim === 'coro' ? CORO.fim : anim === 'tonto' ? 5 : 1e9; }
  override voltas(anim: Anim): number { return anim === 'coro' || anim === 'tonto' ? 1 : Infinity; }
  override queixa(motivo: Motivo): Anim | null {
    if (this.estreia >= 0 || this.ensaio || !this.elenco.gente.some((a) => a.papel === 'mora')) return null;
    if (motivo === 'abandono') { this.elenco.onda(0, 4, 0.7); return null; }
    if (motivo === 'volta') { this.elenco.onda(0, 4, 1); return null; }
    return motivo === 'giro' ? 'tonto' : 'coro';
  }
  private reservas = [() => new Barraco(1, 0, this.m.reflexo), () => new Mineradora(1, 1, this.m.reflexo), () => new Torre(1, 4, this.m.reflexo), () => new Quartel(1, 5, this.m.reflexo)];
  /** Um passo por vez, enquanto o jogador olha o letreiro: monta bonecos e construções de reserva. Falso quando não há mais o que adiantar. */
  adiantar(): boolean { return this.elenco.adiantar() || !!this.reservas.shift()?.(); }

  // ---------- câmera ----------
  /** A câmera vai para onde a ficha aberta fala. */
  mostrarFicha(f: Ficha | null): void {
    const antes = this.ficha, mudou = f?.tipo !== antes?.tipo || JSON.stringify(f) !== JSON.stringify(antes);
    this.ficha = f;
    if (f?.tipo === 'tutorial') { if (mudou) this.ensinar(f.passo); } else if (this.ensaio) this.fimDaAula();
    if (mudou) this.enquadrar(false);
  }
  /** A casa cuja porta está em foco: quem entra se aproxima dela, e quem sai começa de lá. */
  private porta: Endereco | null = null;
  irAPorta(onde: Endereco | null, ja = false): void { this.porta = onde; if (this.emCena) { this.enquadrar(false); if (ja) this.m.palco.moverCamera(0); } if (onde) this.obras[indice(onde)]?.balancar(); }
  private enquadrar(voltar = true): void {
    const f = this.ficha, c = this.cidade, perto = (x: number, y: number, z: number, l: number, a: number, elevacao: number): Enquadro => ({ x, y, z, meiaLargura: l, meiaAltura: a, elevacao, folga: 0.95 });
    let e = vista(c);
    if (this.porta) { const i = indice(this.porta), o = noLote(i, 'casa'); e = perto(o.x, LOTES[i].y + 0.3, o.z + 0.12, 0.42, 0.42, 0.42); }
    else if (this.foco && !f) e = perto(this.foco.x, chaoEm(this.foco) + 0.3, this.foco.z, 0.98, 0.72, 0.5);
    else if (f?.tipo === 'construir' && f.onde) e = vistaDoLote(indice(f.onde));
    else if (f?.tipo === 'oficina' || f?.tipo === 'fabrica') e = perto(1.1, 0.35, 2.75, 1.25, 0.9, 0.62);
    else if (f?.tipo === 'predio') e = vistaDoLote(indice(f.onde));
    else if (f?.tipo === 'aba') e = vistaDaAba(f.area);
    else if (f?.tipo === 'portao') e = vistaDoPortao(!!c?.areas.varanda);
    else if (f?.tipo === 'maquina') e = perto(0.2, 0.35, 3.1, 1.3, 0.8, 0.5);
    else if (f?.tipo === 'tutorial') e = [perto(0, 0.1, 0.75, 2.9, 3.2, 0.72), perto(0.1, 0.2, 3.05, 2.1, 1.75, 0.72), perto(1.05, 0.35, 2.9, 1.3, 1, 0.6), perto(0, 0.2, 0.7, 2.3, 2.3, 0.78), perto(-1.05, 0.3, 1.4, 0.95, 0.75, 0.5), perto(-0.95, 0.35, 1.55, 0.95, 0.75, 0.45), perto(-0.7, 0.35, 1.5, 1.15, 0.85, 0.5), perto(0.5, 0.1, 0.2, 2.95, 2.5, 0.8)][f.passo];
    this.m.palco.enquadrar(e, voltar);
  }
  // ---------- a câmera segue a graça ----------
  /** A cena de rua que a câmera foi ver de perto. */
  private foco: Ponto | null = null;
  private olhar(o: Ponto | null): void { if (this.foco === o) return; this.foco = o; if (this.emCena) this.enquadrar(!o); }
  /** Uma novidade na rua merece ser vista de perto, desde que o jogador não esteja ocupado. Acabou a cena, a câmera volta. */
  private seguirARua(): void {
    if (this.foco) { if (!this.rua.naCena(this.foco) || this.ficha) this.olhar(null); return; }
    const o = this.rua.novidade;
    if (o && !this.ficha && !this.porta && !this.ensaio && !this.visita.passando && this.ocioso > (this.rua.encenando.some((x) => x.que === 'boing') ? 0.6 : 2.2)) { this.rua.olhou(); this.olhar(o); }
  }
  /** Quem escreveu e foi chamado à rua sai de casa com a carta na mão. Lida a carta, volta. */
  private atendeu = 0;
  private aRua(dt: number, c: Cidade, livre: boolean): void {
    const { elenco, m } = this; let espera: Carta | null = null;
    for (const a of elenco.gente) {
      if (a.papel !== 'mora') continue;
      const k = c.cartas.find((x) => x.de === a.quem.id && x.chamou && !x.lida && !x.elogio);
      if (k && !a.posto && elenco.livre(a) && !this.rua.marcado(a.quem.id)) { const o = naRua(a.vaga); elenco.postar(a, { ...o, giro: -Math.PI / 2 }, (g) => pedinte(g, a.tipo, a.t), 'bravo'); a.pede = 'envelope'; }
      else if (!k && a.pede === 'envelope') { a.pede = null; elenco.postar(a, null, null, 'bravo'); }
      if (k && a.naPose && a.pede === 'envelope') espera = k;
    }
    // ninguém precisa descobrir a carta: se o jogador está à toa, ela se abre
    this.atendeu = espera && livre && !this.ficha && !this.foco && !this.ensaio && this.ocioso > 1.5 ? this.atendeu + dt : 0;
    if (espera && this.atendeu > 1.2) { this.atendeu = 0; m.dizer('papelCai', { vol: 0.8 }); m.abrirFicha({ tipo: 'carta', id: espera.id }); }
  }
  /** Grama aparada e sombra do tamanho que a cidade tem hoje. */
  private arredores(): void { const c = this.cidade, { quintal: q } = this.m; q.cortarGrama(semGrama(c)); q.focarSombra(...sombra(c)); }

  // ---------- a cidade das regras aparece aqui ----------
  /** A próxima cidade que aparecer acabou de ganhar nome: um giz escreve na hora. */
  aEscrever = false;
  /** Confere lote por lote e brinquedo por brinquedo. `ja`: tudo no lugar de uma vez, sem cerimônia. */
  private refazer(ja: boolean): void {
    const c = this.cidade, m = this.m;
    // cada cidade conta os brinquedos do um em diante: a gente de uma nunca vira a da outra
    if (this.quem !== (c?.id ?? '')) this.elenco.esvaziar();
    this.quem = c?.id ?? '';
    let dura = 0;
    if (c && this.aEscrever) { dura = this.maquete.escrever(c.nome); for (let q = 0; q < dura; q += 0.62) m.dizer('giz', { vol: 0.9 }, q); m.dizer('achado', { tom: 2 }, dura + 0.1); this.ocioso = 0; } else this.maquete.batizar(c?.nome ?? '');
    this.aEscrever = false;
    // o que estava no ar já é do jogador: os contadores mostram tudo
    if (ja) { m.recolherTudo(); this.agenda = []; this.emObra.clear(); this.vaiEnsinar = false; this.visita.parar(); this.rua.parar(); this.oficio.parar(); this.foco = null; }
    this.maquete.ajustar(c); this.bancada.ajustar(!!c?.temOficina); this.arredores(); this.erguer(); this.alojar();
    this.monte.encher(c ? c.monte.punhados / MONTE.cabe : 0, ja);
    this.elenco.trambolho.estacionar();
    if (c) { this.elenco.sincronizar(c, ja); this.ronda = c.ronda; }
    this.vistos = new Set(c?.quintal.montinhos.map((x) => x.id)); this.pilhas(); this.pensa = 0;
    // cidade que ainda não começou abre com o tutorial, assim que o giz termina
    if (c && !this.ensaio && !this.vaiEnsinar && semComeco(c)) { this.vaiEnsinar = true; this.agendar(dura + 0.7, () => { this.vaiEnsinar = false; if (semComeco(c)) m.abrirFicha({ tipo: 'tutorial', passo: 0 }); }); }
  }
  /** Põe no chão o que as regras dizem que está de pé, e uma placa em cada lote vago. */
  private erguer(): void {
    LOTES.forEach((l, i) => {
      const p = this.predio(i), v = this.obras[i], serve = !!v && !!p && v.tipo === p.tipo && v.nivel === p.nivel && (!(v instanceof Casinha) || v.modelo === p.modelo);
      if (v && !serve) { this.raiz.remove(v.raiz); this.obras[i] = null; }
      if (p && !this.obras[i] && !this.emObra.has(i)) this.levantar(i, p);
      this.obras[i]?.entortar(p?.quebrado ? this.torta(i, p) : 0, true);
      this.placas[i].raiz.visible = !!this.cidade?.areas[l.area] && !p;
    });
  }
  private levantar(i: number, p: Pick<Predio, 'tipo' | 'modelo' | 'nivel'>): Construcao {
    const env = this.m.reflexo, l = LOTES[i], o = noLote(i, 'casa'), v = p.tipo === 'casa' ? new Casinha(p.modelo, p.nivel, i, env) : new MOLDES[p.tipo](p.nivel, i, env);
    if (this.obras[i]) this.raiz.remove(this.obras[i]!.raiz);
    v.raiz.position.set(o.x, l.y, o.z); v.raiz.rotation.y = -l.lado * 0.16; v.raiz.scale.setScalar(l.jeito.tam); v.raiz.userData.lote = i;
    this.obras[i] = v; this.raiz.add(v.raiz); this.placas[i].raiz.visible = false;
    return v;
  }
  private alojar(): void { const c = this.cidade, q = c && achar(c, 'quartel'), i = q ? indice(q) : -1, v = i >= 0 ? this.obras[i] : null; this.tropa.alojar(v && !v.montando ? noLote(i, 'porta') : null, v && !v.montando ? soldados(q!.predio) : 0); }
  /** Bolinhas nas portas, sucata nas caçambas e montinhos na grama. */
  private pilhas(): void {
    const c = this.cidade, { gudes, sucata } = this.m, vivas = new Set<string>();
    if (!c) return;
    for (const x of predios(c)) {
      const i = indice(x), v = this.obras[i], k = `c${i}`, n = v && !v.montando ? x.predio.guardado + 1e-6 : 0;
      vivas.add(k);
      if (abriga(x.predio)) { const o = noLote(i, 'porta'); gudes.pilha(k, { x: o.x, y: LOTES[i].y, z: o.z }, n); }
      // a caçamba balança com a mineradora: a pilha dela é posta no lugar a cada quadro
      else if (v instanceof Mineradora) sucata.pilha(k, v.cacamba(P), n >= 1 ? Math.max(1, Math.round((12 * n) / cacamba(x.predio.nivel))) : 0, 0.46);
    }
    for (const x of c.quintal.montinhos) { vivas.add(`m${x.id}`); sucata.pilha(`m${x.id}`, lugarDoMontinho(x), Math.min(12, x.vale)); }
    gudes.manter(vivas); sucata.manter(vivas);
  }
  private sujeira(): void { const c = this.cidade; if (c) this.monte.encher((c.monte.punhados - this.elenco.trambolho.devendo) / MONTE.cabe); }

  // ---------- o que acontece ----------
  private acontecer(a: Acontecimento): void {
    if (a.que === 'abriu') { if (!this.emCena) this.quem = ''; else if (this.ensaio && this.ficha?.tipo === 'tutorial') { this.armado = -1; this.ensinar(this.ficha.passo); } else { this.refazer(true); this.enquadrar(false); } return; }
    if (this.emCena && !this.ensaio) this.encenar(a);
  }
  private encenar(a: Acontecimento): void {
    const { m, elenco } = this, c = this.cidade;
    if (!c) return;
    if (a.que === 'passou') this.passou(a.passagem, c);
    else this.pensa = 0;
    if (a.que === 'cavou') this.cavado(a.achado);
    else if (a.que === 'catou') {
      const o = lugarDoMontinho(a.montinho), v = a.montinho.vale;
      m.levar('sucata', `m${a.montinho.id}`, P.set(o.x, o.y + 0.05, o.z).clone(), v);
      m.dizer('montinho', { vol: v > 3 ? 1 : 0.8, tom: v > 3 ? -2 : 0 }); m.sopros.soltar('poeira', P.set(o.x, o.y + 0.03, o.z), CIMA, 0.8);
      if (v > 3) { m.dizer('achado', { vol: 0.6 }, 0.12); m.sopros.soltar('estrela', P.setY(o.y + 0.3), CIMA, 1); m.recado(`Monte escondido: +${v} de sucata`, 'sucata'); }
      this.pilhas();
    } else if (a.que === 'recolheu') this.recolhido(indice(a.onde), a.veio);
    else if (a.que === 'construiu') this.construido(indice(a.onde), a);
    else if (a.que === 'melhorou') this.melhorado(indice(a.onde), a.custou);
    else if (a.que === 'reformou') this.reformado(indice(a.onde), a.custou);
    else if (a.que === 'remendou') this.remendado(indice(a.onde), a.custou);
    else if (a.que === 'aba' || a.que === 'prefeitura') this.terrenoNovo(a.area, a.custou);
    else if (a.que === 'snow') m.estourar('sucata', P.copy(this.caiu), a.quantas);
    else if (a.que === 'aprontou') { for (const x of a.feito.montinhos) { this.vistos.add(x.id); m.sucata.pular(`m${x.id}`); } this.pilhas(); for (const x of a.feito.montinhos) m.sucata.pular(`m${x.id}`); }
    else if (a.que === 'soltou') { if (a.sucata) { m.estourar('sucata', P.copy(m.snow.raiz.position).setY(0.7), a.sucata); const x = elenco.ator(a.id); m.recado(`${x?.quem.nome ?? 'Alguém'} está a salvo. Pagou com o que tinha no bolso.`, 'coracao'); } }
    else if (a.que === 'oficina') { const o = OFICINA_EM; this.cobrar(a.custou, P.set(o.x, o.y + 0.2, o.z)); m.dizer('compra', { vol: 0.35 }); this.agendar(0.35, () => { this.bancada.ajustar(true, false); m.dizer('obraBarraco'); this.poeirada(o.x, o.y, o.z, 0.5); }); this.agendar(1.2, () => { m.dizer('consertou', { vol: 0.7 }); for (const q of [-1, 1]) m.sopros.soltar('estrela', P.set(o.x + 0.4 * q, 0.9, o.z), D.set(q, 1, 0.6), 1); }); }
    else if (a.que === 'fabricou') { const o = OFICINA_EM; this.bancada.balancar(); m.dizer('martelada'); m.dizer('martelada', { tom: 3 }, 0.18); this.poeirada(o.x, 0.3, o.z + 0.1, 0.3); elenco.sincronizar(c, false, P.set(o.x, 0.4, o.z)); }
    else if (a.que === 'mudouDeCasa') { elenco.sincronizar(c); this.pilhas(); const x = elenco.ator(a.id); if (x) elenco.comemorar(x, 0.05); m.dizer('mudanca', { vol: 0.5 }); }
    else if (a.que === 'imposto') { const x = elenco.ator(a.id); if (x) elenco.pular(x, 0, 0.6); }
    else if (a.que === 'corda') elenco.trambolho.estacionar();
    else if (a.que === 'mudou' || a.que === 'entregou') { this.maquete.batizar(c.nome); elenco.sincronizar(c); for (const x of elenco.gente) x.roupa.vestir(x.quem, x.estragos.includes('desbotado') ? 'tudo' : []); }
  }
  /** O tempo andou: o que chegou, o que caiu, quem enguiçou e o que quebrou. */
  private passou(p: Extract<Acontecimento, { que: 'passou' }>['passagem'], c: Cidade): void {
    const { m, elenco } = this;
    if (p.punhados) elenco.trambolho.devendo += p.punhados;
    if (p.enguicou) { elenco.sincronizar(c); const x = elenco.ator(p.enguicou.id); if (x) elenco.assustar(x); m.recado(`${p.enguicou.nome} enguiçou e foi para a oficina.`, 'maos'); }
    for (const onde of p.quebraram) this.quebrado(indice(onde));
    for (const q of p.pirracas) this.rua.deUmaPirraca(q);
    for (const q of p.quebraramComodos) if (q.bravo) { const i = indice(q.onde), o = this.noAlto(i, 0.4).clone(); this.obras[i]?.balancar(); m.dizer('quebrou', { vol: 0.5 }); this.poeirada(o.x, LOTES[i].y, o.z, 0.3); }
    for (const q of p.consertaram) this.oficio.acabou(q, c);
    if (p.trouxeram) {
      const q = achar(c, 'quartel');
      if (q) { const o = noLote(indice(q), 'porta'); m.sucata.entregar(new THREE.Vector3(o.x, LOTES[indice(q)].y + 0.35, o.z), p.trouxeram, m.pontoDoContador.sucata, m.creditar('sucata', p.trouxeram)); m.dizer('marcha', { vol: 0.35 }); }
    }
    for (const x of c.quintal.montinhos) if (!this.vistos.has(x.id)) {
      this.vistos.add(x.id);
      const o = lugarDoMontinho(x);
      if (!x.oculto) { m.dizer('pecinha', { vol: 0.22, tom: -5 }, 0.3); continue; }
      // o vigia viu um monte escondido
      const t = this.obras.find((v): v is Torre => v instanceof Torre);
      t?.apontar(o.x, o.z); m.dizer('avista', { vol: 0.7 });
    }
    this.pilhas(); this.sujeira();
  }

  // ---------- o que o dedo encontra ----------
  override alvo(px: number, py: number): Alvo | null {
    const achou = (parte: string, ponto: THREE.Vector3 | null, objeto: THREE.Object3D | null, quem = 'lugar', dado?: number): Alvo => ({ quem, parte, ponto: ponto?.clone() ?? null, objeto, dado });
    if (this.estreando) return achou('nada', null, null);
    const a = this.elenco.alvo(px, py), { m } = this, longe = (x: number, y: number, z: number): number => { const [u, v] = m.naTela(P.set(x, y, z)); return Math.hypot(u - px, v - py); };
    if (a) return achou('corpo', P.set(a.x, 0.4, a.z), a.b.raiz, 'morador');
    // pilhas e montinhos são menores que um dedo: vale o mais perto
    let melhor: Alvo | null = null, menos = FOLGA;
    const tentar = (d: number, faz: () => Alvo) => { if (d < menos) { menos = d; melhor = faz(); } };
    for (const x of this.cidade?.quintal.montinhos ?? []) { const o = lugarDoMontinho(x), k = x.vale > 3 ? 0.8 : 1; tentar(Math.min(longe(o.x, o.y + 0.08, o.z), x.oculto ? longe(o.x, o.y + 0.72, o.z) : Infinity) * k, () => achou('montinho', P.set(o.x, o.y, o.z), null, 'lugar', x.id)); }
    LOTES.forEach((l, i) => { if (m.gudes.naPilha(`c${i}`)) { const o = noLote(i, 'porta'); tentar(longe(o.x, l.y + 0.07, o.z), () => achou('casinha', P.set(o.x, l.y, o.z), this.obras[i]?.raiz ?? null)); } });
    if (melhor) return melhor;
    const s = this.tropa.perto(px, py, (p) => m.naTela(p));
    if (s) return achou('soldado', s, null);
    for (const h of m.raio(px, py).intersectObjects([this.raiz, m.snow.raiz, ...m.quintal.cena.children.filter((o) => o.userData.parte === 'grama')], true)) {
      let v = true; for (let k: THREE.Object3D | null = h.object; k; k = k.parent) if (!k.visible) v = false;
      if (!v) continue;
      if (estatico(h.object, 'quem') === 'snow') return achou('pelo', h.point, h.object, 'snow');
      const parte = estatico(h.object, 'parte') as string | undefined;
      if (parte) return achou(parte, h.point, h.object, parte === 'grama' ? 'grama' : 'lugar');
    }
    return null;
  }
  override tocar(alvo: Alvo): boolean {
    const { m, elenco } = this, p = m.partida!, c = this.cidade;
    this.ocioso = 0;
    if (m.anim !== 'parado' || !c) return true;
    if (this.foco && !(alvo.quem === 'morador' && elenco.gente.some((x) => x.b.raiz === alvo.objeto && this.rua.em(x)))) this.olhar(null);
    const lote = estatico(alvo.objeto, 'lote') as number | undefined;
    if (this.ensaio) { this.brincar(alvo, lote); return true; }
    if (alvo.quem === 'snow') { this.tocarNaSnow(); return true; }
    if (alvo.quem === 'grama') { this.naGrama(alvo.ponto); m.abrirFicha(null); return true; }
    if (alvo.quem === 'morador') { const a = elenco.gente.find((x) => x.b.raiz === alvo.objeto); if (a) this.tocarBoneco(a); return true; }
    if (alvo.parte === 'monte') { m.abrirFicha(null); p.cavar(); }
    else if (alvo.parte === 'montinho') { m.abrirFicha(null); p.catar(alvo.dado!); }
    else if (alvo.parte === 'soldado') this.continencia();
    else if (alvo.parte === 'oficina') { this.bancada.balancar(); m.dizer('toco', { vol: 0.8, tom: -3 }); m.abrirFicha({ tipo: 'oficina' }); }
    else if (alvo.parte === 'casinha' && lote !== undefined && this.ficha?.tipo === 'morar') this.escolherCasa(lote, this.ficha.id);
    else if (alvo.parte === 'casinha' && lote !== undefined) this.tocarConstrucao(lote);
    else if (alvo.parte === 'placa' && lote !== undefined) { this.placas[lote].pular(); m.dizer('toco', { vol: 0.8 }); m.abrirFicha({ tipo: 'construir', onde: endereco(lote) }); }
    else if (alvo.parte === 'portao' || (alvo.parte === 'varanda' && !c.areas.varanda)) { this.maquete.sacudirPortao(); m.dizer('portaTrancada'); m.abrirFicha({ tipo: 'portao' }); }
    else this.noPapelao(alvo, c);
    return true;
  }
  private naGrama(ponto: THREE.Vector3 | null): void { const { m } = this; if (!ponto) return; m.quintal.soltarFolhas(ponto); m.dizer('chuteDeGrama', { vol: 0.6, tom: 2 }); this.elenco.chamarAtencao(ponto, 2.4); }
  /** Chão e paredes. Uma parede pronta para cair balança e conta quanto custa. */
  private noPapelao(alvo: Alvo, c: Cidade): void {
    const { m } = this, aba = estatico(alvo.objeto, 'aba') as (typeof ABAS)[number] | undefined, madeira = alvo.parte === 'varanda';
    m.dizer(madeira ? 'toco' : 'papelao', { vol: 0.6, tom: madeira ? -5 : 0 });
    if (alvo.ponto) { m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); this.elenco.chamarAtencao(alvo.ponto, 1.3); }
    if (aba && !c.areas[aba]) { this.maquete.balancarAba(aba); if (podeAbrirAba(c, aba)) { m.abrirFicha({ tipo: 'aba', area: aba }); return; } }
    m.abrirFicha(null);
  }
  private continencia(): void { this.tropa.pular(); this.m.dizer('corneta', { vol: 0.8 }); }
  private tocarBoneco(a: Ator): void {
    const { m, elenco } = this, p = m.partida!, c = this.cidade!;
    if (this.rua.tocar(a)) return;
    const cena = this.rua.ondeEsta(a); if (cena) { this.rua.olhou(); this.olhar(cena); return; }
    elenco.cutucar(a); this.ondeMora(a);
    const diz = this.oficio.fala(a, c); if (diz) { m.recado(diz, 'martelo'); return; }
    if (a.servico !== null) { m.pedirOficina(a.servico); return; }
    if (a.papel === 'maquina') { if (!this.elenco.trambolho.trabalhando) m.pedirOficina('corda'); else m.abrirFicha({ tipo: 'maquina' }); }
    else if (a.papel === 'espera') m.abrirFicha({ tipo: 'morar', id: a.quem.id, onde: null });
    else if (a.papel === 'mora') {
      if (this.ficha?.tipo === 'morar' && this.ficha.id !== a.quem.id) { this.escolherCasa(a.vaga, this.ficha.id); return; }
      const k = this.chamou(a.quem.id);
      if (k) { m.abrirFicha({ tipo: 'carta', id: k.id }); return; }
      if (!a.anda) p.recolher(endereco(a.vaga));
      m.abrirFicha({ tipo: 'predio', onde: endereco(a.vaga) });
    }
  }
  /** A carta de quem saiu à rua para reclamar e ainda não foi ouvido. */
  private chamou(id: number): Carta | undefined { return this.cidade?.cartas.find((k) => k.de === id && k.chamou && !k.lida); }
  /** Com a ficha de mudança aberta, tocar numa casa a escolhe. */
  private escolherCasa(i: number, id: number): void {
    const { m } = this, p = this.predio(i), v = this.obras[i], b = m.partida!.achar(id), vai = !!p && abriga(p) && p.morador !== id && (p.morador === null || !this.cidade!.esperando.some((x) => x.id === id));
    v?.balancar(); m.dizer(vai ? 'toco' : 'semBolinhas', { vol: 0.7, tom: vai ? 4 : 0 });
    if (vai && b) m.abrirFicha({ tipo: 'morar', id, onde: endereco(i) });
  }
  /** Onde mora quem acabou de ser tocado: a casa balança e uma seta pula em cima dela. */
  private lar: { x: number; y: number; z: number; t: number } | null = null;
  private ondeMora(a: Ator): void {
    this.lar = null;
    if (a.papel === 'maquina') { this.elenco.trambolho.mostrarCasa(); this.lar = { x: LATA.x, y: LATA.alto + 0.08, z: LATA.z, t: 0 }; }
    else if (a.papel === 'mora') { const v = this.obras[a.vaga], q = this.predio(a.vaga), o = noLote(a.vaga, 'casa'); if (!v || !q) return; if (!v.montando) v.balancar(); this.lar = { x: o.x, y: LOTES[a.vaga].y + TOPO[q.tipo], z: o.z, t: 0 }; }
  }
  private dono(i: number): Ator | undefined { return this.elenco.gente.find((x) => x.papel === 'mora' && x.vaga === i); }
  /** Quebrada, leva uma martelada. Com alguma coisa guardada, entrega. Sem nada, conta quem é. */
  private tocarConstrucao(i: number): void {
    const { m } = this, v = this.obras[i], p = this.predio(i), onde = endereco(i);
    if (!v || !p || v.montando) return;
    if (p.quebrado) { this.martelar(i, p, v); return; }
    const dono = this.dono(i), chama = !!dono && (quebradosDaCasa(p).length > 0 || this.cidade!.cartas.some((k) => k.de === dono.quem.id && !k.lida));
    // quem tem um problema em casa não espera o jogador recolher primeiro
    if (m.partida!.recolher(onde) && !chama) { m.abrirFicha(null); return; }
    if (dono) { m.entrarNaCasa(onde); return; }
    v.balancar(); m.dizer(BATE[p.tipo], { vol: p.tipo === 'casa' || p.tipo === 'barraco' ? 0.5 : 0.7, tom: p.tipo === 'casa' ? 3 : 0 }); m.sopros.soltar('vapor', v.chamine(P), D.set(0, 1, 0), 1);
    if (p.tipo === 'quartel') this.tropa.pular();
    m.abrirFicha({ tipo: 'predio', onde });
  }
  private caiu = new THREE.Vector3();
  private tocarNaSnow(): void {
    const { m } = this, q = this.visita.tocar();
    m.dizer('aperto');
    if (!q || q === 'soltou') return;
    m.som?.calar(0.05); m.dizer('panico', { vol: 0.5, tom: -5 }, 0.1);
    this.caiu.copy(q.de); this.monte.lancar(q.forma, q.de, 0.9);
    m.partida!.derrubar();
  }

  // ---------- pagar, receber e comemorar ----------
  /** O preço sai do contador e cai onde a obra é. */
  private cobrar(p: Preco, onde: THREE.Vector3): void { const { m } = this; if (p.quanto) m.junta(p.moeda).pagar(m.pontoDoContador[p.moeda], onde.clone(), p.quanto, (k) => m.dizer(p.moeda === 'sucata' ? 'pecinha' : 'gude', { vol: 0.4, tom: -k % 5 })); }
  private brilhar(i: number, y = 0.9): void { const { m } = this, o = noLote(i, 'casa'); for (const s of [-1, 1]) m.sopros.soltar('estrela', P.set(o.x + 0.2 * s, LOTES[i].y + y, o.z), D.set(s, 1, 0.5), 1); }
  private poeirada(x: number, y: number, z: number, raio: number, n = 6): void { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.m.sopros.soltar('poeira', P.set(x + raio * Math.cos(a), y + 0.05, z + raio * Math.sin(a)), D.set(Math.cos(a), 0.5, Math.sin(a)), 1.3); } }
  private recolhido(i: number, veio: Preco): void {
    const { m, elenco } = this, v = this.obras[i], l = LOTES[i], o = noLote(i, 'porta'), dono = this.dono(i);
    const de = v instanceof Mineradora ? v.cacamba(P).clone() : P.set(o.x, l.y + 0.07, o.z).clone();
    m.levar(veio.moeda, `c${i}`, de, veio.quanto);
    v?.balancar();
    if (veio.moeda === 'sucata') m.dizer('montinho', { tom: -3 }); else m.dizer('portinha', { vol: 0.5 });
    if (dono && !dono.anda) elenco.pular(dono, 0.08, 0.7, false, true);
  }

  // ---------- obras ----------
  private construido(i: number, a: Pick<Predio, 'tipo' | 'modelo'> & { custou: Preco }): void {
    const { m } = this, chao = this.noAlto(i, 0.05).clone();
    this.emObra.add(i); this.placas[i].raiz.visible = false;
    this.cobrar(a.custou, chao); m.dizer('compra', { vol: a.custou.moeda === 'bolinhas' ? 0.8 : 0.35 }); m.sopros.soltar('poeira', chao, CIMA, 1);
    this.agendar(0.42, () => {
      this.emObra.delete(i);
      const p = this.predio(i);
      if (!p) return;
      const v = this.levantar(i, p);
      v.montar(); m.dizer(somDaObra(p));
      this.agendar(0.38, () => { m.palco.tremer(0.35); this.poeirada(chao.x, LOTES[i].y, chao.z, 0.34); });
      this.agendar(1.15, () => { this.brilhar(i); m.dizer('consertou', { vol: 0.6 }); });
      this.agendar(1.55, () => this.pronta(i, p));
    });
  }
  /** Assentou a última peça: quem esperava se muda, a torre já procura e os soldados saem. */
  private pronta(i: number, p: Predio): void {
    const { m } = this, c = this.cidade;
    if (!c) return;
    this.elenco.sincronizar(c); this.pilhas(); this.alojar();
    if (p.tipo === 'quartel') { this.ronda = c.ronda; this.tropa.pular(); m.dizer('corneta', { vol: 0.7 }); }
    if (p.tipo === 'torre') { this.obras[i]?.balancar(); m.dizer('avista', { vol: 0.5, tom: 3 }); }
  }
  private melhorado(i: number, custou: Preco): void {
    const { m } = this;
    this.cobrar(custou, this.noAlto(i)); m.dizer('compra', { vol: custou.moeda === 'bolinhas' ? 0.7 : 0.35 });
    this.agendar(0.4, () => {
      const p = this.predio(i);
      if (!p) return;
      this.levantar(i, p).festejar(); m.dizer('nivel'); this.brilhar(i); this.poeirada(this.noAlto(i).x, LOTES[i].y, P.z, 0.36); this.pilhas(); this.alojar();
      const dono = this.dono(i); if (dono) this.elenco.comemorar(dono, 0.25);
    });
  }
  /** O barraco leva umas marteladas, some na poeira e volta casa. */
  private reformado(i: number, custou: Preco): void {
    const { m } = this, o = this.noAlto(i, 0.1).clone();
    this.cobrar(custou, o); m.dizer('compra', { vol: 0.7 });
    this.agendar(0.35, () => { m.dizer('reforma'); });
    for (const t of [0.4, 0.62, 0.84]) this.agendar(t, () => { this.obras[i]?.martelar(); this.poeirada(o.x, LOTES[i].y, o.z, 0.3); });
    this.agendar(1.05, () => {
      const p = this.predio(i);
      if (!p) return;
      const v = this.levantar(i, p); v.montar(); m.dizer(somDaObra(p), { vol: 0.9 }); this.poeirada(o.x, LOTES[i].y, o.z, 0.4, 9);
      this.agendar(1.15, () => { this.brilhar(i); m.dizer('nivel'); const dono = this.dono(i); if (dono) this.elenco.comemorar(dono, 0.1); });
      this.agendar(1.55, () => this.pilhas());
    });
  }

  // ---------- quebras ----------
  private torta(i: number, p: Predio): number { return 1 - (0.85 * this.batidas[i]) / marteladas(p); }
  private quebrado(i: number): void {
    const { m } = this, v = this.obras[i], p = this.predio(i), o = this.noAlto(i, 0.2).clone();
    if (!v || !p) return;
    this.batidas[i] = 0; v.entortar(1);
    m.dizer('quebrou'); m.palco.tremer(0.6); this.poeirada(o.x, LOTES[i].y, o.z, 0.34); this.elenco.chamarAtencao(o, 2.4);
    const dono = this.dono(i); if (dono) this.elenco.assustar(dono, 0.1);
    m.recado(`${PREDIOS[p.tipo].nome} em pedaços. ${marteladas(p)} marteladas resolvem.`, 'martelo');
  }
  /** Cada toque é uma martelada. A última põe tudo no lugar e cobra a sucata. */
  private martelar(i: number, p: Predio, v: Construcao): void {
    const { m } = this, onde = endereco(i), c = this.cidade!;
    // sem sucata para as peças, a ficha explica quanto falta
    if (!podePagar(c, precoDoRemendo(p))) { v.balancar(); m.dizer('semBolinhas', { vol: 0.7 }); m.abrirFicha({ tipo: 'predio', onde }); return; }
    const n = ++this.batidas[i];
    m.abrirFicha(null); v.martelar(); m.dizer('martelada', { tom: 2 * n - 2 }); m.palco.tremer(0.3); m.sopros.soltar('faisca', this.noAlto(i, 0.55), CIMA, 1);
    if (n >= marteladas(p)) m.partida!.remendar(onde); else v.entortar(this.torta(i, p));
  }
  private remendado(i: number, custou: Preco): void {
    const { m } = this, dono = this.dono(i);
    this.batidas[i] = 0; this.obras[i]?.entortar(0);
    this.cobrar(custou, this.noAlto(i)); m.dizer('consertou', { vol: 0.9 }, 0.12); this.brilhar(i);
    if (dono) this.elenco.comemorar(dono, 0.2);
    this.alojar();
  }

  // ---------- terreno novo ----------
  /** Uma parede da caixa cai para fora, ou o portão da varanda desaba nos degraus. As placas brotam uma a uma. */
  private terrenoNovo(area: AreaId, custou: Preco | null): void {
    const { m } = this, o = meioDaArea(area), varanda = area === 'varanda', T = varanda ? PORTAO_ABRE : ABRE, cada = varanda ? 0.09 : ABRE.cada;
    if (custou) this.cobrar(custou, P.set(o.x, o.y, o.z));
    m.dizer('compra', { vol: 0.4 }); this.enquadrar(false);
    this.agendar(0.5, () => {
      this.maquete.abrir(area); m.dizer(varanda ? 'portaoAbre' : 'abaCai');
      this.agendar(T.bate - 0.05, () => this.arredores());
      this.agendar(T.bate, () => {
        m.palco.tremer(varanda ? 1.2 : 1.6); this.elenco.onda(o.x, o.z, 0.8);
        for (const x of this.cidade?.quintal.montinhos ?? []) m.sucata.pular(`m${x.id}`);
        const s = Math.sign(o.x) || 1;
        for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; if (varanda) P.set(1.4 * u, 0.2, PORTAO.z + 1); else if (area === 'fundos') P.set(4.2 * u, 0.06, o.z - 1.25); else P.set(o.x + 1.25 * s, 0.06, 4.4 * u); m.sopros.soltar('poeira', P, D.set(area === 'fundos' || varanda ? u : s, 0.5, area === 'fundos' ? -1 : varanda ? 1 : u), 1.5); }
      });
      LOTES.forEach((l, i) => { if (l.area === area) this.agendar(T.lotes + l.lote * cada, () => { if (this.predio(i)) return; const p = this.placas[i]; p.raiz.visible = true; p.brotar(); m.dizer('toco', { vol: 0.5, tom: l.lote }); }); });
      this.agendar(T.fim, () => { this.pilhas(); m.dizer('tada', { vol: varanda ? 1 : 0.5 }); this.elenco.onda(o.x, o.z, varanda ? 1.2 : 0.6); if (!this.ensaio) m.recado(varanda ? 'A varanda é sua. Oito lotes, vista para o quintal.' : 'Terreno novo: quatro lotes.', varanda ? 'portao' : 'caixa'); });
    });
  }

  // ---------- monte, Trambolho e mudança ----------
  private cavado(a: Achado | null): void {
    const { m, monte, elenco } = this, c = this.cidade!;
    if (!a) { monte.tremer(); m.dizer('semBolinhas'); m.sopros.soltar('poeira', monte.topo, CIMA, 1); m.recado(c.maquina?.pronta ? 'Acabou. O Trambolho traz mais, se tiver corda.' : 'O monte acabou. Ainda tem sucata pela grama.', 'pa'); return; }
    monte.cavar(); m.dizer('cavar'); m.sopros.soltar('poeira', monte.topo, CIMA, 1); this.sujeira();
    monte.mostrar(a.forma, sorte(CORES_DE_SUCATA));
    if (a.que === 'sucata') { if (!this.ensaio) m.recado(a.coisa); m.estourar('sucata', monte.topo, a.quantas); return; }
    const { quem } = a.servico;
    m.dizer('surge', { vol: 0.8 }, 0.1);
    this.agendar(0.34, () => { monte.tremer(); elenco.sincronizar(c, false, monte.topo); m.dizer('tada', { vol: 0.9 }); m.palco.tremer(0.5); if (!this.ensaio) m.recado(a.que === 'maquina' ? 'Um robô de corda, em pedaços. É o Trambolho.' : `${quem.nome}! ${BRINQUEDOS[quem.tipo].nome}, com defeito.`, 'maos'); });
  }
  /** O Trambolho virou o saco. */
  private despejar(de: THREE.Vector3, cheio: boolean): void {
    const n = cheio ? 9 : 1;
    for (let i = 0; i < n; i++) this.monte.lancar(sorte(['tampinha', 'botao', 'lata', 'bloco', 'rolha', 'engrenagem'] as const), P.copy(de).add(D.set(0, 0.05 * i, 0)), 0.55, -1.5);
    this.m.dizer(cheio ? 'cavar' : 'petiscoCai', { vol: cheio ? 0.7 : 0.5 }); if (!cheio) this.m.dizer('bipDesculpa', { vol: 0.35, tom: -4 }, 0.3);
    this.agendar(0.4, () => { if (cheio) this.monte.tremer(); this.sujeira(); });
  }
  private chegou(a: Ator): void {
    const { m } = this;
    if (a.papel !== 'mora' || !a.mala) return;
    this.elenco.largarMala(a); this.elenco.comemorar(a); this.obras[a.vaga]?.balancar();
    m.dizer('mudanca', { vol: 0.8 }); for (const s of [-1, 1]) m.sopros.soltar('estrela', P.set(a.x + 0.15 * s, LOTES[a.vaga].y + 0.55, a.z), D.set(s, 1, 0.6), 1);
    this.elenco.chamarAtencao(P, 2.5, a);
    if (this.cidade && !this.ensaio) this.rua.chegou(this.cidade, a.quem.id);
  }

  // ---------- tutorial ----------
  /** Cada passo é uma cena curta, representada numa cidade de mentira com as regras de verdade. Quem adianta no meio encontra o passo seguinte já armado. */
  private ensinar(passo: number): void {
    const { m, elenco } = this, real = m.partida?.cidade;
    if (!real) return;
    // o passo das casas precisa de um vizinho e de casas vagas, que o anterior não tem: esse sempre começa do próprio cenário
    const continua = this.armado === passo && passo !== 3;
    this.agenda = []; this.mira = this.muda = null; this.armado = -1;
    if (!continua) { this.armar(passo, real.nome); this.refazer(true); }
    const e = this.ensaio!, c = e.cidade!, fim = (t: number) => this.agendar(t, () => { this.armado = passo + 1; });
    if (passo === 0) fim(0);
    else if (passo === 1) {
      // quatro montinhos voam para o contador e viram a oficina
      const l = [...c.quintal.montinhos].sort((a, b) => lugarDoMontinho(a).x - lugarDoMontinho(b).x).slice(1, 5);
      l.forEach((x, i) => { this.agendar(0.5 + 0.62 * i, () => { const o = lugarDoMontinho(x); this.mira = { x: o.x, y: o.y + 0.3, z: o.z }; }); this.agendar(0.92 + 0.62 * i, () => e.catar(x.id)); });
      this.agendar(3.1, () => { this.mira = null; });
      this.agendar(4, () => { if (sucata(c) < OFICINA.preco) receber(c, 'sucata', OFICINA.preco); e.construirOficina(); });
      fim(6.1);
    } else if (passo === 2) {
      this.agendar(0.5, () => { const o = this.bancada.topo; this.mira = { x: o.x, y: o.y, z: o.z }; });
      this.agendar(1.2, () => { this.mira = null; for (const q of MATERIAIS) c.recursos[q] += 30; e.fabricar('robo'); });
      this.agendar(3, () => { const s = c.oficina[0], a = s && elenco.ator(s.quem.id); if (!s) return; s.feitos = [...s.estragos]; m.dizer('consertou', { vol: 0.8 }); if (a) { elenco.comemorar(a); for (const q of [-1, 1]) m.sopros.soltar('estrela', P.set(a.x + 0.15 * q, 0.6, a.z), D.set(q, 1, 0.6), 1); } });
      this.agendar(3.6, () => { if (c.oficina[0]) e.entregar(c.oficina[0].id); });
      fim(5);
    } else if (passo === 3) {
      // uma casa ao lado do urso, outra longe dele
      this.agendar(0.9, () => { this.muda = { id: ROBO, onde: null }; m.dizer('toco'); });
      this.agendar(2.2, () => { this.muda = { id: ROBO, onde: { area: 'caixa', lote: 2 } }; m.dizer('toco', { tom: -3 }); });
      this.agendar(3.5, () => { this.muda = { id: ROBO, onde: { area: 'caixa', lote: 5 } }; m.dizer('toco', { tom: 4 }); });
      this.agendar(4.9, () => { this.muda = null; e.morar(ROBO, { area: 'caixa', lote: 5 }); });
      fim(8);
    } else if (passo === 4) { this.agendar(0.7, () => { this.obras[0]?.balancar(); m.dizer('portinha'); }); this.agendar(1, () => { const a = elenco.ator(URSO); if (a) elenco.comemorar(a); }); fim(1.5); }
    else if (passo === 5) {
      for (let i = 0; i < 6; i++) this.agendar(0.9 + 2.4 * i, () => { const a = elenco.ator(URSO); if (!a) return; m.dizer('gude', { tom: i % 2 ? 6 : -4 }); if (i % 2) elenco.assustar(a, 0.1); else elenco.comemorar(a, 0.1); });
      fim(1.5);
    } else if (passo === 6) {
      this.agendar(0.6, () => { c.cartas = [{ id: 900, de: URSO, elogio: false, motivos: ['pirraca'], texto: '', culpa: 'palhaco', causa: 'vizinhos', desde: 0, lida: false, chamou: true, injusta: false, presente: 0 }]; const a = elenco.ator(URSO); if (a) elenco.assustar(a); m.dizer('papelCai'); });
      fim(1.5);
    } else {
      // chega sucata contada: dá para encher a caixa, derrubar uma parede e mais nada. A caixa enche num instante e a parede cai
      const falta = Math.max(0, ENCHE.reduce<number>((s, [t]) => s + precoDeConstruir(t, 'caixa').quanto, FAIXAS[0]) - sucata(c));
      receber(c, 'sucata', falta); m.estourar('sucata', P.set(1.1, 0.2, 4.3), falta);
      ENCHE.forEach(([tipo, lote], i) => this.agendar(1.1 + 0.62 * i, () => e.construir({ area: 'caixa', lote }, tipo)));
      this.agendar(4.6, () => e.abrirAba('direita'));
    }
  }
  /** Uma cidade no ponto em que este passo começa. */
  private armar(passo: number, nome: string): void {
    const e = new Partida(), c = novaCidade(ENSAIO, nome, 0, 11), feito = (tipo: PredioId, morador: number | null = null): Predio => ({ tipo, modelo: 'papelao', nivel: 1, morador, guardado: morador ? 4 : 0, uso: 0, quebrado: false, comodos: comodosNovos(), utensilios: [null, null], abalo: null });
    const gente = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: BRINQUEDOS[tipo].nomes[0], mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' }), caixa = c.areas.caixa!;
    c.monte.cavados = 2; c.proximo = Math.max(c.proximo, 50); this.muda = null;
    if (passo >= 2) { c.temOficina = true; c.quintal.montinhos.splice(1, 3); }
    if (passo >= 3) { c.moradores = [nasceMorador(c, gente(URSO, 'urso'), 65)]; caixa[0] = feito('barraco', URSO); caixa[2] = feito('barraco'); caixa[5] = feito('barraco'); }
    if (passo === 3) c.esperando = [gente(ROBO, 'robo')];
    if (passo >= 4) { c.moradores.push(nasceMorador(c, gente(ROBO, 'robo'), 65)); caixa[5] = feito('barraco', ROBO); }
    e.agora = () => 0; e.carregar({ ...novoSalvo(), cidade: c }); e.ouvir((a) => { this.encenar(a); this.m.aoNotar(); });
    this.ensaio = e;
  }
  /** Some a demonstração e volta a cidade de quem joga. Se ela ainda está vazia, a seta aponta o próximo passo na hora. */
  private fimDaAula(): void { this.ensaio = this.mira = this.muda = null; this.armado = -1; this.refazer(true); this.ocioso = this.cidade?.catada ? 0 : PACIENCIA; this.m.aoNotar(); }
  /** Durante o tutorial tudo reage ao dedo, mas nada conta. */
  private brincar(alvo: Alvo, lote: number | undefined): void {
    const { m, elenco } = this, a = elenco.gente.find((x) => x.b.raiz === alvo.objeto), v = lote === undefined ? null : this.obras[lote];
    if (a) elenco.cutucar(a);
    else if (alvo.parte === 'monte') { this.monte.tremer(); m.dizer('cavar', { vol: 0.5 }); }
    else if (alvo.parte === 'montinho') { m.sucata.pular(`m${alvo.dado}`); m.dizer('montinho', { vol: 0.5 }); }
    else if (alvo.parte === 'soldado') this.continencia();
    else if (alvo.parte === 'casinha' && v && !v.montando) { v.balancar(); m.dizer(BATE[v.tipo], { vol: 0.5 }); }
    else if (alvo.parte === 'placa' && lote !== undefined) { this.placas[lote].pular(); m.dizer('toco', { vol: 0.8 }); }
    else if (alvo.parte === 'portao' || alvo.parte === 'varanda') { this.maquete.sacudirPortao(); m.dizer('portaTrancada'); }
    else if (alvo.quem === 'grama') this.naGrama(alvo.ponto);
    else { m.dizer('papelao', { vol: 0.6 }); if (alvo.ponto) m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); }
  }

  // ---------- próximo passo ----------
  private passo: Passo | '' = '';
  /** De 0 a 1: quanto o balão de alguém deve pular para chamar o dedo. */
  private chamando(a: Ator): number {
    if (this.ocioso < PACIENCIA || this.ficha) return 0;
    return (this.passo === 'consertar' && a.servico !== null) || (this.passo === 'corda' && a.papel === 'maquina') || ((this.passo === 'construir' || this.passo === 'morar') && a.papel === 'espera') || (this.passo === 'terminar' && a.servico !== null) ? 1 : 0;
  }
  /** Onde mora o próximo passo. Null quando o próprio brinquedo chama, ou quando não há o que apontar. */
  private lugarDoPasso(c: Cidade): { x: number; y: number; z: number } | null {
    const l = predios(c), alto = (i: number, y: number) => { const o = noLote(i, 'casa'); return { x: o.x, y: LOTES[i].y + y, z: o.z }; }, cheio = (sim: (p: Predio) => boolean) => l.filter((x) => sim(x.predio) && x.predio.guardado >= 1).sort((a, b) => b.predio.guardado - a.predio.guardado)[0], em = (x: Endereco | undefined, y: number) => (x ? alto(indice(x), y) : null);
    switch (this.passo) {
      case 'cavar': return { x: MONTE_EM.x, y: this.monte.topo.y + 0.16, z: MONTE_EM.z };
      case 'catar': { const x = c.quintal.montinhos.reduce((a, b) => (b.vale > a.vale ? b : a), c.quintal.montinhos[0]); if (!x) return null; const o = lugarDoMontinho(x); return { x: o.x, y: o.y + (x.oculto ? 0.95 : 0.3), z: o.z }; }
      case 'recolher': { const x = cheio(abriga); if (!x) return null; const i = indice(x), o = noLote(i, 'porta'); return { x: o.x, y: LOTES[i].y + 0.3, z: o.z }; }
      case 'esvaziar': return em(cheio((p) => p.tipo === 'mineradora'), 1.1);
      case 'oficina': case 'fabricar': { const o = this.bancada.topo; return { x: o.x, y: o.y, z: o.z }; }
      case 'comodo': return em(l.find((x) => x.predio.morador !== null && quebradosDaCasa(x.predio).length), 1.15);
      case 'remendar': return null;
      case 'construir': { if (c.esperando.length) return null; const deSucata = !!sugestao(c), i = LOTES.findIndex((o, k) => c.areas[o.area] && !this.predio(k) && terraDeSucata(o.area) === deSucata); return i < 0 ? null : { x: LOTES[i].x, y: LOTES[i].y + 0.72, z: LOTES[i].z }; }
      case 'aba': { const a = ABAS.find((x) => podeAbrirAba(c, x)); if (!a) return null; const o = meioDaArea(a); return { x: o.x, y: o.y + 0.1, z: o.z }; }
      case 'prefeitura': return { x: 0, y: 1.34, z: PORTAO.z + 0.1 };
      case 'reformar': return em(l.find((x) => x.predio.tipo === 'barraco' && x.predio.morador !== null) ?? l.find((x) => x.predio.tipo === 'barraco'), 0.8);
      case 'melhorar': { const x = melhoriaBoa(c); return x && em(x, TOPO[x.predio.tipo]); }
      default: return null;
    }
  }
  private apontar(dt: number): void {
    const c = this.cidade;
    if ((this.pensa -= dt) < 0) { this.pensa = 0.25; if (this.ocioso < 1e3 && this.passo !== (c ? proximoPasso(c) : '')) this.ocioso = Math.min(this.ocioso, PACIENCIA - 2); this.passo = c ? proximoPasso(c) : ''; }
    if (this.lar && (this.lar.t += dt) > 3) this.lar = null;
    const em = this.lar ?? (this.ensaio ? this.mira : c && this.ocioso > PACIENCIA && !this.ficha && this.estreia < 0 ? this.lugarDoPasso(c) : null), s = this.seta.sprite.position;
    this.seta.mostrar(em ? 'seta' : null, '#ffd23c');
    if (em) this.seta.avancar(dt, em.x, em.y, em.z, 1); else this.seta.avancar(dt, s.x, s.y, s.z);
  }
  /** O que se vê da casa de longe: na mudança, a cara da vizinhança; no dia a dia, só carta, defeito, greve ou festa. */
  private daCasa(x: Erguido, c: Cidade): { figura: NomeDaFigura; chama: number; cor?: string } | null {
    const f = this.ficha?.tipo === 'morar' ? this.ficha : this.muda, id = x.predio.morador, m = id === null ? undefined : c.moradores.find((q) => q.id === id);
    if (f) {
      const b = (this.ensaio ?? this.m.partida!).achar(f.id), banco = c.esperando.some((q) => q.id === f.id), escolhida = !!f.onde && mesmo(f.onde, x);
      if (!b || id === f.id || (banco && id !== null)) return b?.tipo === 'mecanico' && f.onde && this.aoAlcance(c, f.onde, x) ? { figura: 'martelo', chama: 0, cor: '#a9e59f' } : null;
      if (b.tipo === 'mecanico' && f.onde && !escolhida && this.aoAlcance(c, f.onde, x)) return { figura: 'martelo', chama: 0, cor: '#a9e59f' };
      const k = carinha(c, b.tipo, x, b.id).cara;
      return { figura: k === 'brava' ? 'bravo' : k === 'feliz' ? 'feliz' : 'casa', chama: escolhida ? 1 : 0, cor: escolhida ? '#ffd23c' : k === 'brava' ? '#ffb3a5' : k === 'feliz' ? '#c9f0c4' : undefined };
    }
    if (!m || this.ensaio) return null;
    if (c.cartas.some((k) => k.de === m.id && !k.lida && !k.chamou)) return { figura: 'envelope', chama: 0 };
    if (quebradosDaCasa(x.predio).length) return { figura: 'aviso', chama: this.passo === 'comodo' && this.ocioso > PACIENCIA && !this.ficha ? 1 : 0, cor: '#ffb3a5' };
    if (m.greve) return { figura: 'greve', chama: 0 };
    return clima(m) === 'festa' ? { figura: 'festa', chama: 0, cor: '#c9f0c4' } : null;
  }
  private aoAlcance(c: Cidade, casa: Endereco, x: Erguido): boolean { return alcanceDoMecanico(c, casa).some((y) => mesmo(y, x)); }
  /** Balões por cima das coisas: martelo no que quebrou, sucata na caçamba cheia e no monte que o vigia achou. */
  private avisar(dt: number): void {
    const c = this.cidade, vivos = new Map<string, { x: number; y: number; z: number; figura: NomeDaFigura; chama: number; cor?: string }>(), chama = (p: Passo) => (this.passo === p && this.ocioso > PACIENCIA && !this.ficha ? 1 : 0);
    if (c && this.m.anim !== 'coro') {
      for (const x of predios(c)) {
        const i = indice(x), v = this.obras[i], q = x.predio;
        if (v && !v.montando && abriga(q)) { const b = this.daCasa(x, c); if (b) { const o = noLote(i, 'casa'); vivos.set(`c${i}`, { x: o.x, y: LOTES[i].y + TOPO[q.tipo] + 0.06, z: o.z, ...b }); } if (b) continue; }
        if (!v || v.montando || (!q.quebrado && !(q.tipo === 'mineradora' && q.guardado >= cacamba(q.nivel) - 0.5))) continue;
        const o = noLote(i, 'casa'); vivos.set(`c${i}`, { x: o.x, y: LOTES[i].y + TOPO[q.tipo], z: o.z, figura: q.quebrado ? 'martelo' : 'sucata', chama: chama(q.quebrado ? 'remendar' : 'esvaziar') });
      }
      for (const x of c.quintal.montinhos) if (x.oculto) { const o = lugarDoMontinho(x); vivos.set(`m${x.id}`, { x: o.x, y: o.y + 0.36, z: o.z, figura: 'sucata', chama: chama('catar') }); }
    }
    for (const [k, v] of vivos) { let b = this.avisos.get(k); if (!b) { b = new Balao(0.42); this.avisos.set(k, b); this.raiz.add(b.sprite); } b.mostrar(v.figura, v.cor ?? (v.chama ? '#ffd23c' : '#fff8e7')); b.avancar(dt, v.x, v.y, v.z, v.chama); }
    for (const [k, b] of this.avisos) if (!vivos.has(k)) { const s = b.sprite.position; b.mostrar(null); b.avancar(dt, s.x, s.y, s.z); if (!b.sprite.visible) { this.raiz.remove(b.sprite); this.avisos.delete(k); } }
  }

  // ---------- a caixa chega ----------
  get estreando(): boolean { return this.estreia >= 0 || this.vaiEnsinar; }
  /** Chamado quando a cidade nasce: a caixa cai do céu e o monte se espalha. Devolve quanto dura. */
  estrear(): number { this.estreia = 0; this.monte.encher(0, true); this.maquete.batizar(''); return 3.6; }
  private abrirCaixa(dt: number): void {
    const antes = this.estreia, t = (this.estreia += dt), { m, monte } = this, passou = (x: number) => antes < x && t >= x, g = this.maquete.grupo;
    const cai = Math.min(1, t / 0.55), v = t - 0.55, k = v > 0 ? Math.exp(-v * 5) * Math.cos(v * 21) : 0;
    this.monte.raiz.visible = t > 1.3; this.placas.forEach((p, i) => { p.raiz.visible = t > 2.9 && LOTES[i].area === 'caixa' && !this.obras[i]; });
    g.position.y = 7 * (1 - cai * cai); g.scale.set(1 + 0.05 * k, 1 - 0.16 * k, 1 + 0.05 * k); g.rotation.y = 0.5 * (1 - cai);
    if (passou(0.55)) { m.dizer('caixaCai'); m.palco.tremer(1.6); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.sopros.soltar('poeira', P.set(2 * Math.cos(a), 0.06, 2.3 * Math.sin(a)), D.set(Math.cos(a), 0.5, Math.sin(a)), 1.4); } }
    if (t > 1.3 && t < 2.5) { this.chove -= dt; if (this.chove < 0) { this.chove = 0.05; monte.lancar(sorte(['tampinha', 'botao', 'dado', 'lata', 'roda', 'carretel', 'mola', 'bloco', 'meia'] as const), P.set(MONTE_EM.x + 0.5 * (CH() - 0.5), 1.9 + 0.4 * CH(), MONTE_EM.z + 0.4 * (CH() - 0.5)), 0.25); } }
    if (passou(1.35)) { m.dizer('cavar'); monte.encher((this.cidade?.monte.punhados ?? MONTE.comeco) / MONTE.cabe); }
    if (passou(1.8)) m.dizer('cavar', { tom: -2 });
    if (passou(2.9)) this.placas.slice(0, 6).forEach((p, i) => { p.pular(); m.dizer('toco', { vol: 0.5, tom: i }, i * 0.07); });
    if (t > 3.6) { this.estreia = -1; g.position.y = 0; g.scale.set(1, 1, 1); g.rotation.y = 0; }
  }
  private chove = 0;

  // ---------- quadro a quadro ----------
  private brocas = new Map<number, number>();
  /** Construções em pé: poeira a cada batida da broca, fumaça de quem está em casa e o balanço de cada uma. */
  private viver(dt: number, c: Cidade | null): void {
    const { m } = this;
    this.obras.forEach((v, i) => {
      if (!v) return;
      v.avancar(dt);
      if (!(v instanceof Mineradora) || v.montando) return;
      const p = this.predio(i);
      if (p) v.forca = p.guardado >= cacamba(p.nivel) - 0.5 ? 0 : 1;
      const n = v.bate, antes = this.brocas.get(i) ?? n; this.brocas.set(i, n);
      if (n === antes) return;
      m.sopros.soltar('poeira', v.furo(P), D.set(0, 1, 0.6), 0.6);
      if (n % 6 === i % 6 && !this.ensaio) m.dizer('broca', { vol: 0.16 });
    });
    if ((this.fumaca -= dt) > 0) return;
    this.fumaca = 0.5 + 0.5 * Math.random();
    const l = this.obras.filter((v, i): v is Construcao => { const p = this.predio(i); return !!v && !!c && !v.montando && !!p && (p.morador !== null || (p.tipo === 'mineradora' && v instanceof Mineradora && v.forca > 0)); });
    if (l.length) m.sopros.soltar('vapor', sorte(l).chamine(P), D.set(0.15, 1, 0), 0.5);
  }
  /** Montinhos e pilhas dão um pulinho de vez em quando, um de cada vez, para ninguém esquecer deles. */
  private lembrar(dt: number, c: Cidade): void {
    if ((this.atencao -= dt) > 0) return;
    this.atencao = 2.6 + 2 * Math.random();
    const x = c.quintal.montinhos.length ? sorte(c.quintal.montinhos) : null;
    if (x) this.m.sucata.pular(`m${x.id}`);
  }
  avancar(dt: number, t: number, anim: Anim): void {
    const { m, elenco } = this, { palco } = m, livre = anim === 'parado', c = this.cidade;
    this.ocioso += dt;
    for (const x of [...this.agenda]) if ((x.falta -= dt) <= 0) { const i = this.agenda.indexOf(x); if (i >= 0) { this.agenda.splice(i, 1); x.faz(); } }
    if (this.estreia >= 0) this.abrirCaixa(dt);
    this.maquete.avancar(dt, t); this.bancada.avancar(dt, t, (this.passo === 'oficina' || this.passo === 'fabricar') && !this.ficha ? 1 : 0);
    this.viver(dt, c);
    const chama = this.passo === 'construir' && !this.ensaio ? 1 : 0;
    this.placas.forEach((p, i) => { if (p.raiz.visible) p.avancar(dt, chama * Math.max(0, Math.sin(t * 5 - i * 0.6))); });
    m.vidro.noMundo(0, 0.12, palco.distancia * 0.56, this.vitrine);
    this.monte.avancar(dt, this.vitrine);
    if (c) { this.oficio.avancar(dt, livre && !this.ensaio, c); this.aRua(dt, c, livre); }
    this.rua.avancar(dt, livre && !this.ensaio && !this.visita.passando, c);
    elenco.caseiros = !!this.ensaio; elenco.avancar(dt, t, anim); this.rua.fechar(); this.oficio.fechar(); this.seguirARua();
    if (c) {
      const q = achar(c, 'quartel')?.predio, falta = c.ronda - (this.ronda += q && !this.ensaio ? dt * 1000 * forca(q) : 0);
      this.ronda += Math.abs(falta) > 1500 ? falta : falta * (1 - Math.exp(-2 * dt));
      this.tropa.avancar(dt, rondas(c, this.ronda), !!this.ensaio);
      for (const [i, v] of this.obras.entries()) if (v instanceof Mineradora && m.sucata.naPilha(`c${i}`)) m.sucata.pilha(`c${i}`, v.cacamba(P), m.sucata.naPilha(`c${i}`), 0.46);
      if (livre) this.lembrar(dt, c);
    }
    // a Snow só passa quando a calçada está livre
    const passeio = elenco.trambolho.fase;
    if (livre && c && !this.ensaio && !this.ficha && !this.visita.passando && snowPronta(c) && c.catada > 0 && !this.rua.ocupada && (passeio === 'fora' || passeio === 'parado') && m.snow.pronta && this.visita.comecar(m.partida!.snowChega())) { m.dizer('latido', { vol: 0.5 }); this.olhar(null); this.ocioso = 0; }
    if (this.visita.passando) { this.visita.avancar(dt); elenco.chamarAtencao(P.copy(m.snow.raiz.position).setY(0.8), 9); }
    this.apontar(dt); this.avisar(dt);
    palco.passo.x = palco.passo.z = 0;
    m.quintal.animar(dt, t, false);
  }
}
const CH = sorteio(5);
