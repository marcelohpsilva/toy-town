// Peças básicas para montar brinquedos: malhas simples, grupos e peças coladas numa malha só.
import * as THREE from 'three';
import type { Malha } from '../bonecos/bolinhas/gerador';

export const material = (cor: THREE.ColorRepresentation, aspereza = 0.5, mais?: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: aspereza, ...mais });

export function malha(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const a = new THREE.Mesh(g, m);
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = true;
  return a;
}

export function grupo(x = 0, y = 0, z = 0, ...filhos: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (filhos.length) g.add(...filhos);
  return g;
}

/** Leva uma malha gerada em código puro para o Three.js. */
export function paraGeometria(m: Malha): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m.cor, 3));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  return g;
}

/**
 * Cola várias peças coloridas numa malha só. O iPhone sofre mais com o número de peças
 * enviadas por quadro do que com o número de triângulos.
 */
export class Cola {
  private pos: number[] = [];
  private nor: number[] = [];
  private cor: number[] = [];
  private idx: number[] = [];
  private c = new THREE.Color();

  por(g: THREE.BufferGeometry, cor: THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation), m?: THREE.Matrix4 | [number, number, number]): this {
    const base = this.pos.length / 3, a = g.clone();
    if (m instanceof THREE.Matrix4) a.applyMatrix4(m); else if (m) a.translate(...m);
    const p = a.getAttribute('position'), n = a.getAttribute('normal'), proprias = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.c.set(typeof cor === 'function' ? cor(p.getX(i), p.getY(i), p.getZ(i)) : cor);
      if (proprias) this.c.setRGB(this.c.r * proprias.getX(i), this.c.g * proprias.getY(i), this.c.b * proprias.getZ(i));
      this.cor.push(this.c.r, this.c.g, this.c.b);
    }
    const ix = a.getIndex();
    if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(base + ix.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    a.dispose();
    return this;
  }

  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.cor, 3));
    g.setIndex(this.idx);
    return g;
  }
}

/** Matriz de posição, giro e escala, para usar com a Cola. */
export function encaixe(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
}
