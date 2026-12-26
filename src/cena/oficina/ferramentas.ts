// As ferramentas da oficina, do tamanho de brinquedo: esponja, martelinho, pincel, chave de fenda e a agulha espetada no carretel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TAU, sorteio } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, type Acabamento } from '../../nucleo/pecas';

const MADEIRA: Acabamento = [0, 0.6], perfil = (l: [number, number][]) => l.map(([r, y]) => new THREE.Vector2(r, y));

/** Esponja de louça. O lado que esfrega é o de baixo. */
export function esponja(): THREE.BufferGeometry {
  const c = new Cola(), R = sorteio(14);
  c.por(new RoundedBoxGeometry(0.235, 0.085, 0.155, 4, 0.032), '#ffd23c', [0, 0.066, 0], PANO).por(new RoundedBoxGeometry(0.24, 0.036, 0.16, 3, 0.016), '#2f9a35', [0, 0.018, 0], PANO);
  // furinhos: sem eles é um tijolo
  for (let i = 0; i < 30; i++) c.por(new THREE.CircleGeometry(0.005 + 0.008 * R(), 9), '#d99a0b', encaixe((R() - 0.5) * 0.17, 0.1092, (R() - 0.5) * 0.095, -Math.PI / 2, 0, 0, 1, 0.8, 1), PANO);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; c.por(new THREE.CircleGeometry(0.005 + 0.006 * R(), 8), '#d99a0b', encaixe((R() - 0.5) * 0.18, 0.05 + 0.034 * R(), s * 0.0782, 0, s > 0 ? 0 : Math.PI, 0), PANO); }
  return c.geometria();
}
/** Martelinho de feira: cabeça de borracha com sanfona, que bate para +X, e o cabo para baixo. */
export function martelinho(): THREE.BufferGeometry {
  const c = new Cola(), deitar = encaixe(0, 0, 0, 0, 0, -Math.PI / 2);
  const cabeca = perfil([[0, -0.125], [0.066, -0.125], [0.083, -0.112], [0.086, -0.082], [0.07, -0.074], [0.083, -0.06], [0.068, -0.046], [0.083, -0.03], [0.068, -0.014], [0.082, 0], [0.068, 0.014], [0.083, 0.03], [0.068, 0.046], [0.083, 0.06], [0.07, 0.074], [0.086, 0.082], [0.083, 0.112], [0.066, 0.125], [0, 0.125]]);
  c.por(new THREE.LatheGeometry(cabeca, 28), (_x, y) => (Math.abs(y) > 0.071 ? '#e3202c' : '#ffc629'), deitar, [0, 0.4]);
  for (const s of [1, -1]) c.por(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 22), '#fff4dd', encaixe(s * 0.1265, 0, 0, 0, 0, -Math.PI / 2), TINTA);
  c.por(new THREE.LatheGeometry(perfil([[0, -0.46], [0.026, -0.455], [0.033, -0.43], [0.028, -0.3], [0.021, -0.2], [0.022, -0.06], [0.03, -0.05], [0, -0.05]]), 16), (_x, y) => (y < -0.3 ? '#2f62d9' : '#e0b078'), undefined, MADEIRA);
  return c.geometria();
}
/** Cabo e virola do pincel. A ponta das cerdas fica em y = 0. */
export function cabo(): THREE.BufferGeometry {
  return new Cola().por(new THREE.LatheGeometry(perfil([[0, 0.085], [0.029, 0.085], [0.031, 0.1], [0.028, 0.11], [0.03, 0.12], [0.026, 0.15], [0.026, 0.158]]), 20), '#cfd8e1', undefined, ACO)
    .por(new THREE.LatheGeometry(perfil([[0.024, 0.156], [0.033, 0.2], [0.03, 0.27], [0.019, 0.37], [0.0165, 0.46], [0.02, 0.485], [0.012, 0.502], [0, 0.505]]), 18), (_x, y) => (y > 0.44 ? '#fff4dd' : '#d7263d'), undefined, TINTA).geometria();
}
/** As cerdas, à parte: é nelas que a tinta aparece. */
export function cerdas(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(perfil([[0, 0], [0.011, 0.008], [0.026, 0.034], [0.032, 0.062], [0.027, 0.092], [0, 0.092]]), 24), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
}
/** Chave de fenda de cabo gordo, pendurada de ponta para baixo. */
export function chaveDeFenda(): THREE.BufferGeometry {
  const c = new Cola().por(new THREE.CylinderGeometry(0.0125, 0.0125, 0.2, 12), '#cfd8e1', [0, 0.1, 0], ACO).por(new THREE.BoxGeometry(0.034, 0.05, 0.009), '#cfd8e1', [0, 0.012, 0], ACO);
  c.por(new THREE.LatheGeometry(perfil([[0, 0.2], [0.024, 0.2], [0.031, 0.225], [0.043, 0.26], [0.045, 0.35], [0.034, 0.4], [0, 0.41]]), 18), '#ff7a24', undefined, TINTA);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.por(new THREE.CapsuleGeometry(0.0055, 0.085, 3, 6), '#1d2636', [Math.cos(a) * 0.0445, 0.306, Math.sin(a) * 0.0445], BORRACHA); }
  return c.geometria();
}
/** Carretel de linha vermelha com a agulha espetada. */
export function linhaEAgulha(): THREE.BufferGeometry {
  const c = new Cola();
  for (const y of [0.014, 0.206]) c.por(new THREE.CylinderGeometry(0.076, 0.076, 0.026, 22), '#e0b078', [0, y, 0], MADEIRA);
  c.por(new THREE.CylinderGeometry(0.056, 0.056, 0.17, 20), '#d9273a', [0, 0.11, 0], PANO);
  for (let i = 0; i < 9; i++) c.por(new THREE.TorusGeometry(0.056, 0.0085, 5, 22), i % 2 ? '#d9273a' : '#c21d31', encaixe(0, 0.037 + i * 0.0182, 0, Math.PI / 2, 0.06), PANO);
  const m = encaixe(0.052, 0.13, 0.045, 0.1, 0, -0.62);
  return c.por(new THREE.CylinderGeometry(0.0065, 0.002, 0.26, 8), '#e9f0f7', m, ACO).por(new THREE.TorusGeometry(0.0115, 0.0042, 6, 14), '#e9f0f7', m.clone().multiply(encaixe(0, 0.138, 0, 0, 0, 0, 1, 1.6, 1)), ACO).geometria();
}
/** Três potinhos de tinta, um por cima dos outros. */
export function potinhos(): THREE.BufferGeometry {
  const c = new Cola(), um = (cor: string, x: number, y: number) => {
    c.por(new THREE.CylinderGeometry(0.062, 0.057, 0.1, 22), '#fff8e7', [x, y + 0.05, 0], TINTA).por(new THREE.CylinderGeometry(0.0634, 0.0605, 0.05, 22, 1, true), cor, [x, y + 0.05, 0], TINTA);
    c.por(new THREE.CylinderGeometry(0.067, 0.067, 0.022, 22), '#cfd8e1', [x, y + 0.106, 0], ACO).por(new THREE.CylinderGeometry(0.055, 0.055, 0.006, 20), cor, [x, y + 0.118, 0], TINTA);
    // escorrido
    c.por(new THREE.CapsuleGeometry(0.0085, 0.035, 3, 8), cor, [x + 0.025, y + 0.078, 0.058], TINTA);
  };
  um('#2f7de1', -0.07, 0); um('#e3202c', 0.07, 0); um('#ffc629', 0, 0.121);
  return c.geometria();
}
