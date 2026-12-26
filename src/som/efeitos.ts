// Efeitos feitos por código: molas, batidas, guinchos de borracha e afins.
// Cada função recebe uma semente: sementes diferentes dão variações do mesmo som.
import { misturar, sorteio, suave, TAU } from '../nucleo/matematica';
import { Filtro, TAXA, acabar, bater, chiado, estalo, filtrar, juntar, oscilar, passarPelaMola, polir, realcar, saturar, silencio, somar, type Curva, type Onda } from './dsp';
import { TIMBRES, falarCom } from './voz';

export type Sorte = () => number;
export const sorte = (semente: number, sal: number): Sorte => sorteio(semente * 6133 + sal * 101 + 3);
export const varia = (R: Sorte, a: number) => 1 + (R() * 2 - 1) * a;
export const semitons = (n: number) => 2 ** (n / 12);
/** Passa por pontos (tempo, valor) em linha reta. */
export const pontos = (...p: number[]): Curva => (t) => {
  if (t <= p[0]) return p[1];
  for (let i = 2; i < p.length; i += 2) if (t < p[i]) return p[i - 1] + ((p[i + 1] - p[i - 1]) * (t - p[i - 2])) / (p[i] - p[i - 2]);
  return p[p.length - 1];
};

// ---------- mola ----------
export interface OpcoesMola {
  /** Nota, em hertz, e duração, em segundos. */
  f0: number; dur: number;
  /** Balanço por segundo. A cabeça do palhaço treme a 8,2. */
  balanco?: number;
  /** Balanço do tom, em semitons: no começo e o que sobra no fim. */
  fundo?: number; fica?: number;
  /** De quantos semitons o tom despenca no começo, e quanto sobe no fim. */
  cai?: number; sobe?: number;
  /** Quanto o volume pulsa junto com o balanço, de 0 a 1. */
  pulsa?: number;
  /** A "boca" do som: de onde até onde a ressonância passeia, e quão estreita é. */
  boca?: [number, number]; foco?: number;
  /** Tempo para o som cair, em segundos, e quanto dele fica vibrando baixinho por mais tempo. */
  tau?: number; resto?: number;
  /** Arranque de baixo para cima antes do bóing, em segundos. */
  puxa?: number;
  /** Tilintar de metal e tranco do começo. */
  metal?: number;
  eco?: number; cauda?: number;
}
export function mola({ f0, dur, balanco = 8.2, fundo = 2, fica = 0.3, cai = 5, sobe = 2, pulsa = 0.5, boca = [420, 1500], foco = 5, tau = dur * 0.36, resto = 0, puxa = 0, metal = 1, eco = 0.34, cauda = 0.4 }: OpcoesMola, R: Sorte): Onda {
  const y = silencio(dur + puxa), v0 = R() * 0.6 + 0.2, F1 = new Filtro(600, 5), F2 = new Filtro(1500, 6), F3 = new Filtro(2900, 5), ciclo = (u: number) => TAU * balanco * (u + (0.2 * u * u) / dur) + v0;
  let p = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / TAXA - puxa, u = Math.max(0, t), b = Math.sin(ciclo(u)), queda = Math.exp(-u / (dur * 0.3));
    const tom = (t < 0 ? -22 * suave(-t / puxa) : cai * Math.exp(-t / 0.035)) + (fundo * queda + fica) * b * suave(u / 0.05) + sobe * (u / dur) ** 2;
    const dt = (f0 * semitons(tom)) / TAXA;
    p += dt;
    if (p >= 1) p -= 1;
    const serra = 2 * p - 1 - polir(p, dt);
    if (i % 16 === 0) {
      // a ressonância abre e fecha junto com o balanço: bói-ói-ói-óing
      const abre = t < 0 ? 0.1 + 0.9 * suave(1 + t / puxa) : 0.5 + 0.5 * Math.sin(ciclo(u) - 0.7), a = misturar(abre, 0.35, (1 - queda) * 0.5), f = boca[0] + (boca[1] - boca[0]) * a;
      F1.ajustar(f, foco);
      F2.ajustar(f * 2.1 + 250, foco * 1.2);
      F3.ajustar(2900 + 500 * a, 6);
    }
    const vol = (t < 0 ? 0.5 * suave(1 + t / puxa) : Math.min(1, t / 0.0015 + (puxa ? 0.5 : 0)) * ((1 - resto) * Math.exp(-t / tau) + resto * Math.exp(-t / (tau * 2.8)))) * (1 - pulsa * (0.5 - 0.5 * Math.sin(ciclo(u) - 0.4)) * suave(u / 0.05));
    y[i] = (F1.passar(serra).faixa * 1.15 + F2.passar(serra).faixa * 0.75 + F3.passar(serra).faixa * 0.32 + serra * 0.06) * vol;
  }
  const e = f0 * 3.1;
  somar(y, bater([[e, 0.35, 0.16], [e * 1.71, 0.26, 0.12], [e * 2.76, 0.2, 0.1], [e * 4.07, 0.12, 0.06]]), puxa, 0.7 * metal);
  somar(y, estalo(0.003, 2300, 1.2, 1 + Math.floor(R() * 999), 0.8 * metal), puxa);
  return acabar(passarPelaMola(saturar(y, 1.3), { mistura: eco, atraso: 0.043, volta: 0.62, cauda }), 0.0005, 0.08);
}
export const boing = (s: number): Onda => {
  const R = sorte(s, 1);
  return mola({ f0: 212 * semitons(((s * 3) % 7) - 3) * varia(R, 0.02), dur: 0.64 * varia(R, 0.14), balanco: 10.6 * varia(R, 0.16), fundo: 4.4 * varia(R, 0.3), fica: 0.5, cai: 0.8 + (R() - 0.4) * 8, sobe: 1.6 * varia(R, 0.5), pulsa: 0.78, boca: [514, 2000 * varia(R, 0.15)], foco: 9.8, tau: 0.146, metal: 0, eco: 0.24 }, R);
};
/** A nota final da caixinha de música é dó; este bóing também, porque é ele que termina a melodia. */
export const boingGrande = (s: number): Onda => {
  const R = sorte(s, 2);
  return mola({ f0: 130.8, dur: 3.2 * varia(R, 0.05), balanco: 8.2, fundo: 3.2 * varia(R, 0.35), fica: 0.12, cai: 1.4 + R() * 4, sobe: 1.6 + 1.6 * R(), pulsa: 0.82, boca: [589, 2240 * varia(R, 0.1)], foco: 6.5, tau: 0.5, resto: 0.08, puxa: 0.08, metal: 0.4, eco: 0.2, cauda: 0.6 }, R);
};
export const boingFundo = (s: number): Onda => {
  const R = sorte(s, 3);
  return mola({ f0: 196 * semitons(-(s % 5) * 0.8) * varia(R, 0.02), dur: 0.5 * varia(R, 0.1), balanco: 11.5, fundo: 3, fica: 0.3, cai: 7, sobe: -3, pulsa: 0.75, boca: [440, 1500], foco: 8.5, tau: 0.13, metal: 0.1, eco: 0.24 }, R);
};

/** Rangido da mola cedendo devagar: vários trancos pequenos que vão ficando mais juntos. */
export const rangido = (s: number, { dur: D = 0.8, de = 90, ate = 420, f = 1650, t60 = 0.024, treme = 0.12, sobe = 0, eco = 0.14 } = {}): Onda => {
  const R = sorte(s, 4), dur = D * varia(R, 0.15), y = silencio(dur + 0.1), g = 0.92 + 0.16 * R();
  let t = 0.01;
  while (t < dur) {
    const u = t / dur, v = Math.sin(Math.PI * Math.min(1, u * 1.08)) ** 0.7, k = g * (1 + sobe * u);
    somar(y, bater([[f * k, 0.5, t60], [f * 2.27 * k, 0.42, t60 * 0.8], [f * 3.9 * k, 0.25, t60 * 0.6], [f * 5.6 * k, 0.12, t60 * 0.4]]), t, v * varia(R, 0.35));
    t += (1 / misturar(de, ate, u ** 1.3)) * varia(R, treme);
  }
  return acabar(passarPelaMola(y, { mistura: eco, volta: 0.4, cauda: 0.2 }));
};

// ---------- madeira, lata, vidro, pano ----------
/** Placa batida: muitos modos sorteados entre duas frequências. Quanto menor o t60, mais seco o material. */
export function placa(R: Sorte, { de = 145, ate = 2150, n = 25, t60 = 0.22, seca = 0.75, toque = 2350, forca = 1, dura = 0.003 } = {}): Onda {
  const modos: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const f = de * (ate / de) ** ((i + R()) / n); modos.push([f, (0.35 + 0.65 * R()) * (de / f) ** 0.32 * (R() < 0.5 ? -1 : 1), t60 * (de / f) ** seca * varia(R, 0.25)]); }
  return juntar([bater(modos)], [estalo(dura, toque, 0.6, 1 + Math.floor(R() * 9999), forca)]);
}
const madeira = (R: Sorte, g = 1): Onda => placa(R, { de: 145 * g, ate: 2150 * g });
/** Trinco de lata: pequeno, agudo e sem cauda. */
const trinco = (R: Sorte): Onda => { const k = varia(R, 0.06); return juntar([bater([[2150 * k, 0.4, 0.045], [3480 * k, 0.34, 0.036], [5230 * k, 0.22, 0.026]])], [estalo(0.0009, 4200, 1, 1 + Math.floor(R() * 999), 0.8)]); };

export const tampaFecha = (s: number, { de = 142, ate = 2200, n = 25, t60 = 0.23, seca = 0.75, toque = 2350, forca = 1, dura = 0.003, repique = 0.23, espera = 0.046, lata = 0.09, sujo = 1.2 } = {}): Onda => {
  const R = sorte(s, 5), o = { de, ate, n, t60, seca, toque, forca, dura }, e = espera * varia(R, 0.2);
  return acabar(saturar(juntar([placa(R, o)], [placa(R, { ...o, de: de * 1.3 }), e, repique], [placa(R, { ...o, de: de * 1.5 }), e * 1.7, repique * 0.4], [trinco(R), e * 0.8, lata]), sujo));
};
export const tampaAbre = (s: number): Onda => {
  const R = sorte(s, 6), sobe = filtrar(chiado(0.1, (t) => suave(t / 0.05) * Math.exp(-t / 0.05), s), 'faixa', (t) => 700 + 9000 * t, 1.1);
  return acabar(juntar([trinco(R), 0, 0.8], [sobe, 0.008, 0.7], [madeira(R, 1.35), 0.1 * varia(R, 0.1), 0.55]));
};
export const pezinho = (s: number): Onda => { const R = sorte(s, 7), k = varia(R, 0.1); return acabar(juntar([bater([[318 * k, 0.6, 0.05], [742 * k, 0.6, 0.035], [1460 * k, 0.22, 0.02]])], [estalo(0.002, 1500 * k, 0.8, s + 40, 0.7)], [chiado(0.05, (t) => 0.1 * Math.exp(-t / 0.012), s), 0.004])); };
/** Passo do sapatão: baque macio e um guincho de sola. */
export const sapato = (s: number): Onda => {
  const R = sorte(s, 8), k = varia(R, 0.07), dur = 0.085 * varia(R, 0.15);
  const guincho = filtrar(oscilar(dur, (t) => k * (690 + 620 * suave(t / dur)), (t) => suave(t / 0.008) * (1 - suave((t - dur * 0.55) / (dur * 0.45))), 'pulso', 0.3), 'faixa', 1500 * k, 1.1);
  return acabar(juntar([bater([[165, 0.6, 0.07], [390 * k, 0.55, 0.05], [820 * k, 0.3, 0.03]])], [estalo(0.004, 700, 0.7, s + 9, 0.6)], [guincho, 0.016, 0.62]));
};
/** Bolinha de vidro na cabeça de madeira oca. */
export const cabecada = (s: number, { f = 545, t60 = 0.09, vidro = 0.12, toque = 0.7, x2 = 2.19, x3 = 4, oca = 0.8 } = {}): Onda => {
  const R = sorte(s, 9), k = varia(R, 0.03) * f;
  return acabar(juntar([placa(R, { de: 420, ate: 3600, n: 14, t60: 0.06 }), 0, oca], [bater([[k, 1, t60], [k * x2, 0.55, t60 * 0.65], [k * x3, 0.26, t60 * 0.32]])], [bater([[3900, vidro, 0.03], [6100, vidro * 0.6, 0.018]])], [estalo(0.0012, 3000, 1, s + 3, toque)]));
};
/** Bolinha de gude caindo na luva: um plim curto com afinação. */
export const gude = (s: number): Onda => { const R = sorte(s, 10), f = 1046.5; return acabar(juntar([bater([[f, 0.75, 0.24], [f * 2.76, 0.3 * varia(R, 0.2), 0.11], [f * 5.4, 0.14, 0.05]])], [estalo(0.0011, 5200, 1, s + 7, 0.35)], [bater([[430, 0.3, 0.04]])])); };
/** Lâmina da caixinha de música, em dó. As outras notas saem desta, mais rápida ou mais lenta. */
export const caixinha = (s: number): Onda => { const f = 1046.5, R = sorte(s, 11); return acabar(juntar([bater([[f, 0.9, 1.15 * varia(R, 0.15)], [f * 2.004, 0.12 * varia(R, 0.5), 0.7], [f * 3.01, 0.07 * varia(R, 0.6), 0.4], [f * 6.27, 0.17 * varia(R, 0.5), 0.14 * varia(R, 0.3)], [f * 9.1, 0.05 * varia(R, 0.6), 0.05]])], [estalo(0.0008, 5600, 1.2, s + 21, 0.32 * varia(R, 0.3))], [bater([[520, 0.1, 0.05], [905, 0.08, 0.04]])]), 0.0004, 0.05); };
export const catraca = (s: number): Onda => {
  const R = sorte(s, 12), y = silencio(0.07);
  for (let i = 0; i < 3; i++) { const k = varia(R, 0.08); somar(y, juntar([bater([[790 * k, 0.4, 0.018], [1910 * k, 0.45, 0.02], [3320 * k, 0.32, 0.014]])], [estalo(0.0009, 3300, 1.2, s * 5 + i, 0.6)]), i * 0.0125 * varia(R, 0.2), 0.55 + 0.25 * i); }
  return acabar(y);
};
/** Luva de pano abafada. */
export const luva = (s: number): Onda => { const R = sorte(s, 13); return acabar(juntar([filtrar(chiado(0.09, (t) => Math.exp(-t / 0.014), s), 'grave', 1500 * varia(R, 0.15), 0.8)], [bater([[260, 0.4, 0.04], [520 * varia(R, 0.1), 0.3, 0.03]])])); };
/** Alguém tentando segurar a tampa: a mesma madeira batendo muitas vezes, e o trinco junto. */
export const tremelique = (s: number, { pausa = 0.045, solta = 0.085, lata = 0.3, t60 = 0.05, forca = 4, de = 160, ate = 3600 } = {}): Onda => {
  const R = sorte(s, 14), dur = 1.3, y = silencio(dur + 0.3), golpe = placa(R, { de, ate, t60, forca }), outro = placa(R, { de: de * 1.3, ate: ate * 1.3, t60, forca }), clac = trinco(R);
  for (let t = 0.02; t < dur; t += pausa + R() * solta) { const v = (0.3 + 0.7 * R()) * (0.6 + 0.4 * Math.sin((t / dur) * Math.PI)); somar(y, R() < 0.6 ? golpe : outro, t, v); if (R() < lata) somar(y, clac, t + 0.006, v * 0.5); }
  return acabar(y);
};

// ---------- sopros de brinquedo ----------
/** Palheta de borracha: o apito dentro de um brinquedo de apertar. */
export function apito(dur: number, f: Curva, vol: Curva, semente: number, { largura = 0.27, ar = 0.16, corpo = [1250, 2750, 4400], raspa = 0 } = {}): Onda {
  const base = oscilar(dur, f, (t) => vol(t) * (raspa ? 1 - raspa * (0.5 + 0.5 * Math.sin(TAU * 62 * t)) : 1), 'pulso', largura), F = corpo.map((c, i) => new Filtro(c, [2.6, 3.4, 4][i] ?? 3)), y = new Float32Array(base.length), R = sorteio(semente * 313 + 7), sopro = new Filtro(4800, 0.8);
  for (let i = 0; i < y.length; i++) {
    const x = base[i], v = vol(i / TAXA);
    y[i] = F[0].passar(x).faixa * 0.95 + F[1].passar(x).faixa * 0.6 + F[2].passar(x).faixa * 0.3 + x * 0.14 + sopro.passar((R() * 2 - 1) * v).faixa * ar;
  }
  return y;
}
/** Buzina de borracha no nariz: fóm quando aperta, fim quando solta. */
export const buzina = (s: number): Onda => {
  const R = sorte(s, 15), k = varia(R, 0.09), d = 0.17 * varia(R, 0.2);
  const op = { largura: 0.2, ar: 0.1, corpo: [820, 1750, 3000] };
  const aperta = apito(d, (t) => k * (286 + 46 * suave(t / 0.03) - 34 * suave((t - d * 0.7) / (d * 0.3))), (t) => suave(t / 0.008) * (1 - suave((t - d + 0.035) / 0.035)), s, op);
  const solta = apito(0.11, (t) => k * (430 + 260 * t), (t) => 0.5 * suave(t / 0.02) * (1 - suave((t - 0.05) / 0.06)), s + 50, { ...op, ar: 0.35 });
  return acabar(saturar(juntar([aperta], [solta, d + 0.03, 0.6]), 1.6));
};
/** Apito de êmbolo: o chapéu caindo do céu. */
export const chapeuCai = (s: number): Onda => {
  const R = sorte(s, 16), dur = 0.62 * varia(R, 0.08), a = 1650 * varia(R, 0.08), b = 520 * varia(R, 0.1);
  const f: Curva = (t) => a * (b / a) ** suave(t / dur) * (1 + 0.018 * Math.sin(TAU * 6.5 * t)), v: Curva = (t) => suave(t / 0.03) * (1 - suave((t - dur + 0.05) / 0.05));
  const ar = filtrar(chiado(dur, (t) => 0.16 * v(t), s), 'faixa', (t) => f(t) * 1.02, 6);
  return acabar(juntar([oscilar(dur, f, (t) => 0.8 * v(t))], [oscilar(dur, (t) => 2 * f(t), (t) => 0.13 * v(t))], [oscilar(dur, (t) => 3 * f(t), (t) => 0.06 * v(t))], [ar, 0, 2.2], [luva(s + 3), dur + 0.03, 0.9]));
};

// ---------- Bolinhas ----------
/** Latido de brinquedo de apertar: um "au" bem pequeno e rouco. Em metade das vezes o ar volta apitando para dentro da borracha. */
export const latido = (s: number, { sai = 576, pico = 1045, chega = 760, d1 = 0.06, d2 = 0.117, raspa = 1, sopro = 0.57, volta = s % 2 ? 0 : 0.22, sujo = 3 } = {}): Onda => {
  const R = sorte(s, 20), k = varia(R, 0.07), comum = { c: '' as const, v: 'a' as const, forca: 1, raspa, sopro }, d = d1 + d2;
  const au = falarCom({ tipo: 'ai', dur: d, silabas: [{ ...comum, t: 0.004, d: d1, f0: sai * k, f1: pico * k }, { ...comum, t: 0.004 + d1, d: d2, v2: 'u', f0: pico * k, f1: chega * k }] }, TIMBRES.cachorrinha, s);
  const fi = apito(0.1, pontos(0, 900 * k, 0.09, 1420 * k), (t) => 0.4 * suave(t / 0.02) * (1 - suave((t - 0.045) / 0.05)), s + 77, { ar: 0.6 });
  return acabar(juntar([saturar(au, sujo)], [fi, d + 0.07, volta]), 0.0008, 0.02);
};
export const aperto = (s: number): Onda => {
  const R = sorte(s, 21), k = varia(R, 0.13), d = 0.085 * varia(R, 0.2);
  const entra = apito(d, pontos(0, 860 * k, 0.03, 1620 * k, d, 1380 * k), (t) => suave(t / 0.005) * (1 - suave((t - d + 0.02) / 0.02)), s, { ar: 0.25 });
  const sai = apito(0.13, pontos(0, 1240 * k, 0.12, 790 * k), (t) => 0.55 * suave(t / 0.015) * (1 - suave((t - 0.05) / 0.08)), s + 31, { ar: 0.5, largura: 0.35 });
  return acabar(saturar(juntar([entra], [sai, d + 0.055, 0.75]), 1.4));
};
/** "Hm?" de cachorro curioso. */
export const ganido = (s: number): Onda => {
  const R = sorte(s, 22), k = varia(R, 0.1), d = 0.42 * varia(R, 0.15), sobe = s % 3 !== 0;
  const f: Curva = (t) => k * (sobe ? 640 + 520 * suave((t - d * 0.3) / (d * 0.6)) : 1050 - 330 * suave(t / d)) * (1 + 0.012 * Math.sin(TAU * 9 * t));
  const v: Curva = (t) => 0.8 * suave(t / 0.05) * (1 - suave((t - d + 0.09) / 0.09));
  return acabar(juntar([apito(d, f, v, s, { largura: 0.42, ar: 0.08, corpo: [1100, 2400, 3900] }), 0, 0.7], [oscilar(d, f, (t) => 0.5 * v(t))]), 0.004, 0.03);
};
/** Força: o ar saindo do brinquedo bem devagar. Para de repente. */
export const esforco = (s: number): Onda => {
  const R = sorte(s, 23), k = varia(R, 0.08), d = 0.52 * varia(R, 0.12), f: Curva = (t) => k * (560 + 330 * (t / d) ** 1.4) * (1 + 0.035 * Math.sin(70 * t));
  return acabar(apito(d, f, (t) => (0.35 + 0.65 * (t / d)) * suave(t / 0.05) * (0.72 + 0.28 * Math.sin(70 * t)), s, { largura: 0.16, ar: 0.5, corpo: [1500, 3000, 4600] }), 0.01, 0.006);
};
export const patinha = (s: number): Onda => { const R = sorte(s, 24), k = varia(R, 0.13); return acabar(juntar([bater([[255 * k, 0.5, 0.045], [640 * k, 0.65, 0.03], [1180 * k, 0.3, 0.018]])], [filtrar(chiado(0.045, (t) => Math.exp(-t / 0.009), s), 'agudo', 2600), 0.002, 0.12])); };
/** Ploft. Uma vez em cada tantas, vem um pingo atrasado. */
export const ploft = (s: number, raro = false, { g0 = 446, gx = 3.9, gd = 0.085, gv = 1.08, tv = 0.6, tf = 1319, tt = 0.05, bv = 0.35, bf = 170, mv = 0.68, sujo = 2.3, atraso = 0.03 } = {}): Onda => {
  const R = sorte(s, 25), k = varia(R, 0.1);
  const gota = oscilar(gd * 1.4, (t) => k * g0 * (1 + (gx - 1) * suave(t / gd)), (t) => suave(t / 0.004) * Math.exp(-t / (gd * 0.5)));
  const tapa = filtrar(chiado(tt * 6, (t) => suave(t / 0.003) * Math.exp(-t / tt), s), 'faixa', (t) => k * (tf * Math.exp(-t / 0.05) + 330), 1.3);
  const baque = oscilar(0.22, (t) => k * (bf + bf * 1.25 * Math.exp(-t / 0.03)), (t) => suave(t / 0.003) * Math.exp(-t / 0.055), 'triangulo');
  const mole = oscilar(0.13, (t) => k * (420 - 1100 * t), (t) => 0.5 * suave(t / 0.02) * Math.exp(-t / 0.035));
  const y = saturar(juntar([gota, 0, gv], [tapa, atraso, tv], [baque, atraso, bv], [mole, atraso + 0.014, mv]), sujo);
  if (!raro) return acabar(y, 0.001, 0.03);
  const pingo = oscilar(0.07, (t) => k * (880 + 1100 * suave(t / 0.05)), (t) => suave(t / 0.003) * Math.exp(-t / 0.02));
  return acabar(juntar([y], [pingo, 0.72, 0.4]), 0.001, 0.02);
};
export const chuteDeGrama = (s: number, { dur = 0.15, ataque = 0.012, tau = 0.035, f = 4600, desce = 14000, q = 0.8, folhas = 6, terra = 0.35 } = {}): Onda => {
  const R = sorte(s, 26), fk = f * varia(R, 0.12), y = filtrar(chiado(dur, (t) => suave(t / ataque) * Math.exp(-t / tau) * (0.6 + 0.4 * R()), s), 'faixa', (t) => Math.max(900, fk - desce * t), q);
  for (let i = 0; i < folhas; i++) somar(y, estalo(0.0016, 1300 + R() * 4600, 1.4, s * 9 + i, 0.6 * R()), 0.008 + R() * dur * 0.6);
  return acabar(juntar([y], [bater([[290 * varia(R, 0.1), terra, 0.04]])]));
};
/** Torrão de grama no vidro: o baque do vidro, o tapa molhado e a terra que escorre. */
export const torrao = (s: number): Onda => {
  const R = sorte(s, 36), k = varia(R, 0.1), y = silencio(0.34);
  somar(y, bater([[196 * k, 0.8, 0.05], [420 * k, 0.6, 0.035], [980 * k, 0.18, 0.02]]));
  somar(y, filtrar(chiado(0.16, (t) => suave(t / 0.003) * Math.exp(-t / 0.03), s), 'faixa', (t) => k * (2100 * Math.exp(-t / 0.04) + 480), 1.1), 0.002, 1.1);
  somar(y, oscilar(0.1, (t) => k * (520 - 2600 * t), (t) => 0.4 * suave(t / 0.006) * Math.exp(-t / 0.024), 'triangulo'), 0.012);
  for (let i = 0; i < 9; i++) somar(y, estalo(0.0018, 900 + R() * 3200, 1.3, s * 17 + i, 0.35 * R()), 0.05 + R() * 0.24);
  return acabar(saturar(y, 1.5), 0.001, 0.03);
};
/** Pff! O ar sai pelo nariz, com desdém. */
export const bufo = (s: number): Onda => {
  const R = sorte(s, 37), k = varia(R, 0.1), d = 0.2 * varia(R, 0.15);
  const ar = filtrar(chiado(d + 0.12, (t) => suave(t / 0.012) * Math.exp(-Math.max(0, t - 0.03) / 0.07) * (0.7 + 0.3 * Math.sin(TAU * 38 * t)), s), 'faixa', (t) => k * (2300 - 4200 * t), 1.5);
  const voz = apito(d, pontos(0, 690 * k, 0.04, 760 * k, d, 430 * k), (t) => 0.5 * suave(t / 0.012) * (1 - suave((t - d * 0.4) / (d * 0.6))), s, { largura: 0.3, ar: 0.6 });
  return acabar(juntar([ar, 0, 1.2], [voz, 0.004, 0.7]), 0.002, 0.03);
};
export const farejar = (s: number): Onda => {
  const R = sorte(s, 27), y = silencio(0.62);
  for (let i = 0, t = 0; i < 3; i++) { const d = 0.075 * varia(R, 0.15); somar(y, filtrar(chiado(d + 0.02, (u) => suave(u / 0.02) * (1 - suave((u - d * 0.6) / (d * 0.4))), s * 3 + i), 'faixa', (u) => (1500 + 260 * i) * varia(R, 0) + 9000 * u, 2.4), t, 0.7 + 0.15 * i); t += 0.13 * varia(R, 0.12); }
  return acabar(realcar(y, 2900, 3, 0.4));
};
/** Mordida em telhado de brinquedo: a tábua cede e estala. */
export const nhac = (s: number): Onda => {
  const R = sorte(s, 28);
  return acabar(saturar(juntar([placa(R, { de: 330, ate: 3800, n: 18, t60: 0.09 })], [croc(s + 40, { graos: 26, dur: 0.16 }), 0.012, 0.7], [placa(R, { de: 420, ate: 3000, n: 12, t60: 0.06 }), 0.1 * varia(R, 0.2), 0.4]), 1.4));
};
/** Mastigada seca: muitas quebras pequenas em um décimo de segundo. */
export const croc = (s: number, { graos = 40, dur = 0.25, junta = 1.7, f = 2200, fx = 8200, curto = 0.005, longo = 0.007, corpo = 0.2, sujo = 4.5, q = 0.9 } = {}): Onda => {
  const R = sorte(s, 29), y = silencio(dur * 1.7), n = Math.round(graos * varia(R, 0.2));
  for (let i = 0; i < n; i++) { const u = R() ** junta; somar(y, estalo(curto + R() * longo, f + R() ** 1.4 * fx, q, s * 31 + i, (0.35 + 0.65 * R() ** 2) * (1 - 0.6 * u)), 0.003 + u * dur); }
  return acabar(saturar(juntar([y], [bater([[335 * varia(R, 0.1), corpo, 0.04], [810 * varia(R, 0.1), corpo * 0.8, 0.028]])]), sujo));
};
export const glup = (s: number): Onda => {
  const R = sorte(s, 30), k = varia(R, 0.1);
  const a = oscilar(0.07, (t) => k * (430 - 3300 * t), (t) => suave(t / 0.01) * (1 - suave((t - 0.04) / 0.03)), 'triangulo'), b = oscilar(0.12, (t) => k * (210 + 480 * suave(t / 0.075)), (t) => suave(t / 0.01) * Math.exp(-t / 0.045), 'triangulo');
  return acabar(juntar([a, 0, 0.8], [b, 0.085, 1], [estalo(0.002, 900, 1.2, s, 0.25), 0.083]), 0.002, 0.02);
};
export const petiscoCai = (s: number, { de = 620, ate = 5200, n = 16, t60 = 0.07, seca = 0.7, toque = 2600, forca = 1.2 } = {}): Onda => acabar(placa(sorte(s, 31), { de, ate, n, t60, seca, toque, forca }));
export const freada = (s: number): Onda => {
  const R = sorte(s, 32), d = 0.4 * varia(R, 0.1), k = varia(R, 0.08), v: Curva = (t) => suave(t / 0.02) * (1 - suave((t - d * 0.55) / (d * 0.45)));
  const terra = filtrar(chiado(d, (t) => v(t) * (0.55 + 0.45 * Math.sin(TAU * (46 - 40 * t) * t)), s), 'faixa', (t) => 2600 - 2900 * t, 0.9);
  const canto = apito(d, (t) => k * (1480 - 900 * (t / d)) * (1 + 0.03 * Math.sin(TAU * 31 * t)), (t) => 0.42 * v(t), s, { largura: 0.4, ar: 0.1 });
  return acabar(juntar([terra, 0, 1.1], [canto, 0, 0.75]));
};
/** Patas patinando no lugar antes de disparar. */
export const patina = (s: number): Onda => {
  const R = sorte(s, 33), y = silencio(0.62);
  for (let i = 0; i < 9; i++) { const f = [330, 415, 372, 466][i % 4] * varia(R, 0.03); somar(y, juntar([bater([[f, 0.9, 0.085], [f * 1.59, 0.42, 0.05], [f * 2.3, 0.2, 0.03]])], [estalo(0.0018, 1500, 0.9, s * 3 + i, 0.5)]), 0.01 + i * 0.05 * varia(R, 0.05), 0.5 + 0.055 * i); }
  return acabar(y);
};
export const disparada = (s: number): Onda => {
  const R = sorte(s, 34), d = 0.55 * varia(R, 0.08), v: Curva = (t) => suave(t / 0.07) * Math.exp(-Math.max(0, t - 0.1) / 0.14);
  const vento = filtrar(chiado(d, v, s), 'faixa', (t) => 520 + 3400 * suave(t / 0.16) - 2600 * suave((t - 0.16) / 0.35), 1.5);
  return acabar(juntar([vento, 0, 1.5], [oscilar(0.22, (t) => 330 * (4.6 ** suave(t / 0.2)), (t) => 0.3 * suave(t / 0.03) * (1 - suave((t - 0.12) / 0.1)), 'triangulo')]), 0.004, 0.05);
};
/** Respiração de quem correu: curta, alegre, baixinha. */
export const arfar = (s: number, { passo = 0.2, dur = 0.14, f = 1300, vira = 1.5, q = 2.4, brilho = 0.6 } = {}): Onda => {
  const R = sorte(s, 35), y = silencio(passo * 6 + 0.1);
  for (let i = 0; i < 6; i++) somar(y, filtrar(chiado(dur * 1.4, (t) => suave(t / (dur * 0.3)) * (1 - suave((t - dur * 0.5) / (dur * 0.8))), s * 5 + i), 'faixa', f * (i % 2 ? 1 / Math.sqrt(vira) : Math.sqrt(vira)) * varia(R, 0.07), q), 0.01 + i * passo, i % 2 ? 1 : 0.65);
  return acabar(realcar(y, 2700, 2, brilho));
};
export const clique = (s: number): Onda => { const k = 1 + ((s % 5) - 2) * 0.03; return acabar(juntar([bater([[1240 * k, 0.6, 0.026], [2480 * k, 0.3, 0.016]])], [estalo(0.0009, 3000, 1, s, 0.4)])); };
