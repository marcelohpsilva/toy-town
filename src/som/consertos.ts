// Sons dos quatro consertos: encaixar, parafusar, costurar e dar corda. Curtos, porque acompanham o dedo.
import { suave, TAU } from '../nucleo/matematica';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, silencio, somar, type Onda } from './dsp';
import { apito, mola, placa, semitons, sorte, varia } from './efeitos';
import { corda } from './musica';
import { lata } from './robo';

/** Peça que entra no lugar: um clique de cada lado da trava e a lata respondendo. */
export const encaixa = (s: number): Onda => {
  const R = sorte(s, 140), k = varia(R, 0.05);
  const clique = (f: number, v: number) => juntar([bater([[f, 0.6 * v, 0.03], [f * 2.4, 0.4 * v, 0.018]])], [estalo(0.001, f * 2.2, 1.1, 1 + Math.floor(R() * 9999), 0.8 * v)]);
  return acabar(juntar([clique(1320 * k, 0.7)], [clique(880 * k, 1.1), 0.052 * varia(R, 0.12)], [lata(R, { f: 640 * k, t60: 0.17, treme: 0.3, toque: 0.5 }), 0.054, 0.55], [bater([[1568 * k, 0.32, 0.34], [3136 * k, 0.1, 0.2]]), 0.058]));
};
/** Peça que salta fora: rolha e mola. */
export const salta = (s: number): Onda => {
  const R = sorte(s, 141), k = varia(R, 0.09);
  return acabar(juntar(
    [oscilar(0.06, (t) => k * (280 + 5200 * t), (t) => suave(t / 0.004) * (1 - suave((t - 0.035) / 0.02)), 'triangulo'), 0, 0.8],
    [mola({ f0: 262 * k, dur: 0.42 * varia(R, 0.12), balanco: 13 * varia(R, 0.1), fundo: 3, fica: 0.5, cai: 4, sobe: 3, pulsa: 0.55, boca: [600, 2300], foco: 6, tau: 0.13, metal: 0.4, eco: 0.2, cauda: 0.15 }, R), 0.018, 0.8],
    [lata(R, { f: 760 * k, t60: 0.08, treme: 0, n: 8 }), 0.004, 0.4],
  ));
};
/** Um oitavo de volta de um parafuso apertando: a rosca gruda e solta muitas vezes, com um guincho fino por cima. */
export const rosca = (s: number): Onda => {
  const R = sorte(s, 142), d = 0.125 * varia(R, 0.14), k = varia(R, 0.06), y = silencio(d + 0.03), treme = 55 * varia(R, 0.2);
  let f = 205 * varia(R, 0.12);
  for (let t = 0.003; t < d; t += varia(R, 0.1) / f) {
    const u = t / d; f *= 1.034;
    somar(y, bater([[1480 * k * (1 + 0.5 * u), 0.9, 0.007], [2700 * k * (1 + 0.4 * u), 0.8, 0.005], [4300 * k, 0.4, 0.003]]), t, suave((u + 0.1) / 0.25) * (1 - 0.45 * u));
  }
  const guincho = apito(d, (t) => 1420 * k * (1 + 0.35 * suave(t / d) + 0.03 * Math.sin(TAU * treme * t)), (t) => suave(t / 0.006) * (1 - suave((t - d + 0.03) / 0.03)) * (0.6 + 0.4 * Math.sin(TAU * treme * t)), s, { largura: 0.2, ar: 0.16, corpo: [1500, 2900, 4300], raspa: 0.5 });
  return acabar(juntar([y, 0, 0.8], [guincho, 0.004, 0.22], [estalo(0.0016, 1700 * k, 1, s + 7, 0.8)], [placa(R, { de: 420, ate: 2400, n: 7, t60: 0.035 }), 0.001, 0.4]));
};
/** Deu o aperto certo: um tranco e um sininho. */
export const apertou = (s: number): Onda => {
  const R = sorte(s, 143), f = 2093 * varia(R, 0.02);
  return acabar(juntar([placa(R, { de: 300, ate: 2600, n: 12, t60: 0.07, seca: 0.8 }), 0, 0.8], [bater([[f, 0.75, 0.95], [f * 2.76, 0.22, 0.34], [f * 5.4, 0.08, 0.12]]), 0.03, 0.9], [bater([[f * 1.498, 0.5, 0.8], [f * 4.1, 0.1, 0.2]]), 0.105, 0.55]), 0.0006, 0.08);
};
/** A agulha entra no pano gordo: um estalinho e um puf. */
export const fura = (s: number): Onda => {
  const R = sorte(s, 144), k = varia(R, 0.12);
  return acabar(juntar([estalo(0.0011, 3300 * k, 1.2, s, 0.55)], [oscilar(0.075, (t) => k * (520 - 3300 * t), (t) => 0.9 * suave(t / 0.004) * Math.exp(-t / 0.022), 'triangulo')], [filtrar(chiado(0.08, (t) => Math.exp(-t / 0.018), s), 'grave', 1400 * k, 0.8), 0.003, 0.5]));
};
/** A linha corre pelo furo: um zip que sobe. */
export const linha = (s: number): Onda => {
  const R = sorte(s, 145), d = 0.17 * varia(R, 0.15), k = varia(R, 0.1);
  const ruido = filtrar(chiado(d, (t) => suave(t / 0.02) * (1 - suave((t - d + 0.03) / 0.03)), s), 'faixa', (t) => k * (1100 + 3600 * (t / d) ** 1.4), 3.2), grao = silencio(d);
  for (let t = 0.004; t < d; t += 1 / (190 + 420 * (t / d))) somar(grao, estalo(0.0009, k * (1600 + 2800 * (t / d)), 1.4, 1 + Math.floor(R() * 9999), 0.32), t);
  return acabar(juntar([ruido, 0, 0.8], [grao]));
};
/** Linha esticada que alguém puxa: o tom escorrega para baixo como elástico, com um estalinho no começo. */
const plic = (R: () => number, f: number, d = 0.2): Onda => juntar(
  [oscilar(d, (t) => f * (1 + 0.55 * Math.exp(-t / 0.016)), (t) => suave(t / 0.0015) * Math.exp(-t / (d * 0.26)), 'triangulo'), 0, 0.9],
  [corda(f * 2, d * 0.7, 1 + Math.floor(R() * 9999)), 0.001, 0.35], [estalo(0.0011, 2900, 1.1, 1 + Math.floor(R() * 9999), 0.5)],
);
/** Nó bem dado: a linha esticada responde como corda. */
export const no = (s: number): Onda => { const R = sorte(s, 146), k = varia(R, 0.05); return acabar(juntar([plic(R, 392 * k), 0, 0.8], [plic(R, 587 * k, 0.32), 0.1, 1])); };
/** Pontos arrebentando, um atrás do outro. */
export const descostura = (s: number): Onda => {
  const R = sorte(s, 147), y = silencio(0.75);
  for (let i = 0, t = 0; i < 7; i++, t += 0.085 * 0.88 ** i * varia(R, 0.2)) somar(y, juntar([plic(R, 620 * semitons(-2.5 * i) * varia(R, 0.05), 0.13)], [filtrar(chiado(0.05, (u) => Math.exp(-u / 0.011), s * 9 + i), 'faixa', 2400 * varia(R, 0.2), 0.9), 0, 0.9]), t, 0.9);
  return acabar(y);
};
/** Consertou: fanfarra de três notas num xilofone de brinquedo, com uma cornetinha por cima. */
export const consertou = (s: number): Onda => {
  const R = sorte(s, 148), y = silencio(1.5), tom = semitons([0, 2, -2, 3, -3][s % 5]), notas = s % 2 ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 523.25, 783.99, 1046.5];
  notas.forEach((n, i) => {
    const f = n * tom, t = [0, 0.11, 0.22, 0.4][i], d = i === 3 ? 0.5 : 0.09;
    somar(y, juntar([bater([[f * 2, 0.7, i === 3 ? 0.7 : 0.25], [f * 5.5, 0.2, 0.12], [f * 10.8, 0.07, 0.05]])], [estalo(0.001, 4200, 1, s + i, 0.35)]), t, 0.8);
    somar(y, apito(d, (u) => f * (1 + 0.018 * Math.sin(TAU * 6.5 * u) * suave((u - 0.12) / 0.1) - 0.06 * Math.exp(-u / 0.02)), (u) => suave(u / 0.012) * (1 - suave((u - d + 0.05) / 0.05)), s + i * 7, { largura: 0.19, ar: 0.12, corpo: [1050, 2400, 3900], raspa: 0.1 }), t, 0.42);
  });
  void R;
  return acabar(y);
};
