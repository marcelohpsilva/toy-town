// Sons da sucata e das construções: catar, montar, martelar, quebrar, subir de nível e abrir terreno. As batidas caem no mesmo instante das peças em cena.
import { suave, TAU } from '../nucleo/matematica';
import { caindo, coisinha, fita, semente } from './cidade';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, saturar, silencio, somar, type Onda } from './dsp';
import { apito, mola, placa, rangido, semitons, sorte, varia, type Sorte } from './efeitos';
import { chapa, lata, papelao } from './robo';

/** Pau, lápis ou palito batendo em pau. */
const madeira = (R: Sorte, f: number, t60 = 0.07): Onda => juntar([bater([[f, 0.9, t60], [f * 2.31, 0.5, t60 * 0.6], [f * 4.05, 0.22, t60 * 0.35]])], [estalo(0.0013, 2000, 0.9, semente(R), 0.6)]);
/** O ar que a peça empurra enquanto cai. */
const voo = (s: number, d = 0.3): Onda => filtrar(chiado(d, (t) => 0.5 * (t / d) ** 2.4 * (1 - suave((t - d + 0.02) / 0.02)), s), 'faixa', (t) => 520 + 1500 * (t / d), 1.3);
/** Baque surdo no chão do quintal. */
const baque = (s: number, k: number, tau = 0.03): Onda => juntar([bater([[118 * k, 1, 0.14], [214 * k, 0.8, 0.1], [395 * k, 0.5, 0.06]])], [filtrar(chiado(tau * 5, (t) => Math.exp(-t / tau), s), 'grave', 1500, 0.8), 0, 1.2]);
/** Sininho de metalofone de brinquedo. */
const sino = (R: Sorte, f: number, t60: number): Onda => juntar([bater([[f, 0.8, t60], [f * 2.76, 0.16, 0.1], [f * 5.4, 0.06, 0.05]])], [estalo(0.0009, 4600, 1, semente(R), 0.25)]);

// ---------- catar ----------
/** Uma peça só caindo no contador ou na grama. */
export const pecinha = (s: number): Onda => acabar(filtrar(coisinha(sorte(s, 178)), 'agudo', 380), 0.0006, 0.01);
/** Mão cheia de sucata tirada da grama: folhas, três ou quatro tralhas e o puxão que sobe. */
export const montinho = (s: number): Onda => {
  const R = sorte(s, 179), y = silencio(0.46), k = varia(R, 0.12);
  somar(y, filtrar(chiado(0.13, (t) => suave(t / 0.012) * Math.exp(-t / 0.036), s), 'faixa', 4300 * k, 0.8), 0, 0.5);
  caindo(y, R, 0.012, 0.17, 5 + (s % 2), 0.9);
  somar(y, oscilar(0.09, (t) => k * (430 + 6400 * t), (t) => suave(t / 0.004) * Math.exp(-t / 0.026)), 0.1, 0.5);
  return acabar(y);
};

// ---------- montar ----------
/** Um punhado de palitos, a carta de baralho e a telha de lata, que ainda treme um pouco. */
export const obraBarraco = (s: number): Onda => {
  const R = sorte(s, 180), y = silencio(1.6), k = varia(R, 0.05);
  somar(y, voo(s, 0.34), 0.02, 0.6); somar(y, baque(s, k), 0.36, 0.55);
  for (let i = 0; i < 9; i++) somar(y, madeira(R, 620 * k * varia(R, 0.35), 0.045), 0.355 + 0.013 * i * varia(R, 0.3), 0.75 - 0.05 * i);
  somar(y, placa(R, { de: 420, ate: 3300, n: 11, t60: 0.035, seca: 0.95 }), 0.62, 0.75); somar(y, filtrar(chiado(0.05, (t) => Math.exp(-t / 0.009), s + 3), 'faixa', 2700, 0.8), 0.62, 0.7);
  somar(y, voo(s + 1, 0.24), 0.66, 0.5);
  somar(y, lata(R, { f: 330 * k, ate: 5200, n: 18, t60: 0.34, treme: 0.8 }), 0.9, 1);
  // a telha balança até assentar
  somar(y, filtrar(chiado(0.42, (t) => Math.exp(-t / 0.13) * Math.max(0, Math.sin(TAU * (9 + 14 * t) * t)) ** 2, s + 7), 'faixa', 1250, 1.6), 0.94, 0.9);
  somar(y, madeira(R, 470 * k, 0.09), 1.02, 0.5); somar(y, madeira(R, 520 * k, 0.07), 1.11, 0.28);
  return acabar(y);
};
/** Terra revirada, três lápis amarrados, um apontador de ferro e a lata de sardinha. No fim o parafuso já dá a primeira volta. */
export const obraMineradora = (s: number): Onda => {
  const R = sorte(s, 181), y = silencio(1.75), k = varia(R, 0.05);
  somar(y, voo(s, 0.32), 0.02, 0.6); somar(y, baque(s, 0.9 * k, 0.045), 0.34, 1); caindo(y, R, 0.36, 0.13, 4, 0.3);
  [0, 0.028, 0.062].forEach((t, i) => somar(y, madeira(R, (640 + 130 * i) * k, 0.08), 0.56 + t, 0.85 - 0.12 * i));
  somar(y, juntar([bater([[415 * k, 0.9, 0.16], [1130 * k, 0.55, 0.11], [2310 * k, 0.3, 0.07], [3870 * k, 0.16, 0.04]])], [estalo(0.0015, 2400, 0.9, semente(R), 0.9)]), 0.8, 0.95);
  somar(y, lata(R, { f: 610 * k, t60: 0.26, treme: 0.5 }), 1.02, 0.85); caindo(y, R, 1.07, 0.14, 4, 0.45);
  for (const [t, v] of [[1.36, 0.55], [1.5, 0.8]] as const) somar(y, broca(s + Math.round(t * 10)), t, v);
  return acabar(y);
};
/** Quatro lápis em pé, o piso de dominó e o copo de papel que serve de telhado. */
export const obraTorre = (s: number): Onda => {
  const R = sorte(s, 182), y = silencio(1.6), k = varia(R, 0.05);
  somar(y, voo(s, 0.34), 0.02, 0.6); somar(y, baque(s, 1.1 * k), 0.36, 0.5);
  [0, 0.034, 0.063, 0.09].forEach((t, i) => somar(y, madeira(R, 560 * k * semitons([0, 3, 5, 8][i]), 0.09), 0.36 + t, 0.9));
  // dominó: pedra lisa batendo em pau
  somar(y, juntar([bater([[720 * k, 0.8, 0.05], [1910 * k, 0.6, 0.035], [3420 * k, 0.35, 0.022]])], [madeira(R, 310 * k, 0.12), 0.002, 0.8], [estalo(0.0008, 3900, 1.1, semente(R), 0.8)]), 0.66, 1);
  [0.72, 0.755, 0.785].forEach((t, i) => somar(y, madeira(R, (880 + 90 * i) * k, 0.03), t, 0.35));
  somar(y, voo(s + 1, 0.22), 0.74, 0.45);
  // copo de cabeça para baixo: pók
  somar(y, juntar([oscilar(0.09, (t) => k * (470 + 170 * Math.exp(-t / 0.01)), (t) => suave(t / 0.002) * Math.exp(-t / 0.024)), 0, 1], [placa(R, { de: 380, ate: 2300, n: 11, t60: 0.045, seca: 0.9 }), 0, 0.8]), 0.96, 1);
  somar(y, papelao(s), 1.06, 0.3);
  return acabar(y);
};
/** A lata de molho deita com estrondo, a frente encaixa, os pregadores estalam e o mastro fica vibrando. */
export const obraQuartel = (s: number): Onda => {
  const R = sorte(s, 183), y = silencio(1.75), k = varia(R, 0.05);
  somar(y, voo(s, 0.36), 0.02, 0.65); somar(y, baque(s, 0.85 * k, 0.04), 0.38, 0.7); somar(y, lata(R, { f: 262 * k, ate: 5600, n: 20, t60: 0.42, treme: 0.7, oca: 0.9 }), 0.38, 1.1);
  somar(y, juntar([lata(R, { f: 720 * k, t60: 0.1, treme: 0.1, n: 10 })], [madeira(R, 430 * k, 0.06), 0.012, 0.8]), 0.62, 0.8);
  // pregador: dois paus e a molinha no meio
  [0, 0.034, 0.066, 0.096].forEach((t, i) => somar(y, juntar([madeira(R, (900 + 110 * i) * k, 0.035)], [bater([[2500 * varia(R, 0.08), 0.3, 0.06], [3900, 0.18, 0.04]]), 0.003, 0.7]), 0.84 + t, 0.75 - 0.08 * i));
  somar(y, juntar([madeira(R, 380 * k, 0.05)], [mola({ f0: 300 * k, dur: 0.4, balanco: 17, fundo: 2.4, fica: 0.4, cai: 1, sobe: 1, pulsa: 0.5, boca: [700, 2200], foco: 5, tau: 0.11, metal: 0.2, eco: 0.1, cauda: 0.12 }, R), 0.01, 0.6]), 1.06, 0.9);
  return acabar(y);
};
/** Uma batida da mineradora: o parafuso morde a terra. */
export const broca = (s: number): Onda => {
  const R = sorte(s, 184), k = varia(R, 0.1), y = silencio(0.24);
  somar(y, oscilar(0.09, (t) => k * (170 + 260 * Math.exp(-t / 0.01)), (t) => suave(t / 0.0015) * Math.exp(-t / 0.022)), 0, 1);
  somar(y, filtrar(chiado(0.1, (t) => Math.exp(-t / 0.022), s), 'faixa', 900 * k, 0.7), 0, 1); somar(y, bater([[1240 * k, 0.22, 0.06], [2630 * k, 0.13, 0.035]]), 0.001, 0.8);
  for (let i = 0; i < 4; i++) somar(y, estalo(0.001, 1500 + 1900 * R(), 1.2, semente(R), 0.6), 0.03 + 0.12 * R(), 0.25 + 0.35 * R());
  return acabar(y);
};

// ---------- torre e quartel ----------
/** O vigia viu alguma coisa e assobia de dedo na boca: fi-fíííu. */
export const avista = (s: number): Onda => {
  const R = sorte(s, 185), k = semitons([0, 1, -1, 2, -2][s % 5]), y = silencio(0.72), d = 0.36 * varia(R, 0.08);
  const sopro = (dur: number, f: (t: number) => number, sal: number) => apito(dur, (t) => k * f(t), (t) => suave(t / 0.02) * (1 - suave((t - dur + 0.07) / 0.07)), s * 3 + sal, { largura: 0.3, ar: 0.42, corpo: [1500, 2700, 3900] });
  somar(y, sopro(0.12, (t) => 1050 + 700 * suave(t / 0.11), 1), 0, 0.8);
  somar(y, sopro(d, (t) => 1250 + 900 * suave(t / 0.13) - 620 * suave((t - d * 0.55) / (d * 0.45)), 2), 0.17, 1);
  return acabar(y);
};
/** Corneta de brinquedo, dessas de soprar no papel: o toque de entrada dos soldados de tampinha. */
export const corneta = (s: number): Onda => {
  const R = sorte(s, 186), y = silencio(0.95), base = 311 * semitons([0, 2, -2, 1, 3][s % 5]), toque = [[0, 0, 0.1], [0, 0.135, 0.1], [7, 0.27, 0.36]] as const;
  const frase = s % 3 === 1 ? ([[0, 0, 0.12], [4, 0.14, 0.12], [7, 0.28, 0.34]] as const) : s % 3 === 2 ? ([[7, 0, 0.1], [4, 0.13, 0.1], [7, 0.26, 0.14], [12, 0.42, 0.3]] as const) : toque;
  for (const [n, t, d] of frase) {
    const f = base * semitons(n) * varia(R, 0.008), v = (u: number) => suave(u / 0.012) * (1 - suave((u - d + 0.035) / 0.035)), tom = (u: number) => f * (1 - 0.1 * Math.exp(-u / 0.018)) * (1 + 0.014 * Math.sin(TAU * 6.2 * u) * suave(u / 0.16));
    const bruto = saturar(oscilar(d, tom, v, 'serra'), 2.4);
    // o papel vibra junto: um chiado que abre e fecha na mesma nota
    let p = 0; const papel = chiado(d, (u) => { p += tom(u) / 44100; return v(u) * Math.max(0, Math.sin(TAU * p)) ** 3; }, s * 7 + Math.round(t * 100));
    somar(y, juntar([filtrar(bruto, 'faixa', 930, 1.1), 0, 1], [filtrar(bruto, 'faixa', 2250, 1.5), 0, 0.85], [filtrar(bruto, 'faixa', 3700, 1.8), 0, 0.4], [filtrar(papel, 'agudo', 2300), 0, 0.5]), t, 0.8);
  }
  return acabar(y, 0.002, 0.02);
};
/** Passinhos de tampinha voltando com a carga, e a sucata largada no fim. */
export const marcha = (s: number): Onda => {
  const R = sorte(s, 187), y = silencio(0.98), k = varia(R, 0.06), passo = 0.082 * varia(R, 0.06);
  for (let i = 0; i < 8; i++) somar(y, lata(R, { f: (i % 2 ? 1180 : 1420) * k * varia(R, 0.03), ate: 7200, t60: 0.045, treme: 0.12, n: 8 }), i * passo, (i % 4 ? 0.6 : 0.95) * (0.5 + 0.5 * (i / 7)));
  return acabar(caindo(y, R, 8 * passo, 0.14, 3, 0.9));
};

// ---------- terreno novo ----------
/** Uma parede da caixa cai para fora: a fita solta, o papelão range, o ar foge e PLOFT na grama. */
export const abaCai = (s: number): Onda => {
  const R = sorte(s, 188), y = silencio(1.75), k = varia(R, 0.05), T = 0.62;
  somar(y, fita(R, 0.2), 0, 0.8); somar(y, rangido(s, { dur: 0.44, de: 62, ate: 240, f: 820, sobe: 0.4 }), 0.14, 0.75);
  somar(y, filtrar(chiado(0.34, (t) => (t / 0.34) ** 2.6, s + 1), 'faixa', (t) => 260 + 900 * (t / 0.34), 0.9), T - 0.34, 0.9);
  somar(y, saturar(juntar([bater([[88 * k, 1.2, 0.3], [163 * k, 1, 0.22], [301 * k, 0.9, 0.16], [540 * k, 0.5, 0.09]])], [filtrar(chiado(0.24, (t) => Math.exp(-t / 0.042), s), 'grave', 1900, 0.8), 0, 1.6]), 1.7), T, 1);
  // a grama reclama e a parede ainda bate duas vezes
  somar(y, filtrar(chiado(0.4, (t) => suave(t / 0.02) * Math.exp(-t / 0.1), s + 2), 'faixa', 4400, 0.7), T + 0.01, 0.45);
  [0.15, 0.24, 0.37].forEach((t, i) => somar(y, papelao(s + 13 * i), T + t * varia(R, 0.08), 0.75 - 0.2 * i));
  return acabar(y, 0.001, 0.06);
};
/** O cadeado pula, o portão range e desaba nos degraus, tábua por tábua. */
export const portaoAbre = (s: number): Onda => {
  const R = sorte(s, 189), y = silencio(2), k = varia(R, 0.05);
  somar(y, lata(R, { f: 1350, t60: 0.05, treme: 0.4, n: 8 }), 0.05, 0.4);
  somar(y, juntar([bater([[940 * k, 0.8, 0.12], [2150 * k, 0.6, 0.09], [3900 * k, 0.3, 0.06]])], [estalo(0.0014, 2900, 1, semente(R), 1.2)]), 0.25, 1);
  [0.47, 0.56, 0.62].forEach((t, i) => somar(y, lata(R, { f: 1180 * varia(R, 0.1), t60: 0.07, treme: 0.2, n: 9 }), t, 0.55 - 0.15 * i));
  somar(y, rangido(s, { dur: 0.52, de: 95, ate: 460, f: 1500, sobe: 0.6 }), 0.32, 0.85);
  somar(y, saturar(juntar([baque(s, 0.75 * k, 0.045)], [bater([[96 * k, 1, 0.28], [181 * k, 0.8, 0.2]])]), 1.5), 0.85, 1.15);
  [0, 0.045, 0.082, 0.13, 0.2, 0.29].forEach((t, i) => somar(y, madeira(R, (520 - 44 * i) * k * varia(R, 0.06), 0.13), 0.85 + t * varia(R, 0.1), 0.95 - 0.12 * i));
  return acabar(y, 0.001, 0.06);
};

// ---------- quebrar, martelar e melhorar ----------
/** Range, estala, desmonta, e uma tampinha teimosa ainda roda até parar. */
export const quebrou = (s: number): Onda => {
  const R = sorte(s, 190), y = silencio(1.7), k = varia(R, 0.07);
  somar(y, rangido(s, { dur: 0.2, de: 210, ate: 520, f: 1300 }), 0, 0.6);
  for (const [t, v] of [[0.17, 0.8], [0.215, 1.1]] as const) somar(y, juntar([estalo(0.004, 1500 * varia(R, 0.2), 0.7, semente(R), 1.6)], [madeira(R, 390 * k * varia(R, 0.2), 0.08)]), t, v);
  somar(y, chapa(R, { f: 390 * k, ate: 5200, n: 12, t60: 0.26, dz: 0.02, fz: 1700, choque: 1.4 }), 0.225, 0.95); somar(y, baque(s, k), 0.3, 0.6);
  caindo(y, R, 0.24, 0.5, 13, 0.85);
  const d = 0.5; somar(y, apito(d, (t) => k * (1320 - 860 * suave(t / d)) * (1 + 0.015 * Math.sin(TAU * 9 * t)), (t) => suave(t / 0.03) * (1 - suave((t - d + 0.12) / 0.12)), s, { largura: 0.2, ar: 0.2 }), 0.3, 0.3);
  // a tampinha: batidas cada vez mais juntas
  for (let t = 0.84, p = 0.11, v = 0.5; p > 0.018 && t < 1.6; t += p, p *= 0.83, v *= 0.93) somar(y, lata(R, { f: 1500 * k * varia(R, 0.03), ate: 7000, t60: 0.04, treme: 0, n: 7 }), t, v);
  return acabar(y);
};
/** Martelo no prego. O tom sobe a cada pancada, por conta de quem toca. */
export const martelada = (s: number): Onda => {
  const R = sorte(s, 191), k = varia(R, 0.05);
  return acabar(juntar([bater([[1790 * k, 0.6, 0.1], [3070 * k, 0.38, 0.065], [4730 * k, 0.2, 0.04]])], [bater([[232 * k, 0.9, 0.06], [505 * k, 0.7, 0.05], [980 * k, 0.4, 0.03]])], [estalo(0.0012, 2700, 0.9, semente(R), 1)], [filtrar(chiado(0.05, (t) => Math.exp(-t / 0.008), s), 'grave', 1600, 0.7), 0, 0.8]));
};
/** Subiu de nível: um estalinho e quatro sinos em escada. */
export const nivel = (s: number): Onda => {
  const R = sorte(s, 192), y = silencio(1.25), k = 1046.5 * semitons([0, 2, -2, 3, -3][s % 5]);
  somar(y, oscilar(0.08, (t) => 300 + 6400 * t, (t) => suave(t / 0.004) * Math.exp(-t / 0.025)), 0, 0.7);
  [0, 4, 7, 12].forEach((n, i) => somar(y, sino(R, k * semitons(n), i === 3 ? 0.62 : 0.24), 0.05 + 0.085 * i, 0.7 + 0.08 * i));
  [19, 24, 28].forEach((n, i) => somar(y, sino(R, k * semitons(n) * 0.5, 0.2), 0.42 + 0.055 * i, 0.22));
  return acabar(y, 0.001, 0.05);
};
/** Obra rápida: três marteladas, uma serradinha e o puf da poeira que esconde o barraco. */
export const reforma = (s: number): Onda => {
  const R = sorte(s, 193), y = silencio(1.15);
  [0.05, 0.27, 0.49].forEach((t, i) => somar(y, martelada(s * 3 + i), t, 0.7 + 0.1 * i));
  for (const [t, f] of [[0.13, 1500], [0.35, 1900]] as const) somar(y, filtrar(chiado(0.1, (u) => Math.sin(Math.PI * Math.min(1, u / 0.1)) * (0.6 + 0.4 * Math.sin(TAU * 74 * u)), s + Math.round(f)), 'faixa', f * varia(R, 0.08), 1.5), t, 0.7);
  somar(y, filtrar(chiado(0.36, (t) => suave(t / 0.02) * Math.exp(-t / 0.09), s), 'grave', (t) => 2600 - 4200 * t, 0.8), 0.7, 1.1); somar(y, oscilar(0.12, (t) => 190 - 600 * t, (t) => suave(t / 0.005) * Math.exp(-t / 0.04)), 0.7, 0.7);
  return acabar(y);
};
