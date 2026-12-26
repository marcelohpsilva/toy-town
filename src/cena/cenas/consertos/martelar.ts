// Martelar: cada galo que some na lata brota em outro lugar. Errar a pancada faz galo novo. O último resiste, e no fim sobra um para o martelo.
import * as THREE from 'three';
import { ALTO_DO_GALO, GALOS, PONTA_DO_GALO, type Galo as Lugar } from '../../../bonecos/roupas';
import { TAU, aproximar, janela, limitar, misturar, suave, trilha } from '../../../nucleo/matematica';
import { grupo, malha, material, verniz } from '../../../nucleo/pecas';
import { martelinho } from '../../oficina/ferramentas';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';
import { Paciente } from './paciente';

type Parte = Lugar['em'];
/** Onde um galo pode nascer. Os três primeiros são os que se veem de longe, antes de abrir a oficina. */
const LUGARES: readonly Lugar[] = [
  ...GALOS,
  { em: 'corpo', p: [0.27, 0.41, 0.3], n: [1, 0.25, 0.35], r: 0.12 }, { em: 'corpo', p: [0.275, 0.13, 0.32], n: [1, 0, 0.25], r: 0.105 }, { em: 'corpo', p: [0.275, 0.13, -0.32], n: [1, 0, -0.25], r: 0.105 },
  { em: 'cabeca', p: [0.18, 0.44, 0.36], n: [0.55, 0.7, 1], r: 0.115 }, { em: 'cabeca', p: [0.18, 0.44, -0.36], n: [0.55, 0.7, -1], r: 0.115 }, { em: 'corpo', p: [0.17, 0.765, 0.3], n: [0.6, 1, 0.4], r: 0.11 }, { em: 'corpo', p: [0.17, 0.765, -0.3], n: [0.6, 1, -0.4], r: 0.11 },
];
const TESTA: Lugar = { em: 'cabeca', p: [0.245, 0.515, 0.03], n: [0.95, 1, 0], r: 0.15 };
/** Quantos ainda fogem para outro lugar, quantos erros viram galo e quando a pancada chega. */
const FOGEM = 3, ERROS = 2, BATE = 0.085, NOTAS = [0, 2, 4, 5, 7, 9, 11, 12];
interface Galo { g: THREE.Group; l: Lugar; t: number; caiu: number; mexe: number; vivo: boolean; duro: boolean }
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), CIMA = new THREE.Vector3(0, 1, 0);
const CABO = new THREE.Vector3(0.62, -0.62, 0.62).normalize(), PONTA = 0.129, FIM_DO_CABO = 0.45;

export class Martelar extends Gesto {
  get dica(): string { return this.fase === 'galos' ? (this.errou < 1.6 ? 'Errou. Agora tem mais um' : this.ultimo ? 'Este é teimoso' : this.acertos ? 'Fugiu para outro lugar' : 'Toque nos galos para achatar') : this.fase === 'liso' ? 'Lisinho. O martelo, nem tanto' : 'Cutuque três vezes para amassar de novo'; }
  readonly enquadro = { x: 0, y: 0.6, z: 0, meiaLargura: 0.325, meiaAltura: 0.4, elevacao: 0.2 };
  private fase: 'galos' | 'liso' | 'inteiro' = 'galos';
  private tf = 0; private toques = 0; private acertos = 0; private fugas = 0; private erros = 0; private errou = 9; private ultimo = false;
  private quem!: Paciente;
  private galos: Galo[] = []; private tinta: Record<Parte, THREE.MeshStandardMaterial> | null = null; private vermelho!: THREE.Material;
  private martelo: THREE.Mesh | null = null; private galoDoMartelo!: THREE.Group;
  /** Pancada em andamento: onde, para que lado e o que acontece quando ela chega. */
  private golpe: { p: THREE.Vector3; n: THREE.Vector3; t: number; faz: (() => void) | null } | null = null;
  private bateu = 9; private lado = 0; private brotou = 9; private vendo = new THREE.Vector3();

  entrar(): void {
    this.quem = new Paciente(this.m, 'robo');
    this.quem.por();
    if (!this.martelo) this.montar();
    this.martelo!.visible = true;
    for (const p of ['cabeca', 'corpo'] as const) this.tinta![p].color.copy(this.quem.roupa.corAgora(p));
    this.amassar();
  }
  sair(): void { this.quem.tirar(); this.martelo!.visible = false; for (const g of this.galos) g.g.visible = false; }
  private montar(): void {
    const { reflexo, quintal } = this.m, brilho = { envMap: reflexo, envMapIntensity: 0.42 };
    this.tinta = { cabeca: material('#ff7a24', 0.34, brilho), corpo: material('#ff7a24', 0.34, brilho) };
    this.vermelho = material(PONTA_DO_GALO, 0.3, { ...brilho, emissive: '#ff2a1f', emissiveIntensity: 0.22 });
    this.martelo = malha(martelinho(), verniz(reflexo)); this.martelo.raycast = () => {};
    this.galoDoMartelo = this.fazerGalo(material('#ffc629', 0.4)); this.galoDoMartelo.position.set(0.012, 0.054, -0.036); this.galoDoMartelo.rotation.set(-0.62, 0, -0.12);
    this.martelo.add(this.galoDoMartelo); quintal.cena.add(this.martelo);
  }
  /** Calombo de altura 1, em cima de y = 0, com a ponta vermelha. */
  private fazerGalo(m: THREE.Material): THREE.Group {
    const g = grupo(0, 0, 0, malha(new THREE.SphereGeometry(1, 22, 14, 0, TAU, 0, 1.75), m), malha(new THREE.SphereGeometry(0.74, 20, 12, 0, TAU, 0, 1.25), this.vermelho, 0, 0.32, 0));
    g.userData.avulso = true; g.traverse((o) => { o.raycast = () => {}; });
    return g;
  }
  private amassar(): void {
    this.fase = 'galos'; this.tf = 0; this.toques = this.acertos = this.erros = 0; this.fugas = FOGEM; this.errou = 9; this.ultimo = false; this.quieto = 0; this.pronto = false; this.golpe = null;
    for (const g of this.galos) { g.vivo = false; g.caiu = 9; g.g.visible = false; }
    for (let i = 0; i < 3; i++) this.brotar(LUGARES[i], i * 0.09, false);
    this.galoDoMartelo.scale.setScalar(0.001);
  }
  private parte(p: Parte): THREE.Group { const r = this.m.robo; return p === 'cabeca' ? r.cab.grupo : r.tronco.grupo; }
  /** Nasce um galo. `atraso` conta para trás até ele aparecer. */
  private brotar(l: Lugar, atraso = 0, som = true, duro = false): Galo {
    let g = this.galos.find((o) => !o.vivo && o.caiu > 0.4);
    if (!g) { g = { g: this.fazerGalo(this.tinta![l.em]), l, t: 0, caiu: 9, mexe: 9, vivo: false, duro }; this.galos.push(g); }
    Object.assign(g, { l, t: -atraso, caiu: 9, mexe: 9, vivo: true, duro });
    (g.g.children[0] as THREE.Mesh).material = this.tinta![l.em];
    this.parte(l.em).add(g.g);
    g.g.position.set(...l.p); g.g.quaternion.setFromUnitVectors(CIMA, v.set(...l.n).normalize()); g.g.visible = true; g.g.scale.setScalar(0.001);
    if (som) { this.m.dizer('galo', { tom: 2 * (this.acertos % 4), vol: 0.9 }, atraso); this.brotou = -atraso; }
    return g;
  }
  private onde(g: Galo, em: THREE.Vector3): THREE.Vector3 { return this.parte(g.l.em).localToWorld(em.set(...g.l.n).normalize().multiplyScalar(g.l.r * 0.7).add(w.set(...g.l.p))); }
  private get vivos(): Galo[] { return this.galos.filter((g) => g.vivo); }

  // ---------- dedo ----------
  override pegar(x: number, y: number): void {
    if (this.fase !== 'galos') return;
    this.quieto = 0;
    // pancada pela metade termina antes da próxima
    this.golpe?.faz?.();
    const [d, g] = this.vivos.filter((o) => o.t > 0).map((o) => [this.longe(this.onde(o, v), x, y), o] as const).sort((a, b) => a[0] - b[0])[0] ?? [99, null];
    if (g && d < 46) { const p = this.onde(g, new THREE.Vector3()), nn = new THREE.Vector3(...g.l.n).transformDirection(this.parte(g.l.em).matrixWorld); this.golpe = { p, n: nn, t: 0, faz: () => this.acertar(g) }; return; }
    const l = this.quem.pele(x, y);
    if (l) this.golpe = { p: l.h.point.clone(), n: l.normal, t: 0, faz: () => this.errar(l.h.point, l.normal) };
  }
  override tocar(a: Alvo): boolean {
    if (this.fase !== 'inteiro') return true;
    if (this.repete && a.quem === 'robo' && ++this.toques >= 3) { this.m.dizer('tomboDeLata', { vol: 0.7 }); this.m.dizer('bipSusto', {}, 0.2); this.m.palco.tremer(0.7); this.amassar(); return true; }
    return false;
  }
  private bater(vol = 1): void {
    const { m } = this;
    this.golpe!.faz = null; this.bateu = 0; this.lado = limitar(-this.golpe!.p.x * 5, -1, 1);
    m.dizer('martelo', { tom: NOTAS[Math.min(this.acertos, NOTAS.length - 1)], vol }); m.palco.tremer(0.35);
    m.sopros.soltar('faisca', this.golpe!.p, this.golpe!.n, 0.7);
  }
  private acertar(g: Galo): void {
    const { m } = this;
    this.bater();
    if (g.duro) { g.duro = false; g.mexe = 0; g.l = { ...g.l, r: g.l.r * 1.22 }; m.dizer('galo', { tom: -4 }, 0.09); m.dizer('bipBravo', { vol: 0.7, tom: 5 }, 0.35); this.brotou = 0; return; }
    g.vivo = false; g.caiu = 0; this.acertos++;
    const vivos = this.vivos;
    if (this.fugas > 0 && vivos.length < 3) {
      this.fugas--;
      // foge para o mais longe possível de onde apanhou
      const de = this.onde(g, new THREE.Vector3()), livre = LUGARES.filter((l) => l !== g.l && !vivos.some((o) => o.l === l)).map((l) => [this.parte(l.em).localToWorld(v.set(...l.p)).distanceTo(de) + 0.16 * Math.random(), l] as const).sort((a, b) => b[0] - a[0]);
      this.brotar(livre[0][1], 0.2);
      if (this.acertos % 2) m.dizer(m.sortear(['bipSusto', 'bipDuvida']), { vol: 0.8 }, 0.42);
    } else if (!vivos.length) {
      if (!this.ultimo) { this.ultimo = true; this.brotar(TESTA, 0.42, true, true); m.dizer('bipSusto', { tom: 3 }, 0.62); }
      else {
        this.fase = 'liso'; this.tf = 0;
        m.dizer('consertou', {}, 0.12); m.dizer('bipContente', { vol: 0.9 }, 0.32); m.dizer('galo', { tom: 9, vol: 0.8 }, 1.15); m.dizer('bipDesculpa', { vol: 0.9 }, 1.55);
        this.estrelas(this.m.robo.ponto('cabeca', 0.2, 0.5, 0, new THREE.Vector3()), 10);
      }
    }
  }
  /** Bateu na lata lisa: ali nasce mais um. */
  private errar(p: THREE.Vector3, normal: THREE.Vector3): void {
    this.bater(0.9);
    if (this.erros >= ERROS || this.vivos.length > 4 || p.y < 0.24) { this.m.dizer('lata', { vol: 0.6, tom: -3 }, 0.03); return; }
    this.erros++; this.errou = 0;
    const em: Parte = p.y > this.m.robo.cab.grupo.getWorldPosition(v).y + 0.02 ? 'cabeca' : 'corpo', P = this.parte(em), a = P.worldToLocal(p.clone()), b = normal.clone().transformDirection(M.copy(P.matrixWorld).invert());
    this.brotar({ em, p: [a.x, a.y, a.z], n: [b.x, b.y, b.z], r: 0.1 }, 0.1);
    this.m.dizer('bipBravo', { vol: 0.7 }, 0.32);
  }

  avancar(dt: number, t: number): void {
    const { m, tf: antes } = this;
    this.quieto += dt; this.tf += dt; this.bateu += dt; this.brotou += dt; this.errou += dt;
    if (this.golpe) { this.golpe.t += dt; if (this.golpe.t >= BATE) this.golpe.faz?.(); if (this.golpe.t > 0.42) this.golpe = null; }
    for (const g of this.galos) {
      g.t += dt; g.mexe += dt; if (!g.vivo) g.caiu += dt;
      const nasce = g.t > 0 ? trilha(g.t, 0, 0.01, 0.07, 1.45, 0.14, 0.82, 0.21, 1.1, 0.28, 1) : 0.001, volta = Math.exp(-g.mexe * 6) * Math.cos(g.mexe * 26), pulsa = 1 + 0.07 * Math.sin(t * 7 + g.l.p[2] * 9);
      const alto = g.vivo ? nasce * pulsa * (1 - 0.75 * volta) : 1 - suave(g.caiu / 0.05), largo = g.vivo ? Math.min(1.1, nasce) * (1 + 0.35 * volta) : 1 + 0.5 * suave(g.caiu / 0.05);
      g.g.visible = g.vivo ? g.t > 0 : g.caiu < 0.05;
      g.g.scale.set(g.l.r * largo, g.l.r * ALTO_DO_GALO * Math.max(0.001, alto), g.l.r * largo);
    }
    if (this.fase === 'liso') { const k = trilha(this.tf, 1.15, 0.001, 1.23, 1.5, 1.32, 0.85, 1.4, 1); this.galoDoMartelo.scale.set(0.046 * k, 0.078 * k, 0.046 * k); if (antes < 3 && this.tf >= 3) { this.fase = 'inteiro'; this.tf = 0; this.pronto = true; } }
    // ---------- o robô ----------
    const B = Math.exp(-this.bateu * 8), sino = B * Math.sin(this.bateu * 46), novo = janela(this.brotou, 0, 0.5, 0.1), medo = this.golpe && this.golpe.t < BATE ? 1 : 0, liso = this.fase !== 'galos', olha = liso && this.tf > 1.15 && this.tf < 2.9;
    this.vendo.copy(this.martelo!.position);
    this.quem.avancar(dt, t, {
      ve: this.fase === 'galos' || olha ? this.vendo : null, aflito: liso ? (olha ? 0.8 : 0) : 0.75, fecha: Math.max(medo, janela(this.bateu, 0, 0.16, 0.05)), susto: liso ? 0 : novo * 0.9, pousa: 0.5 * B * Math.max(0, Math.cos(this.bateu * 30)), balanca: 0.42 * sino * (0.4 + Math.abs(this.lado)),
      alegre: liso && !olha ? 0.8 : 0, bracos: liso ? janela(this.tf, 0.15, 0.95, 0.15) : 0, pula: liso ? Math.max(0, Math.sin(((this.tf - 0.2) / 0.34) * Math.PI)) * janela(this.tf, 0.2, 0.88, 0.02) * 0.6 : 0,
    });
    this.moverMartelo(dt, t);
    m.quintal.animar(dt, t, false);
  }

  /** Põe a cabeça do martelo encostada em `p`, vindo de `nn`, com o cabo para o lado do jogador. `ergue` gira em volta da mão. */
  private apontar(p: THREE.Vector3, nn: THREE.Vector3, ergue: number, em: THREE.Vector3, giro: THREE.Quaternion): void {
    X.copy(nn).negate(); Y.copy(CABO).addScaledVector(X, -CABO.dot(X)).normalize().negate(); Z.crossVectors(X, Y);
    giro.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    em.copy(p).sub(w.set(PONTA, 0, 0).applyQuaternion(giro)).add(w.set(0, -FIM_DO_CABO, 0).applyQuaternion(giro));
    giro.multiply(q.setFromAxisAngle(w.set(0, 0, 1), ergue)); em.sub(w.set(0, -FIM_DO_CABO, 0).applyQuaternion(giro));
  }
  /** Na mão do jogador: cabeça no alto, cabo para baixo, tombado para o lado. */
  private empunhar(x: number, y: number, z: number, tomba: number, em: THREE.Vector3, giro: THREE.Quaternion): void { em.set(x, y, z); giro.setFromEuler(E.set(0.12, Math.PI - 0.35, tomba, 'YXZ')); }
  private moverMartelo(dt: number, t: number): void {
    const o = this.martelo!, pos = new THREE.Vector3(), giro = new THREE.Quaternion();
    let rapido = 9;
    if (this.golpe) {
      const u = this.golpe.t, a = u < BATE ? 1.25 * (1 - (u / BATE) ** 2) : 0.62 * Math.sin(Math.min(1, (u - BATE) / 0.24) * Math.PI * 0.5);
      this.apontar(this.golpe.p, this.golpe.n, a, pos, giro); rapido = 60;
    } else if (this.fase !== 'galos') {
      // de castigo na frente de todo mundo, com um galo só dele
      const k = suave((this.tf - 0.45) / 0.4), susto = trilha(this.tf, 1.15, 0, 1.22, 1, 1.5, 0);
      this.empunhar(misturar(0.2, 0.13, k), misturar(0.2, 0.43, k) + 0.045 * susto, 0.42, 0.18 + 0.05 * Math.sin(t * 2.4) + 0.12 * susto, pos, giro);
    } else {
      this.empunhar(0.215, 0.17 + 0.01 * Math.sin(t * 2.2), 0.42, 0.42 + 0.05 * Math.sin(t * 1.7), pos, giro);
      // ninguém bate: ele ameaça o galo mais perto
      const alvo = this.vivos.find((g) => g.t > 0.4);
      if (alvo && this.quieto > 2.6) { const u = (this.quieto - 2.6) % 2.2, k = janela(u, 0.3, 1.5, 0.25), p2 = new THREE.Vector3(), g2 = new THREE.Quaternion(); this.apontar(this.onde(alvo, new THREE.Vector3()), n.set(...alvo.l.n).transformDirection(this.parte(alvo.l.em).matrixWorld), 0.45 + 0.28 * Math.sin(u * 13), p2, g2); pos.lerp(p2, k); giro.slerp(g2, k); rapido = 14; }
    }
    const a = aproximar(rapido, dt); o.position.lerp(pos, a); o.quaternion.slerp(giro, a);
    const b = Math.exp(-this.bateu * 16); o.scale.set(1 - 0.3 * b, 1 + 0.1 * b, 1 + 0.1 * b);
  }
}
