// Pele de caracóis da Bolinhas: bolas unidas suavemente, com caracóis esculpidos na malha.
// A forma foi aprovada: as medidas, sementes e quantidades abaixo não mudam. Só o nível de detalhe muda.
// Este arquivo não usa Three.js, para rodar também fora da tela (Web Worker e testes).
import { sorteio, suave } from '../../nucleo/matematica';

/** Bola ou elipsoide: [x, y, z, rx, ry?, rz?]. */
export type Bola = number[];

export interface Malha {
  pos: Float32Array;
  nor: Float32Array;
  cor: Float32Array;
  idx: Uint16Array;
}

interface Opcoes {
  detalhe: number;
  semente: number;
  caracois: number;
  tamanho: number;
  altura: number;
  sulco: number;
  mascara?: (x: number, y: number, z: number) => number;
  /** Normais medidas na forma, não na malha: a versão leve fica com a mesma luz da completa. */
  normalDaForma: boolean;
  /** Mais pontos nas pontas das partes compridas, como orelhas e patas. Muda a malha, não a forma. */
  adensarPontas?: boolean;
}

// ---------- esfera de triângulos parecidos ----------
interface Esfera { pos: Float32Array; idx: Uint16Array }
const esferas = new Map<number, Esfera>();

function esfera(detalhe: number): Esfera {
  const pronta = esferas.get(detalhe);
  if (pronta) return pronta;
  const t = (1 + Math.sqrt(5)) / 2;
  const V = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1];
  const F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const n = detalhe + 1, pos: number[] = [], idx: number[] = [], vistos = new Map<number, number>();
  const chave = (v: number) => Math.round(v * 1e4) + 15000;
  const ponto = (x: number, y: number, z: number) => {
    const r = 1 / Math.sqrt(x * x + y * y + z * z);
    x = Math.fround(x * r); y = Math.fround(y * r); z = Math.fround(z * r);
    const k = (chave(x) * 30001 + chave(y)) * 30001 + chave(z);
    let i = vistos.get(k);
    if (i === undefined) { i = pos.length / 3; vistos.set(k, i); pos.push(x, y, z); }
    idx.push(i);
  };
  for (let f = 0; f < F.length; f += 3) {
    const [a, b, c] = [F[f] * 3, F[f + 1] * 3, F[f + 2] * 3];
    // canto (i, j) da face dividida em n fatias
    const g = (i: number, j: number) => {
      const u = i / n, w = n - i ? j / (n - i) : 0, p: number[] = [];
      for (let e = 0; e < 3; e++) {
        const p0 = V[a + e] + (V[c + e] - V[a + e]) * u, p1 = V[b + e] + (V[c + e] - V[b + e]) * u;
        p.push(p0 + (p1 - p0) * w);
      }
      ponto(p[0], p[1], p[2]);
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2 * (n - i) - 1; j++) {
        const k = j >> 1;
        if (j % 2 === 0) { g(i, k + 1); g(i + 1, k); g(i, k); } else { g(i, k + 1); g(i + 1, k + 1); g(i + 1, k); }
      }
  }
  const e = { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
  esferas.set(detalhe, e);
  return e;
}

// ---------- forma ----------
const UNIAO = 0.05;

function distancia(bolas: Bola[], x: number, y: number, z: number): number {
  let s = 0;
  for (const b of bolas) {
    const a = b[3], c = b[4] || a, e = b[5] || a, u = (x - b[0]) / a, v = (y - b[1]) / c, w = (z - b[2]) / e;
    s += Math.exp(-((Math.sqrt(u * u + v * v + w * w) - 1) * Math.min(a, c, e)) / UNIAO);
  }
  return -UNIAO * Math.log(s);
}

function raio(bolas: Bola[], x: number, y: number, z: number): number {
  let r = 2;
  for (let i = 0; i < 60; i++) {
    const v = distancia(bolas, x * r, y * r, z * r);
    r -= v;
    if (Math.abs(v) < 5e-4) break;
  }
  return r;
}

function pele(bolas: Bola[], o: Opcoes): Malha {
  const { pos, idx } = esfera(o.detalhe), n = pos.length / 3, R = sorteio(o.semente);
  // caracóis espalhados em espiral, guardados numa grade para achar rápido os vizinhos
  const C: number[] = [], lado = o.tamanho * 1.28, grade = new Map<number, number[]>();
  const casa = (v: number) => Math.floor(v / lado) + 64;
  for (let i = 0; i < o.caracois; i++) {
    const y = 1 - (2 * (i + 0.5)) / o.caracois, a = i * 2.39996 + R() * 0.35, q = Math.sqrt(1 - y * y);
    const dx = Math.cos(a) * q, dz = Math.sin(a) * q, r = raio(bolas, dx, y, dz), s = o.tamanho * (0.78 + R() * 0.5);
    R(); // a versão aprovada sorteava também o giro do caracol
    C.push(dx * r, y * r, dz * r, s);
    const k = C.length - 4, p = [C[k], C[k + 1], C[k + 2]].map((v) => [casa(v - s), casa(v + s)]);
    for (let u = p[0][0]; u <= p[0][1]; u++)
      for (let v = p[1][0]; v <= p[1][1]; v++)
        for (let w = p[2][0]; w <= p[2][1]; w++) {
          const h = (u * 128 + v) * 128 + w, l = grade.get(h);
          if (l) l.push(k); else grade.set(h, [k]);
        }
  }
  const saida = [0, 0, 0, 1];
  const esculpir = (dx: number, dy: number, dz: number) => {
    const r = raio(bolas, dx, dy, dz), x = dx * r, y = dy * r, z = dz * r, e = 0.004;
    const v = distancia(bolas, x, y, z);
    let gx = distancia(bolas, x + e, y, z) - v, gy = distancia(bolas, x, y + e, z) - v, gz = distancia(bolas, x, y, z + e) - v;
    const gl = 1 / Math.sqrt(gx * gx + gy * gy + gz * gz);
    gx *= gl; gy *= gl; gz *= gl;
    let h = 0;
    const perto = grade.get((casa(x) * 128 + casa(y)) * 128 + casa(z));
    if (perto) for (const k of perto) {
      const u = x - C[k], w = y - C[k + 1], q = z - C[k + 2], s = C[k + 3], d2 = (u * u + w * w + q * q) / (s * s);
      if (d2 < 1) h = Math.max(h, Math.sqrt(1 - d2) * s * o.altura);
    }
    const f = o.mascara ? o.mascara(x, y, z) : 1;
    saida[0] = x + gx * h * f; saida[1] = y + gy * h * f; saida[2] = z + gz * h * f;
    saida[3] = 1 - (1 - suave(h / (o.tamanho * o.altura * 0.75))) * o.sulco * f;
  };

  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Q = new Float32Array(n * 3);
  // com poucos triângulos, as partes compridas precisam de mais pontos nas pontas do que perto do eixo
  const alcance = (eixo: number, lado: number) => Math.sqrt(Math.max(0.05, ...bolas.map((b) => lado * b[eixo] + (b[3 + eixo] || b[3]))));
  const mais = [0, 1, 2].map((e) => alcance(e, 1)), menos = [0, 1, 2].map((e) => alcance(e, -1));
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    let x = pos[j], y = pos[j + 1], z = pos[j + 2];
    if (o.adensarPontas) {
      x *= x > 0 ? mais[0] : menos[0]; y *= y > 0 ? mais[1] : menos[1]; z *= z > 0 ? mais[2] : menos[2];
      const l = 1 / Math.sqrt(x * x + y * y + z * z);
      x *= l; y *= l; z *= l;
    }
    esculpir(x, y, z);
    P[j] = saida[0]; P[j + 1] = saida[1]; P[j + 2] = saida[2];
    const s = saida[3];
    Q[j] = s; Q[j + 1] = 1 - (1 - s) * 0.96; Q[j + 2] = 1 - (1 - s) * 0.84;
    if (o.normalDaForma) {
      // dois passos de lado na esfera dão a inclinação da superfície esculpida
      let ax = -z, ay = 0, az = x;
      if (Math.abs(y) > 0.9) { ax = 0; ay = z; az = -y; }
      const al = 1 / Math.sqrt(ax * ax + ay * ay + az * az), h = 0.022;
      ax *= al * h; ay *= al * h; az *= al * h;
      const bx = y * az - z * ay, by = z * ax - x * az, bz = x * ay - y * ax;
      const p: number[] = [];
      for (const [u, v, w] of [[ax, ay, az], [-ax, -ay, -az], [bx, by, bz], [-bx, -by, -bz]]) {
        const l = 1 / Math.sqrt((x + u) ** 2 + (y + v) ** 2 + (z + w) ** 2);
        esculpir((x + u) * l, (y + v) * l, (z + w) * l);
        p.push(saida[0], saida[1], saida[2]);
      }
      const ux = p[0] - p[3], uy = p[1] - p[4], uz = p[2] - p[5], vx = p[6] - p[9], vy = p[7] - p[10], vz = p[8] - p[11];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = (nx * x + ny * y + nz * z < 0 ? -1 : 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      N[j] = nx * nl; N[j + 1] = ny * nl; N[j + 2] = nz * nl;
    }
  }
  if (!o.normalDaForma) normais(P, idx, N);
  return { pos: P, nor: N, cor: Q, idx };
}

/** Normal de cada ponto: média das faces vizinhas, pesada pela área. */
export function normais(P: Float32Array, idx: ArrayLike<number>, N: Float32Array): void {
  N.fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = P[c] - P[b], uy = P[c + 1] - P[b + 1], uz = P[c + 2] - P[b + 2], vx = P[a] - P[b], vy = P[a + 1] - P[b + 1], vz = P[a + 2] - P[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = 1 / (Math.sqrt(N[i] ** 2 + N[i + 1] ** 2 + N[i + 2] ** 2) || 1);
    N[i] *= l; N[i + 1] *= l; N[i + 2] *= l;
  }
}

// ---------- as partes da Bolinhas ----------
/** Olho da Bolinhas: posição usada também para abrir espaço no pelo. */
export const OLHO = [0.315, 0.035, 0.165];
const vaoDosOlhos = (x: number, y: number, z: number) => {
  const d = Math.sqrt((x - OLHO[0]) ** 2 + (y - OLHO[1]) ** 2 + (Math.abs(z) - OLHO[2]) ** 2);
  const m = Math.sqrt((x - 0.36) ** 2 + (y + 0.1) ** 2 + z * z);
  return suave((d - (y > OLHO[1] ? 0.09 : 0.05)) / 0.13) * suave((m - 0.08) / 0.12);
};

const [EX, EY, EZ] = [0.13, 0.27, 0.1];
const orelha = (s: number): Bola[] => [[0, -EY * 0.55, s * 0.02, EX * 0.85, EY * 0.7, EZ], [0, -EY * 1.05, s * 0.03, EX * 1.12, EY * 0.5, EZ * 1.25]];
const PATA: Bola[] = [[0, -0.04, 0, 0.135, 0.15, 0.135], [0.01, -0.2, 0, 0.125, 0.12, 0.125], [0.06, -0.265, 0, 0.11, 0.06, 0.1]];

interface Parte { bolas: Bola[]; caracois: number; tamanho: number; detalhe: [number, number, number]; mascara?: Opcoes['mascara'] }

// detalhe: [completa e aprovada, leve, distante]. A ordem define as sementes: não reordenar.
export const PARTES = {
  tronco: { bolas: [[0, 0, 0, 0.5, 0.45, 0.47], [-0.28, -0.01, 0, 0.4, 0.41, 0.43], [0.3, 0.06, 0, 0.37, 0.39, 0.38], [0.42, 0.28, 0, 0.25]], caracois: 330, tamanho: 0.098, detalhe: [42, 21, 12] },
  cabeca: { bolas: [[0, 0, 0, 0.33], [-0.05, 0.27, 0, 0.27, 0.23, 0.27], [0.1, -0.1, 0.13, 0.19], [0.1, -0.1, -0.13, 0.19]], caracois: 210, tamanho: 0.085, detalhe: [38, 20, 11], mascara: vaoDosOlhos },
  focinho: { bolas: [[-0.06, 0.02, 0, 0.14, 0.12, 0.14], [0.09, -0.01, 0, 0.115, 0.085, 0.105]], caracois: 60, tamanho: 0.045, detalhe: [16, 9, 5], mascara: () => 0.45 },
  queixo: { bolas: [[0.04, -0.015, 0, 0.11, 0.055, 0.1], [0.12, -0.01, 0, 0.085, 0.045, 0.08]], caracois: 30, tamanho: 0.04, detalhe: [12, 6, 3], mascara: () => 0.35 },
  orelhaE: { bolas: orelha(1), caracois: 90, tamanho: 0.07, detalhe: [22, 14, 7] },
  orelhaD: { bolas: orelha(-1), caracois: 90, tamanho: 0.07, detalhe: [22, 14, 7] },
  pompom: { bolas: [[0, 0, 0, 0.16]], caracois: 64, tamanho: 0.066, detalhe: [20, 10, 5] },
  pata0: { bolas: PATA, caracois: 46, tamanho: 0.07, detalhe: [16, 10, 5] },
  pata1: { bolas: PATA, caracois: 46, tamanho: 0.07, detalhe: [16, 10, 5] },
  pata2: { bolas: PATA, caracois: 46, tamanho: 0.07, detalhe: [16, 10, 5] },
  pata3: { bolas: PATA, caracois: 46, tamanho: 0.07, detalhe: [16, 10, 5] },
} satisfies Record<string, Parte>;

export type NomeDaParte = keyof typeof PARTES;
export type MalhasBolinhas = Record<NomeDaParte, Malha>;
/** 0 = completa (aprovada), 1 = leve, 2 = distante. */
export type Nivel = 0 | 1 | 2;

export function gerarBolinhas(nivel: Nivel): MalhasBolinhas {
  const saida = {} as MalhasBolinhas;
  let semente = 3;
  for (const nome of Object.keys(PARTES) as NomeDaParte[]) {
    const p: Parte = PARTES[nome];
    semente += 11;
    // nas orelhas e patas leves os triângulos são maiores que os caracóis: a normal da forma criaria riscos escuros
    const daForma = nivel > 0 && !/orelha|pata/.test(nome);
    saida[nome] = pele(p.bolas, {
      detalhe: p.detalhe[nivel], semente, caracois: p.caracois, tamanho: p.tamanho, altura: 0.78, sulco: 0.36,
      mascara: p.mascara, normalDaForma: daForma, adensarPontas: nivel > 0,
    });
  }
  return saida;
}

/** Pelo de caracóis para outros bonecos, como os tufos de lã do palhaço. */
export function tufo(bolas: Bola[], caracois: number, tamanho: number, detalhe: number, semente: number): Malha {
  return pele(bolas, { detalhe, semente, caracois, tamanho, altura: 0.78, sulco: 0.4, normalDaForma: true });
}

/** Bolas unidas sem caracóis: formas lisas e gordinhas, como um sapato. */
export function bolota(bolas: Bola[], detalhe: number): Malha {
  return pele(bolas, { detalhe, semente: 1, caracois: 0, tamanho: 1, altura: 1, sulco: 0, normalDaForma: true, adensarPontas: true });
}
