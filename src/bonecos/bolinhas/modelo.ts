// Bolinhas, a poodle do Toy Town: filhote fêmea de poodle toy, branca e gordinha, coleira rosa.
// Modelo e animações APROVADOS. Não redesenhar. Ela olha para +X, com o chão em y = 0.
import * as THREE from 'three';
import { TAU, janela, limitar, misturar, pulso, sorteio, suave, trilha } from '../../nucleo/matematica';
import { grupo, malha, material, paraGeometria } from '../../nucleo/pecas';
import { OLHO, gerarBolinhas, type MalhasBolinhas, type Nivel, type NomeDaParte } from './gerador';
import { ENCONTRO as E, LUGAR } from '../../cena/encontro';
import { SEQUESTRO as S, naBoca, rotaDaBolinhas } from '../../cena/sequestro';
import { balao, casinha, coco, petisco, robozinho } from './objetos';

export type AnimBolinhas = 'parado' | 'correr' | 'latir' | 'coco' | 'petisco' | 'roubo' | 'encontro' | 'caixa' | 'resgate' | 'desfeita';

/** Quando ela se cansa do jogador: encara, vira de costas e chuta grama no vidro. Só usa poses já aprovadas. */
export const DESFEITA = { encara: 0.12, vira: 1.05, espia: 1.75, desiste: 2.35, chuta: 2.62, para: 4.02, confere: 4.25, volta: 5.0, fim: 7, bate: [2.86, 3.08, 3.3, 3.56, 3.86] };

/** Duração de uma volta completa de cada animação, em segundos. */
export const DURACAO_BOLINHAS: Record<AnimBolinhas, number> = {
  parado: 7, correr: TAU / 16.5, latir: 4.6, coco: 8.2, petisco: 6.6, roubo: 7.4, encontro: E.fim, caixa: S.acaba, resgate: 4.6, desfeita: DESFEITA.fim,
};
/** Passada da corrida, em radianos por segundo. Os sons de passinho usam o mesmo número. */
export const PASSADA = 16.5;

const POSE = {
  x: 0, y: 0, inclina: 0, rola: 0, gira: 0, aperta: 1, cabP: 0, cabY: 0, cabT: 0, cabX: 0, cabH: 0,
  boca: 0.16, lingua: 1, olho: 1, raboW: 0, raboL: 0, f1: 0, f2: 0, t1: 0, t2: 0, planta: 1,
};
type Pose = typeof POSE;

export interface EntradaBolinhas { anim?: AnimBolinhas; t?: number; camera?: THREE.Vector3 | null }

const PELE = material(0xffffff, 0.92, { vertexColors: true });
const GRAMA_TERRA = ['#6fbf3f', '#8a5a2c', '#4e9a2c'];
const HY = 0.62, CAB = [0.6, 0.56], ESCALA_CAB = 1.04, ORELHA = [-0.03, 0.13, 0.31];

export class Bolinhas {
  readonly raiz = grupo();
  private tronco = grupo();
  private cabeca = grupo(CAB[0], CAB[1], 0);
  private queixo = grupo(-0.05, -0.065, 0);
  private lingua = grupo(0.12, 0.035, 0);
  private olhos: THREE.Group[];
  private orelhas: THREE.Group[] = [];
  private rabo = grupo(-0.6, 0.2, 0);
  private pernas: THREE.Group[] = [];
  /** Lugar na boca onde vai o que ela carrega. */
  readonly mordida = grupo(0.2, -0.055, 0);
  private brinquedo = robozinho(0xd7263d);
  private casa = casinha();
  private biscoito = petisco();
  private coco = coco();
  private balao = balao('AU!');
  /** O nariz do palhaço, quando ela o leva embora. */
  private nariz = malha(new THREE.SphereGeometry(0.0425, 18, 14), material(0xe3202c, 0.16));
  private farelos: THREE.InstancedMesh;
  private sorte: number[][];
  private partes = {} as Record<NomeDaParte, THREE.Mesh>;
  private niveis: (Record<NomeDaParte, THREE.BufferGeometry> | null)[] = [null, null, null];
  private nivelAtual: Nivel = 0;

  private atual: Pose = { ...POSE };
  private ultima = '';
  private ev = 0; private ea = 0; private py = 0; private pv = 0;
  private cutucao = 9;
  private tmp = new THREE.Vector3();
  private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler();
  private vp = new THREE.Vector3(); private ve = new THREE.Vector3(); private cor = new THREE.Color();

  /** Sem malhas, a pele é feita na hora. Com null, ela espera a oficina entregar por `receber`. */
  constructor(malhas: MalhasBolinhas | null = gerarBolinhas(0)) {
    const parte = (n: NomeDaParte) => {
      const m = malha(new THREE.BufferGeometry(), PELE);
      m.name = n;
      return (this.partes[n] = m);
    };
    const preto = material(0x15131a, 0.12), rosa = material(0xf2788d, 0.42), dentro = material(0x7c2437, 0.7);
    const { raiz, tronco, cabeca, queixo, lingua } = this;
    raiz.add(tronco);
    tronco.add(parte('tronco'));
    const coleira = malha(new THREE.TorusGeometry(0.34, 0.05, 10, 40), material(0xff7dbb, 0.35), 0.43, 0.27, 0);
    coleira.rotation.set(Math.PI / 2, -0.62, 0);
    coleira.scale.set(1, 1.02, 1.2);
    const medalha = malha(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20), material(0xffcf3a, 0.25, { metalness: 0.1 }), 0.755, 0.035, 0);
    medalha.rotation.z = Math.PI / 2 - 0.25;
    tronco.add(coleira, medalha);

    // cabeça
    cabeca.scale.setScalar(ESCALA_CAB);
    tronco.add(cabeca);
    cabeca.add(parte('cabeca'));
    const focinho = grupo(0.36, -0.075, 0);
    cabeca.add(focinho);
    focinho.add(parte('focinho'));
    const nariz = malha(new THREE.SphereGeometry(1, 20, 14), preto, 0.205, 0.035, 0);
    nariz.scale.set(0.05, 0.046, 0.064);
    nariz.userData.parte = 'nariz';
    focinho.add(nariz, queixo);
    queixo.add(parte('queixo'));
    const ceu = malha(new THREE.SphereGeometry(1, 18, 12), dentro, 0.09, 0.022, 0);
    ceu.scale.set(0.1, 0.02, 0.075);
    const lg = malha(new THREE.SphereGeometry(1, 18, 12), rosa, 0.075, 0, 0);
    lg.scale.set(0.1, 0.016, 0.052);
    lingua.add(lg);
    queixo.add(ceu, lingua);
    this.olhos = [1, -1].map((s) => {
      const e = grupo(OLHO[0], OLHO[1], OLHO[2] * s), r = 0.062;
      e.add(
        malha(new THREE.SphereGeometry(r, 20, 16), preto),
        malha(new THREE.SphereGeometry(r * 0.24, 10, 8), material(0xffffff, 0.3, { emissive: 0xffffff, emissiveIntensity: 0.7 }), r * 0.82, r * 0.42, s * r * 0.28),
      );
      cabeca.add(e);
      return e;
    });
    for (const s of [1, -1]) {
      const e = grupo(ORELHA[0], ORELHA[1], ORELHA[2] * s, parte(s > 0 ? 'orelhaE' : 'orelhaD'));
      cabeca.add(e);
      this.orelhas.push(e);
    }

    // rabo e pernas
    const haste = malha(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 10), material(0xffffff, 0.9), -0.03, 0.11, 0);
    haste.rotation.z = 0.25;
    const pompom = parte('pompom');
    pompom.position.set(-0.07, 0.3, 0);
    this.rabo.add(haste, pompom);
    tronco.add(this.rabo);
    ([[0.34, 1], [0.34, -1], [-0.36, 1], [-0.36, -1]] as const).forEach(([x, s], i) => {
      const g = grupo(0, 0, 0, parte(`pata${i}` as NomeDaParte));
      g.userData.quadril = new THREE.Vector3(x, -0.27, s * 0.25);
      raiz.add(g);
      this.pernas.push(g);
    });

    // o que ela segura ou deixa para trás
    focinho.add(this.mordida);
    this.brinquedo.rotation.set(0, -Math.PI / 2, 0);
    this.brinquedo.position.set(0.06, -0.1, 0);
    this.brinquedo.scale.setScalar(1.25);
    this.casa.position.set(0.13, -0.17, 0);
    this.casa.rotation.y = 0.3;
    this.casa.scale.setScalar(1.15);
    this.nariz.position.set(0.05, 0.005, 0);
    this.mordida.add(this.brinquedo, this.casa, this.nariz);
    this.biscoito.scale.setScalar(1.25);
    raiz.add(this.biscoito, this.coco, this.balao);
    const NB = 26;
    this.farelos = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), material(0xffffff, 0.8), NB);
    this.farelos.frustumCulled = false;
    raiz.add(this.farelos);
    const R = sorteio(99);
    this.sorte = Array.from({ length: NB }, () => [R(), R(), R(), R()]);

    if (malhas) this.receber(0, malhas);
    this.atualizar(0);
  }

  // ---------- detalhe ----------
  receber(nivel: Nivel, malhas: MalhasBolinhas): void {
    const g = {} as Record<NomeDaParte, THREE.BufferGeometry>;
    for (const n of Object.keys(malhas) as NomeDaParte[]) g[n] = paraGeometria(malhas[n]);
    this.niveis[nivel] = g;
    if (nivel === this.nivelAtual) this.trocarNivel(nivel);
  }
  /** Troca a malha pela versão completa (0), leve (1) ou distante (2), se ela já estiver pronta. */
  trocarNivel(nivel: Nivel): boolean {
    const g = this.niveis[nivel];
    if (!g) return false;
    this.nivelAtual = nivel;
    for (const n of Object.keys(g) as NomeDaParte[]) this.partes[n].geometry = g[n];
    return true;
  }
  get nivel(): Nivel { return this.nivelAtual; }
  get pronta(): boolean { return !!this.niveis[0]; }

  /** Resposta ao toque: um apertão de brinquedo de borracha. */
  cutucar(): void { this.cutucao = 0; this.ev += 9; }

  // ---------- farelos e grama voando ----------
  // jato: pedacinhos a partir de um ponto, com idade a (s)
  private jato(a: number, x: number, y: number, z: number, vx: number, vy: number, abre: number, cores: string[], vida = 0.8): void {
    for (let i = 0; i < this.sorte.length; i++) {
      const r = this.sorte[i], b = a - r[3] * 0.25, sim = b > 0 && b < vida;
      this.M.compose(
        this.vp.set(x + (vx + (r[0] - 0.5) * abre) * b, Math.max(0.02, y + vy * (0.5 + r[1]) * b - 4.5 * b * b), z + (r[2] - 0.5) * abre * b),
        this.Q.setFromEuler(this.E.set(b * 9 * r[0], b * 11, r[2] * 6)),
        sim ? this.ve.set(1, 1, 1).multiplyScalar(1.3 - b / vida) : this.ve.set(0, 0, 0),
      );
      this.farelos.setMatrixAt(i, this.M);
      this.farelos.setColorAt(i, this.cor.set(cores[i % cores.length]));
    }
    this.farelos.instanceMatrix.needsUpdate = true;
    this.farelos.instanceColor!.needsUpdate = true;
  }

  // ---------- animações aprovadas ----------
  private corrida(p: Pose, t: number, k = 1): void {
    const f = t * PASSADA;
    p.y += k * (0.13 * Math.max(0, Math.sin(f)) + 0.02);
    p.inclina += k * 0.2 * Math.sin(f + 1.1);
    p.aperta *= 1 + k * 0.09 * Math.sin(f + 0.3);
    p.f1 = k * Math.sin(f + 0.2); p.f2 = k * Math.sin(f - 0.3); p.t1 = k * Math.sin(f + 2.7); p.t2 = k * Math.sin(f + 2.3);
    p.cabP -= k * 0.16 * Math.sin(f + 0.7);
    p.rola += k * 0.06 * Math.sin(f / 2);
    p.planta = 1 - k;
    p.raboW = 0.5 * Math.sin(f / 2);
    p.raboL = -0.3 * k;
  }

  private anims: Record<AnimBolinhas, (p: Pose, t: number, olhar: number) => void> = {
    parado: (p, t, olhar) => {
      const c = t % 7;
      p.aperta = 1 + 0.018 * Math.sin(t * 5.5); p.boca = 0.2 + 0.05 * Math.sin(t * 11); p.raboW = 0.55 * Math.sin(t * 13); p.rola = 0.025 * Math.sin(t * 13);
      p.cabT = trilha(c, 2.2, 0, 2.5, 0.38, 3.8, 0.38, 4.1, -0.34, 5.3, -0.34, 5.6, 0);
      p.cabY = olhar * trilha(c, 0.6, 0.25, 1.2, 0.85, 5.6, 0.85, 6.3, 0.25);
      p.cabH = 0.012 * Math.sin(t * 5.5);
    },
    correr: (p, t) => {
      this.corrida(p, t);
      p.boca = 0.42; p.lingua = 0;
      this.brinquedo.visible = true;
      this.brinquedo.espernear(t);
      this.jato(t % 0.55, -0.5, 0.05, 0, -2.2, 0.9, 1.2, GRAMA_TERRA, 0.5);
    },
    latir: (p, t, olhar) => this.latido(p, t % 4.6, t, olhar),
    coco: (p, t, olhar) => {
      const c = t % 8.2, ag = trilha(c, 1.1, 0, 1.6, 1, 4.3, 1, 4.7, 0), forca = trilha(c, 1.7, 0, 2, 1, 3.7, 1, 4, 0), chuta = c > 4.8 && c < 6.1;
      p.gira = trilha(c, 0, 0, 1.1, TAU);
      if (c < 1.1) { this.corrida(p, t, 0.35); p.cabP = -0.4; }
      p.inclina += 0.34 * ag; p.y -= 0.1 * ag; p.aperta *= 1 - 0.07 * ag * (0.6 + 0.4 * Math.sin(c * 4)); p.x = 0.012 * forca * Math.sin(t * 70);
      p.cabP += -0.25 * ag; p.cabY = olhar * trilha(c, 2.1, 0, 2.35, 1, 3.3, 1, 3.5, -0.75, 4.2, -0.75, 4.6, 0); p.cabT = 0.15 * forca;
      p.olho = 1 - 0.45 * forca * (c < 2.2 || c > 3.3 ? 1 : 0) + 0.15 * (c > 2.3 && c < 3.3 ? 1 : 0);
      p.boca = 0.04 + 0.1 * (1 - ag); p.lingua = c > 6.2 ? 1 : 0; p.raboL = ag; p.t1 = 0.45 * ag; p.t2 = 0.45 * ag;
      if (chuta) {
        p.t1 = -0.9 * Math.max(0, Math.sin(t * 20)); p.t2 = -0.9 * Math.max(0, -Math.sin(t * 20)); p.inclina = -0.1; p.rola = 0.08 * Math.sin(t * 20); p.cabP = 0.3; p.boca = 0.2;
        this.jato((c - 4.8) % 0.62, -0.55, 0.05, 0, -1.8, 1.5, 1.3, GRAMA_TERRA, 0.6);
      }
      if (c > 6.1) { p.cabP = 0.28; p.raboW = 0.7 * Math.sin(t * 16); p.aperta = 1 + 0.03 * Math.sin(t * 9); p.boca = 0.3; p.cabY = olhar * 0.8; }
      const g = trilha(c, 2.6, 0, 3.9, 1, 7.9, 1, 8.15, 0);
      this.coco.visible = g > 0.01;
      this.coco.position.set(-0.86, 0, 0);
      this.coco.scale.set(0.4 + 0.7 * g, 1.1 * g, 0.4 + 0.7 * g);
    },
    petisco: (p, t, olhar) => {
      const c = t % 6.6, mastiga = trilha(c, 1.95, 0, 2.05, 1, 3.7, 1, 3.8, 0), espera = trilha(c, 0.1, 0, 0.3, 1, 1.3, 1, 1.4, 0);
      this.biscoito.visible = c < 1.86;
      const cai = Math.max(0, 1.5 - 5 * Math.min(c, 0.55) ** 2), quica = c > 0.55 ? 0.22 * Math.abs(Math.sin((c - 0.55) * 9)) * Math.exp(-(c - 0.55) * 4) : 0;
      this.biscoito.position.set(1.34, 0.09 + cai + quica, 0);
      this.biscoito.rotation.set(0, 0.5 + c * 0.3, c < 0.55 ? c * 6 : 0);
      p.raboW = 0.7 * Math.sin(t * 19); p.rola = 0.07 * espera * Math.sin(t * 19); p.inclina = -0.16 * espera; p.y = 0.05 * espera * Math.abs(Math.sin(t * 9.5)); p.lingua = 1; p.boca = 0.25; p.cabP = -0.15 * espera;
      const bote = trilha(c, 1.3, 0, 1.45, -0.35, 1.78, 1, 1.95, 1, 2.3, 0);
      p.inclina -= 0.42 * Math.max(0, bote); p.cabP -= 0.55 * Math.max(0, bote) - 0.3 * Math.min(0, bote); p.x = 0.16 * bote; p.cabX = 0.06 * Math.max(0, bote);
      if (c > 1.45 && c < 1.9) p.boca = 0.85;
      if (mastiga) {
        p.boca = 0.04 + 0.38 * mastiga * Math.max(0, Math.sin(t * 17)); p.lingua = 0; p.cabP += 0.05 * Math.sin(t * 17); p.cabT = 0.14 * Math.sin(t * 5); p.olho = c > 2.4 && c < 3.6 ? 0.22 : 1; p.cabY = olhar * 0.55;
        this.jato((c - 1.95) % 0.7, 1.12, 0.85, 0, 0.2, 0.6, 1.2, ['#c9853f', '#e0a45e'], 0.6);
      }
      if (c > 3.8) {
        const g = c - 3.8;
        p.aperta = 1 + 0.1 * Math.sin(g * 14) * Math.exp(-g * 2.6); p.cabY = olhar * 0.95; p.cabT = trilha(c, 4.4, 0, 4.7, 0.38, 5.8, 0.38, 6.2, 0); p.boca = 0.26 + 0.06 * Math.sin(t * 12); p.olho = 1.12;
      }
    },
    // cena completa: chega correndo, freia, morde a casa, olha para você, foge
    roubo: (p, t, olhar) => {
      const c = t % 7.4, vai = c < 1.5 || c > 4.3, arma = c > 4 && c < 4.5;
      this.raiz.position.x = c < 1.6 ? -8.2 + 7 * (1 - (1 - c / 1.6) ** 1.35) : c < 4.4 ? -1.2 : -1.2 + 9 * ((c - 4.4) / 1.35) ** 1.5;
      if (vai) this.corrida(p, t, c < 1.5 ? 1 - suave((c - 1.2) / 0.3) * 0.7 : 1);
      if (arma) { p.inclina = 0.1; p.aperta *= 0.92; }
      const freia = pulso(c, 1.6, 0.18), desce = trilha(c, 1.8, 0, 2.1, 1, 2.35, 1, 2.6, 0), tem = c > 2.25;
      p.inclina += 0.26 * freia - 0.4 * desce; p.f1 += 0.7 * freia; p.f2 += 0.7 * freia; p.cabP -= 0.55 * desce; p.x += 0.07 * desce;
      p.boca = tem ? 0.5 : c > 1.75 ? 0.85 : 0.2; p.lingua = tem ? 0 : 1; this.casa.visible = tem;
      const encara = trilha(c, 2.7, 0, 2.95, 1, 3.95, 1, 4.1, 0);
      p.gira = -0.5 * encara; p.cabY = olhar * encara; p.olho = 1 + 0.22 * encara; p.cabT = 0.22 * trilha(c, 3.3, 0, 3.45, 1, 3.95, 1, 4.1, 0);
      if (encara) p.raboW = 0.5 * Math.sin(t * 16);
      const d = c < 2 ? c - 1.45 : c - 4.05;
      this.jato(c > 4.05 && c < 4.8 ? d % 0.5 : d, c < 2 ? 0.4 : -0.5, 0.05, 0, c < 2 ? 1.2 : -2.4, 1.1, 1.8, GRAMA_TERRA, 0.5);
    },
    // com o palhaço: cheira a caixa, leva um susto, dá outro e volta para casa com o nariz dele
    encontro: (p, t, olhar) => {
      const c = t % E.fim, [l1, , l3] = E.latidos, r = this.raiz;
      const vem = limitar(c / (E.chega + 0.15), 0, 1), foge = Math.max(0, c - E.foge);
      r.position.x = foge > 0 ? LUGAR.puxa - 8.5 * (foge / 1.35) ** 1.5
        : trilha(c, 0, misturar(LUGAR.longe, LUGAR.cheira, 1 - (1 - vem) ** 1.5), E.chega + 0.15, LUGAR.cheira, 4.1, LUGAR.cheira, 4.6, LUGAR.cheira + 0.05, E.bu, LUGAR.cheira + 0.05, E.bu + 0.42, LUGAR.susto, E.aproxima, LUGAR.susto, 10.75, LUGAR.morde, E.morde + 0.05, LUGAR.morde, E.solta, LUGAR.puxa);
      if (c < E.chega + 0.15) r.position.x = misturar(LUGAR.longe, LUGAR.cheira, 1 - (1 - vem) ** 1.5);
      r.visible = foge < 1.6;
      p.lingua = 0; p.boca = 0.05;
      if (c < 1.6) { this.corrida(p, t, 1 - suave((c - 0.95) / 0.35)); p.boca = 0.3; p.lingua = 1; const f = pulso(c, E.chega + 0.12, 0.16); p.inclina += 0.24 * f; p.f1 += 0.65 * f; p.f2 += 0.65 * f; this.jato(c - 1.1, 0.4, 0.05, 0, 1.1, 1, 1.6, GRAMA_TERRA, 0.5); }
      // fareja a caixa, de cima até os sapatos
      const ch = trilha(c, E.cheira - 0.15, 0, E.cheira + 0.2, 1, 3.2, 1, 3.45, 0), bx = trilha(c, 2.1, 0, 2.5, 1, 3.1, 1, 3.4, 0);
      p.inclina -= (0.2 + 0.12 * bx) * ch; p.cabP -= (0.34 + 0.2 * bx) * ch - 0.045 * ch * Math.sin(c * 24); p.x -= 0.05 * bx; p.raboW = 0.35 * Math.sin(t * 9) * (c < 4 ? 1 : 0);
      p.cabT += trilha(c, 3.5, 0, 3.7, 0.4, 4.0, 0.4, 4.2, 0); p.olho = 1 + 0.12 * suave((c - 3.5) / 0.2);
      const chega = trilha(c, 4.15, 0, 4.62, 1, E.bu, 1, E.bu + 0.04, 0); p.inclina -= 0.16 * chega; p.cabP -= 0.2 * chega;
      // BU!
      const s = c - E.bu, medo = trilha(c, E.bu, 0, E.bu + 0.05, 1, l1 - 0.2, 1, l1 - 0.05, 0);
      if (s > 0 && s < 0.5) { const a = Math.sin(limitar(s / 0.42, 0, 1) * Math.PI); p.y += 0.62 * a; p.f1 = p.f2 = 0.95 * a; p.t1 = p.t2 = -0.95 * a; p.boca = 0.75; p.inclina += 0.2 * a; p.planta = 0; }
      if (s > 0.42) p.aperta *= 1 - 0.16 * Math.exp(-(s - 0.42) * 7) * Math.cos((s - 0.42) * 22);
      if (medo > 0) { p.olho = misturar(p.olho, 1.32, medo); p.raboL = 0.7 * medo; if (s > 0.42) { p.inclina = 0.1; p.y -= 0.06; p.x = 0.008 * Math.sin(t * 75); } }
      // três latidos, cada um maior, e o último a senta no chão
      let b = 0;
      E.latidos.forEach((k, i) => (b += (0.8 + 0.2 * i) * pulso(c, k, 0.1)));
      const senta = trilha(c, l3 + 0.04, 0, l3 + 0.25, 1, 9.15, 1, 9.5, 0);
      p.boca += 1.15 * b; p.lingua = Math.max(p.lingua, 0.3 * b); p.cabP += 0.34 * b; p.y += 0.12 * b - 0.13 * senta; p.aperta *= 1 - 0.09 * b; p.inclina += 0.07 * b + 0.5 * senta; p.cabP -= 0.4 * senta; p.x -= trilha(c, l1, 0, l1 + 0.12, 0.09, l3, 0.16, l3 + 0.15, 0.3, 9.2, 0.3, 9.7, 0); if (senta) { p.f1 = p.f2 = 0.55 * senta; p.olho = 1.15; }
      this.balao.visible = b > 0.25;
      this.balao.position.set(1.3 + p.x, 1.98, 0); this.balao.scale.set(0.85, 0.53, 1).multiplyScalar(0.5 + 0.65 * b); this.balao.material.rotation = 0.15;
      if (c > l3 && c < 9) this.jato(c - l3 - 0.12, -0.75, 0.05, 0, -0.5, 1.1, 1.8, ['#6fbf3f', '#4e9a2c'], 0.6);
      // pensa, abana o rabo e aceita o presente
      p.cabT += trilha(c, 9.45, 0, 9.65, 0.4, 10.1, 0.4, 10.3, 0); const gosta = janela(c, 9.6, E.morde, 0.2); p.raboW += 0.7 * Math.sin(t * 17) * gosta;
      const abaixa = trilha(c, E.aproxima, 0, 10.75, 1, E.morde, 1, E.solta, 0.75, E.solta + 0.08, 0), bote = pulso(c, E.morde - 0.06, 0.09);
      p.inclina -= 0.27 * abaixa; p.cabP -= 0.26 * abaixa; p.boca += 0.8 * bote; p.cabX += 0.05 * bote;
      if (c > E.morde && c < E.solta) { let q = 0; for (const k of E.puxoes) q += pulso(c, k, 0.07); p.x -= 0.12 * q; p.inclina += 0.12 * q; p.boca = 0.12; p.f1 = p.f2 = 0.5; p.t1 = p.t2 = 0.25; p.raboW = 0.6 * Math.sin(t * 21); p.olho = 0.8; }
      if (c >= E.solta) {
        // vira e sai correndo, orgulhosa
        const v = c - E.solta, exibe = janela(c, E.exibe, E.foge - 0.12, 0.1); this.nariz.visible = true; p.boca = 0.16; p.inclina += 0.3 * Math.exp(-v * 9); p.gira = -0.45 * exibe + Math.PI * suave((c - E.foge + 0.1) / 0.28);
        p.cabY = olhar * exibe; p.cabT = 0.3 * exibe; p.olho = 1 + 0.2 * exibe; p.raboW = 0.7 * Math.sin(t * 19) * exibe; p.aperta *= 1 + 0.03 * Math.sin(t * 12) * exibe;
        if (foge > 0) { this.corrida(p, t, 1); p.cabP += 0.14; this.jato(foge % 0.5, -0.5, 0.05, 0, -2.4, 1.1, 1.8, GRAMA_TERRA, 0.5); }
      }
      if (c > 8.5 && c < 9.2) p.cabY = olhar * trilha(c, 8.5, 0, 8.65, 1, 9.0, 1, 9.2, 0);
    },
    // cansou de ser apertada: a grama vai parar do lado de cá do vidro
    desfeita: (p, t, olhar) => {
      const c = t, D = DESFEITA, encara = janela(c, D.encara, D.vira, 0.12), costas = trilha(c, D.vira, 0, D.vira + 0.5, 1, D.volta, 1, D.volta + 0.55, 0), chuta = c > D.chuta && c < D.para;
      p.gira = 1.85 * costas; p.lingua = 0; p.boca = 0.05;
      p.cabY = olhar * encara; p.olho = 1 - 0.42 * encara; p.cabP = 0.16 * encara;
      // patinhas curtas na hora de virar
      const gira = janela(c, D.vira, D.vira + 0.45, 0.06) + janela(c, D.volta, D.volta + 0.5, 0.06);
      if (gira) this.corrida(p, t, 0.32 * gira);
      const fica = suave((c - D.vira - 0.35) / 0.15) * (1 - suave((c - D.volta) / 0.2)), espia = janela(c, D.espia, D.desiste, 0.12) + janela(c, D.confere, D.volta - 0.05, 0.12);
      p.cabP = misturar(p.cabP, 0.24 - 0.14 * espia, fica); p.raboL -= 0.25 * fica; p.cabY = misturar(p.cabY, olhar * espia, fica); p.olho = misturar(p.olho, 1 - 0.45 * espia, fica);
      if (chuta) {
        p.t1 = -0.9 * Math.max(0, Math.sin(t * 20)); p.t2 = -0.9 * Math.max(0, -Math.sin(t * 20)); p.inclina = -0.1; p.rola = 0.08 * Math.sin(t * 20); p.cabP = 0.3; p.boca = 0.2;
        this.jato((c - D.chuta) % 0.62, -0.55, 0.05, 0, -3.6, 3.1, 1.7, GRAMA_TERRA, 0.6);
      }
      // resolvida a questão, volta a ser um amor
      const bem = suave((c - D.volta - 0.45) / 0.2);
      p.cabY = misturar(p.cabY, olhar * 0.95, bem); p.cabT = 0.36 * trilha(c, D.volta + 0.6, 0, D.volta + 0.8, 1, D.fim - 0.4, 1, D.fim - 0.1, 0); p.raboW = 0.7 * Math.sin(t * 17) * bem; p.boca = misturar(p.boca, 0.28, bem); p.lingua = bem; p.olho = misturar(p.olho, 1.08, bem); p.aperta *= 1 + 0.03 * Math.sin(t * 9) * bem;
    },
    // na caixa: espia por trás, vem na ponta das patas e leva o vigia dormindo
    caixa: (p, t, olhar) => {
      const c = t % S.acaba, r = rotaDaBolinhas(c), tem = naBoca(c);
      this.raiz.position.set(r.x, r.y, r.z); this.raiz.visible = r.visivel; p.gira = r.giro; p.lingua = 0; p.boca = 0.05;
      if (c < S.entra - 0.1) { const v = c - S.espia, k = trilha(v, 0.8, 0, 0.92, 1, 1.2, 1, 1.3, 0); p.cabY = -0.5 * (1 - k); p.cabP = -0.32 * (1 - k) - 0.06; p.olho = 1 + 0.2 * k; p.cabT = -0.12 * (1 - k); return; }
      if (r.corre) { this.corrida(p, t, r.corre); p.cabP += 0.2; if (c < S.foge) p.cabP += 0.06; this.jato((t * 1.9) % 0.6, -0.5, 0.05, 0, -2.4, 1, 1.4, GRAMA_TERRA, 0.5); }
      if (r.anda) this.furtiva(p, t, 1);
      const abaixa = Math.max(trilha(c, S.chegou - 0.15, 0, S.morde - 0.2, 0.9, S.morde - 0.12, 0.75, S.morde, 1, S.morde + 0.08, 1, S.morde + 0.5, 0), trilha(c, S.freia, 0, S.solta - 0.05, 1, S.solta + 0.05, 1, S.solta + 0.22, 0));
      p.inclina -= 0.14 * abaixa; p.cabP -= 0.15 * abaixa;
      if (c > S.chegou && c < S.morde) p.boca = 0.06 + 0.75 * suave((c - S.morde + 0.34) / 0.14) * (1 - suave((c - S.morde + 0.04) / 0.04));
      if (tem) p.boca = 0.16;
      // o urso apitou. Ninguém respira
      if (c > S.gelo && c < S.segue + 0.15) { const v = c - S.gelo; p.olho = 1.3; p.raboL = 0.6; p.raboW = 0; p.cabY = olhar * trilha(v, 0.42, 0, 0.5, 1, 0.95, 1, 1.05, 0); p.x += 0.004 * Math.sin(t * 80); }
      if (c > S.freia && c < S.foge) { const f = pulso(c, S.freia + 0.05, 0.16); p.inclina += 0.24 * f; p.f1 += 0.6 * f; p.f2 += 0.6 * f; }
      if (c > S.solta && c < S.foge) { p.boca = 0.3; p.lingua = 1; p.cabY = olhar * 0.9 * suave((c - S.solta - 0.08) / 0.1); p.cabT = 0.28; p.raboW = 0.7 * Math.sin(t * 19); p.olho = 1.1; }
    },
    // alguém tocou nela a tempo: abre a boca de susto e foge
    resgate: (p, t, olhar) => {
      const s = t, a = Math.sin(limitar(s / 0.36, 0, 1) * Math.PI), foge = suave((s - 0.75) / 0.15);
      p.y += 0.4 * a; p.f1 = p.f2 = 0.7 * a; p.t1 = p.t2 = -0.7 * a; p.planta = a > 0 ? 0 : 1; p.boca = 0.75 * (1 - suave((s - 0.3) / 0.2)) + 0.05; p.olho = 1.3; p.raboL = 0.6; p.lingua = 0;
      p.cabY = olhar * suave((s - 0.22) / 0.1) * (1 - foge);
      if (foge > 0) { this.corrida(p, t, foge); p.raboL = 0.7; this.jato((t * 1.9) % 0.6, -0.5, 0.05, 0, -2.4, 1, 1.4, GRAMA_TERRA, 0.5); }
    },
  };

  /** Na ponta das patas, com a cabeça baixa: cada pata sobe devagar e pousa sem barulho. */
  private furtiva(p: Pose, t: number, k = 1): void {
    const f = t * 9.5, sobe = (a: number) => Math.max(0, Math.sin(f + a));
    p.y -= 0.05 * k; p.inclina -= 0.07 * k; p.cabP += 0.05 * k * Math.sin(f * 2); p.rola += 0.05 * k * Math.sin(f);
    p.f1 += 0.75 * k * sobe(0); p.f2 += 0.75 * k * sobe(Math.PI); p.t1 += 0.6 * k * sobe(Math.PI * 1.5); p.t2 += 0.6 * k * sobe(Math.PI * 0.5);
    p.planta = 1 - 0.6 * k; p.raboL = -0.15 * k; p.raboW = 0.12 * Math.sin(f);
  }

  private latido(p: Pose, c: number, t: number, olhar: number): void {
    let b = 0;
    for (const k of [0.6, 1.15, 1.7]) b += pulso(c, k, 0.1);
    const senta = trilha(c, 1.72, 0, 1.95, 1, 3.5, 1, 3.85, 0);
    p.x = trilha(c, 0.55, 0, 0.7, -0.1, 1.1, -0.1, 1.25, -0.2, 1.65, -0.2, 1.85, -0.36, 3.6, -0.36, 4.2, 0);
    p.boca = 0.06 + 1.15 * b; p.lingua = 0.25 + 0.6 * senta; p.cabP = 0.38 * b - 0.1 * (1 - b); p.y = 0.13 * b - 0.13 * senta;
    p.aperta = 1 - 0.09 * b + 0.05 * senta * Math.sin((c - 1.95) * 16) * Math.exp(-(c - 1.95) * 3 * senta);
    p.inclina = 0.08 * b + 0.52 * senta; p.cabP -= 0.42 * senta; p.cabT = trilha(c, 2.3, 0, 2.6, 0.4, 3.3, 0.4, 3.6, 0); p.cabY = olhar * (0.35 + 0.5 * senta);
    p.f1 = p.f2 = 0.55 * senta; p.raboW = 0.3 * Math.sin(t * 15) * (1 - senta);
    this.balao.visible = b > 0.25;
    this.balao.position.set(1.42 + p.x, 1.98, 0);
    this.balao.scale.set(0.85, 0.53, 1).multiplyScalar(0.5 + 0.65 * b);
    this.balao.material.rotation = 0.15;
    if (c > 1.8) this.jato(c - 1.85, -0.75, 0.05, 0, -0.5, 1.1, 1.8, ['#6fbf3f', '#4e9a2c'], 0.6);
  }

  atualizar(dt: number, { anim = 'parado', t = 0, camera = null }: EntradaBolinhas = {}): void {
    const { raiz, tronco, tmp } = this;
    this.brinquedo.visible = this.casa.visible = this.biscoito.visible = this.coco.visible = this.balao.visible = this.nariz.visible = false;
    const p: Pose = { ...POSE };
    let olhar = 0;
    if (camera) {
      raiz.updateMatrixWorld();
      raiz.worldToLocal(tmp.copy(camera));
      olhar = limitar(Math.atan2(-tmp.z, tmp.x), -1.15, 1.15);
    }
    this.jato(-1, 0, 0, 0, 0, 0, 0, ['#fff']);
    this.anims[anim](p, t, olhar);
    if (anim !== 'roubo' && t % 3.3 > 3.15) p.olho *= 0.08; // na cena do roubo ela encara sem piscar
    if (this.ultima !== anim) { this.ultima = anim; this.atual.gira = p.gira; }
    const c = this.atual, a = 1 - Math.exp(-dt * 28);
    for (const k in p) c[k as keyof Pose] += (p[k as keyof Pose] - c[k as keyof Pose]) * a;
    c.gira = p.gira;
    if (p.olho < 0.3) c.olho = p.olho;

    this.cutucao += dt;
    const aperto = this.cutucao < 1.2 ? 1 - 0.2 * Math.exp(-this.cutucao * 5) * Math.cos(this.cutucao * 21) : 1, sq = c.aperta * aperto;
    tronco.position.set(c.x, HY + c.y, 0);
    tronco.rotation.set(c.rola, 0, c.inclina);
    tronco.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    raiz.rotation.y = (raiz.userData.giro || 0) + c.gira;
    tronco.updateMatrix();
    this.pernas.forEach((g, i) => {
      const h = tmp.copy(g.userData.quadril).applyMatrix4(tronco.matrix);
      g.position.copy(h);
      g.scale.y = 1 + (limitar(h.y / 0.345, 0.5, 1.35) - 1) * c.planta;
      g.rotation.z = [c.f1, c.f2, c.t1, c.t2][i];
    });
    this.cabeca.position.set(CAB[0] + c.cabX, CAB[1] + c.cabH, 0);
    this.cabeca.rotation.set(c.cabT, c.cabY, c.cabP, 'YZX');
    this.queixo.rotation.z = -c.boca;
    const sl = 0.5 + 0.12 * Math.sin(t * 9);
    this.lingua.scale.set(0.25 + 0.85 * c.lingua, 1, 1);
    this.lingua.rotation.z = -sl * c.lingua;
    this.lingua.rotation.y = -0.25 * c.lingua;
    for (const e of this.olhos) e.scale.set(1, limitar(c.olho, 0.08, 1.3), 1);
    this.rabo.rotation.set(c.raboW, 0, c.raboL);
    // orelhas: mola puxada pelo sobe e desce da cabeça
    const yy = c.y + c.inclina * 0.6 + c.cabP * 0.3, vy = dt ? (yy - this.py) / dt : 0, acc = limitar(dt ? (vy - this.pv) / dt : 0, -40, 40);
    this.py = yy;
    this.pv = vy;
    for (let i = 0, h = Math.min(dt, 0.05) / 4; i < 4; i++) {
      this.ev += (-this.ea * 150 - this.ev * 7 - vy * 62 - acc * 0.4) * h;
      this.ea = limitar(this.ea + this.ev * h, -0.25, 1.9);
    }
    this.orelhas.forEach((e, i) => {
      const s = i ? -1 : 1;
      e.rotation.set(-s * (0.12 + this.ea) - c.cabT * 0.7, 0, -c.cabP * 0.6 - this.ea * 0.35);
    });
  }

  get triangulos(): number {
    let n = 0;
    for (const k of Object.keys(this.partes) as NomeDaParte[]) n += (this.partes[k].geometry.index?.count ?? 0) / 3;
    return n;
  }
}
