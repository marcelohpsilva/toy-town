// Rosto do robô: duas lâmpadas com persianas de lata e uma boca de luzinhas que também mostra a voz.
import * as THREE from 'three';
import { TAU, limitar, misturar } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, encaixe, grupo, malha } from '../../nucleo/pecas';
import { Pupila } from '../palhaco/rosto';
import { CABECA, CORES_ROBO as C } from './partes';

const COL = 13, LIN = 5;
/** Desenhos da boca. Cada # é uma luz acesa. */
export const BOCAS = {
  sorriso: ['.............', '#...........#', '##.........##', '.###.....###.', '...#######...'],
  riso: ['#############', '#############', '.###########.', '..#########..', '....#####....'],
  reta: ['.............', '.............', '..#########..', '.............', '.............'],
  triste: ['.............', '...#######...', '.###.....###.', '##.........##', '#...........#'],
  brava: ['.............', '#...#...#...#', '##.###.###.##', '.###.###.###.', '..#...#...#..'],
  ooo: ['....#####....', '...##...##...', '...#.....#...', '...##...##...', '....#####....'],
  apertada: ['.............', '.............', '....#####....', '....#####....', '.............'],
  torta: ['.............', '...........##', '.......#####.', '########.....', '.............'],
  pilha: ['.###########.', '.##........##', '.##........##', '.##........##', '.###########.'],
  tonta: ['.............', '..#.....#....', '.#.#...#.#...', '#...#.#...#.#', '.....#.....#.'],
  coracao: ['...##...##...', '..#########..', '...#######...', '.....###.....', '......#......'],
  nada: ['.............', '.............', '.............', '.............', '.............'],
} as const;
export type NomeDaBoca = keyof typeof BOCAS;

export interface ExpressaoRobo {
  olhoX: number; olhoY: number;
  /** Persianas: 0 fechada, 1 aberta, 1.3 esbugalhada. */
  palpE: number; palpD: number; aperta: number; pupila: number;
  sobE: number; sobD: number; raiva: number;
  /** Força das luzes: 0 é sem pilha. */
  luz: number;
}
export const NEUTRO_ROBO: ExpressaoRobo = { olhoX: 0, olhoY: 0, palpE: 0.95, palpD: 0.95, aperta: 0, pupila: 1, sobE: 0, sobD: 0, raiva: 0, luz: 1 };

export const CARAS_ROBO = {
  gentil: { palpE: 0.82, palpD: 0.82, aperta: 0.35, sobE: 0.4, sobD: 0.4, raiva: -0.25 },
  susto: { palpE: 1.32, palpD: 1.32, pupila: 0.5, sobE: 1.2, sobD: 1.2, raiva: -0.3 },
  bravo: { palpE: 0.66, palpD: 0.66, sobE: -0.5, sobD: -0.5, raiva: 1 },
  desconfiado: { palpE: 0.5, palpD: 0.95, sobE: -0.4, sobD: 0.9, raiva: 0.15 },
  aflito: { palpE: 1.1, palpD: 1.1, pupila: 0.8, sobE: 0.7, sobD: 0.7, raiva: -1 },
  aliviado: { palpE: 0.03, palpD: 0.03, aperta: 0.5, sobE: 0.8, sobD: 0.8, raiva: -0.4 },
  sonso: { palpE: 0.72, palpD: 0.72, sobE: 0.6, sobD: 0.6, raiva: -0.4 },
  apagado: { palpE: 0.42, palpD: 0.36, sobE: -0.1, sobD: -0.1, raiva: -0.3, luz: 0 },
} satisfies Record<string, Partial<ExpressaoRobo>>;

const quente = new THREE.Color('#ffd84a'), vermelha = new THREE.Color('#ff4636'), apagada = new THREE.Color('#3a4558'), cor = new THREE.Color();
const acesa = (n: NomeDaBoca, c: number, l: number) => BOCAS[n][l][c] === '#';

export class RostoRobo {
  readonly grupo = grupo();
  private olhos: { s: number; pupila: THREE.Group; calota: Pupila; cima: THREE.Object3D; baixo: THREE.Object3D; bola: THREE.Mesh; tudo: THREE.Group }[] = [];
  private sobr: THREE.Mesh[] = [];
  private luzes: THREE.InstancedMesh | null = null;
  private fixas: Partial<Record<NomeDaBoca, THREE.Mesh>> = {};
  private vidro: THREE.MeshStandardMaterial;
  private brilhinho = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private marca = '';
  /** Altura de cada coluna de luz enquanto ele fala. */
  private colunas = new Float32Array(COL);

  constructor(verniz: THREE.Material, brilho: THREE.MeshStandardMaterialParameters, private leve: boolean) {
    const g = this.grupo, [ox, oy, oz] = CABECA.olho, r = CABECA.raio, k = leve ? 10 : 26;
    this.vidro = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, emissive: 0xffe9b0, emissiveIntensity: 0.35, ...brilho });
    const preto = new THREE.MeshStandardMaterial({ color: 0x10141d, roughness: 0.1, ...brilho });
    const casca = new Cola().por(new THREE.SphereGeometry(r * 1.08, leve ? 10 : 24, leve ? 5 : 10, 0, TAU, 0, Math.PI / 2), C.lataEscura, undefined, [0, 0.4]);
    if (!leve) casca.por(new THREE.TorusGeometry(r * 1.08, 0.008, 6, 26), C.aco, encaixe(0, 0, 0, Math.PI / 2), ACO);
    const cascaG = casca.geometria(), barra = new Cola().por(new THREE.CapsuleGeometry(0.026, 0.17, leve ? 2 : 4, leve ? 5 : 8), C.borracha, encaixe(0, 0, 0, Math.PI / 2), BORRACHA).geometria();
    for (const s of [1, -1]) {
      const tudo = grupo(ox, oy, s * oz), bola = malha(new THREE.SphereGeometry(r, k, leve ? 7 : 20), this.vidro), pupila = grupo(), calota = new Pupila(r);
      calota.tamanho(1);
      const disco = malha(leve ? new THREE.SphereGeometry(r * 1.03, 9, 3, 0, TAU, 0, 0.55).rotateZ(-Math.PI / 2) : calota.geometria, preto);
      pupila.add(disco);
      if (!leve) { const luz = malha(new THREE.SphereGeometry(r * 0.17, 10, 8), this.brilhinho, r * 0.94, r * 0.3, r * 0.2); luz.scale.x = 0.27; luz.rotation.set(0, -0.2, 0.3); luz.castShadow = false; pupila.add(luz); }
      const cima = grupo(0, 0, 0, malha(cascaG, verniz)), baixo = grupo(0, 0, 0, malha(cascaG, verniz));
      tudo.add(bola, pupila, cima, baixo);
      tudo.userData.parte = 'olho';
      g.add(tudo);
      this.olhos.push({ s, pupila, calota, cima, baixo, bola, tudo });
      const b = malha(barra, verniz);
      g.add(b);
      this.sobr.push(b);
    }
    const passo = 0.0325, x = 0.291, ponto = (c: number, l: number) => [x, CABECA.boca + (2 - l) * passo, -(c - 6) * passo] as const;
    if (leve) {
      // de longe bastam três bocas prontas, trocadas inteiras
      const m = new THREE.MeshBasicMaterial({ color: quente });
      for (const n of ['sorriso', 'brava', 'riso'] as const) {
        const q = new Cola();
        for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) if (acesa(n, c, l)) q.por(new THREE.PlaneGeometry(0.029, 0.029), '#ffffff', encaixe(...ponto(c, l), 0, Math.PI / 2, 0));
        const b = (this.fixas[n] = malha(q.geometria(), m));
        b.castShadow = b.receiveShadow = false;
        g.add(b);
      }
    } else {
      const l = (this.luzes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0138, 9).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), COL * LIN)), M = new THREE.Matrix4();
      for (let j = 0; j < LIN; j++) for (let c = 0; c < COL; c++) { l.setMatrixAt(j * COL + c, M.makeTranslation(...ponto(c, j))); l.setColorAt(j * COL + c, apagada); }
      l.userData.parte = 'boca';
      g.add(l);
    }
  }

  /** `voz` acima de zero troca o desenho pelas colunas de som. */
  atualizar(e: ExpressaoRobo, boca: NomeDaBoca, voz: number, calor: number, relogio: number): void {
    const luz = limitar(e.luz, 0, 1.6);
    this.vidro.emissiveIntensity = 0.42 * luz;
    this.vidro.color.setScalar(misturar(0.42, 1, Math.min(1, luz)));
    this.brilhinho.color.setScalar(misturar(0.55, 1, Math.min(1, luz)));
    for (const o of this.olhos) {
      const abre = o.s > 0 ? e.palpE : e.palpD, b = this.sobr[o.s > 0 ? 0 : 1], alt = o.s > 0 ? e.sobE : e.sobD;
      o.pupila.rotation.set(0, -limitar(e.olhoX, -1.1, 1.1) * 0.62, limitar(e.olhoY, -1.1, 1.1) * 0.6, 'YZX');
      if (!this.leve) o.calota.tamanho(limitar(e.pupila, 0.25, 1.4));
      o.tudo.scale.setScalar(1 + (0.13 * Math.max(0, abre - 1)) / 0.35);
      o.cima.rotation.set(-o.s * e.raiva * 0.42, 0, misturar(-1.42, 0.95, limitar(abre, 0, 1.3)), 'XZY');
      o.baixo.rotation.set(Math.PI, 0, misturar(0.95, 0.06, limitar(e.aperta, 0, 1)), 'XZY');
      const [ox, oy, oz] = CABECA.olho;
      b.position.set(ox + 0.095, oy + 0.158 + alt * 0.05, o.s * (oz + 0.004));
      b.rotation.set(-o.s * e.raiva * 0.55, 0, 0);
    }
    if (this.leve) {
      const n: NomeDaBoca = voz > 0.25 || boca === 'riso' || boca === 'ooo' ? 'riso' : boca === 'brava' || boca === 'triste' ? 'brava' : 'sorriso';
      for (const k in this.fixas) this.fixas[k as NomeDaBoca]!.visible = luz > 0.3 && k === n;
      return;
    }
    const l = this.luzes!, falando = voz > 0.05;
    let marca = `${boca}${calor > 0.5 ? 'q' : ''}${Math.round(luz * 6)}`;
    if (falando) {
      marca = '';
      for (let c = 0; c < COL; c++) { const d = Math.abs(c - 6) / 6, alvo = voz * (1 - 0.62 * d) * (0.55 + 0.45 * Math.sin(relogio * 43 + c * 2.1) * Math.sin(relogio * 27 + c * 4.7)); this.colunas[c] = misturar(this.colunas[c], alvo, 0.55); }
    }
    if (marca && marca === this.marca) return;
    this.marca = marca;
    for (let j = 0; j < LIN; j++) for (let c = 0; c < COL; c++) {
      const sim = falando ? Math.abs(j - 2) <= this.colunas[c] * 2.6 : acesa(boca, c, j);
      cor.copy(apagada);
      if (sim) cor.lerp(calor > 0.5 ? vermelha : quente, Math.min(1, luz));
      l.setColorAt(j * COL + c, cor);
    }
    l.instanceColor!.needsUpdate = true;
  }
}
