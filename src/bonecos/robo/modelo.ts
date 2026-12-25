// Robô de lata: educado, duro e sempre com a pilha no fim. Ele olha para +X, com o chão em y = 0.
import * as THREE from 'three';
import { aproximar, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { Cola, ligar, malha, verniz, type Acabamento } from '../../nucleo/pecas';
import { Boneco, seguir, type Entrada } from '../boneco';
import { ANIMACOES } from './animacoes';
import { Aderecos } from './aderecos';
import { BRACO, CABECA, CORES_ROBO, TRONCO, braco, cabeca, pe, sanfona, tronco, type PecasBraco } from './partes';
import { NEUTRO_ROBO, RostoRobo, type ExpressaoRobo, type NomeDaBoca } from './rosto';
import { DURACAO_ROBO, type AnimRobo } from './tempos';

export { DURACAO_ROBO, type AnimRobo };

/** Altura do quadril e meia distância entre os pés. */
export const QUADRIL = 0.45, PES = 0.215;
const PESCOCO = 0.07, L1 = BRACO.cima, L2 = BRACO.baixo;

export interface MaoRobo {
  esp: 'corpo' | 'cabeca' | 'raiz'; x: number; y: number; z: number;
  /** 1 = a garra segue o antebraço; 0 = usa os ângulos rx, ry, rz. */
  livre: number; rx: number; ry: number; rz: number; torce: number;
  /** 0 fechada, 1 aberta. */
  garra: number;
}
export interface PoseRobo extends ExpressaoRobo {
  // quadril em relação aos pés, inclinação, balanço e torção do tronco
  cx: number; cy: number; cz: number; frente: number; rola: number; gira: number; amassa: number;
  pesc: number; cabP: number; cabY: number; cabT: number; cabS: number; tampa: number; tampaT: number; orelha: number;
  /** 0 em pé, 1 caída. */
  antena: number;
  p1x: number; p1y: number; p1r: number; p2x: number; p2y: number; p2r: number;
  /** Porta das pilhas (0 fechada, 1 aberta), giro das pilhas e carga de 0 a 4. */
  porta: number; pilha: number; carga: number;
  /** Lata quente de raiva, chacoalhar e queda como tábua. */
  calor: number; treme: number; tombo: number; tomboZ: number;
}
const POSE: PoseRobo = {
  ...NEUTRO_ROBO, cx: 0, cy: 0, cz: 0, frente: 0, rola: 0, gira: 0, amassa: 1, pesc: 0, cabP: 0, cabY: 0, cabT: 0, cabS: 1, tampa: 0, tampaT: 0, orelha: 0, antena: 0,
  p1x: 0, p1y: 0, p1r: 0, p2x: 0, p2y: 0, p2r: 0, porta: 0, pilha: 0, carga: 3, calor: 0, treme: 0, tombo: 0, tomboZ: 0,
};
const DIRETO = new Set<keyof PoseRobo>(['pilha', 'orelha', 'treme', 'carga', 'cy', 'cabY']);

export const repouso = (s: number): MaoRobo => ({ esp: 'corpo', x: 0.03, y: 0.1, z: s * 0.6, livre: 1, rx: 0, ry: 0, rz: 0, torce: 0, garra: 0.35 });

/** Onde está um braço solto. `local`: medido no tronco, em vez de no quintal. */
export interface BracoSolto { ombro: THREE.Vector3; pulso: THREE.Vector3; polo: THREE.Vector3; local: boolean }

export interface CtxRobo {
  p: PoseRobo; m: [MaoRobo, MaoRobo]; boca: NomeDaBoca; c: number; t: number; dt: number; vez: number;
  olhoY: number; olhoP: number; outroY: number; outroP: number; b: Robo; passou: (x: number) => boolean;
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), dir = new THREE.Vector3(), cot = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), CIMA = new THREE.Vector3(0, 1, 0);
const FRIA = new THREE.Color('#ffffff'), QUENTE = new THREE.Color('#ff3b1f'), ligada = new THREE.Color(), DESLIGADA = new THREE.Color('#33405a');
const OSSO: Acabamento = [0.4, 0.5];

export class Robo extends Boneco {
  protected alturaDosOlhos = 1.65;
  readonly tronco: ReturnType<typeof tronco>;
  readonly cab: ReturnType<typeof cabeca>;
  readonly rosto: RostoRobo;
  readonly bracos: PecasBraco[];
  readonly pes: THREE.Group[];
  readonly aderecos: Aderecos;
  private pernas: THREE.Mesh[];
  private pescoco: THREE.Mesh;
  private pintura: THREE.MeshStandardMaterial;
  private atual: PoseRobo = { ...POSE };
  private alvo = [new THREE.Vector3(), new THREE.Vector3()];
  private pos = [new THREE.Vector3(), new THREE.Vector3()];
  private gir = [new THREE.Quaternion(), new THREE.Quaternion()];
  private garras = [0.35, 0.35];
  private ant = new THREE.Vector2(); private antV = new THREE.Vector2();
  private topo = new THREE.Vector3(); private topoV = new THREE.Vector3();
  private cargaVista = -1;
  private antes = ''; private caido = 0; private subindo = 0; private ultimoTombo = 0;
  /** Peças fora do lugar: a cena diz onde cada uma está. Com null, a peça volta para o corpo. */
  readonly solta: { cabeca: { m: THREE.Matrix4; local: boolean } | null; bracos: [BracoSolto | null, BracoSolto | null] } = { cabeca: null, bracos: [null, null] };

  constructor(envMap: THREE.Texture | null = null, readonly leve = false) {
    super();
    const m = verniz(envMap), brilho = envMap ? { envMap, envMapIntensity: 0.42 } : {}, { tudo } = this;
    this.pintura = verniz(envMap);
    this.tronco = tronco(m, leve);
    this.cab = cabeca(m, this.pintura, leve);
    this.rosto = new RostoRobo(m, brilho, leve);
    this.cab.grupo.add(this.rosto.grupo);
    this.pescoco = malha(new Cola().por(sanfona(0.13, 2, leve), CORES_ROBO.borracha, undefined, OSSO).geometria(), m);
    this.pescoco.userData.parte = 'cabeca';
    this.bracos = [1, -1].map(() => braco(m, leve));
    this.pes = [1, -1].map(() => pe(m, leve));
    const perna = new Cola().por(sanfona(0.088, 4, leve), CORES_ROBO.borracha, undefined, OSSO).geometria();
    this.pernas = [1, -1].map(() => { const a = malha(perna, m); a.userData.parte = 'pe'; return a; });
    const t = this.tronco.grupo;
    for (const b of this.bracos) t.add(b.ombro, b.cima, b.cotovelo, b.baixo, b.mao);
    t.add(this.pescoco, this.cab.grupo);
    tudo.add(t, ...this.pes, ...this.pernas);
    this.aderecos = new Aderecos(this, m, leve);
    this.posicionar();
    this.atualizar(0);
  }

  // ---------- quadro a quadro ----------
  atualizar(dt: number, e: Entrada<AnimRobo, CtxRobo> = {}): void {
    const { anim = 'parado', t = 0, vez = 0, camera, outro, ajuste } = e, c = t % DURACAO_ROBO[anim];
    this.relogio += dt;
    const p: PoseRobo = { ...POSE }, m: [MaoRobo, MaoRobo] = [repouso(1), repouso(-1)], P = this.passeio;
    P.x = P.y = P.z = P.giro = 0;
    this.aderecos.esconder();
    this.raiz.updateMatrixWorld();
    const [olhoY, olhoP] = this.mirar(camera), [outroY, outroP] = this.mirar(outro);
    this.verCamera(camera);
    const x: CtxRobo = { p, m, boca: 'sorriso', c, t, dt, vez, olhoY, olhoP, outroY, outroP, b: this, passou: this.passagem(anim, c) };
    ANIMACOES[anim](x);
    ajuste?.(x);
    const pisca = (t + 1.3) % 4.1;
    if (pisca > 3.98 && p.palpE > 0.3 && p.palpE < 1.15 && p.luz > 0.5) p.palpE = p.palpD = 0;
    this.reagir(x, dt);
    seguir(this.atual, p, this.novo ? 1 : aproximar(36, dt), DIRETO);
    const s = this.atual, voz = this.voz();
    // quem terminou a cena caído levanta como joão-bobo, em vez de pular em pé
    if (anim !== this.antes) { this.caido = !this.novo && Math.abs(this.ultimoTombo) > 0.5 ? this.ultimoTombo : 0; this.subindo = 0; this.antes = anim; }
    if (this.caido) { this.subindo += dt; s.tomboZ = this.caido * trilha(this.subindo, 0, 1, 0.34, -0.16, 0.55, 0.07, 0.72, -0.02, 0.85, 0); if (this.subindo > 0.85) this.caido = 0; }
    this.ultimoTombo = s.tomboZ;
    this.posicionar();
    this.montar(s, m, dt);
    this.rosto.atualizar(s, x.boca, s.luz > 0.35 ? voz.abre * voz.voz : 0, s.calor, this.relogio);
    this.pintura.color.lerpColors(FRIA, QUENTE, limitar(s.calor, 0, 1) * 0.85);
    (this.cab.bulbo.material as THREE.MeshStandardMaterial).emissiveIntensity = s.luz * (0.25 + 1.5 * Math.max(voz.voz * voz.abre, Math.sin(this.relogio * 3.1) > 0.94 ? 1 : 0, s.calor * (Math.sin(this.relogio * 22) > 0 ? 1 : 0)));
    this.novo = false;
  }

  private reagir(x: CtxRobo, dt: number): void {
    const u = (this.cutucao += dt), { p, m } = x;
    if (u > 1.0) return;
    const k = 1 - suave((u - 0.55) / 0.45), o = this.cutucouOnde, bate = Math.exp(-u * 6);
    if (o === 'antena') this.antV.x += dt * 90 * k;
    else if (o === 'orelha') { p.orelha += 3.2 * suave(u / 0.4); p.cabT += 0.25 * k; }
    else if (o === 'porta' || o === 'pilha') p.porta = Math.max(p.porta, 0.55 * Math.abs(Math.sin(u * 9)) * k);
    else if (o === 'pe') { p.p1y += 0.12 * k * Math.abs(Math.sin(u * 15)); p.p2y += 0.12 * k * Math.abs(Math.cos(u * 15)); }
    else if (o === 'mao') { for (const i of [0, 1]) m[i].garra = 0.5 + 0.5 * Math.sin(u * 30); }
    p.rola += 0.13 * bate * Math.sin(u * 34); p.frente -= 0.16 * bate; p.treme += 0.6 * bate;
    if (p.luz > 0.5) { p.palpE = misturar(p.palpE, 1.28, k); p.palpD = misturar(p.palpD, 1.28, k); p.pupila = misturar(p.pupila, 0.6, k); p.sobE = p.sobD = misturar(p.sobE, 1, k); if (u < 0.6) x.boca = 'ooo'; }
  }

  private montar(s: PoseRobo, m: MaoRobo[], dt: number): void {
    const T = this.tronco.grupo, H = this.cab.grupo, r = this.relogio, tr = s.treme * 0.022;
    this.tombar(s.tombo, s.tomboZ, s.tombo > 0 ? 0.28 : -0.14, s.tomboZ > 0 ? 0.33 : -0.33);
    // pés
    const pe = [[s.p1x, s.p1y, s.p1r], [s.p2x, s.p2y, s.p2r]];
    this.pes.forEach((g, i) => { g.position.set(pe[i][0], Math.max(0, pe[i][1]), (i ? -1 : 1) * PES); g.rotation.z = pe[i][2]; });
    // tronco
    T.position.set(s.cx, QUADRIL + s.cy + tr * 0.5 * Math.sin(r * 91), s.cz + tr * Math.sin(r * 77));
    T.rotation.set(s.rola + tr * 1.6 * Math.sin(r * 83), -s.gira, -s.frente, 'YZX');
    T.scale.set(1 / Math.sqrt(s.amassa), s.amassa, 1 / Math.sqrt(s.amassa));
    T.updateMatrix();
    this.pernas.forEach((a, i) => { const l = i ? -1 : 1; ligar(a, v1.set(0, 0.2, 0).applyMatrix4(this.pes[i].matrix.compose(this.pes[i].position, this.pes[i].quaternion, this.pes[i].scale)), v2.set(0, 0.04, l * 0.2).applyMatrix4(T.matrix)); });
    // cabeça
    H.position.set(0, TRONCO.alto + PESCOCO + s.pesc, 0);
    H.rotation.set(s.cabT + tr * 1.2 * Math.sin(r * 101), -s.cabY, s.cabP, 'YZX');
    H.scale.setScalar(s.cabS);
    const fora = this.solta.cabeca;
    if (fora) {
      T.updateWorldMatrix(true, false);
      livre.copy(fora.m);
      if (!fora.local) livre.premultiply(inversa.copy(T.matrixWorld).invert());
      livre.decompose(H.position, H.quaternion, H.scale);
    }
    H.updateMatrix();
    ligar(this.pescoco, v1.set(0, TRONCO.alto - 0.02, 0), v2.set(0, 0.02, 0).applyMatrix4(H.matrix));
    this.pescoco.visible = !fora;
    // tampa e orelhas
    this.cab.tampa.position.y = CABECA.alto - 0.01 + s.tampa * 0.32;
    this.cab.tampa.rotation.set(s.tampaT * 0.5, 0, s.tampaT + tr * 2 * Math.sin(r * 113));
    this.cab.orelhas.forEach((o, i) => (o.rotation.z = (i ? -1 : 1) * s.orelha));
    // porta, pilhas e mostradores
    this.tronco.porta.rotation.y = -s.porta * 2.15;
    this.tronco.pilhas.forEach((b, i) => (b.rotation.z = s.pilha * (i ? -1 : 1)));
    this.tronco.ponteiro.rotation.x = 1.05 - 2.1 * limitar(s.carga / 4 + 0.05 * Math.sin(r * 6.1) + s.calor * 0.35, 0, 1.04);
    this.acenderBarras(s.luz > 0.25 ? s.carga : 0);
    this.balancarAntena(s, dt);
    this.moverBracos(m, dt);
  }

  private acenderBarras(carga: number): void {
    const cheias = Math.ceil(limitar(carga, 0, 4) - 0.01), pisca = cheias === 1 && Math.sin(this.relogio * 11) > 0.2 ? 0 : cheias;
    if (pisca === this.cargaVista) return;
    this.cargaVista = pisca;
    const g = this.tronco.barras.geometry, cor = g.getAttribute('color') as THREE.BufferAttribute, porBarra = cor.count / 4;
    ligada.set(cheias > 2 ? '#6fe35a' : cheias === 2 ? '#ffc629' : '#ff4636');
    for (let i = 0; i < cor.count; i++) { const k = Math.floor(i / porBarra) < pisca ? ligada : DESLIGADA; cor.setXYZ(i, k.r, k.g, k.b); }
    cor.needsUpdate = true;
  }

  /** A antena chega atrasada em tudo. Sem pilha, ela cai. */
  private balancarAntena(s: PoseRobo, dt: number): void {
    const T = this.tronco.grupo, H = this.cab.grupo;
    v1.set(0, 0.7, 0).applyMatrix4(H.matrix).applyMatrix4(T.matrix);
    v1.x += this.passeio.x; v1.y += this.passeio.y;
    if (this.novo || dt <= 0) { this.topo.copy(v1); this.topoV.set(0, 0, 0); }
    else {
      v2.subVectors(v1, this.topo).divideScalar(dt);
      const ax = limitar((v2.x - this.topoV.x) / dt, -160, 160), az = limitar((v2.z - this.topoV.z) / dt, -160, 160);
      this.topo.copy(v1); this.topoV.copy(v2);
      const n = Math.max(1, Math.ceil(dt * 200)), h = dt / n;
      for (let i = 0; i < n; i++) {
        this.antV.x += (-310 * this.ant.x - 7.5 * this.antV.x - ax * 3.4) * h; this.ant.x += this.antV.x * h;
        this.antV.y += (-310 * this.ant.y - 7.5 * this.antV.y - az * 3.4) * h; this.ant.y += this.antV.y * h;
      }
    }
    const x = limitar(this.ant.x, -0.8, 0.8), z = limitar(this.ant.y, -0.8, 0.8), cai = s.antena;
    this.cab.antena.rotation.set(z * 0.8 + cai * 0.55, 0, -x * 0.8);
    this.cab.ponta.rotation.set(z * 1.1 + cai * 1.75, 0, -x * 1.1);
  }

  private moverBracos(m: MaoRobo[], dt: number): void {
    const T = this.tronco.grupo, H = this.cab.grupo, a = this.novo ? 1 : aproximar(34, dt);
    for (let i = 0; i < 2; i++) {
      const h = m[i], lado = i ? -1 : 1, B = this.bracos[i], alvo = this.alvo[i].set(h.x, h.y, h.z), giro = q1.setFromEuler(e1.set(h.rx, h.ry, h.rz, 'YXZ'));
      if (h.esp === 'cabeca') { alvo.applyMatrix4(H.matrix); giro.premultiply(H.quaternion); }
      if (h.esp === 'raiz') { alvo.applyMatrix4(q2inv(T)); giro.premultiply(q2.copy(T.quaternion).invert()); }
      const fora = this.solta.bracos[i];
      if (fora) { alvo.copy(fora.pulso); if (!fora.local) T.worldToLocal(alvo); this.pos[i].copy(alvo); } else this.pos[i].lerp(alvo, a);
      // ombro, cotovelo e punho: dois canos e uma dobradiça. Se faltar braço, ele estica como telescópio
      const S = v1.set(TRONCO.ombro[0], TRONCO.ombro[1], lado * TRONCO.ombro[2]), W = this.pos[i];
      if (fora) { S.copy(fora.ombro); if (!fora.local) T.worldToLocal(S); }
      const d = Math.max(0.05, S.distanceTo(W)), k = Math.max(1, d / (L1 + L2 - 0.012)), l1 = L1 * k, l2 = L2 * k;
      dir.subVectors(W, S).divideScalar(d);
      const cosA = limitar((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), polo = v2.set(-0.55, -0.5, lado * 0.7);
      if (fora) { polo.copy(fora.polo); if (!fora.local) polo.transformDirection(inversa.copy(T.matrixWorld).invert()); }
      polo.addScaledVector(dir, -polo.dot(dir)).normalize();
      cot.copy(S).addScaledVector(dir, l1 * cosA).addScaledVector(polo, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
      B.ombro.position.copy(S); B.cotovelo.position.copy(cot);
      ligar(B.cima, S, cot); ligar(B.baixo, cot, W);
      // a garra segue o antebraço, com a abertura virada para a frente
      v3.subVectors(W, cot).normalize();
      q2.setFromUnitVectors(CIMA, v3).multiply(new THREE.Quaternion().setFromAxisAngle(CIMA, h.torce));
      giro.slerp(q2, h.livre);
      this.gir[i].slerp(giro, a);
      B.mao.position.copy(W); B.mao.quaternion.copy(this.gir[i]);
      this.garras[i] = misturar(this.garras[i], h.garra, a);
      B.dedos.forEach((f, j) => (f.rotation.z = (j ? 1 : -1) * misturar(-0.16, 0.62, this.garras[i])));
    }
  }

  /** Meio do caminho entre os pés e a cabeça, no mundo: é para onde a câmera olha. */
  centro(em: THREE.Vector3): THREE.Vector3 { return this.ponto('cabeca', 0, 0.2, 0, em).add(this.raiz.position).multiplyScalar(0.5); }
  /** Ponto do boneco no mundo, a partir de uma parte dele. */
  ponto(de: 'corpo' | 'cabeca' | 'raiz' | 0 | 1, x: number, y: number, z: number, em = v4): THREE.Vector3 {
    const o = de === 'corpo' ? this.tronco.grupo : de === 'cabeca' ? this.cab.grupo : de === 'raiz' ? this.raiz : this.bracos[de].mao;
    o.updateWorldMatrix(true, false);
    return em.set(x, y, z).applyMatrix4(o.matrixWorld);
  }
  /** O mesmo ponto, medido a partir do chão do boneco. */
  noRaiz(de: 'corpo' | 'cabeca' | 0 | 1, x: number, y: number, z: number): THREE.Vector3 {
    const p = this.ponto(de, x, y, z, new THREE.Vector3());
    return this.raiz.worldToLocal(p);
  }
  beliscarAntena(forca: number): void { this.antV.x += forca * (Math.sin(this.relogio * 57) > 0 ? 1 : -1); this.antV.y += forca * 0.5 * Math.sin(this.relogio * 91); }
  /** Solta um sopro de um ponto do corpo. A direção é dada no espaço da mesma parte. */
  soltarDe(tipo: Parameters<Boneco['soprar']>[0], de: 'corpo' | 'cabeca' | 'raiz', x: number, y: number, z: number, dx: number, dy: number, dz: number, forca = 1): void {
    const a = this.ponto(de, x, y, z, new THREE.Vector3()), b = this.ponto(de, x + dx, y + dy, z + dz, new THREE.Vector3()).sub(a).normalize();
    this.soprar(tipo, a, b, forca);
  }
}
const inversa = new THREE.Matrix4(), livre = new THREE.Matrix4();
function q2inv(o: THREE.Object3D): THREE.Matrix4 { return inversa.copy(o.matrix).invert(); }
