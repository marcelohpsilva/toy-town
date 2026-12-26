// Rosto do urso: olhos de botão com pálpebra de feltro, focinho bordado e uma boca que abre muito mais do que devia.
import * as THREE from 'three';
import { TAU, limitar, misturar, suave } from '../../nucleo/matematica';
import { Cola, comPele, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';
import { Pupila } from '../palhaco/rosto';
import { CABECA_URSO, CORES_URSO as C, bola } from './partes';

export interface ExpressaoUrso {
  olhoX: number; olhoY: number;
  /** Pálpebras: 0 fechada, 1 aberta, 1.3 esbugalhada. */
  palpE: number; palpD: number; aperta: number; pupila: number;
  sobE: number; sobD: number; raiva: number;
  /** Boca: 0 fechada, 1 aberta, 2 bocejo impossível. */
  boca: number; larga: number; riso: number; lingua: number;
  /** Tamanho do nariz e quanto ele franze. */
  nariz: number; franze: number;
  /** Bolha de sono na ponta do nariz. */
  bolha: number;
  /** Bochechas cheias. */
  bochecha: number;
}
export const NEUTRO_URSO: ExpressaoUrso = { olhoX: 0, olhoY: 0, palpE: 0.62, palpD: 0.58, aperta: 0, pupila: 1, sobE: 0.1, sobD: 0.1, raiva: -0.35, boca: 0, larga: 1, riso: 0.6, lingua: 0, nariz: 1, franze: 0, bolha: 0, bochecha: 0 };

export const CARAS_URSO = {
  sono: { palpE: 0.4, palpD: 0.32, sobE: 0.25, sobD: 0.1, raiva: -0.6, riso: 0.2 },
  dormindo: { palpE: 0, palpD: 0, aperta: 0.15, sobE: 0, sobD: 0, raiva: -0.55, riso: 0.4 },
  acordou: { palpE: 1.22, palpD: 1.3, pupila: 0.62, sobE: 1.1, sobD: 1.1, raiva: -0.3, riso: -0.2 },
  disfarca: { palpE: 0.8, palpD: 0.72, sobE: 0.6, sobD: 0.6, raiva: -0.6, riso: 0.9 },
  manso: { palpE: 0.6, palpD: 0.6, aperta: 0.5, sobE: 0.5, sobD: 0.5, raiva: -0.6, riso: 1 },
  bravo: { palpE: 0.6, palpD: 0.56, sobE: -0.5, sobD: -0.5, raiva: 0.95, riso: -0.9 },
  forca: { palpE: 0.03, palpD: 0.03, aperta: 0.75, sobE: -0.3, sobD: -0.3, raiva: 0.4, riso: -0.7 },
} satisfies Record<string, Partial<ExpressaoUrso>>;

const v = new THREE.Vector3();
const N_ARO = 26;
/** Bolha: quase invisível no meio, clara na borda e com um brilho de janela. */
export function bolhaDeSono(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: '#d9f3ff', transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; varying vec3 vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalize(normalMatrix * normal); vO = -mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; varying vec3 vO;').replace('#include <opaque_fragment>', `float f = pow(1.0 - saturate(dot(normalize(vN), normalize(vO))), 2.2);
vec3 n = normalize(vN); float janela = smoothstep(0.86, 0.93, dot(n, normalize(vec3(-0.42, 0.55, 0.72)))) + 0.7 * smoothstep(0.965, 0.985, dot(n, normalize(vec3(0.5, -0.45, 0.74))));
outgoingLight = mix(outgoingLight, vec3(1.0), clamp(janela + f * 0.6, 0.0, 1.0)); diffuseColor.a = clamp(0.2 + 0.75 * f + janela, 0.0, 0.95);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bolha';
  return m;
}

export class RostoUrso {
  readonly grupo = grupo();
  private olhos: { s: number; pupila: THREE.Group; calota: Pupila; cima: THREE.Object3D; baixo: THREE.Object3D; tudo: THREE.Group }[] = [];
  private sobr: THREE.Mesh[] = [];
  private linha: Tubo | null = null;
  private costura: THREE.Mesh;
  private boca = grupo();
  private dentro: THREE.Mesh; private aro: THREE.Mesh; private aroT: Tubo | null = null; private lingua: THREE.Mesh;
  readonly bolha: THREE.Mesh;
  private bochechas: THREE.Mesh[];

  constructor(pelo: THREE.Material, private leve: boolean) {
    const g = this.grupo, [ox, oy, oz] = CABECA_URSO.olho, r = CABECA_URSO.raio, [fx, fy] = CABECA_URSO.focinho;
    const branco = material('#fffdf6', 0.45), preto = material('#1a1316', 0.12), luzM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const palp = new Cola().por(new THREE.SphereGeometry(r * 1.09, leve ? 9 : 24, leve ? 4 : 9, 0, TAU, 0, Math.PI / 2), C.peloEscuro).por(new THREE.TorusGeometry(r * 1.09, leve ? 0.012 : 0.0105, leve ? 4 : 7, leve ? 10 : 26), C.linha, encaixe(0, 0, 0, Math.PI / 2));
    const palpG = comPele(palp.geometria()), sobG = comPele(new Cola().por(new THREE.CapsuleGeometry(0.0155, 0.095, leve ? 2 : 4, leve ? 5 : 8), C.linha, encaixe(0, 0, 0, Math.PI / 2)).geometria());
    for (const s of [1, -1]) {
      const pupila = grupo(), calota = new Pupila(r);
      calota.tamanho(1.3);
      const disco = malha(leve ? new THREE.SphereGeometry(r * 1.03, 9, 3, 0, TAU, 0, 0.7).rotateZ(-Math.PI / 2) : calota.geometria, preto);
      pupila.add(disco);
      if (!leve) {
        const luz = malha(new THREE.SphereGeometry(r * 0.2, 10, 8), luzM, r * 0.93, r * 0.36, r * 0.2);
        luz.scale.x = 0.27; luz.rotation.set(0, -0.2, 0.36); luz.castShadow = false;
        const luz2 = malha(new THREE.SphereGeometry(r * 0.09, 8, 6), luzM, r * 0.97, -r * 0.28, -r * 0.16);
        luz2.scale.x = 0.27; luz2.castShadow = false;
        pupila.add(luz, luz2);
      }
      const cima = grupo(0, 0, 0, malha(palpG, pelo)), baixo = grupo(0, 0, 0, malha(palpG, pelo)), tudo = grupo(ox, oy, s * oz, malha(new THREE.SphereGeometry(r, leve ? 9 : 26, leve ? 7 : 20), branco), pupila, cima, baixo);
      tudo.userData.parte = 'olho';
      g.add(tudo);
      this.olhos.push({ s, pupila, calota, cima, baixo, tudo });
      const b = malha(sobG, pelo);
      this.sobr.push(b);
      g.add(b);
    }
    // boca fechada: três pontos de linha em forma de âncora
    if (leve) {
      const c = new Cola().por(new THREE.TorusGeometry(0.052, 0.009, 4, 7, Math.PI), C.linha, encaixe(0, 0, 0.052, 0, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI))).por(new THREE.TorusGeometry(0.052, 0.009, 4, 7, Math.PI), C.linha, encaixe(0, 0, -0.052, 0, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI)));
      this.costura = malha(comPele(c.geometria()), pelo, fx + 0.193, fy - 0.045, 0);
    } else {
      this.linha = new Tubo(27, 6, () => C.linha);
      this.costura = malha(this.linha.geometria, material(0xffffff, 0.9, { vertexColors: true }));
      this.linha.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    }
    this.costura.castShadow = false;
    g.add(this.costura);
    // boca aberta: um buraco de feltro com a língua dentro e um rolinho de pelúcia em volta
    this.dentro = malha(new THREE.CircleGeometry(1, leve ? 12 : 30).rotateY(Math.PI / 2), material(C.boca, 0.95));
    if (leve) this.aro = malha(comPele(new Cola().por(new THREE.TorusGeometry(1, 0.24, 4, 12).rotateY(Math.PI / 2), C.creme).geometria()), pelo);
    else {
      const t = (this.aroT = new Tubo(N_ARO, 8, () => C.creme, true));
      t.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
      comPele(t.geometria, (i) => { const a = Math.floor(i / 8), b = (i % 8) / 8; return [a * 0.045, Math.cos(b * TAU) * 0.03, Math.sin(b * TAU) * 0.03]; });
      this.aro = malha(t.geometria, pelo);
    }
    this.lingua = malha(bola(0.05, 1, 1, leve, 18), material('#f08a94', 0.6));
    for (const m of [this.dentro, this.aro, this.lingua]) { m.castShadow = false; this.boca.add(m); }
    this.boca.userData.parte = 'boca';
    g.add(this.boca);
    this.bochechas = [1, -1].map((s) => { const b = malha(comPele(new Cola().por(bola(0.13, 0.12, 0.12, leve, 16), C.creme).geometria()), pelo, fx + 0.03, fy - 0.03, s * 0.13); b.visible = false; g.add(b); return b; });
    this.bolha = malha(new THREE.SphereGeometry(1, leve ? 10 : 24, leve ? 8 : 18), bolhaDeSono());
    this.bolha.castShadow = false;
    this.bolha.visible = false;
    this.bolha.userData.parte = 'bolha';
    g.add(this.bolha);
  }

  /** Ponto da frente do focinho, na altura e na lateral dadas. */
  private naFrente(y: number, z: number, folga: number): THREE.Vector3 {
    const [fx, fy] = CABECA_URSO.focinho, a = (y - fy) / 0.158, b = z / 0.215, k = 1 - a * a - b * b;
    // fora do focinho, a superfície segue pelo rosto
    const rosto = 0.4 * Math.sqrt(Math.max(0.02, 1 - (y / 0.375) ** 2 - (z / 0.465) ** 2)), foc = k > 0 ? fx + 0.205 * Math.sqrt(k) : 0;
    return v.set(Math.max(rosto, foc) + folga, y, z);
  }

  atualizar(e: ExpressaoUrso, nariz: THREE.Mesh): void {
    const [ox, oy, oz] = CABECA_URSO.olho, [fx, fy] = CABECA_URSO.focinho;
    for (const o of this.olhos) {
      const abre = o.s > 0 ? e.palpE : e.palpD, b = this.sobr[o.s > 0 ? 0 : 1], alt = o.s > 0 ? e.sobE : e.sobD;
      o.pupila.rotation.set(0, -limitar(e.olhoX, -1.1, 1.1) * 0.5, limitar(e.olhoY, -1.1, 1.1) * 0.48, 'YZX');
      if (!this.leve) o.calota.tamanho(limitar(e.pupila * 1.32, 0.3, 1.5));
      o.tudo.scale.setScalar(1 + (0.15 * Math.max(0, abre - 1)) / 0.3);
      o.cima.rotation.set(-o.s * e.raiva * 0.36, 0, misturar(-1.4, 0.98, limitar(abre, 0, 1.3)), 'XZY');
      o.baixo.rotation.set(Math.PI, 0, misturar(1.0, 0.05, limitar(e.aperta, 0, 1)), 'XZY');
      b.position.set(ox + 0.055 - 0.05 * Math.max(0, alt), oy + 0.142 + alt * 0.05, o.s * (oz + 0.012));
      b.rotation.set(-o.s * e.raiva * 0.55, -o.s * 0.3, 0);
    }
    const cresce = limitar(e.nariz, 0.2, 2);
    nariz.scale.set(cresce, cresce * (1 - 0.18 * e.franze), cresce * (1 + 0.12 * e.franze));
    nariz.position.set(fx + 0.183, fy + 0.058 + 0.03 * e.franze, 0);
    this.bochechas.forEach((b, i) => { b.visible = e.bochecha > 0.02; b.scale.setScalar(0.4 + 0.75 * e.bochecha); b.position.z = (i ? -1 : 1) * (0.1 + 0.09 * e.bochecha); });
    // boca
    const abre = limitar(e.boca, 0, 2.2), aberta = abre > 0.05;
    this.costura.visible = !aberta;
    this.boca.visible = aberta;
    if (!aberta && this.linha) {
      // âncora bordada: desce do nariz e abre em dois arcos que viram sorriso ou bico
      const w = 0.105 * e.larga, y0 = fy - 0.058;
      for (let i = 0; i < 27; i++) {
        const u = (i / 26) * 2 - 1, q = Math.abs(u), z = u * w, y = y0 - 0.04 * Math.sin(Math.PI * Math.min(1, q * 0.92) ** 0.85) + e.riso * 0.03 * q * q + 0.03 * Math.max(0, 1 - q * 9);
        this.linha.ponto(i, this.naFrente(y, z, 0.003).x, y, z);
      }
      this.linha.refazer((u) => 0.0092 * (1 - 0.35 * Math.abs(u * 2 - 1) ** 3));
    }
    if (aberta) {
      const ry = 0.022 + 0.085 * Math.min(1, abre) + 0.15 * Math.max(0, abre - 1), rz = (0.05 + 0.045 * Math.min(1, abre) + 0.105 * Math.max(0, abre - 1)) * e.larga, cy = fy - 0.042 - ry * 0.82, vira = 0.24 - 0.14 * Math.max(0, abre - 1);
      const cx = this.naFrente(Math.max(cy, fy - 0.12), 0, 0).x + 0.012 - 0.035 * Math.max(0, abre - 1);
      this.boca.position.set(cx, cy, 0); this.boca.rotation.z = -vira;
      this.dentro.scale.set(1, ry, rz);
      const grosso = 0.017 + 0.013 * suave(abre), t = this.aroT;
      if (t) { for (let i = 0, n = t.aneis; i < n; i++) { const a = (i / n) * TAU; t.ponto(i, 0.004, Math.sin(a) * ry, Math.cos(a) * rz); } t.refazer(grosso); }
      else this.aro.scale.set(grosso * 5, ry, rz);
      const l = limitar((abre - 0.3) / 0.5, 0, 1);
      this.lingua.visible = l > 0.02;
      this.lingua.position.set(0.006 + 0.07 * e.lingua, -ry * (0.62 + 0.3 * e.lingua), 0);
      this.lingua.scale.set(0.5 + e.lingua, ry * (0.42 + 0.25 * e.lingua) * l, rz * 0.68 * l);
    }
    const b = limitar(e.bolha, 0, 1.5);
    this.bolha.visible = b > 0.02;
    if (b > 0.02) { const R = 0.03 + 0.125 * b; this.bolha.scale.set(R, R, R); this.bolha.position.set(fx + 0.205 + R * 0.8, fy + 0.03 - R * 0.35, 0.03 + R * 0.35); }
  }
}
