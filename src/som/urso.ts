// Sons do urso de pelúcia: pano que abafa tudo, ronco com apito e as três peças que vivem dentro dele, como nos ursos antigos:
// um apito na barriga, uma caixinha que rosna quando ele inclina e um chocalho que toca quando ele se levanta.
import { misturar, suave, TAU } from '../nucleo/matematica';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, realcar, saturar, silencio, somar, type Curva, type Onda } from './dsp';
import { apito, pontos, sorte, varia } from './efeitos';
import type { Fala } from './fala';
import { hertz } from './musica';
import { toco } from './robo';
import { TIMBRES, falarCom, type Timbre } from './voz';

/** Voz dele: a garganta fala lá dentro e o pano segura os agudos. */
export const falarUrso = (f: Fala, s = 1, T: Timbre = TIMBRES.urso, corta = 2900): Onda => acabar(filtrar(filtrar(falarCom(f, T, s), 'grave', corta, 0.6), 'agudo', 150), 0.004, 0.05);
const abafar = (y: Onda, f = 1500): Onda => filtrar(y, 'grave', f, 0.65);

/** Puxando o ar: uma garganta grave demais para ser voz, que bate em vez de cantar. Os números saíram de uma busca comparando com roncos de verdade. */
export const puxaAr = (s: number, dur = 0.8): Onda => {
  const R = sorte(s, 90), k = varia(R, 0.12), f: Fala = { tipo: 'urSonho', dur, silabas: [{ t: 0.004, d: dur, c: 'h', v: 'ã', f0: 53 * k, f1: 38 * k, forca: 1, raspa: 0.68, sopro: 0.47, tremor: 0.31, vel: 12.4 * varia(R, 0.15) }] };
  return filtrar(filtrar(falarCom(f, { boca: 1.3, sopro: 0, mola: 0, corpo: 640, brilho: 3500, bamba: 1.1 }, s), 'grave', 1900, 0.6), 'agudo', 90);
};
export const ronco = (s: number): Onda => {
  const R = sorte(s, 91), k = varia(R, 0.1), d = 0.74 * varia(R, 0.08), jeito = s % 4;
  // quatro apitos: sobe, desce, treme e o que engasga no meio
  const f = [pontos(0, 720, d * 0.5, 860, d, 1330), pontos(0, 1240, d * 0.3, 1290, d, 760), pontos(0, 900, d * 0.5, 1120, d, 930), pontos(0, 820, d * 0.42, 1010, d * 0.46, 1420, d, 1080)][jeito];
  const vol: Curva = (t) => 0.55 * suave(t / 0.09) * (1 - suave((t - d + 0.2) / 0.2)) * (jeito === 3 && t > d * 0.4 && t < d * 0.47 ? 0.1 : 1);
  const assobio = apito(d, (t) => k * f(t) * (1 + (jeito === 2 ? 0.05 : 0.014) * Math.sin(TAU * (jeito === 2 ? 9 : 5.5) * t)), vol, s, { largura: 0.38, ar: 0.55, corpo: [1000, 1900, 3200] });
  return acabar(juntar([puxaAr(s), 0.03, 1.5], [assobio, 0.99, 0.34]), 0.01, 0.05);
};

// ---------- pano ----------
/** Queda de pano: quase só peso, e o ar do enchimento saindo depois. */
export const fumf = (s: number): Onda => {
  const R = sorte(s, 92), k = varia(R, 0.1);
  const peso = oscilar(0.2, (t) => k * (120 + 150 * Math.exp(-t / 0.018)), (t) => suave(t / 0.004) * Math.exp(-t / 0.04)), pano = filtrar(chiado(0.28, (t) => suave(t / 0.005) * Math.exp(-t / 0.045), s), 'grave', 900 * k, 0.7), ar = filtrar(chiado(0.4, (t) => suave((t - 0.02) / 0.06) * Math.exp(-t / 0.1), s + 9), 'faixa', (t) => Math.max(500, 1500 - 2600 * t), 0.9);
  return acabar(juntar([peso, 0, 0.7], [pano, 0, 2.4], [ar, 0, 1.2], [apito(0.11, pontos(0, 620 * k, 0.1, 460 * k), (t) => 0.3 * suave(t / 0.02) * (1 - suave((t - 0.05) / 0.06)), s, { ar: 0.5, corpo: [800, 1500, 2600] }), 0.05, s % 3 ? 0.35 : 0.9]), 0.001, 0.05);
};
export const passoFofo = (s: number): Onda => {
  const R = sorte(s, 93), k = varia(R, 0.12);
  return acabar(juntar([filtrar(chiado(0.14, (t) => suave(t / 0.008) * Math.exp(-t / 0.028), s), 'grave', 760 * k, 0.8), 0, 1.5], [bater([[190 * k, 0.5, 0.07], [360 * k, 0.4, 0.05]])], [filtrar(chiado(0.12, (t) => suave((t - 0.03) / 0.03) * Math.exp(-t / 0.05), s + 3), 'faixa', 1700 * k, 1), 0, 0.22]), 0.001, 0.03);
};
/** Tapinha de pata acolchoada. */
export const tapinha = (s: number): Onda => { const R = sorte(s, 94), k = varia(R, 0.12); return acabar(juntar([filtrar(chiado(0.1, (t) => suave(t / 0.003) * Math.exp(-t / 0.018), s), 'faixa', 620 * k, 0.8), 0, 1.6], [bater([[245 * k, 0.6, 0.055], [430 * k, 0.4, 0.04]])])); };
/** O apito da barriga: aperta, some um instante e volta com o ar. Mais lento e rouco que o da Bolinhas, porque tem um urso inteiro em volta. */
export const fuic = (s: number): Onda => {
  const R = sorte(s, 95), k = varia(R, 0.09), d = 0.145 * varia(R, 0.15), d2 = 0.23 * varia(R, 0.12), f = 1480 * k, op = { largura: 0.11, ar: 0.07, corpo: [1090, 2290, 3700], raspa: 0.64 };
  const entra = apito(d, pontos(0, f * 0.6, d * 0.4, f, d, f * 0.9), (t) => suave(t / 0.008) * (1 - suave((t - d + 0.025) / 0.025)), s, op), sai = apito(d2, pontos(0, f, d2, f * 0.6), (t) => 0.6 * suave(t / 0.03) * (1 - suave((t - d2 * 0.5) / (d2 * 0.5))), s + 40, { ...op, ar: 0.14 });
  return acabar(abafar(saturar(juntar([entra], [sai, d + 0.045, 0.8]), 1.5), 5600));
};
/** A caixinha que rosna quando o urso inclina: um fole empurra o ar por uma palheta e sai um "mué" de bicho de brinquedo. */
export const rosna = (s: number): Onda => {
  const R = sorte(s, 96), k = varia(R, 0.08), d = 0.84 * varia(R, 0.1), f = 318 * k, comum = { raspa: 0.62, sopro: 0.48, tremor: 0.09, vel: 23.5 };
  const y = falarCom({ tipo: 'urForca', dur: d, silabas: [{ t: 0.004, d: d / 2, c: 'm', v: 'ó', v2: 'é', f0: f * 0.8, f1: f, forca: 1, ...comum }, { t: 0.004 + d / 2, d: d / 2, c: '', v: 'é', v2: 'ô', f0: f, f1: f * 0.6, forca: 0.9, ...comum }] }, { boca: 1.27, sopro: 0, mola: 0, corpo: 690, brilho: 1230, bamba: 0.7 }, s);
  return acabar(filtrar(y, 'grave', 2200, 0.6), 0.004, 0.05);
};
/** O chocalho de dentro: ele se levanta tocando, como joão-bobo. */
export const chocalho = (s: number): Onda => {
  const R = sorte(s, 97), y = silencio(1.5), esc = [0, 4, 7, 12, 16, 19];
  // toca quando ele passa pelo meio: as batidas seguem o balanço, cada vez mais juntas e fracas
  [0.05, 0.13, 0.4, 0.47, 0.67, 0.86, 0.98].forEach((t, i) => { const f = hertz(74 + esc[Math.floor(R() * esc.length)]); somar(y, juntar([bater([[f, 0.8, 0.5], [f * 2.71, 0.22, 0.16], [f * 5.2, 0.08, 0.05]])], [estalo(0.001, 3600, 1, s * 7 + i, 0.25)]), t * varia(R, 0.05), 0.95 - 0.1 * i); });
  return acabar(realcar(abafar(y, 4200), 900, 1, 0.3), 0.001, 0.08);
};
export const esticaPano = (s: number): Onda => {
  const R = sorte(s, 98), d = 0.44 * varia(R, 0.12), y = silencio(d + 0.1);
  for (let t = 0.01; t < d; t += (1 / misturar(55, 190, (t / d) ** 1.5)) * varia(R, 0.35)) { const k = 1 + 0.7 * (t / d); somar(y, bater([[520 * k, 0.5, 0.02], [1180 * k, 0.34, 0.014], [2300 * k, 0.14, 0.008]]), t, (0.4 + 0.6 * (t / d)) * varia(R, 0.4)); }
  return acabar(juntar([y], [filtrar(chiado(d, (t) => 0.5 * suave(t / 0.05) * (t / d), s), 'faixa', (t) => 900 + 1500 * (t / d), 1.2)]), 0.002, 0.03);
};
export const cocaPano = (s: number): Onda => {
  const R = sorte(s, 99), y = silencio(0.95);
  for (let i = 0; i < 6; i++) somar(y, filtrar(chiado(0.12, (t) => suave(t / 0.03) * (1 - suave((t - 0.05) / 0.06)) * (0.6 + 0.4 * Math.sin(TAU * 90 * t)), s * 6 + i), 'faixa', (i % 2 ? 1500 : 1150) * varia(R, 0.08), 1.1), 0.02 + i * 0.148 * varia(R, 0.05), i % 2 ? 0.8 : 1);
  return acabar(y);
};

// ---------- touca, bolha e espirro ----------
/** O pompom entrando de uma vez na boca. */
export const fup = (s: number): Onda => {
  const R = sorte(s, 100), k = varia(R, 0.09), ar = filtrar(chiado(0.34, (t) => suave(t / 0.24) ** 2 * (1 - suave((t - 0.3) / 0.03)), s), 'faixa', (t) => k * (600 + 3600 * (t / 0.32) ** 2), 2);
  const rolha = oscilar(0.1, (t) => k * (820 - 5200 * Math.min(0.09, t)), (t) => suave(t / 0.003) * Math.exp(-t / 0.026), 'triangulo');
  return acabar(juntar([ar, 0, 1.3], [rolha, 0.31, 1], [filtrar(chiado(0.08, (t) => Math.exp(-t / 0.013), s + 1), 'grave', 900), 0.31, 0.9]), 0.004, 0.02);
};
/** Sai como rolha e o pano chicoteia. */
export const plop = (s: number): Onda => {
  const R = sorte(s, 101), k = varia(R, 0.1);
  return acabar(juntar([oscilar(0.13, (t) => k * (300 + 900 * suave(t / 0.05)), (t) => suave(t / 0.003) * Math.exp(-t / 0.034)), 0, 1.1], [estalo(0.003, 900, 0.9, s, 0.8)], [filtrar(chiado(0.3, (t) => suave((t - 0.05) / 0.08) * (1 - suave((t - 0.16) / 0.12)), s + 5), 'faixa', (t) => 700 + 4200 * Math.sin(Math.PI * Math.min(1, t / 0.3)), 1.6), 0.02, 0.5]), 0.001, 0.03);
};
export const ploc = (s: number): Onda => { const R = sorte(s, 102), k = varia(R, 0.14); return acabar(juntar([oscilar(0.06, (t) => k * (620 + 2100 * suave(t / 0.018)), (t) => suave(t / 0.0015) * Math.exp(-t / 0.011)), 0, 1], [estalo(0.0011, 3400, 1, s, 0.5)], [filtrar(chiado(0.05, (t) => Math.exp(-t / 0.01), s), 'agudo', 3000), 0.002, 0.12])); };
/** TCHUM: uma voz grave que, na hora do espirro, sai fininha. O apito da barriga dispara junto. */
export const tchum = (s: number): Onda => {
  const R = sorte(s, 103), k = varia(R, 0.07), comum = { raspa: 0.36, sopro: 0.79 };
  const boca = falarCom({ tipo: 'urAh', dur: 0.26, silabas: [{ t: 0.004, d: 0.08, c: 't', v: 'i', v2: 'u', f0: 500 * k, f1: 425 * k, forca: 1, ...comum }, { t: 0.084, d: 0.175, c: '', v: 'u', v2: 'ô', f0: 425 * k, f1: 250 * k, forca: 0.9, ...comum }] }, { boca: 1.4, sopro: 0, mola: 0, corpo: 700, brilho: 5500, bamba: 0.6 }, s);
  const jato = filtrar(chiado(0.5, (t) => suave(t / 0.006) * (Math.exp(-t / 0.15) + 0.49 * Math.exp(-t / 0.18)), s), 'faixa', (t) => 4200 * Math.exp(-t / 0.25) + 500, 2.1), foge = apito(0.6, pontos(0, 900 * k, 0.1, 1500 * k, 0.58, 2500 * k), (t) => 0.4 * suave((t - 0.04) / 0.08) * Math.exp(-t / 0.22), s + 3, { largura: 0.4, ar: 0.4 });
  return acabar(juntar([saturar(juntar([boca], [jato, 0, 2.7]), 2.6)], [foge, 0.28, 0.24]), 0.001, 0.06);
};

// ---------- vassoura e folhas ----------
export const varrida = (s: number): Onda => {
  const R = sorte(s, 104), d = 0.46 * varia(R, 0.1), v: Curva = (t) => Math.sin(Math.PI * Math.min(1, t / d)) ** 1.3, y = filtrar(chiado(d, (t) => v(t), s), 'faixa', (t) => 2300 + 1500 * (t / d), 0.6);
  for (let i = 0; i < 30; i++) { const t = R() * d, m = 0.003 * (0.5 + R()); somar(y, filtrar(chiado(m * 4, (u) => Math.exp(-u / m), s * 17 + i), 'faixa', 2600 * (0.5 + 1.2 * R()), 1), t, 1.4 * R() * v(t)); }
  return acabar(y, 0.01, 0.05);
};
export const folhasVoam = (s: number): Onda => {
  const R = sorte(s, 105), y = filtrar(chiado(1.25, (t) => suave(t / 0.2) * Math.exp(-Math.max(0, t - 0.2) / 0.36), s), 'faixa', (t) => 3300 * (0.5 + suave(t / 0.2)) * (1 - 0.4 * suave((t - 0.2) / 0.7)), 0.9);
  for (let i = 0; i < 105; i++) { const t = 0.02 + R() ** 1.75 * 1.05, m = 0.0035 * (0.5 + R()); somar(y, filtrar(chiado(m * 4, (u) => Math.exp(-u / m), s * 91 + i), 'faixa', 3500 * (0.5 + 1.2 * R()), 1), t, 3.6 * R() * Math.exp(-t / 0.6)); }
  return acabar(y, 0.01, 0.1);
};
/** Cabo de vassoura no chão: bate, quica e assenta. */
export const vassouraCai = (s: number): Onda => {
  const pau = (n: number): Onda => toco(s * 5 + n);
  return acabar(juntar([pau(0)], [pau(1), 0.15, 0.5], [pau(2), 0.245, 0.28], [pau(3), 0.3, 0.14], [varrida(s), 0.01, 0.25]));
};

// ---------- no vidro ----------
export const abracaVidro = (s: number): Onda => { const R = sorte(s, 107), k = varia(R, 0.07); return acabar(juntar([fumf(s), 0, 1], [bater([[610 * k, 0.5, 0.16], [1490 * k, 0.3, 0.1], [2870 * k, 0.14, 0.05]]), 0.004, 0.7], [fuic(s + 2), 0.07, 0.6]), 0.001, 0.05); };
/** Focinho escorregando no vidro: um guincho que desce aos trancos. */
export const escorrega = (s: number): Onda => {
  const R = sorte(s, 108), d = 0.72 * varia(R, 0.08), k = varia(R, 0.08), a = R() * 6, treme: Curva = (t) => 0.5 + 0.5 * Math.sin(TAU * (10 * t - 2.5 * t * t) + a);
  const y = oscilar(d, (t) => k * (1180 - 520 * (t / d)) * (1 + 0.05 * treme(t)), (t) => suave(t / 0.03) * (1 - suave((t - d + 0.12) / 0.12)) * (0.25 + 0.75 * treme(t)), 'triangulo');
  return acabar(realcar(juntar([y, 0, 0.8], [filtrar(chiado(d, (t) => 0.3 * treme(t) * (1 - t / d), s), 'faixa', 1900 * k, 2)]), 2300, 3, 0.7), 0.006, 0.05);
};
