// Coisas que o robô usa nas animações: o bloco onde ele tromba, a bancada do carimbo, o papel e a pilha fujona.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TAU } from '../../nucleo/matematica';
import { faceDeBloco, formaEstrela, papelDeQueixas } from '../../nucleo/desenho';
import { Fita } from '../../nucleo/fita';
import { ACO, BORRACHA, Cola, TINTA, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import { CORES_ROBO as C } from './partes';
import type { Robo } from './modelo';

export const LADO_DO_BLOCO = 0.66, ALTO_DA_BANCADA = 0.6, LADO_DO_CUBO = 0.235;
const CORES_CUBO = ['#2f7de1', '#ffc629', '#14b8a6', '#8a4be0', '#fff0cf', '#2f7de1', '#ffc629'];

/** Bloco de letra: madeira de cantos redondos com uma letra em cada face. */
export function blocoDeLetra(lado: number, letras: [string, string][]): THREE.Group {
  const g = grupo(0, 0, 0, malha(new RoundedBoxGeometry(lado, lado, lado, 2, lado * 0.09), material(letras[0][1], 0.5), 0, lado / 2, 0)), chapa = new THREE.PlaneGeometry(lado * 0.86, lado * 0.86), k = lado / 2 + 0.0015;
  const giros: [number, number, number, number, number][] = [[k, 0, 0, Math.PI / 2, 0], [-k, 0, 0, -Math.PI / 2, 0], [0, 0, k, 0, 0], [0, 0, -k, Math.PI, 0], [0, k, 0, 0, -Math.PI / 2]];
  giros.forEach(([x, y, z, ry, rx], i) => { const [l, cor] = letras[i % letras.length], m = malha(chapa, material(0xffffff, 0.5, { map: faceDeBloco(l, cor) }), x, y + lado / 2, z); m.rotation.set(rx, ry, 0); m.castShadow = false; g.add(m); });
  return g;
}

export class Aderecos {
  readonly bloco: THREE.Group = grupo();
  readonly bancada: THREE.Group = grupo();
  readonly cubos: { g: THREE.Group; estrela: THREE.Mesh }[] = [];
  readonly carimbo: THREE.Group = grupo();
  /** Estrela que ele carimba no próprio olho. */
  readonly olho: THREE.Mesh;
  readonly fita: Fita | null = null;
  readonly papel: THREE.Mesh | null = null;
  readonly pilha: THREE.Group = grupo();

  constructor(b: Robo, m: THREE.Material, readonly leve: boolean) {
    const est = new THREE.ExtrudeGeometry(formaEstrela(0.115), { depth: 0.006, bevelEnabled: false }), tinta = material(C.vermelho, 0.55);
    this.olho = malha(est, tinta, 0.402, 0.332, 0.162);
    this.olho.rotation.set(0, Math.PI / 2, 0.16);
    this.olho.visible = false;
    // o carimbo fica preso na garra, de cabeça para baixo
    const c = new Cola()
      .por(new THREE.CylinderGeometry(0.036, 0.045, 0.16, 14), '#c58d50', [0, 0.14, 0], [0, 0.5])
      .por(new THREE.SphereGeometry(0.06, 14, 10), '#c58d50', [0, 0.05, 0], [0, 0.5])
      .por(new THREE.CylinderGeometry(0.115, 0.1, 0.07, 22), C.vermelho, [0, 0.245, 0], TINTA)
      .por(new THREE.CylinderGeometry(0.112, 0.112, 0.022, 22), C.borracha, [0, 0.285, 0], BORRACHA);
    this.carimbo.add(malha(c.geometria(), m));
    this.carimbo.visible = false;
    b.bracos[0].mao.add(this.carimbo);
    b.cab.grupo.add(this.olho);
    if (leve) return;

    this.bloco = blocoDeLetra(LADO_DO_BLOCO, [['T', '#d7263d'], ['O', '#2c9a5b'], ['Y', '#2f62d9'], ['N', '#f0a800'], ['W', '#7a3fc6']]);
    // bancada: caixote com esteira de borracha e roletes
    const B = new Cola(), H = ALTO_DA_BANCADA;
    B.por(new RoundedBoxGeometry(0.5, H - 0.1, 1.5, 2, 0.04), '#d9a566', [0, (H - 0.1) / 2, 0], [0, 0.7]);
    for (const y of [0.12, H - 0.2]) B.por(new RoundedBoxGeometry(0.53, 0.1, 1.53, 1, 0.02), '#b98245', [0, y, 0], [0, 0.7]);
    B.por(new RoundedBoxGeometry(0.46, 0.085, 1.72, 2, 0.04), C.borracha, [0, H - 0.045, 0], BORRACHA);
    for (const s of [1, -1]) B.por(new THREE.CylinderGeometry(0.052, 0.052, 0.54, 16), C.aco, encaixe(0, H - 0.05, s * 0.82, 0, 0, Math.PI / 2), ACO);
    this.bancada.add(malha(B.geometria(), m));
    CORES_CUBO.forEach((cor) => {
      const g = grupo(0, 0, 0, malha(new RoundedBoxGeometry(LADO_DO_CUBO, LADO_DO_CUBO, LADO_DO_CUBO, 2, 0.03), material(cor, 0.4), 0, LADO_DO_CUBO / 2, 0)), estrela = malha(est, tinta, 0, LADO_DO_CUBO + 0.001, 0);
      estrela.rotation.set(-Math.PI / 2, 0, Math.PI / 2); estrela.scale.setScalar(0.8); estrela.castShadow = false;
      const frente = malha(est, tinta, LADO_DO_CUBO / 2 + 0.001, LADO_DO_CUBO / 2, 0);
      frente.rotation.y = Math.PI / 2; frente.scale.setScalar(0.62); frente.castShadow = false;
      estrela.userData.frente = frente;
      g.add(estrela, frente);
      this.cubos.push({ g, estrela });
      this.bancada.add(g);
    });
    // pilha que foge rolando
    const p = new Cola()
      .por(new THREE.CylinderGeometry(0.058, 0.058, 0.3, 20), C.visor, encaixe(0, 0, 0, Math.PI / 2), TINTA)
      .por(new THREE.CylinderGeometry(0.0592, 0.0592, 0.104, 20), C.cobre, encaixe(0, 0, 0.1, Math.PI / 2), ACO)
      .por(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10), C.aco, encaixe(0, 0, 0.165, Math.PI / 2), ACO);
    for (let i = 0; i < 3; i++) p.por(new THREE.BoxGeometry(0.012, 0.03, 0.13), C.creme, encaixe(0, 0, -0.05, 0, 0, (i * TAU) / 3).multiply(new THREE.Matrix4().makeTranslation(0.054, 0, 0)), [0, 0.6]);
    this.pilha.add(malha(p.geometria(), m));
    this.pilha.scale.setScalar(1.2);
    b.cenario.add(this.bloco, this.bancada, this.pilha);

    this.fita = new Fita(46, 0.4, 0.62);
    this.papel = malha(this.fita.geometria, material(0xffffff, 0.9, { map: papelDeQueixas(), side: THREE.DoubleSide }));
    b.raiz.add(this.papel);
    this.esconder();
  }

  esconder(): void {
    this.bloco.visible = this.bancada.visible = this.carimbo.visible = this.olho.visible = this.pilha.visible = false;
    if (this.papel) this.papel.visible = false;
  }
}
