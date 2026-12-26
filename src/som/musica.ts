// Músicas originais do Toy Town, escritas aqui em notas e tocadas por instrumentos de brinquedo.
import { sorteio, suave, TAU } from '../nucleo/matematica';
import { Filtro, TAXA, bater, chiado, estalo, filtrar, juntar, oscilar, silencio, somar, type Onda } from './dsp';

/** Nota MIDI para hertz: 60 é o dó central. */
export const hertz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/**
 * Melodia da caixinha do palhaço: quinze notas que pedem uma décima sexta, o dó.
 * Ela nunca vem. Quem termina a música é o bóing.
 */
export const CAIXINHA = [79, 76, 72, 76, 79, 81, 79, 76, 77, 74, 71, 74, 79, 74, 71];

/** Corda dedilhada: um estalo girando num anel que perde agudos. */
export function corda(f: number, dur: number, semente: number): Onda {
  const y = silencio(dur), L = TAXA / f - 0.5, N = Math.floor(L), fr = L - N, anel = new Float32Array(N + 2), R = sorteio(semente);
  for (let i = 0; i < N; i++) anel[i] = (R() * 2 - 1) * 0.8;
  const queda = Math.pow(0.001, 1 / (f * dur * 0.9));
  let i = 0, ant = 0;
  for (let k = 0; k < y.length; k++) {
    const a = anel[i], b = anel[(i + 1) % N], x = a + (b - a) * fr;
    y[k] = x;
    anel[i] = (x * 0.62 + ant * 0.38) * queda;
    ant = x;
    if (++i >= N) i = 0;
  }
  return y;
}
const sino = (f: number): Onda => juntar([bater([[f, 0.8, 0.55], [f * 2.76, 0.22, 0.2], [f * 5.4, 0.09, 0.08]])], [estalo(0.001, 4800, 1, Math.round(f), 0.25)]);
/** Tuba de plástico. */
function tuba(f: number, dur: number): Onda {
  const y = oscilar(dur + 0.05, (t) => f * (1 - 0.06 * Math.exp(-t / 0.02)), (t) => suave(t / 0.018) * (1 - suave((t - dur + 0.05) / 0.09)) * (0.75 + 0.25 * Math.exp(-t / 0.05)), 'serra');
  return filtrar(filtrar(y, 'grave', 780, 0.9), 'agudo', 110);
}
/** Apito de papel, daqueles que zumbem. */
function zumbidor(f: number, dur: number): Onda {
  const y = oscilar(dur, (t) => f * (1 + 0.016 * Math.sin(TAU * 5.8 * t) * suave((t - 0.08) / 0.1) - 0.05 * Math.exp(-t / 0.03)), (t) => suave(t / 0.02) * (1 - suave((t - dur + 0.05) / 0.05)), 'pulso', 0.18), a = new Filtro(980, 3), b = new Filtro(2350, 3.5), z = new Float32Array(y.length);
  for (let i = 0; i < y.length; i++) z[i] = a.passar(y[i]).faixa * 0.8 + b.passar(y[i]).faixa * 0.55 + y[i] * 0.08;
  return z;
}

/** Bandinha: dezesseis compassos de dois tempos, em volta sem emenda. */
export function musica(): Onda {
  const TEMPO = 60 / 112, tempos = 32, total = tempos * TEMPO, y = silencio(total + 1.5);
  // [baixo, acorde] de cada compasso
  const C = [60, 64, 67], A7 = [61, 64, 67], D7 = [60, 62, 66], G7 = [59, 62, 65], E7 = [59, 62, 68], Am = [60, 64, 69], F = [60, 65, 69];
  const base: [number, number, number[]][] = [[48, 43, C], [48, 43, C], [45, 52, A7], [45, 52, A7], [50, 45, D7], [43, 50, G7], [48, 43, C], [43, 47, G7], [48, 43, C], [52, 47, E7], [45, 52, Am], [53, 48, F], [50, 45, D7], [43, 50, G7], [48, 43, C], [48, 48, C]];
  // melodia: [meio tempo, nota, duração em meios tempos]
  const mel: [number, number, number][] = [
    [0, 76, 1], [1, 79, 1], [2, 78, 1], [3, 79, 1], [4, 76, 2], [7, 72, 1], [8, 73, 1], [9, 76, 1], [10, 75, 1], [11, 76, 1], [12, 81, 2], [15, 79, 1],
    [16, 78, 1], [17, 81, 1], [18, 78, 1], [19, 74, 1], [20, 77, 2], [22, 74, 1], [23, 71, 1], [24, 72, 1], [25, 74, 1], [26, 75, 1], [27, 76, 1], [28, 79, 2],
    [32, 84, 1], [33, 83, 1], [34, 84, 1], [35, 79, 1], [36, 80, 2], [38, 76, 2], [40, 81, 1], [41, 80, 1], [42, 81, 1], [43, 76, 1], [44, 77, 2], [46, 81, 2],
    [48, 78, 1], [49, 81, 1], [50, 84, 1], [51, 81, 1], [52, 83, 2], [54, 79, 1], [55, 77, 1], [56, 76, 1], [57, 74, 1], [58, 72, 1], [59, 67, 1], [60, 72, 2],
  ];
  // contratempo um pouco atrasado, para balançar
  const quando = (meio: number) => (Math.floor(meio / 2) + (meio % 2) * 0.58) * TEMPO;
  base.forEach(([b1, b2, ac], c) => {
    const fim = c === 15;
    somar(y, tuba(hertz(b1), 0.17), quando(c * 4), 0.42);
    if (!fim) somar(y, tuba(hertz(b2), 0.17), quando(c * 4 + 2), 0.36);
    for (const m of fim ? [] : [1, 3]) ac.forEach((n, i) => somar(y, corda(hertz(n + 12), 0.34, c * 40 + m * 7 + i + 1), quando(c * 4 + m) + i * 0.009, 0.2));
  });
  mel.forEach(([m, n, d]) => {
    somar(y, sino(hertz(n + 12)), quando(m), m >= 32 ? 0.2 : 0.3);
    if (m >= 32) somar(y, zumbidor(hertz(n - 12), quando(m + d) - quando(m) - 0.03), quando(m), 0.34);
  });
  for (let m = 0; m < 60; m++) somar(y, chiado(0.05, (t) => suave(t / 0.004) * Math.exp(-t / (m % 2 ? 0.014 : 0.008)), m + 1), quando(m), 0.045);
  // fim da volta: três batidinhas de madeira respondem
  [[61, 880], [62, 1175], [63, 880]].forEach(([m, f]) => somar(y, bater([[f, 0.9, 0.06], [f * 2.3, 0.35, 0.03]]), quando(m), 0.4));
  // a cauda da última nota entra no começo da volta seguinte
  const N = Math.round(total * TAXA), volta = y.slice(0, N);
  for (let i = N; i < y.length; i++) volta[i - N] += y[i];
  return volta;
}
