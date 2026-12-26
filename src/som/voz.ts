// A voz dos bonecos. Um pulso de garganta passa por ressonâncias que imitam a boca, sílaba por sílaba.
// Nada aqui é palavra: as sílabas vêm de fala.ts, inventadas na hora.
import { limitar, misturar, sorteio, suave, TAU } from '../nucleo/matematica';
import { Filtro, TAXA, acabar, passarPelaMola, polir, realcar, saturar, type Onda } from './dsp';
import { tomDaSilaba, type Consoante, type Fala, type Silaba, type Vogal } from './fala';

export interface Timbre {
  /** Tamanho da boca: acima de 1 soa menor e mais agudo. */
  boca: number;
  /** Sopro que acompanha a voz. */
  sopro: number;
  /** Quanto a voz passa por uma mola. */
  mola: number;
  /** Ressonância do corpo do boneco, em hertz. */
  corpo: number;
  brilho: number;
  /** Quanto o tom vacila sozinho. Sem isso, voz grave e comprida vira teclado. */
  bamba?: number;
}

export const TIMBRES = {
  /** Cabeça de madeira na ponta de uma mola. */
  palhaco: { boca: 1.17, sopro: 0.1, mola: 0.36, corpo: 760, brilho: 5000 },
  /** Filhote de poodle de borracha. */
  cachorrinha: { boca: 1.67, sopro: 0, mola: 0, corpo: 2090, brilho: 3900 },
  /** Barriga de pano com sono dentro. */
  urso: { boca: 0.93, sopro: 0.36, mola: 0, corpo: 620, brilho: 3200, bamba: 0.62 },
  /** Garganta de alto-falante dentro de uma lata. */
  robo: { boca: 1.28, sopro: 0, mola: 0, corpo: 1480, brilho: 6500 },
  /** Robozinho de plástico, minúsculo. */
  robozinho: { boca: 1.62, sopro: 0.02, mola: 0, corpo: 2300, brilho: 7000 },
  /** Pulmão de plástico oco, com capacete em volta. */
  soldado: { boca: 1.12, sopro: 0.02, mola: 0, corpo: 1750, brilho: 5200 },
  /** Bigode na frente de tudo. */
  mecanico: { boca: 0.96, sopro: 0.08, mola: 0, corpo: 880, brilho: 2900, bamba: 0.35 },
  /** Cabeça de vinil, vazia e polida. */
  boneca: { boca: 1.36, sopro: 0.08, mola: 0, corpo: 2450, brilho: 6800 },
  /** Radiador e entusiasmo. */
  carrinho: { boca: 1.18, sopro: 0, mola: 0.1, corpo: 1250, brilho: 4600 },
  /** Peito de herói, de plástico maciço. */
  articulado: { boca: 0.88, sopro: 0.04, mola: 0, corpo: 460, brilho: 3600, bamba: 0.15 },
  /** Massa molhada: tudo sai redondo. */
  massinha: { boca: 1.3, sopro: 0.03, mola: 0, corpo: 640, brilho: 2300 },
  /** Uma caverna com educação. */
  dinossauro: { boca: 0.78, sopro: 0.12, mola: 0, corpo: 330, brilho: 2600, bamba: 0.5 },
} satisfies Record<string, Timbre>;

const VOGAIS: Record<Vogal, [number, number, number]> = {
  a: [760, 1260, 2550], é: [580, 1820, 2560], ê: [410, 2080, 2680], i: [300, 2300, 3050], ó: [570, 920, 2500], ô: [420, 800, 2450], u: [330, 740, 2350], ã: [500, 1380, 2500], m: [270, 1080, 2250],
};
/** Onde a boca está quando a consoante solta, e quanto ela dura. */
const CONSOANTES: Record<Consoante, { f: [number, number, number]; d: number; tipo: '' | 'sopro' | 'surda' | 'sonora' | 'nasal' | 'liquida' | 'chiada'; chia?: [number, number, number] }> = {
  '': { f: [0, 0, 0], d: 0, tipo: '' },
  h: { f: [0, 0, 0], d: 0.03, tipo: 'sopro' },
  p: { f: [300, 850, 2250], d: 0.05, tipo: 'surda', chia: [900, 0.8, 0.6] },
  b: { f: [280, 850, 2250], d: 0.042, tipo: 'sonora', chia: [700, 0.8, 0.35] },
  t: { f: [320, 1750, 2700], d: 0.05, tipo: 'surda', chia: [3900, 1.4, 0.8] },
  d: { f: [300, 1700, 2650], d: 0.04, tipo: 'sonora', chia: [3300, 1.2, 0.35] },
  k: { f: [330, 1700, 2150], d: 0.052, tipo: 'surda', chia: [1800, 2.2, 0.8] },
  g: { f: [290, 1600, 2150], d: 0.042, tipo: 'sonora', chia: [1500, 2, 0.35] },
  m: { f: [270, 900, 2200], d: 0.055, tipo: 'nasal' },
  n: { f: [270, 1500, 2500], d: 0.05, tipo: 'nasal' },
  nh: { f: [270, 2050, 2800], d: 0.065, tipo: 'nasal' },
  l: { f: [360, 1150, 2700], d: 0.045, tipo: 'liquida' },
  r: { f: [420, 1400, 2300], d: 0.026, tipo: 'liquida' },
  s: { f: [320, 1700, 2650], d: 0.07, tipo: 'chiada', chia: [6200, 1.1, 0.55] },
  x: { f: [320, 1900, 2500], d: 0.075, tipo: 'chiada', chia: [3000, 1.3, 0.7] },
  f: { f: [320, 1000, 2300], d: 0.07, tipo: 'chiada', chia: [1500, 0.5, 0.5] },
  v: { f: [310, 1000, 2300], d: 0.05, tipo: 'sonora', chia: [1500, 0.5, 0.15] },
};

interface Quadro { voz: number; sopro: number; chia: number; cf: number; cq: number; f1: number; f2: number; f3: number; nasal: number; f0: number; raspa: number }
const BLOCO = 32;

/** O que a boca está fazendo no instante t. */
function quadroEm(silabas: Silaba[], t: number, T: Timbre): Quadro {
  const q: Quadro = { voz: 0, sopro: 0, chia: 0, cf: 2000, cq: 1, f1: 500, f2: 1500, f3: 2500, nasal: 0, f0: 200, raspa: 0 };
  let i = silabas.findIndex((s) => t < s.t + s.d);
  if (i < 0) i = silabas.length - 1;
  const s = silabas[i], u = t - s.t, prox = silabas[i + 1], ant = silabas[i - 1];
  if (u < 0) return { ...q, f0: s.f0 };
  const C = CONSOANTES[s.c], d = Math.min(C.d, s.d * 0.45), k = limitar((u - d) / Math.max(0.01, s.d - d), 0, 1), V1 = VOGAIS[s.v], V2 = VOGAIS[s.v2 ?? s.v];
  const vira = s.v2 ? suave((k - 0.25) / 0.6) : 0, sai = C.f[0] ? suave((u - d + 0.012) / 0.055) : 1;
  const alvo = (j: number) => { const v = misturar(V1[j], V2[j], vira); return C.f[j] ? misturar(C.f[j], v, sai) : v; };
  q.f0 = tomDaSilaba(s, limitar(u, 0, s.d));
  q.f1 = alvo(0); q.f2 = alvo(1); q.f3 = alvo(2);
  q.raspa = s.raspa ?? 0;
  const muda = s.v === 'm' ? 1 : 0;
  q.nasal = Math.max(muda * (1 - vira), s.v === 'ã' ? 0.5 : 0, C.tipo === 'nasal' ? 1 - sai : 0);
  // entra rápido e sai macio; se a próxima sílaba vem colada, não chega ao silêncio
  const colada = prox && prox.t - (s.t + s.d) < 0.02 && ['sonora', 'nasal', 'liquida', ''].includes(CONSOANTES[prox.c].tipo) ? 0.4 : 0;
  const vemColada = ant && s.t - (ant.t + ant.d) < 0.02 && ['nasal', 'liquida', ''].includes(C.tipo) ? 0.4 : 0;
  const curta = Math.min(0.05, s.d * 0.4), env = misturar(vemColada, 1, suave((u - d * 0.6) / 0.018)) * misturar(1, colada, suave((u - s.d + curta) / curta)) * (1 - 0.18 * k);
  const sopro = limitar((s.sopro ?? 0) + T.sopro, 0, 1);
  q.voz = env * (1 - sopro * 0.85) * s.forca;
  q.sopro = env * sopro * s.forca;
  if (muda) { q.voz *= 0.62; q.f3 = 2250; }
  if (u < d + 0.02) {
    const p = u / Math.max(0.001, d);
    if (C.tipo === 'sopro') { q.sopro += 0.55 * s.forca * suave(p / 0.35) * (1 - suave((u - d) / 0.02)); q.voz *= suave((p - 0.45) / 0.7); }
    if (C.tipo === 'surda' && p < 1.4) { q.voz = p < 1.1 ? 0 : q.voz; q.sopro = p > 0.86 ? 0.5 * s.forca : 0; q.chia = p > 0.68 && p < 0.94 ? s.forca : 0; }
    if (C.tipo === 'sonora' && p < 1) { q.voz = 0.2 * s.forca; q.f1 = 250; q.chia = p > 0.8 ? s.forca : s.c === 'v' ? 0.5 : 0; }
    if (C.tipo === 'nasal' && p < 1) q.voz = 0.5 * s.forca;
    if (C.tipo === 'liquida' && p < 1) q.voz = (s.c === 'r' ? 0.22 : 0.55) * s.forca;
    if (C.tipo === 'chiada' && p < 1) { q.voz = 0; q.sopro = 0; q.chia = s.forca * suave(p / 0.3) * (1 - suave((p - 0.75) / 0.25)); }
  }
  if (C.chia) { q.cf = C.chia[0]; q.cq = C.chia[1]; q.chia *= C.chia[2]; }
  return q;
}

/** Ressonância com ganho 1 nos graves, para ligar uma na outra como na garganta. */
class Boca {
  private y1 = 0; private y2 = 0; private a = 1; private b = 0; private c = 0;
  ajustar(f: number, banda: number): void {
    const r = Math.exp((-Math.PI * banda) / TAXA);
    this.c = -r * r;
    this.b = 2 * r * Math.cos((TAU * Math.min(f, TAXA * 0.45)) / TAXA);
    this.a = 1 - this.b - this.c;
  }
  passar(x: number): number {
    const y = this.a * x + this.b * this.y1 + this.c * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

export function cantar(fala: Fala, T: Timbre, semente = 1): Onda {
  const R = sorteio(semente * 3571 + 11), S = fala.silabas, fim = S[S.length - 1], n = Math.ceil((fim.t + fim.d + 0.05) * TAXA), y = new Float32Array(n);
  const b1 = new Boca(), b2 = new Boca(), b3 = new Boca(), b4 = new Boca(), b5 = new Boca(), chia = new Filtro(3000, 1), brilho = new Filtro(T.brilho, 0.6), nariz = new Filtro(1000, 0.7);
  let q = quadroEm(S, 0, T), voz = 0, sopro = 0, ch = 0, nasal = 0, fase = 0, periodo = 0, forca = 1, desvio = 0, f0 = q.f0;
  const ABRE = 0.62, bamba = T.bamba ?? 0, onda = [0, 1, 2, 3].map(() => R() * TAU);
  for (let i = 0; i < n; i++) {
    if (i % BLOCO === 0) {
      const t = i / TAXA;
      q = quadroEm(S, t, T);
      f0 = q.f0 * (1 + 0.03 * bamba * (Math.sin(TAU * 2.3 * t + onda[0]) + 0.7 * Math.sin(TAU * 5.9 * t + onda[1]) + 0.45 * Math.sin(TAU * 13.1 * t + onda[2])));
      // cantor agudo abre a boca: a primeira ressonância nunca fica abaixo da nota
      const f1 = Math.max(q.f1 * T.boca, f0 * 1.04), larg = 1 + 0.4 * limitar((f0 - 350) / 400, 0, 1);
      b1.ajustar(f1, 95 * larg + 60 * q.nasal);
      b2.ajustar(Math.max(q.f2 * T.boca, f1 + 180), 130 * larg);
      b3.ajustar(q.f3 * T.boca, 200);
      b4.ajustar(3550 * T.boca, 260);
      b5.ajustar(4600 * T.boca, 340);
      chia.ajustar(q.cf * Math.sqrt(T.boca), q.cq);
    }
    // volumes deslizam, para nada estalar
    voz += (q.voz - voz) * 0.009; sopro += (q.sopro - sopro) * 0.007; ch += (q.chia - ch) * 0.02; nasal += (q.nasal - nasal) * 0.004;
    const dt = (f0 * (1 + desvio)) / TAXA;
    fase += dt;
    if (fase >= 1) {
      fase -= 1;
      periodo++;
      desvio = (R() - 0.5) * (0.014 + 0.05 * q.raspa + 0.06 * bamba);
      forca = 1 - R() * (0.06 + 0.3 * bamba) - (periodo % 2) * 0.42 * q.raspa;
    }
    let g = 0;
    if (fase < ABRE) { const e = fase / ABRE; g = 2 * e - 3 * e * e; }
    g += 0.5 * polir((fase + 1 - ABRE) % 1, dt);
    const ar = R() * 2 - 1, aberta = fase < ABRE ? 1 : 0.35;
    const x = g * voz * forca + ar * (sopro * 0.34 * (voz > 0.05 ? aberta : 1) + voz * q.raspa * 0.05 * aberta);
    let v = b5.passar(b4.passar(b3.passar(b2.passar(b1.passar(brilho.passar(x).grave)))));
    if (nasal > 0.01) v = misturar(v, nariz.passar(v).grave * 0.8, nasal * 0.8);
    y[i] = v + chia.passar(R() * 2 - 1).faixa * ch * 0.42;
  }
  return y;
}

/** Ajustes da voz de lata: quanto há de boca, de bipe e de oitava, a trepidação e o eco da lata. */
export const LATA = { boca: 1.9, bipe: 0.08, oitava: 0.52, largura: 0.22, anel: 0.5, fAnel: 124, segura: 2, volta: 0.5, corpo: 1420, quanto: 1.05, corta: 4300, sujo: 2.2 };
/** Voz do robô: a vogal de um alto-falante barato somada a um bipe por sílaba, tudo dentro de uma lata. */
export function biparCom(fala: Fala, semente = 1): Onda {
  const L = LATA, voz = cantar(fala, TIMBRES.robo, semente), n = voz.length, y = new Float32Array(n);
  let pico = 1e-9;
  for (const v of voz) pico = Math.max(pico, Math.abs(v));
  // bipe de chip: pulso com uma oitava por cima, que liga e desliga seco
  for (const s of fala.silabas) {
    const a = Math.round(s.t * TAXA), m = Math.round(s.d * TAXA), raspa = s.raspa ?? 0;
    let p = 0, q = 0;
    for (let i = 0; i < m && a + i < n; i++) {
      const u = i / TAXA, f = tomDaSilaba(s, u), dt = f / TAXA, env = suave(u / 0.004) * (1 - suave((u - s.d + 0.014) / 0.014)) * s.forca;
      p = (p + dt) % 1; q = (q + dt * 2.003) % 1;
      const pulso = (p < L.largura ? 1 : -1) + polir(p, dt) - polir((p + 1 - L.largura) % 1, dt) + 1 - 2 * L.largura;
      y[a + i] += env * (L.bipe * pulso + L.oitava * Math.sin(TAU * q)) * (1 - raspa * 0.6 * (0.5 + 0.5 * Math.sin(TAU * 71 * u)));
    }
  }
  // segura cada amostra por um instante, como um chip de brinquedo, e passa pela lata
  const chip = new Filtro(L.corta, 0.7), corpo = new Filtro(L.corpo, 1.6), fino = new Filtro(330, 0.7), A = Math.round(0.00092 * TAXA), B = Math.round(0.00137 * TAXA), la = new Float32Array(A), lb = new Float32Array(B), passo = Math.round(L.segura);
  let segura = 0;
  for (let i = 0; i < n; i++) {
    if (i % passo === 0) segura = ((voz[i] / pico) * L.boca + y[i]) * (1 - L.anel + L.anel * Math.sin((TAU * L.fAnel * i) / TAXA));
    const x = chip.passar(segura).grave, a = la[i % A], b = lb[i % B], v = x + L.volta * (a - 0.9 * b);
    la[i % A] = v; lb[i % B] = v;
    y[i] = fino.passar(v + L.quanto * corpo.passar(v).faixa).agudo;
  }
  return acabar(saturar(y, L.sujo), 0.002, 0.02);
}
/** Passa um som por uma fita que perde a força. */
export function naFita(y: Onda, velocidade: (t: number) => number, dur: number): Onda {
  const z = new Float32Array(Math.ceil(dur * TAXA)), f = new Filtro(6000, 0.7);
  for (let i = 0, p = 0; i < z.length; i++) {
    const v = velocidade(i / TAXA), k = Math.floor(p);
    if (k + 1 >= y.length) break;
    if (i % 32 === 0) f.ajustar(700 + 6000 * v, 0.7);
    z[i] = f.passar(y[k] + (y[k + 1] - y[k]) * (p - k)).grave * Math.min(1, 0.25 + v * 1.1);
    p += v;
  }
  return acabar(z, 0.002, 0.12);
}

/** Voz pronta: garganta, corpo de brinquedo e, no palhaço, a mola. */
export function falarCom(fala: Fala, T: Timbre, semente = 1): Onda {
  let y = cantar(fala, T, semente);
  let pico = 0;
  for (const v of y) pico = Math.max(pico, Math.abs(v));
  for (let i = 0; i < y.length; i++) y[i] /= pico || 1;
  y = realcar(y, T.corpo, 2.2, 0.55);
  y = saturar(y, 1.5);
  if (T.mola) y = passarPelaMola(y, { mistura: T.mola, atraso: 0.037, volta: 0.5, cauda: 0.35 });
  return acabar(y, 0.002, 0.03);
}
