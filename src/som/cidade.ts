// Sons da cidade: sucata, casas, mudança, porta trancada e as ferramentas novas da oficina.
import { misturar, suave, TAU } from '../nucleo/matematica';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, saturar, silencio, somar, type Onda } from './dsp';
import { apito, mola, placa, rangido, semitons, sorte, varia, type Sorte } from './efeitos';
import { abaAbre, lata, papelao } from './robo';

export const semente = (R: Sorte) => 1 + Math.floor(R() * 9999);
/** Uma coisinha qualquer do monte: lata, madeira, plástico ou vidro. */
export const coisinha = (R: Sorte): Onda => {
  const q = R();
  if (q < 0.34) return lata(R, { f: 640 * varia(R, 0.35), t60: 0.06 + 0.07 * R(), treme: 0.1, n: 9 });
  if (q < 0.62) return placa(R, { de: 380 * varia(R, 0.3), ate: 3600, n: 9, t60: 0.05, seca: 0.7 });
  if (q < 0.86) return juntar([bater([[1250 * varia(R, 0.3), 0.7, 0.03], [2900 * varia(R, 0.2), 0.45, 0.018]])], [estalo(0.0008, 3800, 1, semente(R), 0.5)]);
  const f = 2100 * varia(R, 0.25);
  return bater([[f, 0.4, 0.13], [f * 2.76, 0.17, 0.06]]);
};
/** Peças soltas caindo num intervalo, mais cheias no começo. */
export const caindo = (y: Onda, R: Sorte, de: number, dur: number, n: number, vol: number): Onda => { for (let i = 0; i < n; i++) somar(y, coisinha(R), de + dur * ((i + 0.8 * R()) / n) ** 1.15, vol * (0.45 + 0.55 * R())); return y; };

/** A mão revira o monte: um arrasto de tralha e o que rola depois. */
export const cavar = (s: number): Onda => {
  const R = sorte(s, 160), d = 0.27 * varia(R, 0.18), y = silencio(d + 0.42), k = varia(R, 0.12);
  somar(y, filtrar(chiado(d, (t) => suave(t / 0.03) * (1 - suave((t - d * 0.55) / (d * 0.45))) * (0.55 + 0.45 * Math.sin(TAU * 19 * t)), s), 'faixa', (t) => k * (1500 + 1700 * (t / d)), 0.9), 0, 0.75);
  return acabar(caindo(y, R, 0.01, d + 0.1, 8 + Math.floor(R() * 4), 0.85));
};
/** Achou! Um estalo e duas notas que sobem. */
export const achado = (s: number): Onda => {
  const R = sorte(s, 161), k = semitons([0, 2, 4, -2, 3][s % 5]), nota = (f: number, t60: number) => juntar([bater([[f * k, 0.8, t60], [f * k * 2.76, 0.16, 0.1], [f * k * 5.4, 0.06, 0.05]])], [estalo(0.0009, 4600, 1, semente(R), 0.25)]);
  return acabar(juntar([oscilar(0.05, (t) => k * (380 + 6800 * t), (t) => suave(t / 0.003) * Math.exp(-t / 0.02)), 0, 0.7], [nota(1318.5, 0.26), 0.05 * varia(R, 0.1), 0.75], [nota(1975.5, 0.5), 0.135 * varia(R, 0.08), 0.85]));
};
/** A caixa do jogo cai no quintal: um baque oco de papelão grande e as abas batendo atrasadas. */
export const caixaCai = (s: number): Onda => {
  const R = sorte(s, 162), y = silencio(1.5), k = varia(R, 0.06);
  somar(y, saturar(juntar([bater([[96 * k, 1.2, 0.3], [171 * k, 0.9, 0.22], [318 * k, 0.8, 0.16], [560 * k, 0.45, 0.09]])], [filtrar(chiado(0.2, (t) => Math.exp(-t / 0.035), s), 'grave', 1700, 0.8), 0, 1.5]), 1.6));
  [0.13, 0.19, 0.31, 0.38].forEach((t, i) => somar(y, papelao(s + 11 * i), t * varia(R, 0.1), 0.75 - 0.14 * i));
  return acabar(caindo(y, R, 0.42, 0.5, 5, 0.25), 0.001, 0.05);
};
/** Fita adesiva puxada do rolo. */
export const fita = (R: Sorte, d: number): Onda => {
  const y = silencio(d); let f = 330 * varia(R, 0.1);
  for (let t = 0.002; t < d; t += varia(R, 0.35) / f) { f *= 1.012; somar(y, estalo(0.0008, 2600 + 2200 * R(), 0.9, semente(R), 0.4 + 0.5 * R()), t, suave(t / 0.02) * suave((d - t) / 0.03)); }
  return acabar(filtrar(y, 'agudo', 900));
};
/** A caixa desce dobrada, bate, abre e ganha fita. Acompanha a montagem em cena. */
export const casaPapelao = (s: number): Onda => {
  const R = sorte(s, 163), y = silencio(1.55);
  somar(y, filtrar(chiado(0.37, (t) => 0.5 * (t / 0.37) ** 2, s), 'faixa', (t) => 620 + 1500 * (t / 0.37), 1.3), 0, 0.7);
  somar(y, papelao(s), 0.37, 1.1); somar(y, abaAbre(s), 0.5, 0.95);
  [0.76, 0.93, 1.06].forEach((t, i) => somar(y, placa(R, { de: 240 + 60 * i, ate: 1900, n: 12, t60: 0.05, seca: 0.9, toque: 1700 }), t, 0.8 - 0.2 * i));
  somar(y, fita(R, 0.2 * varia(R, 0.15)), 1.13, 0.75);
  return acabar(y);
};
/** O carretel vem rolando, tomba em pé e recebe a forminha na cabeça. Acompanha a montagem em cena. */
export const casaCarretel = (s: number): Onda => {
  const R = sorte(s, 164), y = silencio(1.5), k = varia(R, 0.06);
  const madeira = (f: number, t60: number) => juntar([bater([[f, 0.9, t60], [f * 2.31, 0.5, t60 * 0.6], [f * 4.05, 0.22, t60 * 0.35]])], [estalo(0.0014, 1900 * k, 0.9, semente(R), 0.6)]);
  for (let t = 0.02, d = 0.036; t < 0.6; t += d, d *= 1.06) somar(y, madeira(430 * k * varia(R, 0.1), 0.05), t, 0.2 + 0.35 * Math.sin((Math.PI * t) / 0.62));
  somar(y, filtrar(chiado(0.62, (t) => 0.4 * Math.sin((Math.PI * t) / 0.62), s), 'faixa', 420, 1), 0, 0.8);
  somar(y, madeira(300 * k, 0.13), 0.66, 0.8); somar(y, juntar([madeira(238 * k, 0.2)], [placa(R, { de: 260, ate: 2300, n: 14, t60: 0.09, seca: 0.9 }), 0, 0.9]), 0.85, 1.2); somar(y, madeira(262 * k, 0.1), 0.965, 0.4);
  // papel de brigadeiro
  somar(y, juntar([filtrar(chiado(0.09, (t) => Math.exp(-t / 0.016), s + 5), 'faixa', 3300, 0.7), 0, 1.2], [bater([[720 * k, 0.4, 0.03]])]), 1.155, 0.8);
  return acabar(y);
};
/** Bolinhas de gude entregues numa lata, uma atrás da outra, e o sininho do troco. */
export const compra = (s: number): Onda => {
  const R = sorte(s, 165), y = silencio(1.25), n = 5 + (s % 3); let t = 0.01, d = 0.085;
  for (let i = 0; i < n; i++, t += d * varia(R, 0.12), d *= 0.84) { const f = 2050 * varia(R, 0.08); somar(y, juntar([bater([[f, 0.55, 0.09], [f * 2.76, 0.2, 0.04]])], [lata(R, { f: 760 * varia(R, 0.05), t60: 0.16, treme: 0.1, n: 10 }), 0.001, 0.75]), t, 0.8); }
  const f = 2349 * semitons([0, 2, -1, 3, -2][s % 5]);
  somar(y, juntar([bater([[f, 0.8, 0.75], [f * 2.68, 0.2, 0.3], [f * 5.1, 0.07, 0.12]])], [estalo(0.001, 5200, 1, s, 0.4)]), t + 0.05, 0.65);
  return acabar(y);
};
/** Chegou de mudança: a mala no chão, os dois fechos e a campainha de brinquedo. */
export const mudanca = (s: number): Onda => {
  const R = sorte(s, 166), y = silencio(1.75), k = semitons([0, -2, 2, 3, -3][s % 5]);
  somar(y, juntar([placa(R, { de: 190, ate: 1700, n: 14, t60: 0.08, seca: 0.95 })], [lata(R, { f: 900, t60: 0.05, treme: 0, n: 7 }), 0.03, 0.35]), 0, 0.9);
  for (const t of [0.21, 0.3 * varia(R, 0.05)]) somar(y, juntar([bater([[1900 * varia(R, 0.05), 0.7, 0.028], [3700, 0.4, 0.016]])], [estalo(0.0008, 4400, 1.2, semente(R), 0.6)]), t, 0.7);
  [[659.25, 0.5], [523.25, 0.74]].forEach(([f, t], i) => somar(y, bater([[f * k * 2, 0.75, i ? 0.8 : 0.45], [f * k * 4.01, 0.2, 0.3], [f * k * 5.43, 0.24, 0.2], [f * k * 8.9, 0.08, 0.08]]), t, 0.75));
  return acabar(y, 0.001, 0.05);
};
/** Porta de papelão trancada com fita: três sacudidas e nada. */
export const portaTrancada = (s: number): Onda => {
  const R = sorte(s, 167), y = silencio(0.95);
  let t = 0;
  for (let i = 0; i < 4; i++, t += (0.115 + 0.012 * i) * varia(R, 0.14)) somar(y, juntar([papelao(s * 3 + i), 0, 0.8], [lata(R, { f: 1050 * varia(R, 0.05), t60: 0.05, treme: 0, n: 7 }), 0.012, 0.5]), t, i === 3 ? 0.55 : 1 - 0.1 * i);
  return acabar(somar(y, rangido(s, { dur: 0.34, de: 130, ate: 330, f: 1350 }), 0.46, 0.4));
};
/** Cofrinho vazio: um botão sozinho balança duas vezes, e o assobio desiste. */
export const semBolinhas = (s: number): Onda => {
  const R = sorte(s, 168), y = silencio(1.05), k = varia(R, 0.06);
  for (const [t, v] of [[0, 1], [0.075, 0.55], [0.2, 0.95], [0.27, 0.5]]) somar(y, juntar([lata(R, { f: 980 * k * varia(R, 0.03), t60: 0.09, treme: 0.1, n: 9 })], [bater([[2650 * varia(R, 0.06), 0.5, 0.03]])]), t * varia(R, 0.05), v);
  const d = 0.46 * varia(R, 0.1);
  somar(y, apito(d, (t) => k * (980 - 560 * suave(t / d)) * (1 + 0.012 * Math.sin(TAU * 7 * t)), (t) => suave(t / 0.03) * (1 - suave((t - d + 0.12) / 0.12)), s, { largura: 0.3, ar: 0.3, corpo: [900, 1900, 3300] }), 0.42, 0.42);
  return acabar(y);
};
/** Giz no papelão: alguém escreve um nome curto. */
export const giz = (s: number): Onda => {
  const R = sorte(s, 169), y = silencio(1.1); let t = 0.01;
  for (let i = 0; i < 7; i++) {
    const d = (0.05 + 0.07 * R()) * (i % 3 ? 1 : 1.3), f = 2500 * varia(R, 0.3), sobe = R() < 0.5 ? 0.35 : -0.25;
    somar(y, juntar([filtrar(chiado(d, (u) => suave(u / 0.008) * (1 - suave((u - d + 0.02) / 0.02)) * (0.6 + 0.4 * Math.sin(TAU * 63 * u)), s * 31 + i), 'faixa', (u) => f * (1 + sobe * (u / d)), 1.5), 0, 1.1], [bater([[330 * varia(R, 0.1), 0.5, 0.03], [790, 0.3, 0.02]]), 0, 0.7]), t, 0.8);
    t += d + 0.025 + 0.05 * R();
  }
  return acabar(y);
};

// ---------- ferramentas ----------
/** Uma esfregada de esponja molhada: espuma, borracha e bolhinhas. */
export const esponja = (s: number): Onda => {
  const R = sorte(s, 170), d = 0.21 * varia(R, 0.15), y = silencio(d + 0.1), k = varia(R, 0.14), corpo = (t: number) => Math.sin(Math.PI * Math.min(1, t / d)) ** 0.8;
  somar(y, filtrar(filtrar(chiado(d, (t) => corpo(t) * (0.7 + 0.3 * Math.sin(TAU * 31 * t)), s), 'agudo', 450), 'grave', (t) => k * misturar(1500, 4200, corpo(t)), 0.8), 0, 0.55);
  // a espuma: estouros miúdos por cima do arrasto, e duas bolhas maiores
  for (let i = 0; i < 46; i++) { const t = R() * (d + 0.05); somar(y, estalo(0.0009 + 0.003 * R() * R(), 900 + 4200 * R(), 1 + 2.5 * R(), semente(R), 1), t, (0.1 + 0.5 * R() ** 2) * (0.4 + corpo(t))); }
  for (let i = 0; i < 3; i++) { const f = (380 + 420 * R()) * k, v = 0.016; somar(y, oscilar(v * 3, (t) => f * (1 + (t / v) * 0.35), (t) => suave(t / 0.002) * Math.exp(-t / v)), 0.02 + R() * d, 0.3); }
  return acabar(y);
};
/** Sacudida de quem saiu do banho: orelhas ou lata batendo e pingos para todo lado. */
export const sacode = (s: number): Onda => {
  const R = sorte(s, 171), y = silencio(1.1), ritmo = 12.5 * varia(R, 0.1), forca = (t: number) => Math.sin(Math.PI * Math.min(1, (t + 0.05) / 0.9)) ** 0.8, k = varia(R, 0.1);
  // orelhas molhadas batendo: um só chiado que pulsa, macio, sem estalo na entrada
  const bate = (u: number) => { const p = (u * ritmo) % 1; return p < 0.16 ? suave(p / 0.16) : Math.exp(-(p - 0.16) / 0.2); };
  somar(y, filtrar(chiado(0.86, (u) => forca(u) * bate(u), s), 'faixa', (u) => k * (Math.floor(u * ritmo) % 2 ? 900 : 1350), 0.7), 0, 0.9);
  // o leque de água acompanha, um tiquinho atrasado
  somar(y, filtrar(filtrar(chiado(1, (u) => forca(u) * (0.25 + 0.75 * bate(Math.max(0, u - 0.03))), s + 7), 'agudo', 2400), 'grave', 7500), 0.02, 0.32);
  // respingos: gotas que sobem de tom, de vários tamanhos, até a última
  for (let i = 0; i < 46; i++) { const t = 0.08 + 0.98 * R() ** 0.9, q = R(), v = 0.004 + 0.011 * q, f = (2600 - 1700 * q) * varia(R, 0.2); somar(y, oscilar(v * 3, (u) => f * (1 + (u / v) * 0.28), (u) => suave(u / 0.001) * Math.exp(-u / v)), t, (0.06 + 0.3 * R() ** 2) * (0.4 + forca(t))); }
  return acabar(y, 0.004, 0.06);
};
/** Martelinho de borracha na lata: um bong redondo com a chapa cantando. */
export const martelo = (s: number): Onda => {
  const R = sorte(s, 172), k = varia(R, 0.06);
  return acabar(juntar(
    // a borracha: um tum curto, sem nota que fique
    [oscilar(0.1, (t) => k * (150 + 210 * Math.exp(-t / 0.013)), (t) => suave(t / 0.001) * Math.exp(-t / 0.024)), 0, 1.15],
    [filtrar(chiado(0.045, (t) => Math.exp(-t / 0.008), s), 'grave', 1500, 0.7), 0, 1.1],
    // a chapa: canta torto e breve
    [lata(R, { f: 610 * k, t60: 0.2, treme: 0.5, toque: 0.6 }), 0.001, 0.85],
    [placa(R, { de: 460 * k, ate: 5200, n: 16, t60: 0.075, seca: 0.5 }), 0.001, 0.5],
  ));
};
/** O amassado some aqui e brota ali: póin. */
export const galo = (s: number): Onda => {
  const R = sorte(s, 173), k = varia(R, 0.09);
  return acabar(juntar(
    [oscilar(0.07, (t) => k * (240 + 4300 * t), (t) => suave(t / 0.003) * (1 - suave((t - 0.045) / 0.025)), 'triangulo'), 0, 0.8],
    [mola({ f0: 330 * k, dur: 0.36 * varia(R, 0.1), balanco: 15 * varia(R, 0.12), fundo: 4, fica: 0.5, cai: 2, sobe: 6, pulsa: 0.55, boca: [700, 2600], foco: 6, tau: 0.11, metal: 0.5, eco: 0.15, cauda: 0.12 }, R), 0.03, 0.8],
    [lata(R, { f: 980 * k, t60: 0.12, treme: 0.2, n: 9 }), 0.026, 0.5],
  ));
};
/** Pincel carregado de tinta: lambuza, alisa e larga uma gotinha. */
export const pincel = (s: number): Onda => {
  const R = sorte(s, 174), d = 0.3 * varia(R, 0.14), y = silencio(d + 0.12), k = varia(R, 0.1);
  for (const [t, v] of [[0, 0.75], [d * 0.44, 1]]) { const e = d * 0.56; somar(y, filtrar(chiado(e, (u) => Math.sin(Math.PI * (u / e)) ** 1.3, s * 7 + Math.round(t * 99)), 'faixa', (u) => k * misturar(700, 2500, u / e), 1.3), t, v); }
  somar(y, filtrar(chiado(0.05, (t) => Math.exp(-t / 0.012), s + 3), 'grave', 700, 1), 0, 1.4);
  const f = 860 * k; somar(y, oscilar(0.05, (t) => f * (1 + 17 * t), (t) => suave(t / 0.003) * Math.exp(-t / 0.012)), d + 0.02, 0.6);
  return acabar(y);
};
/** O pincel mergulha no pote: glop. */
export const pote = (s: number): Onda => {
  const R = sorte(s, 175), k = varia(R, 0.13), glop = (de: number, ate: number, d: number) => oscilar(d, (t) => k * misturar(de, ate, suave(t / d)), (t) => suave(t / 0.006) * (1 - suave((t - d * 0.55) / (d * 0.45))));
  return acabar(juntar([filtrar(chiado(0.06, (t) => Math.exp(-t / 0.014), s), 'grave', 1100, 0.9), 0, 0.8], [glop(420, 250, 0.07), 0.01, 0.8], [glop(300, 890, 0.085), 0.085 * varia(R, 0.1), 1], [glop(700, 1250, 0.03), 0.18, 0.35], [bater([[1650 * k, 0.4, 0.07], [3400 * k, 0.15, 0.03]]), 0.002, 0.45]));
};
/** Um dente da chave grande: clac, com a mola reclamando atrás. */
export const chaveGrande = (s: number): Onda => {
  const R = sorte(s, 176), k = varia(R, 0.05);
  return acabar(juntar([placa(R, { de: 520 * k, ate: 3900, n: 12, t60: 0.045, seca: 0.7 })], [estalo(0.0012, 2300 * k, 1.1, s, 0.9)], [placa(R, { de: 760 * k, ate: 4600, n: 8, t60: 0.03, seca: 0.6 }), 0.032 * varia(R, 0.15), 0.6], [oscilar(0.09, (t) => 210 * k * (1 + 1.1 * t), (t) => suave(t / 0.004) * Math.exp(-t / 0.028), 'serra'), 0.004, 0.22]));
};
/** Corda no fim: a mola range, estica e avisa que chega. */
export const cordaCheia = (s: number): Onda => {
  const R = sorte(s, 177), k = varia(R, 0.05);
  return acabar(juntar([rangido(s, { dur: 0.42, de: 150, ate: 700, f: 2100, sobe: 0.5 }), 0, 0.75], [mola({ f0: 520 * k, dur: 0.7, balanco: 11 * varia(R, 0.1), fundo: 1.4, fica: 0.6, cai: 1, sobe: 1, pulsa: 0.5, boca: [900, 2800], foco: 5, tau: 0.22, metal: 0.9, eco: 0.35, cauda: 0.3 }, R), 0.4, 0.8], [bater([[1568 * k, 0.6, 0.5], [1568 * k * 2.76, 0.16, 0.2]]), 0.41, 0.6]), 0.001, 0.05);
};
