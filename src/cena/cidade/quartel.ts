// O quartel: meia lata de molho de tomate deitada, cerca de pregador e uma guarita de caixa de fósforos.
import * as THREE from 'three';
import { TAU, suave } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { CORES_DE_CASA, DePedacos, guardar, tintaDaCidade, type Jeito, type Pedaco } from './construcao';
import { LATA, MADEIRA, canudo, estrela, palito, tampa } from './retalhos';

/** Raio e comprimento da lata, e quanto o mastro tomba quando o quartel quebra. */
const R = 0.31, L = 0.54, TOMBO = 0.34;
/** Pregador de roupa em pé, com a mola no meio. */
function pregador(c: Cola, x: number, z: number, ry: number, cor: string): void {
  const m = encaixe(x, 0, z, 0, ry);
  for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.034, 0.24, 0.036), cor, m.clone().multiply(encaixe(s * 0.021, 0.12, 0, 0, 0, s * 0.045)), MADEIRA);
  for (let i = 0; i < 3; i++) c.por(new THREE.TorusGeometry(0.026, 0.006, 5, 12), '#aab6c2', m.clone().multiply(encaixe(0, 0.15 + i * 0.011, 0.02)), ACO);
}
function pedacos(nivel: number, cor: string): Pedaco[] {
  const lata = new Cola(), frente = new Cola(), cerca = new Cola(), mastro = new Cola(), deita = encaixe(0, 0, 0, Math.PI / 2);
  // a lata está inteira: a metade de baixo fica dentro do chão
  lata.por(new THREE.CylinderGeometry(R, R, L, 34, 1, true), (_x, y) => (Math.abs(y) > L * 0.36 ? '#dfe7ee' : '#d5dde6'), deita, LATA);
  const rotulo = new THREE.CylinderGeometry(R + 0.004, R + 0.004, L * 0.66, 40, 3, true); lata.por(rotulo, (_x, y) => (Math.abs(y) < L * 0.115 ? '#fff4dd' : cor), deita, PANO);
  for (const z of [-L / 2, -L * 0.4, L * 0.4, L / 2]) lata.por(new THREE.TorusGeometry(R, 0.013, 7, 34), '#e8eef3', [0, 0, z], ACO);
  lata.por(new THREE.CircleGeometry(R, 30), '#c3ced8', encaixe(0, 0, -L / 2, 0, Math.PI), LATA);
  tampa(lata, '#ffc629', encaixe(0, R + 0.002, 0, 0, 0, 0, 0.9), '#ffc629'); lata.por(estrela(0.05, 0.008), '#d7263d', encaixe(0, R + 0.045, 0, -Math.PI / 2), TINTA);
  // a frente: tampa da lata, porta de palito e a tampa puxada para cima, como toldo
  frente.por(new THREE.CircleGeometry(R * 0.965, 30), '#fff4dd', [0, 0, L / 2 - 0.012], PANO);
  for (const x of [-0.052, 0, 0.052]) palito(frente, x, 0, L / 2 + 0.004, x ? 0.2 : 0.235, '#3f7a3a', { larg: 0.05 });
  frente.por(new THREE.BoxGeometry(0.13, 0.018, 0.012), '#e6c48f', [0, 0.1, L / 2 + 0.018], MADEIRA).por(new THREE.SphereGeometry(0.014, 9, 7), '#f6b73c', [0.05, 0.09, L / 2 + 0.028], ACO);
  for (const s of [1, -1]) frente.por(new THREE.CircleGeometry(0.036, 16), '#8fd8ff', [s * 0.155, 0.12, L / 2 - 0.008], [0, 0.2]).por(new THREE.TorusGeometry(0.036, 0.009, 6, 16), '#1b2747', [s * 0.155, 0.12, L / 2 - 0.006], TINTA);
  const toldo = new THREE.CircleGeometry(R * 0.92, 26, 0, Math.PI); frente.por(toldo, '#cfd8e1', encaixe(0, 0.275, L / 2 + 0.01, -1.15, 0, 0, 0.72, 0.55, 1), ACO).por(toldo, '#9fb0bf', encaixe(0, 0.274, L / 2 + 0.009, -1.15 + Math.PI, 0, 0, 0.72, -0.55, 1), ACO);
  // cerca e guarita
  for (const [x, z, ry] of [[0.41, 0.12, 1.5], [0.4, 0.235, 0.9], [0.31, 0.33, 0.2], [0.2, 0.36, 0]] as const) pregador(cerca, x, z, ry, x > 0.35 ? '#e6c48f' : '#d9a866');
  const g = encaixe(-0.35, 0, 0.27, 0, 0.12), pos = (a: number, b: number, d: number) => g.clone().multiply(encaixe(a, b, d));
  for (const s of [1, -1]) cerca.por(new THREE.BoxGeometry(0.014, 0.34, 0.13), '#fff4dd', pos(s * 0.085, 0.17, 0), PANO); cerca.por(new THREE.BoxGeometry(0.17, 0.34, 0.012), '#2b3a63', pos(0, 0.17, -0.06), PANO).por(new THREE.BoxGeometry(0.184, 0.014, 0.13), '#fff4dd', pos(0, 0.34, 0), PANO);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) cerca.por(new THREE.BoxGeometry(0.016, 0.045, 0.133), i % 2 ? '#d7263d' : '#2f62d9', pos(s * 0.0855, 0.045 + i * 0.085, 0.001), PANO);
  tampa(cerca, cor, pos(0, 0.345, 0).multiply(encaixe(0, 0, 0, 0.16, 0, 0, 1.15)));
  canudo(mastro, [0.36, 0, -0.17], [0.36, 0.92, -0.17], 0.022, ['#e3202c', '#ffffff'], 11); mastro.por(new THREE.SphereGeometry(0.036, 14, 10), '#ffc629', [0.36, 0.94, -0.17], ACO);
  const l: Pedaco[] = [{ cola: lata, cai: 0.38 }, { cola: frente, cai: 0.62, torto: { x: 0.03, z: 0.04, rz: 0.12 } }, { cola: cerca, cai: 0.84, torto: { rz: -0.07, y: -0.02 } }, { cola: mastro, cai: 1.06, torto: { x: 0.02, rz: TOMBO } }];
  if (nivel >= 2) {
    // torreta de lata de atum com um canhão de caneta, que atira confete e nada mais
    const c = new Cola(), y = R - 0.02; c.por(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24), '#2f62d9', [0, y + 0.06, -0.12], LATA); for (const h of [0.002, 0.12]) c.por(new THREE.TorusGeometry(0.16, 0.011, 6, 24), '#e8eef3', encaixe(0, y + h, -0.12, Math.PI / 2), ACO);
    c.por(new THREE.CylinderGeometry(0.036, 0.046, 0.3, 14), '#1d2636', encaixe(0, y + 0.13, 0.06, Math.PI / 2 - 0.28), TINTA).por(new THREE.TorusGeometry(0.036, 0.011, 6, 14), '#f6b73c', encaixe(0, y + 0.171, 0.204, -0.28), ACO).por(new THREE.SphereGeometry(0.066, 14, 9, 0, TAU, 0, Math.PI / 2), '#e3202c', [0, y + 0.12, -0.12], TINTA);
    l.push({ cola: c, cai: 1.2, torto: { x: -0.09, y: -0.05, rz: 0.3 } });
  }
  if (nivel >= 3) {
    // alojamento novo atrás, tambor de botão e uma medalha
    const c = new Cola(), x = -0.33, z = -0.14; c.por(new THREE.CylinderGeometry(0.13, 0.13, 0.27, 24, 1, true), (_a, b) => (Math.abs(b) < 0.075 ? '#ffc629' : '#dfe7ee'), encaixe(x, 0.135, z), LATA).por(new THREE.CylinderGeometry(0.12, 0.13, 0.012, 24), '#c3ced8', [x, 0.268, z], ACO).por(new THREE.TorusGeometry(0.13, 0.011, 6, 24), '#e8eef3', encaixe(x, 0.27, z, Math.PI / 2), ACO).por(new THREE.CapsuleGeometry(0.03, 0.05, 3, 10).scale(1, 1, 0.3), '#1b2747', [x, 0.09, z + 0.124], PANO);
    palito(c, x, 0.26, z, 0.3, '#e6c48f', { larg: 0.02, esp: 0.02 }); c.por(new THREE.ConeGeometry(0.075, 0.13, 14), cor, [x, 0.34, z], PANO);
    c.por(estrela(0.075, 0.014), '#ffd23c', [0, 0.262, L / 2 + 0.01], ACO);
    l.push({ cola: c, cai: 1.32, torto: { y: -0.02, rz: 0.14 } });
  }
  return l;
}
function bandeira(cor: string): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.3, 0.19, 0.008, 12, 1, 1); g.translate(0.15, 0, 0);
  // o brasão é uma tampinha
  const c = new Cola().por(g, (x) => (x > 0.2 ? '#fff4dd' : cor), undefined, PANO);
  for (const s of [1, -1]) for (const [r, k, z] of [[0.066, '#fff4dd', 0.0052], [0.046, '#1b2747', 0.0064], [0.03, '#fff4dd', 0.0076]] as const) c.por(new THREE.CircleGeometry(r, r > 0.06 ? 11 : 18), k, encaixe(0.1, 0, s * z, 0, s > 0 ? 0 : Math.PI), PANO);
  return c.geometria();
}

export class Quartel extends DePedacos {
  private pano: THREE.Mesh; private haste = grupo(0.36, 0.8, -0.17); private vento = 0;
  constructor(nivel: number, cor: number, env: THREE.Texture | null) {
    const k = CORES_DE_CASA[cor % 6];
    super('quartel', nivel, `quartel${nivel}${k}`, env, () => pedacos(nivel, k));
    this.pano = malha(guardar(`bandeira${k}`, () => bandeira(k)), tintaDaCidade(env)); this.haste.add(this.pano); this.corpo.add(this.haste); this.assinar();
  }
  protected override montagem(t: number, j: Jeito): void { super.montagem(t, j); this.haste.visible = t > 1.1; this.haste.position.y = 0.12 + 0.68 * Math.min(1, Math.max(0, (t - 1.12) / 0.3)); }
  protected override viver(dt: number): void {
    this.haste.visible = true; this.vento += dt; const v = this.vento, e = suave(this.torta), a = TOMBO * e;
    // a bandeira acompanha o mastro quando ele tomba
    this.haste.position.set(0.36 + 0.02 * e - 0.8 * Math.sin(a), 0.8 * Math.cos(a), -0.17); this.haste.rotation.set(0, -0.35 + 0.22 * Math.sin(v * 2.1), a - 0.06 - 0.5 * e + 0.05 * Math.sin(v * 3.3)); this.pano.scale.y = 1 + 0.05 * Math.sin(v * 5.1);
  }
  chamine(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(em.set(0, this.nivel > 1 ? 0.6 : 0.4, 0)); }
}
