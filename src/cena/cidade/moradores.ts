// Quem mora, espera ou passa pela cidade. As regras dizem onde cada um deve estar; aqui eles vão até lá, e vivem no caminho.
import * as THREE from 'three';
import { fazer } from '../../bonecos/boneco';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import { Figura } from '../../bonecos/novos/figura';
import { ehNovo } from '../../bonecos/novos/partes';
import { aberto, encarar, levar, mao } from '../../bonecos/palhaco/gestos';
import { DURACAO_PALHACO, Palhaco, maoNaBorda, type AnimPalhaco, type Contexto } from '../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../bonecos/palhaco/rosto';
import { DURACAO_ROBO, Robo, type AnimRobo, type CtxRobo } from '../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../bonecos/robo/rosto';
import { Roupa, type Corpo } from '../../bonecos/roupas';
import { DURACAO_URSO, Urso, type AnimUrso, type CtxUrso } from '../../bonecos/urso/modelo';
import { CARAS_URSO } from '../../bonecos/urso/rosto';
import { TAU, aproximar, janela, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { grupo } from '../../nucleo/pecas';
import type { NomeDaFigura } from '../../nucleo/figuras';
import { moradias, moradorDe, type Boneco, type Cidade } from '../../regras/cidade';
import { ESTRAGOS, TIPOS, type Estrago, type Tipo } from '../../regras/conteudo';
import { faltaConsertar } from '../../regras/oficina';
import { planejarFala } from '../../som/fala';
import { receita, type NomeSom } from '../../som/receitas';
import { bravoPalhaco, bravoRobo, bravoUrso, deCostas } from '../batepe';
import { CORO as R } from '../coro';
import { ALTURA, ENCOSTA, NA_CIDADE as TAMANHO, PISA, POUSO, SOZINHO, VOZES } from '../gente';
import { Turma } from '../multidao';
import type { Anim, Mundo } from '../mundo';
import { Caminhada, Rota, andarNovo, andarPalhaco, andarRobo, andarUrso, type Ponto } from './andar';
import { Balao } from './baloes';
import { VOLTA, jeito, proseia } from './jeitos';
import { cartazDeCasa, mala } from './mala';
import { BANCO_ALTO } from './oficina';
import { CALCADA_DE_ESPERA, ESQUINA, FILA, LOTES, VAGA, frente, caminho, chaoEm, indice, noLote, passeios } from './planta';
import { andaAssim } from '../teatro/rua';
import { Trambolho } from './trambolho';

export { ALTURA, TAMANHO };
const LOTACAO = 18, FRENTE = -Math.PI / 2;
const deTodos = <T>(f: (t: Tipo) => T): Record<Tipo, T> => Object.fromEntries(TIPOS.map((t) => [t, f(t)])) as Record<Tipo, T>, so = <T>(t: Tipo, m: Partial<Record<Tipo, T>>, resto: T): T => m[t] ?? resto;
/** Três têm animações próprias; os novos dão voltas no jeito deles (jeitos.ts). */
const VIDA = deTodos<readonly string[]>((t) => so(t, { robo: ['parado', 'festa', 'parado', 'reclamando'], urso: ['parado', 'parado', 'reclamando', 'parado'], palhaco: ['parado', 'guardado', 'surpresa', 'parado', 'reclamando'] }, ['jeito']));
const NEUTRO = deTodos((t) => so(t, { robo: 'montagem', urso: 'costura', palhaco: 'solto' }, 'neutro'));
const DURA = deTodos<Record<string, number>>((t) => (ehNovo(t) ? { jeito: VOLTA[t] } : so<Record<string, number>>(t, { robo: DURACAO_ROBO, urso: DURACAO_URSO, palhaco: DURACAO_PALHACO }, {})));
const TOQUE = deTodos<[NomeSom, readonly NomeSom[]]>((t) => so<[NomeSom, readonly NomeSom[]]>(t, { robo: ['lata', ['bipSusto', 'bipDuvida', 'bipOi', 'bipDesculpa']], urso: ['fuic', ['urRisada', 'urHum', 'urUe', 'urAcordou']], palhaco: ['boing', ['opa', 'ai', 'risadinha', 'ue', 'risada']] }, [ENCOSTA[t], [...VOZES[t].susto, ...VOZES[t].oi, ...VOZES[t].feliz]]));

export type Papel = 'mora' | 'fila' | 'espera' | 'maquina' | 'sai' | 'filhote';
/** O filhote é um ator como os outros, com o número do pai ou da mãe ao contrário. */
export const numeroDoFilhote = (dono: number): number => -dono;
const PEQUENO = 0.56, CABECAO = 1.42;
/** `vaga` é o número do lote para quem mora e o da fila para os outros. Negativa: o lugar no banco da oficina. */
interface Destino { papel: Papel; vaga: number; quem: Boneco; estragos: Estrago[]; servico: number | null }
const NOVO = (a: Ator): number => (a.papel === 'filhote' ? PEQUENO : 1);
export interface Ator {
  tipo: Tipo; b: Corpo; roupa: Roupa; quem: Boneco; papel: Papel; vaga: number; estragos: Estrago[]; servico: number | null;
  x: number; z: number; giro: number; gira: number;
  anda: Caminhada | null; espera: number; aoChegar: (() => void) | null;
  ato: number; t: number; vez: number;
  /** Tempo desde o começo do pulo. Negativo: ainda vai pular. */
  pulo: number; forca: number; soou: boolean; alegre: boolean;
  /** Pelo ar: saindo do monte ou subindo num telhado. */
  voo: { de: THREE.Vector3; t: number; dura: number; alto: number; para?: Posto } | null;
  /** Conversa com um vizinho. O dono da casa é quem fala primeiro. */
  papo: { com: Ator; t: number; fala: boolean; visita: boolean } | null;
  /** Para onde olha quando algo chama atenção, e há quanto tempo. */
  olha: number; vendo: THREE.Vector3; atraso: number; estreia: number;
  balao: Balao; mala: THREE.Object3D | null;
  /** Uma cena da rua (pirraça, briga, abraço) tomou conta dele: é ela quem dá a pose. */
  atua?: ((g: G.Gesto, dt: number) => void) | null;
  /** Onde ele fica enquanto não está em casa: na rua com uma carta, na obra de alguém, no telhado. */
  posto?: Posto | null; naPose?: ((g: G.Gesto, dt: number) => void) | null;
  /** Quanto a pose o afastou do lugar, para o dedo achar o corpo onde ele está. */
  dx?: number; dz?: number; dg?: number;
  /** Na boca da Snow: o ponto do mundo de onde ele balança. */
  boca?: THREE.Vector3 | null;
  /** Está numa cena que não pode ser interrompida por mudança nenhuma: a despedida, a posse, a festa. */
  preso?: boolean;
  /** No meio de uma cena do próprio quintal: ninguém o chama para outra coisa. */
  ocupado?: boolean;
  /** Passeando: quanto tempo ainda fica parado olhando a vista. */
  fora?: number | null;
  /** O que o balão dele pede, além do conserto e da casa. */
  pede?: NomeDaFigura | null;
}
export interface Posto extends Ponto { giro: number; y?: number }
/** O que a pose precisa saber neste quadro. */
interface Agora { t: number; anda: Caminhada['passo'] | null; coro: number; vira: number; ergue: number; amassa: number; voa: number; olha: number; papo: number }

const P = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), EU = new THREE.Euler();
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** De perfil para `lado`, com o rosto um pouco virado para o jogador. */
const perfil = (lado: number): number => (lado > 0 ? -0.5 : -Math.PI + 0.5);
const volta = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Elenco {
  readonly grupo = grupo();
  readonly trambolho: Trambolho;
  readonly gente: Ator[] = [];
  private turmas: Partial<Record<Tipo, Turma>> = {};
  private livres = deTodos<{ b: Corpo; roupa: Roupa }[]>(() => []);
  private proximaFala = 3; private proximaVisita = 9;
  /** Quem está debaixo da lupa não sai do lugar. */
  parado: Ator | null = null;
  /** Avisa a cena de cada chegada: é a hora das estrelas, do aluguel e da mala. */
  aoChegar: (a: Ator) => void = () => {};

  constructor(private readonly m: Mundo) { this.trambolho = new Trambolho(m); this.grupo.add(this.trambolho.grupo); }

  // ---------- bonecos ----------
  private fabricar(tipo: Tipo): { b: Corpo; roupa: Roupa } | null {
    let t = this.turmas[tipo];
    if (t && t.tamanho >= LOTACAO) return null;
    const env = this.m.reflexo, b = fazerCorpo(tipo, env, true), roupa = new Roupa(b, tipo, true);
    b.escala = TAMANHO[tipo];
    if (!t) { const grandes = ['corpo', 'cabeca', 'barriga', 'caixa', 'tampa', 'pe', 'sapato', 'orelha', 'touca']; t = this.turmas[tipo] = new Turma(b.raiz, LOTACAO, (p) => ehNovo(tipo) || grandes.includes(p), 'tinta'); this.grupo.add(t.grupo); }
    t.entrar(b.raiz);
    b.raiz.visible = false;
    if (!(b instanceof Palhaco)) b.soprar = (s, ponto, dir, forca) => { if (s !== 'poeira') this.m.sopros.soltar(s, ponto, dir, (forca ?? 1) * 0.8); };
    return { b, roupa };
  }
  /** De quem vale a pena ter um reserva: os três primeiros e quem a cidade já conhece. */
  precisa: readonly Tipo[] = ['urso', 'palhaco', 'robo'];
  /** Deixa um reserva de cada tipo pronto, para o próximo não travar a tela ao aparecer. Devolve falso quando não há o que fazer. */
  adiantar(): boolean {
    for (const t of this.precisa) if (!this.livres[t].length && (this.turmas[t]?.tamanho ?? 0) < LOTACAO) { const n = this.fabricar(t); if (n) { this.livres[t].push(n); this.turmas[t]!.atualizar(); return true; } }
    return false;
  }

  // ---------- quem deve estar onde ----------
  /** Há casa vazia na cidade? Sem nenhuma, quem espera ergue um cartaz. */
  private haCasa = false;
  /** Compara a caixa aberta com quem está em cena. `ja` põe todos no lugar sem caminhada; `de` é de onde os novos saltam. */
  sincronizar(c: Cidade, ja = false, de?: THREE.Vector3): void {
    const querem = new Map<number, Destino>();
    this.haCasa = moradias(c).some((x) => x.predio.morador === null && !x.predio.vago);
    // a oficina só tem gente em cena quando o pátio é o da caixa da tela; dos outros bairros, ela se vê de longe
    if (frente.patio) c.oficina.filter((s) => s.origem !== 'maquina').forEach((s, i) => querem.set(s.quem.id, { papel: 'fila', vaga: i, quem: s.quem, estragos: faltaConsertar(s), servico: s.id }));
    if (frente.patio) c.esperando.slice(0, CALCADA_DE_ESPERA.length).forEach((b, i) => querem.set(b.id, { papel: 'espera', vaga: -1 - i, quem: b, estragos: [], servico: null }));
    for (const x of moradias(c)) {
      const m = x.area === c.aberta ? moradorDe(c, x.predio) : undefined; if (!m || querem.has(m.id)) continue;
      if (m.levado === null) querem.set(m.id, { papel: 'mora', vaga: indice(x), quem: m, estragos: [], servico: null });
      if (m.filhote) querem.set(numeroDoFilhote(m.id), { papel: 'filhote', vaga: indice(x), quem: { ...m, id: numeroDoFilhote(m.id), nome: m.filhote.nome, tom: m.tom + 7 }, estragos: [], servico: null });
    }
    const mq = frente.patio ? c.maquina : null, sm = mq && c.oficina.find((s) => s.origem === 'maquina');
    if (mq) querem.set(mq.quem.id, { papel: 'maquina', vaga: 0, quem: mq.quem, estragos: sm ? faltaConsertar(sm) : [], servico: sm?.id ?? null });
    this.trambolho.maquina = mq;
    for (const a of [...this.gente]) {
      const d = querem.get(a.quem.id);
      // na boca da Snow, ou no meio da própria despedida: a cena é que o leva embora
      if (a.preso && !ja) { querem.delete(a.quem.id); continue; }
      if (!d && a.boca && !ja) continue;
      if (!d) this.despedir(a, ja);
      // mesmo número em outro corpo: é um brinquedo de outra cidade
      else if (d.quem.tipo !== a.tipo) this.liberar(a);
      else { querem.delete(a.quem.id); this.mudar(a, d, ja); }
    }
    for (const d of querem.values()) this.estrear(d, ja, de);
  }
  esvaziar(): void { for (const a of [...this.gente]) this.liberar(a); this.trambolho.maquina = null; }
  ator(id: number): Ator | undefined { return this.gente.find((a) => a.quem.id === id); }

  private lugar(papel: Papel, vaga: number): Ponto & { giro: number } {
    if (papel === 'fila') return { ...FILA[Math.min(vaga, FILA.length - 1)], giro: FRENTE };
    if (papel === 'maquina') return VAGA;
    if (vaga < 0) return { ...CALCADA_DE_ESPERA[Math.min(-1 - vaga, CALCADA_DE_ESPERA.length - 1)], giro: FRENTE };
    return { ...noLote(vaga, papel === 'filhote' ? 'cria' : 'frente'), giro: FRENTE - 0.3 * LOTES[vaga].lado };
  }
  private vestir(a: Ator): void { a.roupa.vestir(a.quem, a.estragos.includes('desbotado') ? 'tudo' : []); a.roupa.estragar(a.estragos); }
  private estrear(d: Destino, ja: boolean, de?: THREE.Vector3): void {
    const tipo = d.quem.tipo, q = this.livres[tipo].pop() ?? this.fabricar(tipo);
    if (!q) return;
    const l = this.lugar(d.papel, d.vaga), i = d.quem.id;
    const a: Ator = {
      tipo, ...q, ...d, x: l.x, z: l.z, giro: l.giro, gira: l.giro, anda: null, espera: 0, aoChegar: null, ato: (Math.abs(i) * 5) % VIDA[tipo].length, t: ((Math.abs(i) * 0.618) % 1) * 6, vez: Math.abs(i), pulo: 99, forca: 1, soou: true, alegre: false, voo: null, papo: null, olha: 99, vendo: new THREE.Vector3(), atraso: 0, estreia: 0,
      balao: new Balao(), mala: null,
    };
    this.gente.push(a); this.grupo.add(a.balao.sprite);
    a.b.escala = TAMANHO[tipo] * NOVO(a); a.b.reiniciar(); a.b.raiz.visible = true; this.vestir(a); this.arrumar(a);
    if (!ja && de) a.voo = { de: de.clone(), t: 0, dura: 0.78, alto: 1.25 };
    else if (!ja) this.pular(a, 0, 1);
  }
  private mudar(a: Ator, d: Destino, ja: boolean): void {
    const andou = a.papel !== d.papel || a.vaga !== d.vaga, antes = a.estragos.join();
    Object.assign(a, d);
    if (andou) { a.posto = a.naPose = a.fora = null; }
    if (a.papel === 'espera') this.arrumar(a);
    if (antes !== d.estragos.join() || ja) this.vestir(a);
    if (!andou && !ja) return;
    const l = this.lugar(a.papel, a.vaga);
    // já no lugar: quem estava de mudança chegou, e a mala foi para dentro
    if (ja) { Object.assign(a, { x: l.x, z: l.z, giro: l.giro, gira: l.giro, anda: null, voo: null, papo: null, aoChegar: null, atua: null, posto: null, naPose: null, fora: null, dx: 0, dz: 0 }); if (a.papel === 'mora') this.largarMala(a); this.arrumar(a); return; }
    if (a.papel === 'maquina') return;
    this.arrumar(a);
    this.irPara(a, l, 1.25, () => { a.gira = l.giro; this.aoChegar(a); });
  }
  /** Mala na mão de quem espera casa ou está de mudança. */
  private arrumar(a: Ator): void {
    const leva = a.papel === 'espera' || (a.papel === 'mora' && !!a.mala);
    if (leva && !a.mala) { a.mala = mala(a.quem.id); this.grupo.add(a.mala); }
    // sem lote vago, o pedido vai no cartaz, que brota da mala quando ele chega
    const pede = a.papel === 'espera' && !this.haCasa;
    if (a.mala && pede !== a.mala.children.length > 0) { if (pede) { const x = cartazDeCasa(); x.scale.setScalar(0.001); a.mala.add(x); } else a.mala.clear(); }
    if (!leva) this.largarMala(a);
  }
  largarMala(a: Ator): void { if (a.mala) this.grupo.remove(a.mala); a.mala = null; }
  private despedir(a: Ator, ja: boolean): void {
    if (ja || a.papel === 'maquina') { this.liberar(a); return; }
    if (a.papel === 'sai') return;
    a.papel = 'sai'; a.estragos = []; a.servico = null; this.vestir(a);
    this.comemorar(a);
    a.anda = new Caminhada(new Rota(caminho(a, ESQUINA)), a.tipo, a.b.escala, 1.15);
    a.espera = 1.1; a.aoChegar = () => this.liberar(a);
  }
  /** Sai de cena sem caminhada: a Snow já o levou para longe. */
  sumir(a: Ator): void { this.liberar(a); }
  /** Volta pela calçada, enlameado e com uma história para contar. */
  voltarDeLonge(id: number): void { const a = this.ator(id); if (!a || a.papel !== 'mora') return; Object.assign(a, { x: -ESQUINA.x, z: ESQUINA.z, anda: null, voo: null, posto: null, atua: null }); a.roupa.estragar(['sujo']); this.levar(a, this.lugarDe(a), 'bravo', () => { a.gira = this.lugarDe(a).giro; a.t = 0; setTimeout(() => { if (this.gente.includes(a)) this.vestir(a); }, 20000); }, 0.9); }
  private liberar(a: Ator): void {
    const i = this.gente.indexOf(a);
    if (i < 0) return;
    this.gente.splice(i, 1);
    if (a.papo) this.encerrar(a);
    a.atua = a.posto = a.naPose = a.boca = null; a.preso = a.ocupado = false;
    if (this.parado === a) this.parado = null;
    this.largarMala(a); this.grupo.remove(a.balao.sprite);
    a.b.raiz.visible = false; if ('solta' in a.b) a.b.solta.cabeca = null;
    this.livres[a.tipo].push({ b: a.b, roupa: a.roupa });
  }

  // ---------- caminhos ----------
  private irPara(a: Ator, para: Ponto, pressa = 1, aoChegar: (() => void) | null = null): void {
    const l = this.noAlto(a) ? null : caminho(a, para);
    if (a.papo) this.encerrar(a);
    a.espera = 0; a.aoChegar = aoChegar; a.fora = null; a.dx = a.dz = 0;
    if (l) { a.anda = new Caminhada(new Rota(l), a.tipo, a.b.escala, pressa); return; }
    // de cima de um telhado não há rua: desce de um pulo
    this.saltar(a, { ...para, giro: 'giro' in para ? (para.giro as number) : FRENTE });
  }
  private noAlto(a: Ator): boolean { return a.b.raiz.position.y > chaoEm(a) + 0.3; }
  private saltar(a: Ator, para: Posto): void {
    a.anda = null; a.atua = null; a.voo = { de: new THREE.Vector3(a.x, Math.max(chaoEm(a), this.noAlto(a) ? a.b.raiz.position.y : 0), a.z), t: 0, dura: 1.05, alto: para.y === undefined ? 2.1 : 1.1, para };
    this.dizer(a, 'boing', 0.8); this.m.sopros.soltar('poeira', P.set(a.x, chaoEm(a) + 0.02, a.z), D.set(0, 0.5, 1), 0.9);
  }
  private noLar(a: Ator): boolean { return a.papel === 'mora' && !a.anda && !a.papo && !a.voo && !a.atua && !a.posto && a.fora == null && !a.ocupado && a !== this.parado; }
  /** Pode largar o que está fazendo para entrar numa cena? Quem espera, está quebrado ou debaixo da lupa, não. */
  livre(a: Ator | undefined): boolean { return !!a && a.papel === 'mora' && !a.preso && !a.voo && !a.atua && !a.posto && !a.mala && !a.ocupado && !a.estragos.length && a !== this.parado; }
  /** O lugar dele agora: o posto, se tiver um, ou a porta de casa. */
  private lugarDe(a: Ator): Posto { return a.posto ?? this.lugar(a.papel, a.vaga); }
  /** Leva alguém a um ponto, no jeito de andar que a situação pede. */
  levar(a: Ator, para: Ponto, humor: 'sonso' | 'bravo' | 'feliz' | 'normal', aoChegar: () => void, pressa = 1.1): void {
    this.irPara(a, para, pressa, () => { a.atua = null; aoChegar(); });
    if (a.anda && humor !== 'normal') a.atua = (g) => { const q = a.anda?.passo; if (q) andaAssim(g, a.tipo, (q.n + q.u) * 0.58, humor); };
  }
  /** Anda por dentro do próprio lote, sem dar a volta pela rua. */
  andarPor(a: Ator, l: readonly Ponto[], aoChegar: () => void, pressa = 1.05): void { if (a.papo) this.encerrar(a); a.atua = null; a.espera = 0; a.fora = null; a.dx = a.dz = 0; a.aoChegar = aoChegar; a.anda = new Caminhada(new Rota([{ x: a.x, z: a.z }, ...l], 0.1), a.tipo, a.b.escala, pressa); }
  /** De volta para onde devia estar, de braços cruzados ou contente. */
  paraCasa(a: Ator, humor: 'bravo' | 'feliz' | 'normal' = 'normal'): void { const l = this.lugarDe(a); this.levar(a, l, humor, () => { a.gira = l.giro; }); }
  /** Dá um posto fora de casa, com a pose de quem está nele. Null manda voltar. */
  postar(a: Ator, posto: Posto | null, pose: Ator['naPose'] = null, humor: 'bravo' | 'feliz' | 'normal' = 'normal'): void {
    a.naPose = null; if (!posto && !a.posto) return;
    if (!posto && this.noAlto(a)) { a.posto = null; this.saltar(a, this.lugar(a.papel, a.vaga)); return; }
    a.posto = posto; const l = this.lugarDe(a), chega = () => { a.gira = l.giro; a.naPose = posto ? pose : null; };
    if (posto?.y !== undefined) { if (a.papo) this.encerrar(a); a.fora = null; a.aoChegar = chega; this.saltar(a, posto); } else this.levar(a, l, humor, chega);
  }
  /** Na demonstração do tutorial ninguém sai andando: o cartão fala de quem está na tela. */
  caseiros = false;
  /** De vez em quando alguém atravessa a rua para conversar. */
  private passear(dt: number): void {
    if (this.caseiros) return;
    this.brincar(dt);
    if ((this.proximaVisita -= dt) > 0) return;
    const casa = this.gente.filter((a) => this.noLar(a)), todos = this.gente.filter((a) => a.papel === 'mora').length, naRua = todos - casa.length;
    this.proximaVisita = (3 + 4 * Math.random()) * (todos > 5 ? 0.6 : 1);
    // sempre tem alguém na rua, e sempre tem alguém em casa: até um terço da cidade passeia de cada vez
    if (!casa.length || naRua >= Math.max(1, Math.round(todos * 0.36))) return;
    if (casa.length < 2 || Math.random() < 0.62) { this.sairAPasseio(sorte(casa)); return; }
    // de preferência alguém de perto
    const v = sorte(casa), perto = casa.filter((a) => a !== v).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z)).slice(0, 5);
    if (perto.length) this.visitar(v, sorte(perto));
  }
  /** Os pequenos não param: correm em volta do lote, pulam e voltam. */
  private brincar(dt: number): void {
    if ((this.proximaCorrida -= dt) > 0) return;
    this.proximaCorrida = 1.6 + 2.6 * Math.random();
    const l = this.gente.filter((a) => a.papel === 'filhote' && !a.anda && !a.voo && !a.atua && a !== this.parado); if (!l.length) return;
    const a = sorte(l), casa = this.lugar('filhote', a.vaga);
    if (Math.random() < 0.3) { this.comemorar(a); return; }
    const l0 = LOTES[a.vaga], q = { x: l0.x + 1.4 * (Math.random() - 0.5), z: l0.z + 0.5 + 0.28 * Math.random() };
    a.anda = new Caminhada(new Rota([{ x: a.x, z: a.z }, q, casa]), a.tipo, a.b.escala, 2.2); a.aoChegar = () => { a.gira = casa.giro; if (Math.random() < 0.5) this.dizer(a, sorte(VOZES[a.tipo].feliz), 0.35); };
  }
  private proximaCorrida = 2;
  /** Vai ao jardim, à calçada ou à esquina, olha a vista, faz o que costuma fazer e volta. */
  sairAPasseio(a: Ator): void {
    const l = passeios().filter((p) => !this.gente.some((o) => o !== a && Math.hypot(o.x - p.x, o.z - p.z) < 0.5));
    if (!l.length) return;
    const p = sorte(l), q = { x: p.x + 0.16 * (Math.random() - 0.5), z: p.z + 0.12 * (Math.random() - 0.5) };
    this.irPara(a, q, 1, () => { a.gira = FRENTE + 0.9 * (Math.random() - 0.5); a.fora = 4 + 5 * Math.random(); a.t = 0; if (Math.random() < 0.5) this.dizer(a, sorte(VOZES[a.tipo].feliz), 0.3); });
  }
  visitar(v: Ator, h: Ator): void {
    const l = LOTES[h.vaga], dono = this.lugar('mora', h.vaga);
    this.irPara(v, { x: dono.x - l.lado * 0.5, z: dono.z + 0.02 }, 1, () => {
      if (h.papel !== 'mora' || h.anda || h.papo || h === this.parado) { this.voltar(v); return; }
      v.gira = perfil(l.lado); h.gira = perfil(-l.lado);
      v.papo = { com: h, t: 0, fala: true, visita: true }; h.papo = { com: v, t: 0, fala: false, visita: false };
    });
  }
  private voltar(a: Ator, pressa = 1): void { const l = this.lugarDe(a); this.irPara(a, l, pressa, () => { a.gira = l.giro; }); }
  private encerrar(a: Ator): void {
    const o = a.papo?.com;
    a.papo = null;
    if (o?.papo) { const visita = o.papo.visita; o.papo = null; if (visita) this.voltar(o); else o.gira = this.lugarDe(o).giro; }
  }
  /** Quatro falas alternadas. Às vezes um dos dois é palhaço, e aí a conversa termina antes. */
  private conversar(a: Ator, dt: number): void {
    const p = a.papo!, antes = p.t;
    p.t += dt;
    const vez = Math.floor(p.t / 1.35), mudou = vez !== Math.floor(antes / 1.35) || antes === 0;
    p.fala = vez % 2 === (p.visita ? 0 : 1) && vez < 4;
    if (mudou && p.fala) this.dizer(a, sorte(VOZES[a.tipo].fala), 0.42, 0.05);
    if (!p.visita || p.t < 5.6) return;
    const o = p.com, bobo = a.tipo === 'palhaco' ? a : o.tipo === 'palhaco' ? o : null;
    if (bobo && Math.random() < 0.55) { const vitima = bobo === a ? o : a; bobo.ato = VIDA.palhaco.indexOf('surpresa'); bobo.t = 0; this.dizer(bobo, 'boing', 0.7); this.assustar(vitima, 0.18); this.encerrar(o); if (a === vitima) this.voltar(a, 1.7); else { this.voltar(a); a.espera = 1.6; } return; }
    this.encerrar(o); this.voltar(a);
  }

  // ---------- reações ----------
  dizer(a: Ator, nome: NomeSom, vol = 1, quando = 0, tom = 0): void {
    if (this.m.quieto) return;
    const n = a.quem.tom + tom, q = this.m.som?.tocar(nome, { vol, tom: n, quando }), { fala } = receita(nome);
    if (q && fala) a.b.falar(planejarFala(fala, q.variacao), quando, 2 ** (n / 12));
  }
  pular(a: Ator, atraso: number, forca: number, soa = false, alegre = false): void { Object.assign(a, { pulo: -atraso, forca, soou: !soa, alegre }); }
  /** A Snow chegou: quem estava na rua corre para casa. */
  recolherse(): void { for (const a of this.gente) if (a.papel === 'mora' && !a.atua && !a.posto && !a.voo && a !== this.parado && (a.fora != null || a.anda || a.papo)) { if (a.papo) this.encerrar(a); this.voltar(a, 2); } }
  /** Ela pegou alguém pela roupa. Null solta: ele cai em pé ali perto ou voa até a porta de casa. */
  naBocaDela(a: Ator, boca: THREE.Vector3 | null, pose: Ator['atua'] = null, salvo = false): void {
    if (boca) { if (a.papo) this.encerrar(a); Object.assign(a, { boca, atua: pose, anda: null, fora: null, aoChegar: null }); return; }
    if (!a.boca) return; const de = a.b.raiz.position.clone(), l = this.lugarDe(a), z = Math.min(2.95, a.z), x = limitar(a.x, -2.1, 2.1); a.boca = null; a.atua = null;
    const para: Posto = salvo ? l : { x, z, giro: FRENTE }; a.voo = { de, t: 0, dura: salvo ? 0.95 : 0.5, alto: salvo ? 1.6 : 0.25, para };
    a.aoChegar = () => { if (salvo) { a.gira = l.giro; this.comemorar(a, 0.2); } else this.paraCasa(a, 'bravo'); };
  }
  comemorar(a: Ator, atraso = 0): void { this.pular(a, atraso, 1.3, true, true); this.dizer(a, sorte(VOZES[a.tipo].feliz), 0.8, atraso + 0.05); }
  assustar(a: Ator, atraso = 0): void { this.pular(a, atraso, 0.9); this.dizer(a, sorte(VOZES[a.tipo].susto), 0.7, atraso); a.olha = -atraso; }
  /** Todos em volta olham para um ponto. */
  chamarAtencao(em: THREE.Vector3, raio: number, menos?: Ator): void { for (const a of this.gente) if (a !== menos && Math.hypot(a.x - em.x, a.z - em.z) < raio) { a.olha = -0.1 - 0.15 * Math.random(); a.vendo.copy(em); } }
  cutucar(a: Ator): void {
    const [bate, falas] = TOQUE[a.tipo];
    a.b.cutucar(a.tipo === 'urso' ? 'barriga' : 'corpo'); this.pular(a, 0, 0.9);
    this.dizer(a, bate, 0.9); this.dizer(a, sorte(falas), 0.95, 0.12);
    this.chamarAtencao(P.set(a.x, 0.45, a.z), 1.5, a);
  }
  /** Um tranco no chão que passa por todo mundo. */
  onda(x: number, z: number, forca = 1): void { for (const a of this.gente) if (a.papel !== 'maquina') this.pular(a, Math.hypot(a.x - x, a.z - z) / 4.2, 1.5 * forca, true, true); }
  comecarCoro(): void { for (const a of this.gente) { if (a.papo) this.encerrar(a); a.pulo = 99; a.atraso = 0.3 * Math.random(); } }

  // ---------- toque ----------
  /** Quem está debaixo do dedo. Com dois no mesmo ponto vale o da frente, e quem só passa andando perde para quem está parado: foi nele que o dedo mirou. */
  alvo(px: number, py: number): Ator | null {
    let melhor: Ator | null = null, frente = -Infinity;
    for (const a of this.gente) {
      if (!a.b.raiz.visible || a.voo) continue;
      const c = a.posto?.y !== undefined && !a.anda ? a.posto.y : chaoEm(a), ax = a.x + (a.dx ?? 0), az = a.z + (a.dz ?? 0), [x0, y0] = this.m.naTela(P.set(ax, c, az)), [x1, y1] = this.m.naTela(P.set(ax, c + ALTURA[a.tipo] * a.b.escala, az)), alto = Math.max(30, y0 - y1), topo = y0 - alto - (a.balao.aberto ? alto * 0.78 : 0), u = limitar((y0 - py) / alto, 0, 1), perto = y0 - (a.anda ? 1e4 : 0);
      if (Math.abs(px - misturar(x0, x1, u)) < Math.max(20, alto * 0.38) && py > topo - 4 && py < y0 + 10 && perto > frente) { frente = perto; melhor = a; }
    }
    return melhor;
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number, t: number, anim: Anim): void {
    const livre = anim === 'parado'; this.trambolho.cuidarDaCasa(dt);
    if (livre) {
      this.passear(dt);
      if ((this.proximaFala -= dt) < 0) { this.proximaFala = 3.5 + 5 * Math.random(); const l = this.gente.filter((a) => this.noLar(a)); if (l.length) { const a = sorte(l); this.dizer(a, sorte(SOZINHO[a.tipo]), 0.3); } }
    }
    for (const a of [...this.gente]) this.mover(a, dt, t, anim);
    for (const k in this.turmas) this.turmas[k as Tipo]!.atualizar();
  }
  private mover(a: Ator, dt: number, t: number, anim: Anim): void {
    const { b, tipo } = a, camera = this.m.palco.camera.position, coro = anim === 'coro', tonto = anim === 'tonto';
    let y = 0, chao = chaoEm(a), tomba = 0, passo: Caminhada['passo'] | null = null;
    a.estreia += dt; a.roupa.avancar(dt); if (a.papel === 'espera' && !a.anda && !a.voo) chao += BANCO_ALTO;
    if (a.papel === 'maquina' && !a.voo) { this.trambolho.mover(a, dt, anim); this.mostrarBalao(a, dt); return; }
    if (a.posto?.y !== undefined && !a.anda && !a.voo) chao = a.posto.y;
    if (a.fora != null && !a.anda && !a.voo && !a.papo && a !== this.parado && (a.fora -= dt) < 0) { a.fora = null; if (!a.atua && !a.posto) this.voltar(a); }
    if (a.boca) { a.x = a.boca.x; a.z = a.boca.z; chao = Math.max(chaoEm(a), a.boca.y - ALTURA[tipo] * b.escala * 0.86); a.giro = a.gira = FRENTE; }
    // no ar, saindo do monte
    if (a.voo) {
      const v = a.voo, u = limitar((v.t += dt) / v.dura, 0, 1), l = v.para ?? this.lugar(a.papel, a.vaga);
      a.x = misturar(v.de.x, l.x, u); a.z = misturar(v.de.z, l.z, u); y = v.alto * Math.sin(Math.PI * u); tomba = TAU * suave(u); a.giro = a.gira = l.giro;
      const pouso = v.para?.y ?? chaoEm(l); chao = misturar(v.de.y, pouso, u);
      if (u >= 1) { a.voo = null; a.estreia = 0; const f = a.aoChegar; a.aoChegar = null; f?.(); this.pular(a, -0.28, 0.6); this.dizer(a, POUSO[tipo], 1); this.dizer(a, sorte(VOZES[tipo].susto), 0.9, 0.16); this.m.sopros.soltar('poeira', P.set(a.x, pouso + 0.01, a.z), D.set(0, 0.4, 1), 0.9); this.m.sopros.soltar('estrela', P.set(a.x, pouso + 0.45, a.z), D.set(0, 1, 0.4), 0.7); }
    } else if (a.anda && !coro && !tonto) {
      if (a.espera > 0) a.espera -= dt;
      else {
        if (a.anda.avancar(dt)) this.dizer(a, PISA[tipo], 0.16);
        const l = a.anda.lugar; a.x = l.x; a.z = l.z; a.gira = l.giro; passo = a.anda.passo; chao = chaoEm(a);
        if (a.anda.chegou) { a.anda = null; const f = a.aoChegar; a.aoChegar = null; f?.(); }
      }
    } else if (a.papo && !coro && !tonto) this.conversar(a, dt);
    a.giro = volta(a.giro + volta(a.gira - a.giro) * aproximar(9, dt));
    // pulo e pouso
    const p = (a.pulo += dt), sobe = p > 0 && p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0, pousa = p >= 0.28 ? Math.exp(-(p - 0.28) * 9) * Math.cos((p - 0.28) * 24) : 0, prepara = p > -0.09 && p <= 0 ? 1 - Math.abs(p + 0.045) / 0.045 : 0;
    y += 0.24 * a.forca * sobe;
    if (!a.soou && p > 0.29) { a.soou = true; this.dizer(a, POUSO[tipo], 0.5); }
    // cada um segue a própria programação; quem está quebrado, esperando ou conversando fica na dele
    const quebrado = a.estragos[0], ocupado = !!passo || !!a.papo || !!a.voo || !!quebrado, lista = VIDA[tipo];
    if (!coro && !tonto) { a.t += dt; const d = DURA[tipo][lista[a.ato]]; if (!ocupado && a.t >= d) { a.t -= d; a.ato = (a.ato + 1) % lista.length; a.vez++; if (lista[a.ato] === 'surpresa') this.dizer(a, 'boing', 0.4); } }
    a.olha += dt;
    const u = t - a.atraso, vira = coro ? deCostas(t, a.atraso) : 0, k = coro ? suave(u / 0.25) * (1 - suave((t - R.fim + 0.5) / 0.4)) : 0;
    const q: Agora = { t: a.t, anda: passo, coro: coro ? u : -1, vira, ergue: a.alegre ? janela(p, -0.05, 0.6, 0.1) : 0, amassa: 1 - 0.2 * Math.max(a.forca, 0.8) * pousa * (p < 1 ? 1 : 0) - 0.12 * prepara, voa: a.voo ? 1 : 0, olha: janela(a.olha, 0, 1.2, 0.14), papo: a.papo ? 1 : 0 };
    const atual = coro || passo || a.papo || a.voo ? NEUTRO[tipo] : tonto ? 'tonto' : quebrado === 'emperrado' ? 'guardado' : quebrado === 'desmontado' ? NEUTRO[tipo] : quebrado || a.papel === 'espera' ? 'parado' : lista[a.ato];
    b.escala = TAMANHO[tipo] * NOVO(a); b.casa.x = a.x; b.casa.z = a.z; b.casa.giro = misturar(a.giro, volta(FRENTE - a.giro) + a.giro, k) + Math.PI * vira;
    if (coro) y += 0.2 * Math.sin(Math.PI * limitar((t - R.bate + 0.24) / 0.24, 0, 1));
    const e = { t: coro ? t : tonto ? Math.max(0, t - 0.3 * ((a.quem.id * 0.618) % 1)) : a.t, camera, outro: a.papo ? P.set(a.papo.com.x, chaoEm(a.papo.com) + ALTURA[a.papo.com.tipo] * a.papo.com.b.escala * 0.8, a.papo.com.z) : a.vendo };
    const pose = !a.voo && (a.boca || (!coro && !tonto)) ? (a.atua ?? (passo ? null : a.naPose)) : null;
    if (pose) { b.casa.giro = a.giro; if ('solta' in b) b.solta.cabeca = null; mover(b, dt, { t: a.t, camera, outro: a.vendo, pose: (g) => pose(g, dt) }); }
    else if (b instanceof Figura) { this.soltarCabeca(a, b, quebrado === 'desmontado'); mover(b, dt, { t: e.t, camera, outro: e.outro, pose: (g) => this.poseNova(a, g, q, t, tonto) }); }
    else if (b instanceof Robo) { this.soltarCabeca(a, b, quebrado === 'desmontado'); b.atualizar(dt, { ...e, anim: atual as AnimRobo, vez: a.vez, ajuste: (x) => this.poseRobo(a, x, q, t) }); }
    else if (b instanceof Urso) b.atualizar(dt, { ...e, anim: atual as AnimUrso, vez: a.vez, ajuste: (x) => this.poseUrso(a, x, q, t) });
    else b.atualizar(dt, { ...e, anim: atual as AnimPalhaco, ajuste: (x) => this.posePalhaco(a, x, q, t) });
    // cabeça grande em corpo pequeno: é assim que se reconhece um filhote de longe
    if (a.papel === 'filhote') (b instanceof Figura || b instanceof Palhaco ? b.cabeca : b.cab.grupo).scale.multiplyScalar(CABECAO);
    b.raiz.position.y += y + chao;
    // a cambalhota é deste quadro só: quem põe o boneco em pé é esta linha, em todos os outros
    b.raiz.rotation.x = 0; b.raiz.rotation.z = -tomba;
    if (quebrado === 'descosturado' && !a.voo) b instanceof Urso && b.vazar(dt, 0.5, (r) => { b.raiz.localToWorld(P.set(0.5, 0.75, 0.1 * (r - 0.5))); this.m.sopros.soltar('algodao', P, D.set(0.2 * (r - 0.5), 0.6, 1), 0.7); });
    this.levarMala(a, passo ? Math.abs(Math.sin((passo.n + passo.u) * Math.PI)) : 0, !!passo);
    this.mostrarBalao(a, dt);
  }
  private levarMala(a: Ator, bate: number, andando: boolean): void {
    if (!a.mala) return;
    // na calçada a mala fica do outro lado: o urso cochila tombando para a direita e taparia o cartaz
    const g = a.giro, l = andando ? 0.17 : a.vaga < 0 ? 0.24 : 0.2, lado = a.vaga < 0 ? -1 : LOTES[a.vaga].lado;
    a.mala.position.set(a.x + Math.sin(g) * l * (andando ? 1 : -lado), (a.voo ? a.b.raiz.position.y : chaoEm(a)) + (andando ? 0.06 + 0.03 * bate : 0), a.z + Math.cos(g) * l * (andando ? 1 : 0.2) + (andando ? 0 : 0.06));
    a.mala.rotation.set(0, andando ? g : FRENTE + 0.35, andando ? 0.12 * (bate - 0.5) : 0);
    const x = a.mala.children[0]; if (!x) return;
    const quer = andando || a.voo ? 0.001 : 1, s = x.scale.x + (quer - x.scale.x) * 0.2;
    // de tempos em tempos ele sacode o cartaz, um de cada vez
    x.scale.setScalar(s); x.rotation.x = 0.16 * Math.max(0, Math.sin(a.t * 0.9 + a.vaga * 2.1) - 0.72) * Math.sin(a.t * 17);
  }
  /** Quando um balão deve pular para chamar o dedo: a cena decide. */
  chama: (a: Ator) => number = () => 0;
  private mostrarBalao(a: Ator, dt: number): void {
    const e = a.estragos[0], sozinho = !a.voo && !a.anda, qual = !sozinho ? null : a.papel === 'maquina' ? this.trambolho.pedido(a) : e ? (e === 'emperrado' ? 'corda' : ESTRAGOS[e].ferramenta) : a.papel === 'espera' && this.haCasa ? 'casa' : a.pede ?? null;
    a.balao.mostrar(this.m.anim === 'coro' ? null : qual, this.chama(a) > 0 ? '#ffd23c' : '#fff8e7');
    a.balao.avancar(dt, a.x + (a.dx ?? 0), (a.posto?.y ?? chaoEm(a)) + 0.05 + ALTURA[a.tipo] * a.b.escala * (e === 'desmontado' ? 0.62 : e === 'emperrado' ? 0.55 : 1), a.z, this.chama(a));
  }

  // ---------- poses ----------
  /** A cabeça ficou no chão, ao lado do dono, olhando para quem passa. */
  soltarCabeca(a: Ator, b: Robo | Figura, sim: boolean): void {
    if (!sim || a.voo) { b.solta.cabeca = null; return; }
    const s = (b.solta.cabeca ??= { m: new THREE.Matrix4(), local: false }), e = b.escala, w = 0.09 * Math.sin(a.t * 2.2);
    s.m.compose(P.set(a.x - 0.24, chaoEm(a), a.z + 0.13), Q.setFromEuler(EU.set(0, FRENTE + 0.25 + 0.3 * Math.sin(a.t * 0.9), w, 'YXZ')), S.setScalar(e));
  }
  poseRobo(a: Ator, x: CtxRobo, q: Agora, t: number): void {
    const { p, m } = x, e = a.estragos[0], c = q.t;
    if (q.coro >= 0) bravoRobo(x, t, q.coro, q.vira);
    if (q.anda) andarRobo(x, q.anda);
    else if (q.papo) {
      const fala = a.papo!.fala; p.cabY += limitar(x.outroY, -1.1, 1.1); p.cabP += x.outroP * 0.6; fazer(p, CARAS_ROBO.gentil, 0.8); x.boca = fala ? 'riso' : 'sorriso';
      if (fala) { Object.assign(m[0], { esp: 'corpo', x: 0.3, y: 0.62 + 0.14 * Math.sin(c * 9), z: 0.7, garra: 0.8 }); p.frente += 0.05; } else p.cabT += 0.13 * Math.sin(c * 2.6);
    } else if (e === 'desmontado') { fazer(p, CARAS_ROBO.aflito, 1); x.boca = 'ooo'; for (const i of [0, 1]) Object.assign(m[i], { esp: 'corpo', x: 0.3 + 0.1 * Math.sin(c * 3 + i * 2), y: 0.78 + 0.1 * Math.sin(c * 5.3 + i * 2.4), z: (i ? -1 : 1) * (0.36 + 0.1 * Math.sin(c * 4 + i)), garra: 0.5 + 0.5 * Math.sin(c * 6 + i) }); }
    else if (e === 'amassado') { fazer(p, CARAS_ROBO.aflito, 0.9); p.cabT += 0.14 + 0.03 * Math.sin(c * 2); p.cabP -= 0.08; Object.assign(m[0], { esp: 'corpo', x: 0.14, y: 1.16 + 0.03 * Math.sin(c * 6), z: 0.42, garra: 0.7 }); }
    else if (e === 'sujo') { fazer(p, CARAS_ROBO.desconfiado, 0.8); p.cabP -= 0.1; const s = janela(c % 5, 3, 3.7, 0.1); p.rola += 0.14 * s * Math.sin(c * 34); }
    else if (e) { fazer(p, CARAS_ROBO.sonso, 0.9); p.cabP -= 0.24; }
    else if (a.papel === 'espera') { fazer(p, CARAS_ROBO.gentil, 0.7); }
    if (q.voa || q.ergue) { const k = Math.max(q.voa, q.ergue); fazer(p, q.voa ? CARAS_ROBO.susto : CARAS_ROBO.gentil, k); x.boca = 'riso'; for (const i of [0, 1]) Object.assign(m[i], { esp: 'corpo', x: misturar(m[i].x, 0.12, k), y: misturar(m[i].y, 1.12, k), z: misturar(m[i].z, (i ? -1 : 1) * 0.78, k), garra: 1 }); }
    if (q.olha && !q.papo) { p.cabY = misturar(p.cabY, limitar(x.outroY, -1.1, 1.1), q.olha); fazer(p, CARAS_ROBO.susto, q.olha * 0.7); }
    p.amassa *= q.amassa;
  }
  /** Os sete novos, na pose comum. */
  private poseNova(a: Ator, g: G.Gesto, q: Agora, t: number, tonto: boolean): void {
    if (!ehNovo(a.tipo)) return;
    const { p } = g, e = a.estragos[0], c = q.t;
    if (tonto) { p.cabT = 0.3 * Math.sin(t * 5); p.rola = 0.16 * Math.sin(t * 4); p.olhoX = Math.sin(t * 9); p.olhoY = Math.cos(t * 9); G.cara(g, 'susto', 0.6); return; }
    if (q.coro >= 0) { const k = janela(q.coro, 0, R.fim, 0.2), bate = Math.exp(-(((t - R.bate) / 0.09) ** 2)); G.encara(g, k * (1 - q.vira)); G.cara(g, t > R.respira ? 'furioso' : 'bravo', k); G.cruza(g, k * (t > R.respira - 0.1 && t < R.bate + 0.4 ? 0 : 1)); p.amassa *= 1 + 0.09 * trilha(t, R.respira, 0, R.bate - 0.1, 1, R.bate, 0) - 0.12 * bate; }
    if (q.anda) andarNovo(a.tipo, g, q.anda);
    else if (q.papo) proseia(g, a.papo!.fala, c);
    else if (e === 'desmontado') { G.cara(g, 'triste'); for (const i of [0, 1] as const) G.mao(g, i, 0.45 + 0.2 * Math.sin(c * 3 + i * 2), 0.3 + 0.2 * Math.sin(c * 5.3 + i * 2.4), 0.1); }
    else if (e === 'sujo') { G.cara(g, 'desconfiado', 0.9); p.rola += 0.14 * janela(c % 5, 3, 3.7, 0.1) * Math.sin(c * 34); }
    else if (e) { G.cara(g, 'triste', 0.9); p.cabP -= 0.22; }
    else if (q.coro < 0 && a.papel === 'espera') {
      G.cara(g, 'normal', 1); p.cabY = 0.4 * Math.sin(c * 0.8); p.amassa *= 1 + 0.01 * Math.sin(c * 2.3); const k = janela(c % 7, 1, 5.6, 0.35);
      // a boneca reclama da lâmpada; o articulado faz pose de quem já foi consertado
      if (a.tipo === 'boneca') { G.cara(g, 'desconfiado', k); p.cabP += 0.38 * k; p.cabY += (0.5 * Math.sin(c * 5) - p.cabY) * k * janela(c % 7, 2.4, 3.8, 0.2); G.mao(g, 0, 0.3, 0.72 + 0.06 * Math.sin(c * 8), 0.12, k); }
      else if (a.tipo === 'articulado') { G.cara(g, 'feliz', k); G.maos(g, 0.06, 0.72, 0.42, k); p.rola += 0.1 * Math.sin(c * 0.9) * k; }
    }
    else if (q.coro < 0 && !q.voa) jeito(a.tipo, g, c);
    if (q.voa || q.ergue) { const k = Math.max(q.voa, q.ergue); G.cara(g, q.voa ? 'susto' : 'feliz', k); G.maos(g, 0.1, 0.9, 0.35, k); }
    if (q.olha && !q.papo) { G.encara(g, q.olha, true); G.cara(g, 'susto', q.olha * 0.7); }
    p.amassa *= q.amassa;
  }
  private poseUrso(a: Ator, x: CtxUrso, q: Agora, t: number): void {
    const { p, m } = x, e = a.estragos[0], c = q.t;
    if (q.coro >= 0) bravoUrso(x, t, q.coro, q.vira);
    if (q.anda) andarUrso(x, q.anda);
    else if (q.papo) {
      const fala = a.papo!.fala; p.cabY += limitar(x.outroY, -1.1, 1.1); p.cabP += x.outroP * 0.5; fazer(p, fala ? CARAS_URSO.manso : CARAS_URSO.sono, 0.8);
      if (fala) Object.assign(m[0], { esp: 'corpo', x: 0.32, y: 0.42 + 0.1 * Math.sin(c * 7), z: 0.46, dobra: 0.2 }); else { p.cabT += 0.1 * Math.sin(c * 1.7); p.cabP -= 0.12 * (0.5 + 0.5 * Math.sin(c * 3.1)); }
    } else if (e === 'descosturado') { fazer(p, CARAS_URSO.acordou, 0.75); p.cabP -= 0.2; for (const i of [0, 1]) Object.assign(m[i], { esp: 'corpo', x: 0.4, y: 0.06 + 0.02 * Math.sin(c * 5 + i), z: (i ? -1 : 1) * 0.22, dobra: 0.3 }); }
    else if (e === 'sujo') { const s = janela(c % 5.6, 3.4, 4.2, 0.12); p.rola += 0.17 * s * Math.sin(c * 26); p.franze = Math.max(p.franze, 0.6 * s); }
    else if (e) { fazer(p, CARAS_URSO.sono, 1); p.cabP -= 0.22; p.riso = -0.6; }
    // na vaga da oficina ninguém tem prazo: ele dorme, com ou sem conserto
    if ((a.papel === 'espera' || a.papel === 'fila') && e !== 'desmontado' && !q.anda && !q.papo && !q.voa && !q.ergue && q.coro < 0) { const d = 1 - q.olha; fazer(p, CARAS_URSO.sono, d); p.cabP -= 0.26 * d; p.cabT += 0.2 * d; p.rola += 0.05 * Math.sin(c * 1.1) * d; p.amassa *= 1 + 0.035 * Math.sin(c * 1.9) * d; p.bolha = (0.5 + 0.5 * Math.sin(c * 1.9)) * d; }
    if (q.voa || q.ergue) { const k = Math.max(q.voa, q.ergue); fazer(p, q.voa ? CARAS_URSO.acordou : CARAS_URSO.manso, k); p.boca = Math.max(p.boca, 0.9 * k); for (const i of [0, 1]) Object.assign(m[i], { esp: 'corpo', x: misturar(m[i].x, 0.14, k), y: misturar(m[i].y, 1.02, k), z: misturar(m[i].z, (i ? -1 : 1) * 0.54, k), dobra: misturar(m[i].dobra, -0.6, k) }); }
    if (q.olha && !q.papo) { p.cabY = misturar(p.cabY, limitar(x.outroY, -1.1, 1.1), q.olha); fazer(p, CARAS_URSO.acordou, q.olha * 0.8); }
    p.amassa *= q.amassa;
  }
  private posePalhaco(a: Ator, x: Contexto, q: Agora, t: number): void {
    const { p, m } = x, e = a.estragos[0], c = q.t;
    if (q.coro >= 0) bravoPalhaco(x, t, q.coro, q.vira);
    if (q.anda) andarPalhaco(x, q.anda);
    else if (q.papo) {
      const fala = a.papo!.fala; p.cabY = limitar(x.outroY, -1.1, 1.1); p.cabP = x.outroP * 0.5; fazerCara(p, fala ? CARAS.feliz : CARAS.desconfiado, 0.8); p.lz = 0.07 * Math.sin(c * 3);
      if (fala) m[0] = levar(m[0], mao({ x: 0.36, y: 0.5 + 0.16 * Math.sin(c * 8), z: 0.72, rx: 1, rz: -0.3, abre: 0.9 }), 1);
    } else if (e === 'frouxo') { fazerCara(p, CARAS.semgraca, 0.9); p.cabY = 0.45 * Math.sin(c * 2.9); p.cabT = 0.36 * Math.sin(c * 2.2 + 0.5); p.cabP = 0.12 * Math.sin(c * 4.1); p.olhoX = Math.sin(c * 5.2); p.olhoY = Math.cos(c * 5.2); }
    else if (e === 'sujo') { fazerCara(p, CARAS.bravo, 0.7); encarar(x, 0.8); }
    else if (e === 'emperrado') { p.tampa = Math.max(p.tampa, 0.055); for (const i of [0, 1]) m[i] = { ...maoNaBorda(i ? -1 : 1), dobra: 0.3, y: maoNaBorda(1).y + 0.03 * Math.max(0, Math.sin(c * 9 + i * 1.6)) * janela(c % 3.5, 2, 2.8, 0.1) }; }
    else if (e) { fazerCara(p, CARAS.cansado, 0.9); p.cabP = -0.2; p.alt -= 0.12; }
    else if (a.papel === 'espera' && q.coro < 0) { const k = janela(c % 6, 0.5, 4.6, 0.3); fazerCara(p, k > 0.5 && c % 6 > 3.4 ? CARAS.feliz : CARAS.desconfiado, 0.8 * k); m[0] = levar(m[0], mao({ x: 0.36, y: 0.5 + 0.14 * Math.sin(c * 6), z: 0.72, rx: 1, rz: -0.3, abre: 0.9 }), k); }
    if (q.voa || q.ergue) { const k = Math.max(q.voa, q.ergue); fazerCara(p, q.voa ? CARAS.panico : CARAS.feliz, k); for (const i of [0, 1]) m[i] = levar(m[i], aberto(i ? -1 : 1, 0.95, 0.62), k); }
    if (q.olha && !q.papo) { p.cabY = misturar(p.cabY, limitar(x.outroY, -1.1, 1.1), q.olha); fazerCara(p, CARAS.susto, q.olha * 0.8); }
    p.bAperta *= q.amassa;
  }
}
