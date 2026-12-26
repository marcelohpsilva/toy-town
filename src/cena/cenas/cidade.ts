// A cidade: caixa de papelão, monte de sucata e quem mora nela. Cada toque vira uma ação da partida, e cada acontecimento da partida vira movimento e som.
import * as THREE from 'three';
import { sorteio } from '../../nucleo/matematica';
import type { Acontecimento, Ficha } from '../../partida';
import { naPorta, novaCidade, precoDaCasa, proximoPasso, semComeco, snowPronta, type Achado, type Boneco, type Cidade, type Servico } from '../../regras/cidade';
import { BRINQUEDOS } from '../../regras/conteudo';
import { MONTE, PREFEITURA } from '../../regras/precos';
import { Balao } from '../cidade/baloes';
import { Casinha, Plaquinha } from '../cidade/casas';
import { Maquete } from '../cidade/maquete';
import { Elenco, type Ator } from '../cidade/moradores';
import { Monte } from '../cidade/monte';
import { CORES_DE_SUCATA } from '../cidade/pecinhas';
import { CAIXA, LOTES, MONTE_EM, NA_CASA, NA_PORTA, PORTAO, VISTA, noLote } from '../cidade/planta';
import { VisitaDaSnow } from '../cidade/visita-da-snow';
import { CORO } from '../coro';
import type { Anim, Mundo } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena, type Alvo } from './cena';

const P = new THREE.Vector3(), D = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0.3);
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Quanto tempo sem toque até a seta aparecer. */
const PACIENCIA = 7;
/** Quem faz a demonstração no tutorial, e o aluguel que deixa na porta. Não mora em cidade nenhuma. */
const FIGURANTE: Boneco = { id: 1, tipo: 'urso', nome: BRINQUEDOS.urso.nomes[0], mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' }, GORJETA = 6;
/** Onde a grama não pode nascer: dentro da caixa, embaixo do monte, na varanda e na calçada. */
const semGrama = (x: number, z: number): boolean => (Math.abs(x) < CAIXA.x + 0.55 && z > CAIXA.z0 - 0.75 && z < 3) || Math.hypot(x - MONTE_EM.x, z - MONTE_EM.z) < MONTE_EM.r + 0.05 || (Math.abs(x) < 3.4 && z < -2.8 && z > -5.2) || (x > -0.4 && z >= 3 && z < 4.05);
const estatico = (o: THREE.Object3D | null, k: string): unknown => { for (; o; o = o.parent) if (o.userData[k] !== undefined) return o.userData[k]; return undefined; };

export class CenaCidade extends Cena {
  private raiz = new THREE.Group();
  private maquete: Maquete; private monte: Monte;
  readonly elenco: Elenco;
  private visita: VisitaDaSnow;
  private casas: (Casinha | null)[] = LOTES.map(() => null);
  private placas: Plaquinha[];
  private seta = new Balao(0.34);
  private vitrine = new THREE.Vector3();
  private agenda: { falta: number; faz: () => void }[] = [];
  private ocioso = 0; private fumaca = 1; private quem = '';
  private emCena = false;
  /** Tempo da abertura, quando a caixa cai no quintal pela primeira vez. Negativo: já passou. */
  private estreia = -1;
  private ficha: Ficha | null = null;
  /** A cidade de mentira onde o tutorial se representa. A de verdade espera, intacta. */
  private aula: Cidade | null = null;
  /** Para onde a seta do tutorial aponta. */
  private mira: { x: number; y: number; z: number } | null = null;
  /** O tutorial está para subir. Até lá a cena não aceita toques. */
  private vaiEnsinar = false;

  constructor(m: Mundo) {
    super(m);
    const env = m.reflexo;
    this.maquete = new Maquete(env); this.monte = new Monte(env); this.elenco = new Elenco(m); this.visita = new VisitaDaSnow(m);
    this.placas = LOTES.map((l, i) => { const p = new Plaquinha(String(precoDaCasa('caixa'))), o = noLote(i, { x: 0.02, z: -0.12 }); p.raiz.position.set(o.x, CAIXA.chao, o.z); p.raiz.rotation.y = -l.lado * 0.1; p.raiz.userData.lote = i; return p; });
    this.raiz.add(this.maquete.grupo, this.monte.raiz, this.monte.voadoras, this.elenco.grupo, this.seta.sprite, ...this.placas.map((p) => p.raiz));
    this.raiz.visible = false; m.quintal.cena.add(this.raiz);
    this.elenco.aoChegar = (a) => this.chegou(a);
    this.elenco.chama = (a) => this.chamando(a);
    this.elenco.trambolho.aoDespejar = (de, cheio) => this.despejar(de, cheio);
    m.partida?.ouvir((a) => this.acontecer(a));
  }
  private get cidade(): Cidade | null { return this.aula ?? this.m.partida?.cidade ?? null; }
  private agendar(falta: number, faz: () => void): void { this.agenda.push({ falta, faz }); }

  // ---------- entrar e sair ----------
  entrar(anim: Anim, trocou: boolean): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = true;
    if (trocou) {
      q.esconderCidade(true); q.cortarGrama(semGrama); for (const r of q.robos) r.visible = false;
      q.focarSombra(0, 0.35, 3.75);
      this.enquadrar();
      this.refazer(this.quem !== (this.cidade?.id ?? ''));
    }
    if (anim === 'coro') this.elenco.comecarCoro();
  }
  override sair(): void {
    const { quintal: q } = this.m;
    this.raiz.visible = this.emCena = false; this.agenda = []; this.ficha = null;
    this.aula = this.mira = null; this.vaiEnsinar = false;
    this.visita.parar(); this.elenco.trambolho.estacionar();
    q.esconderCidade(false); q.cortarGrama(null);
  }
  duracao(anim: Anim): number { return anim === 'coro' ? CORO.fim : anim === 'tonto' ? 5 : 1e9; }
  override voltas(anim: Anim): number { return anim === 'coro' || anim === 'tonto' ? 1 : Infinity; }
  override queixa(motivo: Motivo): Anim | null {
    if (this.estreia >= 0 || this.aula || !this.elenco.gente.some((a) => a.papel === 'mora')) return null;
    if (motivo === 'abandono') { this.elenco.onda(0, 4, 0.7); return null; }
    if (motivo === 'volta') { this.elenco.onda(0, 4, 1); return null; }
    return motivo === 'giro' ? 'tonto' : 'coro';
  }
  /** Um passo por vez, enquanto o jogador olha o letreiro: monta bonecos de reserva. */
  adiantar(): boolean { return this.elenco.adiantar(); }

  /** A câmera vai para onde a ficha aberta fala. */
  mostrarFicha(f: Ficha | null): void {
    const antes = this.ficha, mudou = f?.tipo !== antes?.tipo || JSON.stringify(f) !== JSON.stringify(antes);
    this.ficha = f;
    if (f?.tipo === 'tutorial') { if (mudou) this.ensinar(f.passo); } else if (this.aula) this.fimDaAula();
    if (mudou) this.enquadrar(false);
  }
  private enquadrar(voltar = true): void {
    const f = this.ficha, perto = (x: number, y: number, z: number, l: number, a: number, elevacao: number): Enquadro => ({ x, y, z, meiaLargura: l, meiaAltura: a, elevacao, folga: 0.95 });
    let e: Enquadro = { ...VISTA, passeia: { x: 1.1, z: 1.7 } };
    if (f?.tipo === 'construir' && f.lote !== null) { const l = LOTES[f.lote]; e = perto(l.x * 0.86, 0.3, l.z + 0.1, 1.15, 0.92, 0.72); }
    else if (f?.tipo === 'portao') e = perto(0, 0.75, PORTAO.z, 1.5, 0.95, 0.42);
    else if (f?.tipo === 'maquina') e = perto(0.2, 0.35, 3.1, 1.3, 0.8, 0.5);
    else if (f?.tipo === 'tutorial') e = [perto(0, 0.1, 0.75, 2.9, 3.2, 0.72), perto(-0.4, 0.3, 2.5, 1.42, 0.8, 0.5), perto(LOTES[0].x * 0.86, 0.3, LOTES[0].z - 0.42, 1.15, 0.92, 0.72), perto(0, 0.75, PORTAO.z, 1.5, 0.95, 0.42)][f.passo];
    this.m.palco.enquadrar(e, voltar);
  }

  /** A próxima cidade que aparecer acabou de ganhar nome: um giz escreve na hora. */
  aEscrever = false;
  // ---------- a cidade das regras aparece aqui ----------
  /** Confere casa por casa e brinquedo por brinquedo. `ja`: tudo no lugar de uma vez, sem cerimônia. */
  private refazer(ja: boolean): void {
    const c = this.cidade, m = this.m;
    // cada cidade conta os brinquedos do um em diante: a gente de uma nunca vira a da outra
    if (this.quem !== (c?.id ?? '')) this.elenco.esvaziar();
    this.quem = c?.id ?? '';
    let dura = 0;
    if (c && this.aEscrever) { dura = this.maquete.escrever(c.nome); for (let q = 0; q < dura; q += 0.62) m.dizer('giz', { vol: 0.9 }, q); m.dizer('achado', { tom: 2 }, dura + 0.1); this.ocioso = 0; } else this.maquete.batizar(c?.nome ?? '');
    this.aEscrever = false;
    this.maquete.escreverPlaca(PREFEITURA[1].preco.toLocaleString('pt-BR'));
    LOTES.forEach((_, i) => {
      const casa = c?.areas.caixa?.[i] ?? null, v = this.casas[i];
      if (v && v.modelo !== casa?.modelo) { this.raiz.remove(v.raiz); this.casas[i] = null; }
      if (casa && !this.casas[i]) this.porCasa(i, casa.modelo);
      this.placas[i].raiz.visible = !!c && !casa;
    });
    // as que estavam no ar já são do jogador: o contador mostra todas
    if (ja) { m.gudes.esvaziarTudo(); m.aCaminho = 0; m.aoNotar(); this.agenda = []; this.vaiEnsinar = false; this.visita.parar(); }
    this.monte.encher(c ? c.monte.punhados / MONTE.cabe : 0, ja);
    this.elenco.trambolho.estacionar();
    if (c) this.elenco.sincronizar(c, ja);
    this.portas();
    // cidade que ainda não começou abre com o tutorial, assim que o giz termina
    if (c && !this.aula && !this.vaiEnsinar && semComeco(c)) { this.vaiEnsinar = true; this.agendar(dura + 0.7, () => { this.vaiEnsinar = false; if (semComeco(c)) m.abrirFicha({ tipo: 'tutorial', passo: 0 }); }); }
  }
  private porCasa(i: number, modelo: Casinha['modelo']): Casinha {
    const v = new Casinha(modelo, i, this.m.reflexo), o = noLote(i, NA_CASA);
    v.raiz.position.set(o.x, CAIXA.chao, o.z); v.raiz.rotation.y = -LOTES[i].lado * 0.16; v.raiz.userData.lote = i;
    this.casas[i] = v; this.raiz.add(v.raiz);
    return v;
  }
  private portas(): void {
    this.cidade?.areas.caixa?.forEach((casa, i) => { const o = noLote(i, NA_PORTA); this.m.gudes.porta(`c${i}`, { x: o.x, y: CAIXA.chao, z: o.z }, casa && !this.casas[i]?.montando ? casa.guardado + 1e-6 : 0); });
  }
  private sujeira(): void { const c = this.cidade; if (c) this.monte.encher((c.monte.punhados - this.elenco.trambolho.devendo) / MONTE.cabe); }

  private acontecer(a: Acontecimento): void {
    const { m, elenco } = this, c = this.cidade;
    if (a.que === 'abriu') { if (!this.emCena) this.quem = ''; else if (this.aula && this.ficha?.tipo === 'tutorial') this.ensinar(this.ficha.passo, true); else this.refazer(true); return; }
    if (!this.emCena || !c || this.aula) return;
    if (a.que === 'passou') {
      const p = a.passagem;
      if (p.punhados) { elenco.trambolho.devendo += p.punhados; }
      if (p.enguicou) { elenco.sincronizar(c); const x = elenco.ator(p.enguicou.id); if (x) elenco.assustar(x); m.recado(`${p.enguicou.nome} enguiçou e foi para a oficina.`, 'maos'); }
      if (p.aluguel || p.punhados) { this.portas(); this.sujeira(); }
    } else if (a.que === 'cavou') this.cavado(a.achado);
    else if (a.que === 'recolheu') {
      const casa = this.casas[a.lote];
      m.gudes.recolher(`c${a.lote}`, m.pontoDoContador, m.creditar(a.quantas));
      casa?.balancar(); m.dizer('portinha', { vol: 0.5 });
      const dono = elenco.gente.find((x) => x.papel === 'mora' && x.vaga === a.lote && !x.anda);
      if (dono) elenco.pular(dono, 0.08, 0.7, false, true);
    } else if (a.que === 'construiu') this.construir(a.lote, a.modelo, a.custou);
    else if (a.que === 'snow') m.estourarGudes(P.copy(this.caiu), a.quantas);
    else if (a.que === 'corda') elenco.trambolho.estacionar();
    else if (a.que === 'mudou' || a.que === 'entregou') { this.maquete.batizar(c.nome); elenco.sincronizar(c); for (const x of elenco.gente) x.roupa.vestir(x.quem, x.estragos.includes('desbotado') ? 'tudo' : []); }
  }

  // ---------- o que o dedo encontra ----------
  override alvo(px: number, py: number): Alvo | null {
    const achou = (parte: string, ponto: THREE.Vector3 | null, objeto: THREE.Object3D | null, quem = 'lugar'): Alvo => ({ quem, parte, ponto: ponto?.clone() ?? null, objeto });
    if (this.estreando) return achou('nada', null, null);
    const a = this.elenco.alvo(px, py);
    if (a) return achou('corpo', P.set(a.x, 0.4, a.z), a.b.raiz, 'morador');
    // a pilha na porta é menor que um dedo
    for (let i = 0; i < LOTES.length; i++) if (this.m.gudes.naPorta(`c${i}`)) { const o = noLote(i, NA_PORTA), [x, y] = this.m.naTela(P.set(o.x, 0.12, o.z)); if (Math.hypot(x - px, y - py) < 30) return achou('casinha', P, this.casas[i]?.raiz ?? null); }
    for (const h of this.m.raio(px, py).intersectObjects([this.raiz, this.m.snow.raiz, ...this.m.quintal.cena.children.filter((o) => o.userData.parte === 'grama')], true)) {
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
    const lote = estatico(alvo.objeto, 'lote') as number | undefined;
    if (this.aula) { this.brincar(alvo, lote); return true; }
    if (alvo.quem === 'snow') { this.tocarNaSnow(); return true; }
    if (alvo.quem === 'grama') { if (alvo.ponto) { m.quintal.soltarFolhas(alvo.ponto); m.dizer('chuteDeGrama', { vol: 0.6, tom: 2 }); elenco.chamarAtencao(alvo.ponto, 2.4); } m.abrirFicha(null); return true; }
    if (alvo.quem === 'morador') { const a = elenco.gente.find((x) => x.b.raiz === alvo.objeto); if (a) this.tocarBoneco(a); return true; }
    if (alvo.parte === 'monte') { m.abrirFicha(null); p.cavar(); }
    else if (alvo.parte === 'casinha' && lote !== undefined) this.tocarCasa(lote);
    else if (alvo.parte === 'placa' && lote !== undefined) { this.placas[lote].pular(); m.dizer('toco', { vol: 0.8 }); m.abrirFicha({ tipo: 'construir', lote }); }
    else if (alvo.parte === 'portao' || alvo.parte === 'varanda') { this.maquete.sacudirPortao(); m.dizer('portaTrancada'); m.abrirFicha({ tipo: 'portao' }); }
    else if (alvo.parte === 'papelao' || alvo.parte === 'letreiro') { m.dizer('papelao', { vol: 0.6 }); if (alvo.ponto) { m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); elenco.chamarAtencao(alvo.ponto, 1.3); } m.abrirFicha(null); }
    return true;
  }
  private tocarBoneco(a: Ator): void {
    const { m, elenco } = this, p = m.partida!;
    elenco.cutucar(a);
    if (a.servico !== null) { m.pedirOficina(a.servico); return; }
    if (a.papel === 'maquina') { if (!this.elenco.trambolho.trabalhando) m.pedirOficina('corda'); else m.abrirFicha({ tipo: 'maquina' }); }
    else if (a.papel === 'espera') m.abrirFicha({ tipo: 'construir', lote: a.vaga });
    else if (a.papel === 'mora') { if (!a.anda) p.recolher(a.vaga); m.abrirFicha({ tipo: 'morador', id: a.quem.id }); }
  }
  private tocarCasa(i: number): void {
    const { m } = this, casa = this.casas[i];
    if (!casa || casa.montando) return;
    if (m.partida!.recolher(i)) { m.abrirFicha(null); return; }
    casa.balancar(); m.dizer('papelao', { vol: 0.5, tom: 3 }); m.sopros.soltar('vapor', casa.chamine(P), D.set(0, 1, 0), 1);
    const dono = this.elenco.gente.find((x) => x.papel === 'mora' && x.vaga === i);
    if (dono) { this.elenco.assustar(dono, 0.1); m.abrirFicha({ tipo: 'morador', id: dono.quem.id }); }
  }
  private caiu = new THREE.Vector3();
  private tocarNaSnow(): void {
    const { m } = this, q = this.visita.derrubar();
    m.dizer('aperto');
    if (!q) return;
    m.som?.calar(0.05); m.dizer('panico', { vol: 0.5, tom: -5 }, 0.1);
    this.caiu.copy(q.de); this.monte.lancar(q.forma, q.de, 0.9);
    m.partida!.derrubar();
  }

  // ---------- acontecimentos ----------
  private cavado(a: Achado | null): void {
    const { m, monte, elenco } = this, c = this.cidade!;
    if (!a) { monte.tremer(); m.dizer('semBolinhas'); m.sopros.soltar('poeira', monte.topo, CIMA, 1); m.recado(c.maquina?.pronta ? 'Acabou. O Trambolho traz mais, se tiver corda.' : 'O monte acabou.', 'pa'); return; }
    monte.cavar(); m.dizer('cavar'); m.sopros.soltar('poeira', monte.topo, CIMA, 1); this.sujeira();
    monte.mostrar(a.forma, sorte(CORES_DE_SUCATA));
    if (a.que === 'bolinhas') { m.recado(a.coisa); m.estourarGudes(monte.topo, a.quantas); m.dizer('achado', { vol: 0.7 }, 0.1); return; }
    const { quem } = a.servico;
    m.dizer('surge', { vol: 0.8 }, 0.1);
    this.agendar(0.34, () => { monte.tremer(); elenco.sincronizar(c, false, monte.topo); m.dizer('tada', { vol: 0.9 }); m.palco.tremer(0.5); m.recado(a.que === 'maquina' ? 'Um robô de corda, em pedaços. É o Trambolho.' : `${quem.nome}! ${BRINQUEDOS[quem.tipo].nome}, com defeito.`, 'maos'); });
  }
  /** O Trambolho virou o saco. */
  private despejar(de: THREE.Vector3, cheio: boolean): void {
    const n = cheio ? 9 : 1;
    for (let i = 0; i < n; i++) this.monte.lancar(sorte(['tampinha', 'botao', 'lata', 'bloco', 'rolha', 'engrenagem'] as const), P.copy(de).add(D.set(0, 0.05 * i, 0)), 0.55, -1.5);
    this.m.dizer(cheio ? 'cavar' : 'petiscoCai', { vol: cheio ? 0.7 : 0.5 }); if (!cheio) this.m.dizer('bipDesculpa', { vol: 0.35, tom: -4 }, 0.3);
    this.agendar(0.4, () => { if (cheio) this.monte.tremer(); this.sujeira(); });
  }
  private construir(lote: number, modelo: Casinha['modelo'], custou: number): void {
    const { m } = this, o = noLote(lote, NA_CASA), chao = new THREE.Vector3(o.x, 0.1, o.z);
    if (custou) m.gudes.pagar(m.pontoDoContador, chao, custou, (i) => m.dizer('gude', { vol: 0.4, tom: -i % 5 }));
    this.placas[lote].raiz.visible = false; m.dizer('compra', { vol: 0.8 }); m.sopros.soltar('poeira', chao, CIMA, 1);
    this.agendar(0.5, () => {
      const casa = this.porCasa(lote, modelo);
      casa.montar(); m.dizer(modelo === 'papelao' ? 'casaPapelao' : 'casaCarretel');
      this.agendar(0.4, () => m.palco.tremer(0.35));
      this.agendar(1.15, () => { for (const s of [-1, 1]) m.sopros.soltar('estrela', P.set(o.x + 0.2 * s, 0.9, o.z), D.set(s, 1, 0.5), 1); m.dizer('consertou', { vol: 0.7 }); });
      this.agendar(1.55, () => { const c = this.cidade; if (c) this.elenco.sincronizar(c); this.portas(); });
    });
  }
  private chegou(a: Ator): void {
    const { m } = this;
    if (a.papel !== 'mora' || !a.mala) return;
    this.elenco.largarMala(a); this.elenco.comemorar(a); this.casas[a.vaga]?.balancar();
    m.dizer('mudanca', { vol: 0.8 }); for (const s of [-1, 1]) m.sopros.soltar('estrela', P.set(a.x + 0.15 * s, 0.6, a.z), D.set(s, 1, 0.6), 1);
    this.elenco.chamarAtencao(P, 2.5, a);
    if (this.aula) this.agendar(0.7, () => this.pagarAluguel());
  }

  // ---------- tutorial ----------
  /** Cada passo é uma cena curta com um urso de demonstração. Quem adianta no meio encontra o passo seguinte já armado. */
  private ensinar(passo: number, refaz = false): void {
    const { m, monte, elenco } = this, real = m.partida?.cidade;
    if (!real) return;
    if (!this.aula) { this.aula = novaCidade('tutorial', real.nome, 0); refaz = true; }
    const c = this.aula, casas = c.areas.caixa!, servico: Servico = { id: 2, origem: 'monte', quem: FIGURANTE, estragos: ['descosturado'], feitos: [] };
    const mudarSe = () => { c.esperando = []; c.moradores = [{ ...FIGURANTE, consertado: 0 }]; casas[0] = { modelo: 'papelao', nivel: 1, morador: FIGURANTE.id, guardado: 0 }; };
    const cena = (falta: number, faz: () => void) => this.agendar(falta, () => { faz(); elenco.sincronizar(c, false, monte.topo); });
    this.agenda = []; this.mira = null;
    c.oficina = []; c.moradores = []; c.esperando = passo === 2 ? [FIGURANTE] : []; casas.fill(null);
    if (passo === 3) mudarSe();
    if (refaz || passo === 3 || elenco.ator(FIGURANTE.id)?.voo) this.refazer(true); else elenco.sincronizar(c);
    if (passo === 1) {
      this.mira = { x: MONTE_EM.x, y: monte.topo.y + 0.16, z: MONTE_EM.z };
      this.agendar(1, () => { this.mira = null; monte.cavar(); m.dizer('cavar'); m.sopros.soltar('poeira', monte.topo, CIMA, 1); monte.mostrar('botao', CORES_DE_SUCATA[0]); });
      cena(1.34, () => { c.oficina = [servico]; monte.tremer(); m.dizer('tada', { vol: 0.8 }); });
      cena(4.3, () => { servico.feitos = ['descosturado']; m.dizer('consertou', { vol: 0.8 }); const a = elenco.ator(FIGURANTE.id); if (a) { elenco.comemorar(a); for (const s of [-1, 1]) m.sopros.soltar('estrela', P.set(a.x + 0.15 * s, 0.6, a.z), D.set(s, 1, 0.6), 1); } });
      cena(5.8, () => { c.oficina = []; c.esperando = [FIGURANTE]; });
    } else if (passo === 2) this.agendar(0.8, () => { mudarSe(); this.construir(0, 'papelao', 0); });
    else if (passo === 3) this.agendar(0.6, () => { this.maquete.sacudirPortao(); m.dizer('portaTrancada'); this.mira = { x: 0, y: 1.34, z: PORTAO.z + 0.1 }; });
  }
  /** O urso entrou em casa: o primeiro aluguel aparece na porta. */
  private pagarAluguel(): void {
    const o = noLote(0, NA_PORTA);
    this.aula!.areas.caixa![0]!.guardado = GORJETA; this.portas(); this.mira = { x: o.x, y: 0.34, z: o.z };
    for (let i = 0; i < 3; i++) this.m.dizer('gude', { vol: 0.5, tom: i * 3 }, i * 0.09);
  }
  /** Some a demonstração e volta a cidade de quem joga. Se ela ainda está vazia, a seta aponta o monte na hora. */
  private fimDaAula(): void { this.aula = this.mira = null; this.refazer(true); this.ocioso = this.cidade?.monte.cavados ? 0 : PACIENCIA; }
  /** Durante o tutorial tudo reage ao dedo, mas nada conta. */
  private brincar(alvo: Alvo, lote: number | undefined): void {
    const { m, elenco } = this, a = elenco.gente.find((x) => x.b.raiz === alvo.objeto);
    if (a) elenco.cutucar(a);
    else if (alvo.parte === 'monte') { this.monte.tremer(); m.dizer('cavar', { vol: 0.5 }); }
    else if (alvo.parte === 'casinha' && lote !== undefined) { this.casas[lote]?.balancar(); m.dizer('portinha', { vol: 0.5 }); if (m.gudes.recolher(`c${lote}`, m.pontoDoContador)) { this.aula!.areas.caixa![lote]!.guardado = 0; this.mira = null; } }
    else if (alvo.parte === 'placa' && lote !== undefined) { this.placas[lote].pular(); m.dizer('toco', { vol: 0.8 }); }
    else if (alvo.parte === 'portao' || alvo.parte === 'varanda') { this.maquete.sacudirPortao(); m.dizer('portaTrancada'); }
    else if (alvo.quem === 'grama') { if (alvo.ponto) m.quintal.soltarFolhas(alvo.ponto); m.dizer('chuteDeGrama', { vol: 0.6, tom: 2 }); }
    else { m.dizer('papelao', { vol: 0.6 }); if (alvo.ponto) m.sopros.soltar('poeira', alvo.ponto, CIMA, 0.7); }
  }

  // ---------- próximo passo ----------
  private passo = '' as ReturnType<typeof proximoPasso> | '';
  /** De 0 a 1: quanto o balão de alguém deve pular para chamar o dedo. */
  private chamando(a: Ator): number {
    if (this.ocioso < PACIENCIA || this.ficha) return 0;
    return (this.passo === 'consertar' && a.servico !== null) || (this.passo === 'corda' && a.papel === 'maquina') || (this.passo === 'construir' && a.papel === 'espera') ? 1 : 0;
  }
  private apontar(dt: number): void {
    const c = this.cidade; let em: { x: number; y: number; z: number } | null = null;
    this.passo = c ? proximoPasso(c) : '';
    if (this.aula) em = this.mira;
    else if (c && this.ocioso > PACIENCIA && !this.ficha) {
      if (this.passo === 'cavar') em = { x: MONTE_EM.x, y: this.monte.topo.y + 0.16, z: MONTE_EM.z };
      else if (this.passo === 'recolher') { const n = c.areas.caixa!.map((x) => x?.guardado ?? 0), i = n.indexOf(Math.max(...n)), o = noLote(i, NA_PORTA); em = { x: o.x, y: 0.34, z: o.z }; }
      else if (this.passo === 'construir' && !c.esperando.length) { const i = c.areas.caixa!.findIndex((x) => !x); if (i >= 0) em = { x: LOTES[i].x, y: 0.72, z: LOTES[i].z }; }
    }
    this.seta.mostrar(em ? 'seta' : null, '#ffd23c');
    if (em) this.seta.avancar(dt, em.x, em.y, em.z, 1); else this.seta.avancar(dt, this.seta.sprite.position.x, this.seta.sprite.position.y, this.seta.sprite.position.z);
  }
  /** Chamado quando a cidade nasce: a caixa cai do céu e o monte se espalha. Devolve quanto dura. */
  get estreando(): boolean { return this.estreia >= 0 || this.vaiEnsinar; }
  estrear(): number { this.estreia = 0; this.monte.encher(0, true); this.maquete.batizar(''); return 3.6; }
  private abrirCaixa(dt: number): void {
    const antes = this.estreia, t = (this.estreia += dt), { m, monte } = this, passou = (x: number) => antes < x && t >= x, g = this.maquete.grupo;
    const cai = Math.min(1, t / 0.55), v = t - 0.55, k = v > 0 ? Math.exp(-v * 5) * Math.cos(v * 21) : 0;
    this.monte.raiz.visible = t > 1.3; this.placas.forEach((p, i) => { p.raiz.visible = t > 2.9 && !this.casas[i]; });
    g.position.y = 7 * (1 - cai * cai); g.scale.set(1 + 0.05 * k, 1 - 0.16 * k, 1 + 0.05 * k); g.rotation.y = 0.5 * (1 - cai);
    if (passou(0.55)) { m.dizer('caixaCai'); m.palco.tremer(1.6); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.sopros.soltar('poeira', P.set(2 * Math.cos(a), 0.06, 2.3 * Math.sin(a)), D.set(Math.cos(a), 0.5, Math.sin(a)), 1.4); } }
    if (t > 1.3 && t < 2.5) { this.chove -= dt; if (this.chove < 0) { this.chove = 0.05; monte.lancar(sorte(['tampinha', 'botao', 'dado', 'lata', 'roda', 'carretel', 'mola', 'bloco', 'meia'] as const), P.set(MONTE_EM.x + 0.5 * (CH() - 0.5), 1.9 + 0.4 * CH(), MONTE_EM.z + 0.4 * (CH() - 0.5)), 0.25); } }
    if (passou(1.35)) { m.dizer('cavar'); monte.encher((this.cidade?.monte.punhados ?? 11) / MONTE.cabe); }
    if (passou(1.8)) m.dizer('cavar', { tom: -2 });
    if (passou(2.9)) this.placas.forEach((p, i) => { p.pular(); m.dizer('toco', { vol: 0.5, tom: i }, i * 0.07); });
    if (t > 3.6) { this.estreia = -1; g.position.y = 0; g.scale.set(1, 1, 1); g.rotation.y = 0; }
  }
  private chove = 0;

  // ---------- quadro a quadro ----------
  avancar(dt: number, t: number, anim: Anim): void {
    const { m, elenco } = this, { palco } = m, livre = anim === 'parado', c = this.cidade;
    this.ocioso += dt;
    for (const x of [...this.agenda]) if ((x.falta -= dt) <= 0) { this.agenda.splice(this.agenda.indexOf(x), 1); x.faz(); }
    if (this.estreia >= 0) this.abrirCaixa(dt);
    this.maquete.avancar(dt, t);
    for (const casa of this.casas) casa?.avancar(dt);
    const chama = c && c.esperando.length && c.bolinhas >= precoDaCasa('caixa') ? 1 : 0;
    this.placas.forEach((p, i) => p.avancar(dt, chama * Math.max(0, Math.sin(t * 5 - i * 0.6))));
    m.vidro.noMundo(0, 0.12, palco.distancia * 0.56, this.vitrine);
    this.monte.avancar(dt, this.vitrine);
    elenco.avancar(dt, t, anim);
    // chaminés de quem está em casa
    if ((this.fumaca -= dt) < 0) { this.fumaca = 0.5 + 0.5 * Math.random(); const l = this.casas.filter((x, i): x is Casinha => !!x && !x.montando && c?.areas.caixa?.[i]?.morador != null); if (l.length) m.sopros.soltar('vapor', sorte(l).chamine(P), D.set(0.15, 1, 0), 0.5); }
    // a Snow só passa quando a calçada está livre
    const passeio = elenco.trambolho.fase;
    if (livre && c && !this.ficha && !this.visita.passando && snowPronta(c) && c.monte.cavados > 2 && (passeio === 'fora' || passeio === 'parado')) { this.visita.comecar(); if (this.visita.passando) { m.dizer('latido', { vol: 0.5 }); this.ocioso = 0; } }
    if (this.visita.passando) { this.visita.avancar(dt); elenco.chamarAtencao(P.copy(m.snow.raiz.position).setY(0.8), 9); }
    this.apontar(dt);
    palco.passo.x = palco.passo.z = 0;
    m.quintal.animar(dt, t, false);
  }
  /** Quantas bolinhas esperam nas portas: a interface mostra no botão de recolher. */
  get esperando(): number { const c = this.cidade; return c ? naPorta(c) : 0; }
}
const CH = sorteio(5);
