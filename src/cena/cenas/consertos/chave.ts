// Dar corda no Trambolho: o dedo gira a borboleta nas costas dele. Cada volta vale duas horas de trabalho. Depois de cheia, quem gira é ele.
import * as THREE from 'three';
import { fazer } from '../../../bonecos/boneco';
import type { CtxRobo } from '../../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../../bonecos/robo/rosto';
import { TAU, aproximar, janela, limitar, misturar, suave, trilha } from '../../../nucleo/matematica';
import { malha, verniz } from '../../../nucleo/pecas';
import { CORDA } from '../../../regras/precos';
import { Caminhada, Rota, andarRobo } from '../../cidade/andar';
import { chaveDeCorda } from '../../cidade/pecinhas';
import { NAS_COSTAS } from '../../cidade/trambolho';
import type { Alvo } from '../cena';
import { Gesto, voltaCurta } from './gesto';
import { TAMANHO } from './paciente';

/** A catraca tem oito dentes. De costas, mas com o rosto ao alcance do olho. */
const DENTES = 8, COSTAS = Math.PI / 2 + 0.5, M = new THREE.Matrix4(), v = new THREE.Vector3();
/** Voltas a mais, com a mola cheia, até ele ficar tonto. */
const TEIMOSIA = 1.4;

export class ChaveGrande extends Gesto {
  /** Já soltaram: ele está saindo ou já foi. */
  get saindo(): boolean { return this.fase === 'vai' || this.fase === 'foi'; }
  get dica(): string { return this.saindo ? 'Ninguém mais segura' : this.fase === 'tonto' ? 'Ele avisou que estava cheio' : this.fase === 'cheia' ? 'Mola cheia. Pode soltar' : this.nivel > 0.02 ? 'Mais uma volta, mais duas horas' : 'Gire a chave no sentido do relógio'; }
  readonly enquadro = { x: 0, y: 0.45, z: 0, meiaLargura: 0.42, meiaAltura: 0.53, elevacao: 0.17 };
  /** Quanto da mola já está enrolada, de 0 a 1. */
  nivel = 0;
  /** Um dente da catraca entrou. Devolve quanto a mola tem agora. */
  aoGirar: (voltas: number) => number = (x) => Math.min(1, this.nivel + x / CORDA.voltas);
  /** Ele já saiu da mesa, correndo. */
  aoIr: () => void = () => {};
  private fase: 'gira' | 'cheia' | 'tonto' | 'vai' | 'foi' = 'gira'; private tf = 0;
  private angulo = 0; private dente = 0; private recuo = 9; private clique = 9; private lado = 1; private sobra = 0; private corpo = 0; private vCorpo = 0; private acordou = 0;
  private segura = false; private a0 = 0; private volta = 0; private centro = new THREE.Vector3();
  private chave: THREE.Mesh | null = null; private anda: Caminhada | null = null;

  entrar(): void {
    const { m } = this, r = m.robo;
    r.raiz.visible = true; r.escala = TAMANHO.robo; r.casa.x = r.casa.z = 0; r.casa.giro = COSTAS; r.reiniciar();
    if (!this.chave) { this.chave = malha(chaveDeCorda().geometria(), verniz(m.reflexo)); this.chave.matrixAutoUpdate = false; this.chave.raycast = () => {}; m.quintal.cena.add(this.chave); }
    this.chave.visible = true;
    if (this.repete) this.nivel = 0;
    this.fase = this.nivel >= 0.999 ? 'cheia' : 'gira'; this.tf = 0; this.pronto = this.nivel > 0; this.quieto = 0; this.segura = false; this.sobra = this.corpo = this.vCorpo = 0; this.recuo = this.clique = 9; this.dente = 0; this.angulo = 0; this.acordou = this.nivel > 0.02 ? 1 : 0; this.anda = null;
  }
  sair(): void { this.m.robo.raiz.visible = false; if (this.chave) this.chave.visible = false; }
  /** Solta o robô: ele sai correndo para buscar sucata. */
  partir(): void {
    if (this.saindo) return;
    this.fase = 'vai'; this.tf = 0; this.segura = false; this.corpo = 0;
    this.m.dizer('liga'); this.m.dizer('bipContente', { vol: 0.9 }, 0.34);
  }

  // ---------- dedo ----------
  /** Ângulo do dedo em volta da chave, na tela. Cresce no sentido do relógio. */
  private anguloDe(x: number, y: number): number | null { const [a, b] = this.m.naTela(this.centro); return Math.hypot(x - a, y - b) < 14 ? null : Math.atan2(y - b, x - a); }
  override pegar(x: number, y: number): void { const a = this.anguloDe(x, y); this.segura = true; if (a !== null) this.a0 = a; }
  override soltar(): void { this.segura = false; }
  override arrastar(x: number, y: number): void {
    const a = this.segura ? this.anguloDe(x, y) : null;
    if (a === null) return;
    const d = limitar(voltaCurta(a - this.a0), -1, 1);
    this.a0 = a;
    if (Math.abs(d) < 1e-4 || this.saindo) return;
    this.quieto = 0;
    if (d < 0) { this.volta -= d; if (this.volta > TAU / 10) { this.volta = 0; this.m.dizer('catraca', { vol: 0.7, tom: -6 }); } return; }
    if (this.fase === 'gira') this.enrolar(d); else if (this.fase === 'cheia') this.teimar(d);
  }
  private enrolar(d: number): void {
    const { m } = this;
    this.angulo += d;
    for (; Math.floor((this.angulo / TAU) * DENTES) > this.dente && this.nivel < 0.999; this.dente++) {
      const antes = this.nivel;
      this.nivel = Math.min(1, this.aoGirar(1 / DENTES)); this.pronto = true; this.clique = 0; this.lado = -this.lado;
      m.dizer('chaveGrande', { tom: 13 * this.nivel - 3, vol: 0.8 + 0.3 * this.nivel });
      if (!this.acordou) { this.acordou = 1; m.dizer('bipFraco', { vol: 0.8, tom: 3 }, 0.12); }
      for (const [marca, som] of [[0.5, 'bipDuvida'], [0.8, 'bipSusto']] as const) if (antes < marca && this.nivel >= marca) m.dizer(som, { vol: 0.8 }, 0.08);
      m.aoNotar();
    }
    if (this.nivel >= 0.999) { this.nivel = 1; this.fase = 'cheia'; this.tf = this.recuo = 0; this.sobra = 0; m.dizer('cordaCheia', { vol: 1.1 }); m.palco.tremer(0.6); m.aoNotar(); }
  }
  /** A chave travou: a força do dedo passa para o corpo dele. */
  private teimar(d: number): void {
    if (this.tf < 0.5) return;
    const antes = Math.floor(this.sobra / 0.8); this.sobra += d; this.vCorpo = Math.min(13, this.vCorpo + d * 3.2);
    if (Math.floor(this.sobra / 0.8) !== antes) { this.m.dizer('passoLata', { vol: 0.6, tom: 2 * (antes % 3) }); if (antes === 1) this.m.dizer('bipSusto', { vol: 0.8 }); }
    if (this.sobra > TEIMOSIA * TAU) { this.fase = 'tonto'; this.tf = 0; this.vCorpo = 15; this.sobra = 0; this.m.dizer('giroDeLata', { vol: 0.8 }); this.m.dizer('tontura', { vol: 0.8 }, 0.4); this.m.aoNotar(); }
  }
  override tocar(a: Alvo): boolean { return this.saindo || a.quem !== 'robo'; }

  avancar(dt: number, t: number): void {
    const { m } = this, r = m.robo;
    this.quieto += dt; this.tf += dt; this.recuo += dt; this.clique += dt;
    this.corpo += this.vCorpo * dt; this.vCorpo *= Math.exp(-dt * (this.fase === 'tonto' ? 1.9 : 6));
    if (this.fase === 'tonto' && this.tf > 2.6) { this.fase = 'cheia'; this.tf = 1; m.dizer('bipDesculpa', { vol: 0.8 }); m.aoNotar(); }
    if (this.fase !== 'tonto' && Math.abs(this.vCorpo) < 0.6) this.corpo += voltaCurta(-this.corpo) * aproximar(6, dt);
    let passo: Caminhada['passo'] | null = null;
    if (this.fase === 'vai') {
      if (this.tf > 0.55 && !this.anda) this.anda = new Caminhada(new Rota([{ x: 0, z: 0 }, { x: 0.35, z: 0.12 }, { x: 1.7, z: 0.2 }]), 'robo', TAMANHO.robo, 2.1);
      if (this.anda) {
        if (this.anda.avancar(dt)) { m.dizer('passoLata', { vol: 0.8 }); m.sopros.soltar('poeira', v.copy(r.raiz.position).setY(0.02), CIMA, 0.7); }
        const l = this.anda.lugar; r.casa.x = l.x; r.casa.z = l.z; r.casa.giro += voltaCurta(l.giro - r.casa.giro) * aproximar(11, dt); passo = this.anda.passo;
        if (this.anda.chegou) { this.fase = 'foi'; this.tf = 0; r.raiz.visible = this.chave!.visible = false; this.aoIr(); }
      }
    } else if (this.fase === 'foi') { if (this.repete && this.tf > 0.7) this.entrar(); }
    else r.casa.giro = COSTAS + 0.05 * Math.sin(t * 0.9) - this.corpo;
    r.atualizar(dt, { anim: 'montagem', t, camera: m.palco.camera.position, outro: m.palco.camera.position, ajuste: (x) => this.posar(x, t, passo) });
    r.raiz.updateMatrixWorld(true);
    // cheia, a chave pula para trás e treme; solta, ela gira ao contrário
    const pula = this.recuo < 1.2 ? 0.55 * Math.exp(-this.recuo * 5) * Math.cos(this.recuo * 22) : 0, solta = this.fase === 'vai' ? 9 * this.tf * this.tf : 0;
    this.chave!.matrix.multiplyMatrices(r.tronco.grupo.matrixWorld, NAS_COSTAS).multiply(M.makeRotationX(-(this.angulo - 0.35 + pula + 0.09 * Math.exp(-this.clique * 16)) + solta));
    if (this.fase !== 'vai' && this.fase !== 'foi') this.centro.setFromMatrixPosition(M.multiplyMatrices(r.tronco.grupo.matrixWorld, NAS_COSTAS).multiply(FORA));
    m.quintal.animar(dt, t, false);
  }
  private posar(x: CtxRobo, t: number, passo: Caminhada['passo'] | null): void {
    const { p, m: h } = x, { fase, tf, nivel } = this, C = Math.exp(-this.clique * 11), tenso = suave((nivel - 0.55) / 0.45), dorme = 1 - this.acordou, sai = fase === 'vai';
    if (passo) { andarRobo(x, passo); fazer(p, { palpE: 1.15, palpD: 1.15, sobE: 0.9, sobD: 0.9 }, 1); p.frente += 0.16; x.boca = 'riso'; return; }
    // espia por cima do ombro
    const espia = fase === 'tonto' ? 0 : 1 + 0.07 * Math.sin(t * 0.7);
    p.cabY += 1.12 * limitar(x.outroY, -1.25, 1.25) * espia * (1 - dorme); p.gira += 0.2 * Math.sign(x.outroY) * espia * (1 - dorme); p.olhoX = 0.9 * Math.sign(x.outroY); p.cabP += 0.12 * tenso;
    fazer(p, CARAS_ROBO.gentil, 1); fazer(p, CARAS_ROBO.susto, 0.75 * tenso);
    x.boca = dorme ? 'nada' : sai ? 'riso' : tenso > 0.4 ? 'ooo' : 'sorriso';
    if (dorme) { fazer(p, CARAS_ROBO.apagado, 1); p.cabP -= 0.34; p.frente += 0.14; p.cy -= 0.03; }
    // cada dente sacode a lata inteira
    p.rola += 0.045 * C * this.lado; p.cy -= 0.025 * C; p.cabT += 0.1 * C * this.lado; p.treme += 0.25 * C + (fase === 'gira' ? 0.4 * Math.max(0, tenso - 0.4) : fase === 'cheia' ? 0.55 * (0.4 + 0.6 * janela(t % 1.7, 0, 0.5, 0.1)) : 0); p.amassa *= 1 - 0.055 * tenso; p.antena -= 0.3 * tenso;
    for (const i of [0, 1]) { const l = i ? -1 : 1; Object.assign(h[i], { x: misturar(0.05, 0.14, tenso), y: misturar(dorme ? -0.12 : 0.1, 0.72 + 0.03 * Math.sin(t * 31 + i), tenso * tenso) + 0.06 * C, z: l * misturar(dorme ? 0.44 : 0.58, 0.72, tenso), garra: misturar(0.35, 1, tenso) }); }
    if (fase === 'tonto') { fazer(p, { palpE: 0.7, palpD: 1.1, olhoX: Math.cos(t * 11), olhoY: Math.sin(t * 11) }, 1); x.boca = 'tonta'; p.rola += 0.13 * Math.sin(t * 6); p.cabT += 0.2 * Math.sin(t * 6 + 1); p.cabP += 0.1 * Math.cos(t * 6); }
    if (sai) { const k = trilha(tf, 0, 0, 0.2, 1, 0.38, 1, 0.48, -0.5, 0.6, 0); p.cy -= 0.07 * k; p.amassa *= 1 - 0.13 * k; p.treme += 1.1 * Math.max(0, k); for (const i of [0, 1]) h[i].y += 0.5 * (1 - Math.max(0, k)); }
  }
}
const CIMA = new THREE.Vector3(0, 1, 0.2), FORA = new THREE.Matrix4().makeTranslation(0.34, 0, 0);
