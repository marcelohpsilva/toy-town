// Ferramentas de som em código puro. Não usa nada do navegador: roda no worker, na página e nos testes.
import { limitar, sorteio, suave, TAU } from '../nucleo/matematica';

export const TAXA = 44100;
export type Onda = Float32Array;
/** Som guardado à espera de tocar: ocupa metade da memória. */
export type OndaCurta = Int16Array;
export const encurtar = (y: Onda): OndaCurta => { const z = new Int16Array(y.length); for (let i = 0; i < y.length; i++) z[i] = Math.round(Math.max(-1, Math.min(1, y[i])) * 32767); return z; };
export const esticar = (z: OndaCurta): Onda => { const y = new Float32Array(z.length); for (let i = 0; i < z.length; i++) y[i] = z[i] / 32767; return y; };
/** Um valor que muda com o tempo, em segundos. */
export type Curva = (t: number) => number;

export const silencio = (seg: number): Onda => new Float32Array(Math.max(1, Math.ceil(seg * TAXA)));

/** Soma `de` em `em` a partir do instante t. */
export function somar(em: Onda, de: Onda, t = 0, vol = 1): Onda {
  const i0 = Math.round(t * TAXA), n = Math.min(de.length, em.length - i0);
  for (let i = Math.max(0, -i0); i < n; i++) em[i0 + i] += de[i] * vol;
  return em;
}

/** Junta vários sons, cada um no seu tempo e volume. */
export function juntar(...partes: [Onda, number?, number?][]): Onda {
  const fim = Math.max(...partes.map(([o, t = 0]) => t * TAXA + o.length)), y = new Float32Array(Math.ceil(fim) + 1);
  for (const [o, t, v] of partes) somar(y, o, t, v);
  return y;
}

/** Filtro de estado variável: aguenta mudar de frequência a cada amostra sem estalar. */
export class Filtro {
  private s1 = 0; private s2 = 0; private g = 0; private k = 1; private d = 1;
  grave = 0; faixa = 0; agudo = 0;
  constructor(f = 1000, q = 0.707) { this.ajustar(f, q); }
  ajustar(f: number, q: number): void {
    this.g = Math.tan((Math.PI * limitar(f, 10, TAXA * 0.46)) / TAXA);
    this.k = 1 / q;
    this.d = 1 / (1 + this.g * (this.g + this.k));
  }
  passar(x: number): this {
    const hp = (x - (this.k + this.g) * this.s1 - this.s2) * this.d, a = this.g * hp, bp = a + this.s1, b = this.g * bp, lp = b + this.s2;
    this.s1 = a + bp;
    this.s2 = b + lp;
    this.agudo = hp; this.faixa = bp * this.k; this.grave = lp;
    return this;
  }
}

/** Filtra um som inteiro. A frequência pode ser fixa ou uma curva. */
export function filtrar(y: Onda, tipo: 'grave' | 'agudo' | 'faixa', f: number | Curva, q = 0.707): Onda {
  const z = new Float32Array(y.length), F = new Filtro(typeof f === 'number' ? f : f(0), q);
  for (let i = 0; i < y.length; i++) {
    if (typeof f !== 'number' && i % 16 === 0) F.ajustar(f(i / TAXA), q);
    z[i] = F.passar(y[i])[tipo];
  }
  return z;
}

/** Realça uma região sem tirar o resto. */
export function realcar(y: Onda, f: number | Curva, q: number, quanto: number): Onda {
  const b = filtrar(y, 'faixa', f, q), z = new Float32Array(y.length);
  for (let i = 0; i < y.length; i++) z[i] = y[i] + b[i] * quanto;
  return z;
}

// degrau sem serrilhado: corrige as duas amostras em volta do salto
export function polir(p: number, dt: number): number {
  if (p < dt) { const x = p / dt; return x + x - x * x - 1; }
  if (p > 1 - dt) { const x = (p - 1) / dt; return x * x + x + x + 1; }
  return 0;
}

export type Forma = 'seno' | 'triangulo' | 'serra' | 'pulso';

/** Oscilador com tom e volume em curva. */
export function oscilar(dur: number, f: Curva, vol: Curva, forma: Forma = 'seno', largura = 0.5): Onda {
  const y = silencio(dur);
  let p = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / TAXA, dt = f(t) / TAXA;
    p += dt;
    if (p >= 1) p -= 1;
    let s: number;
    if (forma === 'seno') s = Math.sin(TAU * p);
    else if (forma === 'triangulo') s = 1 - 4 * Math.abs(p - 0.5);
    else if (forma === 'serra') s = 2 * p - 1 - polir(p, dt);
    else s = (p < largura ? 1 : -1) + polir(p, dt) - polir((p + 1 - largura) % 1, dt) - (2 * largura - 1);
    y[i] = s * vol(t);
  }
  return y;
}

/** Chiado com volume em curva. */
export function chiado(dur: number, vol: Curva, semente: number): Onda {
  const y = silencio(dur), R = sorteio(semente * 977 + 5);
  for (let i = 0; i < y.length; i++) y[i] = (R() * 2 - 1) * vol(i / TAXA);
  return y;
}

/** Batida: cada modo é [frequência, volume, tempo até sumir]. É assim que madeira, lata e vidro soam diferentes. */
export function bater(modos: [number, number, number][], dur?: number): Onda {
  const y = silencio(dur ?? Math.max(...modos.map((m) => m[2])) * 1.15);
  for (const [f, a, t60] of modos) {
    if (f > TAXA * 0.45) continue;
    const w = (TAU * f) / TAXA, r = Math.pow(10, -3 / (t60 * TAXA)), c = 2 * r * Math.cos(w), r2 = r * r;
    let x1 = 0, x2 = (-a * Math.sin(w)) / r; // começa em zero e sobe como seno
    for (let i = 0; i < y.length; i++) { const x = c * x1 - r2 * x2; y[i] += x; x2 = x1; x1 = x; }
  }
  return y;
}

/** Estalo curto: o contato de duas superfícies. */
export const estalo = (dur: number, f: number, q: number, semente: number, vol = 1): Onda =>
  filtrar(chiado(dur * 5, (t) => vol * Math.exp(-t / dur), semente), 'faixa', f, q);

export function saturar(y: Onda, ganho: number): Onda {
  const n = Math.tanh(ganho);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * ganho) / n;
  return y;
}

/**
 * Som passando por uma mola de metal: os agudos chegam depois dos graves e o eco volta várias vezes.
 * É o mesmo efeito das caixas de guitarra antigas.
 */
export function passarPelaMola(y: Onda, { mistura = 0.25, atraso = 0.041, volta = 0.55, estagios = 48, cauda = 0.5 } = {}): Onda {
  const K = 5, a = 0.62, n = Math.ceil(y.length + cauda * TAXA), z = new Float32Array(n), M = Math.round(atraso * TAXA), eco = new Float32Array(M);
  const px = new Float32Array(estagios * K), py = new Float32Array(estagios * K), lp = new Filtro(3900, 0.6), hp = new Filtro(220, 0.6);
  let k = 0, m = 0;
  for (let i = 0; i < n; i++) {
    const x = i < y.length ? y[i] : 0;
    let v = x - volta * eco[m];
    for (let e = 0; e < estagios; e++) {
      const j = e * K + k, s = a * v + px[j] - a * py[j];
      px[j] = v; py[j] = s; v = s;
    }
    v = lp.passar(v).grave;
    v = hp.passar(v).agudo;
    eco[m] = v;
    if (++m === M) m = 0;
    if (++k === K) k = 0;
    z[i] = x * (1 - mistura * 0.35) + v * mistura * 1.6;
  }
  return z;
}

/** Começo e fim em zero, para não estalar. */
export function acabar(y: Onda, entra = 0.001, sai = 0.012): Onda {
  const a = Math.min(y.length, Math.round(entra * TAXA)), b = Math.min(y.length, Math.round(sai * TAXA));
  for (let i = 0; i < a; i++) y[i] *= i / a;
  for (let i = 0; i < b; i++) y[y.length - 1 - i] *= suave(i / b);
  return y;
}

/** Corta o silêncio do fim. */
export function aparar(y: Onda, limite = 0.0012): Onda {
  let n = y.length;
  while (n > 64 && Math.abs(y[n - 1]) < limite) n--;
  return n < y.length ? y.slice(0, n) : y;
}

/**
 * Volume percebido no alto-falante do iPhone, que quase não toca abaixo de 300 Hz.
 * Devolve o trecho mais forte de 90 ms, em dB.
 */
export function volumePercebido(y: Onda): number {
  const h = new Filtro(330, 0.7), p = new Filtro(2600, 0.6), J = Math.round(0.09 * TAXA), q = new Float64Array(J);
  let soma = 0, max = 1e-12;
  for (let i = 0; i < y.length; i++) {
    const a = h.passar(y[i]).agudo, v = a + 0.45 * p.passar(a).faixa, e = v * v;
    soma += e - q[i % J];
    q[i % J] = e;
    if (soma > max) max = soma;
  }
  return 10 * Math.log10(max / J);
}

/** Deixa o som no volume pedido, em dB, segurando os picos sem distorcer. */
export function nivelar(y: Onda, alvo = -16, teto = 0.89): Onda {
  const g = Math.pow(10, (alvo - volumePercebido(y)) / 20), z = new Float32Array(y.length), volta = Math.exp(-1 / (0.05 * TAXA)), L = Math.round(0.002 * TAXA);
  // limitador que olha 2 ms à frente
  let ganho = 1;
  const pede = new Float32Array(y.length);
  for (let i = 0; i < y.length; i++) { const p = Math.abs(y[i] * g); pede[i] = p > teto ? teto / p : 1; }
  for (let i = 0; i < y.length; i++) {
    let alvoG = 1;
    for (let j = i; j < Math.min(y.length, i + L); j += 1) if (pede[j] < alvoG) alvoG = pede[j];
    ganho = alvoG < ganho ? ganho + (alvoG - ganho) * 0.12 : 1 - (1 - ganho) * volta;
    z[i] = limitar(y[i] * g * Math.min(ganho, 1), -teto, teto);
  }
  return z;
}
