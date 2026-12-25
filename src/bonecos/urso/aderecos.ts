// Coisas que o urso usa nas animações: a vassoura, o monte de folhas e a pena.
import * as THREE from 'three';
import { TAU, sorteio } from '../../nucleo/matematica';
import { Cola, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import type { Urso } from './modelo';

export const CABO = 1.32, FOLHAS = 18;
const v = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), P = new THREE.Vector3();

/** Folha caída, com ponta e um cabinho. */
function folha(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.09, 0); s.quadraticCurveTo(-0.05, 0.062, 0.02, 0.052); s.quadraticCurveTo(0.075, 0.04, 0.115, 0); s.quadraticCurveTo(0.075, -0.04, 0.02, -0.052); s.quadraticCurveTo(-0.05, -0.062, -0.09, 0);
  const g = new THREE.ShapeGeometry(s, 5), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.3 * (p.getX(i) ** 2 + 2.2 * p.getY(i) ** 2));
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return new Cola().por(g, '#ffffff').por(new THREE.BoxGeometry(0.05, 0.007, 0.009), '#8a5a2b', [-0.11, 0.004, 0]).geometria();
}
/** Pena de travesseiro: curva, com um rasgo na beirada. */
function pena(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.02); s.bezierCurveTo(0.055, 0.02, 0.07, 0.12, 0.052, 0.18); s.lineTo(0.03, 0.172); s.lineTo(0.05, 0.2); s.bezierCurveTo(0.044, 0.25, 0.02, 0.3, 0, 0.33); s.bezierCurveTo(-0.03, 0.28, -0.062, 0.2, -0.058, 0.12); s.lineTo(-0.034, 0.118); s.lineTo(-0.056, 0.09); s.bezierCurveTo(-0.05, 0.04, -0.03, 0, 0, -0.02);
  const g = new THREE.ShapeGeometry(s, 7), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.9 * (p.getY(i) - 0.12) ** 2 + 2.6 * p.getX(i) ** 2);
  g.computeVertexNormals();
  const haste = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.1, 0, 0.12, 0.24, 0.32].map((y) => new THREE.Vector3(0, y, 0.9 * (y - 0.12) ** 2 + 0.004))), 12, 0.0062, 5);
  return new Cola().por(g, (_x, y) => (y > 0.24 ? '#ffe9a8' : '#ffffff')).por(haste, '#f3cf7a').geometria();
}

export class Aderecos {
  readonly vassoura = grupo();
  readonly folhas: THREE.InstancedMesh | null = null;
  /** Lugar de descanso de cada folha, já varrida. */
  readonly monte: { x: number; z: number; g: number; k: number; de: number; dz: number }[] = [];
  readonly pena = grupo();

  constructor(b: Urso, readonly leve: boolean) {
    if (leve) return;
    const cabo = new Cola().por(new THREE.CylinderGeometry(0.028, 0.03, CABO, 12), '#d8a05a', [0, 0.3 + CABO / 2, 0]).por(new THREE.SphereGeometry(0.036, 12, 9), '#d7353f', [0, 0.3 + CABO, 0]).por(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 14), '#d7353f', [0, 0.31, 0]);
    const R = sorteio(5);
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r; cabo.por(new THREE.CylinderGeometry(0.011, 0.014, 0.3, 5), i % 3 ? '#f0cf6a' : '#e2b64a', encaixe(x * 0.09, 0.14, z * 0.13, z * 0.42, 0, -x * 0.36)); }
    this.vassoura.add(malha(cabo.geometria(), material(0xffffff, 0.7, { vertexColors: true })));
    const f = (this.folhas = new THREE.InstancedMesh(folha(), material(0xffffff, 0.85, { vertexColors: true, side: THREE.DoubleSide }), FOLHAS)), cores = ['#e2a233', '#d9762b', '#c94f2d', '#a9b83c', '#eec04a'].map((c) => new THREE.Color(c));
    f.castShadow = f.receiveShadow = true; f.frustumCulled = false;
    for (let i = 0; i < FOLHAS; i++) { const a = R() * TAU, r = 0.24 * Math.sqrt(R()); this.monte.push({ x: 0.72 + Math.cos(a) * r, z: Math.sin(a) * r * 1.2, g: R() * TAU, k: 0.85 + 0.5 * R(), de: 0.5 + 0.9 * R(), dz: (R() - 0.5) * 1.5 }); f.setColorAt(i, cores[i % 5]); }
    this.pena.add(malha(pena(), material(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide })));
    this.pena.scale.setScalar(1.35);
    b.cenario.add(this.vassoura, f, this.pena);
    this.esconder();
  }
  esconder(): void { this.vassoura.visible = this.pena.visible = false; if (this.folhas) this.folhas.visible = false; }
  /** Põe a vassoura de pé entre a ponta da palha e a ponta do cabo. */
  porVassoura(x: number, y: number, z: number, tx: number, ty: number, tz: number): void {
    const g = this.vassoura;
    g.visible = true;
    g.position.set(x, y, z);
    g.quaternion.setFromUnitVectors(CIMA, v.set(tx - x, ty - y, tz - z).normalize());
  }
  porFolha(i: number, x: number, y: number, z: number, giro: number, vira: number, k: number): void {
    this.folhas?.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(vira, giro, vira * 0.7)), S.setScalar(Math.max(0.001, k))));
  }
}
