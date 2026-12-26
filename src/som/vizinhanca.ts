// Sons da vida na rua e dentro das casas: blocos encaixando, travesseirada, torta, corneta, valsa triste, briga em nuvem e festa.
import { suave, TAU } from '../nucleo/matematica';
import { caindo, semente } from './cidade';
import { TAXA, acabar, bater, chiado, estalo, filtrar, juntar, oscilar, passarPelaMola, saturar, silencio, somar, type Onda } from './dsp';
import { apito, boing, buzina, cabecada, mola, pontos, semitons, sorte, varia } from './efeitos';
import { falaDaTurma } from './turma';
import { corda, hertz } from './musica';
import { lata, toco } from './robo';
import { fumf, tapinha } from './urso';
import { TIMBRES, falarCom } from './voz';

const sopro = (d: number, f0: number, f1: number, s: number, v = 1): Onda => filtrar(chiado(d, (t) => v * Math.sin((Math.PI * t) / d) ** 1.4, s), 'faixa', (t) => f0 + ((f1 - f0) * t) / d, 1.1);
const sino = (f: number, t60 = 0.7): Onda => bater([[f, 0.8, t60], [f * 2.76, 0.18, 0.14], [f * 5.4, 0.07, 0.05]]);

/** O "clique" do bloco: dois estalos de plástico oco, o segundo mais fundo. Cada variação sobe um tom, para a sequência virar melodia. */
export const bloco = (s: number): Onda => {
  const R = sorte(s, 301), k = semitons([0, 2, 4, 5, 7, 9, 11, 12][(s - 1) % 8]) * varia(R, 0.01), c = (f: number, v: number) => juntar([bater([[f, 0.8 * v, 0.035], [f * 1.9, 0.5 * v, 0.022], [f * 3.3, 0.22 * v, 0.012]])], [estalo(0.0009, 3800, 1.2, semente(R), 0.7 * v)]);
  return acabar(juntar([c(980 * k, 0.55)], [c(620 * k, 1), 0.045], [bater([[1240 * k, 0.3, 0.16]]), 0.05]));
};
export const blocosCaem = (s: number): Onda => { const R = sorte(s, 302), y = silencio(1.15); for (let i = 0; i < 22; i++) { const u = i / 22, f = 520 + 900 * R(); somar(y, juntar([bater([[f, 0.7, 0.05], [f * 2.2, 0.35, 0.025]])], [estalo(0.001, 3200, 1, semente(R), 0.5)]), 0.02 + 0.85 * u ** 0.8 + 0.05 * R(), 0.95 - 0.5 * u); } return acabar(y); };
/** Assobio de quem está consertando e não tem pressa. */
export const assobio = (s: number): Onda => {
  const R = sorte(s, 303), notas = [[0, 4, 7, 4, 9, 7], [7, 5, 4, 2, 0, 4], [0, 0, 7, 7, 9, 7], [4, 7, 12, 9, 7, 4]][(s - 1) % 4], d = 0.19, base = hertz(84) * varia(R, 0.03), y = silencio(notas.length * d + 0.3);
  notas.forEach((n, i) => { const f = base * semitons(n), dur = i === notas.length - 1 ? 0.4 : d * 0.93; somar(y, apito(dur, (t) => f * (1 - 0.05 * Math.exp(-t / 0.025)) * (1 + 0.012 * Math.sin(TAU * 6 * t)), (t) => suave(t / 0.02) * (1 - suave((t - dur + 0.05) / 0.05)), s * 11 + i, { largura: 0.4, ar: 0.22, corpo: [1500, 2600, 4000] }), i * d, 0.8); });
  return acabar(y);
};
/** Alerta de coisa boa: três sininhos e um acorde. */
export const tcharam = (s: number): Onda => { const R = sorte(s, 304), k = varia(R, 0.02), n = (m: number) => sino(hertz(m) * k); return acabar(juntar([n(72), 0, 0.6], [n(76), 0.09, 0.7], [n(79), 0.18, 0.8], [n(84), 0.29], [n(88), 0.29, 0.6], [n(91), 0.29, 0.5], [filtrar(chiado(0.5, (t) => 0.3 * suave(t / 0.02) * Math.exp(-t / 0.14), s), 'agudo', 6500), 0.29])); };
export const poeirada = (s: number): Onda => { const R = sorte(s, 305); return acabar(juntar([sopro(0.5, 500, 1900, s), 0, 1.2], [toco(s), 0.08, 0.6], [toco(s + 2), 0.22, 0.5], [filtrar(chiado(0.5, (t) => Math.exp(-t / 0.13), s + 5), 'grave', 900 * varia(R, 0.1)), 0.02, 0.8])); };
/** Travesseirada: vento, pano e um pio de pena. */
export const travesseiro = (s: number): Onda => acabar(juntar([sopro(0.16, 700, 2300, s), 0, 1], [fumf(s), 0.12], [tapinha(s + 1), 0.12, 0.7]));
export const torta = (s: number): Onda => { const R = sorte(s, 306), k = varia(R, 0.12); return acabar(juntar([sopro(0.12, 900, 1800, s), 0, 0.6], [filtrar(chiado(0.34, (t) => suave(t / 0.004) * Math.exp(-t / 0.05), s), 'grave', (t) => 2600 * k - 5000 * t, 1.6), 0.1, 2], [oscilar(0.2, (t) => k * (420 - 1500 * t), (t) => suave(t / 0.004) * Math.exp(-t / 0.05)), 0.1, 0.8], [filtrar(chiado(0.5, (t) => 0.4 * Math.max(0, Math.sin(TAU * 13 * t)) * Math.exp(-t / 0.16), s + 3), 'faixa', 1300, 2), 0.16, 1.1])); };
/** "Splotch": massa que cresceu demais e desabou. */
export const splotch = (s: number): Onda => { const R = sorte(s, 307), k = varia(R, 0.1); return acabar(juntar([oscilar(0.34, (t) => k * (300 - 620 * t + 90 * Math.sin(TAU * 17 * t)), (t) => suave(t / 0.006) * (1 - suave((t - 0.12) / 0.22))), 0, 0.9], [filtrar(chiado(0.5, (t) => suave(t / 0.006) * Math.exp(-t / 0.09), s), 'grave', (t) => 1900 - 2600 * t, 2.4), 0, 1.8], [oscilar(0.12, (t) => k * (180 + 2400 * t), (t) => Math.sin((Math.PI * t) / 0.12)), 0.42, 0.5], [oscilar(0.09, (t) => k * (240 + 3400 * t), (t) => Math.sin((Math.PI * t) / 0.09)), 0.6, 0.35])); };
export const estica = (s: number): Onda => { const R = sorte(s, 308), k = varia(R, 0.1), d = 0.8; return acabar(oscilar(d, (t) => k * (150 + 520 * (t / d) ** 2) * (1 + 0.05 * Math.sin(TAU * 21 * t)), (t) => 0.7 * suave(t / 0.05) * (1 - suave((t - d + 0.1) / 0.1)), 'triangulo')); };
/** Motor de brinquedo: arranca, sobe e larga. */
export const vrum = (s: number): Onda => {
  const R = sorte(s, 309), k = varia(R, 0.08), d = 1.05, f = pontos(0, 55, 0.18, 90, 0.55, 210, 0.7, 175, d, 85);
  const y = oscilar(d, (t) => k * f(t), (t) => suave(t / 0.03) * (1 - suave((t - d + 0.25) / 0.25)) * (0.72 + 0.28 * Math.sin(TAU * f(t) * 0.5 * t)), 'serra');
  return acabar(saturar(juntar([filtrar(y, 'grave', (t) => 700 + 9 * f(t), 1.4)], [filtrar(y, 'faixa', 1500, 2), 0, 0.5], [filtrar(chiado(d, (t) => 0.2 * suave(t / 0.1) * (1 - suave((t - 0.8) / 0.2)), s), 'faixa', 900, 1), 0]), 2));
};
export const capota = (s: number): Onda => { const R = sorte(s, 310), y = silencio(1.5); [0.02, 0.27, 0.47, 0.62].forEach((t, i) => { somar(y, lata(R, { f: 380 + 120 * R(), t60: 0.16, treme: 0.4, n: 12 }), t, 1 - 0.17 * i); somar(y, fumf(s + i), t, 0.5); }); caindo(y, R, 0.5, 0.5, 6, 0.6); somar(y, oscilar(0.5, (t) => 1500 - 700 * t, (t) => 0.13 * Math.max(0, Math.sin(TAU * 6 * t)) * (1 - t / 0.5)), 0.95); return acabar(y); };
/** Pato de borracha: era para ser um rugido. */
export const patinho = (s: number): Onda => { const R = sorte(s, 311), k = varia(R, 0.07), q = (d: number, a: number, b: number, n: number) => apito(d, (t) => k * (a + ((b - a) * t) / d), (t) => suave(t / 0.008) * (1 - suave((t - d + 0.03) / 0.03)), s + n, { largura: 0.13, ar: 0.1, corpo: [1150, 2300, 3600], raspa: 0.7 }); return acabar(saturar(juntar([q(0.13, 760, 620, 1)], [q(0.17, 800, 520, 2), 0.17]), 1.7)); };
export const rugido = (s: number): Onda => { const f = { tipo: 'diBravo' as const, dur: 1.3, silabas: [{ t: 0.01, d: 1.25, c: 'g' as const, v: 'ó' as const, v2: 'a' as const, f0: 58, f1: 124, forca: 1, raspa: 1, sopro: 0.35, tremor: 0.22, vel: 24 }] }; return acabar(saturar(juntar([falarCom(f, { boca: 0.72, sopro: 0.05, mola: 0, corpo: 300, brilho: 2600, bamba: 0.8 }, s)], [filtrar(chiado(1.25, (t) => 0.5 * suave(t / 0.4) * (1 - suave((t - 1.1) / 0.15)), s), 'faixa', 420, 0.8), 0, 0.8]), 1.8)); };
/** Galinha de borracha apertada até o fim. */
export const galinha = (s: number): Onda => { const R = sorte(s, 312), k = varia(R, 0.06), d = 0.72; return acabar(saturar(apito(d, (t) => k * pontos(0, 620, 0.08, 1180, 0.45, 1010, d, 560)(t) * (1 + 0.05 * Math.sin(TAU * 11 * t)), (t) => suave(t / 0.015) * (1 - suave((t - d + 0.12) / 0.12)), s, { largura: 0.1, ar: 0.16, corpo: [1000, 2100, 3300], raspa: 0.8 }), 1.8)); };
export const espirro = (s: number): Onda => { const f = falaDaTurma('diSusto', sorte(s, 313)); f.silabas = [{ t: 0.01, d: 0.3, c: 'h', v: 'a', f0: 120, f1: 170, forca: 0.6, sopro: 0.6 }, { t: 0.38, d: 0.34, c: 'h', v: 'a', f0: 150, f1: 240, forca: 0.8, sopro: 0.6 }, { t: 0.86, d: 0.4, c: 't', v: 'i', v2: 'u', f0: 260, f1: 90, forca: 1, sopro: 0.75 }]; f.dur = 1.3; return acabar(juntar([falarCom(f, TIMBRES.dinossauro, s)], [filtrar(chiado(0.5, (t) => suave(t / 0.01) * Math.exp(-t / 0.12), s), 'faixa', 1500, 0.6), 0.88, 1.6])); };
/** Junta de plástico estalando, dente por dente. */
export const junta = (s: number): Onda => { const R = sorte(s, 314), n = 3 + (s % 3), y = silencio(0.06 * n + 0.1); for (let i = 0; i < n; i++) somar(y, juntar([bater([[1500 * varia(R, 0.08), 0.6, 0.02], [720 * varia(R, 0.05), 0.6, 0.03]])], [estalo(0.0008, 4200, 1, semente(R), 0.6)]), i * 0.052 * varia(R, 0.1), 0.6 + (0.4 * i) / n); return acabar(y); };
export const flash = (s: number): Onda => { const R = sorte(s, 315); return acabar(juntar([bater([[2300, 0.5, 0.02], [900, 0.6, 0.03]])], [bater([[1900, 0.5, 0.02]]), 0.07], [oscilar(0.5, (t) => 5200 * varia(R, 0.05) - 2600 * t, (t) => 0.12 * (1 - t / 0.5)), 0.09])); };
/** Um só aplaudindo, com entusiasmo de estádio. */
export const palmas = (s: number): Onda => { const R = sorte(s, 316), y = silencio(1.25); for (let t = 0; t < 1.15; t += 0.125 * varia(R, 0.2)) somar(y, juntar([filtrar(chiado(0.05, (u) => Math.exp(-u / 0.007), semente(R)), 'faixa', 1300 * varia(R, 0.2), 0.8)], [tapinha(semente(R)), 0, 0.5]), t, 0.6 + 0.4 * Math.sin((Math.PI * t) / 1.2)); return acabar(y); };
export const plateia = (s: number): Onda => { const R = sorte(s, 317), y = silencio(1.9); for (let i = 0; i < 70; i++) { const t = 1.7 * R(); somar(y, filtrar(chiado(0.05, (u) => Math.exp(-u / 0.008), semente(R)), 'faixa', 900 + 1500 * R(), 0.9), t, 0.55 * Math.sin((Math.PI * t) / 1.7)); } return acabar(y); };
export const confete = (s: number): Onda => { const R = sorte(s, 318), y = silencio(0.8); somar(y, juntar([bater([[240, 0.9, 0.07], [560, 0.5, 0.04]])], [filtrar(chiado(0.12, (t) => Math.exp(-t / 0.016), s), 'faixa', 1700, 0.6), 0, 1.4]), 0); for (let i = 0; i < 16; i++) somar(y, filtrar(chiado(0.02, (t) => Math.exp(-t / 0.004), semente(R)), 'agudo', 5200), 0.08 + 0.6 * R(), 0.35); return acabar(y); };
export const pinga = (s: number): Onda => { const R = sorte(s, 319), k = varia(R, 0.12); return acabar(juntar([oscilar(0.07, (t) => k * (760 + 8000 * t), (t) => suave(t / 0.003) * Math.exp(-t / 0.018)), 0, 0.9], [lata(R, { f: 900 * k, t60: 0.06, n: 6, treme: 0 }), 0, 0.25])); };
/** Valsa da caixinha de música com a corda acabando: três tempos, tom menor, cada compasso mais lento. */
export const valsaTriste = (s: number): Onda => {
  const mel = [69, 72, 76, 74, 72, 71, 68, 69], baixo = [45, 52, 57], y = silencio(4.6); let t = 0.02;
  mel.forEach((n, i) => { const d = 0.42 + 0.018 * i; somar(y, sino(hertz(n + 12) * (1 - 0.0012 * i * (s % 5)), 0.9), t, 0.8); if (i % 3 === 0) baixo.forEach((b, j) => somar(y, sino(hertz(b + 24), 0.4), t + j * d, 0.28)); t += d; });
  return acabar(passarPelaMola(y, { mistura: 0.12, cauda: 0.3 }), 0.002, 0.2);
};
/** Quatro compassos de festa, com chocalho e contrabaixo de elástico. */
export const festinha = (s: number): Onda => {
  const R = sorte(s, 320), b = 0.23, y = silencio(16 * b + 0.4), ac = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], mel = [79, 0, 76, 79, 81, 0, 77, 0, 79, 83, 0, 79, 84, 0, 84, 0];
  for (let i = 0; i < 16; i++) { const t = i * b, c = ac[Math.floor(i / 4)]; if (mel[i]) somar(y, corda(hertz(mel[i]), 0.3, s * 40 + i), t, 0.8); somar(y, corda(hertz(c[0] - 24 + (i % 4 === 2 ? 7 : 0)), 0.22, s * 80 + i), t, i % 2 ? 0 : 0.9); if (i % 2) for (const n of c) somar(y, corda(hertz(n), 0.12, s * 90 + n), t, 0.3); somar(y, filtrar(chiado(0.05, (u) => Math.exp(-u / 0.012), semente(R)), 'agudo', 5600), t, i % 4 === 2 ? 0.5 : 0.22); }
  return acabar(y, 0.002, 0.2);
};
/** Nuvem de briga: pancadas de desenho, mola, panela, buzina e um sapato que escapa. */
export const briga = (s: number): Onda => {
  const R = sorte(s, 321), y = silencio(2.3), coisas: ((n: number) => Onda)[] = [fumf, (n) => boing(1 + (n % 7)), (n) => cabecada(n), (n) => lata(sorte(n, 5), { f: 420 + 60 * (n % 7) }), tapinha, (n) => buzina(1 + (n % 5)), toco];
  for (let t = 0.02; t < 1.95; t += 0.09 + 0.1 * R()) somar(y, coisas[Math.floor(R() * coisas.length)](semente(R) % 97 + 1), t, 0.45 + 0.4 * R());
  somar(y, filtrar(chiado(2.1, (t) => 0.3 * (0.6 + 0.4 * Math.sin(TAU * 5.3 * t)) * suave(t / 0.08) * (1 - suave((t - 1.8) / 0.3)), s), 'faixa', 750, 0.7), 0, 1.2);
  somar(y, apito(0.5, (t) => 1500 - 1500 * t, (t) => 0.35 * Math.sin((Math.PI * t) / 0.5), s, { largura: 0.4, ar: 0.3, corpo: [1200, 2200, 3400] }), 1.35);
  return acabar(saturar(y, 1.3));
};
export const envelope = (s: number): Onda => { const R = sorte(s, 322), k = varia(R, 0.1); return acabar(juntar([filtrar(chiado(0.2, (t) => suave(t / 0.02) * Math.exp(-t / 0.05) * (0.7 + 0.3 * Math.sin(TAU * 60 * t)), s), 'faixa', 3100 * k, 0.8), 0, 1.1], [bater([[1180 * k, 0.5, 0.16], [1770 * k, 0.4, 0.2]]), 0.13], [bater([[1570 * k, 0.5, 0.3]]), 0.22])); };
export const abreCarta = (s: number): Onda => acabar(filtrar(chiado(0.42, (t) => suave(t / 0.02) * (0.35 + 0.65 * Math.abs(Math.sin(TAU * 7 * t))) * (1 - suave((t - 0.3) / 0.12)), s), 'faixa', (t) => 2400 + 2600 * t, 0.9));
export const portaAbre = (s: number): Onda => { const R = sorte(s, 323), k = varia(R, 0.08); return acabar(juntar([toco(s), 0, 0.9], [oscilar(0.42, (t) => k * (310 + 260 * t + 60 * Math.sin(TAU * 11 * t)), (t) => 0.26 * suave(t / 0.05) * (1 - suave((t - 0.3) / 0.12)), 'serra'), 0.07, 0.7], [sopro(0.5, 400, 1700, s), 0.12, 0.8])); };
/** Torradeira: "plim", e a vitória é dela. */
export const torradeira = (s: number): Onda => { const R = sorte(s, 324); return acabar(juntar([mola({ f0: 330, dur: 0.24, balanco: 18, fundo: 2, fica: 0.4, cai: 6, sobe: 2, pulsa: 0.5, boca: [600, 2000], foco: 5, tau: 0.08, metal: 0.6, eco: 0.1, cauda: 0.1 }, R), 0, 0.8], [sino(1568 * varia(R, 0.02), 0.8), 0.06])); };
export const cartao = (s: number): Onda => { const R = sorte(s, 325), k = varia(R, 0.1); return acabar(juntar([bater([[430 * k, 0.8, 0.06], [980 * k, 0.4, 0.035]])], [filtrar(chiado(0.06, (t) => Math.exp(-t / 0.01), s), 'faixa', 1500 * k, 0.8), 0, 1.2])); };
/** Dedo segurando + ou − no imposto: um tique que sobe junto com o valor. */
export const tique = (s: number): Onda => { const f = 900 * semitons([0, 2, 4, 7, 9, 12, 14, 16][(s - 1) % 8]); return acabar(bater([[f, 0.7, 0.035], [f * 2.02, 0.25, 0.018]])); };
export const vento = (s: number): Onda => acabar(sopro(0.42, 600, 2600, s), 0.01, 0.1);
export const buraco = (s: number): Onda => { const R = sorte(s, 326); return acabar(juntar([oscilar(0.4, (t) => 700 - 1200 * t, (t) => 0.5 * suave(t / 0.02) * (1 - suave((t - 0.3) / 0.1))), 0], [fumf(s), 0.36], [toco(1 + (semente(R) % 6)), 0.38, 0.5])); };
export const duracaoDe = (y: Onda): number => y.length / TAXA;
