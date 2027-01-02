// A versão de longe: qualquer modelo vira uma malha só, com menos pontos e a cor já pintada em cada um. É ela que enche os bairros que não estão na tela.
import * as THREE from 'three';

/** Todo mundo que é visto de longe usa este material: sem brilho, sem reflexo e sem textura. */
export const deLonge = new THREE.MeshLambertMaterial({ vertexColors: true });

const A = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), B = new THREE.Color(), NM = new THREE.Matrix3(), M = new THREE.Matrix4();
/** As cores de um desenho, para quem só tem um ponto de cor por canto. */
const lidas = new WeakMap<object, { d: Uint8ClampedArray; w: number; h: number } | null>();
function ler(t: THREE.Texture): { d: Uint8ClampedArray; w: number; h: number } | null {
  const im = t.image as HTMLCanvasElement | undefined; if (!im || !('getContext' in im)) return null;
  let q = lidas.get(im);
  if (q === undefined) { const k = Math.min(1, 128 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, c.width, c.height); q = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; lidas.set(im, q); }
  return q;
}
/** A mesma conta de nucleo/tinta.ts, feita uma vez só: troca a cor original do pedaço pela de quem mora aqui. */
function tingir(c: THREE.Color, base: THREE.Color, tinta: THREE.Vector4): void {
  const f = Math.max(c.r, c.g, c.b, 1e-4), b = Math.max(base.r, base.g, base.b, 1e-4), longe = Math.hypot(c.r / f - base.r / b, c.g / f - base.g / b, c.b / f - base.b / b), u = Math.min(1, Math.max(0, (longe - 0.3) / 0.22)), igual = (1 - u * u * (3 - 2 * u)) * tinta.w, luz = Math.min(1.25, f / b);
  c.setRGB(c.r + (tinta.x * luz - c.r) * igual, c.g + (tinta.y * luz - c.g) * igual, c.b + (tinta.z * luz - c.b) * igual);
}

interface Massa { pos: number[]; nor: number[]; cor: number[]; idx: number[] }
/** Junta pontos vizinhos da mesma cor num só. `passo` é o tamanho da grade; zero não mexe. */
function afinar(m: Massa, passo: number): Massa {
  if (!passo) return m;
  const cai = new Map<string, number>(), para = new Int32Array(m.pos.length / 3), r: Massa = { pos: [], nor: [], cor: [], idx: [] }, n: number[] = [];
  for (let i = 0; i < para.length; i++) {
    const j = i * 3, k = `${Math.round(m.pos[j] / passo)},${Math.round(m.pos[j + 1] / passo)},${Math.round(m.pos[j + 2] / passo)},${Math.round(m.cor[j] * 5)}${Math.round(m.cor[j + 1] * 5)}${Math.round(m.cor[j + 2] * 5)}`;
    let q = cai.get(k); if (q === undefined) { cai.set(k, (q = n.length)); n.push(0); for (const a of [r.pos, r.nor, r.cor]) a.push(0, 0, 0); }
    para[i] = q; n[q]++; for (let e = 0; e < 3; e++) { r.pos[q * 3 + e] += m.pos[j + e]; r.nor[q * 3 + e] += m.nor[j + e]; r.cor[q * 3 + e] += m.cor[j + e]; }
  }
  n.forEach((v, q) => { for (let e = 0; e < 3; e++) { r.pos[q * 3 + e] /= v; r.cor[q * 3 + e] /= v; } const l = Math.hypot(r.nor[q * 3], r.nor[q * 3 + 1], r.nor[q * 3 + 2]) || 1; for (let e = 0; e < 3; e++) r.nor[q * 3 + e] /= l; });
  for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [para[m.idx[i]], para[m.idx[i + 1]], para[m.idx[i + 2]]]; if (a !== b && b !== c && a !== c) r.idx.push(a, b, c); }
  return r;
}
const pronta = (m: Massa): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(m.cor, 3)); g.setIndex(m.idx); return g; };

/** Tira o retrato de um modelo na pose em que está. As medidas saem no espaço do próprio modelo. */
export function assar(raiz: THREE.Object3D, passo = 0): THREE.BufferGeometry {
  raiz.updateMatrixWorld(true);
  const volta = raiz.matrixWorld.clone().invert(), m: Massa = { pos: [], nor: [], cor: [], idx: [] };
  const visitar = (o: THREE.Object3D): void => {
    if (!o.visible && o !== raiz) return;
    for (const f of o.children) visitar(f);
    const k = o as THREE.Mesh; if (!k.isMesh || (k as THREE.InstancedMesh).isInstancedMesh) return;
    const todos = Array.isArray(k.material) ? k.material : [k.material]; if (todos.every((x) => !x.visible)) return;
    const g = k.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), cores = g.getAttribute('color'), uv = g.getAttribute('uv'), base = m.pos.length / 3; if (!p || !n) return;
    M.multiplyMatrices(volta, k.matrixWorld); NM.getNormalMatrix(M);
    const tinta = k.userData.tinta as THREE.Vector4 | null | undefined, cb = k.userData.base as string | null | undefined; if (cb) B.set(cb);
    const ix = g.getIndex(), de = g.drawRange.start, ate = Math.min(ix ? ix.count : p.count, de + g.drawRange.count), dono = new Uint8Array(p.count);
    if (Array.isArray(k.material)) for (const q of g.groups) for (let i = q.start; i < q.start + q.count; i++) dono[ix ? ix.getX(i) : i] = q.materialIndex ?? 0;
    for (let i = 0; i < p.count; i++) {
      const mat = todos[dono[i]] as THREE.MeshStandardMaterial; C.copy(mat.color ?? C.set('#fff'));
      if (mat.vertexColors && cores) { C.r *= cores.getX(i); C.g *= cores.getY(i); C.b *= cores.getZ(i); }
      const t = mat.map && uv ? ler(mat.map) : null;
      if (t) { const x = Math.min(t.w - 1, Math.max(0, Math.floor((((uv.getX(i) % 1) + 1) % 1) * t.w))), y = Math.min(t.h - 1, Math.max(0, Math.floor((1 - uv.getY(i)) * t.h))), j = (y * t.w + x) * 4; if (t.d[j + 3] > 40) { B.setRGB(t.d[j] / 255, t.d[j + 1] / 255, t.d[j + 2] / 255, THREE.SRGBColorSpace); C.multiply(B); if (cb) B.set(cb); } }
      if (tinta && cb) tingir(C, B, tinta);
      A.fromBufferAttribute(p, i).applyMatrix4(M); N.fromBufferAttribute(n, i).applyMatrix3(NM).normalize();
      m.pos.push(A.x, A.y, A.z); m.nor.push(N.x, N.y, N.z); m.cor.push(C.r, C.g, C.b);
    }
    for (let i = de; i < ate; i++) m.idx.push(base + (ix ? ix.getX(i) : i));
  };
  visitar(raiz);
  return pronta(afinar(m, passo));
}

/** Cola retratos prontos numa malha só, cada um no lugar dele. */
export function juntar(l: readonly { g: THREE.BufferGeometry; em: THREE.Matrix4 }[]): THREE.BufferGeometry {
  let v = 0, t = 0; for (const { g } of l) { v += g.getAttribute('position').count; t += g.getIndex()!.count; }
  const pos = new Float32Array(v * 3), nor = new Float32Array(v * 3), cor = new Float32Array(v * 3), idx = new Uint32Array(t); let a = 0, b = 0;
  for (const { g, em } of l) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.getIndex()!; NM.getNormalMatrix(em); cor.set(g.getAttribute('color').array as Float32Array, a * 3);
    for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(em).toArray(pos, (a + i) * 3); N.fromBufferAttribute(n, i).applyMatrix3(NM).normalize().toArray(nor, (a + i) * 3); }
    for (let i = 0; i < ix.count; i++) idx[b + i] = ix.getX(i) + a; a += p.count; b += ix.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
