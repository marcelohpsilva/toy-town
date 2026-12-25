// Objetos que aparecem com a Bolinhas: robô de brinquedo, casinha, petisco, cocô e o balão "AU!".
// Mesmas formas e cores da arte aprovada. As peças fixas foram coladas para pesar menos.
import * as THREE from 'three';
import { Cola, encaixe, grupo, malha, material } from '../../nucleo/pecas';

const pintado = material(0xffffff, 0.4, { vertexColors: true });
const bloco = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

export interface Robozinho extends THREE.Group { espernear: (t: number, k?: number) => void }

export function robozinho(cor: THREE.ColorRepresentation = 0x2f7de1): Robozinho {
  const corpo = new Cola()
    .por(bloco(0.15, 0.19, 0.18), cor, [0, 0.04, 0])
    .por(bloco(0.13, 0.12, 0.15), 0xc9d2da, [0, 0.21, 0])
    .por(bloco(0.02, 0.035, 0.035), 0x1b1b1f, [0.068, 0.22, 0.035])
    .por(bloco(0.02, 0.035, 0.035), 0x1b1b1f, [0.068, 0.22, -0.035])
    .por(bloco(0.02, 0.02, 0.07), 0xd9263a, [0.068, 0.175, 0])
    .por(bloco(0.05, 0.06, 0.06), 0xffc21a, [0.075, 0.05, 0]);
  const g = grupo(0, 0, 0, malha(corpo.geometria(), pintado)) as unknown as Robozinho;
  const membro = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const m = grupo(x, y, z, malha(geo, pintado));
    g.add(m);
    return m;
  };
  const braco = new Cola().por(bloco(0.05, 0.15, 0.045), 0xffc21a, [0, -0.06, 0]).geometria();
  const perna = new Cola().por(bloco(0.065, 0.13, 0.06), 0x55606b, [0, -0.06, 0]).geometria();
  const bracos = [1, -1].map((s) => membro(braco, 0, 0.1, s * 0.115));
  const pernas = [0.05, -0.05].map((z) => membro(perna, 0, -0.05, z));
  g.espernear = (t, k = 1) => {
    bracos.forEach((a, i) => {
      a.rotation.x = (i ? 1 : -1) * (0.3 + k * (1.9 + 0.7 * Math.sin(t * 19 + i * 2)));
      a.rotation.z = k * 0.6 * Math.cos(t * 17 + i);
    });
    pernas.forEach((a, i) => (a.rotation.z = k * 0.9 * Math.sin(t * 21 + i * Math.PI)));
  };
  g.espernear(0, 0);
  return g;
}

export function geometriaDaCasa(parede: THREE.ColorRepresentation = 0xffc21a, telhado: THREE.ColorRepresentation = 0xd9263a): THREE.BufferGeometry {
  return new Cola()
    .por(bloco(0.32, 0.25, 0.32), parede, [0, 0.125, 0])
    .por(new THREE.CylinderGeometry(0.001, 0.27, 0.19, 4).toNonIndexed(), telhado, encaixe(0, 0.345, 0, 0, Math.PI / 4, 0))
    .por(bloco(0.08, 0.15, 0.02), 0x7a4a24, [-0.05, 0.075, 0.162])
    .por(bloco(0.075, 0.075, 0.02), 0xbfe6ff, [0.085, 0.15, 0.162])
    .por(bloco(0.02, 0.08, 0.08), 0xbfe6ff, [0.162, 0.14, 0])
    .por(bloco(0.05, 0.13, 0.05), 0xf4f0e6, [0.09, 0.37, 0.03])
    .geometria();
}

export const casinha = (parede?: THREE.ColorRepresentation, telhado?: THREE.ColorRepresentation) =>
  grupo(0, 0, 0, malha(geometriaDaCasa(parede, telhado), pintado));

export function petisco(): THREE.Group {
  const c = new Cola().por(new THREE.CapsuleGeometry(0.045, 0.17, 4, 10), 0xc9853f, encaixe(0, 0, 0, Math.PI / 2));
  for (const z of [0.11, -0.11]) for (const x of [0.045, -0.045]) c.por(new THREE.SphereGeometry(0.06, 14, 10), 0xc9853f, [x, 0, z]);
  return grupo(0, 0, 0, malha(c.geometria(), material(0xffffff, 0.8, { vertexColors: true })));
}

export function coco(): THREE.Group {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 90; i++) {
    const u = i / 90, r = 0.15 * (1 - u) ** 0.75, a = u * 6.28 * 3.1;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.055 + u * 0.24, Math.sin(a) * r));
  }
  const curva = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curva, 110, 0.058, 10);
  const p = g.getAttribute('position'), q = new THREE.Vector3();
  for (let i = 0; i <= 110; i++) {
    const k = i > 88 ? 1 - ((i - 88) / 22) ** 1.6 : 1;
    curva.getPointAt(i / 110, q);
    for (let j = 0; j <= 10; j++) {
      const n = i * 11 + j;
      p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k);
    }
  }
  g.computeVertexNormals();
  return grupo(0, 0, 0, malha(g, material(0x6b3f1d, 0.28)));
}

/** Balão com texto grande de brinquedo, para a piada funcionar sem som. */
export function balao(texto: string, cor = '#ffd21f', contorno = '#1d2a4a'): THREE.Sprite {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  const fonte = '900 118px "Lilita One","Arial Black",sans-serif';
  x.font = fonte;
  c.width = Math.ceil(Math.max(256, x.measureText(texto).width + 40));
  c.height = 160;
  x.font = fonte;
  x.textAlign = 'center';
  x.lineJoin = 'round';
  x.lineWidth = 26;
  x.strokeStyle = contorno;
  x.strokeText(texto, c.width / 2, 118);
  x.fillStyle = cor;
  x.fillText(texto, c.width / 2, 118);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  s.userData.proporcao = c.width / c.height;
  s.visible = false;
  return s;
}
