// A cidade: a caixa da tela de verdade, com as construções e quem mora nelas, e os outros bairros em volta, em versão leve. Cada toque vira uma ação da partida, e cada acontecimento da partida vira movimento e som.
import type { TarefaId } from '../../regras/conteudo/pazes';
import { Ensaio } from '../teatro/ensaio';
import { exposta } from '../teatro/juntos';
import * as THREE from 'three';
import { sorteio } from '../../nucleo/matematica';
import type { NomeDaFigura } from '../../nucleo/figuras';
import { Partida, type Acontecimento, type Ficha } from '../../partida';
import { abriga, achar, caixasAbertas, cacamba, casaDe, clima, forca, marteladas, podePagar, precoDeConstruir, precoDoRemendo, predios, quebradosDaCasa, receber, semComeco, sucata, terraDeSucata, type Boneco, type Carta, type Cidade, type Endereco, type Montinho, type Erguido, type Morador, type Predio, type Preco } from '../../regras/cidade';
import { naoMuda, nasceMorador } from '../../regras/casa';
import { podeMorar } from '../../regras/classes';
import { carinha } from '../../regras/humor';
import { emRelogio, pressa, queixaDe, vencida } from '../../regras/correio';
import { caixaMaisPerto, contorno, lugarDaCaixa, mesmo } from '../../regras/mapa';
import { escudoResta, protegida } from '../../regras/quartel';
import { alcanceDoMecanico } from '../../regras/vida';
import { BRINQUEDOS, HISTORIAS, MATERIAIS, PREDIOS, type ModeloDeCasa, type Tipo } from '../../regras/conteudo';
import { melhoriaBoa, proximoPasso, sugestao, type Passo } from '../../regras/guia';
import { novaCidade } from '../../regras/nova';
import { predioNovo } from '../../regras/obras';
import type { Achado } from '../../regras/oficina';
import { snowPronta, type Visita } from '../../regras/snow';
import { AREAS, CARTAS_NUMEROS, FILHOTE, MONTE, OFICINA, type AreaId, type DeSucata, type PredioId } from '../../regras/precos';
import { rondas } from '../../regras/quintal';
import { novoSalvo } from '../../regras/salvo';
import type { NomeSom } from '../../som/receitas';
import { Bairros, LONGE } from '../cidade/bairros';
import { Balao, lente } from '../cidade/baloes';
import { Barraco } from '../cidade/barraco';
import { Casinha, Plaquinha } from '../cidade/casas';
import type { Construcao } from '../cidade/construcao';
import { Bichos } from '../cidade/bichos';
import { Eventos } from '../cidade/eventos';
import { PredioDaPrefeitura } from '../cidade/predio-da-prefeitura';
import { assentar, modelo } from '../cidade/erguer';
import { Terrenos } from '../cidade/terreno';
import type { Maquete } from '../cidade/maquete';
import { Robozinhos } from '../cidade/robozinhos';
import { Quintais } from '../cidade/quintais';
import { Mineradora } from '../cidade/mineradora';
import { Elenco, type Ator } from '../cidade/moradores';
import { Oficio } from '../cidade/oficio';
import { Monte } from '../cidade/monte';
import { OficinaDaAba } from '../cidade/oficina';
import { CORES_DE_SUCATA } from '../cidade/pecinhas';
import { CAIXA, CASA_GRANDE, ESQUINA, LATA, LOTES, MONTE_EM, OFICINA_EM, POSTO_EM, PRACA, CANTOS, SOMBRA, VAGA, chaoEm, frente, indice, lugarDoMontinho as noPatio, naRua, noLote, vista, vistaDaPraca, vistaDoBairro, vistaDoLote, type Ponto } from '../cidade/planta';
import { Quartel } from '../cidade/quartel';
import { Rua } from '../cidade/rua';
import { Torre } from '../cidade/torre';
import { Tropa } from '../cidade/tropa';
import { Postos } from '../cidade/posto';
import { VisitaDaSnow } from '../cidade/visita-da-snow';
import { folha } from '../teatro/coisas';
import { grevista, pedinte } from '../teatro/rua';
import { CORO } from '../coro';
import type { Anim, Mundo } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena, type Alvo } from './cena';

const P = new THREE.Vector3(), D = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0.3);
const PAU = new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), PAPEL_DO_PAU = new THREE.MeshStandardMaterial({ color: '#c98a4a', roughness: 0.7 });
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Quanto tempo sem toque até a seta aparecer. */
const PACIENCIA = 6;
/** Distância, em pixels, em que um toque ainda vale para uma coisa menor que o dedo. */
const FOLGA = 30;
const estatico = (o: THREE.Object3D | null, k: string): unknown => { for (; o; o = o.parent) if (o.userData[k] !== undefined) return o.userData[k]; return undefined; };

/** Cada obra tem a própria chuva de peças, com o som no mesmo compasso. */
const OBRA: Record<DeSucata, NomeSom> = { barraco: 'obraBarraco', mineradora: 'obraMineradora', torre: 'obraTorre', quartel: 'obraQuartel' };
const CASA: Record<ModeloDeCasa, NomeSom> = { papelao: 'casaPapelao', carretel: 'casaCarretel', lata: 'obraLata', blocos: 'obraBlocos', console: 'obraConsole' };
const somDaObra = (p: Pick<Predio, 'tipo' | 'modelo'>): NomeSom => (p.tipo === 'casa' ? CASA[p.modelo] : OBRA[p.tipo]);
/** O que cada construção responde quando alguém bate nela sem ter o que recolher. */
const BATE: Record<PredioId, NomeSom> = { barraco: 'papelao', mineradora: 'broca', torre: 'avista', quartel: 'corneta', casa: 'papelao' };
/** Altura do balão de aviso em cima de cada construção. */
const TOPO: Record<PredioId, number> = { barraco: 0.72, mineradora: 1.06, torre: 1.5, quartel: 0.72, casa: 0.98 };
/** Altura do telhado, para quem resolve sentar nele. */
const TELHADO: Record<PredioId, number> = { barraco: 0.52, mineradora: 0.9, torre: 1.3, quartel: 0.6, casa: 0.78 };
/** Fichas do que fica no centro, e as partes dele que o dedo acha de outro bairro. */
const NO_CENTRO = new Set(['oficina', 'fabrica', 'maquina', 'prefeitura']), DO_CENTRO = new Set(['oficina', 'monte', 'prefeitura']);
/** A cidade de mentira do tutorial, e o que enche os três lotes que faltam nela. */
const ENSAIO = 'tutorial', URSO = 41, ROBO = 42, ENCHE: readonly [DeSucata, number][] = [['mineradora', 1], ['torre', 3], ['quartel', 4]];

export class CenaCidade extends Cena {
  private raiz = new THREE.Group();
  readonly bairros: Bairros;
  /** Tudo o que é do centro da cidade: prefeitura, oficina e monte. Quando a caixa da tela é outra, fica parado no lugar dele, e não some. */
  private doCentro = new THREE.Group();
  private terrenos: Terrenos; readonly prefeitura: PredioDaPrefeitura; readonly bichos: Bichos; readonly eventos: Eventos; private monte: Monte; private tropa: Tropa; private postos: Postos; readonly robozinhos: Robozinhos; readonly quintais: Quintais;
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

  /** As obras feitas a dois, expostas no quintal de um deles até o dia seguinte. */
  private museu: Ensaio;
  private expor(dt: number, c: Cidade | null): void {
    const e = this.museu; e.abrirQuadro(dt); this.museu.grupo.visible = !this.ensaio;
    for (const x of c?.expostos ?? []) { if (x.area !== c!.aberta) continue; const i = x.quem.map((id) => c!.areas[x.area]?.findIndex((p) => p?.morador === id) ?? -1).find((n) => n >= 0); if (i === undefined) continue; if (this.rua.encenando.some((a) => a.qual === x.que)) continue; const o = noLote(i, 'obra'); this.expoe(x.que, o.x / 0.34, o.z / 0.34, LOTES[i].y / 0.34); }
    e.fecharQuadro();
  }
  private expoe(que: TarefaId, x: number, z: number, y: number): void { this.museu.grupo.position.y = y * 0.34; exposta(this.museu, que, x, z, this.museu.t); }
  constructor(m: Mundo) {
    super(m);
    const env = m.reflexo;
    this.bairros = new Bairros(env); this.terrenos = new Terrenos(env); this.prefeitura = new PredioDaPrefeitura(m); this.monte = new Monte(env); this.elenco = new Elenco(m); this.tropa = new Tropa(env); this.postos = new Postos(m); this.robozinhos = new Robozinhos(m); this.bancada = new OficinaDaAba(env); this.rua = new Rua(m, this.elenco); this.quintais = new Quintais(m, this.elenco); this.bichos = new Bichos(m, this.elenco);
    this.eventos = new Eventos(m, this.elenco, { sacode: (i) => this.obras[i]?.balancar(), discursa: (t) => { this.prefeitura.discursar(t, 'orgulho'); this.aoEvento('passeata'); } });
    this.visita = new VisitaDaSnow(m, this.elenco, {
      rouba: (a) => m.partida?.snowRouba(a) ?? null, vai: () => { const v = this.vindo?.v; this.vindo = null; if (v) m.partida?.snowVai(v); }, soldado: (id) => this.cidade?.tropa.find((q) => q.id === id), sacode: (i) => this.obras[i]?.balancar(), derruba: (i) => this.terrenos.derrubar(i), recado: (t) => m.recado(t, 'aviso'),
      lixo: (de) => { this.monte.tremer(); this.monte.lancar(sorte(['tampinha', 'botao', 'lata', 'bloco', 'rolha', 'engrenagem'] as const), de, 0.8); },
    }); this.oficio = new Oficio(m, this.elenco, (i) => { const v = this.obras[i], p = this.predio(i); return v && p ? LOTES[i].y + TELHADO[p.tipo] * CASA_GRANDE : 0; });
    this.placas = LOTES.map((l, i) => { const p = new Plaquinha(env, 1.25), o = noLote(i, 'placa'); p.raiz.position.set(o.x, l.y, o.z); p.raiz.rotation.y = -l.lado * 0.1; p.raiz.userData.lote = i; p.raiz.visible = false; return p; });
    this.cupula = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.cupula.visible = false; this.cupula.raycast = () => {}; this.cupula.scale.set(3.5, 2.4, 4.1); this.cupula.position.set(0, 0, -0.5);
    this.doCentro.add(this.prefeitura.raiz, this.monte.raiz, this.monte.voadoras, this.bancada.raiz, this.bancada.banco);
    this.bairros.grupo.add(this.postos.longe, this.robozinhos.grupo);
    this.raiz.add(this.bairros.grupo, this.postos.perto, this.doCentro, this.terrenos.grupo, this.elenco.grupo, this.tropa.grupo, this.rua.grupo, this.quintais.grupo, this.eventos.grupo, this.bichos.grupo, this.oficio.grupo, this.visita.grupo, this.cupula, this.seta.sprite, ...this.placas.map((p) => p.raiz));
    this.museu = new Ensaio(env, { som: () => {}, voz: () => {}, sopro: () => {}, tremer: () => {}, luz: () => {} }, 0.34); this.museu.letreiro = 1.3; this.museu.comecar([]); this.raiz.add(this.museu.grupo);
    this.rua.aoAcabarBriga = (de, em, apartou) => { m.partida?.acabarBriga(de, em, apartou); };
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
  /** O prefeito tem algo a dizer sobre o que está na rua. */
  aoEvento: (que: 'passeata' | 'festa' | 'briga') => void = () => {};
  private readonly cupula: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>; private brilho = 9; private tinhaEscudo = false;
  /** A Snow já decidiu vir: o cachorro e a galinha avisam antes, e o roteiro espera. */
  private vindo: { v: Visita; t: number } | null = null;
  private onde(i: number): Endereco { return { area: this.cidade?.aberta ?? 'encomenda', lote: i }; }
  /** As construções da caixa que está na tela. */
  private daqui(c: Cidade): Erguido[] { return predios(c).filter((x) => x.area === c.aberta); }
  private agendar(falta: number, faz: () => void): void { this.agenda.push({ falta, faz }); }
  private predio(i: number): Predio | null { const c = this.cidade; return c?.areas[c.aberta]?.[i] ?? null; }
  private get maquete(): Maquete { return this.bairros.maquete('encomenda'); }
  /** Onde o centro da cidade fica, medido de dentro da caixa da tela. */
  private get centro(): Ponto { const o = this.m.palco.origem; return { x: -o.x, z: -o.z }; }
  /** Um monte de sucata, no lugar dele. */
  private lugarDo(x: Montinho): Ponto & { y: number } { const o = this.centro; if (x.area) { const q = lugarDaCaixa(x.area), k = CANTOS[x.lugar % CANTOS.length]; return { x: q.x + k.x + o.x, y: CAIXA.chao, z: q.z + k.z + o.z }; } const p = noPatio(x); return { x: p.x + o.x, y: p.y, z: p.z + o.z }; }
  /** O meio da construção, na altura de quem olha. */
  private noAlto(i: number, y = 0.5): THREE.Vector3 { const o = noLote(i, 'casa'); return P.set(o.x, LOTES[i].y + y, o.z); }

  // ---------- entrar e sair ----------
  entrar(anim: Anim, trocou: boolean): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = this.m.palco.sombraAlternada = this.m.palco.naCidade = true;
    this.m.palco.aoAssumir = () => { this.foco = this.porta = null; }; q.emprestar(true);
    if (trocou) {
      q.esconderCidade(true); for (const r of q.robos) r.visible = false;
      q.focarSombra(...SOMBRA); this.enquadrar();
      this.refazer(this.quem !== (this.cidade?.id ?? ''));
    }
    if (anim === 'coro') this.elenco.comecarCoro();
  }
  override sair(): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = this.m.palco.sombraAlternada = this.m.palco.sombraParada = this.m.palco.naCidade = false; this.agenda = []; this.emObra.clear(); this.ficha = null;
    this.ensaio = this.mira = this.lar = this.muda = null; this.armado = -1; this.vaiEnsinar = false;
    this.visita.parar(); this.vindo = null; this.elenco.trambolho.estacionar(); this.rua.parar(); this.quintais.parar(); this.eventos.parar(); this.bichos.parar(); this.oficio.parar(); this.foco = null;
    q.esconderCidade(false); q.emprestar(false); lente.k = 0;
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
    // o que é do centro se resolve no centro: a caixa da tela vira a primeira, e volta quando a ficha fecha
    if (f && mudou && !this.ensaio && this.cidade && this.cidade.aberta !== PRACA.area && NO_CENTRO.has(f.tipo)) this.trocarPara(PRACA.area);
    if (f?.tipo === 'tutorial') { if (mudou) this.ensinar(f.passo); } else if (this.ensaio) this.fimDaAula();
    if (mudou) this.enquadrar(false);
  }
  /** A casa cuja porta está em foco: quem entra se aproxima dela, e quem sai começa de lá. */
  private porta: Endereco | null = null; private pertinho = false;
  irAPorta(onde: Endereco | null, ja = false): void { this.porta = onde; if (this.emCena) { this.enquadrar(false); if (ja) this.m.palco.moverCamera(0); } if (onde) this.obras[indice(onde)]?.balancar(); }
  private enquadrar(voltar = true): void {
    const f = this.ficha, praca = this.cidade?.aberta === PRACA.area, aqui = (o: Endereco) => o.area === this.cidade?.aberta, perto = (x: number, y: number, z: number, l: number, a: number, elevacao: number): Enquadro => ({ x, y, z, meiaLargura: l, meiaAltura: a, elevacao, folga: 0.95 });
    let e = vista();
    // ela é grande e late por cima do muro: com a Snow aqui, a câmera recua um pouco para caber
    if (!f && this.visita.passando) e = this.visita.dePerto ? perto(0, 0.42, 2.75, 1.95, 1.3, 0.46) : { ...vistaDoBairro(), meiaLargura: 3.5 };
    if (this.porta) { const i = indice(this.porta), o = noLote(i, 'casa'); e = perto(o.x, LOTES[i].y + 0.3, o.z + 0.12, 0.5, 0.5, 0.42); }
    else if (this.foco && !f) e = perto(this.foco.x, chaoEm(this.foco) + 0.38, this.foco.z, this.foco.largo ? 1.75 : 1.15, this.foco.largo ? 1.25 : 0.85, 0.5);
    else if (f?.tipo === 'construir' && f.onde && aqui(f.onde)) e = vistaDoLote(indice(f.onde));
    else if (f?.tipo === 'oficina' || f?.tipo === 'fabrica') e = perto(OFICINA_EM.x - 0.2, 0.4, OFICINA_EM.z + 0.2, 1.35, 1, 0.6);
    else if ((f?.tipo === 'predio' || f?.tipo === 'vender' || f?.tipo === 'morar') && f.onde && aqui(f.onde)) e = vistaDoLote(indice(f.onde));
    else if ((f?.tipo === 'prefeitura' || f?.tipo === 'eleicao') && praca) e = vistaDaPraca();
    else if (f && 'id' in f && f.tipo !== 'carta' && f.tipo !== 'soldado' && this.cidade) { const x = casaDe(this.cidade, f.id); if (x && aqui(x)) e = vistaDoLote(indice(x)); }
    else if (f?.tipo === 'maquina') e = perto(VAGA.x, 0.4, VAGA.z - 0.1, 1.3, 0.9, 0.5);
    else if (f?.tipo === 'tutorial') e = [vistaDoBairro(), perto(0, 0.2, 4.85, 2.7, 1.9, 0.74), perto(1.35, 0.4, 4.25, 1.5, 1.15, 0.58), perto(0, 0.2, 1.35, 2.7, 2.9, 0.84), vistaDoLote(0), vistaDoLote(0), perto(-0.9, 0.35, 1.7, 1.5, 1.1, 0.55), vistaDoBairro()][f.passo];
    this.m.palco.enquadrar(e, voltar);
  }
  /** Cidade que acabou de aparecer abre onde o jogador parou. A do tutorial não mexe na câmera de ninguém. */
  private aVista(c: Cidade | null): void { const { mapa } = this.m.palco; if (!this.ensaio) { mapa.por(c?.vista ?? { ...mapa.comeco, ...this.meioDe(c?.aberta ?? PRACA.area) }); this.aberta = true; } }
  /** A câmera já está no lugar certo desta cidade: daqui em diante, o que o jogador fizer fica guardado. */
  private aberta = false; private anota = 1;
  private guardarVista(dt: number, c: Cidade): void { if (this.ensaio || !this.aberta || (this.anota -= dt) > 0) return; this.anota = 1; c.vista = this.m.palco.mapa.vista; }
  /** Onde o centro da tela fica quando se olha para este bairro. */
  private meioDe(a: AreaId): Ponto { const o = lugarDaCaixa(a), { casa } = this.m.palco.mapa; return a === PRACA.area ? { ...casa } : { x: o.x, z: o.z - 0.2 }; }
  /** Quanto a câmera está mais longe do que no zoom de um bairro. */
  private get recuo(): number { const { palco } = this.m; return palco.distancia / palco.mapa.dBairro; }
  /** A caixa da tela é a mais perto do centro. Ela só troca quando o jogador está com a câmera e nada pede a atenção dele ali. */
  private perto = 0;
  private seguirOMapa(dt: number, c: Cidade): void {
    const { palco } = this.m; if (!palco.comOJogador || this.ensaio || this.ficha || this.foco || this.porta || this.estreando || this.visita.passando || this.vindo || this.m.anim !== 'parado' || palco.mapa.viajando) { this.perto = 0; return; }
    const a = caixaMaisPerto(palco.mapa, caixasAbertas(c), c.aberta); if (a === c.aberta) { this.perto = 0; return; }
    if ((this.perto += dt) > 0.12) { this.perto = 0; this.trocarPara(a); }
  }
  /** Troca a caixa da tela sem mexer na câmera. */
  private trocarPara(a: AreaId): void { const p = this.ensaio ?? this.m.partida; this.parada = true; p?.olhar(a); this.parada = false; }
  private parada = false;
  /** O botão Centralizar só aparece quando faz falta. */
  get perdida(): boolean { const { mapa } = this.m.palco; return this.emCena && !this.ensaio && !this.estreando && (mapa.girada || mapa.longe); }
  centralizar(): void { this.olhar(null); this.m.palco.mapa.centralizar(); this.ocioso = 0; }
  // ---------- a câmera segue a graça ----------
  /** A cena de rua que a câmera foi ver de perto. */
  private foco: (Ponto & { largo?: boolean; fica?: boolean }) | null = null; private focado = 0;
  /** A câmera está vendo uma cena de perto. */
  get assistindo(): boolean { return !!this.foco; }
  private olhar(o: (Ponto & { largo?: boolean; fica?: boolean }) | null): void { if (this.foco === o) return; this.foco = o; this.focado = 0; if (this.emCena) this.enquadrar(!o); }
  /** O jogador pediu para ver: a câmera fica até o fim da cena. */
  private assistir(o: Ponto, largo = false): void { this.olhar(null); this.olhar({ x: o.x, z: o.z, largo, fica: true }); }
  /** Uma novidade na rua merece ser vista de perto, por até seis segundos, desde que o jogador não esteja ocupado. */
  private seguirARua(dt: number): void {
    const ev = this.eventos.cena, pet = this.bichos.cena, viva = this.rua.ocupada || !!ev || !!pet;
    if (this.foco) { this.focado += dt; if (!viva || this.ficha || (!this.foco.fica && this.focado > 6)) this.olhar(null); return; }
    if (this.ficha || this.porta || this.ensaio || this.visita.passando) return;
    const c = this.cidade!, o = this.rua.novidade;
    if (ev && !ev.visto) { const k = `zoom|${ev.nome}`, nova = !c.cenas[k] || ev.nome === 'despedida'; if (nova && this.ocioso > (ev.nome === 'despedida' ? 0 : 1.5)) { c.cenas[k] = ['1']; this.eventos.olhou(); this.olhar({ ...ev.onde, largo: ev.nome !== 'despedida', fica: ev.nome === 'despedida' }); } return; }
    // bagunça de pet é uma por dia, então vale sempre a visita; os números com o preferido, só na estreia
    if (pet && !pet.visto && this.ocioso > 0.6) { pet.visto = true; if (!pet.chave || !c.cenas[pet.chave]) { if (pet.chave) c.cenas[pet.chave] = ['1']; this.olhar({ ...pet.onde, largo: pet.largo, fica: true }); return; } }
    if (o && !pet && this.ocioso > (this.rua.encenando.some((x) => x.que === 'boing') ? 0.6 : 2.2)) { this.rua.olhou(); this.olhar({ ...o, fica: this.rua.encenando.some((x) => x.ver) }); }
  }
  /** A cena que está esperando plateia, e a casa de onde sai o convite. */
  private get convite(): { x: number; y: number; z: number } | null {
    const v = this.rua.convite, ev = this.eventos.cena; if (this.foco || this.ensaio) return null;
    if (ev && !ev.visto && this.cidade?.cenas[`zoom|${ev.nome}`]) return { x: ev.onde.x, y: 1.5, z: ev.onde.z };
    if (!v) return null; const o = noLote(v.lote, 'casa'), q = this.predio(v.lote); return q ? { x: o.x, y: this.topoDe(v.lote, q) + 0.1, z: o.z } : null;
  }
  private aceitarConvite(): void { const ev = this.eventos.cena; if (ev && !ev.visto) { this.eventos.olhou(); this.assistir(ev.onde, true); return; } const o = this.rua.assistir(); if (o) this.assistir(o); }
  /** O botão de apartar, na tela, enquanto a briga dura. */
  get briga(): boolean { return !this.ensaio && !!this.rua.briga; }
  apartar(): void { this.rua.apartar(); }
  private topoDe(i: number, q: Predio): number { return LOTES[i].y + TOPO[q.tipo] * CASA_GRANDE; }
  /** Quem escreveu e foi chamado à rua sai de casa com a carta na mão. Lida a carta, volta. */
  private atendeu = 0;
  /** Há quanto tempo cada um chama na rua. */
  private chamaram = new Map<number, number>();
  /** As placas de quem está em greve, na calçada da própria casa. */
  private greves = new Map<number, THREE.Group>();
  private daPlaca(a: Ator): THREE.Group {
    let g = this.greves.get(a.quem.id); if (g) return g;
    g = new THREE.Group(); const f = folha('placa', 'greve'), pau = new THREE.Mesh(PAU, PAPEL_DO_PAU); f.scale.setScalar(0.34); f.position.set(0, 0.5, 0.012); pau.position.y = 0.3; pau.castShadow = true; g.add(pau, f); g.traverse((o) => { o.raycast = () => {}; });
    this.greves.set(a.quem.id, g); this.raiz.add(g); return g;
  }
  private aRua(dt: number, c: Cidade, livre: boolean): void {
    const { elenco, m } = this; let espera: Carta | null = null;
    for (const [id, g] of this.greves) { const a = elenco.ator(id); if (!a || a.pede !== 'greve' || a.papel !== 'mora') { this.raiz.remove(g); this.greves.delete(id); } }
    for (const a of elenco.gente) {
      if (a.papel !== 'mora') continue;
      // greve: placa na mão, parado na calçada, sem pagar nada
      const para = !this.ensaio && !!c.moradores.find((x) => x.id === a.quem.id)?.greve && a.tipo !== 'mecanico';
      if (para && a.pede !== 'greve' && elenco.livre(a) && !this.rua.marcado(a.quem.id)) { const o = naRua(a.vaga); elenco.postar(a, { ...o, giro: -Math.PI / 2 }, (g) => grevista(g, a.tipo, a.t), 'bravo'); a.pede = 'greve'; }
      else if (!para && a.pede === 'greve' && a.tipo !== 'mecanico') { a.pede = null; elenco.postar(a, null, null, 'feliz'); }
      if (a.pede === 'greve' && a.tipo !== 'mecanico') { const g = this.daPlaca(a), s = Math.sin(a.t * 2.1 + a.quem.id); g.position.set(a.x + 0.25, chaoEm(a) + (a.naPose ? 0.03 * Math.abs(Math.sin(a.t * 4.2)) : 0.05 * Math.abs(Math.sin(a.t * 9))), a.z + 0.13); g.rotation.set(-0.08, 0, -0.16 + 0.07 * s); continue; }
      // ninguém passa dez minutos plantado na rua: chama por meio minuto e volta para casa. O envelope fica
      const k = c.cartas.find((x) => x.de === a.quem.id && x.chamou && !x.lida && !x.elogio && !vencida(x) && (x.treino || (this.chamaram.get(x.id) ?? 0) < 26));
      if (k) this.chamaram.set(k.id, (this.chamaram.get(k.id) ?? 0) + dt);
      if (k && !a.posto && elenco.livre(a) && !this.rua.marcado(a.quem.id)) { const o = naRua(a.vaga); elenco.postar(a, { ...o, giro: -Math.PI / 2 }, (g) => pedinte(g, a.tipo, a.t), 'bravo'); a.pede = 'bravo'; }
      else if (!k && a.pede === 'bravo') { a.pede = null; elenco.postar(a, null, null, 'bravo'); }
      if (k?.treino && a.naPose && a.pede === 'bravo') espera = k;
    }
    // a primeira carta da cidade ensina: se o jogador está à toa, ela se abre sozinha. As outras esperam o toque
    this.atendeu = espera && livre && !this.ficha && !this.foco && !this.ensaio && this.ocioso > 1.5 ? this.atendeu + dt : 0;
    if (espera && this.atendeu > 1.2) { this.atendeu = 0; m.dizer('papelCai', { vol: 0.8 }); m.abrirFicha({ tipo: 'carta', id: espera.id }); }
  }
  // ---------- a cidade das regras aparece aqui ----------
  /** A próxima cidade que aparecer acabou de ganhar nome: um giz escreve na hora. */
  aEscrever = false;
  /** Confere lote por lote e brinquedo por brinquedo. `ja`: tudo no lugar de uma vez, sem cerimônia. */
  private refazer(ja: boolean, de?: ReadonlyMap<number, Ponto>): void {
    const c = this.cidade, m = this.m;
    // cada cidade conta os brinquedos do um em diante: a gente de uma nunca vira a da outra
    if (this.quem !== (c?.id ?? '')) { this.elenco.esvaziar(); this.aVista(c); de = undefined; }
    this.quem = c?.id ?? '';
    // a cena inteira anda para a caixa da tela ficar no ponto zero. A câmera desconta a mesma coisa, e ninguém vê
    const tela = c?.aberta ?? PRACA.area, o = lugarDaCaixa(tela); Object.assign(m.palco.origem, o); frente.patio = tela === PRACA.area; this.doCentro.position.set(-o.x, 0, -o.z); this.bairros.grupo.position.set(-o.x, 0, -o.z); m.quintal.deslizar(o.x, o.z);
    let dura = 0;
    if (c && this.aEscrever) { dura = this.maquete.escrever(c.nome); for (let q = 0; q < dura; q += 0.62) m.dizer('giz', { vol: 0.9 }, q); m.dizer('achado', { tom: 2 }, dura + 0.1); this.ocioso = 0; } else this.bairros.batizar(c?.nome ?? '');
    this.aEscrever = false;
    // o que estava no ar já é do jogador: os contadores mostram tudo
    if (ja) { m.recolherTudo(); this.agenda = []; this.emObra.clear(); this.vaiEnsinar = false; this.visita.parar(); this.vindo = null; this.eventos.parar(); this.rua.parar(); this.quintais.parar(); this.oficio.parar(); this.bichos.parar(); this.foco = null; }
    this.vizinhanca(de); this.bancada.ajustar(!!c?.temOficina); this.erguer(); this.sede(true); this.alojar(); this.tinhaEscudo = !!c && protegida(c);
    this.monte.encher(c ? c.monte.punhados / MONTE.cabe : 0, ja);
    this.elenco.trambolho.estacionar();
    this.postos.ajustar(c, tela); this.robozinhos.ajustar(this.ensaio ? null : c, tela); if (c) { this.elenco.sincronizar(c, ja); this.bichos.sincronizar(c); this.ronda = c.ronda; }
    this.vistos = new Set(c?.quintal.montinhos.flatMap((x) => (x.avistado ? [x.id, -x.id] : [x.id]))); this.pilhas(); this.pensa = 0;
    // cidade que ainda não começou abre com o tutorial, assim que o giz termina
    if (c && !this.ensaio && !this.vaiEnsinar && (semComeco(c) || !c.prefeito)) { this.vaiEnsinar = true; this.agendar(dura + 0.7, () => { this.vaiEnsinar = false; this.convocar(c); }); }
  }
  /** O resto da cidade: os outros bairros, a caixa fechada, as ruas e até onde a câmera vai. */
  private vizinhanca(de?: ReadonlyMap<number, Ponto>): void { const c = this.cidade; this.bairros.ajustar(c, c?.aberta ?? PRACA.area, de); const p = this.bairros.proxima, l = c ? caixasAbertas(c) : [PRACA.area]; this.m.palco.mapa.terreno = contorno(p ? [...l, p] : l); }
  /** Sem prefeito, a cidade escolhe um. Sem começo, vem o tutorial. */
  convocar(c = this.cidade): void { if (!c || this.ensaio) return; if (!c.prefeito) this.m.abrirFicha({ tipo: 'eleicao' }); else if (semComeco(c)) this.m.abrirFicha({ tipo: 'tutorial', passo: 0 }); }
  private sede(ja: boolean): void { const c = this.cidade; this.prefeitura.ajustar(!!c, c?.prefeitura ?? 1, this.ensaio ? null : c?.prefeito ?? null, ja); }
  /** Leva a câmera até um bairro, e ele vira a caixa da tela. */
  irPara(area: AreaId, comQueda = false): void { const p = this.ensaio ?? this.m.partida, { mapa } = this.m.palco, o = this.meioDe(area); if (!this.ensaio && (comQueda || this.cidade?.aberta !== area || Math.hypot(mapa.x - o.x, mapa.z - o.z) > 2.2)) mapa.ir(o.x, o.z); this.caindo = comQueda; if (p?.olhar(area)) return; this.caindo = false; }
  private caindo = false;
  /** Põe no chão o que as regras dizem que está de pé, e uma placa em cada lote vago. */
  private erguer(): void {
    LOTES.forEach((_, i) => {
      const p = this.predio(i), v = this.obras[i], serve = !!v && !!p && v.tipo === p.tipo && v.nivel === p.nivel && (!(v instanceof Casinha) || v.modelo === p.modelo);
      if (v && !serve) { this.raiz.remove(v.raiz); this.obras[i] = null; }
      if (p && !this.obras[i] && !this.emObra.has(i)) this.levantar(i, p);
      this.obras[i]?.entortar(p?.quebrado ? this.torta(i, p) : 0, true);
      this.placas[i].raiz.visible = !!this.cidade && !p;
    });
    this.terrenos.ajustar(LOTES.map((_, i) => this.predio(i)));
  }
  private levantar(i: number, p: Pick<Predio, 'tipo' | 'modelo' | 'nivel'>): Construcao {
    const v = modelo(p, i, this.m.reflexo);
    if (this.obras[i]) this.raiz.remove(this.obras[i]!.raiz);
    assentar(v.raiz, i); v.raiz.userData.lote = i;
    this.obras[i] = v; this.raiz.add(v.raiz); this.placas[i].raiz.visible = false;
    return v;
  }
  private alojar(): void { const c = this.cidade, q = c && achar(c, 'quartel'), i = q && q.area === c.aberta ? indice(q) : -1, v = i >= 0 ? this.obras[i] : null; this.tropa.alojar(v && !v.montando ? noLote(i, 'porta') : null, v && !v.montando ? Math.min(8, c!.tropa.length) : 0, c ? c.tropa.map((s) => s.menina) : []); }
  /** Bolinhas nas portas, sucata nas caçambas e montinhos na grama. */
  private pilhas(): void {
    const c = this.cidade, { gudes, sucata } = this.m, vivas = new Set<string>();
    if (!c) return;
    for (const x of this.daqui(c)) {
      const i = indice(x), v = this.obras[i], k = `c${i}`, n = v && !v.montando ? x.predio.guardado + 1e-6 : 0;
      vivas.add(k);
      if (abriga(x.predio)) { const o = noLote(i, 'porta'); gudes.pilha(k, { x: o.x, y: LOTES[i].y, z: o.z }, n); }
      // a caçamba balança com a mineradora: a pilha dela é posta no lugar a cada quadro
      else if (v instanceof Mineradora) sucata.pilha(k, v.cacamba(P), n >= 1 ? Math.max(1, Math.round((12 * n) / cacamba(x.predio.nivel))) : 0, 0.46);
    }
    for (const x of c.quintal.montinhos) { vivas.add(`m${x.id}`); sucata.pilha(`m${x.id}`, this.lugarDo(x), Math.min(12, x.vale)); }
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
    if ('onde' in a && a.onde && a.que !== 'despejou' && a.onde.area !== c.aberta) { this.elenco.sincronizar(c); this.bichos.sincronizar(c); return; }
    if (a.que === 'passou') this.passou(a.passagem, c);
    else this.pensa = 0;
    if (a.que === 'cavou') this.cavado(a.achado);
    else if (a.que === 'catou') {
      const o = this.lugarDo(a.montinho), v = a.montinho.vale;
      m.levar('sucata', `m${a.montinho.id}`, P.set(o.x, o.y + 0.05, o.z).clone(), v);
      m.dizer('montinho', { vol: v > 3 ? 1 : 0.8, tom: v > 3 ? -2 : 0 }); m.sopros.soltar('poeira', P.set(o.x, o.y + 0.03, o.z), CIMA, 0.8);
      if (v > 3) { m.dizer('achado', { vol: 0.6 }, 0.12); m.sopros.soltar('estrela', P.setY(o.y + 0.3), CIMA, 1); m.recado(`Monte escondido: +${v} de sucata`, 'sucata'); }
      this.pilhas();
    } else if (a.que === 'recolheu') this.recolhido(indice(a.onde), a.veio);
    else if (a.que === 'construiu') this.construido(indice(a.onde), a);
    else if (a.que === 'melhorou') this.melhorado(indice(a.onde), a.custou);
    else if (a.que === 'reformou') this.reformado(indice(a.onde), a.custou);
    else if (a.que === 'remendou') this.remendado(indice(a.onde), a.custou);
    else if (a.que === 'olhou') this.trocarDeCaixa(a.area);
    else if (a.que === 'caixa') { if (a.custou) { this.cobrar(a.custou, P.set(2.4, 0.4, 1)); m.dizer('compra', { vol: 0.4 }); this.agendar(0.45, () => this.irPara(a.area, true)); } }
    else if (a.que === 'prefeitura') { this.irPara(PRACA.area); this.cobrar(a.custou, P.set(PRACA.x, 0.5, PRACA.z).clone()); m.dizer('compra', { vol: 0.5 }); this.agendar(0.6, () => { this.sede(false); m.dizer('fanfarra', { vol: 0.8 }); m.palco.tremer(0.6); this.poeirada(PRACA.x, CAIXA.chao, PRACA.z, 0.5, 9); this.elenco.onda(PRACA.x, PRACA.z, 0.9); }); }
    else if (a.que === 'elegeu') { this.sede(false); m.dizer('fanfarra', { vol: 0.8 }); this.agendar(0.9, () => this.prefeitura.discursar(4, 'feliz')); this.elenco.onda(PRACA.x, PRACA.z, 0.7); }
    else if (a.que === 'vendeu') this.vendido(indice(a.onde), a, c);
    else if (a.que === 'despejou') { const i = indice(a.onde); if (a.onde.area !== c.aberta || !this.eventos.despedida(c, a.despejo, i, a.despejo.festejam.map((x) => x.id))) elenco.sincronizar(c); this.bichos.sincronizar(c); this.pilhas(); for (const x of a.despejo.amigos) { const y = elenco.ator(x.id); if (y) elenco.assustar(y, 0.5); } }
    else if (a.que === 'greve') { for (const id of a.pararam) { const x = elenco.ator(id); if (x) elenco.assustar(x); } for (const id of a.voltaram) { const x = elenco.ator(id); if (x) elenco.comemorar(x); } }
    else if (a.que === 'adotou') { this.bichos.sincronizar(c); const x = elenco.ator(a.id); if (x) elenco.comemorar(x, 0.1); this.agendar(0.9, () => this.bichos.dueto(a.id)); }
    else if (a.que === 'cresceu') { elenco.sincronizar(c); m.dizer('tada', { vol: 0.6 }); const x = elenco.ator(a.pais); if (x) elenco.comemorar(x, 0.2); }
    else if (a.que === 'resolveu') { for (const k of a.cartas) { const x = elenco.ator(k.de); if (x) { if (x.posto && x.pede) { x.pede = null; elenco.postar(x, null, null, 'feliz'); } elenco.comemorar(x, 0.15); this.brilhar(x.vaga); } } elenco.sincronizar(c); }
    else if (a.que === 'limpou') { if (a.onde.area === c.aberta) { const i = indice(a.onde), o = noLote(i, 'casa'); m.dizer('esfrega'); this.brilhar(i); for (let q = 0; q < 5; q++) m.sopros.soltar('poeira', P.set(o.x, LOTES[i].y + 0.1, o.z + 0.3), D.set(Math.cos(q * 1.3), 0.6, Math.sin(q * 1.3)), 0.9); } }
    else if (a.que === 'aparelho') { const x = elenco.ator(a.de), y = elenco.ator(a.em); m.dizer('consertou', { vol: 0.8 }); for (const z of [x, y]) if (z) elenco.comemorar(z, 0.2); }
    else if (a.que === 'juntos') { const [de, em] = a.exposto.quem; this.eventos.parar(); this.rua.parar(); this.rua.pedir({ que: 'cena', ver: true, qual: a.exposto.que, de, em, texto: `Eles ${a.exposto.frase}` }); }
    else if (a.que === 'mediou') { const x = elenco.ator(a.certo), y = elenco.ator(a.outro); if (x) elenco.comemorar(x, 0.2); if (y) elenco.assustar(y, 0.3); }
    else if (a.que === 'presente') { const x = elenco.ator(a.de), y = elenco.ator(a.em); m.dizer('achado', { vol: 0.8 }); if (x && y) this.rua.pedir({ que: 'cena', qual: 'prato', de: a.de, em: a.em }); }
    else if (a.que === 'briga') { const x = elenco.ator(a.de); if (a.sucata) m.estourar('sucata', P.set((x?.x ?? 0) + (x?.dx ?? 0), 0.5, (x?.z ?? 1.7) + (x?.dz ?? 0)).clone(), a.sucata); if (a.apartou) m.recado(a.sucata === null ? 'Apartados. Eles já brigaram hoje, e esta não contou.' : 'Apartados. A relação dos dois sobe 3.', 'coracao'); else if (a.sucata) m.recado(`Brigaram até o fim: ${a.sucata} de sucata no chão, e a relação cai 5.`, 'briga'); this.aoEvento('briga'); }
    else if (a.que === 'escudo') { if (a.custou.quanto) this.cobrar(a.custou, P.set(0, 0.6, 2.6).clone()); this.brilho = 0; this.tinhaEscudo = true; m.dizer('escudoLiga'); this.tropa.pular(); }
    else if (a.que === 'treinou') { this.tropa.pular(); this.postos.continencia(); m.dizer('corneta', { vol: 0.6 }); }
    else if (a.que === 'posto') { this.cobrar(a.custou, P.set(POSTO_EM.x, 0.5, POSTO_EM.z).clone()); this.postos.ajustar(c, c.aberta); this.postos.cair(a.area); this.alojar(); }
    else if (a.que === 'mandou') { this.postos.ajustar(c, c.aberta); this.postos.continencia(); this.alojar(); }
    else if (a.que === 'alavanca') { this.obras[indice(a.onde)]?.balancar(); m.dizer('alavanca'); this.pilhas(); }
    else if (a.que === 'roubou') { this.pilhas(); this.aoRoubo(a.roubo, c); }
    else if (a.que === 'arrumou') { this.bichos.sincronizar(c); elenco.sincronizar(c); m.dizer('consertou', { vol: 0.6 }); this.brilhar(indice(a.onde)); }
    else if (a.que === 'revirou') { this.pilhas(); for (const x of a.montinhos) { this.vistos.add(x.id); m.sucata.pular(`m${x.id}`); } }
    else if (a.que === 'oficina') { const o = OFICINA_EM; this.cobrar(a.custou, P.set(o.x, o.y + 0.2, o.z)); m.dizer('compra', { vol: 0.35 }); this.agendar(0.35, () => { this.bancada.ajustar(true, false); m.dizer('obraBarraco'); this.poeirada(o.x, o.y, o.z, 0.5); }); this.agendar(1.2, () => { m.dizer('consertou', { vol: 0.7 }); for (const q of [-1, 1]) m.sopros.soltar('estrela', P.set(o.x + 0.4 * q, 0.9, o.z), D.set(q, 1, 0.6), 1); }); }
    else if (a.que === 'fabricou') { const o = OFICINA_EM; this.bancada.balancar(); m.dizer('martelada'); m.dizer('martelada', { tom: 3 }, 0.18); this.poeirada(o.x, 0.3, o.z + 0.1, 0.3); elenco.sincronizar(c, false, P.set(o.x, 0.4, o.z)); }
    else if (a.que === 'mudouDeCasa') { elenco.sincronizar(c); this.bichos.sincronizar(c); this.pilhas(); const x = elenco.ator(a.id); if (x) elenco.comemorar(x, 0.05); m.dizer('mudanca', { vol: 0.5 }); }
    else if (a.que === 'imposto') { const x = elenco.ator(a.id); if (x) elenco.pular(x, 0, 0.6); }
    else if (a.que === 'corda') elenco.trambolho.estacionar();
    else if (a.que === 'mudou' || a.que === 'entregou') { this.bairros.batizar(c.nome); elenco.sincronizar(c); this.bichos.sincronizar(c); this.postos.ajustar(c, c.aberta); for (const x of elenco.gente) x.roupa.vestir(x.quem, x.estragos.includes('desbotado') ? 'tudo' : []); }
  }
  /** O tempo andou: o que chegou, o que caiu, quem enguiçou e o que quebrou. */
  private passou(p: Extract<Acontecimento, { que: 'passou' }>['passagem'], c: Cidade): void {
    const { m, elenco } = this;
    if (p.punhados) elenco.trambolho.devendo += p.punhados;
    if (p.enguicou) { elenco.sincronizar(c); const x = elenco.ator(p.enguicou.id); if (x) elenco.assustar(x); m.recado(`${p.enguicou.nome} enguiçou e foi para a oficina.`, 'maos'); }
    if (p.chegaram.length) { elenco.sincronizar(c, false, new THREE.Vector3(ESQUINA.x, 0.1, ESQUINA.z)); m.dizer('tocToc'); }
    if (p.voltaram.length) { elenco.sincronizar(c, true); for (const id of p.voltaram) { const q = c.moradores.find((y) => y.id === id); elenco.voltarDeLonge(id); if (q) m.recado(`${q.nome}: ${sorte(HISTORIAS)}`, 'coracao'); } }
    if (p.filhotes.length || p.grevistas.length) { elenco.sincronizar(c); this.bichos.sincronizar(c); }
    for (const id of p.subiram) { const x = elenco.ator(id); if (x) { x.roupa.vestir(c.moradores.find((q) => q.id === id) ?? x.quem); elenco.comemorar(x, 0.2); this.confete(x); } }
    for (const f of p.festas) if (f.area === c.aberta) { this.eventos.festa(f); this.aoEvento('festa'); }
    if (p.passeata?.area === c.aberta) this.eventos.passeata(p.passeata.quem);
    for (const q of p.travessuras) if (q.onde.area === c.aberta) this.bichos.aprontar(q, () => { this.pilhas(); this.erguer(); });
    for (const onde of p.quebraram) if (onde.area === c.aberta) this.quebrado(indice(onde));
    for (const q of p.pirracas) this.rua.deUmaPirraca(q, c);
    for (const q of p.quebraramComodos) if (q.bravo && q.onde.area === c.aberta) { const i = indice(q.onde), o = this.noAlto(i, 0.4).clone(); this.obras[i]?.balancar(); m.dizer('quebrou', { vol: 0.5 }); this.poeirada(o.x, LOTES[i].y, o.z, 0.3); }
    for (const q of p.consertaram) if (q.onde.area === c.aberta) this.oficio.acabou(q, c);
    if (p.trouxeram) {
      const q = achar(c, 'quartel');
      if (q && q.area === c.aberta) { const o = noLote(indice(q), 'porta'); m.sucata.entregar(new THREE.Vector3(o.x, LOTES[indice(q)].y + 0.35, o.z), p.trouxeram, m.pontoDoContador.sucata, m.creditar('sucata', p.trouxeram)); m.dizer('marcha', { vol: 0.35 }); }
    }
    if (p.doCatador) { const q = this.robozinhos.aqui, o = m.palco.origem; m.sucata.entregar(new THREE.Vector3(q.x - o.x, 0.35, q.z - o.z), p.doCatador, m.pontoDoContador.sucata, m.creditar('sucata', p.doCatador)); m.dizer('pecinha', { vol: 0.15, tom: 3 }); }
    this.robozinhos.cartas(c.cartas.flatMap((k) => { if (!k.problema) return []; const casa = (id: number | null) => (id === null ? -1 : c.areas[c.aberta]?.findIndex((q) => q?.morador === id) ?? -1), i = casa(k.alvo) >= 0 ? casa(k.alvo) : casa(k.de); return i >= 0 ? [{ id: k.id, lote: i }] : []; }));
    for (const x of c.quintal.montinhos) if (x.avistado && !this.vistos.has(-x.id)) { this.vistos.add(-x.id); const o = this.lugarDo(x); this.obras.find((v): v is Torre => v instanceof Torre)?.apontar(o.x, o.z); if (x.area === c.aberta) m.dizer('avista', { vol: 0.5 }); }
    for (const x of c.quintal.montinhos) if (!this.vistos.has(x.id)) {
      this.vistos.add(x.id);
      const o = this.lugarDo(x);
      if (!x.oculto) { m.dizer('pecinha', { vol: 0.22, tom: -5 }, 0.3); continue; }
      // o vigia viu um monte escondido
      const t = this.obras.find((v): v is Torre => v instanceof Torre);
      t?.apontar(o.x, o.z); m.dizer('avista', { vol: 0.7 });
    }
    this.pilhas(); this.sujeira();
  }

  private confete(a: Ator): void { for (let i = 0; i < 12; i++) this.m.sopros.soltar('folha', P.set(a.x, 0.8, a.z), D.set(Math.cos(i * 0.52), 1.1, Math.sin(i * 0.52)), 1.3, ['#ffc629', '#e3202c', '#2f7de1', '#43b649'][i % 4]); this.m.dizer('confete', { vol: 0.7 }); }
  private aoRoubo(r: Extract<Acontecimento, { que: 'roubou' }>['roubo'], c: Cidade): void { const q = r.quem === null ? null : c.moradores.find((x) => x.id === r.quem)?.nome ?? null; this.m.recado(r.que === 'morador' ? `A Snow levou ${q ?? 'um morador'}. ${r.metade ? 'Metade ficou: a massinha se dividiu.' : 'Volta sozinho em 10 minutos.'}` : r.que === 'sucata' ? `A Snow levou ${r.quanto} de sucata. Com escudo, ela foge.` : `A Snow levou o imposto da porta: ${r.quanto} bolinhas.`, 'aviso'); }
  /** A caixa da tela passou a ser outra. Quem estava nela vira retrato no mesmo lugar, e quem mora na nova ganha corpo onde estava. A que acabou de ser aberta cai do céu. */
  private trocarDeCaixa(area: AreaId): void {
    const { m, elenco } = this, cai = this.caindo, o = { ...m.palco.origem }, antes = new Map<number, Ponto>(), povo = this.bairros.povo.lugares(area); this.caindo = false; this.agenda = [];
    for (const a of elenco.gente) if (a.papel === 'mora' && !a.voo && a.posto?.y === undefined) antes.set(a.quem.id, { x: a.x + (a.dx ?? 0) + o.x, z: a.z + (a.dz ?? 0) + o.z });
    this.refazer(true, antes); if (!this.parada) this.enquadrar(false);
    const n = m.palco.origem; for (const a of elenco.gente) { const q = povo.get(a.quem.id); if (!q || a.papel !== 'mora') continue; const x = q.x - n.x, z = q.z - n.z; if (Math.hypot(x - a.x, z - a.z) < 0.15) continue; a.x = x; a.z = z; if (elenco.livre(a)) elenco.paraCasa(a); }
    if (!cai) return;
    const t = this.bairros.maquete(area).cair() + 0.26; this.placas.forEach((p, i) => { if (this.predio(i)) return; p.raiz.visible = false; this.agendar(t + 0.4 + 0.08 * i, () => { p.raiz.visible = !this.predio(i); p.brotar(); m.dizer('toco', { vol: 0.5, tom: i }); }); });
      this.agendar(t - 0.05, () => { m.dizer('caixaCai'); m.palco.tremer(1.6); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; m.sopros.soltar('poeira', P.set(2.4 * Math.cos(a), 0.06, -0.5 + 3 * Math.sin(a)), D.set(Math.cos(a), 0.5, Math.sin(a)), 1.5); } }); this.agendar(t + 1, () => { m.dizer('caixaNova', { vol: 0.8 }); });
  }
  /** O prédio desmonta em pó, e o dinheiro sai dele. */
  private vendido(i: number, a: Extract<Acontecimento, { que: 'vendeu' }>, c: Cidade): void {
    const { m } = this, o = this.noAlto(i, 0.3).clone(), v = this.obras[i], { valor } = a.venda; v?.martelar(); m.dizer('rasga', { vol: 0.8 }); m.dizer('moeda', {}, 0.5);
    this.agendar(0.3, () => { if (v) { this.raiz.remove(v.raiz); if (this.obras[i] === v) this.obras[i] = null; } m.dizer('blocosCaem', { vol: 0.8 }); m.palco.tremer(0.5); this.poeirada(o.x, LOTES[i].y, o.z, 0.45, 10); if (valor.sucata) m.estourar('sucata', o, valor.sucata); if (valor.bolinhas) m.estourar('bolinhas', o, valor.bolinhas); this.erguer(); this.placas[i].brotar(); this.alojar(); this.elenco.sincronizar(c); this.bichos.sincronizar(c); this.pilhas(); });
  }

  // ---------- o que o dedo encontra ----------
  override alvo(px: number, py: number): Alvo | null {
    const achou = (parte: string, ponto: THREE.Vector3 | null, objeto: THREE.Object3D | null, quem = 'lugar', dado?: number): Alvo => ({ quem, parte, ponto: ponto?.clone() ?? null, objeto, dado });
    if (this.estreando) return achou('nada', null, null);
    this.dedo = [px, py]; const { m } = this, aviso = this.avisoEm(px, py); if (aviso) return achou('aviso', null, null);
    const a = this.elenco.alvo(px, py), longe = (x: number, y: number, z: number): number => { const [u, v] = m.naTela(P.set(x, y, z)); return Math.hypot(u - px, v - py); };
    const cv = this.convite; if (cv && longe(cv.x, cv.y + 0.12, cv.z) < 34) return achou('convite', null, null);
    if (a) return achou('corpo', P.set(a.x, 0.4, a.z), a.b.raiz, 'morador');
    const bicho = this.bichos.alvo(px, py); if (bicho) return achou('bicho', null, null, 'lugar', bicho.dono);
    // pilhas e montinhos são menores que um dedo: vale o mais perto
    let melhor: Alvo | null = null, menos = FOLGA;
    const tentar = (d: number, faz: () => Alvo) => { if (d < menos) { menos = d; melhor = faz(); } };
    for (const x of this.cidade?.quintal.montinhos ?? []) { const o = this.lugarDo(x), k = x.vale > 3 ? 0.8 : 1; tentar(Math.min(longe(o.x, o.y + 0.08, o.z), x.oculto ? longe(o.x, o.y + 0.72, o.z) : Infinity) * k, () => achou('montinho', P.set(o.x, o.y, o.z), null, 'lugar', x.id)); }
    LOTES.forEach((l, i) => { if (m.gudes.naPilha(`c${i}`)) { const o = noLote(i, 'porta'); tentar(longe(o.x, l.y + 0.07, o.z), () => achou('casinha', P.set(o.x, l.y, o.z), this.obras[i]?.raiz ?? null)); } });
    if (melhor) return melhor;
    const s = this.tropa.perto(px, py, (p) => m.naTela(p));
    if (s) return achou('soldado', s, null);
    if (!this.ensaio && this.recuo < LONGE.meio) { const r = this.robozinhos.perto(px, py, m.palco.origem, (p) => m.naTela(p)); if (r) { this.robo = r; return achou('robozinho', null, null); } }
    for (const h of m.raio(px, py).intersectObjects([this.raiz, m.snow.raiz, ...m.quintal.cena.children.filter((o) => o.userData.parte === 'grama')], true)) {
      let v = true; for (let k: THREE.Object3D | null = h.object; k; k = k.parent) if (!k.visible) v = false;
      if (!v) continue;
      if (estatico(h.object, 'quem') === 'snow') return achou('pelo', h.point, h.object, 'snow');
      const parte = estatico(h.object, 'parte') as string | undefined;
      // o que é de outro bairro, ou do centro quando ele não é a caixa da tela
      const area = (estatico(h.object, 'area') as AreaId | undefined) ?? (!frente.patio && DO_CENTRO.has(parte ?? '') ? PRACA.area : undefined);
      if (area && parte !== 'fechada' && area !== this.cidade?.aberta) { this.outra = { area, id: estatico(h.object, 'id') as number | undefined }; return achou('vizinho', h.point, h.object); }
      if (parte) return achou(parte, h.point, h.object, parte === 'grama' ? 'grama' : 'lugar');
    }
    return null;
  }
  /** O robozinho debaixo do dedo. */
  private robo = '';
  override tocar(alvo: Alvo): boolean {
    const { m, elenco } = this, p = m.partida!, c = this.cidade;
    this.ocioso = 0;
    if (m.anim !== 'parado' || !c) return true;
    if (alvo.parte === 'convite') { this.aceitarConvite(); return true; }
    if (alvo.parte === 'aviso' && !this.ensaio) { this.abrirAviso(); return true; }
    if (alvo.parte === 'vizinho' && !this.ensaio) { this.visitarBairro(c); return true; }
    if (alvo.parte === 'fechada' && !this.ensaio) { const q = this.bairros.proxima; m.dizer('papelao', { vol: 0.7 }); if (q) m.abrirFicha(AREAS[q].abre !== null ? { tipo: 'caixa', area: q } : { tipo: 'prefeitura' }); return true; }
    if (this.foco && !(alvo.quem === 'morador' && elenco.gente.some((x) => x.b.raiz === alvo.objeto && (this.rua.em(x) || this.eventos.em(x))))) { this.olhar(null); if (alvo.quem !== 'lugar' || alvo.parte === 'caixa') return true; }
    const lote = estatico(alvo.objeto, 'lote') as number | undefined;
    if (this.ensaio) { this.brincar(alvo, lote); return true; }
    if (alvo.quem === 'snow') { this.tocarNaSnow(); return true; }
    if (alvo.quem === 'grama') { this.naGrama(alvo.ponto); m.abrirFicha(null); return true; }
    if (alvo.quem === 'morador') { const a = elenco.gente.find((x) => x.b.raiz === alvo.objeto); if (a) this.tocarBoneco(a); return true; }
    if (alvo.parte === 'bicho') { this.bichos.cutucar(alvo.dado!); m.abrirFicha({ tipo: 'pet', id: alvo.dado! }); }
    else if (alvo.parte === 'prefeitura') { this.prefeitura.balancar(); m.dizer('toco', { vol: 0.7, tom: -4 }); m.abrirFicha({ tipo: 'prefeitura' }); }
    else if (alvo.parte === 'monte') { m.abrirFicha(null); p.cavar(); }
    else if (alvo.parte === 'montinho') { m.abrirFicha(null); p.catar(alvo.dado!); }
    else if (alvo.parte === 'soldado') this.continencia();
    else if (alvo.parte === 'robozinho') this.robozinhos.cumprimentar(this.robo);
    else if (alvo.parte === 'sentinela' || alvo.parte === 'posto') { this.postos.continencia(); m.dizer('corneta', { vol: 0.6 }); }
    else if (alvo.parte === 'oficina') { this.bancada.balancar(); m.dizer('toco', { vol: 0.8, tom: -3 }); m.abrirFicha({ tipo: 'oficina' }); }
    else if (alvo.parte === 'casinha' && lote !== undefined && this.ficha?.tipo === 'morar') this.escolherCasa(lote, this.ficha.id);
    else if (alvo.parte === 'casinha' && lote !== undefined) this.tocarConstrucao(lote);
    else if (alvo.parte === 'placa' && lote !== undefined) { this.placas[lote].pular(); m.dizer('toco', { vol: 0.8 }); m.abrirFicha({ tipo: 'construir', onde: this.onde(lote) }); }
    else this.noPapelao(alvo);
    return true;
  }
  /** Onde o dedo tocou, e o que ele achou fora da caixa da tela. */
  private dedo: [number, number] = [0, 0]; private outra: { area: AreaId; id?: number } | null = null;
  /** Tocar em outro bairro o traz para a tela. De longe, a câmera desce até ele; de perto, o toque já vale para o que estava embaixo do dedo. */
  private visitarBairro(c: Cidade): void {
    const { m } = this, q = this.outra; if (!q || !c.areas[q.area]) return;
    if (this.recuo > LONGE.meio) { m.dizer('toco', { vol: 0.6 }); m.abrirFicha(null); this.irPara(q.area); return; }
    this.trocarPara(q.area); const a = q.id === undefined ? undefined : this.elenco.ator(q.id); if (a) { this.tocarBoneco(a); return; }
    const b = this.alvo(...this.dedo); if (b && b.parte !== 'vizinho') this.tocar(b);
  }
  private naGrama(ponto: THREE.Vector3 | null): void { const { m } = this; if (!ponto) return; m.quintal.soltarFolhas(ponto); m.dizer('chuteDeGrama', { vol: 0.6, tom: 2 }); this.elenco.chamarAtencao(ponto, 2.4); }
  /** Chão e paredes. */
  private noPapelao(alvo: Alvo): void {
    const { m } = this; m.dizer('papelao', { vol: 0.6 });
    if (alvo.ponto) { m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); this.elenco.chamarAtencao(alvo.ponto, 1.3); }
    m.abrirFicha(null);
  }
  private continencia(): void { this.tropa.pular(); this.m.dizer('corneta', { vol: 0.8 }); }
  private tocarBoneco(a: Ator): void {
    const { m, elenco } = this, p = m.partida!, c = this.cidade!;
    if (this.rua.tocar(a)) return;
    if (a.papel === 'filhote') { elenco.pular(a, 0, 1, false, true); m.abrirFicha({ tipo: 'filhote', id: -a.quem.id }); return; }
    // quem já está olhando a briga aparta com um toque; quem não está vai ver
    const cena = this.rua.ondeEsta(a); if (cena) { if (this.foco && this.rua.briga) { this.rua.apartar(); return; } if (!this.foco) { this.rua.olhou(); this.assistir(cena); } return; }
    if (this.eventos.em(a)) { const o = this.eventos.cena; if (o && !this.foco) { this.eventos.olhou(); this.assistir(o.onde, o.nome !== 'despedida'); } return; }
    if (!this.quintais.tocar(a)) elenco.cutucar(a); this.ondeMora(a);
    const diz = this.oficio.fala(a, c); if (diz) { m.recado(diz, 'martelo'); return; }
    if (a.servico !== null) { m.pedirOficina(a.servico); return; }
    if (a.papel === 'maquina') { if (!this.elenco.trambolho.trabalhando) m.pedirOficina('corda'); else m.abrirFicha({ tipo: 'maquina' }); }
    else if (a.papel === 'espera') m.atender(a.quem.id);
    else if (a.papel === 'mora') {
      if (this.ficha?.tipo === 'morar' && this.ficha.id !== a.quem.id) { this.escolherCasa(a.vaga, this.ficha.id); return; }
      const k = this.chamou(a.quem.id);
      if (k) { m.abrirFicha({ tipo: 'carta', id: k.id }); return; }
      if (!a.anda) p.recolher(this.onde(a.vaga));
      m.abrirFicha({ tipo: 'predio', onde: this.onde(a.vaga) });
    }
  }
  /** A queixa aberta de quem foi tocado: na rua ou na calçada da greve, o toque abre a carta. */
  private chamou(id: number): Carta | undefined { return this.cidade?.cartas.find((k) => k.de === id && (k.resta !== null || (k.chamou && !k.lida))); }
  /** Com a ficha de mudança aberta, tocar numa casa a escolhe. */
  private escolherCasa(i: number, id: number): void {
    const { m } = this, p = this.predio(i), v = this.obras[i], b = m.partida!.achar(id), c = this.cidade!, vai = !!p && abriga(p) && (c.moradores.some((x) => x.id === id) ? !naoMuda(c, id, this.onde(i)) : p.morador === null && !!b && 'classe' in b && podeMorar(b as Morador, p));
    v?.balancar(); m.dizer(vai ? 'toco' : 'semBolinhas', { vol: 0.7, tom: vai ? 4 : 0 });
    if (vai && b) m.abrirFicha({ tipo: 'morar', id, onde: this.onde(i) });
  }
  /** Onde mora quem acabou de ser tocado: a casa balança e uma seta pula em cima dela. */
  private lar: { x: number; y: number; z: number; t: number } | null = null;
  /** Um botão da tela mandou olhar esta construção: ela balança, e a seta pula em cima. */
  mostrar(o: Endereco): void { if (o.area !== this.cidade?.aberta) this.irPara(o.area); const i = indice(o), q = this.predio(i), v = this.obras[i]; if (!q) return; if (v && !v.montando) v.balancar(); const e = noLote(i, 'casa'); this.lar = { x: e.x, y: this.topoDe(i, q), z: e.z, t: -2 }; }
  /** O monte de sucata mais à mão. False: a grama está limpa. */
  mostrarSucata(): boolean {
    // na cidade grande cada caixa tem os seus cantos: vale o monte do bairro em que o jogador está; depois, o bairro com mais
    const c = this.cidade, l = c?.quintal.montinhos ?? [], daqui = l.filter((x) => x.area === c?.aberta), x = (daqui.length ? daqui : l).reduce<Montinho | null>((a, b) => (!a || b.vale > a.vale ? b : a), null);
    if (x?.area) { if (x.area !== c!.aberta) this.irPara(x.area); } else this.irAoPatio();
    if (!x) { this.lar = { x: MONTE_EM.x, y: this.monte.topo.y + 0.16, z: MONTE_EM.z, t: -2 }; return false; } const o = this.lugarDo(x); this.lar = { x: o.x, y: o.y + 0.3, z: o.z, t: -2 }; return true;
  }
  /** A câmera vai ver a oficina, o monte e a grama da frente. */
  irAoPatio(): void { if (this.ensaio) return; this.trocarPara(PRACA.area); const { mapa } = this.m.palco; if (Math.abs(mapa.x) > 1.6 || mapa.z < 1 || mapa.z > 7) mapa.ir(0, 3.2); }
  private ondeMora(a: Ator): void {
    this.lar = null;
    if (a.papel === 'maquina') { this.elenco.trambolho.mostrarCasa(); this.lar = { x: LATA.x, y: LATA.alto + 0.08, z: LATA.z, t: 0 }; }
    else if (a.papel === 'mora') { const v = this.obras[a.vaga], q = this.predio(a.vaga), o = noLote(a.vaga, 'casa'); if (!v || !q) return; if (!v.montando) v.balancar(); this.lar = { x: o.x, y: this.topoDe(a.vaga, q), z: o.z, t: 0 }; }
  }
  private dono(i: number): Ator | undefined { return this.elenco.gente.find((x) => x.papel === 'mora' && x.vaga === i); }
  /** Quebrada, leva uma martelada. Com alguma coisa guardada, entrega. Sem nada, conta quem é. */
  private tocarConstrucao(i: number): void {
    const { m } = this, v = this.obras[i], p = this.predio(i), onde = this.onde(i);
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
  /** Tocar na Snow só rende um latido. */
  private tocarNaSnow(): void { if (this.visita.tocar()) this.m.dizer('aperto', { vol: 0.5 }); }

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
      this.levantar(i, p).festejar(); m.dizer('nivel'); this.brilhar(i); this.poeirada(this.noAlto(i).x, LOTES[i].y, P.z, 0.36); this.pilhas(); this.alojar(); this.erguer();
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
    const { m } = this, onde = this.onde(i), c = this.cidade!;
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
      const l = [...c.quintal.montinhos].sort((a, b) => this.lugarDo(a).x - this.lugarDo(b).x).slice(1, 5);
      l.forEach((x, i) => { this.agendar(0.5 + 0.62 * i, () => { const o = this.lugarDo(x); this.mira = { x: o.x, y: o.y + 0.3, z: o.z }; }); this.agendar(0.92 + 0.62 * i, () => e.catar(x.id)); });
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
      this.agendar(2.2, () => { this.muda = { id: ROBO, onde: { area: 'encomenda', lote: 2 } }; m.dizer('toco', { tom: -3 }); });
      this.agendar(3.5, () => { this.muda = { id: ROBO, onde: { area: 'encomenda', lote: 5 } }; m.dizer('toco', { tom: 4 }); });
      this.agendar(4.9, () => { this.muda = null; e.morar(ROBO, { area: 'encomenda', lote: 5 }); });
      fim(8);
    } else if (passo === 4) { this.agendar(0.7, () => { this.obras[0]?.balancar(); m.dizer('portinha'); }); this.agendar(1, () => { const a = elenco.ator(URSO); if (a) elenco.comemorar(a); }); fim(1.5); }
    else if (passo === 5) {
      for (let i = 0; i < 6; i++) this.agendar(0.9 + 2.4 * i, () => { const a = elenco.ator(URSO); if (!a) return; m.dizer('gude', { tom: i % 2 ? 6 : -4 }); if (i % 2) elenco.assustar(a, 0.1); else elenco.comemorar(a, 0.1); });
      fim(1.5);
    } else if (passo === 6) {
      this.agendar(0.6, () => { c.cartas = [{ id: 900, de: URSO, elogio: false, texto: '', culpa: 'palhaco', problema: 'vizinho', alvo: null, comodo: null, resta: CARTAS_NUMEROS.prazo, desde: 0, lida: false, chamou: true, injusta: false, presente: 0 }]; const a = elenco.ator(URSO); if (a) elenco.assustar(a); m.dizer('papelCai'); });
      fim(1.5);
    } else {
      // chega sucata contada: dá para encher a caixa, derrubar uma parede e mais nada. A caixa enche num instante e a parede cai
      const falta = Math.max(0, ENCHE.reduce<number>((s, [t]) => s + precoDeConstruir(c, t, 'encomenda').quanto, AREAS.sapato.abre!) - sucata(c));
      receber(c, 'sucata', falta); m.estourar('sucata', P.set(1.1, 0.2, 4.3), falta);
      ENCHE.forEach(([tipo, lote], i) => this.agendar(1.1 + 0.62 * i, () => e.construir({ area: 'encomenda', lote }, tipo)));
      this.agendar(4.6, () => e.abrirCaixa('sapato'));
    }
  }
  /** Uma cidade no ponto em que este passo começa. */
  private armar(passo: number, nome: string): void {
    const e = new Partida(), c = novaCidade(ENSAIO, nome, 0, 11), feito = (tipo: PredioId, morador: number | null = null): Predio => ({ ...predioNovo(tipo), morador, guardado: morador ? 4 : 0 });
    const gente = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: BRINQUEDOS[tipo].nomes[0], mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira', menina: false, crianca: false }), caixa = c.areas.encomenda!;
    c.monte.cavados = 2; c.proximo = Math.max(c.proximo, 50); this.muda = null;
    if (passo >= 2) { c.temOficina = true; c.quintal.montinhos.splice(1, 3); }
    if (passo >= 3) { c.moradores = [nasceMorador(c, gente(URSO, 'urso'), 65)]; caixa[0] = feito('barraco', URSO); caixa[2] = feito('barraco'); caixa[5] = feito('barraco'); }
    if (passo === 3) c.esperando = [nasceMorador(c, gente(ROBO, 'robo'), 65)];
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
    else if (alvo.parte === 'prefeitura') { this.prefeitura.balancar(); m.dizer('toco', { vol: 0.7, tom: -4 }); }
    else if (alvo.quem === 'grama') this.naGrama(alvo.ponto);
    else { m.dizer('papelao', { vol: 0.6 }); if (alvo.ponto) m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); }
  }

  /** Há alguém da caixa da tela neste ponto da rua? */
  private noCaminho = (x: number, z: number): boolean => { const o = this.m.palco.origem; if (this.visita.passando && Math.abs(z - o.z - 2.9) < 0.6) return true; if (this.robozinhos.ocupa(x, z)) return true; return this.elenco.gente.some((a) => Math.abs(a.x + o.x - x) < 0.4 && Math.abs(a.z + o.z - z) < 0.4); };

  // ---------- próximo passo ----------
  private passo: Passo | '' = '';
  /** De 0 a 1: quanto o balão de alguém deve pular para chamar o dedo. */
  private chamando(a: Ator): number {
    if (this.ocioso < PACIENCIA || this.ficha) return 0;
    return (this.passo === 'consertar' && a.servico !== null) || (this.passo === 'corda' && a.papel === 'maquina') || ((this.passo === 'construir' || this.passo === 'morar') && a.papel === 'espera') || ((this.passo === 'terminar' || this.passo === 'receber') && a.servico !== null) ? 1 : 0;
  }
  /** Onde mora o próximo passo. Null quando o próprio brinquedo chama, ou quando não há o que apontar. */
  private lugarDoPasso(c: Cidade): { x: number; y: number; z: number } | null {
    const l = this.daqui(c), alto = (i: number, y: number) => { const o = noLote(i, 'casa'); return { x: o.x, y: LOTES[i].y + y, z: o.z }; }, cheio = (sim: (p: Predio) => boolean) => l.filter((x) => sim(x.predio) && x.predio.guardado >= 1).sort((a, b) => b.predio.guardado - a.predio.guardado)[0], em = (x: Endereco | undefined, y: number) => (x && x.area === c.aberta ? alto(indice(x), y) : null);
    switch (this.passo) {
      case 'cavar': return { x: MONTE_EM.x, y: this.monte.topo.y + 0.16, z: MONTE_EM.z };
      case 'catar': { const q = c.quintal.montinhos.filter((m) => (m.area ?? 'encomenda') === c.aberta), l = q.length ? q : c.quintal.montinhos, x = l.reduce((a, b) => (b.vale > a.vale ? b : a), l[0]); if (!x) return null; const o = this.lugarDo(x); return { x: o.x, y: o.y + (x.oculto ? 0.95 : 0.3), z: o.z }; }
      case 'recolher': { const x = cheio(abriga); if (!x) return null; const i = indice(x), o = noLote(i, 'porta'); return { x: o.x, y: LOTES[i].y + 0.3, z: o.z }; }
      case 'esvaziar': return em(cheio((p) => p.tipo === 'mineradora'), 1.45);
      case 'oficina': case 'fabricar': { const o = this.bancada.topo; return { x: o.x, y: o.y, z: o.z }; }
      case 'comodo': return em(l.find((x) => x.predio.morador !== null && quebradosDaCasa(x.predio).length), 1.4);
      case 'remendar': return null;
      case 'construir': { if (c.esperando.length) return null; const deSucata = !!sugestao(c); if (terraDeSucata(c.aberta) !== deSucata) return null; const i = LOTES.findIndex((_, k) => !this.predio(k)); return i < 0 ? null : { x: LOTES[i].x, y: LOTES[i].y + 0.85, z: LOTES[i].z }; }
      case 'prefeitura': return c.aberta === PRACA.area ? { x: PRACA.x, y: this.prefeitura.alto, z: PRACA.z } : null;
      case 'escudo': return em(achar(c, 'quartel'), TOPO.quartel * CASA_GRANDE + 0.1);
      case 'reformar': return em(l.find((x) => x.predio.tipo === 'barraco' && x.predio.morador !== null) ?? l.find((x) => x.predio.tipo === 'barraco'), 1.05);
      case 'melhorar': { const x = melhoriaBoa(c); return x && em(x, TOPO[x.predio.tipo] * CASA_GRANDE); }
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
  private daCasa(x: Erguido, c: Cidade): { figura: NomeDaFigura; chama: number; cor?: string; texto?: string } | null {
    const f = this.ficha?.tipo === 'morar' ? this.ficha : this.muda, id = x.predio.morador, m = id === null ? undefined : c.moradores.find((q) => q.id === id);
    if (f) {
      const b = (this.ensaio ?? this.m.partida!).achar(f.id), banco = c.esperando.some((q) => q.id === f.id), escolhida = !!f.onde && mesmo(f.onde, x);
      if (!b || id === f.id || (banco && id !== null)) return b?.tipo === 'mecanico' && f.onde && this.aoAlcance(c, f.onde, x) ? { figura: 'martelo', chama: 0, cor: '#a9e59f' } : null;
      if (b.tipo === 'mecanico' && f.onde && !escolhida && this.aoAlcance(c, f.onde, x)) return { figura: 'martelo', chama: 0, cor: '#a9e59f' };
      if (!podeMorar(b as Morador, x.predio)) return { figura: 'cadeado', chama: 0 };
      const k = carinha(c, b, x, b.id).cara;
      return { figura: k === 'brava' ? 'bravo' : k === 'feliz' ? 'feliz' : 'casa', chama: escolhida ? 1 : 0, cor: escolhida ? '#ffd23c' : k === 'brava' ? '#ffb3a5' : k === 'feliz' ? '#c9f0c4' : undefined };
    }
    if (!m || this.ensaio) return null;
    // a queixa fica em cima da casa até ser resolvida, com o relógio; as outras cartas somem do telhado depois de lidas
    const q = queixaDe(c, m.id);
    if (q) { const p = pressa(q), fim = vencida(q); return { figura: 'envelope', chama: !fim && p === 'aperta' ? 0.6 : 0, cor: fim || p === 'aperta' ? '#ffb3a5' : p === 'corre' ? '#ffd23c' : '#fff8e7', texto: fim ? 'greve' : emRelogio(q.resta!) }; }
    if (c.cartas.some((k) => k.de === m.id && !k.lida)) return { figura: 'envelope', chama: 0 };
    if (quebradosDaCasa(x.predio).length) return { figura: 'aviso', chama: this.passo === 'comodo' && this.ocioso > PACIENCIA && !this.ficha ? 1 : 0, cor: '#ffb3a5' };
    if (m.greve) return { figura: 'greve', chama: 0 };
    if (m.filhote && c.relogio - m.filhote.nasceu >= FILHOTE.cresce) return { figura: 'mala', chama: 0, cor: '#c9f0c4' };
    return clima(m) === 'festa' ? { figura: 'festa', chama: 0, cor: '#c9f0c4' } : null;
  }
  private aoAlcance(c: Cidade, casa: Endereco, x: Erguido): boolean { return alcanceDoMecanico(c, casa).some((y) => mesmo(y, x)); }
  /** Balões por cima das coisas: martelo no que quebrou, sucata na caçamba cheia e no monte que o vigia achou. */
  private avisar(dt: number): void {
    const c = this.cidade, vivos: CenaCidade['avisam'] = new Map(), k = this.recuo, chama = (p: Passo) => (this.passo === p && this.ocioso > PACIENCIA && !this.ficha ? 1 : 0);
    if (c && this.m.anim !== 'coro') {
      const cv = this.convite; if (cv) vivos.set('convite', { ...cv, figura: 'palco', chama: 1, cor: '#ffd23c' });
      for (const x of this.daqui(c)) {
        const i = indice(x), v = this.obras[i], q = x.predio; if (cv && this.rua.convite?.lote === i) continue;
        if (v && !v.montando && abriga(q)) { const b = this.daCasa(x, c); if (b) { const o = noLote(i, 'casa'); vivos.set(`c${i}`, { x: o.x, y: this.topoDe(i, q) + 0.06, z: o.z, onde: x, ...b }); } if (b) continue; }
        if (!v || v.montando || (!q.quebrado && !(q.tipo === 'mineradora' && q.guardado >= cacamba(q.nivel) - 0.5))) continue;
        const o = noLote(i, 'casa'); vivos.set(`c${i}`, { x: o.x, y: this.topoDe(i, q), z: o.z, figura: q.quebrado ? 'martelo' : 'sucata', chama: chama(q.quebrado ? 'remendar' : 'esvaziar') });
      }
      // os outros bairros avisam do mesmo jeito. De muito longe só ficam as cartas e a greve, para a cidade não virar uma nuvem de balões
      if (!this.ensaio) for (const x of predios(c)) {
        if (x.area === c.aberta || !abriga(x.predio)) continue; const b = this.daCasa(x, c); if (!b || (k > LONGE.longe && b.figura !== 'envelope' && b.figura !== 'greve')) continue;
        const i = indice(x), e = noLote(i, 'casa'), q = lugarDaCaixa(x.area), u = this.m.palco.origem; vivos.set(`${x.area}${i}`, { x: e.x + q.x - u.x, y: this.topoDe(i, x.predio) + 0.06, z: e.z + q.z - u.z, onde: x, ...b });
      }
      for (const x of c.quintal.montinhos) if (x.oculto || (x.avistado && x.area === c.aberta)) { const o = this.lugarDo(x); vivos.set(`m${x.id}`, { x: o.x, y: o.y + 0.36, z: o.z, figura: 'sucata', chama: chama('catar') }); }
    }
    const grande = this.recuo > LONGE.longe ? 62 : 46; this.avisam = vivos;
    for (const [k, v] of vivos) { let b = this.avisos.get(k); if (!b) { b = new Balao(0.42, 46); this.avisos.set(k, b); this.raiz.add(b.sprite); } b.minimo = v.figura === 'envelope' ? Math.max(v.texto ? 60 : 52, grande) : 46; b.mostrar(v.figura, v.cor ?? (v.chama ? '#ffd23c' : '#fff8e7'), v.texto); b.avancar(dt, v.x, v.y, v.z, v.chama); }
    for (const [k, b] of this.avisos) if (!vivos.has(k)) { const s = b.sprite.position; b.mostrar(null); b.avancar(dt, s.x, s.y, s.z); if (!b.sprite.visible) { this.raiz.remove(b.sprite); b.largar(); this.avisos.delete(k); } }
  }

  /** Os balões que estão na tela, com a casa de cada um. */
  private avisam = new Map<string, { x: number; y: number; z: number; figura: NomeDaFigura; chama: number; cor?: string; texto?: string; onde?: Endereco }>();
  private tocado: Endereco | null = null;
  /** O aviso embaixo do dedo. A carta ganha de tudo o que estiver junto; nos outros bairros, qualquer aviso vale. */
  private avisoEm(px: number, py: number): boolean {
    this.tocado = null; if (this.ficha?.tipo === 'morar') return false; let menos = Infinity;
    for (const [k, v] of this.avisam) {
      const b = this.avisos.get(k), carta = v.figura === 'envelope'; if (!v.onde || !b || (!carta && v.onde.area === this.cidade?.aberta)) continue;
      const [x, y] = this.m.naTela(P.set(v.x, v.y, v.z)), w = Math.max(44, b.largura) / 2 + 3, h = Math.max(44, b.largura * 1.15) + 4, d = Math.hypot(x - px, y - h / 2 - py) - (carta ? 1e3 : 0);
      if (Math.abs(x - px) < w && py < y + 5 && py > y - h && d < menos) { menos = d; this.tocado = v.onde; }
    }
    return !!this.tocado;
  }
  private abrirAviso(): void {
    const { m } = this, x = this.tocado, c = this.cidade; if (!x || !c) return; const p = c.areas[x.area]?.[x.lote], k = c.cartas.filter((q) => q.de === p?.morador && (q.resta !== null || !q.lida)).sort((a, b) => Number(b.resta !== null) - Number(a.resta !== null))[0];
    if (k) { m.dizer('papelCai', { vol: 0.8 }); m.abrirFicha({ tipo: 'carta', id: k.id }); return; }
    this.irPara(x.area); m.abrirFicha({ tipo: 'predio', onde: x });
  }

  // ---------- a caixa chega ----------
  get estreando(): boolean { return this.estreia >= 0 || this.vaiEnsinar; }
  /** Chamado quando a cidade nasce: a caixa cai do céu e o monte se espalha. Devolve quanto dura. */
  estrear(): number { this.estreia = 0; this.monte.encher(0, true); this.bairros.batizar(''); return 3.6; }
  private abrirCaixa(dt: number): void {
    const antes = this.estreia, t = (this.estreia += dt), { m, monte } = this, passou = (x: number) => antes < x && t >= x, g = this.maquete.grupo;
    const cai = Math.min(1, t / 0.55), v = t - 0.55, k = v > 0 ? Math.exp(-v * 5) * Math.cos(v * 21) : 0;
    this.monte.raiz.visible = t > 1.3; this.placas.forEach((p, i) => { p.raiz.visible = t > 2.9 && !this.obras[i]; }); this.prefeitura.raiz.visible = t > 0.55; this.terrenos.grupo.visible = t > 0.55; if (t > 3.6) this.terrenos.grupo.visible = true;
    g.position.y = 7 * (1 - cai * cai); g.scale.set(1 + 0.05 * k, 1 - 0.16 * k, 1 + 0.05 * k); g.rotation.y = 0.5 * (1 - cai);
    if (passou(0.55)) { m.dizer('caixaCai'); m.palco.tremer(1.6); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.sopros.soltar('poeira', P.set(2 * Math.cos(a), 0.06, 2.3 * Math.sin(a)), D.set(Math.cos(a), 0.5, Math.sin(a)), 1.4); } }
    if (t > 1.3 && t < 2.5) { this.chove -= dt; if (this.chove < 0) { this.chove = 0.05; monte.lancar(sorte(['tampinha', 'botao', 'dado', 'lata', 'roda', 'carretel', 'mola', 'bloco', 'meia'] as const), P.set(MONTE_EM.x + 0.5 * (CH() - 0.5), 1.9 + 0.4 * CH(), MONTE_EM.z + 0.4 * (CH() - 0.5)), 0.25); } }
    if (passou(1.35)) { m.dizer('cavar'); monte.encher((this.cidade?.monte.punhados ?? MONTE.comeco) / MONTE.cabe); }
    if (passou(1.8)) m.dizer('cavar', { tom: -2 });
    if (passou(2.9)) this.placas.slice(0, 6).forEach((p, i) => { p.pular(); m.dizer('toco', { vol: 0.5, tom: i }, i * 0.07); });
    if (t > 3.6) { this.estreia = -1; g.position.y = 0; g.scale.set(1, 1, 1); g.rotation.y = 0; }
  }
  private chove = 0;
  /** Quem tem cachorro ou galinha de alarme sabe cinco segundos antes. */
  private anunciar(v: Visita, c: Cidade): void { this.quintais.parar();
    const { m } = this; this.vindo = { v, t: v.aviso ? 5 : 0 }; if (!v.aviso) return;
    const x = v.aviso.onde ? c.areas[v.aviso.onde.area]?.[v.aviso.onde.lote] : null;
    if (v.aviso.que === 'cachorro' && x?.morador != null) { this.bichos.avisar(x.morador, -1); m.recado('O cachorro ouviu a Snow chegando. Cinco segundos!', 'aviso'); } else { m.dizer('alarmada'); if (v.aviso.onde) this.obras[indice(v.aviso.onde)]?.balancar(); m.recado('A galinha de alarme disparou: a Snow vem aí!', 'alarme'); }
  }
  /** A cúpula do escudo acende quando liga e racha quando acaba. No resto do tempo ninguém a vê. */
  private brilhoDoEscudo(dt: number, c: Cidade | null): void {
    if (c && !this.ensaio) { const tem = protegida(c); if (this.tinhaEscudo && !tem) { this.brilho = 0; this.m.dizer('escudoRacha'); this.m.recado('O escudo acabou. A Snow já sabe.', 'aviso'); this.cupula.material.color.set('#ff8f7a'); } else if (tem && !this.tinhaEscudo) this.brilho = 0; if (tem) this.cupula.material.color.set('#7fd0ff'); this.tinhaEscudo = tem; void escudoResta; }
    this.brilho += dt; const u = this.brilho / 1.7; this.cupula.visible = u < 1; if (u < 1) { this.cupula.material.opacity = 0.42 * Math.sin(Math.PI * Math.min(1, u)); const k = 0.9 + 0.12 * Math.min(1, u * 3); this.cupula.scale.set(3.5 * k, 2.4 * k, 4.1 * k); }
  }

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
    if (c?.pausada && !this.ensaio) { palco.passo.x = palco.passo.z = 0; return; }
    this.ocioso += dt; if (c) { this.guardarVista(dt, c); this.seguirOMapa(dt, c); }
    const tela = palco.ren?.domElement?.clientHeight || 874; lente.k = (2 * Math.tan((palco.camera.fov * Math.PI) / 360)) / tela; lente.olho.copy(palco.camera.position);
    for (const x of [...this.agenda]) if ((x.falta -= dt) <= 0) { const i = this.agenda.indexOf(x); if (i >= 0) { this.agenda.splice(i, 1); x.faz(); } }
    if (this.estreia >= 0) this.abrirCaixa(dt);
    this.prefeitura.longe = palco.sombraParada = this.recuo > LONGE.longe;
    this.bairros.avancar(dt, t, this.recuo, palco.camera.position, (d) => lente.k * d, this.noCaminho); this.terrenos.avancar(dt); this.prefeitura.avancar(dt, this.passo === 'prefeitura' && this.ocioso > PACIENCIA && !this.ficha ? 1 : 0); this.brilhoDoEscudo(dt, c); this.bancada.avancar(dt, t, (this.passo === 'oficina' || this.passo === 'fabricar') && !this.ficha ? 1 : 0);
    this.viver(dt, c);
    const chama = this.passo === 'construir' && !this.ensaio ? 1 : 0;
    this.placas.forEach((p, i) => { if (p.raiz.visible) p.avancar(dt, chama * Math.max(0, Math.sin(t * 5 - i * 0.6))); });
    m.vidro.noMundo(0, 0.12, palco.distancia * 0.56, this.vitrine);
    this.monte.avancar(dt, this.vitrine);
    if (c) { this.oficio.avancar(dt, livre && !this.ensaio, c); this.aRua(dt, c, livre); }
    const rua = livre && !this.ensaio && !this.visita.passando && !this.vindo;
    this.eventos.avancar(dt, rua && !this.rua.ocupada && !this.ficha); this.rua.avancar(dt, rua && !this.eventos.ocupado && !this.eventos.pendente, c); this.bichos.avancar(dt, rua && !this.rua.ocupada && !this.eventos.ocupado, c);
    this.quintais.avancar(dt, c, rua && this.recuo < LONGE.meio);
    elenco.caseiros = !!this.ensaio; elenco.avancar(dt, t, anim); this.rua.fechar(); this.quintais.fechar(); this.eventos.fechar(); this.bichos.fechar(); this.oficio.fechar(); this.expor(dt, c); if (c) this.seguirARua(dt);
    if (c) {
      const q = achar(c, 'quartel')?.predio, falta = c.ronda - (this.ronda += q && !this.ensaio ? dt * 1000 * forca(q) : 0);
      this.ronda += Math.abs(falta) > 1500 ? falta : falta * (1 - Math.exp(-2 * dt));
      this.tropa.avancar(dt, rondas(c, this.ronda), !!this.ensaio);
      for (const [i, v] of this.obras.entries()) if (v instanceof Mineradora && m.sucata.naPilha(`c${i}`)) m.sucata.pilha(`c${i}`, v.cacamba(P), m.sucata.naPilha(`c${i}`), 0.46);
      if (livre) this.lembrar(dt, c);
    }
    // a Snow só passa quando a calçada está livre
    const passeio = elenco.trambolho.fase;
    if (livre && c && !this.ensaio && !this.ficha && !this.visita.passando && !this.vindo && snowPronta(c) && c.catada > 0 && !this.rua.ocupada && !this.eventos.ocupado && (passeio === 'fora' || passeio === 'parado') && m.snow.pronta) { const v = m.partida!.snowChega(); if (v) this.anunciar(v, c); }
    if (this.vindo && !this.visita.passando && (this.vindo.t -= dt) <= 0) { if (this.visita.comecar(this.vindo.v)) { m.dizer('latido', { vol: 0.5 }); this.olhar(null); this.enquadrar(false); this.ocioso = 0; } else this.vindo = null; }
    this.robozinhos.grupo.visible = !this.ensaio; if (!this.ensaio) this.robozinhos.avancar(dt, this.recuo < LONGE.longe, this.recuo < LONGE.meio, this.visita.passando || !!this.vindo, livre);
    this.postos.perto.visible = !this.ensaio; this.postos.avancar(dt, this.visita.comTropa, livre && !this.ensaio);
    if (this.visita.passando) { this.visita.avancar(dt); if (this.visita.dePerto !== this.pertinho && !this.foco) { this.pertinho = this.visita.dePerto; if (this.visita.passando) this.enquadrar(false); } if (!this.visita.passando && !this.foco) this.enquadrar(false); elenco.chamarAtencao(P.copy(m.snow.raiz.position).setY(0.8), 9); }
    this.apontar(dt); this.avisar(dt);
    palco.passo.x = palco.passo.z = 0;
    m.quintal.animar(dt, t, false);
  }
}
const CH = sorteio(5);
