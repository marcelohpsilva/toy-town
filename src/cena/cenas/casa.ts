// Dentro da casa de alguém: um cenário só para os dez, e o morador no meio dele, vivendo o humor do dia. Aqui nada se decide: a cena mostra o que as regras dizem.
import * as THREE from 'three';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import { Roupa, type Corpo } from '../../bonecos/roupas';
import { TAU, janela, limitar, misturar, sorteio, suave } from '../../nucleo/matematica';
import { ACO, Cola, malha } from '../../nucleo/pecas';
import type { Acontecimento } from '../../partida';
import { clima, moradias, moradorDe, type Clima, type Endereco, type Morador, type Predio } from '../../regras/cidade';
import { nasceMorador } from '../../regras/casa';
import { LISTA_DE_COMODOS, relacao, type ComodoId, type Tipo, type UtensilioId } from '../../regras/conteudo';
import { CONVERSA_DO_MECANICO, RESMUNGOS } from '../../regras/conteudo/cartas';
import { tela } from '../../nucleo/desenho';
import { vizinhas } from '../../regras/mapa';
import { snowPronta } from '../../regras/snow';
import { planejarFala } from '../../som/fala';
import { receita, type NomeSom } from '../../som/receitas';
import { BLOCOS, BLOCOS_POR_REMENDO, LUGAR, blocosDoRemendo, movel, utensilio } from '../casa/moveis';
import { sala } from '../casa/sala';
import { DE_PERTO, ENCOSTA, VOZES, type Tom } from '../gente';
import type { Anim, Mundo } from '../mundo';
import type { Enquadro } from '../palco';
import { ATUACOES, cenaDe, type CenaDeCasa } from '../teatro';
import { FURIA, calma } from '../teatro/furia';
import { queixaDe } from '../../regras/correio';
import { materialDeCena } from '../teatro/coisas';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import { Cena, type Alvo } from './cena';

const PALMO = 0.42, FRENTE = -Math.PI / 2, P = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Object3D(), COR = new THREE.Color();
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Onde os utensílios ficam, nos dois cantos da frente. */
const VAGAS = [{ x: -2.2, z: 0.75 }, { x: 2.25, z: 0.75 }] as const;
/** Quantos toques seguidos, ou quantos segundos sem nenhum, revelam o segredo de cada um. */
const TOQUES_DO_SEGREDO = 10;
const ESPERA_DO_SEGREDO: Partial<Record<Tipo, number>> = { palhaco: 60, carrinho: 45 };
/** Quem mostra o segredo logo que alguém entra, e com que chance. */
const AO_ENTRAR: Partial<Record<Tipo, number>> = { robo: 0.14, soldado: 0.14, mecanico: 0.16, boneca: 0.2, articulado: 0.14, massinha: 0.16, dinossauro: 0.16 };
/** Uma obra vista de perto: a poeira sobe, três marteladas, e a coisa nova aparece. */
const OBRA = { troca: 1.05, fim: 1.9 } as const;
interface Ator { tipo: Tipo; b: Corpo; roupa: Roupa; tom: number; quem: Morador | null }

export class CenaCasa extends Cena {
  onde: Endereco | null = null;
  /** O cômodo em que o jogador está mexendo. A câmera chega perto dele. */
  foco: ComodoId | null = null;
  aoTocarComodo: (k: ComodoId) => void = () => {};
  private raiz = new THREE.Group(); private dentro = new THREE.Group();
  private palco: Ensaio; private extras: Ensaio;
  private casca: THREE.Group | null = null;
  private moveis = new Map<ComodoId, { chave: string; o: THREE.Group; blocos: number }>();
  private uten: { u: UtensilioId | null; o: THREE.Object3D | null; t: number }[] = [{ u: null, o: null, t: 9 }, { u: null, o: null, t: 9 }];
  private obras = new Map<ComodoId, { t: number; fez: 'reformou' | 'consertou'; soou: number }>();
  private elenco: Ator[] = [];
  private leves = new Map<string, { b: Corpo; roupa: Roupa }>();
  private cena: CenaDeCasa = ATUACOES.robo.normal[0]; private humor: Clima = 'normal'; private vez = 0; private segredo = false;
  /** Com carta aberta ele está furioso, seja qual for a felicidade. Resolvida a carta, um momento de calma. */
  private furia = false; private calmando = false;
  /** Há um painel por cima: quem parou no meio do arremesso fica assim até alguém poder ver. */
  espera = false;
  /** Reação curta por cima da cena: um toque, um imposto que mudou, um conserto. */
  private reage = { t: 9, tom: 'feliz' as Tom, forca: 1 };
  private toques = 0; private quietoHa = 0; private calou = 0; private tempo = 0; private forca = 1; private corDaLuz: string | null = null; private pisca = 0;
  /** De 0 a 1: o telhado levanta como tampa de caixa para o jogador ver o que está reformando. */
  private tampa = 0;
  private hemi: THREE.HemisphereLight | null = null;
  private luzes: THREE.InstancedMesh; private confete: THREE.InstancedMesh; private espuma: THREE.InstancedMesh; private formigas: THREE.InstancedMesh; private cd: THREE.Mesh; private gota: THREE.Mesh;
  private latiu = false; private late = -1;
  /** O mecânico, quando a obra dele é aqui. */
  private mecanico: Ator | null = null; private tMec = 0; private postos = 0; private resmungou = 0;

  constructor(m: Mundo) {
    super(m);
    const b: Bastidor = {
      som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.85, tom }); },
      voz: (t, tom, vol) => this.falar(this.elenco.find((a) => a.tipo === t) ?? null, sorte(VOZES[t][tom]), vol),
      sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f, cor), tremer: (f) => m.palco.tremer(f * 0.7), luz: (f, cor) => { this.forca = f; this.corDaLuz = cor ?? null; },
    };
    this.palco = new Ensaio(m.reflexo, b, PALMO); this.extras = new Ensaio(m.reflexo, b, PALMO);
    this.dentro.scale.setScalar(PALMO); this.raiz.add(this.dentro, this.palco.grupo, this.extras.grupo); this.raiz.visible = false; m.quintal.cena.add(this.raiz);
    const inst = (g: THREE.BufferGeometry, n: number, basico = false) => { const x = new THREE.InstancedMesh(g, basico ? new THREE.MeshBasicMaterial({ toneMapped: false }) : new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), n); x.frustumCulled = false; x.raycast = () => {}; x.visible = false; this.dentro.add(x); return x; };
    this.luzes = inst(new THREE.SphereGeometry(0.085, 10, 8), 15, true); this.confete = inst(new THREE.PlaneGeometry(0.1, 0.15), 60);
    this.espuma = inst(new THREE.SphereGeometry(0.2, 10, 8), 26); this.formigas = inst(new THREE.SphereGeometry(0.045, 7, 6), 27);
    const R = sorteio(3), CORES = ['#e3202c', '#ffc629', '#2f7de1', '#43b649', '#ff5fa8', '#8a4be0'];
    for (let i = 0; i < 60; i++) this.confete.setColorAt(i, COR.set(CORES[Math.floor(R() * 6)]));
    for (let i = 0; i < 26; i++) this.espuma.setColorAt(i, COR.set(i % 4 ? '#ffffff' : '#dff3ff'));
    for (let i = 0; i < 27; i++) this.formigas.setColorAt(i, COR.set(i % 3 === 2 ? (i % 2 ? '#e3202c' : '#7ad86a') : '#2a1a14'));
    // o disco que gira no teto, no último nível do telhado
    const k = new Cola().por(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 40), '#dfe8f0', undefined, [0.95, 0.12]).por(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), '#ffffff', undefined, ACO); for (let i = 0; i < 6; i++) k.por(new THREE.BoxGeometry(0.42, 0.024, 0.05), CORES[i], new THREE.Matrix4().makeRotationY((i / 6) * TAU).multiply(new THREE.Matrix4().makeTranslation(0.38, 0, 0)), [0.6, 0.2]);
    this.cd = malha(k.geometria(), materialDeCena(m.reflexo)); this.cd.visible = false; this.cd.raycast = () => {};
    this.gota = malha(new THREE.SphereGeometry(0.075, 10, 10).scale(1, 1.5, 1), new THREE.MeshStandardMaterial({ color: '#6fc8ff', roughness: 0.1 })); this.gota.visible = false; this.gota.raycast = () => {}; this.dentro.add(this.cd, this.gota);
    m.quintal.cena.traverse((o) => { if (o instanceof THREE.HemisphereLight) this.hemi = o; });
    m.partida?.ouvir((a) => this.acontecer(a));
  }

  // ---------- de quem é a casa ----------
  preparar(onde: Endereco): void { this.onde = { area: onde.area, lote: onde.lote }; this.foco = null; }
  get predio(): Predio | null { const c = this.m.partida?.cidade, o = this.onde; return (c && o && c.areas[o.area]?.[o.lote]) || null; }
  /** O quartel também se visita por dentro. Soldado não paga nem fica bravo: aqui ele faz papel de morador, sempre de bom humor, e os outros revezam. */
  get quartel(): boolean { return this.predio?.tipo === 'quartel'; }
  private sentinela: Morador | null = null; private turno = 0;
  get morador(): Morador | null {
    const c = this.m.partida?.cidade;
    if (!c || !this.quartel) return (c && moradorDe(c, this.predio)) || null;
    const s = c.tropa[this.turno % Math.max(1, c.tropa.length)];
    if (!s) return null;
    if (this.sentinela?.id !== s.id) this.sentinela = nasceMorador(c, s);
    return this.sentinela;
  }
  get vale(): boolean { return !!this.predio && !!this.morador; }

  // ---------- entrar e sair ----------
  entrar(_a: Anim, trocou: boolean): void {
    const { quintal: q } = this.m, m = this.morador;
    if (trocou) { q.esconderCidade(true); q.cortarGrama((x, z) => Math.abs(x) < 1.5 && z < 0.9 && z > -1.9); q.focarSombra(0, 0, 2.1); q.sol.position.set(1.1, 4.6, 5.4); this.raiz.visible = true; }
    this.obras.clear(); this.reage.t = 9; this.toques = this.quietoHa = this.calou = this.tempo = this.tMec = this.postos = this.resmungou = 0; this.latiu = false; this.late = -1; this.segredo = false; this.vez = Math.floor(Math.random() * 7);
    if (!m) return;
    if (this.casca) this.dentro.remove(this.casca);
    this.dentro.add((this.casca = sala(m.tipo, this.m.reflexo)));
    for (const x of this.moveis.values()) x.chave = '';
    this.arrumar(true);
    this.humor = clima(m); this.furia = this.zangado(m); this.calmando = false; this.encenar(Math.random() < (AO_ENTRAR[m.tipo] ?? 0) && this.humor === 'normal' && !this.furia);
    this.enquadrar(); this.m.palco.moverCamera(0);
  }
  override sair(): void {
    const { quintal: q, snow } = this.m;
    this.raiz.visible = false; this.desescalar(); this.forca = 1; this.corDaLuz = null; this.iluminar(1);
    if (this.late >= 0) { this.late = -1; snow.raiz.visible = false; snow.raiz.scale.setScalar(1); snow.raiz.position.set(0, 0, 0); snow.raiz.userData.giro = 0; }
    this.m.despir(); q.esconderCidade(false); q.cortarGrama(null);
  }
  duracao(): number { return 1e9; }
  override voltas(): number { return Infinity; }

  /** A câmera mostra a sala inteira ou chega perto do cômodo em que se está mexendo. */
  olhar(k: ComodoId | null): void { if (k === this.foco) return; this.foco = k; this.enquadrar(false); }
  private enquadrar(voltar = true): void {
    const v = this.foco && LUGAR[this.foco].ve, e: Enquadro = v ? { x: v.x * PALMO, y: v.y * PALMO, z: v.z * PALMO, meiaLargura: v.l * PALMO, meiaAltura: v.a * PALMO, elevacao: this.foco === 'telhado' ? 0.05 : 0.16, folga: 0.3 } : { x: 0, y: 1.72 * PALMO, z: 0, meiaLargura: 1.95 * PALMO, meiaAltura: 1.78 * PALMO, elevacao: 0.1, folga: 0.34 };
    this.m.palco.enquadrar(e, voltar);
  }

  // ---------- elenco ----------
  /** Convidado e mecânico usam um corpo mais leve, que não é o do dono da casa. */
  private leve(t: Tipo, n = 0): { b: Corpo; roupa: Roupa } {
    const k = `${t}${n}`; let x = this.leves.get(k);
    if (!x) { const b = fazerCorpo(t, this.m.reflexo, true); b.raiz.visible = false; if ('soprar' in b) (b as { soprar: unknown }).soprar = (s: Parameters<typeof this.m.sopros.soltar>[0], p: THREE.Vector3, d: THREE.Vector3, f?: number) => this.m.sopros.soltar(s, p, d, f); this.m.quintal.cena.add(b.raiz); if ('cenario' in b) this.m.quintal.cena.add(b.cenario as THREE.Object3D); x = { b, roupa: new Roupa(b, t, true) }; this.leves.set(k, x); }
    return x;
  }
  private escalar(q: Morador, i: number): Ator {
    const { b, roupa } = i ? this.leve(q.tipo, i > 1 && this.elenco.some((a) => a.tipo === q.tipo) ? 1 : 0) : { b: this.m.corpo(q.tipo), roupa: this.m.roupa(q.tipo) };
    roupa.vestir(q); roupa.estragar([]); b.escala = DE_PERTO[q.tipo]; Object.assign(b.casa, { x: 0, z: 0, giro: FRENTE }); b.reiniciar(); b.raiz.visible = true;
    return { tipo: q.tipo, b, roupa, tom: q.tom, quem: q };
  }
  private desescalar(): void { for (const a of [...this.elenco, this.mecanico]) if (a) { a.b.raiz.visible = false; if ('cenario' in a.b) (a.b.cenario as THREE.Object3D).visible = false; } this.elenco = []; this.mecanico = null; }
  /** Quem vem para a festa: amigos primeiro, depois qualquer vizinho que ele não deteste. */
  private convidados(m: Morador): Morador[] {
    const c = this.m.partida!.cidade!, x = moradias(c).find((y) => y.predio === this.predio);
    if (!x) return [];
    return vizinhas(c, x, moradias(c)).flatMap((v) => moradorDe(c, v.predio) ?? []).filter((q) => q.tipo !== m.tipo && relacao(m.tipo, q.tipo) <= 0 && relacao(q.tipo, m.tipo) <= 0 && !(this.mecanico && q.tipo === 'mecanico')).sort((a, b) => relacao(m.tipo, a.tipo) - relacao(m.tipo, b.tipo)).filter((q, i, l) => l.findIndex((z) => z.tipo === q.tipo) === i).slice(0, 2);
  }
  /** Começa a cena do humor de agora, ou o segredo dele. */
  private encenar(segredo = false): void {
    const m = this.morador;
    if (!m) return;
    const mec = this.mecanico; this.mecanico = null; this.desescalar(); this.mecanico = mec;
    this.segredo = segredo; this.cena = this.calmando ? calma(m.tipo) : segredo ? cenaDe(m.tipo, 'segredo') : this.furia ? FURIA[m.tipo] : cenaDe(m.tipo, this.humor, this.vez++);
    this.elenco = [this.escalar(m, 0)];
    if (!segredo && !this.furia && !this.calmando && this.humor === 'festa') this.convidados(m).forEach((q, i) => this.elenco.push(this.escalar(q, i + 1)));
    // dois articulados frente a frente viram espelho
    if (segredo && m.tipo === 'articulado') this.elenco.push(this.escalar({ ...m, cores: { ...m.cores }, enfeite: 'nenhum' }, 1));
    this.palco.comecar(this.elenco.map((a) => ({ tipo: a.tipo, escala: DE_PERTO[a.tipo] })), this.vez + m.id);
    this.forca = 1; this.corDaLuz = null;
  }
  private zangado(m: Morador): boolean { const c = this.m.partida?.cidade; return !!c && !m.greve && !!queixaDe(c, m.id); }
  private falar(a: Ator | null, nome: NomeSom, vol = 1): void {
    if (this.m.quieto) return;
    const tom = a?.tom ?? 0, q = this.m.som?.tocar(nome, { vol, tom }), { fala } = receita(nome);
    if (q && fala) a?.b.falar(planejarFala(fala, q.variacao), 0, 2 ** (tom / 12));
  }

  // ---------- móveis, defeitos e utensílios ----------
  private arrumar(ja = false): void {
    const p = this.predio, env = this.m.reflexo;
    if (!p) return;
    for (const k of LISTA_DE_COMODOS) {
      const q = p.comodos[k], ob = this.obras.get(k);
      if (ob && ob.t < OBRA.troca) continue;
      const mec = this.morador && this.obraDoMecanico(k), blocos = mec ? Math.min(BLOCOS_POR_REMENDO - 1, Math.floor(mec.feito * BLOCOS_POR_REMENDO)) : q.quebrou === null && q.remendo ? BLOCOS_POR_REMENDO : 0, tipo = mec ? mec.tipo : ((q.remendo || 1) as 1 | 2), chave = `${q.nivel}|${blocos}|${tipo}`;
      let x = this.moveis.get(k);
      if (!x) { x = { chave: '', o: new THREE.Group(), blocos: 0 }; const l = LUGAR[k]; x.o.position.set(l.x, l.y, l.z); x.o.rotation.y = l.giro; x.o.userData.comodo = k; this.moveis.set(k, x); this.dentro.add(x.o); }
      x.o.visible = (k === 'sala' ? !p.sofa : true) && !(this.quartel && (k === 'sala' || k === 'quarto' || k === 'cozinha'));
      if (x.chave === chave) continue;
      x.chave = chave; x.o.clear(); x.blocos = blocos;
      const a = movel(k, q.nivel, env); if (k === 'telhado') a.castShadow = false; x.o.add(a);
      if (blocos) { const b = blocosDoRemendo(k, tipo, blocos, (this.morador?.id ?? 0) + k.length, env); x.o.add(b); if (tipo === 2 && !mec) x.o.add(this.plaquinha(k)); }
    }
    // com a televisão do último nível, o que ele pendurou no meio da parede sobe um palmo
    const meio = this.casca?.getObjectByName('meio'); if (meio) { const tv = !this.quartel && p.comodos.sala.nivel === 3; meio.position.y = tv ? 3.12 : 2.72; meio.scale.setScalar(tv ? 0.72 : 1); }
    this.uten.forEach((v, i) => {
      const u = p.utensilios[i] ?? null; if (v.o) { const caiu = p.caido === i; v.o.rotation.z = caiu ? (i ? 1.35 : -1.35) : 0; v.o.position.y = caiu ? 0.24 : 0; }
      if (u === v.u) return;
      if (v.o) this.dentro.remove(v.o);
      v.u = u; v.o = null; v.t = ja ? 9 : 0;
      if (u) { v.o = utensilio(u, env); v.o.position.set(VAGAS[i].x, 0, VAGAS[i].z); v.o.rotation.y = i ? -0.35 : 0.35; v.o.userData.comodo = null; this.dentro.add(v.o); }
    });
  }
  /** O que ele deixa na casa de quem não gosta. */
  private plaquinha(k: ComodoId): THREE.Mesh { this.placa ??= new THREE.MeshStandardMaterial({ roughness: 0.9, map: tela(256, 128, (x) => { x.fillStyle = '#fff8e7'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#1b2747'; x.lineWidth = 9; x.strokeRect(5, 5, 246, 118); x.fillStyle = '#1b2747'; x.textAlign = 'center'; x.font = '400 34px "Lilita One","Arial Black",sans-serif'; x.fillText('consertado', 128, 56); x.fillText('de má vontade', 128, 94); }, true) }); const b = BLOCOS[k][0], m = malha(new THREE.BoxGeometry(0.84, 0.42, 0.03), this.placa); m.position.set(b[0], b[1] + (k === 'telhado' ? -0.35 : 0.82), b[2] + 0.2); m.rotation.z = -0.08; return m; }
  private placa: THREE.Material | null = null;
  private obraDoMecanico(k: ComodoId): { feito: number; tipo: 1 | 2 } | null {
    const c = this.m.partida?.cidade, o = this.onde, dono = this.morador;
    if (!c || !o || !dono) return null;
    const m = c.moradores.find((q) => q.obra && q.obra.area === o.area && q.obra.lote === o.lote && q.obra.comodo === k);
    return m ? { feito: Math.max(m.obra!.feito, this.postos / BLOCOS_POR_REMENDO), tipo: relacao('mecanico', dono.tipo) > 0 ? 2 : 1 } : null;
  }
  private acontecer(a: Acontecimento): void {
    if (!this.raiz.visible || !this.onde) return;
    const { m } = this, aqui = (o: Endereco) => o.area === this.onde!.area && o.lote === this.onde!.lote;
    if (a.que === 'comodo' && aqui(a.onde)) { this.obras.set(a.comodo, { t: 0, fez: a.fez, soou: 0 }); m.dizer('compra', { vol: 0.35 }); }
    else if (a.que === 'utensilio' && aqui(a.onde)) { this.arrumar(); if (a.utensilio) { m.dizer('plop', { vol: 0.8 }); m.dizer('tcharam', { vol: 0.6 }, 0.12); this.reagir('feliz'); const v = VAGAS[a.vaga]; this.poeira(v.x, 0.1, v.z, 0.4); } else m.dizer('papelao', { vol: 0.5 }); }
    else if (a.que === 'passou') {
      for (const x of a.passagem.quebraramComodos) if (aqui(x.onde)) { this.arrumar(); const l = LUGAR[x.comodo]; m.dizer('quebrou', { vol: 0.8 }); m.palco.tremer(0.9); this.poeira(l.ve.x, l.ve.y, l.ve.z, 0.6); this.reagir('susto'); }
      for (const x of a.passagem.consertaram) if (aqui(x.onde)) { this.postos = 0; this.arrumar(); m.dizer('consertou', { vol: 0.7 }); }
    }
  }
  private poeira(x: number, y: number, z: number, raio: number, n = 7): void { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; this.dentro.localToWorld(P.set(x + raio * Math.cos(a), y + 0.1, z + 0.3 + raio * 0.6 * Math.sin(a))); this.m.sopros.soltar('poeira', P, D.set(Math.cos(a), 0.6, 0.6), 1.2); } }
  private estrelas(x: number, y: number, z: number): void { for (const s of [-1, 0, 1]) { this.dentro.localToWorld(P.set(x + 0.5 * s, y + 0.5, z + 0.5)); this.m.sopros.soltar('estrela', P, D.set(s, 1, 0.6), 1); } }
  private tocarObras(dt: number): void {
    for (const [k, o] of this.obras) {
      const antes = o.t, l = LUGAR[k].ve; o.t += dt;
      [0.08, 0.4, 0.72].forEach((t, i) => { if (antes < t && o.t >= t) { this.m.dizer('martelada', { vol: 0.75, tom: i * 2 }); this.poeira(l.x, l.y - 0.3, l.z, 0.5, 6); this.m.palco.tremer(0.35); } });
      if (antes < OBRA.troca && o.t >= OBRA.troca) { this.arrumar(); this.poeira(l.x, l.y - 0.2, l.z, 0.7, 10); this.m.dizer(o.fez === 'reformou' ? 'tcharam' : 'consertou', { vol: 0.85 }); this.estrelas(l.x, l.y, l.z); this.reagir('feliz'); }
      const g = this.moveis.get(k)?.o, sacode = o.t < OBRA.troca ? 0.03 * Math.sin(o.t * 60) : 0, pop = o.t >= OBRA.troca ? 1 + 0.16 * Math.exp(-(o.t - OBRA.troca) * 6) * Math.cos((o.t - OBRA.troca) * 22) : 1;
      if (g) { g.position.x = LUGAR[k].x + sacode; g.scale.setScalar(pop); }
      if (o.t > OBRA.fim) { if (g) { g.position.x = LUGAR[k].x; g.scale.setScalar(1); } this.obras.delete(k); }
    }
    for (const v of this.uten) if (v.o && v.t < 1) { v.t += dt; v.o.scale.setScalar(Math.max(0.01, suave(v.t / 0.2) * (1 + 0.3 * Math.exp(-v.t * 6) * Math.cos(v.t * 24)))); }
  }
  private quebrado(k: ComodoId): boolean { const p = this.predio; return !!p && p.comodos[k].quebrou !== null && !((this.obras.get(k)?.t ?? 0) >= OBRA.troca); }
  /** Cada defeito é uma pequena desgraça que não para. */
  private desgracas(dt: number, t: number): void {
    const e = this.extras, p = this.predio, de = (k: ComodoId) => this.moveis.get(k)?.o.children[0];
    if (!p) return;
    e.abrirQuadro(dt);
    // sala: a mola pula do sofá, e o que estiver em cima voa
    const s = de('sala'), qs = this.quebrado('sala'), us = t % 4.2;
    if (s) { s.rotation.x = qs ? -0.32 + 0.55 * janela(us, 3, 3.5, 0.08) : 0; s.position.y = qs ? 0.12 * janela(us, 3, 3.4, 0.06) : 0; }
    if (qs) { const l = LUGAR.sala; e.voa('travesseiro', (us - 3.02) / 1.15, [l.x, 0.8, l.z], [1.9, 0.1, 0.3], 1.5); if (us - dt < 3 && us >= 3) { this.m.dizer('boing', { vol: 0.5, tom: -4 }); } }
    // quarto: a cama fechou, e alguém ainda tenta abrir
    const q = de('quarto'), qq = this.quebrado('quarto');
    if (q) { q.rotation.x = qq ? -1.22 + 0.13 * janela(t % 3.4, 2, 2.9, 0.1) * Math.sin(t * 34) : 0; q.position.set(0, qq ? 0.86 : 0, qq ? -0.55 : 0); if (qq && t % 3.4 < dt) this.m.dizer('rangido', { vol: 0.25, tom: 4 }); }
    // cozinha: espuma que não acaba
    const qc = this.quebrado('cozinha'); this.espuma.visible = qc;
    if (qc) { const l = LUGAR.cozinha; for (let i = 0; i < 26; i++) { const u = (t * 0.16 + i / 26) % 1, a = i * 2.4, r = 0.25 + 1.25 * u; O.position.set(l.x - 0.15 + r * Math.cos(a) * 0.8, Math.max(0.12, 0.95 * (1 - u * 1.5) + 0.35 * Math.sin(u * 9 + i)), l.z + 0.45 + r * 0.75 * Math.abs(Math.sin(a))); O.rotation.set(0, 0, 0); O.scale.setScalar((0.5 + (i % 5) * 0.16) * Math.sin(Math.PI * Math.min(1, u * 1.05)) + 0.02); O.updateMatrix(); this.espuma.setMatrixAt(i, O.matrix); } this.espuma.instanceMatrix.needsUpdate = true; if (t % 2.2 < dt) this.m.dizer('plop', { vol: 0.18 }); }
    // telhado: a goteira tem pontaria
    const qt = this.quebrado('telhado'), te = this.moveis.get('telhado')?.o; this.tampa += ((this.foco === 'telhado' ? 1 : 0) - this.tampa) * Math.min(1, dt * 7); if (te) { te.rotation.z = qt ? 0.03 : 0; te.rotation.x = -0.8 * this.tampa; te.position.y = LUGAR.telhado.y + 0.25 * this.tampa; }
    const frente = this.casca?.getObjectByName('testeira'); if (frente) { frente.position.y = 3 * this.tampa; frente.visible = this.tampa < 0.9; }
    this.gota.visible = false;
    if (qt) {
      const a = this.elenco[0], x = a ? -a.b.passeio.z * DE_PERTO[a.tipo] / PALMO : 0, z = a ? a.b.passeio.x * DE_PERTO[a.tipo] / PALMO : 0, balde = p.utensilios.indexOf('balde'), bx = balde >= 0 ? VAGAS[balde].x : limitar(x, -1.8, 1.8), bz = balde >= 0 ? VAGAS[balde].z : z, alto = balde >= 0 ? 0.42 : 2.1, u = (t % 1.25) / 1.25, y = 3.9 - (3.9 - alto) * Math.min(1, u * 1.6) ** 2;
      if (u < 0.625) (this.gota.visible = true, this.gota.position.set(bx, y, bz)); else if (((t - dt) % 1.25) / 1.25 < 0.625) { this.m.dizer('pinga', { vol: 0.4, tom: balde >= 0 ? 5 : 0 }); this.palco.grupo.localToWorld(P.set(bx, alto, bz)); this.m.sopros.soltar('gota', P, D.set(0.4, 1, 0.6), 0.8); }
      e.poe('agua', bx, 0.02, bz, { tam: 0.9 + 0.05 * Math.sin(t * 5) });
    }
    // cerca em dominó e buraco com formigas, do lado de fora da janela
    const ce = de('cerca'); if (ce) { ce.rotation.x = this.quebrado('cerca') ? -1.25 : 0; ce.position.y = this.quebrado('cerca') ? 0.2 : 0; }
    const qf = this.quebrado('quintal'); this.formigas.visible = qf;
    if (qf) { for (let i = 0; i < 27; i++) { const f = Math.floor(i / 3), u = (t * 0.055 + f / 9) % 1, parte = i % 3, x = misturar(-0.95, -2.6, u), y = 1.71 + 0.02 * Math.abs(Math.sin(t * 16 + f)); O.position.set(x + (parte ? (parte === 1 ? 0.075 : -0.02) : 0), y + (parte === 2 ? 0.1 : 0), -2.42); O.scale.setScalar(parte === 2 ? 1.5 : parte ? 0.75 : 1); O.rotation.set(0, 0, 0); O.updateMatrix(); this.formigas.setMatrixAt(i, O.matrix); } this.formigas.instanceMatrix.needsUpdate = true; }
    // luxos do último nível: a cozinha atira panqueca, e o disco gira no teto
    if (p.comodos.cozinha.nivel === 3 && !qc && !this.obras.has('cozinha')) { const u = (t % 8.5) - 6.6; if (u > 0 && u - dt <= 0) this.m.dizer('torradeira', { vol: 0.5 }); e.voa('panqueca', u / 1.5, [2.3, 1.6, -1], [-1.9, 0.6, -0.9], 1.7, {}, 3); }
    this.cd.visible = p.comodos.telhado.nivel === 3; if (this.cd.visible) { this.cd.position.set(-0.9, 3.62, -0.6); this.cd.rotation.set(0.5, 0, 0.25 * Math.sin(t * 0.7)); this.cd.rotateY(t * 1.7); }
    e.fecharQuadro();
  }

  // ---------- luz e festa ----------
  private iluminar(k: number): void { this.m.quintal.sol.intensity = 2.3 * k; if (this.hemi) this.hemi.intensity = 1.9 * misturar(0.35, 1, k); }
  private clima(dt: number, t: number): void {
    const festa = this.humor === 'festa' && !this.segredo && !this.furia && !this.calmando;
    // quebra-pau: a lâmpada não sabe se fica
    const treva = (this.humor === 'quebra' || this.furia) && !this.segredo && !this.calmando; if (treva) { if ((this.pisca -= dt) < -0.16) this.pisca = 0.5 + 2.4 * Math.random(); }
    const k = treva && this.pisca < 0 ? 0.45 : 1; this.iluminar(limitar(this.forca, 0.12, 1.5) * k * (this.humor === 'greve' ? 0.82 : 1)); this.m.quintal.sol.color.set(this.corDaLuz ?? '#fff6e8');
    this.luzes.visible = this.confete.visible = festa;
    if (!festa) return;
    const CORES = ['#ff4d5e', '#ffd23c', '#4db6ff', '#6fe07a', '#ff8fd0'];
    for (let i = 0; i < 15; i++) { const u = i / 14, v = (u * 3) % 1; O.position.set(misturar(-2.85, 2.85, u), 3.95 - 0.34 * Math.sin(Math.PI * v), 1.2); O.scale.setScalar(1); O.rotation.set(0, 0, 0); O.updateMatrix(); this.luzes.setMatrixAt(i, O.matrix); COR.set(CORES[i % 5]).multiplyScalar((Math.floor(t * 3) + i) % 3 ? 1.15 : 0.3); this.luzes.setColorAt(i, COR); }
    this.luzes.instanceMatrix.needsUpdate = true; this.luzes.instanceColor!.needsUpdate = true;
    for (let i = 0; i < 60; i++) { const u = (t * (0.1 + (i % 7) * 0.012) + i * 0.618) % 1; O.position.set(((i * 0.377) % 1) * 5.4 - 2.7 + 0.2 * Math.sin(t * 2 + i), 4 * (1 - u), ((i * 0.713) % 1) * 3.2 - 2.1); O.rotation.set(t * 3 + i, t * 2.2 + i * 2, i); O.scale.setScalar(1); O.updateMatrix(); this.confete.setMatrixAt(i, O.matrix); }
    this.confete.instanceMatrix.needsUpdate = true;
  }

  // ---------- o mecânico no serviço ----------
  private consertar(dt: number): void {
    const c = this.m.partida?.cidade, o = this.onde, dono = this.morador, q = c && o ? c.moradores.find((x) => x.obra && x.obra.area === o.area && x.obra.lote === o.lote) : undefined;
    if (!q || !dono || dono.tipo === 'mecanico') { if (this.mecanico) { this.mecanico.b.raiz.visible = false; this.mecanico = null; } return; }
    if (!this.mecanico) { const { b, roupa } = this.leve('mecanico'); roupa.vestir(q); b.escala = DE_PERTO.mecanico; b.reiniciar(); b.raiz.visible = true; this.mecanico = { tipo: 'mecanico', b, roupa, tom: q.tom, quem: q }; this.tMec = 0; this.postos = Math.floor(q.obra!.feito * BLOCOS_POR_REMENDO); }
    const k = q.obra!.comodo, l = LUGAR[k], rancor = relacao('mecanico', dono.tipo) > 0, passo = rancor ? 3.4 : 2.2, antes = this.tMec; this.tMec += dt;
    // no telhado e no quintal ele trabalha de costas, na escada de blocos embaixo da janela ou do teto
    const fora = k === 'cerca' || k === 'quintal', x = k === 'telhado' ? 1.5 : fora ? -1.75 : l.x + (l.x > 1 ? -1.05 : l.x < -1 ? 1.1 : 1.45), z = k === 'telhado' ? -0.7 : fora ? -1.75 : l.z + 0.75, u = (this.tMec % passo) / passo, b = this.mecanico.b;
    const alvoX = k === 'telhado' ? 0 : l.x, giro = fora ? Math.PI : Math.atan2(alvoX - x, k === 'telhado' ? 0.6 : l.z + 0.2 - z);
    Object.assign(b.casa, { x: x * PALMO, z: z * PALMO, giro: FRENTE + giro });
    if (Math.floor(antes / passo) !== Math.floor(this.tMec / passo)) {
      if (this.postos < BLOCOS_POR_REMENDO - 1) this.postos++;
      this.arrumar(); this.m.dizer('bloco', { vol: 0.6, tom: this.postos * 2 }); this.m.dizer('tique', { vol: 0.5 }, 0.05);
      const B = BLOCOS[k][Math.max(0, this.postos - 1)]; P.set(B[0], B[1] + 0.2, B[2]).applyEuler(new THREE.Euler(0, l.giro, 0)).add(D.set(l.x, l.y, l.z)); this.dentro.localToWorld(P); this.m.sopros.soltar('faisca', P, D.set(0, 1, 0.6), 0.7);
      if (Math.floor(this.tMec / passo) % 3 === 1) {
        // uma frase ao chegar, outras no meio; com desafeto, a frase é outra
        const f = (rancor && RESMUNGOS[dono.tipo as 'carrinho']) || CONVERSA_DO_MECANICO, l = this.resmungou++ ? f.meio : f.chega;
        this.falar(this.mecanico, sorte(rancor ? VOZES.mecanico.bravo : VOZES.mecanico.fala), 0.5); if (this.resmungou % 2) this.m.recado(`“${sorte(l)}”`, 'bloco');
      }
    }
    mover(b, dt, { t: this.tMec, camera: this.m.palco.camera.position, outro: null, pose: (g) => {
      const pega = janela(u, 0.05, 0.4, 0.1), poe = janela(u, 0.5, 0.96, 0.1), alto = k === 'telhado' ? 0.95 : fora ? 0.4 : -0.1;
      g.p.abaixa = (alto > 0.3 ? 0 : 0.35) + 0.3 * pega; g.p.frente = 0.12 + 0.2 * pega; g.p.cabP = alto > 0.5 ? -0.5 * poe : 0.25; G.mao(g, 1, 0.35, -0.75, 0.25, pega); G.mao(g, 1, 0.75, alto, 0.05, poe); G.mao(g, 0, 0.7, alto - 0.1, -0.05, 0.6);
      G.cara(g, rancor ? 'bravo' : poe > 0.6 ? 'orgulho' : 'esforco', rancor ? 1 : 0.8); if (rancor) g.p.rola += 0.05 * Math.sin(this.tMec * 9) * pega;
    } });
  }

  // ---------- toques ----------
  override alvo(px: number, py: number): Alvo | null {
    const { m } = this;
    for (const h of m.raio(px, py).intersectObjects([...this.elenco.map((a) => a.b.raiz), ...(this.mecanico ? [this.mecanico.b.raiz] : []), this.dentro, ...(this.late >= 0 ? [m.snow.raiz] : [])], true)) {
      let v = true, comodo: ComodoId | null | undefined, quem = '';
      for (let o: THREE.Object3D | null = h.object; o; o = o.parent) { if (!o.visible) v = false; if (o.userData.comodo !== undefined) comodo ??= o.userData.comodo as ComodoId; if (o === m.snow.raiz) quem = 'snow'; const i = this.elenco.findIndex((a) => a.b.raiz === o); if (i >= 0) quem = `gente${i}`; if (this.mecanico?.b.raiz === o) quem = 'mecanico'; }
      if (v) return { quem: quem || 'casa', parte: comodo ?? 'parede', ponto: h.point.clone(), objeto: h.object };
    }
    return { quem: 'casa', parte: 'nada', ponto: null, objeto: null };
  }
  override tocar(a: Alvo): boolean {
    const { m } = this, q = a.quem ?? ''; this.quietoHa = 0;
    if (q.startsWith('gente')) this.tocarGente(this.elenco[+q.slice(5)]);
    else if (q === 'mecanico' && this.mecanico) { this.mecanico.b.cutucar('corpo'); m.dizer('bloco', { vol: 0.8 }); this.falar(this.mecanico, sorte(VOZES.mecanico.susto), 0.7); }
    else if (q === 'snow') { m.snow.cutucar(); m.dizer('ganido', { vol: 0.6 }); }
    else if ((LISTA_DE_COMODOS as readonly string[]).includes(a.parte)) { m.dizer('toco', { vol: 0.5 }); this.aoTocarComodo(a.parte as ComodoId); }
    else { m.dizer('papelao', { vol: 0.45 }); if (a.ponto) m.sopros.soltar('poeira', a.ponto, D.set(0, 0.4, 1), 0.7); this.aoTocarComodo(null as never); }
    return true;
  }
  private tocarGente(a: Ator): void {
    a.b.cutucar(a.tipo === 'urso' ? 'barriga' : 'corpo'); this.m.dizer(ENCOSTA[a.tipo], { vol: 0.8 });
    if (a !== this.elenco[0]) { this.falar(a, sorte(VOZES[a.tipo].oi), 0.7); return; }
    this.toques++;
    if (this.toques >= TOQUES_DO_SEGREDO && !this.segredo) { this.toques = 0; this.encenar(true); return; }
    if (this.calmando) return; this.reagir(this.furia ? 'bravo' : this.humor === 'festa' ? 'feliz' : this.humor === 'greve' || this.humor === 'quebra' ? 'bravo' : this.toques % 3 ? 'susto' : 'fala');
  }
  /** A cara muda na hora, sem esperar o humor andar. `rumo` positivo é notícia boa. */
  sentir(rumo: number): void { if (rumo) this.reagir(rumo > 0 ? 'feliz' : 'bravo', 0.4); }
  private reagir(tom: Tom, folga = 0.25): void { const antes = this.reage; if (antes.t < folga && antes.tom === tom) return; this.reage = { t: 0, tom, forca: 1 }; if (this.calou <= 0) { this.calou = 0.7; const a = this.elenco[0]; if (a) this.falar(a, sorte(VOZES[a.tipo][tom]), 0.8); } }
  private pose(g: G.Gesto, i: number): void {
    this.cena.faz(this.palco, g, i);
    if (i) return;
    const { t, tom } = this.reage, k = janela(t, 0, tom === 'fala' ? 0.8 : 1.25, 0.1);
    if (k <= 0) return;
    const pulo = Math.max(0, Math.sin(limitar(t / 0.32, 0, 1) * Math.PI));
    if (tom === 'feliz') { G.cara(g, 'feliz', k); g.p.y += 0.28 * pulo; g.p.amassa *= 1 - 0.1 * janela(t, 0.3, 0.46, 0.06); } else if (tom === 'bravo') { G.cara(g, 'furioso', k); g.p.treme = Math.max(g.p.treme, 0.5 * k); g.p.frente += 0.12 * k; } else if (tom === 'susto') { G.cara(g, 'susto', k); g.p.y += 0.2 * pulo; }
    G.encara(g, k);
  }

  // ---------- a Snow na janela ----------
  private janelaDaSnow(dt: number): void {
    const c = this.m.partida?.cidade, { snow } = this.m;
    if (this.late < 0) { if (this.latiu || !c || this.tempo < 14 || !snowPronta(c) || !snow.pronta || this.foco) return; this.latiu = true; this.late = 0; snow.raiz.visible = true; snow.raiz.scale.setScalar(0.62); snow.raiz.userData.giro = -0.9; }
    const t = (this.late += dt), sobe = suave(t / 0.35) * (1 - suave((t - 3.4) / 0.35));
    snow.raiz.position.set(-1.75 * PALMO - 0.08, misturar(-0.35, 0.16, sobe), -3.55 * PALMO);
    snow.atualizar(dt, { anim: 'latir', t: Math.max(0, t - 0.3), camera: this.m.palco.camera.position });
    for (const x of [0.5, 1.15, 2.1]) if (t - dt < x && t >= x) { this.m.dizer('latido', { vol: 0.75 }); if (x === 0.5) this.reagir('susto'); }
    if (t > 3.9) { this.late = -1; snow.raiz.visible = false; snow.raiz.scale.setScalar(1); snow.raiz.position.set(0, 0, 0); snow.raiz.userData.giro = 0; }
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number): void {
    const m = this.morador;
    if (!m || !this.elenco.length) return;
    this.tempo += dt; this.reage.t += dt; this.calou -= dt; this.quietoHa += dt;
    const agora = clima(m), espera = ESPERA_DO_SEGREDO[m.tipo];
    // o humor virou outra coisa, ou a cena acabou
    const furia = this.zangado(m);
    if (this.furia && !furia) { this.furia = false; this.calmando = true; this.humor = agora; this.encenar(); }
    else if (furia && !this.furia) { this.furia = true; this.calmando = false; this.humor = agora; this.poeira(0, 0.3, 0.2, 0.9, 9); this.m.dizer('poeirada', { vol: 0.5 }); this.encenar(); }
    else if (this.calmando) { if (this.palco.t + dt >= this.cena.dura) { this.calmando = false; this.humor = agora; this.encenar(); } }
    else if (agora !== this.humor && !this.obras.size) { this.humor = agora; this.poeira(0, 0.3, 0.2, 0.9, 9); this.m.dizer('poeirada', { vol: 0.5 }); this.encenar(); }
    else if (this.palco.t + dt >= this.cena.dura) this.encenar(!this.segredo && !this.furia && !!espera && this.quietoHa > espera && ((this.quietoHa = 0), true));
    this.tocarObras(dt); this.consertar(dt); this.arrumar();
    this.palco.abrirQuadro(this.calmando && this.espera && this.palco.t > 0.25 ? 0 : dt);
    const cam = this.m.palco.camera.position, dono = this.elenco[0].b.raiz.position;
    this.elenco.forEach((a, i) => { a.roupa.avancar(dt); mover(a.b, dt, { t: this.palco.t, camera: cam, outro: i ? dono : this.elenco[1]?.b.raiz.position ?? null, pose: (g) => this.pose(g, i) }); });
    this.palco.fecharQuadro();
    // as manchas da massinha trocam de cor devagar, sem ninguém pedir
    if (m.tipo === 'massinha') { const f = this.casca?.getObjectByName('fundo') as THREE.Mesh | undefined; if (f) (f.material as THREE.MeshStandardMaterial).color.setHSL((this.tempo * 0.035) % 1, 0.75, 0.8); }
    this.desgracas(dt, this.tempo); this.clima(dt, this.tempo); this.janelaDaSnow(dt);
  }
}
