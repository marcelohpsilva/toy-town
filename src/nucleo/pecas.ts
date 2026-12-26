// Peças básicas para montar brinquedos: malhas simples, grupos e peças coladas numa malha só.
import * as THREE from 'three';
import type { Malha } from '../bonecos/snow/gerador';

export const material = (cor: THREE.ColorRepresentation, aspereza = 0.5, mais?: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: aspereza, ...mais });

export function malha(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0): THREE.Mesh {
  const a = new THREE.Mesh(g, m);
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = true;
  return a;
}

/** Caixa com desenho numa face só: a de cima (2) ou a da frente (4). Leva dois materiais, lados e desenho, em vez de seis, porque cada material é uma chamada a mais por quadro. */
export function caixaPintada(largura: number, altura: number, fundo: number, face: 2 | 4): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(largura, altura, fundo), i = [...g.getIndex()!.array], k = face * 6;
  g.setIndex([...i.slice(0, k), ...i.slice(k + 6), ...i.slice(k, k + 6)]);
  g.clearGroups(); g.addGroup(0, 30, 0); g.addGroup(30, 6, 1);
  return g;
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
  private acab: number[] = [];
  private idx: number[] = [];
  private c = new THREE.Color();
  private comAcabamento = false;

  /** `acab` só vale com o material de `verniz`: cada peça da mesma malha pode ser tinta, metal ou borracha. */
  por(g: THREE.BufferGeometry, cor: THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation), m?: THREE.Matrix4 | [number, number, number], acab?: Acabamento): this {
    if (acab) this.comAcabamento = true;
    const [metal, aspero] = acab ?? TINTA;
    const base = this.pos.length / 3, a = g.clone();
    if (m instanceof THREE.Matrix4) a.applyMatrix4(m); else if (m) a.translate(...m);
    const p = a.getAttribute('position'), n = a.getAttribute('normal'), proprias = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.c.set(typeof cor === 'function' ? cor(p.getX(i), p.getY(i), p.getZ(i)) : cor);
      if (proprias) this.c.setRGB(this.c.r * proprias.getX(i), this.c.g * proprias.getY(i), this.c.b * proprias.getZ(i));
      this.cor.push(this.c.r, this.c.g, this.c.b);
      this.acab.push(metal, aspero);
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
    if (this.comAcabamento) g.setAttribute('acab', new THREE.Float32BufferAttribute(this.acab, 2));
    g.setIndex(this.idx);
    return g;
  }
  get vazia(): boolean { return !this.idx.length; }
}

/** Quanto é metal (0 a 1) e quão áspero é (0 espelho, 1 giz). */
export type Acabamento = readonly [metal: number, aspero: number];
export const TINTA: Acabamento = [0, 0.36], ACO: Acabamento = [0.88, 0.27], BORRACHA: Acabamento = [0, 0.86], PANO: Acabamento = [0, 0.95], PAPEL: Acabamento = [0, 0.9];

/** Material único para tinta, metal e borracha na mesma malha: quem decide é o atributo `acab` de cada ponto. */
export function verniz(envMap: THREE.Texture | null, mais: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: envMap ? 1 : 0.1, ...(envMap ? { envMap, envMapIntensity: 0.42 } : {}), ...mais });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 acab; varying vec2 vAcab;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcab = acab;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAcab;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vAcab.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vAcab.x;')
      // o reflexo do metal precisa de mais força que o da tinta
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\nradiance *= mix(1.0, 2.7, vAcab.x);\n#endif');
  };
  m.customProgramCacheKey = () => 'verniz';
  return m;
}

/** Pelúcia: a borda do volume clareia, como pelo curto contra a luz, e o tecido tem uma trama miúda. */
export function pelucia(mais: THREE.MeshStandardMaterialParameters = {}, borda = 0.55, trama = 0.1): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, ...mais });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pele; varying vec3 vPele;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPele = pele * 128.0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPele;')
      // a trama some quando fica menor que um ponto da tela, para não chiar de longe
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 w = fwidth(vPele); float perto = 1.0 - smoothstep(0.55, 1.7, max(w.x, max(w.y, w.z)));\nvec3 k = vPele + 0.9 * sin(vPele.yzx * 0.37); float pelo = sin(k.x) * sin(k.y) + sin(k.y * 1.13 + 1.0) * sin(k.z) + sin(k.z * 0.91 + 2.0) * sin(k.x * 1.07);\ndiffuseColor.rgb *= 1.0 + ${trama.toFixed(2)} * pelo * perto;`)
      .replace('#include <opaque_fragment>', `float beira = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.4);\noutgoingLight += diffuseColor.rgb * beira * ${borda.toFixed(2)};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `pelucia${borda.toFixed(2)}-${trama.toFixed(2)}`;
  return m;
}
/** Prende a trama da pelúcia ao tecido em repouso. Sem isto ela escorregaria quando a peça dobra. */
export function comPele<T extends THREE.BufferGeometry>(g: T, f?: (i: number) => [number, number, number]): T {
  const p = g.getAttribute('position'), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) a.set(f ? f(i) : [p.getX(i), p.getY(i), p.getZ(i)], i * 3);
  return g.setAttribute('pele', new THREE.BufferAttribute(a, 3)) as T;
}

const CIMA = new THREE.Vector3(0, 1, 0), vetor = new THREE.Vector3();
/** Estica uma peça feita de y = 0 a y = 1 entre dois pontos. */
export function ligar(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3): void {
  vetor.subVectors(b, a);
  const l = Math.max(1e-4, vetor.length());
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(CIMA, vetor.divideScalar(l));
  m.scale.set(1, l, 1);
}

/** Placa de cantos redondos virada para +X: largura em Z, altura em Y, espessura para a frente. */
export function placa(larg: number, alt: number, raio: number, fundo: number, chanfro = Math.min(0.012, fundo * 0.4), curvas = 5): THREE.BufferGeometry {
  const s = new THREE.Shape(), w = larg / 2 - chanfro, h = alt / 2 - chanfro, r = Math.max(0.001, Math.min(raio - chanfro, w, h));
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, fundo - chanfro), bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 2, curveSegments: curvas });
  // o desenho nasce no plano XY; a frente dele passa a ser +X
  g.rotateY(Math.PI / 2);
  return g;
}

/** Matriz de posição, giro e escala, para usar com a Cola. */
export function encaixe(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
}
