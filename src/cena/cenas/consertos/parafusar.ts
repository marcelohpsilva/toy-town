// Parafusar: o palhaço tem um parafuso frouxo na testa. Cada volta do dedo põe um pouco de juízo no lugar; voltas demais tiram tudo.
import * as THREE from 'three';
import { aberto, levar, mao } from '../../../bonecos/palhaco/gestos';
import type { Contexto } from '../../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../../bonecos/palhaco/rosto';
import { TAU, aproximar, limitar, misturar, suave, trilha } from '../../../nucleo/matematica';
import { ACO, BORRACHA, Cola, encaixe, grupo, malha, material, verniz } from '../../../nucleo/pecas';
import type { Alvo } from '../cena';
import { Gesto, voltaCurta } from './gesto';

/** Voltas até ficar justo, quanto ele sai da testa e quantas voltas a mais ele aguenta. */
const VOLTAS = 3, FORA = 0.3, DEMAIS = 0.85;
const v = new THREE.Vector3();

/** Parafuso de brinquedo deitado em X: a cabeça olha para +X. */
function parafuso(m: THREE.Material): THREE.Group {
  const c = new Cola(), latao = '#f6b73c', perfil = [[0, 0.062], [0.05, 0.06], [0.098, 0.044], [0.122, 0.018], [0.124, 0], [0.116, -0.016], [0, -0.016]].map(([r, x]) => new THREE.Vector2(r, x));
  c.por(new THREE.LatheGeometry(perfil.reverse(), 34), latao, encaixe(0, 0, 0, 0, 0, -Math.PI / 2), ACO);
  // fenda em cruz
  for (const g of [0, Math.PI / 2]) c.por(new THREE.BoxGeometry(0.014, 0.168, 0.034), '#3a2a18', encaixe(0.0565, 0, 0, g), BORRACHA);
  c.por(new THREE.CylinderGeometry(0.04, 0.034, 0.42, 14), '#c98a22', encaixe(-0.22, 0, 0, 0, 0, Math.PI / 2), ACO);
  const helice = new THREE.CatmullRomCurve3(Array.from({ length: 97 }, (_, i) => { const u = i / 96, a = u * TAU * 8; return new THREE.Vector3(-0.02 - 0.38 * u, Math.cos(a) * 0.046, Math.sin(a) * 0.046); }));
  c.por(new THREE.TubeGeometry(helice, 180, 0.011, 5), latao, undefined, ACO);
  const g = grupo(0, 0, 0, malha(c.geometria(), m));
  g.traverse((o) => { o.userData.parte = 'parafuso'; });
  return g;
}

export class Parafusar extends Gesto {
  get dica(): string { return this.fase === 'justo' ? 'Só mais uma voltinha, para garantir?' : this.fase === 'voou' ? 'Era melhor não…' : 'Gire o dedo em volta do parafuso'; }
  readonly enquadro = { x: 0, y: 0.755, z: 0, meiaLargura: 0.205, meiaAltura: 0.24, elevacao: 0.1, lado: 0.3 };
  private suporte = grupo(); private pino: THREE.Group | null = null; private furo: THREE.Mesh | null = null;
  private fase: 'frouxo' | 'justo' | 'voou' = 'frouxo';
  private tf = 0; private voltas = 0; private angulo = 0; private marca = 0; private re = 0; private mexe = 0; private toques = 0; private fala = 2.2;
  private segura = false; private a0 = 0; private x0 = 0; private y0 = 0; private dir: number | null = null; private centro: [number, number] = [0, 0]; private curvas = 0; private angulos = 0; private desde = 0;
  private voo = { p: new THREE.Vector3(), v: new THREE.Vector3(), t: -1, bateu: false };
  private solto = grupo();

  entrar(): void {
    const { palhaco: p, quintal } = this.m;
    p.raiz.visible = true; p.prender(null); p.escala = 0.33;
    p.casa.x = p.casa.z = 0; p.casa.giro = -Math.PI / 2;
    p.reiniciar();
    if (!this.pino) {
      const m = verniz(this.m.reflexo);
      this.pino = parafuso(m); this.solto = parafuso(m); this.solto.scale.setScalar(p.escala);
      this.furo = malha(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 20), material('#3b2114', 0.95)); this.furo.rotation.z = Math.PI / 2; this.furo.castShadow = false;
      this.suporte.position.set(0.276, 0.262, 0); this.suporte.rotation.z = 0.62;
      this.suporte.add(this.pino, this.furo); this.suporte.userData.avulso = true;
      p.cabeca.add(this.suporte); quintal.cena.add(this.solto);
    }
    this.suporte.visible = true;
    this.afrouxar();
  }
  sair(): void { this.m.palhaco.raiz.visible = false; this.suporte.visible = this.solto.visible = false; }
  private afrouxar(): void { this.fase = 'frouxo'; this.tf = 0; this.voltas = 0; this.marca = 0; this.re = 0; this.toques = 0; this.quieto = 0; this.pronto = false; this.pino!.visible = true; this.solto.visible = false; this.voo.t = -1; }
  /** 0 frouxo, 1 justo. */
  private get k(): number { return limitar(this.voltas / VOLTAS, 0, 1); }
  private get alem(): number { return limitar((this.voltas - VOLTAS) / DEMAIS, 0, 1); }

  override pegar(x: number, y: number): void {
    // o centro do giro fica onde o parafuso estava quando o dedo encostou: a cabeça balança, o dedo não
    const [cx, cy] = (this.centro = this.m.naTela(this.suporte.getWorldPosition(v)));
    this.segura = this.fase !== 'voou'; this.a0 = Math.atan2(y - cy, x - cx); this.x0 = x; this.y0 = y; this.dir = null; this.curvas = this.angulos = this.desde = 0;
  }
  override soltar(): void { this.segura = false; }
  override arrastar(x: number, y: number): void {
    if (!this.segura) return;
    const [cx, cy] = this.centro, dx = x - this.x0, dy = y - this.y0, a = Math.atan2(y - cy, x - cx), longe = Math.hypot(x - cx, y - cy) > 14;
    const d = longe ? limitar(voltaCurta(a - this.a0), -1.1, 1.1) : 0;
    this.a0 = a;
    if (dx * dx + dy * dy > 100) {
      // quem desenha círculos longe do parafuso também aparafusa: aí vale a curva do dedo
      const dir = Math.atan2(dy, dx), curva = this.dir === null ? 0 : voltaCurta(dir - this.dir);
      this.x0 = x; this.y0 = y; this.dir = dir;
      this.curvas = this.curvas * 0.93 + (Math.abs(curva) < 1.7 ? curva : 0); this.angulos = this.angulos * 0.93 + this.desde; this.desde = 0;
      if (Math.abs(this.curvas) > 2 && Math.abs(this.angulos) < 0.4 * Math.abs(this.curvas) && curva * this.curvas > 0) { this.girar(limitar(curva, -1.1, 1.1) * 0.85); return; }
    }
    this.desde += d;
    if (d) this.girar(d);
  }
  private girar(d: number): void {
    this.quieto = 0; this.mexe = 1;
    this.angulo += d;
    if (d > 0) { this.re = Math.max(0, this.re - d * 2); this.voltas += (d / TAU) * (this.k < 0.8 ? 1.2 : 0.95); }
    // para trás ele quase não anda, a não ser que insistam
    else { this.re -= d; this.voltas += (d / TAU) * (this.re > 4 ? 1 : 0.12); }
    const passo = Math.floor(this.angulo / (TAU / 8));
    if (passo !== this.marca) {
      const frente = passo > this.marca;
      this.marca = passo;
      if (!frente) this.m.dizer('catraca', { vol: 1.2, tom: -2 });
      else if (this.alem > 0) { this.m.dizer('rosca', { tom: 9 + 9 * this.alem, vol: 1.2 }); this.m.palco.tremer(0.15 + 0.3 * this.alem); }
      else this.m.dizer('rosca', { tom: -4 + 10 * this.k });
      this.m.palhaco.empurrar(0, 0.4, frente ? -0.6 : 0.6);
    }
    if (this.fase === 'frouxo' && this.voltas >= VOLTAS) {
      this.fase = 'justo'; this.tf = 0; this.pronto = true; this.voltas = VOLTAS;
      this.m.dizer('apertou'); this.m.dizer(this.m.sortear(['tada', 'risadinha', 'dica']), {}, 0.45); this.m.dizer('consertou', { vol: 0.8 }, 0.35);
      this.estrelas(this.suporte.getWorldPosition(v).clone(), 7);
    } else if (this.alem >= 1) this.saltar(true);
    else if (this.voltas < -0.45) this.saltar(false);
  }
  /** O parafuso escapa: apertado demais, vai parar no vidro; girado ao contrário, cai na grama. */
  private saltar(demais: boolean): void {
    const { palhaco: p, palco } = this.m, w = this.voo;
    this.fase = 'voou'; this.tf = 0; this.pronto = false; this.segura = false;
    this.suporte.getWorldPosition(w.p); w.t = 0; w.bateu = !demais;
    if (demais) w.v.copy(palco.camera.position).sub(w.p).multiplyScalar(1 / 0.3); else w.v.set(0.12, 0.75, 0.35);
    this.pino!.visible = false; this.solto.visible = true;
    this.m.dizer(demais ? 'boingGrande' : 'salta'); this.m.dizer(demais ? 'grito' : 'ue', {}, 0.12);
    palco.tremer(demais ? 1 : 0.2); p.empurrar(demais ? -6 : -1, demais ? 14 : 4, 1);
  }
  override tocar(a: Alvo): boolean {
    if (a.parte !== 'parafuso') return false;
    this.m.dizer('apertou', { tom: this.fase === 'justo' ? 0 : -7, vol: 0.7 });
    if (this.fase === 'justo' && ++this.toques >= 3) { this.m.dizer('salta', { tom: 2 }, 0.05); this.m.dizer('soluco', {}, 0.2); this.afrouxar(); }
    return true;
  }

  avancar(dt: number, t: number): void {
    const { palhaco: p, palco, quintal: q } = this.m;
    this.quieto += dt; this.tf += dt; this.mexe = Math.max(0, this.mexe - dt * 2.2);
    if (this.fase === 'frouxo' && !this.segura) {
      // sozinho, ele afrouxa e fala bobagem
      this.voltas = misturar(this.voltas, Math.min(this.voltas, 0.02), this.quieto > 4 ? aproximar(0.25, dt) : 0);
      if ((this.fala -= dt) < 0) { this.fala = 3.6 + 2 * Math.random(); this.m.dizer(this.m.sortear(['soluco', 'ue', 'risadinha', 'cantarola']), { tom: -5 + 5 * this.k, vol: 0.8 }); }
    }
    // largou com aperto demais: a cara volta devagar para o tamanho dela
    if (this.fase === 'justo' && !this.segura && this.alem > 0) this.voltas = Math.max(VOLTAS, this.voltas - dt * 0.9);
    if (this.fase === 'voou' && this.tf > 2.1) { this.m.dizer('surge', { vol: 1.2 }); this.m.dizer('salta', { tom: 5, vol: 0.6 }, 0.08); this.afrouxar(); }
    const fora = FORA * (1 - this.k) - 0.02 * this.alem, chega = this.fase === 'frouxo' ? trilha(this.tf, 0, 0.2, 0.12, 1.12, 0.24, 1) : 1;
    this.pino!.position.x = 0.018 + fora + (this.fase === 'frouxo' && this.quieto > 2.5 ? 0.012 * Math.sin(t * 24) * Math.max(0, Math.sin(t * 2.2)) : 0);
    this.pino!.rotation.set(-this.angulo, 0, 0); this.pino!.scale.setScalar(chega);
    this.voar(dt);
    p.atualizar(dt, { anim: 'solto', t, camera: palco.camera.position, ajuste: (x) => this.posar(x, t) });
    q.animar(dt, t, false);
  }
  private voar(dt: number): void {
    const w = this.voo, o = this.solto;
    if (w.t < 0) return;
    w.t += dt;
    if (!w.bateu && w.t > 0.255) {
      // bateu no vidro
      w.bateu = true; w.v.set(0.1, 0.2, 0.05);
      const [x, y] = this.m.vidro.atras(w.p);
      this.m.vidro.por('toc', x, y); this.m.dizer('vidroToc', { vol: 1.2 }); this.m.dizer('ai', {}, 0.25); this.m.palco.tremer(0.6);
    }
    if (w.bateu) w.v.y -= 4.2 * dt;
    w.p.addScaledVector(w.v, dt);
    o.position.copy(w.p); o.rotation.set(w.t * 19, w.t * 7, w.t * 11);
    if (w.p.y < 0.02 && o.visible) { o.visible = false; this.m.dizer('pilhaPula', { vol: 0.6, tom: 5 }); }
  }

  private posar(x: Contexto, t: number): void {
    const { p } = x, L = this.fase === 'voou' ? 1 : 1 - this.k, A = this.alem, tf = this.tf;
    p.freio = 0.55 * (1 - L); p.chY = 0.12; p.chT = -0.1;
    // juízo frouxo: cada olho vai para um lado e a cabeça não para
    p.cabT = L * (0.17 * Math.sin(t * 2.1) + 0.08); p.cabP = L * 0.12 * Math.sin(t * 3.3 + 1); p.cabY = L * 0.16 * Math.sin(t * 1.4);
    p.lz = 0.05 * L * Math.sin(t * 1.9); p.lx = 0.04 * L * Math.sin(t * 2.9);
    p.olhoX = 0.55 * L * Math.sin(t * 3.7); p.olhoY = 0.5 * L * Math.cos(t * 3.1); p.vesgo = 0.95 * L * Math.sin(t * 1.7);
    p.palpE = 0.95 + 0.2 * L * Math.sin(t * 2.7); p.palpD = 0.95 - 0.4 * L * (0.5 + 0.5 * Math.sin(t * 2.3));
    p.sobE = 0.5 * L * Math.sin(t * 2); p.sobD = -0.4 * L * Math.sin(t * 2.6); p.lingua = L > 0.4 ? 1 : 0; p.boca = 0.08 + 0.3 * L; p.torta = 0.6 * L * Math.sin(t * 1.3); p.riso = 0.65;
    // com o dedo no parafuso, ele acompanha a própria testa
    const m = suave(this.mexe * 1.6) * (this.fase === 'voou' ? 0 : 1);
    p.vesgo = misturar(p.vesgo, 0.62, m); p.olhoX = misturar(p.olhoX, 0.2 * Math.cos(this.angulo), m); p.olhoY = misturar(p.olhoY, 0.95, m); p.sobE = misturar(p.sobE, 0.6, m); p.sobD = misturar(p.sobD, 0.6, m); p.cabT += 0.06 * m * Math.sin(this.angulo);
    // as luvas ficam no quadro: zonzas quando falta juízo, na cara enquanto o parafuso entra, abertas quando ele está justo
    for (const i of [0, 1]) {
      const l = i ? -1 : 1, solta = aberto(l, 0.34 + 0.09 * L * Math.sin(t * 2.6 + i * 2.1), 0.5 + 0.04 * L * Math.sin(t * 1.9 + i));
      x.m[i] = levar(solta, mao({ esp: 'cabeca', x: 0.24, y: -0.24, z: l * 0.43, rx: -l * 0.3, rz: -0.2, dobra: 0.25, abre: 0.6 }), Math.max(m, A));
    }
    if (this.fase === 'justo' && A < 0.05) {
      const ok = 1 - m;
      fazerCara(p, CARAS.susto, (1 - suave((tf - 0.22) / 0.15)) * ok); fazerCara(p, tf < 2.4 ? CARAS.feliz : CARAS.orgulhoso, suave((tf - 0.3) / 0.2) * ok);
      p.vesgo *= 1 - ok; p.lingua = 0; p.cabP += 0.1 * Math.sin(tf * 9) * Math.exp(-tf * 1.2) * ok; p.chY += 0.25 * Math.max(0, Math.sin(Math.min(1, tf / 0.45) * Math.PI));
      if (tf > 5) { fazerCara(p, { palpE: 0.95, palpD: 0.95, aperta: 0.3 }, ok); p.olhoX = misturar(limitar(x.olhoY, -1, 1), p.olhoX, m); }
    }
    if (A > 0) {
      // apertado demais: a cara encolhe e os olhos não cabem mais
      fazerCara(p, CARAS.panico, A); p.boca = misturar(p.boca, 0.12, A); p.larga = misturar(1, 0.7, A); p.vesgo = 0.75 * A; p.olhoY = 0.9 * A; p.cabAperta = 1 - 0.24 * A; p.lx += 0.012 * A * Math.sin(t * 61); p.lz += 0.012 * A * Math.sin(t * 73); p.chY += 0.2 * A;
    }
    if (this.fase === 'voou') { const u = tf; fazerCara(p, CARAS.panico, 1 - suave((u - 0.7) / 0.4)); p.vib = 2 * Math.exp(-u * 1.3); p.vesgo = Math.sin(u * 9); p.cabAperta = 1 + 0.25 * Math.exp(-u * 4) * Math.cos(u * 22); p.chY += 0.9 * Math.max(0, Math.sin(Math.min(1, u / 0.8) * Math.PI)); }
  }
}
