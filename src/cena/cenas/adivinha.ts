// Quem está na caixa? A voz sai lá de dentro e o jogador adivinha. É o critério do escopo em forma de brincadeira: reconhecer cada morador só pela voz.
import * as THREE from 'three';
import { fazer } from '../../bonecos/boneco';
import type { AnimPalhaco } from '../../bonecos/palhaco/modelo';
import { cruzar, encarar } from '../../bonecos/palhaco/gestos';
import { CARAS, fazerCara } from '../../bonecos/palhaco/rosto';
import { olhar as olharRobo } from '../../bonecos/robo/gestos';
import type { AnimRobo } from '../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../bonecos/robo/rosto';
import { olhar as olharUrso } from '../../bonecos/urso/gestos';
import type { AnimUrso } from '../../bonecos/urso/modelo';
import { CARAS_URSO } from '../../bonecos/urso/rosto';
import { janela, limitar, misturar, suave } from '../../nucleo/matematica';
import type { NomeSom } from '../../som/receitas';
import { Caixa } from '../caixa';
import type { Anim, Mundo } from '../mundo';
import type { Enquadro } from '../palco';
import { Cena, type Alvo } from './cena';

export type Quem = 'bolinhas' | 'palhaco' | 'robo' | 'urso';
const TODOS: Quem[] = ['bolinhas', 'palhaco', 'robo', 'urso'];
/** Só vozes: nenhum destes sons entrega o dono pelo barulho do corpo. */
const VOZES: Record<Quem, NomeSom[]> = {
  bolinhas: ['latido', 'ganido', 'latido', 'bufo'], palhaco: ['risadinha', 'resmungo', 'cantarola', 'ue', 'opa'],
  robo: ['bipOi', 'bipDuvida', 'bipReclama', 'bipDesculpa', 'bipContente'], urso: ['urBocejo', 'urQueixa', 'urHum', 'urTudoBem', 'urRisada'],
};
const FELIZ: Record<Quem, NomeSom> = { bolinhas: 'latido', palhaco: 'tada', robo: 'bipContente', urso: 'urContente' }, OFENDIDO: Record<Quem, NomeSom> = { bolinhas: 'bufo', palhaco: 'nanao', robo: 'bipReclama', urso: 'urQueixa' };
const PISA: Record<Quem, NomeSom> = { bolinhas: 'patinha', palhaco: 'boing', robo: 'passoLata', urso: 'passoFofo' };
/** Acertou: a porta estoura e ele pula para fora. */
const C = { abre: 0.04, sai: 0.1, chega: 0.48, entra: 3.75, some: 4.13, bate: 4.2, fim: 4.8 };
/** Errou: a porta abre devagar, ele encara, reclama com o jogador e bate a porta na cara dele. */
const E = { abre: 0.5, pisca: 1.6, avanca: 2.0, fala: 2.12, recua: 3.8, bate: 4.12, resmunga: 4.65, fim: 5.7 };
const LUGAR = { caixa: [-0.1, -0.9], x: 0.22, dentro: -0.66, fora: 0.42, atras: [0.12, -3.1] } as const, CAMERA = -Math.PI / 2;
const LARGO: Enquadro = { x: 0, y: 0.72, z: -0.4, meiaLargura: 1.2, meiaAltura: 0.95, elevacao: 0.13 }, PORTA: Enquadro = { x: LUGAR.x, y: 0.5, z: -0.3, meiaLargura: 0.6, meiaAltura: 0.62, elevacao: 0.08 }, PERTO: Enquadro = { x: 0.14, y: 0.64, z: 0, meiaLargura: 0.86, meiaAltura: 0.86, elevacao: 0.12 }, ALTO: Enquadro = { x: 0.1, y: 1.35, z: -1.6, meiaLargura: 1.02, meiaAltura: 1.05, elevacao: 0.07 };

export class CenaAdivinha extends Cena {
  readonly caixa = new Caixa();
  quem: Quem = 'robo';
  palpite: Quem | null = null;
  /** Acertos e tentativas de cada um, para saber qual voz ainda confunde. */
  readonly placar: Record<Quem, [number, number]> = { bolinhas: [0, 0], palhaco: [0, 0], robo: [0, 0], urso: [0, 0] };
  private proxima = 0;
  private conta = 0;
  private ultima: NomeSom | '' = '';

  constructor(m: Mundo) { super(m); this.caixa.raiz.position.set(LUGAR.caixa[0], 0, LUGAR.caixa[1]); this.caixa.raiz.visible = false; m.quintal.cena.add(this.caixa.raiz); }
  get total(): [number, number] { return TODOS.reduce<[number, number]>((s, q) => [s[0] + this.placar[q][0], s[1] + this.placar[q][1]], [0, 0]); }

  entrar(anim: Anim, trocou: boolean): void {
    const { quintal: q, palco, palhaco, robo, urso, bolinhas } = this.m;
    for (const b of [palhaco, robo, urso, bolinhas]) b.raiz.visible = false;
    robo.cenario.visible = urso.cenario.visible = false;
    this.caixa.raiz.visible = true;
    palco.enquadrar(LARGO, trocou);
    q.focarSombra(0, -0.7, 2.6);
    if (anim === 'parado') {
      this.esconder(); this.proxima = 0.7; this.conta = 0; this.caixa.porta = 0;
      return;
    }
    if (anim === 'acertou') palco.enquadrar(this.quem === 'bolinhas' ? ALTO : PERTO, false);
    palhaco.escala = 0.33; robo.escala = urso.escala = 0.42;
    if (this.quem !== 'bolinhas') this.m[this.quem].reiniciar();
  }
  override sair(): void { const { palhaco, robo, urso, bolinhas } = this.m; for (const b of [palhaco, robo, urso, bolinhas]) b.raiz.visible = false; this.caixa.raiz.visible = false; }
  duracao(anim: Anim): number { return anim === 'acertou' ? C.fim : anim === 'errou' ? E.fim : 1e9; }

  /** Entra outro morador na caixa, nunca o mesmo duas vezes seguidas. */
  private esconder(): void {
    const l = TODOS.filter((q) => q !== this.quem && (q !== 'bolinhas' || this.m.bolinhas.pronta));
    this.quem = l[Math.floor(Math.random() * l.length)];
    this.palpite = null;
  }
  /** O jogador escolheu alguém. */
  palpitar(q: Quem): boolean {
    if (this.m.anim !== 'parado') return false;
    const certo = q === this.quem;
    this.palpite = q;
    this.placar[this.quem][1]++;
    if (certo) this.placar[this.quem][0]++;
    this.m.som?.calar(0.05);
    this.m.escolher('adivinha', certo ? 'acertou' : 'errou');
    return certo;
  }
  private falar(): void {
    const l = VOZES[this.quem].filter((n) => n !== this.ultima), n = (this.ultima = l[Math.floor(Math.random() * l.length)]);
    this.proxima = ++this.conta % 2 ? 1.7 : 3.8;
    this.m.dizer(n, { vol: 0.95 });
    this.caixa.sacudir(0.5);
  }
  override tocar(a: Alvo): boolean {
    if (a.quem !== 'caixa') return false;
    this.caixa.sacudir(0.9); this.m.dizer('papelao');
    if (this.m.anim === 'parado') { this.proxima = 0.22; this.conta = 0; }
    return true;
  }

  avancar(dt: number, t: number, anim: Anim): void {
    const { m } = this, passou = (k: number): boolean => t >= k && t - dt < k;
    m.palco.passo.x = m.palco.passo.z = 0;
    if (anim === 'parado') { if ((this.proxima -= dt) < 0) this.falar(); }
    else if (anim === 'acertou') this.acertou(dt, t, passou);
    else this.errou(dt, t, passou);
    this.caixa.avancar(dt);
    m.quintal.animar(dt, t, false);
  }

  private acertou(dt: number, t: number, passou: (k: number) => boolean): void {
    const { m, quem: q } = this, dela = q === 'bolinhas';
    this.caixa.porta = t > C.abre && t < C.bate ? 1 : 0;
    if (passou(C.abre)) { m.dizer('abaAbre', { vol: 1.1, tom: 4 }); this.caixa.sacudir(1.2); }
    if (passou(C.sai)) m.dizer('consertou', { vol: 0.9 });
    if (passou(C.chega)) {
      m.dizer(PISA[q], { vol: 1.2 }); m.dizer(FELIZ[q], { vol: 1.05 }, 0.08);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; m.sopros.soltar('estrela', new THREE.Vector3(LUGAR.x, dela ? 2.1 : 0.7, dela ? -1.7 : LUGAR.fora), new THREE.Vector3(Math.cos(a), 0.5 + 0.5 * Math.sin(a), 0.35), 1.1); }
    }
    if (dela && passou(1.5)) m.dizer('latido', { tom: 2 });
    if (passou(C.entra)) m.dizer(PISA[q], { vol: 0.8, tom: 3 });
    if (passou(C.bate + 0.08)) { m.dizer('papelao', { vol: 0.9 }); this.caixa.sacudir(0.7); }
    if (dela) { this.dela(dt, t, suave((t - C.sai) / 0.3) * (1 - suave((t - C.entra) / 0.35)), 'latir', t - C.chega); return; }
    const k = suave((t - C.sai) / 0.38) - suave((t - C.entra) / 0.38), pula = Math.sin(Math.PI * limitar((t - C.sai) / 0.38, 0, 1)) + Math.sin(Math.PI * limitar((t - C.entra) / 0.38, 0, 1));
    this.dele(dt, t - C.chega, k, 0.3 * pula, t > C.sai && t < C.some, true, 0, 0);
  }
  private errou(dt: number, t: number, passou: (k: number) => boolean): void {
    const { m, quem: q } = this, dela = q === 'bolinhas';
    if (passou(0.02)) m.som?.musica(false);
    this.caixa.porta = t < E.abre ? 0 : t < E.bate ? 0.92 * suave((t - E.abre) / 0.7) : 0;
    if (passou(E.abre)) m.dizer('rangido', { vol: 1.2, tom: 3 });
    if (passou(E.abre + 0.35)) m.palco.enquadrar(dela ? ALTO : PORTA, false);
    if (passou(E.pisca)) m.dizer('piscadaGeral', { vol: 0.8 });
    if (passou(E.fala)) m.dizer(OFENDIDO[q], { vol: 1.1 });
    if (passou(E.bate + 0.06)) { m.dizer('papelao', { vol: 1.4, tom: -2 }); this.caixa.sacudir(1.3); m.palco.tremer(1.1); m.palco.enquadrar(LARGO, false); }
    if (passou(E.resmunga)) { m.dizer(OFENDIDO[q], { abafado: true, vol: 0.9, tom: -1 }); this.caixa.sacudir(0.4); }
    if (passou(E.fim - 0.15)) m.som?.musica(m.comMusica);
    const k = suave((t - E.avanca) / 0.22) * (1 - suave((t - E.recua) / 0.25));
    // encara, bufa e vira o focinho antes de sumir
    if (dela) { this.dela(dt, t, suave((t - E.abre - 0.3) / 0.9) * (1 - suave((t - E.recua) / 0.3)), 'desfeita', Math.min(0.95, Math.max(0, t - 0.9)) + Math.max(0, t - E.fala - 0.75)); return; }
    this.dele(dt, t, 0.3 * k, 0, t > E.abre - 0.02 && t < E.bate + 0.1, false, k, janela(t, E.pisca, E.pisca + 0.12, 0.05));
  }

  /** Ela não cabe na porta: a cabeça sobe por trás da caixa. */
  private dela(dt: number, _t: number, sobe: number, anim: 'latir' | 'desfeita', ta: number): void {
    const b = this.m.bolinhas;
    b.raiz.visible = b.pronta && sobe > 0.01;
    b.raiz.userData.giro = CAMERA;
    b.raiz.position.set(LUGAR.atras[0], misturar(-1.5, 0.5, sobe), LUGAR.atras[1]);
    b.atualizar(dt, { anim, t: Math.max(0, ta), camera: this.m.palco.camera.position });
  }
  private dele(dt: number, ta: number, frente: number, alto: number, aparece: boolean, feliz: boolean, bravo: number, pisca: number): void {
    const { palhaco: p, robo: r, urso: u, palco } = this.m, camera = palco.camera.position, q = this.quem as Exclude<Quem, 'bolinhas'>, b = this.m[q], t = Math.max(0, ta);
    b.casa.x = LUGAR.x; b.casa.z = misturar(LUGAR.dentro, LUGAR.fora, frente); b.casa.giro = CAMERA;
    if (q === 'robo') r.atualizar(dt, { anim: (feliz && ta > 0 ? 'festa' : 'montagem') as AnimRobo, t, camera, ajuste: feliz ? undefined : (x) => {
      olharRobo(x, 1, 0.8); fazer(x.p, misturar(0, 1, bravo) > 0.4 ? CARAS_ROBO.bravo : CARAS_ROBO.desconfiado); x.boca = 'brava'; x.p.palpE *= 1 - pisca; x.p.palpD *= 1 - pisca; x.p.frente += 0.16 * bravo; x.p.treme = 0.3 * bravo;
      for (const i of [0, 1]) Object.assign(x.m[i], { x: 0.12, y: 0.2, z: (i ? -1 : 1) * 0.56, livre: 1 });
    } });
    else if (q === 'urso') u.atualizar(dt, { anim: 'costura' as AnimUrso, t, camera, ajuste: (x) => {
      olharUrso(x, 1, 0.8);
      if (feliz) { const pulo = Math.abs(Math.sin(t * 6.2)); fazer(x.p, CARAS_URSO.manso); x.p.boca = Math.max(x.p.boca, 0.7); x.p.cy += 0.16 * pulo; x.p.amassa *= 0.93 + 0.09 * pulo; x.p.rola += 0.12 * Math.sin(t * 6.2); for (const i of [0, 1]) Object.assign(x.m[i], { esp: 'corpo', x: 0.14, y: 1.0 + 0.08 * Math.sin(t * 12 + i), z: (i ? -1 : 1) * 0.54, dobra: -0.6 }); return; }
      // só acorda de verdade para brigar
      fazer(x.p, bravo > 0.4 ? CARAS_URSO.bravo : CARAS_URSO.sono); if (bravo > 0.4) x.p.palpE = x.p.palpD = 0.95;
      x.p.palpE *= 1 - pisca; x.p.palpD *= 1 - pisca; x.p.frente += 0.14 * bravo;
      for (const i of [0, 1]) Object.assign(x.m[i], { x: 0.16, y: 0.05, z: (i ? -1 : 1) * 0.42, dobra: 0.3 });
    } });
    else p.atualizar(dt, { anim: (feliz && ta > 0 ? 'surpresa' : 'solto') as AnimPalhaco, t, camera, ajuste: feliz ? undefined : (x) => {
      encarar(x, 1); fazerCara(x.p, bravo > 0.4 ? CARAS.bravo : CARAS.tedio); if (pisca > 0.5) x.p.palpE = x.p.palpD = 0;
      // a porta é baixa para ele: fala agachado
      cruzar(x.m, 1); x.p.alt -= 0.42 - 0.2 * bravo; x.p.freio = 0.5;
    } });
    b.raiz.visible = aparece;
    b.raiz.position.y += alto;
  }
}
