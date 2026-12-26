// A mala de quem espera casa: velha, amarrada com barbante e com a meia aparecendo.
import * as THREE from 'three';
import { Cola, PANO, encaixe, malha, verniz } from '../../nucleo/pecas';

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
