// A oficina do jogo: põe na bancada quem chegou quebrado, com a cor e o estrago dele, e leva o jogador de um conserto ao outro até entregar.
import * as THREE from 'three';
import type { Servico, Boneco } from '../../regras/cidade';
import { BRINQUEDOS, ESTRAGOS, FERRAMENTA, type Estrago, type FerramentaId, type Tipo } from '../../regras/conteudo';
import { faltaConsertar, type Entrega } from '../../regras/oficina';
import { CORDA, FERRAMENTAS, type Moeda } from '../../regras/precos';
import type { Anim, AnimConserto, Mundo } from '../mundo';
import { Bancada, semGrama } from '../oficina/bancada';
import type { Alvo } from './cena';
import { CenaDeGestos } from './consertos/base';
import type { ChaveGrande } from './consertos/chave';
import { INTEIRO, Paciente } from './consertos/paciente';
import type { Pintar } from './consertos/pintar';

/** O que o jogador veio fazer: um serviço da fila, uma pintura por gosto ou dar corda no Trambolho. */
export type Trabalho = { que: 'servico'; id: number } | { que: 'pintura'; id: number } | { que: 'corda' };
const GESTO_DE: Record<Estrago, AnimConserto> = { sujo: 'limpar', desmontado: 'encaixar', amassado: 'martelar', descosturado: 'costurar', frouxo: 'parafusar', emperrado: 'corda', desbotado: 'pintar' };
/** Segundos entre o conserto ficar pronto e a vez do próximo. Uns já comemoram sozinhos; outros deixam o dedo brincar mais um pouco. */
const ESPERA: Record<Estrago, number> = { sujo: 0, desmontado: 0, amassado: 0, descosturado: 0.2, frouxo: 1.7, emperrado: 2.4, desbotado: Infinity };
const P = new THREE.Vector3(), D = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0.3);

export class CenaOficina extends CenaDeGestos {
  trabalho: Trabalho | null = null;
  servico: Servico | null = null;
  quem: Boneco | null = null;
  /** O estrago em que se está mexendo. */
  atual: Estrago | null = null;
  /** `passa` troca de gesto atrás da poeira; `festa` é o brinquedo inteiro outra vez. */
  fase: 'gesto' | 'passa' | 'festa' = 'gesto';
  /** O Trambolho saiu correndo: a oficina ficou vazia. */
  aoSair: () => void = () => {};
  private tf = 0; private esperou = 0; private frase = ''; private abriu = false; private entrega: Entrega | null = null;
  /** O que ainda vai estourar do brinquedo pronto e correr para os contadores. */
  private creditos: { moeda: Moeda; quantas: number; conta: (i: number, de: number) => void }[] = [];
 
  private bancada: Bancada | null = null; private paciente: Paciente | null = null;
  /** Pedaços já pintados de quem saiu da oficina no meio da pintura. */
  private pintados = new WeakMap<Servico, Set<string>>();
  constructor(m: Mundo) { super(m); }

  /** Diz o que fazer antes de a cena abrir. */
  preparar(t: Trabalho): void { this.trabalho = t; }
  /** O trabalho ainda existe? A cidade pode ter mudado por fora. */
  get vale(): boolean {
    const p = this.m.partida, t = this.trabalho, c = p?.cidade;
    if (!c || !t) return false;
    return t.que === 'servico' ? this.fase === 'festa' || c.oficina.some((s) => s.id === t.id) : t.que === 'pintura' ? c.moradores.some((b) => b.id === t.id) : !!c.maquina?.pronta;
  }
  get tipo(): Tipo { return this.quem?.tipo ?? 'robo'; }
  get pintura(): Pintar | null { return this.gesto && (this.atual === 'desbotado' || this.trabalho?.que === 'pintura') && this.fase === 'gesto' ? (this.gesto as Pintar) : null; }
  get corda(): ChaveGrande | null { return this.trabalho?.que === 'corda' && this.gesto ? (this.gesto as ChaveGrande) : null; }
  override get dica(): string { return this.fase === 'gesto' ? super.dica : ''; }

  // ---------- entrar e sair ----------
  entrar(_anim: Anim, trocou: boolean): void {
    const { quintal: q } = this.m, p = this.m.partida, c = p?.cidade, t = this.trabalho;
    if (trocou) {
      if (!this.bancada) { this.bancada = new Bancada(this.m.reflexo); q.cena.add(this.bancada.raiz); }
      this.bancada.raiz.visible = true;
      q.esconderCidade(true); q.cortarGrama(semGrama); q.focarSombra(0, 0.05, 1.5);
    }
    // de um serviço direto para o outro a cena não fecha: quem acabou de ficar pronto precisa descer da bancada
    this.paciente?.tirar(); this.paciente = null;
    this.fase = 'gesto'; this.tf = this.esperou = 0; this.abriu = false; this.entrega = null; this.atual = null; this.servico = null; this.quem = null; this.frase = '';
    if (!c || !t) return;
    this.bancada!.equipar(c.ferramentas);
    if (t.que === 'corda') { if (c.maquina?.pronta) this.comecarCorda(); }
    else if (t.que === 'pintura') { this.quem = p!.achar(t.id); if (this.quem) { this.vestir([]); this.comecarPintura([]); } }
    else { this.servico = c.oficina.find((s) => s.id === t.id) ?? null; this.quem = this.servico?.quem ?? null; if (this.servico) this.comecar(faltaConsertar(this.servico)[0] ?? null); }
    this.m.palco.enquadrar(this.gesto?.enquadro ?? INTEIRO[this.tipo]); this.m.palco.moverCamera(0);
  }
  override sair(): void {
    const { quintal: q } = this.m;
    super.sair();
    this.paciente?.tirar(); this.paciente = null;
    if (this.bancada) this.bancada.raiz.visible = false;
    this.m.despir();
    q.esconderCidade(false); q.cortarGrama(null);
  }
  /** Põe no boneco de perto a cara de quem está na bancada. `agora` é o estrago que o próprio gesto vai mostrar. */
  private vestir(falta: Estrago[], agora: Estrago | null = null): void {
    const r = this.m.roupa(this.tipo), sem = falta.includes('desbotado') ? this.semCor() : [];
    r.vestir(this.quem!, sem); r.estragar(falta.filter((e) => e !== agora));
  }
  private semCor(): string[] { const feitos = this.pintados.get(this.servico!); return BRINQUEDOS[this.tipo].pedacos.filter((p) => !feitos?.has(p)); }

  // ---------- um conserto depois do outro ----------
  private comecar(e: Estrago | null): void {
    const { m } = this, s = this.servico!;
    this.atual = e; this.fase = 'gesto'; this.tf = this.esperou = 0;
    if (!e) { this.festejar(); return; }
    this.vestir(faltaConsertar(s), e);
    this.bancada!.usar(ESTRAGOS[e].ferramenta);
    // a caixinha de música quer silêncio em volta
    m.som?.musica(e === 'emperrado' ? false : m.comMusica);
    if (e === 'desbotado') this.comecarPintura(this.semCor()); else this.trocar(GESTO_DE[e], this.tipo, false);
    m.palco.enquadrar(this.gesto!.enquadro, false);
  }
  private comecarPintura(falta: string[]): void {
    const p = this.m.partida!, quem = this.quem!, s = this.servico;
    this.bancada!.usar('tintas');
    this.trocar('pintar', this.tipo, false, (g) => {
      const t = g as Pintar;
      t.receber(quem.cores, falta);
      t.aoPintar = (pedaco, cor) => {
        if (s) { const l = this.pintados.get(s) ?? new Set<string>(); l.add(pedaco); this.pintados.set(s, l); }
        p.pintar(quem, pedaco, cor);
      };
    });
  }
  private comecarCorda(): void {
    const p = this.m.partida!, q = p.cidade!.maquina!;
    this.quem = q.quem; this.vestir([]); this.bancada!.usar(null);
    this.trocar('chave', 'robo', false, (g) => {
      const c = g as ChaveGrande;
      c.nivel = q.corda / CORDA.cheia;
      c.aoGirar = (voltas) => { p.darCorda(voltas); const n = q.corda / CORDA.cheia; return n > 0.995 ? 1 : n; };
      c.aoIr = () => this.aoSair();
    });
  }
  /** O jogador aprovou a pintura de quem chegou desbotado. */
  aprovar(): void { if (this.fase === 'gesto' && this.atual === 'desbotado' && this.gesto?.pronto) this.concluir(); }
  private concluir(): void {
    const { m } = this, s = this.servico!, e = this.atual!;
    m.partida!.consertar(s.id, e);
    this.fase = 'passa'; this.tf = 0;
    this.bancada!.usar(null); m.vidro.escorrer();
    m.dizer('surge', { vol: 0.8, tom: 3 }, 0.02);
    m.aoNotar();
  }
  private poeira(): void { const e = INTEIRO[this.tipo]; for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; this.m.sopros.soltar('poeira', P.set(0.16 * Math.cos(a), e.y + 0.2 * Math.sin(a), 0.24), D.set(Math.cos(a), Math.sin(a) + 0.2, 0.5), 1.5); } }

  /** Inteiro de novo: entrega na hora, para nada se perder, e só depois comemora. */
  private festejar(): void {
    const { m } = this, r = m.partida!.entregar(this.servico!.id);
    this.gesto?.sair(); this.gesto = null; this.atual = null; this.fase = 'festa'; this.tf = 0;
    this.pintados.delete(this.servico!);
    this.vestir([]); this.entrega = r?.entrega ?? null;
    // os contadores só sobem quando as peças chegarem neles
    this.creditos = (['bolinhas', 'sucata'] as const).flatMap((moeda) => { const quantas = this.entrega?.[moeda] ?? 0; return quantas ? [{ moeda, quantas, conta: m.creditar(moeda, quantas) }] : []; });
    this.paciente = new Paciente(m, this.tipo); this.paciente.por();
    m.som?.musica(m.comMusica);
    m.palco.enquadrar(INTEIRO[this.tipo], false);
    m.dizer('tada', { vol: 0.8 }, 0.12); m.dizer(this.paciente.voz.gostou[0], {}, 0.36);
    m.aoNotar();
  }

  // ---------- o que o dedo encontra ----------
  override alvo(px: number, py: number): Alvo | null {
    const a = this.m.tocarEm(px, py), h = this.m.raio(px, py).intersectObject(this.bancada!.raiz, true).find((o) => { for (let k: THREE.Object3D | null = o.object; k; k = k.parent) if (!k.visible) return false; return true; });
    if (!h || (a.ponto && a.ponto.distanceTo(this.m.palco.camera.position) < h.distance)) return a;
    return { quem: 'lugar', parte: String(h.object.userData.ferramenta ?? (h.object.userData.solta !== undefined ? 'solta' : 'papelao')), ponto: h.point, objeto: h.object };
  }
  override tocar(a: Alvo): boolean {
    const { m } = this, b = this.bancada!;
    if (a.quem !== 'lugar') return super.tocar(a);
    if (a.parte === 'solta') { b.pular(a.objeto!.userData.solta as number); m.dizer('toco', { vol: 0.7, tom: 4 }); return true; }
    if (a.parte in FERRAMENTA) { b.balancar(a.parte as FerramentaId); m.dizer(a.parte === 'esponja' ? 'esponja' : a.parte === 'tintas' ? 'pote' : a.parte === 'martelo' ? 'martelo' : 'lata', { vol: 0.5 }); return true; }
    const falta = a.ponto && b.riscada(a.ponto);
    m.dizer('papelao', { vol: 0.5 }); if (a.ponto) m.sopros.soltar('poeira', a.ponto, CIMA, 0.6);
    if (falta) m.recado(`${FERRAMENTA[falta].nome}: ${FERRAMENTAS[falta]} bolinhas, no botão Oficina.`);
    return true;
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number, t: number): void {
    const { m } = this;
    this.tf += dt; this.bancada?.avancar(dt, t);
    this.gesto?.avancar(dt, t);
    if (this.fase === 'gesto' && this.atual && this.gesto?.pronto) { this.esperou = this.segurando ? Math.min(this.esperou, Math.max(0, ESPERA[this.atual] - 0.5)) : this.esperou + dt; if (this.esperou >= ESPERA[this.atual]) this.concluir(); }
    else if (this.fase === 'passa' && this.tf > 0.1) { this.poeira(); this.comecar(faltaConsertar(this.servico!)[0] ?? null); m.aoNotar(); }
    if (this.fase === 'festa' && this.paciente) this.comemorar(dt, t);
    if (this.dica !== this.frase) { this.frase = this.dica; m.aoNotar(); }
  }
  private comemorar(dt: number, t: number): void {
    const { m, tf } = this, p = this.paciente!, passou = (x: number) => tf >= x && tf - dt < x, q = (tf - 0.15) % 0.46, anima = tf < 1.55 ? 1 : 0, sobe = anima && q > 0 && q < 0.32 ? Math.sin((q / 0.32) * Math.PI) : 0;
    if (passou(0.2)) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; m.sopros.soltar('estrela', P.set(0, INTEIRO[this.tipo].y * 1.2, 0.25), D.set(Math.cos(a), 0.55 + 0.5 * Math.sin(a), 0.35), 1.1); }
    for (const x of [0.47, 0.93, 1.39]) if (passou(x)) m.dizer(p.voz.pousa, { vol: 0.6 });
    if (passou(0.75)) for (const x of this.creditos) m.junta(x.moeda).estourar(P.set(0, 0.62, 0.2), x.quantas, m.pontoDoContador[x.moeda], x.conta);
    if (tf > 1.25 && !this.abriu) { this.abriu = true; if (this.servico && this.entrega) m.abrirFicha({ tipo: 'pronto', servico: this.servico, entrega: this.entrega }); }
    p.avancar(dt, t, { alegre: anima || 0.45, bracos: anima, pula: 0.6 * sobe, pousa: anima && q >= 0.32 ? 0.6 : 0, orgulho: tf > 3 ? 0.5 + 0.5 * Math.sin(tf * 0.8) : 0 });
    m.quintal.animar(dt, t, false);
  }
}
