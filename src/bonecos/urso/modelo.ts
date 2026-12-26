// Urso de pelúcia: mole, pesado e sempre a um piscar de olhos de dormir. Ele olha para +X, com o chão em y = 0.
import * as THREE from 'three';
import { TAU, aproximar, misturar, suave, trilha } from '../../nucleo/matematica';
import { Cordao } from '../../nucleo/cordao';
import { Cola, comPele, grupo, ligar, malha, material, pelucia } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';
import { Boneco, seguir, type Entrada } from '../boneco';
import { ANIMACOES } from './animacoes';
import { Aderecos } from './aderecos';
import { CABECA_URSO, CORES_URSO as C, OMBRO, barraDaTouca, bola, cabeca, estrelinha, marcar, pata, pe, perna, raioDaTouca, tronco } from './partes';
import { NEUTRO_URSO, RostoUrso, type ExpressaoUrso } from './rosto';
import { DURACAO_URSO, type AnimUrso } from './tempos';

export { DURACAO_URSO, type AnimUrso };
export const QUADRIL_URSO = 0.4, PES_URSO = 0.205;
const PESCOCO = 0.62, BRACO = 0.5, ANEIS = 14, ELOS = 8, RABICHO = 0.9;

export interface MaoUrso {
  esp: 'corpo' | 'cabeca' | 'raiz'; x: number; y: number; z: number;
  /** Para que lado o cotovelo aponta: -1 para baixo, 1 para cima. */
  dobra: number;
  /** 0 firme, 1 pendurado como pano. */
  mole: number;
}
export interface PoseUrso extends ExpressaoUrso {
  cx: number; cy: number; cz: number; frente: number; rola: number; gira: number; amassa: number; barriga: number;
  pesc: number; cabP: number; cabY: number; cabT: number; orelha: number;
  p1x: number; p1y: number; p1z: number; p1r: number; p2x: number; p2y: number; p2z: number; p2r: number;
  tombo: number; tomboZ: number;
}
const POSE: PoseUrso = {
  ...NEUTRO_URSO, cx: 0, cy: 0, cz: 0, frente: 0, rola: 0, gira: 0, amassa: 1, barriga: 0, pesc: 0, cabP: 0, cabY: 0, cabT: 0, orelha: 0,
  p1x: 0, p1y: 0, p1z: 0, p1r: 0, p2x: 0, p2y: 0, p2z: 0, p2r: 0, tombo: 0, tomboZ: 0,
};
const DIRETO = new Set<keyof PoseUrso>(['bolha']);
export const repousoUrso = (s: number): MaoUrso => ({ esp: 'corpo', x: 0.06, y: 0.12, z: s * 0.5, dobra: -0.4, mole: 0 });

export interface CtxUrso {
  p: PoseUrso; m: [MaoUrso, MaoUrso]; c: number; t: number; dt: number; vez: number;
  olhoY: number; olhoP: number; outroY: number; outroP: number; b: Urso; passou: (x: number) => boolean;
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), inv = new THREE.Matrix4();

export class Urso extends Boneco {
  protected alturaDosOlhos = 1.4;
  readonly tronco: ReturnType<typeof tronco>;
  readonly cab: ReturnType<typeof cabeca>;
  readonly rosto: RostoUrso;
  readonly patas: THREE.Group[];
  readonly pes: THREE.Group[];
  readonly aderecos: Aderecos;
  private pernas: THREE.Mesh[];
  private bracos: { t: Tubo | null; m: THREE.Mesh }[];
  private atual: PoseUrso = { ...POSE };
  private pos = [new THREE.Vector3(), new THREE.Vector3()];
  private dobras = [-0.4, -0.4]; private moles = [0, 0];
  private pendentes = [0, 1].map(() => new Cordao(4, 6, 2.2));
  private touca: Tubo | null = null;
  readonly toucaG = grupo();
  readonly pompom: THREE.Mesh;
  readonly cordao = new Cordao(ELOS, 6.5, 2.4);
  private estrelas: THREE.Mesh[] = [];
  private antes = ''; private caido = 0; private subindo = 0; private ultimoTombo = 0;
  /** Puxa o pompom para um ponto do rosto: 0 solto, 1 preso. */
  puxa = 0; readonly puxaPara = new THREE.Vector3();
  /** 1 é o normal; menos que isso é o rosto espremido contra o vidro. */
  achata = 1;

  constructor(_envMap: THREE.Texture | null = null, readonly leve = false) {
    super();
    const m = pelucia(), feltro = pelucia({}, 0.4, 0.1), { tudo } = this;
    this.tronco = tronco(m, leve);
    this.cab = cabeca(m, leve);
    this.rosto = new RostoUrso(m, leve);
    this.cab.miolo.add(this.rosto.grupo);
    this.patas = [1, -1].map((s) => pata(m, leve, s));
    this.pes = [1, -1].map((s) => pe(m, leve, s));
    this.pernas = [1, -1].map(() => perna(m, leve));
    this.bracos = [0, 1].map(() => {
      if (leve) { const g = comPele(new Cola().por(new THREE.CylinderGeometry(0.115, 0.118, 1, 8, 1), C.pelo, [0, 0.5, 0]).geometria()); return { t: null, m: marcar(malha(g, m), 'mao') }; }
      const L = 14, t = new Tubo(ANEIS, L, () => C.pelo);
      comPele(t.geometria, (i) => { const a = Math.floor(i / L), b = ((i % L) / L) * TAU; return [Math.cos(b) * 0.12, a * 0.045, Math.sin(b) * 0.12]; });
      return { t, m: marcar(malha(t.geometria, m), 'mao') };
    });
    const T = this.tronco.grupo;
    T.add(...this.bracos.map((b) => b.m), ...this.patas, this.cab.grupo);
    tudo.add(T, ...this.pernas, ...this.pes);
    // touca
    const barra = malha(barraDaTouca(leve), feltro), pomG = comPele(new Cola().por(bola(0.095, 0.095, 0.095, leve, 20), C.felpa).geometria());
    this.pompom = malha(pomG, pelucia({}, 0.9, 0.1));
    this.pompom.userData.parte = 'pompom';
    this.toucaG.position.set(-0.035, 0.265, 0.02);
    this.toucaG.rotation.set(0.1, 0, 0.16);
    this.toucaG.add(barra);
    if (leve) {
      const p: THREE.Vector2[] = []; for (let i = 0; i <= 7; i++) p.push(new THREE.Vector2(raioDaTouca(i / 7), i * 0.06));
      const cone = malha(comPele(new Cola().por(new THREE.LatheGeometry(p, 10), C.touca).geometria()), feltro);
      cone.rotation.set(0, 0, 0.35); this.pompom.position.set(-0.16, 0.44, 0);
      this.toucaG.add(cone, this.pompom);
    } else {
      this.touca = new Tubo(18, 18, () => C.touca);
      comPele(this.touca.geometria, (i) => { const a = Math.floor(i / 18), b = ((i % 18) / 18) * TAU, r = raioDaTouca(a / 17); return [Math.cos(b) * r, a * 0.045, Math.sin(b) * r]; });
      const pano = malha(this.touca.geometria, feltro), est = estrelinha(), am = material(C.estrela, 0.85, { side: THREE.DoubleSide });
      pano.userData.parte = 'touca';
      this.cab.miolo.add(pano, this.pompom);
      for (let i = 0; i < 6; i++) { const e = malha(est, am); e.castShadow = false; this.estrelas.push(e); this.cab.miolo.add(e); }
    }
    this.cab.miolo.add(this.toucaG);
    marcar(this.toucaG, 'touca');
    this.aderecos = new Aderecos(this, leve);
    this.posicionar();
    this.atualizar(0);
  }

  // ---------- quadro a quadro ----------
  atualizar(dt: number, e: Entrada<AnimUrso, CtxUrso> = {}): void {
    const { anim = 'parado', t = 0, vez = 0, camera, outro, ajuste } = e, c = t % DURACAO_URSO[anim];
    this.relogio += dt;
    const p: PoseUrso = { ...POSE }, m: [MaoUrso, MaoUrso] = [repousoUrso(1), repousoUrso(-1)], P = this.passeio;
    P.x = P.y = P.z = P.giro = 0;
    this.puxa = 0; this.achata = 1;
    this.aderecos.esconder();
    this.raiz.updateMatrixWorld();
    const [olhoY, olhoP] = this.mirar(camera), [outroY, outroP] = this.mirar(outro);
    this.verCamera(camera);
    const x: CtxUrso = { p, m, c, t, dt, vez, olhoY, olhoP, outroY, outroP, b: this, passou: this.passagem(anim, c) };
    ANIMACOES[anim](x);
    ajuste?.(x);
    this.reagir(x, dt);
    const pisca = (t + 0.7) % 3.7;
    // ele pisca devagar, como quem quase não volta
    if (p.palpE > 0.2 && p.palpE < 1.05) { const f = trilha(pisca, 3.05, 1, 3.2, 0.05, 3.42, 0.05, 3.68, 1); p.palpE *= f; p.palpD *= trilha(pisca, 3.09, 1, 3.24, 0.05, 3.4, 0.05, 3.62, 1); }
    const voz = this.voz();
    if (voz.abre > 0) { p.boca = Math.max(p.boca, 0.12 + 0.62 * voz.abre); p.larga *= misturar(1, voz.larga, 0.5); }
    seguir(this.atual, p, this.novo ? 1 : aproximar(26, dt), DIRETO);
    const s = this.atual;
    // quem dormiu no chão levanta como joão-bobo
    if (anim !== this.antes) { this.caido = !this.novo && Math.abs(this.ultimoTombo) > 0.5 ? this.ultimoTombo : 0; this.subindo = 0; this.antes = anim; }
    if (this.caido) { this.subindo += dt; s.tomboZ = this.caido * trilha(this.subindo, 0, 1, 0.4, -0.2, 0.68, 0.1, 0.9, -0.04, 1.1, 0); if (this.subindo > 1.1) this.caido = 0; }
    this.ultimoTombo = s.tomboZ;
    this.posicionar();
    this.montar(s, m, dt);
    this.rosto.atualizar(s, this.cab.nariz);
    this.balancarTouca(dt);
    this.novo = false;
  }

  private reagir(x: CtxUrso, dt: number): void {
    const u = (this.cutucao += dt), { p, m } = x;
    if (u > 1.1) return;
    const k = 1 - suave((u - 0.6) / 0.5), o = this.cutucouOnde, bate = Math.exp(-u * 5);
    // pelúcia: afunda onde o dedo entra e volta devagar
    p.amassa *= 1 - 0.13 * bate * Math.cos(u * 22);
    p.rola += 0.1 * bate * Math.sin(u * 19);
    if (o === 'barriga') { p.barriga -= 0.5 * bate; p.palpE = p.palpD = misturar(p.palpE, 0.12, k); p.aperta = misturar(p.aperta, 0.7, k); p.riso = misturar(p.riso, 1, k); p.boca = Math.max(p.boca, 0.35 * k * (0.6 + 0.4 * Math.sin(u * 28))); for (const i of [0, 1]) { m[i].x = misturar(m[i].x, 0.36, k); m[i].y = misturar(m[i].y, 0.2, k); m[i].z = misturar(m[i].z, (i ? -1 : 1) * 0.16, k); } }
    else if (o === 'nariz') { p.franze = k; p.nariz = 1 + 0.4 * bate; p.olhoX = 0; p.olhoY = -0.8 * k; p.cabP += 0.1 * bate; p.palpE = p.palpD = misturar(p.palpE, 1.1, k); }
    else if (o === 'orelha' || o === 'touca' || o === 'pompom') { p.orelha += k * Math.sin(u * 30); p.cabT += 0.22 * bate; if (o !== 'orelha') this.cordao.empurrar(ELOS - 1, 0.012 * bate, 0.02 * bate, 0.012 * bate); }
    else if (o === 'pe') { p.p1y += 0.1 * k * Math.abs(Math.sin(u * 13)); p.p1r += 0.5 * k * Math.abs(Math.sin(u * 13)); }
    else { p.palpE = misturar(p.palpE, 0.95, k); p.palpD = misturar(p.palpD, 0.85, k); p.sobE = p.sobD = misturar(p.sobE, 0.8, k); }
    if (o === 'bolha') p.bolha = 0;
  }

  private montar(s: PoseUrso, m: MaoUrso[], dt: number): void {
    const T = this.tronco.grupo, H = this.cab.grupo;
    this.tombar(s.tombo, s.tomboZ, s.tombo > 0 ? 0.24 : -0.16, s.tomboZ > 0 ? 0.32 : -0.32);
    this.tudo.scale.set(this.achata, 1 + (1 - this.achata) * 0.12, 1 + (1 - this.achata) * 0.3);
    const pe = [[s.p1x, s.p1y, s.p1z, s.p1r], [s.p2x, s.p2y, s.p2z, s.p2r]];
    this.pes.forEach((g, i) => { g.position.set(pe[i][0], Math.max(0, pe[i][1]), (i ? -1 : 1) * PES_URSO + pe[i][2]); g.rotation.set(0, 0, pe[i][3]); g.updateMatrix(); });
    T.position.set(s.cx, QUADRIL_URSO + s.cy, s.cz);
    T.rotation.set(s.rola, -s.gira, -s.frente, 'YZX');
    const a = s.amassa, l = 1 / Math.sqrt(a);
    T.scale.set(l, a, l);
    T.updateMatrix();
    const bg = this.tronco.barriga;
    bg.scale.set(1 + 0.16 * s.barriga, 1 + 0.03 * s.barriga, 1 + 0.12 * s.barriga);
    this.pernas.forEach((o, i) => ligar(o, v1.set(-0.01, 0.1, 0).applyMatrix4(this.pes[i].matrix), v2.set(0, 0.12, (i ? -1 : 1) * 0.17).applyMatrix4(T.matrix)));
    H.position.set(0, PESCOCO + s.pesc, 0);
    // a cabeça não amassa junto com o corpo
    H.scale.set(1 / l, 1 / a, 1 / l);
    H.rotation.set(s.cabT, -s.cabY, s.cabP, 'YZX');
    H.updateMatrix();
    this.cab.orelhas.forEach((o, i) => (o.rotation.x = (i ? -1 : 1) * (0.12 + 0.35 * s.orelha)));
    this.moverBracos(m, dt);
  }

  private moverBracos(m: MaoUrso[], dt: number): void {
    const T = this.tronco.grupo, H = this.cab.grupo, a = this.novo ? 1 : aproximar(24, dt);
    this.raiz.updateMatrixWorld();
    for (let i = 0; i < 2; i++) {
      const h = m[i], lado = i ? -1 : 1, S = v1.set(OMBRO[0], OMBRO[1], lado * OMBRO[2]), alvo = v2.set(h.x, h.y, h.z);
      if (h.esp === 'cabeca') alvo.applyMatrix4(H.matrix);
      if (h.esp === 'raiz') alvo.applyMatrix4(inv.copy(this.tudo.matrix).multiply(T.matrix).invert());
      this.moles[i] = misturar(this.moles[i], h.mole, a);
      if (h.mole > 0 || this.moles[i] > 0.02) {
        // braço de pano: pendura de verdade, no mundo
        const c = this.pendentes[i], o = v3.copy(S).applyMatrix4(T.matrixWorld), elo = (BRACO / 3) * this.escala;
        if (this.novo || this.moles[i] < 0.03) c.soltar(o, v4.copy(alvo).applyMatrix4(T.matrixWorld).sub(o).normalize(), elo);
        else c.mover(dt, o, elo, (p) => { if (p.y < 0.05 * this.escala) p.y = 0.05 * this.escala; });
        alvo.lerp(T.worldToLocal(v4.copy(c.p[3])), this.moles[i]);
      }
      this.pos[i].lerp(alvo, h.mole > 0.5 ? 1 : a);
      this.dobras[i] = misturar(this.dobras[i], h.dobra, a);
      const W = this.pos[i], d = v3.subVectors(W, S), l = d.length(), falta = Math.sqrt(Math.max(0, BRACO * BRACO - l * l)) * 0.62;
      const polo = v4.set(-0.35, this.dobras[i], lado * 0.75).addScaledVector(d, -v4.dot(d) / Math.max(1e-4, l * l)).normalize(), B = this.bracos[i], P = this.patas[i];
      const mx = (S.x + W.x) / 2 + polo.x * falta * 1.25, my = (S.y + W.y) / 2 + polo.y * falta * 1.25, mz = (S.z + W.z) / 2 + polo.z * falta * 1.25;
      if (B.t) {
        for (let k = 0; k < ANEIS; k++) { const u = k / (ANEIS - 1), q = 1 - u, A = q * q, M = 2 * q * u, F = u * u; B.t.ponto(k, A * S.x + M * mx + F * W.x, A * S.y + M * my + F * W.y, A * S.z + M * mz + F * W.z); }
        B.t.refazer((u) => (0.13 - 0.016 * Math.sin(u * Math.PI)) * Math.sqrt(Math.min(1, 0.05 + u * 7)));
      } else ligar(B.m, S, W);
      P.position.copy(W);
      P.quaternion.setFromUnitVectors(CIMA, v3.set(W.x - mx, W.y - my, W.z - mz).normalize());
    }
  }

  /** O rabicho da touca cai para onde o peso manda e nunca atravessa a cabeça. */
  private balancarTouca(dt: number): void {
    if (!this.touca) return;
    const M = this.cab.miolo, c = this.cordao, e = this.escala, elo = (RABICHO / (ELOS - 1)) * e;
    this.raiz.updateMatrixWorld();
    const topo = v1.set(-0.05, 0.31, 0.03).applyMatrix4(M.matrixWorld), centro = v2.set(0, 0, 0).applyMatrix4(M.matrixWorld), lateral = new THREE.Vector3(0, 0, 1).transformDirection(M.matrixWorld);
    if (this.novo) c.soltar(topo, v3.set(-0.75, 0.55, 0.5).transformDirection(M.matrixWorld), elo);
    else c.mover(dt, topo, elo, (p, i) => {
      // cabeça, focinho e chão
      const r = (0.445 + 0.05 * (i / ELOS)) * e, d = v3.subVectors(p, centro), l = d.length();
      if (l < r && i > 1) p.addScaledVector(d, (r - l) / Math.max(1e-5, l) * 0.8);
      // na frente do rosto ele escorrega para o lado, senão esconde os olhos
      if (i > 2) { const q = v3.copy(p); M.worldToLocal(q); if (q.x > 0.12 && q.z < 0.5 && q.z > -0.35) p.addScaledVector(lateral, (0.5 - q.z) * 0.16 * e); }
      if (p.y < 0.09 * e) p.y = 0.09 * e;
    });
    // num tranco forte o pano não estica: cada pedaço volta para perto do anterior
    for (let i = 1; i < ELOS; i++) { const d = v3.subVectors(c.p[i], c.p[i - 1]), l = d.length(); if (l > elo * 1.25) c.p[i].copy(c.p[i - 1]).addScaledVector(d, (elo * 1.25) / l); }
    if (this.puxa > 0) {
      // dá a volta pelo lado do rosto até chegar ao ponto que puxa
      const f = this.puxaPara;
      for (let i = 2; i < ELOS; i++) { const u = i / (ELOS - 1), q = 1 - u, a = q * q * q, b = 3 * q * q * u, d = 3 * q * u * u, g = u * u * u; v3.set(-0.05 * a + 0.05 * b + (f.x + 0.02) * d + f.x * g, 0.31 * a + 0.5 * b + (f.y + 0.42) * d + f.y * g, 0.03 * a + 0.5 * b + (f.z + 0.56) * d + f.z * g).applyMatrix4(M.matrixWorld); c.p[i].lerp(v3, this.puxa * Math.min(1, 0.35 + u)); }
    }
    // os primeiros anéis saem retos da barra; depois o pano segue o cordão
    const pts = c.p.map((p) => M.worldToLocal(v3.copy(p)).clone()), curva = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.035, 0.262, 0.02), new THREE.Vector3(-0.058, 0.37, 0.028), ...pts.slice(1)]), t = this.touca;
    for (let i = 0; i < 18; i++) { curva.getPoint(i / 17, v3); t.ponto(i, v3.x, v3.y, v3.z); }
    t.refazer((u) => raioDaTouca(u));
    this.pompom.position.copy(pts[ELOS - 1]);
    this.estrelas.forEach((s, i) => {
      const k = [2, 4, 6, 8, 10, 5][i], lado = [0.3, 2.1, 5.2, 0.9, 3.6, 4.2][i], q = Math.floor((lado / TAU) * 18), n = (k * 18 + q) * 3, G = t.geometria.attributes, a = G.position.array, b = G.normal.array;
      s.position.set(a[n] + b[n] * 0.004, a[n + 1] + b[n + 1] * 0.004, a[n + 2] + b[n + 2] * 0.004);
      s.quaternion.setFromUnitVectors(v4.set(0, 0, 1), v3.set(b[n], b[n + 1], b[n + 2]));
      s.scale.setScalar(1 - k * 0.045);
    });
  }

  private pend = { a: 0, v: 0, x: 0, z: 0, vx: 0, vz: 0, novo: true };
  private gancho: { p: THREE.Vector3; giro: number; k: number } | null = null;
  /** Alguém o segura pela touca: ele balança como roupa no varal. `k` vai de 0, no chão, a 1, pendurado. */
  pendurar(p: THREE.Vector3 | null, giro = 0, k = 1, dt = 0): void {
    const q = this.pend;
    if (!p) { this.gancho = null; q.novo = true; q.a = q.v = 0; return; }
    if (q.novo || dt <= 0) { q.novo = false; q.x = p.x; q.z = p.z; q.vx = q.vz = 0; }
    else {
      const vx = (p.x - q.x) / dt, vz = (p.z - q.z) / dt, f = Math.min(60, 1 / dt), ax = Math.max(-26, Math.min(26, (vx - q.vx) * f * 0.5)), az = Math.max(-26, Math.min(26, (vz - q.vz) * f * 0.5)), lado = ax * Math.sin(giro) + az * Math.cos(giro);
      q.x = p.x; q.z = p.z; q.vx += (vx - q.vx) * 0.5; q.vz += (vz - q.vz) * 0.5;
      for (let i = 0, h = dt / 4; i < 4; i++) { q.v += (-46 * q.a - 2.6 * q.v + lado * 3) * h; q.a = Math.max(-1.1, Math.min(1.1, q.a + q.v * h)); }
    }
    this.gancho = { p, giro, k };
  }
  protected override posicionar(): void {
    super.posicionar();
    const g = this.gancho, r = this.raiz;
    r.rotation.order = 'YXZ'; r.rotation.x = 0;
    if (!g) return;
    // o ponto da touca que está na boca, medido na pose do quadro anterior
    r.worldToLocal(this.cab.miolo.localToWorld(v1.set(-0.058, 0.39, 0.028)));
    r.rotation.set(this.pend.a * g.k, g.giro, 0);
    v1.multiplyScalar(this.escala).applyEuler(r.rotation);
    r.position.lerp(v2.copy(g.p).sub(v1), g.k);
  }

  centro(em: THREE.Vector3): THREE.Vector3 { return this.ponto('cabeca', 0, 0.3, 0, em).add(this.raiz.position).multiplyScalar(0.5); }
  ponto(de: 'corpo' | 'cabeca' | 'raiz' | 0 | 1, x: number, y: number, z: number, em = new THREE.Vector3()): THREE.Vector3 {
    const o = de === 'corpo' ? this.tronco.grupo : de === 'cabeca' ? this.cab.miolo : de === 'raiz' ? this.raiz : this.patas[de];
    o.updateWorldMatrix(true, false);
    return em.set(x, y, z).applyMatrix4(o.matrixWorld);
  }
  noRaiz(de: 'corpo' | 'cabeca' | 0 | 1, x: number, y: number, z: number): THREE.Vector3 { return this.raiz.worldToLocal(this.ponto(de, x, y, z)); }
  soltarDe(tipo: Parameters<Boneco['soprar']>[0], de: 'corpo' | 'cabeca' | 'raiz', x: number, y: number, z: number, dx: number, dy: number, dz: number, forca = 1): void {
    const a = this.ponto(de, x, y, z), b = this.ponto(de, x + dx, y + dy, z + dz).sub(a).normalize();
    this.soprar(tipo, a, b, forca);
  }
  /** Ponta do nariz no mundo. */
  get ventas(): THREE.Vector3 { const [fx, fy] = CABECA_URSO.focinho; return this.ponto('cabeca', fx + 0.25, fy + 0.03, 0); }
}
