// A mineradora: três lápis, um parafuso que não para quieto e uma lata de sardinha para o que sair do buraco.
import * as THREE from 'three';
import { TAU, sorteio } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { CORES_DE_CASA, DePedacos, guardar, tintaDaCidade, type Jeito, type Pedaco } from './construcao';
import { LATA, MADEIRA, canudo, engrenagem, entre, fosforo, lapis, lataAberta, palito, tampa } from './retalhos';

/** Centro do buraco, topo da torre de lápis e meio da caçamba. */
const FURO = { x: -0.17, z: -0.03 }, TOPO = 0.92, CACAMBA = { x: 0.23, z: 0.16 };
/** Altura do fundo da caçamba, para a pilha de sucata. */
export const FUNDO_DA_CACAMBA = 0.075;

function pedacos(nivel: number, cor: string): Pedaco[] {
  const R = sorteio(31), base = new Cola(), torre = new Cola(), motor = new Cola(), lata = new Cola();
  // chão revirado em volta do buraco
  base.por(new THREE.CylinderGeometry(0.15, 0.13, 0.02, 20), '#2e2016', [FURO.x, 0.012, FURO.z], PANO);
  for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU, r = 0.185 + 0.025 * R(); base.por(new THREE.DodecahedronGeometry(0.045 + 0.028 * R()), i % 3 ? '#8a5f38' : '#6f4a2a', encaixe(FURO.x + Math.cos(a) * r, 0.018, FURO.z + Math.sin(a) * r, R() * 3, R() * 3, 0, 1, 0.75, 1), PANO); }
  for (const [x, ry] of [[-0.42, 0], [0.43, 0]] as const) base.por(new THREE.BoxGeometry(0.075, 0.024, 0.66), '#d9a866', encaixe(x, 0.012, 0, 0, ry), MADEIRA);
  // três lápis amarrados no alto
  const alto = (x: number, z: number): [number, number, number] => [FURO.x + x, TOPO, FURO.z + z];
  lapis(torre, [-0.42, 0.02, 0.24], alto(0.05, -0.02), '#ffc629', 0.03); lapis(torre, [0.1, 0.02, 0.24], alto(-0.05, -0.02), '#e3202c', 0.03); lapis(torre, [-0.17, 0.02, -0.34], alto(0, 0.05), '#2f7de1', 0.03);
  for (let i = 0; i < 4; i++) torre.por(new THREE.TorusGeometry(0.062, 0.011, 6, 18), '#fff4dd', encaixe(FURO.x, TOPO - 0.115 + i * 0.019, FURO.z, Math.PI / 2 + 0.12 * (i % 2 ? 1 : -1)), PANO);
  fosforo(torre, [-0.36, 0.3, 0.17], [0.06, 0.33, 0.17]);
  // o motor é um apontador de ferro com uma pilha nas costas
  motor.por(new THREE.BoxGeometry(0.24, 0.17, 0.17), '#b9c6d2', [0.24, 0.1, -0.2], ACO).por(new THREE.BoxGeometry(0.19, 0.02, 0.1), '#e8eef3', encaixe(0.24, 0.19, -0.2, 0.18), ACO).por(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 10), '#5a6675', [0.27, 0.205, -0.195], ACO).por(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), '#2e3644', encaixe(0.24, 0.1, -0.112, Math.PI / 2), PANO);
  motor.por(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 16), '#1d2636', encaixe(0.21, 0.255, -0.22, 0, 0, Math.PI / 2), TINTA).por(new THREE.CylinderGeometry(0.0508, 0.0508, 0.075, 16), '#d9864a', encaixe(0.325, 0.255, -0.22, 0, 0, Math.PI / 2), ACO).por(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10), '#cfd8e1', encaixe(0.372, 0.255, -0.22, 0, 0, Math.PI / 2), ACO);
  // calha de régua até a lata de sardinha
  const calha = entre([-0.07, 0.33, 0.05], [0.13, 0.17, 0.15], 0.35, 0.1, 0.014); lata.por(new THREE.BoxGeometry(1, 1, 1), '#ffd23c', calha, TINTA);
  for (let i = 0; i < 6; i++) { const u = i / 5; lata.por(new THREE.BoxGeometry(0.03, 0.006, 0.006), '#2b3142', [-0.075 + 0.2 * u + 0.02, 0.343 - 0.16 * u, 0.06 + 0.1 * u], PANO); }
  lataAberta(lata, 0.4, 0.28, 0.13, cor, encaixe(CACAMBA.x, 0.06, CACAMBA.z));
  for (const x of [-0.12, 0.12]) for (const z of [-0.09, 0.09]) lata.por(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 14), '#e3202c', encaixe(CACAMBA.x + x, 0.034, CACAMBA.z + z * 1.35, Math.PI / 2), TINTA).por(new THREE.CylinderGeometry(0.013, 0.013, 0.034, 8), '#fff4dd', encaixe(CACAMBA.x + x, 0.034, CACAMBA.z + z * 1.35, Math.PI / 2), TINTA);
  const l: Pedaco[] = [{ cola: base, cai: 0.34 }, { cola: torre, cai: 0.56, torto: { rz: 0.16, x: -0.04 } }, { cola: motor, cai: 0.8, torto: { y: -0.01, rz: -0.1 } }, { cola: lata, cai: 1.02, torto: { rz: -0.12, x: 0.03 } }];
  if (nivel >= 2) {
    // chaminé de lata e faixa de perigo
    const c = new Cola(); canudo(c, [0.4, 0.02, -0.2], [0.4, 0.56, -0.2], 0.042, ['#e3202c', '#fff4dd'], 6); c.por(new THREE.CylinderGeometry(0.058, 0.044, 0.05, 14), '#5a6675', [0.4, 0.58, -0.2], LATA);
    palito(c, -0.44, 0, 0.28, 0.24, '#e6c48f', { larg: 0.04 }); palito(c, 0.02, 0, 0.36, 0.24, '#e6c48f', { larg: 0.04 }); for (let i = 0; i < 8; i++) c.por(new THREE.BoxGeometry(0.06, 0.055, 0.014), i % 2 ? '#1b2747' : '#ffd23c', encaixe(-0.42 + i * 0.058, 0.19, 0.29 + i * 0.0105, 0, -0.18, 0), TINTA);
    l.push({ cola: c, cai: 1.18, torto: { rz: 0.1 } });
  }
  if (nivel >= 3) {
    // farol no alto, bandeira e um segundo motor
    const c = new Cola(); tampa(c, '#ffc629', encaixe(FURO.x, TOPO + 0.02, FURO.z, 0, 0, 0, 1.15)); c.por(new THREE.CylinderGeometry(0.052, 0.03, 0.06, 16), '#5a6675', encaixe(FURO.x, TOPO + 0.08, FURO.z + 0.04, Math.PI / 2 - 0.35), LATA).por(new THREE.CircleGeometry(0.044, 16), '#fff6b8', encaixe(FURO.x, TOPO + 0.09, FURO.z + 0.072, 0.35), [0, 0.15]);
    c.por(new THREE.BoxGeometry(0.17, 0.12, 0.12), '#2f9a35', [0.3, 0.355, -0.22], LATA).por(new THREE.BoxGeometry(0.176, 0.03, 0.126), '#ffd23c', [0.3, 0.355, -0.22], TINTA); canudo(c, [0.25, 0.4, -0.22], [0.25, 0.62, -0.22], 0.02, ['#5a6675', '#aab6c2'], 4);
    l.push({ cola: c, cai: 1.3, torto: { rz: 0.16, y: -0.04, x: -0.06 } });
  }
  return l;
}
/** Parafuso de rosca, em pé, com a ponta em zero. */
function broca(r: number): THREE.BufferGeometry {
  const c = new Cola().por(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.42, 12), '#9fb0bf', [0, 0.31, 0], ACO).por(new THREE.ConeGeometry(r * 0.72, 0.11, 12), '#9fb0bf', encaixe(0, 0.05, 0, Math.PI), ACO).por(new THREE.CylinderGeometry(r * 1.9, r * 1.9, 0.05, 6), '#dfe7ee', [0, 0.545, 0], ACO).por(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.2, 8), '#5a6675', [0, 0.66, 0], ACO);
  for (let i = 0; i < 8; i++) c.por(new THREE.TorusGeometry(r * 0.86, r * 0.26, 5, 14), '#dfe7ee', encaixe(0, 0.1 + i * 0.052, 0, Math.PI / 2 + 0.24), ACO);
  return c.geometria();
}

export class Mineradora extends DePedacos {
  private broca: THREE.Mesh; private rodas: THREE.Mesh[]; private maquinas = grupo(); private gira = 0;
  /** De 0 (parada, caçamba cheia) a 1 (cavando). */
  forca = 1; private ritmo = 1;
  constructor(nivel: number, cor: number, env: THREE.Texture | null) {
    const k = CORES_DE_CASA[cor % 6], m = tintaDaCidade(env);
    super('mineradora', nivel, `mineradora${nivel}${k}`, env, () => pedacos(nivel, k));
    this.broca = malha(guardar(`broca${nivel > 2}`, () => broca(nivel > 2 ? 0.058 : 0.046)), m, FURO.x, 0, FURO.z);
    this.rodas = [malha(guardar('roda1', () => engrenagem('#ffc629', 0.12, 11).geometria()), m, 0.24, 0.1, -0.09), ...(nivel > 1 ? [malha(guardar('roda2', () => engrenagem('#e3202c', 0.082, 8).geometria()), m, 0.24 + 0.17, 0.2, -0.085)] : [])];
    this.maquinas.add(this.broca, ...this.rodas); this.corpo.add(this.maquinas); this.assinar();
  }
  protected override montagem(t: number, j: Jeito): void { super.montagem(t, j); this.maquinas.visible = t > 1.05; this.girar(0.016, t > 1.2 ? 1.6 : 0); }
  protected override viver(dt: number, j: Jeito): void {
    this.maquinas.visible = true;
    this.ritmo += ((this.quebrada ? 0.35 : this.forca) - this.ritmo) * (1 - Math.exp(-3 * dt));
    this.girar(dt, this.ritmo);
    // o chão treme junto, e a quebrada engasga
    const s = this.gira * 9; j.sy *= 1 + 0.012 * this.ritmo * Math.sin(s); j.rz += 0.006 * this.ritmo * Math.sin(s * 0.5) + (this.quebrada ? 0.05 * Math.max(0, Math.sin(this.gira * 2.2)) ** 6 : 0);
  }
  private girar(dt: number, forca: number): void {
    this.gira += dt * forca; const g = this.gira;
    this.broca.rotation.y = -g * 13; this.broca.position.y = 0.02 + 0.085 * (0.5 + 0.5 * Math.sin(g * 4.4));
    this.rodas[0].rotation.z = g * 3.2; if (this.rodas[1]) this.rodas[1].rotation.z = -g * 4.4;
  }
  /** O instante em que a broca bate no fundo: a cena usa para a poeira e para o tuc. */
  get bate(): number { return Math.floor((this.gira * 4.4 + Math.PI / 2) / TAU); }
  /** Onde a pilha de sucata assenta, e de onde sai a poeira. */
  cacamba(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(em.set(CACAMBA.x, FUNDO_DA_CACAMBA, CACAMBA.z)); }
  furo(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(em.set(FURO.x, 0.06, FURO.z + 0.1)); }
  chamine(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(this.nivel > 1 ? em.set(0.4, 0.66, -0.2) : em.set(0.24, 0.34, -0.2)); }
}
