// Sons do robô de lata: chapa fina que treme, motorzinho, vapor, impressora e pilhas.
import { misturar, sorteio, suave, TAU } from '../nucleo/matematica';
import { ANDA, giroPreso } from '../bonecos/robo/tempos';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, realcar, saturar, silencio, somar, type Curva, type Onda } from './dsp';
import { mola, placa, sorte, varia, type Sorte } from './efeitos';
import { hertz } from './musica';

/** Chapa de lata: modos agudos e embolados que duram mais que os da madeira, e um chacoalho no fim. */
export function lata(R: Sorte, { f = 560, ate = 6200, n = 15, t60 = 0.2, treme = 0.5, toque = 0.7, oca = 0.5 } = {}): Onda {
  const modos: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const q = f * (ate / f) ** ((i + 0.8 * R()) / n); modos.push([q, (0.4 + 0.6 * R()) * (f / q) ** 0.42 * (R() < 0.5 ? -1 : 1), t60 * (f / q) ** 0.28 * varia(R, 0.35)]); }
  modos.push([f * 0.52, oca, t60 * 0.7]);
  const y = juntar([bater(modos)], [estalo(0.0013, 3600, 0.9, 1 + Math.floor(R() * 9999), toque)]);
  if (treme) {
    // a chapa bate de volta várias vezes, cada vez mais fraca
    let t = 0.018 * varia(R, 0.3);
    for (let i = 0; i < 7; i++) { somar(y, estalo(0.0011, 2600 + 2800 * R(), 1.6, 1 + Math.floor(R() * 9999), treme * 0.75 ** i), t); t += 0.021 * varia(R, 0.25) * 0.93 ** i; }
  }
  return y;
}
interface Chapa { f: number; ate: number; n: number; inc?: number; cor?: number; t60: number; dz: number; fz: number; choque: number }
/** Pancada numa chapa: poucos modos sem afinação e o chiado do choque. É o que separa panela caindo de sino. */
export function chapa(R: Sorte, { f, ate, n, inc = 1, cor = 0.3, t60, dz, fz, choque }: Chapa): Onda {
  const modos: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const q = f * (ate / f) ** (((i + R()) / n) ** inc); modos.push([q, (0.3 + R()) * (f / q) ** cor * (R() < 0.5 ? -1 : 1) * 0.4, t60 * (0.5 + 0.9 * R()) * (f / q) ** 0.25]); }
  return juntar([bater(modos)], [filtrar(chiado(dz * 5, (t) => Math.exp(-t / dz), 1 + Math.floor(R() * 9999)), 'faixa', fz, 0.6), 0, choque]);
}
/** Várias pancadas seguidas, cada vez mais fracas: quicar, rolar, desmontar. */
export function barulho(R: Sorte, c: Chapa, { qtd, esp, acel = 1, cai, varia: v = 0.2, curto = 0.6, dur }: { qtd: number; esp: number; acel?: number; cai: number; varia?: number; curto?: number; dur: number }): Onda {
  const y = silencio(dur);
  let t = 0.002, p = esp;
  for (let i = 0; i < qtd && t < dur - 0.05; i++) { somar(y, chapa(R, { ...c, f: c.f * (1 + v * (R() - 0.5)), n: i ? Math.max(4, Math.round(c.n * 0.6)) : c.n, t60: i ? c.t60 * curto : c.t60 }), t, cai ** i * (0.7 + 0.6 * R())); t += p * (0.6 + 0.8 * R()); p *= acel; }
  return y;
}
/** Motorzinho de escova: zumbido com harmônicos, liga e desliga com um clique. */
function motor(dur: number, f: Curva, vol: Curva, semente: number): Onda {
  const v: Curva = (t) => vol(t) * (0.5 + 0.5 * Math.abs(Math.sin(Math.PI * 27 * t))), g: Curva = (t) => f(t) * (1 + 0.04 * Math.sin(TAU * 112 * t));
  return filtrar(juntar([oscilar(dur, g, v, 'serra'), 0, 0.38], [oscilar(dur, (t) => 4.07 * g(t), v, 'serra')], [filtrar(chiado(dur, v, semente), 'faixa', 2520, 0.8), 0, 1.6]), 'agudo', 725);
}

export const lataToque = (s: number): Onda => { const R = sorte(s, 60); return acabar(lata(R, { f: 520 * varia(R, 0.18), t60: 0.2 })); };
export const passoLata = (s: number): Onda => {
  const R = sorte(s, 61), k = varia(R, 0.09);
  return acabar(juntar([bater([[205 * k, 0.8, 0.05], [410 * k, 0.55, 0.045]])], [lata(R, { f: 640 * k, t60: 0.075, treme: 0.35, toque: 0.5, n: 10 }), 0.004, 0.6], [motor(0.07, (t) => 560 * k + 1900 * t, (t) => 0.2 * suave(t / 0.01) * (1 - suave((t - 0.04) / 0.03)), s), 0.03]));
};
export const servo = (s: number): Onda => {
  const R = sorte(s, 62), d = 0.21 * varia(R, 0.25), a = 590 * varia(R, 0.12), b = a * (s % 2 ? 1.4 : 0.72);
  return acabar(juntar([motor(d, (t) => misturar(a, b, suave(t / d)), (t) => suave(t / 0.012) * (1 - suave((t - d + 0.02) / 0.02)), s)], [estalo(0.001, 2600, 1, s + 5, 0.4), d - 0.004]), 0.001, 0.008);
};
/** Emperrou: um tranco de lata, engrenagem mordendo e a mola do pescoço. */
export const trava = (s: number): Onda => {
  const R = sorte(s, 63), y = juntar([chapa(R, { f: 480 * varia(R, 0.1), ate: 5600, n: 8, inc: 0.62, cor: 0.07, t60: 0.2, dz: 0.03, fz: 1440, choque: 2 })], [bater([[170, 0.8, 0.09], [345, 0.5, 0.07]])]);
  const z = juntar([y], [silencio(0.4), 0]);
  for (let i = 0; i < 4; i++) somar(z, dente(R, 0.8), 0.07 + i * 0.045 * varia(R, 0.2), 0.8 - 0.14 * i);
  return acabar(z);
};
function dente(R: Sorte, k = 1): Onda { const q = varia(R, 0.07) * k; return juntar([bater([[620 * q, 0.6, 0.03], [1480 * q, 0.5, 0.026], [2750 * q, 0.36, 0.018]])], [estalo(0.0012, 2800, 1.1, 1 + Math.floor(R() * 9999), 0.8)]); }
/** Costas de lata voltando ao lugar, um dente por vez. */
export const costas = (s: number): Onda => { const R = sorte(s, 64), k = 1 + 0.045 * (s % 5); return acabar(juntar([dente(R, 0.72 * k), 0, 1.2], [dente(R, 0.9 * k), 0.028 * varia(R, 0.2), 0.7], [lata(R, { f: 700 * k, t60: 0.06, treme: 0, n: 8 }), 0.004, 0.45])); };
export const antena = (s: number): Onda => { const R = sorte(s, 65); return mola({ f0: 460 * varia(R, 0.12), dur: 0.62 * varia(R, 0.1), balanco: 15 * varia(R, 0.12), fundo: 3.4, fica: 0.6, cai: 2, sobe: 1, pulsa: 0.6, boca: [900, 2700], foco: 7, tau: 0.17, metal: 0.5, eco: 0.2 }, R); };
export const botao = (s: number): Onda => { const R = sorte(s, 66), k = varia(R, 0.06); return acabar(juntar([bater([[1720 * k, 0.5, 0.022], [3150 * k, 0.4, 0.016]])], [estalo(0.0008, 4200, 1.2, s, 0.7)], [bater([[2300 * k, 0.35, 0.018]]), 0.026, 0.7])); };
/** Portinha das pilhas: dobradiça que range fininho e o clique do plástico. */
export const portinha = (s: number): Onda => {
  const R = sorte(s, 67), d = 0.17 * varia(R, 0.2), y = silencio(d + 0.12), k = varia(R, 0.1);
  for (let t = 0.03; t < d; t += (1 / (150 + 900 * (t / d))) * varia(R, 0.2)) somar(y, bater([[2150 * k * (1 + 0.5 * t / d), 0.3, 0.012], [3900 * k, 0.16, 0.008]]), t, 0.5);
  return acabar(juntar([placa(R, { de: 900, ate: 5200, n: 10, t60: 0.035 }), 0, 0.8], [y], [placa(R, { de: 700, ate: 4200, n: 10, t60: 0.045 }), d + 0.02, 0.7]));
};
/** Garra de plástico fechando no nada. */
export const garra = (s: number): Onda => { const R = sorte(s, 68), k = varia(R, 0.08); return acabar(juntar([placa(R, { de: 980 * k, ate: 6500, n: 11, t60: 0.034, seca: 0.6 })], [bater([[1240 * k, 0.55, 0.028], [2620 * k, 0.35, 0.02]])], [estalo(0.0009, 3900, 1, s, 0.6)])); };
/** Bloco de madeira: seco e redondo. */
export const toco = (s: number): Onda => { const R = sorte(s, 69), k = varia(R, 0.07); return acabar(juntar([placa(R, { de: 300 * k, ate: 3400, n: 14, t60: 0.1, seca: 0.8 })], [bater([[385 * k, 0.8, 0.085], [905 * k, 0.35, 0.05]])])); };

/** Papelão: oco, largo e sem brilho nenhum. */
export const papelao = (s: number): Onda => {
  const R = sorte(s, 111), k = varia(R, 0.1);
  return acabar(juntar([placa(R, { de: 128 * k, ate: 980, n: 16, t60: 0.11, seca: 0.7, toque: 900, forca: 0.8, dura: 0.006 })], [bater([[212 * k, 0.8, 0.09], [388 * k, 0.6, 0.07]])], [filtrar(chiado(0.16, (t) => Math.exp(-t / 0.03), s), 'faixa', 1300 * k, 0.7), 0, 0.5]), 0.001, 0.03);
};
/** Dobra de papelão abrindo: um rasgo curto e a chapa batendo. */
export const abaAbre = (s: number): Onda => {
  const R = sorte(s, 112), d = 0.2 * varia(R, 0.2), y = silencio(d + 0.05);
  for (let t = 0.01; t < d; t += (1 / (90 + 260 * (t / d))) * varia(R, 0.4)) somar(y, estalo(0.0022, 900 + 1500 * R(), 1.1, 1 + Math.floor(R() * 9999), 0.3 + 0.6 * R()), t);
  return acabar(juntar([y], [papelao(s + 3), d * 0.8, 0.6]));
};

/** Procurando estação: chiado, apitos que cruzam e um pedacinho de música. */
export const chiadoDeRadio = (s: number): Onda => {
  const R = sorte(s, 70), d = 1.0, y = filtrar(chiado(d, (t) => (0.35 + 0.4 * Math.abs(Math.sin(TAU * 3.1 * t + s))) * suave(t / 0.02) * (1 - suave((t - d + 0.03) / 0.03)), s), 'faixa', 2300, 0.7);
  for (let i = 0; i < 3; i++) { const a = 500 + 2600 * R(), b = 500 + 2600 * R(), t0 = 0.05 + 0.3 * i + 0.05 * R(); somar(y, oscilar(0.26, (t) => a + (b - a) * (t / 0.26), (t) => 0.32 * Math.sin((Math.PI * t) / 0.26)), t0); }
  [0, 1, 2].forEach((i) => somar(y, oscilar(0.07, () => hertz(74 + [0, 3, 7, 5, 10][(i + s) % 5]), (t) => 0.4 * suave(t / 0.005) * (1 - suave((t - 0.05) / 0.02)), 'pulso', 0.3), 0.55 + i * 0.09));
  return acabar(filtrar(y, 'agudo', 500), 0.004, 0.02);
};
/** Música de rádio de pilha para robô dançar: onze batidas, quatro músicas originais. */
export const radinho = (s: number, batida = 0.42, batidas = 11): Onda => {
  const R = sorte(s, 71), y = silencio(batida * batidas + 0.05), tom = [57, 55, 59, 52, 60][s % 5], menor = s % 2 ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
  const nota = (n: number, dur: number, t: number, v: number, larg: number) => somar(y, oscilar(dur, () => hertz(n), (u) => v * suave(u / 0.004) * (1 - suave((u - dur * 0.6) / (dur * 0.4))), 'pulso', larg), t);
  const riff = Array.from({ length: 8 }, () => (R() < 0.82 ? Math.floor(R() * 6) : -1));
  riff[0] = 0; riff[4] = 3;
  const baixo = [0, 0, -5, -3];
  for (let b = 0; b < batidas; b++) {
    const t = b * batida, raiz = tom + baixo[Math.floor(b / 2) % 4];
    nota(raiz, batida * 0.42, t, 0.34, 0.5); nota(raiz + 12, batida * 0.28, t + batida / 2, 0.24, 0.5);
    // a melodia responde a si mesma: a segunda metade repete a primeira com o fim trocado
    for (let k = 0; k < 2; k++) { const i = (b * 2 + k) % 8, g = b >= 8 && k ? 5 : riff[i]; if (g >= 0) nota(tom + 24 + menor[g], batida * 0.36, t + (k * batida) / 2, 0.26, 0.25); }
    somar(y, estalo(0.012, 2200, 0.5, s * 50 + b, 0.55), t + batida / 2);
    somar(y, oscilar(0.09, (u) => 210 - 900 * u, (u) => 0.55 * Math.exp(-u / 0.03)), t);
  }
  // alto-falante de rádio pequeno
  return acabar(saturar(realcar(filtrar(filtrar(y, 'agudo', 520, 0.8), 'grave', 3600, 0.8), 1500, 1.4, 0.7), 1.8), 0.002, 0.004);
};
/** A testa de lata encontra o bloco de madeira. */
export const testada = (s: number): Onda => {
  const R = sorte(s, 72), k = varia(R, 0.07);
  return acabar(juntar([lata(R, { f: 690 * k, ate: 5200, t60: 0.55, treme: 0.55, n: 13, oca: 0.6 })], [bater([[742 * k, 0.9, 0.62], [1213 * k, 0.4, 0.45], [2071 * k, 0.24, 0.3]])], [toco(s), 0, 0.7]));
};
/** Giro emperrado. Cada dente sai do ângulo real do robô, então som e movimento andam juntos. */
export const giroDeLata = (s: number): Onda => {
  const R = sorte(s, 73), d = ANDA.fim - ANDA.gira, y = silencio(d + 0.1), passo = 1 / 13, rapido: Curva = (t) => (giroPreso(ANDA.gira + t + 0.01) - giroPreso(ANDA.gira + t - 0.01)) / 0.02;
  let prox = passo;
  for (let i = 0; i < d * 1000; i++) { const t = i / 1000; while (giroPreso(ANDA.gira + t) >= prox) { somar(y, dente(R, 0.85 + 0.3 * Math.min(1, rapido(t) / 2.3)), t, 0.55); prox += passo; } }
  somar(y, motor(d, (t) => 260 + 210 * rapido(t), (t) => 0.42 * Math.min(1, rapido(t) / 1.2), s), 0);
  return acabar(juntar([y], [lata(R, { f: 480, t60: 0.14 }), d, 0.9]));
};

/** Carimbo: borracha na madeira. */
export const carimbada = (s: number): Onda => { const R = sorte(s, 74), k = varia(R, 0.07); return acabar(juntar([bater([[262 * k, 0.8, 0.05], [588 * k, 0.6, 0.038], [1190 * k, 0.28, 0.022]])], [filtrar(chiado(0.03, (t) => Math.exp(-t / 0.006), s), 'faixa', 1500 * k, 0.8), 0, 0.9], [placa(R, { de: 420, ate: 2600, n: 9, t60: 0.05 }), 0.003, 0.4])); };
/** Borracha desgrudando do vidro do olho. */
export const desgruda = (s: number): Onda => { const R = sorte(s, 75), k = varia(R, 0.1); return acabar(juntar([oscilar(0.05, (t) => k * (420 - 1800 * t), (t) => 0.4 * suave(t / 0.02) * (1 - suave((t - 0.035) / 0.015)), 'triangulo')], [oscilar(0.085, (t) => k * (330 + 9800 * t), (t) => suave(t / 0.003) * Math.exp(-t / 0.026)), 0.05], [estalo(0.0016, 1500, 1, s, 0.5), 0.05])); };

// ---------- pressão ----------
export const vapor = (s: number, dur = 0.52): Onda => {
  const R = sorte(s, 76), d = dur * varia(R, 0.1), f = 3400 * varia(R, 0.1), v: Curva = (t) => suave(t / 0.012) * (1 - suave((t - d * 0.72) / (d * 0.28))) * (0.92 + 0.08 * Math.sin(TAU * 13 * t));
  return acabar(juntar([filtrar(chiado(d, v, s), 'faixa', (t) => f + 1500 * Math.sin(Math.PI * (t / d)), 0.55), 0, 1.2], [filtrar(chiado(d, (t) => 0.8 * v(t), s + 9), 'agudo', 4200)], [filtrar(chiado(d, (t) => 0.5 * v(t) * Math.exp(-t / 0.05), s + 5), 'faixa', 1100, 0.7)]), 0.004, 0.06);
};
/** Chaleira: começa em sopro e vira assobio, cada vez mais alto. */
export const chaleira = (s: number): Onda => {
  const R = sorte(s, 77), d = 2.0, k = varia(R, 0.05), sobe: Curva = (t) => suave(t / d), f: Curva = (t) => k * (1080 + 1250 * sobe(t) ** 1.3) * (1 + 0.012 * Math.sin(TAU * (9 + 9 * sobe(t)) * t)), v: Curva = (t) => (0.12 + 0.88 * (t / d) ** 1.7) * suave(t / 0.08) * (1 - suave((t - d + 0.015) / 0.015));
  const ar = juntar([filtrar(chiado(d, (t) => (0.45 + 0.75 * (t / d)) * suave(t / 0.1), s), 'faixa', (t) => f(t) * 1.6, 0.8)], [filtrar(chiado(d, (t) => 0.9 * v(t), s + 3), 'faixa', f, 9), 0, 1.6]), bolhas = silencio(d);
  for (let t = 0.02; t < d; t += 0.028 + 0.05 * R() * (1 - t / d)) somar(bolhas, oscilar(0.035, (u) => 330 + 260 * R() + 5000 * u, (u) => 0.4 * suave(u / 0.004) * Math.exp(-u / 0.012)), t, 0.6);
  return acabar(juntar([oscilar(d, f, (t) => 0.5 * v(t))], [oscilar(d, (t) => f(t) * 1.262, (t) => 0.32 * v(t) * suave((t - 0.5) / 0.7))], [ar, 0, 1.1], [bolhas, 0, 0.6]), 0.01, 0.008);
};
/** A tampa voa: estouro de lata, jato de vapor e um póin. */
export const tampaVoa = (s: number): Onda => {
  const R = sorte(s, 78);
  return acabar(saturar(juntar([oscilar(0.12, (t) => 320 * Math.exp(-t / 0.05) + 90, (t) => suave(t / 0.002) * Math.exp(-t / 0.03)), 0, 1.1], [chapa(R, { f: 760, ate: 7600, n: 9, inc: 0.62, cor: 0.07, t60: 0.34, dz: 0.05, fz: 1700, choque: 2.4 }), 0, 0.8], [mola({ f0: 330 * varia(R, 0.08), dur: 0.7, balanco: 12, fundo: 4, boca: [600, 2300], foco: 8, tau: 0.18, metal: 0.2, eco: 0.2 }, R), 0.01, 0.7], [vapor(s + 20, 0.8), 0.015, 0.75]), 1.3), 0.0008, 0.06);
};
/** A tampa cai e fica rodando na borda, cada vez mais depressa. */
export const tampaRoda = (s: number): Onda => {
  const R = sorte(s, 79);
  return acabar(saturar(barulho(R, { f: 941 * varia(R, 0.08), ate: 8213, n: 19, inc: 1.44, cor: 0.78, t60: 0.097, dz: 0.009, fz: 4316, choque: 3 }, { qtd: 21, esp: 0.135, acel: 0.84, cai: 0.9, varia: 0.08, curto: 0.7, dur: 0.95 }), 1.14));
};
/** Pum dentro de uma lata. O raro termina num assobio. */
export const pumDeLata = (s: number, raro = false): Onda => {
  const R = sorte(s, 80), d = (raro ? 0.95 : 0.3 + 0.24 * R()), k = varia(R, 0.16), y = silencio(d + 0.12);
  let t = 0.005;
  // lábios de borracha: cada estalo de ar vem num ritmo que escorrega
  while (t < d) { const u = t / d, f = k * (raro ? 92 + 120 * u ** 2 : misturar(118, 78, u) + 26 * Math.sin(u * 5)); somar(y, juntar([oscilar(0.012, (x) => 520 * k - 14000 * x, (x) => suave(x / 0.0012) * Math.exp(-x / 0.0042), 'triangulo')], [estalo(0.0022, 950 * k, 0.8, 1 + Math.floor(R() * 9999), 0.5)]), t, (0.75 + 0.25 * R()) * suave(u / 0.05) * (1 - suave((u - 0.82) / 0.18))); t += (1 / f) * varia(R, 0.09); }
  if (raro) somar(y, oscilar(0.28, (x) => 640 * k + 1500 * x, (x) => 0.35 * suave(x / 0.05) * (1 - suave((x - 0.2) / 0.08)), 'pulso', 0.2), d - 0.16);
  // a lata responde: ressonâncias do corpo oco
  return acabar(saturar(realcar(realcar(realcar(y, 330 * k, 4, 1.5), 780 * k, 7, 1.6), 1730 * k, 9, 0.9), 2.2), 0.002, 0.03);
};

// ---------- pilha ----------
export const pilhaRola = (s: number): Onda => { const R = sorte(s, 81); return acabar(saturar(barulho(R, { f: 1500 * varia(R, 0.07), ate: 2667, n: 19, inc: 1.24, cor: 0.23, t60: 0.11, dz: 0.007, fz: 4219, choque: 2.9 }, { qtd: 7, esp: 0.037, acel: 1.065, cai: 0.96, varia: 0.08, dur: 0.36 }), 1.25)); };
/** Energia de volta: o motor embala e termina num bipe satisfeito. */
export const liga = (s: number): Onda => {
  const R = sorte(s, 82), k = varia(R, 0.06), d = 0.34, y = silencio(0.3);
  for (let i = 0; i < 9; i++) somar(y, estalo(0.0015 + 0.002 * R(), 2500 + 5000 * R(), 0.8, s * 30 + i, 0.8 * R()), 0.17 * R());
  return acabar(juntar([y], [oscilar(d, (t) => k * 130 * 8 ** suave(t / d), (t) => 0.55 * suave(t / 0.02) * (1 - suave((t - d + 0.03) / 0.03)), 'serra'), 0.02, 0.7], [oscilar(0.12, () => 1046 * k, (t) => 0.5 * suave(t / 0.004) * (1 - suave((t - 0.08) / 0.04)), 'pulso', 0.3), d + 0.05], [oscilar(0.2, () => 1568 * k, (t) => 0.5 * suave(t / 0.004) * (1 - suave((t - 0.12) / 0.08)), 'pulso', 0.3), d + 0.17]));
};
export const apaga = (s: number): Onda => { const R = sorte(s, 83), k = varia(R, 0.08); return acabar(juntar([dente(R, 0.7)], [oscilar(0.42, (t) => k * (480 * Math.exp(-t / 0.13) + 55), (t) => 0.55 * suave(t / 0.004) * (1 - suave((t - 0.2) / 0.22)), 'triangulo'), 0.02])); };
/** A pilha pula fora, quica e rola pela grama. */
export const pilhaPula = (s: number): Onda => {
  const R = sorte(s, 84), k = varia(R, 0.08), cai = () => juntar([bater([[1480 * k * varia(R, 0.05), 0.6, 0.07], [3120 * k, 0.35, 0.05], [540 * k, 0.5, 0.04]])], [estalo(0.0014, 2000, 0.8, 1 + Math.floor(R() * 999), 0.6)]);
  const rola = silencio(1.3);
  for (let i = 0, t = 0; i < 34; i++) { somar(rola, bater([[(820 + 260 * (i % 3)) * k, 0.4, 0.014], [2300 * k, 0.16, 0.009]]), t, 0.34 * Math.exp(-t / 0.55) * varia(R, 0.4)); t += 0.026 + 0.0016 * i; }
  return acabar(juntar([oscilar(0.06, (t) => k * (380 + 9000 * t), (t) => suave(t / 0.002) * Math.exp(-t / 0.018))], [dente(R, 1.2), 0, 0.8], [cai(), 0.741, 0.9], [cai(), 0.991, 0.55], [cai(), 1.102, 0.3], [rola, 1.1]));
};
/** Tombo de corpo inteiro: a maior panela da cozinha. */
export const tomboDeLata = (s: number): Onda => {
  const R = sorte(s, 85), y = juntar([barulho(R, { f: 652 * varia(R, 0.1), ate: 6732, n: 9, inc: 0.615, cor: 0.07, t60: 0.5, dz: 0.06, fz: 1438, choque: 2.25 }, { qtd: 7, esp: 0.105, cai: 0.66, varia: 0.4, curto: 0.57, dur: 1.4 })], [bater([[96, 1.2, 0.2], [204, 1, 0.16]]), 0, 1.4]);
  somar(y, tampaRoda(s + 60), 0.5, 0.42);
  return acabar(saturar(y, 1.25), 0.0006, 0.06);
};
/** Pilha fraca pedindo socorro bem baixinho. */
export const bipFraco = (s: number): Onda => { const k = 1 + 0.02 * ((s % 5) - 2); return acabar(juntar([oscilar(0.1, (t) => k * (1390 - 420 * t), (t) => 0.6 * suave(t / 0.004) * (1 - suave((t - 0.07) / 0.03)), 'pulso', 0.42)], [oscilar(0.1, () => k * 2780, (t) => 0.12 * suave(t / 0.004) * (1 - suave((t - 0.07) / 0.03)))])); };

// ---------- papel e vidro ----------
/** Uma linha de impressora de agulha: vai com um zumbido e volta com outro. */
export const impressora = (s: number): Onda => {
  const R = sorte(s, 86), d = 0.19, f = [196, 233, 208, 247, 220, 262, 185, 224][s % 8], y = silencio(d + 0.03);
  for (let t = 0.004; t < d; t += 1 / (f * 1.02)) if (R() < 0.9) somar(y, estalo(0.0012, 2700 + 900 * R(), 1.4, 1 + Math.floor(R() * 9999), 0.55 + 0.45 * R()), t);
  const zumbe = oscilar(d, () => f, (t) => 0.42 * suave(t / 0.008) * (1 - suave((t - d + 0.015) / 0.015)), 'pulso', 0.16);
  return acabar(realcar(filtrar(juntar([y], [zumbe]), 'agudo', 420), 2400, 1.6, 0.7), 0.002, 0.01);
};
export const rasga = (s: number): Onda => {
  const R = sorte(s, 87), d = 0.34 * varia(R, 0.2), fibras = sorteio(s * 131 + 7);
  // milhares de fibras partindo: chiado picotado, que sobe conforme o rasgo acelera
  let solta = 1, prox = 0;
  const pica = (t: number) => { if (t >= prox) { solta = 0.25 + 1.1 * fibras() ** 2; prox = t + 0.0012 + 0.004 * fibras(); } return solta; };
  const y = chiado(d, (t) => pica(t) * suave(t / 0.012) * (1 - suave((t - d + 0.05) / 0.05)), s);
  return acabar(juntar([filtrar(y, 'faixa', (t) => 2300 + 4200 * (t / d), 0.6), 0, 1.4], [filtrar(y, 'agudo', 5200), 0, 0.6], [estalo(0.003, 1300, 0.7, s, 0.7)]));
};
/** Papel espalmado no vidro da tela. */
export const tapaNoVidro = (s: number): Onda => { const R = sorte(s, 88), k = varia(R, 0.06); return acabar(saturar(juntar([filtrar(chiado(0.11, (t) => Math.exp(-t / 0.011), s), 'faixa', 1250 * k, 0.45), 0, 2.6], [filtrar(chiado(0.06, (t) => Math.exp(-t / 0.005), s + 7), 'agudo', 3000), 0, 1], [bater([[218 * k, 0.8, 0.06], [472 * k, 0.4, 0.05], [1130 * k, 0.16, 0.035]])], [filtrar(chiado(0.2, (t) => 0.22 * suave(t / 0.02) * Math.exp(-t / 0.06), s + 3), 'agudo', 3200), 0.02]), 1.6)); };
export const papelCai = (s: number): Onda => { const R = sorte(s, 89), d = 0.75 * varia(R, 0.1); return acabar(filtrar(chiado(d, (t) => suave(t / 0.05) * (1 - suave((t - d * 0.6) / (d * 0.4))) * (0.25 + 0.75 * Math.abs(Math.sin(TAU * (6.5 - 3 * (t / d)) * t))), s), 'faixa', (t) => 2700 - 900 * (t / d), 0.9), 0.01, 0.05); };
/** Dedo esfregando o vidro. */
export const esfrega = (s: number): Onda => {
  const R = sorte(s, 90), k = varia(R, 0.09);
  // gruda e solta centenas de vezes por segundo: é isso que faz o vidro guinchar
  const um = (a: number, b: number, d: number) => { const f: Curva = (t) => k * misturar(a, b, suave(t / d)) * (1 + 0.012 * Math.sin(TAU * 31 * t)), v: Curva = (t) => suave(t / 0.018) * (1 - suave((t - d + 0.025) / 0.025)); return juntar([oscilar(d, f, v, 'serra'), 0, 0.5], [oscilar(d, (t) => 2.004 * f(t), (t) => 0.5 * v(t))], [filtrar(chiado(d, (t) => 0.5 * v(t), s), 'faixa', (t) => 2 * f(t), 2.5)]); };
  return acabar(realcar(juntar([um(1150, 1750, 0.14)], [um(1820, 1240, 0.12), 0.17, 0.9], [um(1300, 1980, 0.13), 0.32, 0.85]), 3400, 2, 0.8), 0.004, 0.02);
};
/** Nó de garra no vidro. */
export const vidroToc = (s: number): Onda => { const R = sorte(s, 91), k = varia(R, 0.04); return acabar(juntar([bater([[312 * k, 0.9, 0.05], [655 * k, 0.8, 0.045], [1410 * k, 0.3, 0.03], [2870 * k, 0.16, 0.035]])], [estalo(0.0018, 1800, 0.6, s, 1.3)], [estalo(0.0008, 5200, 0.8, s + 4, 0.5)])); };
/** Cabeça rodando: o apito sobe e desce cada vez mais devagar. */
export const tontura = (s: number): Onda => {
  const R = sorte(s, 92), d = 2.15, k = varia(R, 0.08), f: Curva = (t) => k * (760 - 300 * (t / d)) * 2 ** ((3.4 * Math.exp(-t / 2) * Math.sin(TAU * (2.6 * t - 0.36 * t * t))) / 12), v: Curva = (t) => 0.5 * suave(t / 0.08) * (1 - suave((t - d + 0.5) / 0.5)), y = juntar([oscilar(d, f, v, 'triangulo')], [filtrar(chiado(d, (t) => 0.5 * v(t), s), 'faixa', f, 5)]);
  // os passarinhos de sempre dão a volta na cabeça, cada vez mais longe um do outro
  for (let i = 0, t = 0.12; i < 9 && t < d - 0.15; i++) { const g = k * (2500 + 700 * R()), forca = (0.35 + 0.3 * Math.sin(i * 2.1)) * (1 - 0.5 * (t / d)); for (const [a, q] of [[0, 1], [0.075, 1.12]] as const) somar(y, oscilar(0.055, (u) => g * q * (1.35 - 5.5 * u), (u) => forca * suave(u / 0.006) * Math.exp(-u / 0.02)), t + a); t += 0.17 + 0.012 * i; }
  return acabar(y, 0.01, 0.06);
};
/** Uma coisa aparece no quintal. */
export const surge = (s: number): Onda => { const R = sorte(s, 93), k = varia(R, 0.1); return acabar(oscilar(0.09, (t) => k * (250 + 6200 * t), (t) => suave(t / 0.004) * Math.exp(-t / 0.028))); };
