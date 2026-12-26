// Quando todo mundo faz a mesma coisa ao mesmo tempo. Cada som é uma pilha de vozes e pés com atrasos mínimos: coro perfeito soa como máquina.
import { misturar, suave } from '../nucleo/matematica';
import { acabar, bater, chiado, estalo, filtrar, juntar, saturar, silencio, somar, type Onda } from './dsp';
import { sapato, sorte, varia } from './efeitos';
import type { Silaba } from './fala';
import { passoLata } from './robo';
import { falarUrso, passoFofo } from './urso';
import { TIMBRES, biparCom, falarCom } from './voz';

const VOZES = [
  { f: 345, vol: 1, fala: (silabas: Silaba[], s: number): Onda => falarCom({ tipo: 'hunf', dur: fim(silabas), silabas }, TIMBRES.palhaco, s) },
  { f: 150, vol: 1.25, fala: (silabas: Silaba[], s: number): Onda => falarUrso({ tipo: 'hunf', dur: fim(silabas), silabas }, s) },
  { f: 415, vol: 0.62, fala: (silabas: Silaba[], s: number): Onda => biparCom({ tipo: 'hunf', dur: fim(silabas), silabas }, s) },
];
const fim = (l: Silaba[]): number => Math.max(...l.map((x) => x.t + x.d)) + 0.05;
/** A mesma voz em outro corpo: menor e mais aguda, ou maior e mais grave. Custa bem menos que cantar de novo. */
const outroCorpo = (y: Onda, k: number): Onda => {
  const z = new Float32Array(Math.floor(y.length / k));
  for (let i = 0; i < z.length; i++) { const p = i * k, a = Math.floor(p); z[i] = y[a] + ((y[a + 1] ?? 0) - y[a]) * (p - a); }
  return z;
};
/** Canta poucas vezes e espalha as vozes pelo gramado. `frase` recebe a altura da voz e a ordem do cantor. */
function coro(s: number, n: number, dur: number, frase: (f: number, j: number, R: () => number) => Silaba[], quando: (i: number, R: () => number) => number, { corpo = 0.24, cantores = 3 } = {}): Onda {
  const R = sorte(s, 121), y = silencio(dur), base = Array.from({ length: cantores }, (_, j) => VOZES[j % 3].fala(frase(VOZES[j % 3].f * varia(R, 0.08), j, R), s * 7 + j));
  for (let i = 0; i < n; i++) somar(y, outroCorpo(base[i % cantores], 1 + corpo * (2 * R() - 1)), quando(i, R), VOZES[i % 3].vol * (0.65 + 0.35 * R()));
  return y;
}
const PES = [sapato, passoFofo, passoLata];
/** Um monte de pés: `quando` recebe a ordem, de 0 a 1. */
function pes(s: number, n: number, dur: number, quando: (u: number, R: () => number) => number, vol: (u: number) => number = () => 1): Onda {
  const R = sorte(s, 122), y = silencio(dur), base = PES.map((f, i) => f(s * 5 + i));
  for (let i = 0; i < n; i++) { const u = i / n; somar(y, outroCorpo(base[i % 3], 0.8 + 0.5 * R()), quando(u, R), vol(u) * [1, 1.3, 0.75][i % 3] * (0.6 + 0.4 * R())); }
  return y;
}

/** HUMPF! Quarenta ao mesmo tempo. */
export const hunfGeral = (s: number): Onda => acabar(saturar(coro(s, 16, 0.74, (f, _, R) => {
  const d = 0.17 + 0.07 * R(), alto = f * (1.05 + 0.4 * R());
  return [
    { t: 0.004, d, c: 'h', v: 'ã', v2: 'm', f0: alto, f1: alto * 0.66, forca: 1, raspa: 0.45, sopro: 0.2 },
    { t: d + 0.004, d: 0.2, c: 'p', v: 'u', f0: alto * 0.6, f1: alto * 0.36, forca: 0.7, sopro: 0.9 },
  ];
}, (_, R) => R() * 0.05, { corpo: 0.32, cantores: 6 }), 1), 0.002, 0.05);
/** ÊÊÊÊ! A onda passa e cada um grita quando chega a vez dele. */
export const olaDeTodos = (s: number): Onda => acabar(saturar(coro(s, 26, 2.1, (f, j, R) => {
  const alto = f * (1.15 + 0.5 * R()), v = (['é', 'a', 'ê', 'ó', 'é', 'a'] as const)[j % 6], w = (['ê', 'é', 'i', 'ô', 'a', 'é'] as const)[j % 6], d = 0.2 + 0.26 * R();
  return [
    { t: 0.004, d: 0.07 + 0.05 * R(), c: j % 2 ? 'h' : '', v, f0: alto * 0.72, f1: alto, forca: 1, raspa: 0.5, sopro: 0.25 },
    { t: 0.1, d, c: '', v, v2: w, f0: alto, f1: alto * (0.7 + 0.5 * R()), forca: 0.9, sopro: 0.42, raspa: 0.35, tremor: 0.07, vel: 6 + 4 * R() },
  ];
}, (i, R) => 0.02 + 1.3 * (i / 26) + R() * 0.2, { corpo: 0.38, cantores: 6 }), 1), 0.004, 0.12);
/** Todos puxam o ar. */
export const prendeAr = (s: number): Onda => {
  const R = sorte(s, 123), d = 0.42, y = silencio(d + 0.06);
  for (let i = 0; i < 5; i++) { const k = varia(R, 0.35), a = R() * 0.06; somar(y, filtrar(chiado(d - a, (t) => suave(t / 0.3) ** 1.4 * (1 - suave((t - d + a + 0.035) / 0.03)), s * 9 + i), 'faixa', (t) => k * (650 + 1500 * (t / d) ** 1.6), 2.4), a, 0.8); }
  return acabar(y, 0.01, 0.02);
};
/** Um pé só, de todo mundo. O que estava solto ainda chacoalha depois. */
export const pisadaGeral = (s: number): Onda => {
  const R = sorte(s, 124), y = pes(s, 15, 0.7, (_, r) => r() * 0.03);
  const chao = juntar([bater([[118, 0.8, 0.16], [196, 0.8, 0.12], [318, 0.6, 0.08], [545, 0.3, 0.05]])], [filtrar(chiado(0.2, (t) => Math.exp(-t / 0.035), s), 'grave', 900), 0, 0.7]);
  for (let i = 0; i < 9; i++) somar(y, bater([[(1900 + 2600 * R()), 0.3, 0.03], [(3100 + 2600 * R()), 0.2, 0.02]]), 0.1 + 0.32 * R() ** 1.4, 1.3 * (1 - i / 11));
  return acabar(saturar(juntar([y], [chao, 0.008, 1.5]), 1.3), 0.001, 0.06);
};
/** Quarenta pescoços de uma vez: um sopro curto e um estalinho no fim. */
export const cabecas = (s: number): Onda => {
  const R = sorte(s, 125), k = varia(R, 0.1), y = filtrar(chiado(0.2, (t) => Math.sin(Math.PI * Math.min(1, t / 0.17)) ** 2, s), 'faixa', (t) => k * (900 + 9000 * t), 1.3);
  const z = juntar([y, 0, 1.3]), w = silencio(0.3); somar(w, z);
  for (let i = 0; i < 8; i++) somar(w, bater([[(520 + 1500 * R()) * k, 0.4, 0.024], [(1700 + 1900 * R()) * k, 0.24, 0.014]]), 0.135 + 0.035 * R(), 0.4);
  return acabar(w, 0.004, 0.02);
};
/** Oitenta pálpebras. */
export const piscadaGeral = (s: number): Onda => {
  const R = sorte(s, 126), y = silencio(0.16);
  for (const [t0, vol] of [[0, 1], [0.085, 0.6]] as const) for (let i = 0; i < 9; i++) somar(y, juntar([estalo(0.0012, 2300 + 2400 * R(), 1, s * 31 + i, 0.8)], [bater([[1250 + 1500 * R(), 0.3, 0.012]])]), t0 + R() * 0.012, vol * 0.5);
  return acabar(y, 0.001, 0.02);
};
/** Todo mundo vira de costas arrastando o pé. */
export const deCostas = (s: number): Onda => acabar(juntar([pes(s, 20, 0.75, (u, R) => 0.02 + 0.42 * u + R() * 0.04, (u) => misturar(0.55, 1, suave(u)))], [filtrar(chiado(0.5, (t) => Math.sin(Math.PI * Math.min(1, t / 0.46)) ** 1.5, s), 'faixa', (t) => 1500 + 1700 * t, 0.8), 0, 0.55]), 0.004, 0.05);
