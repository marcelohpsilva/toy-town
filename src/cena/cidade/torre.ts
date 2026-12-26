// A torre de vigia: quatro lápis em pé, um copo de festa de telhado e um soldado de tampinha com uma luneta de caneta.
import * as THREE from 'three';
import { TAU, limitar } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { CORES_DE_CASA, DePedacos, guardar, tintaDaCidade, type Jeito, type Pedaco } from './construcao';
import { LATA, MADEIRA, botao, entre, fosforo, lapis, palito } from './retalhos';
import { vigia } from './tropa';

/** Altura do piso e da borda do telhado. O telhado é pequeno e o vigia fica na beirada: de cima, a câmera ainda vê o rosto dele. */
const PISO = 0.8, TETO = 1.33, POSTO = 0.09;
/** Copo de papel de cabeça para baixo, listrado, com a borda enrolada. */
function copo(c: Cola, cor: string, y: number): Cola {
  c.por(new THREE.CylinderGeometry(0.125, 0.25, 0.2, 32, 1, true), (x, _y, z) => (Math.floor(((Math.atan2(z, x) + TAU + 0.05) / TAU) * 16) % 2 ? cor : '#fff8e7'), [0, y + 0.1, 0], PANO);
  return c.por(new THREE.CircleGeometry(0.125, 28), '#fff8e7', encaixe(0, y + 0.198, 0, -Math.PI / 2), PANO).por(new THREE.TorusGeometry(0.125, 0.011, 6, 28), '#fff8e7', encaixe(0, y + 0.198, 0, Math.PI / 2), PANO).por(new THREE.TorusGeometry(0.25, 0.016, 7, 32), '#fff8e7', encaixe(0, y, 0, Math.PI / 2), PANO);
}
function pedacos(nivel: number, cor: string): Pedaco[] {
  const pernas = new Cola(), piso = new Cola(), teto = new Cola(), cores = ['#ffc629', '#2f7de1', '#e3202c', '#43b649'], cantos = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const, sobe = nivel > 2 ? 0.1 : 0;
  cantos.forEach(([a, b], i) => lapis(pernas, [a * 0.27, 0, b * 0.24], [a * 0.16, PISO, b * 0.14], cores[i], 0.031));
  for (const s of [1, -1]) { fosforo(pernas, [-0.25, 0.15, s * 0.225], [0.2, 0.52, s * 0.18]); fosforo(pernas, [0.25, 0.15, s * 0.235], [-0.2, 0.52, s * 0.19]); }
  fosforo(pernas, [0.25, 0.18, -0.2], [0.21, 0.5, 0.15]); fosforo(pernas, [-0.25, 0.18, 0.2], [-0.21, 0.5, -0.15]);
  // piso de dominó, com guarda-corpo de fósforo
  piso.por(new THREE.BoxGeometry(0.46, 0.045, 0.42), '#fffaf0', [0, PISO + 0.022, 0], [0, 0.3]).por(new THREE.BoxGeometry(0.47, 0.016, 0.43), '#1b2747', [0, PISO + 0.004, 0], TINTA);
  for (const [x, z] of [[-0.14, 0.213], [-0.08, 0.213], [0.06, 0.213], [0.13, 0.213]]) piso.por(new THREE.SphereGeometry(0.01, 7, 6), '#1b2747', [x, PISO + 0.022, z - 0.004], TINTA);
  for (const [a, b] of cantos) piso.por(new THREE.BoxGeometry(0.024, TETO - PISO + sobe, 0.024), '#ecd3a0', [a * 0.2, (TETO + PISO + sobe) / 2, b * 0.18], MADEIRA);
  for (const y of [PISO + 0.12, PISO + 0.17]) { for (const s of [1, -1]) piso.por(new THREE.BoxGeometry(0.42, 0.016, 0.016), y > PISO + 0.15 ? '#d7263d' : '#ecd3a0', [0, y, s * 0.185], MADEIRA); for (const s of [1, -1]) piso.por(new THREE.BoxGeometry(0.016, 0.016, 0.37), y > PISO + 0.15 ? '#d7263d' : '#ecd3a0', [s * 0.205, y, 0], MADEIRA); }
  // escada de barbante e palito
  for (const s of [1, -1]) piso.por(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), '#fff4dd', entre([s * 0.075, 0, 0.42], [s * 0.065, PISO, 0.215]), PANO);
  for (let i = 0; i < 7; i++) { const u = (i + 0.7) / 7.4; piso.por(new THREE.BoxGeometry(0.17, 0.016, 0.022), '#e6c48f', [0, PISO * u, 0.42 - 0.205 * u], MADEIRA); }
  copo(teto, cor, TETO + sobe);
  const l: Pedaco[] = [{ cola: pernas, cai: 0.36 }, { cola: piso, cai: 0.66, torto: { rz: 0.07, x: 0.03 } }, { cola: teto, cai: 0.96, torto: { x: 0.16, y: -0.12, rz: -0.34 } }];
  if (nivel >= 2) {
    // bandeira com um olho, presa no telhado, e uma lanterna pendurada
    palito(teto, 0, TETO + sobe + 0.2, 0, 0.34, '#e6c48f', { larg: 0.022, esp: 0.022 }); teto.por(new THREE.SphereGeometry(0.026, 12, 9), '#ffc629', [0, TETO + sobe + 0.55, 0], ACO);
    const g = new THREE.BoxGeometry(0.24, 0.14, 0.008, 8, 8, 1), q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + 0.02 * Math.sin((q.getX(i) + 0.12) * 24)); g.computeVertexNormals();
    teto.por(g, (_x, y) => (Math.abs(y - TETO - sobe - 0.45) > 0.052 ? cor : '#fff8e7'), [0.13, TETO + sobe + 0.45, 0], PANO); for (const [r, k, z] of [[0.046, '#2f62d9', 0.03], [0.022, '#1b2747', 0.034]] as const) teto.por(new THREE.CircleGeometry(r, 16), k, [0.12, TETO + sobe + 0.45, z], PANO);
    piso.por(new THREE.CylinderGeometry(0.02, 0.05, 0.05, 14, 1, true), '#f6b73c', [-0.29, PISO + 0.06, 0.18], ACO).por(new THREE.SphereGeometry(0.036, 12, 9), '#fff0a8', [-0.29, PISO + 0.02, 0.18], [0, 0.15]).por(new THREE.BoxGeometry(0.12, 0.016, 0.016), '#ecd3a0', [-0.25, PISO + 0.095, 0.18], MADEIRA);
  }
  if (nivel >= 3) {
    // binóculo de dois carretéis e um alto-falante de funil
    const c = new Cola(); for (const s of [1, -1]) { c.por(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16), '#2f62d9', encaixe(s * 0.056, PISO + 0.2, 0.25, Math.PI / 2), PANO); for (const z of [0.18, 0.325]) c.por(new THREE.CylinderGeometry(0.062, 0.062, 0.022, 16), '#dfae6e', encaixe(s * 0.056, PISO + 0.2, z, Math.PI / 2), MADEIRA); c.por(new THREE.CircleGeometry(0.044, 16), '#bfeaff', [s * 0.056, PISO + 0.2, 0.3375], [0, 0.1]); }
    c.por(new THREE.CylinderGeometry(0.085, 0.022, 0.15, 18, 1, true), '#ff7a24', encaixe(0.31, PISO + 0.12, 0.04, 0, 0, -Math.PI / 2 + 0.2), LATA).por(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 10), '#ff7a24', encaixe(0.22, PISO + 0.14, 0.04, 0, 0, Math.PI / 2), LATA);
    botao(c, '#8fd8ff', encaixe(0, PISO - 0.09, 0.2, 0.1), 0.075);
    l.push({ cola: c, cai: 1.3, torto: { y: -0.05, rz: 0.2 } });
  }
  return l;
}

export class Torre extends DePedacos {
  private vigia: THREE.Mesh; private cabeca = grupo(0, PISO + 0.05, POSTO); private onde = 0; private gira = 0; private quanto = 9; private vento = 0;
  constructor(nivel: number, cor: number, env: THREE.Texture | null) {
    const k = CORES_DE_CASA[cor % 6];
    super('torre', nivel, `torre${nivel}${k}`, env, () => pedacos(nivel, k));
    this.vigia = malha(guardar('vigia', vigia), tintaDaCidade(env)); this.vigia.scale.setScalar(1.3); this.cabeca.add(this.vigia); this.corpo.add(this.cabeca); this.assinar();
  }
  /** O vigia viu alguma coisa naquela direção. */
  apontar(x: number, z: number): void { const o = this.raiz.position; this.gira = Math.atan2(x - o.x, z - o.z) - this.raiz.rotation.y; this.quanto = 0; }
  protected override montagem(t: number, j: Jeito): void { super.montagem(t, j); this.cabeca.visible = t > 1.1; this.cabeca.position.y = PISO + 0.05 + 0.9 * (1 - limitar((t - 1.1) / 0.22, 0, 1)) ** 2; }
  protected override viver(dt: number, j: Jeito): void {
    this.cabeca.visible = true; this.vento += dt; this.quanto += dt;
    const v = this.vento, alerta = this.quanto < 2.6; j.rz += 0.012 * Math.sin(v * 1.15) + 0.006 * Math.sin(v * 2.9); j.rx += 0.008 * Math.sin(v * 0.83);
    // de vigia: varre o quintal devagar; quando acha algo, aponta e pula
    const alvo = this.quebrada ? 0.4 * Math.sin(v * 9) : alerta ? this.gira : 1.15 * Math.sin(v * 0.42);
    this.onde += Math.atan2(Math.sin(alvo - this.onde), Math.cos(alvo - this.onde)) * (1 - Math.exp(-(alerta ? 9 : 2.5) * dt));
    this.cabeca.rotation.y = this.onde; this.cabeca.position.y = PISO + 0.05 + (alerta ? 0.1 * Math.abs(Math.sin(this.quanto * 9)) * Math.max(0, 1 - this.quanto / 1.1) : 0);
  }
  chamine(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(em.set(0, 1.6, 0)); }
  lente(em: THREE.Vector3): THREE.Vector3 { return this.cabeca.localToWorld(em.set(0.04, 0.28, 0.24)); }
}
