// O brinquedo que está sendo cuidado, seja qual for o tipo. Os gestos que servem para todos falam com ele por aqui: põem no lugar, assustam, fazem rir.
import * as THREE from 'three';
import { fazer } from '../../../bonecos/boneco';
import { aberto, encarar, levar } from '../../../bonecos/palhaco/gestos';
import type { Contexto, Palhaco } from '../../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../../bonecos/palhaco/rosto';
import { olhar as olharRobo } from '../../../bonecos/robo/gestos';
import type { CtxRobo, Robo } from '../../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../../bonecos/robo/rosto';
import type { Corpo, Roupa } from '../../../bonecos/roupas';
import { olhar as olharUrso } from '../../../bonecos/urso/gestos';
import type { CtxUrso, Urso } from '../../../bonecos/urso/modelo';
import { CARAS_URSO } from '../../../bonecos/urso/rosto';
import { limitar, misturar } from '../../../nucleo/matematica';
import { mover } from '../../../bonecos/fantoche';
import * as G from '../../../bonecos/gesto';
import { ehNovo } from '../../../bonecos/novos/partes';
import { TIPOS, type Tipo } from '../../../regras/conteudo';
import type { NomeSom } from '../../../som/receitas';
import { ALTURA, DE_PERTO, POUSO, VOZES } from '../../gente';
import type { Mundo } from '../../mundo';

/** O que ele sente agora, de 0 a 1. O que falta vale zero. */
export interface Sente {
  /** Olha para este ponto, em vez de olhar para o jogador. */
  ve?: THREE.Vector3 | null;
  cocega?: number; susto?: number; bravo?: number; aflito?: number; orgulho?: number; alegre?: number;
  /** Olhos espremidos, de quem está com sabão na cara. */
  fecha?: number;
  /** Corpo torcido para um lado, de -1 a 1. Depressa, vira sacudida. */
  balanca?: number;
  /** Braços abertos no alto, altura do pulo e achatamento na hora de cair. */
  bracos?: number; pula?: number; pousa?: number;
}
export { DE_PERTO as TAMANHO } from '../../gente';
/** Enquadramento de corpo inteiro. */
type Quadro = { x: number; y: number; z: number; meiaLargura: number; meiaAltura: number; elevacao: number };
const FEITO: Partial<Record<Tipo, Quadro>> = {
  robo: { x: 0, y: 0.45, z: 0, meiaLargura: 0.44, meiaAltura: 0.54, elevacao: 0.15 }, urso: { x: 0, y: 0.43, z: 0, meiaLargura: 0.43, meiaAltura: 0.52, elevacao: 0.15 }, palhaco: { x: 0.02, y: 0.5, z: 0, meiaLargura: 0.43, meiaAltura: 0.58, elevacao: 0.13 },
};
export const INTEIRO = Object.fromEntries(TIPOS.map((t) => [t, FEITO[t] ?? { x: 0, y: (ALTURA[t] * DE_PERTO[t]) / 2, z: 0, meiaLargura: 0.45, meiaAltura: (ALTURA[t] * DE_PERTO[t]) / 2 + 0.12, elevacao: 0.15 }])) as Record<Tipo, Quadro>;
interface Falas { ri: readonly NomeSom[]; susto: readonly NomeSom[]; aguenta: readonly NomeSom[]; gostou: readonly NomeSom[]; reclama: readonly NomeSom[]; pousa: NomeSom }
const DITAS: Partial<Record<Tipo, Falas>> = {
  robo: { ri: ['bipContente', 'bipMomento'], susto: ['bipSusto'], aguenta: ['bipDuvida', 'bipDesculpa'], gostou: ['bipContente', 'bipOi'], reclama: ['bipBravo'], pousa: 'passoLata' },
  urso: { ri: ['urRisada'], susto: ['urAcordou'], aguenta: ['urForca', 'urHum'], gostou: ['urContente', 'urTudoBem'], reclama: ['urHum'], pousa: 'fumf' },
  palhaco: { ri: ['risadinha', 'risada'], susto: ['opa', 'ai'], aguenta: ['ue', 'hunf'], gostou: ['tada', 'risada'], reclama: ['resmungo'], pousa: 'boing' },
};
export const VOZ = Object.fromEntries(TIPOS.map((t) => [t, DITAS[t] ?? { ri: VOZES[t].feliz, susto: VOZES[t].susto, aguenta: VOZES[t].fala, gostou: VOZES[t].feliz, reclama: VOZES[t].bravo, pousa: POUSO[t] }])) as Record<Tipo, Falas>;

const P = new THREE.Vector3(), aVista = (o: THREE.Object3D): boolean => { for (let k: THREE.Object3D | null = o; k; k = k.parent) if (!k.visible) return false; return true; };

export class Paciente {
  constructor(private readonly m: Mundo, readonly tipo: Tipo) {}
  get corpo(): Corpo { return this.m.corpo(this.tipo); }
  get roupa(): Roupa { return this.m.roupa(this.tipo); }
  get voz(): (typeof VOZ)[Tipo] { return VOZ[this.tipo]; }
  /** Põe ele no meio da cena, de frente para o jogador. */
  por(giro = -Math.PI / 2): void {
    const b = this.corpo;
    if (this.tipo === 'palhaco') (b as Palhaco).prender(null);
    b.raiz.visible = true; b.escala = DE_PERTO[this.tipo]; b.casa.x = b.casa.z = 0; b.casa.giro = giro;
    b.reiniciar();
  }
  tirar(): void { this.corpo.raiz.visible = false; }
  /** O ponto do corpo que está embaixo do dedo, se algum estiver, e para onde a pele aponta ali. */
  pele(x: number, y: number): { h: THREE.Intersection; normal: THREE.Vector3 } | null {
    const h = this.m.raio(x, y).intersectObject(this.corpo.raiz, true).find((o) => o.face && aVista(o.object));
    if (!h) return null;
    const normal = h.face!.normal.clone().transformDirection(h.object.matrixWorld);
    if (normal.dot(P.copy(this.m.palco.camera.position).sub(h.point)) < 0) normal.negate();
    return { h, normal };
  }
  avancar(dt: number, t: number, s: Sente): void {
    const b = this.corpo, camera = this.m.palco.camera.position, outro = s.ve ?? null, pula = 0.3 * (s.pula ?? 0) * b.escala;
    if (ehNovo(this.tipo)) mover(b, dt, { t, camera, outro, pose: (g) => this.novo(g, s, t) });
    else if (this.tipo === 'robo') (b as Robo).atualizar(dt, { anim: 'montagem', t, camera, outro, ajuste: (x) => this.robo(x, s, t) });
    else if (this.tipo === 'urso') (b as Urso).atualizar(dt, { anim: 'costura', t, camera, outro, ajuste: (x) => this.urso(x, s, t) });
    else (b as Palhaco).atualizar(dt, { anim: 'solto', t, camera, outro, ajuste: (x) => this.palhaco(x, s, t) });
    b.raiz.position.y += pula;
    b.raiz.updateMatrixWorld(true);
  }

  /** Os sete novos sentem todos pela pose comum. */
  private novo(g: G.Gesto, s: Sente, t: number): void {
    const { p } = g, { cocega = 0, susto = 0, bravo = 0, aflito = 0, orgulho = 0, alegre = 0, fecha = 0, balanca = 0, bracos = 0, pousa = 0 } = s, B = balanca;
    if (s.ve) G.encara(g, 1, true); else G.encara(g, 0.9);
    const forte = ([['feliz', 0.5 + 0.5 * alegre], ['triste', aflito], ['bravo', bravo], ['susto', susto], ['orgulho', orgulho], ['gargalha', cocega], ['esforco', fecha]] as [G.Cara, number][]).sort((a, b) => b[1] - a[1])[0]; G.cara(g, ...forte);
    p.rola += 0.09 * cocega * Math.sin(t * 20) + 0.18 * B; p.gira += 0.5 * B; p.cabY += 0.7 * B; p.cabT += 0.1 * cocega * Math.sin(t * 16 + 1) + 0.14 * B; p.treme += 0.4 * cocega + 0.5 * Math.abs(B); p.cabP += 0.12 * orgulho; p.amassa *= 1 - 0.22 * pousa + 0.012 * Math.sin(t * 2.4); p.rabo += 0.6 * cocega * Math.sin(t * 14) + 0.7 * B;
    const k = Math.max(cocega, Math.abs(B) * 0.7);
    for (const i of [0, 1] as const) { G.mao(g, i, 0.35, -0.45 + 0.16 * Math.sin(t * 18 + i * 2), 0.3, k); G.mao(g, i, 0.1, 0.88 + 0.06 * Math.sin(t * 9 + i), 0.42, bracos); }
  }
  private robo(x: CtxRobo, s: Sente, t: number): void {
    const { p, m } = x, { cocega = 0, susto = 0, bravo = 0, aflito = 0, orgulho = 0, alegre = 0, fecha = 0, balanca = 0, bracos = 0, pousa = 0 } = s, B = balanca;
    if (s.ve) { p.cabY += limitar(x.outroY, -1, 1) * 0.6; p.cabP += x.outroP * 0.6; p.olhoX = limitar(x.outroY, -1, 1); p.olhoY = limitar(x.outroP * 1.4, -1, 1); } else olharRobo(x, 0.8);
    fazer(p, CARAS_ROBO.gentil, 0.8); p.cy += 0.006 * Math.sin(t * 3.1); p.cabT += 0.03 * Math.sin(t * 1.4);
    fazer(p, CARAS_ROBO.aflito, aflito); fazer(p, CARAS_ROBO.bravo, bravo); fazer(p, CARAS_ROBO.susto, susto); fazer(p, CARAS_ROBO.aliviado, Math.max(orgulho, cocega * 0.9)); fazer(p, { palpE: 0.02, palpD: 0.02, aperta: 0.7 }, fecha);
    x.boca = bravo > 0.5 ? 'brava' : susto > 0.4 || fecha > 0.6 ? 'ooo' : cocega > 0.25 || alegre > 0.3 ? 'riso' : aflito > 0.5 ? 'triste' : 'sorriso';
    p.rola += 0.09 * cocega * Math.sin(t * 21) + 0.16 * B; p.gira += 0.55 * B; p.cabY += 0.7 * B; p.cabT += 0.09 * cocega * Math.sin(t * 17 + 1) + 0.12 * B; p.treme += 0.5 * cocega + 0.5 * Math.abs(B); p.orelha += 0.8 * B; p.cabP += 0.12 * orgulho; p.frente -= 0.06 * orgulho; p.amassa *= 1 - 0.2 * pousa; p.antena = Math.max(p.antena, 0.25 * aflito);
    for (const i of [0, 1]) {
      const l = i ? -1 : 1, k = Math.max(cocega, Math.abs(B) * 0.7);
      Object.assign(m[i], { x: misturar(m[i].x, 0.24, k), y: misturar(m[i].y, 0.26 + 0.1 * Math.sin(t * 19 + i * 2), k), z: l * misturar(0.6, 0.66, k), garra: misturar(0.35, 0.5 + 0.5 * Math.sin(t * 23 + i), k) });
      if (bracos) Object.assign(m[i], { x: misturar(m[i].x, 0.12, bracos), y: misturar(m[i].y, 1.12 + 0.05 * Math.sin(t * 9 + i), bracos), z: l * misturar(Math.abs(m[i].z), 0.78, bracos), garra: 1 });
    }
  }
  private urso(x: CtxUrso, s: Sente, t: number): void {
    const { p, m } = x, { cocega = 0, susto = 0, bravo = 0, aflito = 0, orgulho = 0, alegre = 0, fecha = 0, balanca = 0, bracos = 0, pousa = 0 } = s, B = balanca;
    if (s.ve) { p.cabY += limitar(x.outroY, -1, 1) * 0.55; p.cabP += x.outroP * 0.55; p.olhoX = limitar(x.outroY, -1, 1); p.olhoY = limitar(x.outroP * 1.4, -1, 1); } else olharUrso(x, 0.8);
    fazer(p, CARAS_URSO.sono, 0.5); p.barriga += 0.12 * (0.5 + 0.5 * Math.sin(t * 2.1)); p.rola += 0.02 * Math.sin(t * 1.25);
    fazer(p, { raiva: -0.8, riso: -0.5, sobE: 0.5, sobD: 0.5 }, aflito); fazer(p, CARAS_URSO.bravo, bravo); fazer(p, CARAS_URSO.acordou, susto); fazer(p, CARAS_URSO.manso, Math.max(orgulho, alegre)); fazer(p, { palpE: 0.02, palpD: 0.02, aperta: 0.8, riso: 1, sobE: 0.7, sobD: 0.7 }, cocega); fazer(p, CARAS_URSO.forca, fecha);
    p.boca = Math.max(p.boca, 0.55 * cocega * (0.7 + 0.3 * Math.sin(t * 27)), 0.7 * susto, 0.5 * alegre); p.franze = Math.max(p.franze, 0.8 * fecha, 0.5 * bravo);
    p.rola += 0.1 * cocega * Math.sin(t * 19) + 0.2 * B; p.gira += 0.6 * B; p.cabY += 0.8 * B; p.cabT += 0.1 * cocega * Math.sin(t * 15 + 1) + 0.2 * B; p.barriga += 0.35 * cocega * Math.sin(t * 34); p.orelha += 0.9 * B; p.cabP += 0.14 * orgulho; p.amassa *= 1 - 0.24 * pousa;
    for (const i of [0, 1]) {
      const l = i ? -1 : 1, k = Math.max(cocega, Math.abs(B) * 0.7);
      Object.assign(m[i], { x: misturar(m[i].x, 0.26, k), y: misturar(m[i].y, 0.3 + 0.12 * Math.sin(t * 17 + i * 2), k), z: l * misturar(0.5, 0.56, k), dobra: misturar(m[i].dobra, 0.2, k) });
      if (bracos) Object.assign(m[i], { x: misturar(m[i].x, 0.14, bracos), y: misturar(m[i].y, 1.02 + 0.05 * Math.sin(t * 8 + i), bracos), z: l * misturar(Math.abs(m[i].z), 0.54, bracos), dobra: misturar(m[i].dobra, -0.6, bracos) });
    }
  }
  private palhaco(x: Contexto, s: Sente, t: number): void {
    const { p, m } = x, { cocega = 0, susto = 0, bravo = 0, aflito = 0, orgulho = 0, alegre = 0, fecha = 0, balanca = 0, bracos = 0, pousa = 0 } = s, B = balanca;
    if (s.ve) { p.cabY = limitar(x.outroY, -1, 1) * 0.6; p.cabP = x.outroP * 0.6; p.olhoX = limitar(x.outroY, -1, 1); p.olhoY = limitar(x.outroP * 1.4, -1, 1); } else encarar(x, 0.9);
    fazerCara(p, { boca: 0.1, riso: 0.7, palpE: 0.95, palpD: 0.95 }, 1); p.lz = 0.05 * Math.sin(t * 2.1); p.lx = 0.03 * Math.sin(t * 4.2 + 0.6);
    fazerCara(p, CARAS.cansado, aflito * 0.8); fazerCara(p, CARAS.bravo, bravo); fazerCara(p, CARAS.susto, susto); fazerCara(p, CARAS.feliz, Math.max(alegre, cocega * 0.9)); fazerCara(p, CARAS.orgulhoso, orgulho); fazerCara(p, { palpE: 0.02, palpD: 0.02, aperta: 0.8, boca: 0.05, larga: 0.7 }, fecha);
    p.lz += 0.09 * cocega * Math.sin(t * 17) + 0.16 * B; p.cabT += 0.14 * cocega * Math.sin(t * 15 + 1) + 0.18 * B; p.gira += 0.5 * B; p.cabY += 0.7 * B; p.bGira += 0.12 * B; p.vib += 0.5 * Math.abs(B); p.chY += 0.12 * Math.abs(B); p.bAperta *= 1 - 0.18 * pousa; p.alt -= 0.3 * pousa;
    // na borda da caixa as luvas somem no meio do branco: em todo conserto elas ficam no ar, abertas, onde o jogador as vê
    for (const i of [0, 1]) { const l = i ? -1 : 1, k = Math.max(cocega * 0.8, Math.abs(B) * 0.7, bracos), quieta = aberto(l, 0.16 + 0.035 * Math.sin(t * 2.3 + i * 1.4), 0.62); m[i] = levar(levar(m[i], quieta, 1), aberto(l, misturar(0.2 + 0.14 * Math.sin(t * 18 + i * 2), 0.95, bracos), 0.68), k); }
  }
}
