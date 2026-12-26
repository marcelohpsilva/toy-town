// A mala de quem espera casa: velha, amarrada com barbante e com a meia aparecendo. Em cima dela, o cartaz de quem não achou lote.
import * as THREE from 'three';
import { TRACO, desenharFigura } from '../../nucleo/figuras';
import { sorteio } from '../../nucleo/matematica';
import { giz, papelao } from '../../nucleo/papelao';
import { Cola, PANO, caixaPintada, encaixe, malha, material, verniz } from '../../nucleo/pecas';

const CORES = ['#b5622f', '#2f7d6b', '#8a4be0', '#c23b4a', '#2f62d9'];
const prontas: THREE.BufferGeometry[] = [];
let tinta: THREE.Material | null = null;
export function mala(n: number): THREE.Mesh {
  const i = n % CORES.length;
  if (!prontas[i]) {
    const c = new Cola(), cor = CORES[i];
    c.por(new THREE.BoxGeometry(0.075, 0.145, 0.2), cor, [0, 0.078, 0], [0, 0.55]);
    for (const z of [-0.055, 0.055]) c.por(new THREE.BoxGeometry(0.081, 0.151, 0.017), '#f0d3a0', [0, 0.078, z], PANO);
    c.por(new THREE.BoxGeometry(0.079, 0.012, 0.206), '#3a2418', [0, 0.105, 0], PANO).por(new THREE.TorusGeometry(0.032, 0.009, 6, 14, Math.PI), '#3a2418', encaixe(0, 0.15, 0, 0, Math.PI / 2), PANO);
    for (const y of [0.012, 0.144]) for (const z of [-0.093, 0.093]) c.por(new THREE.BoxGeometry(0.084, 0.026, 0.026), '#ffc629', [0, y, z], [0.8, 0.3]);
    c.por(new THREE.BoxGeometry(0.03, 0.05, 0.03), '#e3202c', encaixe(0.022, 0.1, 0.112, 0.7), PANO).por(new THREE.BoxGeometry(0.031, 0.016, 0.031), '#ffffff', encaixe(0.022, 0.1, 0.112, 0.7), PANO);
    c.por(new THREE.CircleGeometry(0.03, 14), '#fff4dd', encaixe(0.0415, 0.06, 0, 0, Math.PI / 2), PANO).por(new THREE.CircleGeometry(0.018, 5), '#d7263d', encaixe(0.0425, 0.06, 0, 0, Math.PI / 2), PANO);
    prontas[i] = c.geometria();
  }
  tinta ??= verniz(null);
  const m = malha(prontas[i], tinta); m.raycast = () => {};
  return m;
}

let papel: { g: THREE.BufferGeometry; m: THREE.Material[] } | null = null;
/** Cartaz de papelão com uma casinha a giz, em pé sobre a mala. Diz o que falta sem um balão que taparia a fila da oficina, logo atrás. */
export function cartazDeCasa(): THREE.Mesh {
  papel ??= {
    g: caixaPintada(0.31, 0.27, 0.014, 4).rotateX(-0.3).rotateY(Math.PI / 2),
    m: [material('#a87843', 1), material(0xffffff, 0.95, { map: papelao(0.62, 0.54, (x, w, h) => { giz(x, TRACO, 9, [[14, 14], [w - 14, 12], [w - 12, h - 14], [12, h - 12], [14, 14]], sorteio(8)); desenharFigura(x, 'casa', w / 2, h / 2, h * 0.74); }, 8, 300) })],
  };
  const m = malha(papel.g, papel.m, 0, 0.28, 0); m.raycast = () => {};
  return m;
}
