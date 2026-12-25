// Peças do urso de pelúcia: corpo de meia recheada, costuras à mostra, um remendo xadrez e touca de dormir.
// Medidas em palmos. A frente é +X. `leve` monta tudo com menos triângulos, para a multidão.
import * as THREE from 'three';
import { TAU, limitar, sorteio, suave } from '../../nucleo/matematica';
import { formaEstrela, tela } from '../../nucleo/desenho';
import { Cola, comPele, encaixe, grupo, malha } from '../../nucleo/pecas';

export const CORES_URSO = {
  pelo: '#c08146', peloEscuro: '#9a602f', creme: '#f8e6c2', linha: '#5b3320', nariz: '#43241a', touca: '#3c68d6', estrela: '#ffd45a', felpa: '#fffaf0', rosa: '#e98f86', boca: '#6d1426',
};
const C = CORES_URSO;
type Mat = THREE.Material;
export const marcar = <T extends THREE.Object3D>(o: T, parte: string): T => { o.traverse((x) => (x.userData.parte ??= parte)); return o; };
export const bola = (rx: number, ry: number, rz: number, leve = false, n = 30): THREE.BufferGeometry => {
  const g = new THREE.SphereGeometry(1, leve ? 12 : n, leve ? 8 : Math.round(n * 0.7)), p = g.getAttribute('position'), q = g.getAttribute('normal'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(q.getX(i) / rx, q.getY(i) / ry, q.getZ(i) / rz).normalize(); p.setXYZ(i, p.getX(i) * rx, p.getY(i) * ry, p.getZ(i) * rz); q.setXYZ(i, v.x, v.y, v.z); }
  return g;
};

// ---------- superfícies ----------
/** Um volume mole descrito por direção: dá para costurar coisas em cima dele. */
export type Volume = (d: THREE.Vector3) => number;
const PERFIL: [number, number][] = [[-0.33, 0.0], [-0.31, 0.16], [-0.24, 0.3], [-0.12, 0.405], [0.02, 0.44], [0.16, 0.415], [0.28, 0.345], [0.38, 0.27], [0.45, 0.2], [0.5, 0.0]];
/** Barriga em pera: o meio fica em y = 0. */
export const barriga: Volume = (d) => {
  // caminha pelo raio até sair do perfil
  let a = 0.1, b = 0.7;
  const dentro = (r: number) => {
    const y = d.y * r, x = d.x * r - 0.05 * Math.exp(-(((y + 0.03) / 0.2) ** 2)) * suave(d.x), q = Math.hypot(x / 0.9, d.z * r);
    if (y <= PERFIL[0][0] || y >= PERFIL[PERFIL.length - 1][0]) return false;
    let i = 1; while (PERFIL[i][0] < y) i++;
    const [y0, r0] = PERFIL[i - 1], [y1, r1] = PERFIL[i], u = (y - y0) / (y1 - y0);
    return q < r0 + (r1 - r0) * (i === 1 ? Math.sqrt(u) : i === PERFIL.length - 1 ? 1 - (1 - Math.sqrt(1 - u)) : u);
  };
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (dentro(m)) a = m; else b = m; }
  return a;
};
export const cabecao: Volume = (d) => {
  const e = 1 / Math.sqrt((d.x / 0.4) ** 2 + (d.y / 0.375) ** 2 + (d.z / 0.465) ** 2), bochecha = Math.exp(-(((Math.abs(d.z) - 0.66) / 0.34) ** 2) - ((d.y + 0.3) / 0.4) ** 2) * suave((d.x + 0.4) / 0.8);
  return e * (1 + 0.055 * bochecha - 0.03 * suave((d.y - 0.55) / 0.4));
};
/** Malha fechada de um volume, com normais tiradas da própria forma. */
export function recheio(f: Volume, leve: boolean, n = 46): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, leve ? 16 : n, leve ? 11 : Math.round(n * 0.7)), p = g.getAttribute('position'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); v.multiplyScalar(f(v)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  const nr = g.getAttribute('normal'), W = (g as THREE.SphereGeometry).parameters.widthSegments, H = (g as THREE.SphereGeometry).parameters.heightSegments;
  for (let i = 0; i <= H; i++) { const a = i * (W + 1), b = a + W; v.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const dirDe = (lon: number, lat: number, em: THREE.Vector3): THREE.Vector3 => em.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
/** Retalho costurado sobre o volume: `borda(a)` dá o tamanho em cada ângulo. */
export function retalho(f: Volume, lon: number, lat: number, borda: (a: number) => [number, number], alto = 0.014, aneis = 7, lados = 40): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i <= aneis; i++) for (let j = 0; j <= lados; j++) {
    const u = i / aneis, [bx, by] = borda((j / lados) * TAU);
    dirDe(lon + bx * u, lat + by * u, v);
    // a beirada mergulha no tecido
    v.multiplyScalar(f(v) + alto * (1 - Math.max(0, (u - 0.8) / 0.2) ** 2 * 1.35));
    pos.push(v.x, v.y, v.z); uv.push(0.5 + bx * u, 0.5 + by * u);
  }
  for (let i = 0; i < aneis; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // vira para fora, qualquer que seja o sentido do contorno
  g.computeVertexNormals();
  const n = g.getAttribute('normal'); v.fromBufferAttribute(n, 2 * (lados + 1) + 1);
  if (v.dot(dirDe(lon, lat, new THREE.Vector3())) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
/** Pontos de linha seguindo uma curva em cima do volume. `cruz` faz os pontos atravessarem a emenda. */
export function pontosDeLinha(c: Cola, f: Volume, caminho: (u: number) => [number, number], n: number, { cruz = true, comp = 0.052, grosso = 0.0085, alto = 0.006, cor = C.linha } = {}): void {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), nr = new THREE.Vector3(), M = new THREE.Matrix4(), g = new THREE.CapsuleGeometry(grosso, comp, 2, 6), R = sorteio(n * 7 + 3);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, e = 0.004;
    dirDe(...caminho(u - e), a); a.multiplyScalar(f(a)); dirDe(...caminho(u + e), b); b.multiplyScalar(f(b));
    t.subVectors(b, a).normalize(); nr.addVectors(a, b).normalize();
    const lado = new THREE.Vector3().crossVectors(nr, t).normalize(), ao = cruz ? lado.addScaledVector(t, 0.35 + 0.2 * (R() - 0.5)).normalize() : t.clone();
    const x = new THREE.Vector3().crossVectors(ao, nr).normalize(), z = new THREE.Vector3().crossVectors(x, ao);
    M.makeBasis(x, ao, z); M.setPosition(a.addVectors(a, b).multiplyScalar(0.5).addScaledVector(nr, alto));
    c.por(g, cor, M);
  }
}
/** Uma linha inteira bordada. */
export function bordado(c: Cola, f: Volume, caminho: (u: number) => [number, number], grosso: number, cor: string, n = 24): void {
  const v = new THREE.Vector3(), l: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { dirDe(...caminho(i / n), v); l.push(v.clone().multiplyScalar(f(v) + grosso * 0.4)); }
  c.por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), n, grosso, 6), cor);
  for (const p of [l[0], l[n]]) c.por(new THREE.SphereGeometry(grosso, 6, 5), cor, [p.x, p.y, p.z]);
}

const xadrez = (): THREE.CanvasTexture => tela(128, 128, (x) => {
  x.fillStyle = '#d8353c'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(32,44,96,.62)'; for (const k of [10, 74]) { x.fillRect(k, 0, 26, 128); x.fillRect(0, k, 128, 26); }
  x.fillStyle = 'rgba(255,236,190,.85)'; for (const k of [50, 114]) { x.fillRect(k, 0, 5, 128); x.fillRect(0, k, 128, 5); }
  // trama
  x.fillStyle = 'rgba(0,0,0,.09)'; for (let i = 0; i < 128; i += 4) for (let j = (i / 4) % 2 ? 0 : 4; j < 128; j += 8) x.fillRect(j, i, 4, 4);
});

// ---------- tronco ----------
/** Centro da barriga acima do quadril. */
export const MEIO = 0.27;
export const OMBRO = [0.0, 0.53, 0.24] as const;
export function tronco(m: Mat, leve: boolean): { grupo: THREE.Group; barriga: THREE.Group } {
  const c = new Cola().por(recheio(barriga, leve), C.pelo), creme = new Cola();
  creme.por(retalho(barriga, 0, -0.12, (a) => [Math.cos(a) * 0.72, Math.sin(a) * 0.68], 0.012, leve ? 3 : 7, leve ? 14 : 40), C.creme);
  if (!leve) {
    // costura do meio, em cima e embaixo da barriga clara, e nas costas inteiras
    pontosDeLinha(c, barriga, (u) => [0, 0.66 + 0.5 * u], 4);
    pontosDeLinha(c, barriga, (u) => [Math.PI, 1.05 - 2 * u], 15);
    pontosDeLinha(creme, barriga, (u) => [Math.cos(u * TAU) * 0.735, -0.12 + Math.sin(u * TAU) * 0.695], 34, { comp: 0.036, grosso: 0.0065 });
  }
  const b = grupo(0, MEIO, 0, malha(comPele(c.geometria()), m), malha(comPele(creme.geometria()), m));
  if (!leve) {
    // remendo xadrez: alguém já consertou este urso uma vez
    const q = (a: number): [number, number] => { const k = 0.2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.8, x = Math.cos(a) * k, y = Math.sin(a) * k; return [x * 0.98 - y * 0.17, y * 0.98 + x * 0.17]; };
    const r = malha(retalho(barriga, 0.62, -0.32, q, 0.022, 5, 32), new THREE.MeshStandardMaterial({ map: xadrez(), roughness: 0.95 })), l = new Cola();
    pontosDeLinha(l, barriga, (u) => { const [x, y] = q(u * TAU); return [0.62 + x * 0.97, -0.32 + y * 0.97]; }, 17, { comp: 0.05, grosso: 0.0085, alto: 0.017, cor: '#fff3d2' });
    b.add(r, malha(comPele(l.geometria()), m));
  }
  const g = marcar(grupo(0, 0, 0, b), 'barriga');
  return { grupo: g, barriga: b };
}

// ---------- pernas e pés ----------
export function perna(m: Mat, leve: boolean): THREE.Mesh {
  // de y = 0 (pé) a y = 1 (quadril)
  const p = [[0.0, 0.0], [0.08, 0.0], [0.145, 0.06], [0.165, 0.3], [0.178, 0.7], [0.15, 0.96], [0.0, 1.04]].map(([a, b]) => new THREE.Vector2(a, b));
  return marcar(malha(comPele(new Cola().por(new THREE.LatheGeometry(p, leve ? 9 : 20), C.pelo).geometria()), m), 'pe');
}
export function pe(m: Mat, leve: boolean, lado: number): THREE.Group {
  const c = new Cola().por(bola(0.215, 0.135, 0.165, leve, 26), C.pelo, [0.075, 0.13, 0]);
  // almofada na sola: é ela que aparece quando ele senta ou cai
  c.por(bola(0.168, 0.05, 0.126, leve, 22), C.creme, [0.085, 0.032, 0]);
  if (!leve) {
    c.por(bola(0.062, 0.02, 0.055, true), C.rosa, [0.045, -0.013, 0]);
    for (const [x, z] of [[0.13, 0.062], [0.165, 0], [0.13, -0.062]]) c.por(bola(0.028, 0.018, 0.025, true), C.rosa, [x, -0.006, z]);
    for (const z of [-0.055, 0, 0.055]) c.por(new THREE.CapsuleGeometry(0.0075, 0.06, 2, 6), C.linha, encaixe(0.277 - Math.abs(z) * 0.25, 0.145, z + lado * 0.004, 0, 0, 0.12));
  }
  return marcar(grupo(0, 0, 0, malha(comPele(c.geometria()), m)), 'pe');
}

// ---------- braços ----------
export function pata(m: Mat, leve: boolean, lado: number): THREE.Group {
  const c = new Cola().por(bola(0.128, 0.142, 0.13, leve, 22), C.pelo, [0, 0.055, 0]);
  // palma virada para dentro
  c.por(bola(0.085, 0.09, 0.04, leve, 16), C.creme, [0.0, 0.06, -lado * 0.1]);
  if (!leve) for (const x of [-0.05, 0, 0.05]) c.por(new THREE.CapsuleGeometry(0.0072, 0.045, 2, 6), C.linha, encaixe(x, 0.183 - Math.abs(x) * 0.25, 0, Math.PI / 2, 0, 0));
  return marcar(grupo(0, 0, 0, malha(comPele(c.geometria()), m)), 'mao');
}

// ---------- cabeça ----------
export const CABECA_URSO = { y: 0.345, focinho: [0.335, -0.115] as const, olho: [0.325, 0.072, 0.152] as const, raio: 0.084 };
export interface PecasCabecaUrso { grupo: THREE.Group; miolo: THREE.Group; orelhas: THREE.Group[]; nariz: THREE.Mesh }
export function cabeca(m: Mat, leve: boolean): PecasCabecaUrso {
  const c = new Cola().por(recheio(cabecao, leve), C.pelo), [fx, fy] = CABECA_URSO.focinho;
  if (!leve) {
    pontosDeLinha(c, cabecao, (u) => [0, 0.42 + 0.75 * u], 6, { comp: 0.044 });
    pontosDeLinha(c, cabecao, (u) => [Math.PI, 1.2 - 2.2 * u], 13);
    // ponto falso na bochecha, com linha vermelha
    pontosDeLinha(c, cabecao, (u) => [-0.95 - 0.14 * u, -0.05 - 0.3 * u], 5, { comp: 0.055, cor: '#c8323a' });
  }
  c.por(bola(0.205, 0.158, 0.215, leve, 30), C.creme, [fx, fy, 0]);
  if (!leve) for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, y = Math.sin(a) * 0.151, z = Math.cos(a) * 0.206; c.por(new THREE.CapsuleGeometry(0.0062, 0.026, 2, 5), C.linha, encaixe(fx + 0.055, fy + y, z, a, 0, 0)); }
  const orelhas = [1, -1].map((s) => {
    const o = new Cola().por(bola(0.075, 0.155, 0.155, leve, 22), C.pelo, [0, 0.06, 0]).por(bola(0.035, 0.098, 0.098, leve, 16), C.creme, [0.055, 0.065, 0]), g = grupo(-0.03, 0.255, s * 0.335, malha(comPele(o.geometria()), m));
    marcar(g, 'orelha');
    return g;
  });
  // nariz de cetim bordado, um triângulo gordo
  const nz = new Cola().por(bola(0.05, 0.05, 0.072, leve, 18), C.nariz, encaixe(0, 0.012, 0)).por(bola(0.04, 0.045, 0.036, leve, 14), C.nariz, encaixe(-0.004, -0.028, 0));
  if (!leve) nz.por(bola(0.008, 0.011, 0.02, true), '#ffffff', [0.044, 0.034, 0.022]);
  const nariz = malha(nz.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }), fx + 0.183, fy + 0.058, 0);
  nariz.userData.parte = 'nariz';
  const miolo = grupo(0, CABECA_URSO.y, 0, malha(comPele(c.geometria()), m), nariz, ...orelhas);
  return { grupo: marcar(grupo(0, 0, 0, miolo), 'cabeca'), miolo, orelhas, nariz };
}

// ---------- touca de dormir ----------
/** Raio da touca a cada altura do rabicho: `u` vai da cabeça ao pompom. */
export const raioDaTouca = (u: number): number => 0.262 * (1 - u) ** 0.85 * (1 - 0.12 * Math.sin(u * 9)) + 0.028;
export function barraDaTouca(leve: boolean): THREE.BufferGeometry {
  const c = new Cola().por(new THREE.TorusGeometry(0.272, 0.052, leve ? 6 : 12, leve ? 14 : 34), C.felpa, encaixe(0, 0, 0, Math.PI / 2));
  return comPele(c.geometria());
}
/** Estrelas de feltro que ficam coladas na touca. */
export const estrelinha = (): THREE.BufferGeometry => new THREE.ExtrudeGeometry(formaEstrela(0.045), { depth: 0.004, bevelEnabled: false });

export const rampa = (v: number, a: number, b: number): number => limitar((v - a) / (b - a), 0, 1);
