// Brinquedês: planeja sílabas inventadas. O mesmo plano vira som (voz.ts) e mexe a boca do boneco.
import { limitar, sorteio, suave, TAU } from '../nucleo/matematica';

export type Vogal = 'a' | 'é' | 'ê' | 'i' | 'ó' | 'ô' | 'u' | 'ã' | 'm';
export type Consoante = '' | 'h' | 'p' | 'b' | 't' | 'd' | 'k' | 'g' | 'm' | 'n' | 'l' | 'r' | 's' | 'x' | 'f' | 'v' | 'nh';

export interface Silaba {
  /** Início e duração, em segundos. */
  t: number; d: number;
  c: Consoante; v: Vogal; v2?: Vogal;
  /** Tom no começo e no fim, em hertz. */
  f0: number; f1: number;
  forca: number;
  /** 0 = voz limpa, 1 = só sopro. */
  sopro?: number;
  /** Tremor de tom: profundidade (fração) e velocidade (hertz). */
  tremor?: number; vel?: number;
  /** Rouquidão de quem está bravo. */
  raspa?: number;
}

export type TipoFala = 'risada' | 'risadinha' | 'resmungo' | 'hunf' | 'suspiro' | 'grito' | 'ue' | 'cantarola' | 'tada' | 'opa' | 'ai' | 'dica' | 'panico' | 'soluco';
export interface Fala { tipo: TipoFala; dur: number; silabas: Silaba[] }

const ABERTURA: Record<Vogal, [number, number]> = {
  a: [0.95, 1.05], é: [0.75, 1.12], ê: [0.5, 1.15], i: [0.32, 1.25], ó: [0.75, 0.78], ô: [0.55, 0.62], u: [0.35, 0.5], ã: [0.6, 0.95], m: [0.02, 0.85],
};

/** Boca no instante u da fala: quanto abre, largura e se há voz. */
export function bocaDaFala(f: Fala, u: number): { abre: number; larga: number; voz: number } {
  for (const s of f.silabas) {
    if (u < s.t - 0.02 || u > s.t + s.d) continue;
    const k = limitar((u - s.t) / s.d, 0, 1), [a1, l1] = ABERTURA[s.v], [a2, l2] = ABERTURA[s.v2 ?? s.v];
    const fecha = suave((u - s.t + 0.02) / 0.05) * (1 - suave((k - 0.72) / 0.28) * 0.75);
    return { abre: (a1 + (a2 - a1) * k) * fecha * limitar(0.5 + s.forca * 0.5, 0, 1), larga: l1 + (l2 - l1) * k, voz: 1 };
  }
  return { abre: 0.03, larga: 1, voz: 0 };
}

/** Jeito da risada: tom de baixo e de cima, tempo de cada "há", quanto dele tem voz, e sopro. */
export const RISADA = { base: 290, alto: 750, passo: 0.142, cheio: 0.86, sopro: 0.3, escorrega: 0.6 };

const escolher = <T>(R: () => number, l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(R() * l.length))];

/** Monta uma fala nova. A mesma semente dá sempre a mesma fala. */
export function planejarFala(tipo: TipoFala, semente: number): Fala {
  const R = sorteio(semente * 7919 + tipo.length * 131 + 17), s: Silaba[] = [];
  const v = (a: number) => 1 + (R() * 2 - 1) * a; // pequena variação
  let t = 0.01;
  switch (tipo) {
    case 'risada': {
      // sobe e desce como uma mola: há há hé hí hí hé há hó hó
      const J = RISADA, n = 9 + Math.floor(R() * 4), topo = 0.42 + R() * 0.16, base = J.base * v(0.08), alto = J.alto * v(0.12), passo = J.passo * v(0.08);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), sobe = u < topo ? suave(u / topo) : 1 - suave((u - topo) / (1 - topo));
        const f = base + (alto - base) * sobe, vog: Vogal = sobe > 0.8 ? 'i' : sobe > 0.5 ? 'é' : u < topo ? 'a' : 'ó', d = passo * (0.92 + 0.42 * u * u);
        s.push({ t, d: d * J.cheio, c: 'h', v: vog, f0: f * 1.05, f1: f * 1.05 * J.escorrega, forca: 0.72 + 0.28 * sobe, sopro: J.sopro * (1 + u) });
        t += d;
      }
      // rabicho: às vezes um soluço, às vezes um "uuui" que escorrega
      t += 0.05;
      if (R() < 0.5) { s.push({ t, d: 0.09, c: 'h', v: 'i', f0: 620 * v(0.1), f1: 880, forca: 0.6 }); t += 0.12; }
      else { s.push({ t, d: 0.42, c: 'h', v: 'u', v2: 'i', f0: 300, f1: 470 * v(0.1), forca: 0.55, tremor: 0.07, vel: 11 }); t += 0.44; }
      break;
    }
    case 'risadinha': {
      const n = 4 + Math.floor(R() * 2), b = 430 * v(0.12);
      for (let i = 0; i < n; i++) { const f = b * (1 + 0.11 * i); s.push({ t, d: 0.105, c: 'h', v: i % 2 ? 'i' : 'é', f0: f * 1.05, f1: f * 0.66, forca: 0.65, sopro: 0.28 }); t += 0.125; }
      break;
    }
    case 'resmungo': {
      // discussão: frases curtas que sobem, com uma palavra esticada no fim
      const cons: Consoante[] = ['b', 'l', 'g', 'n', 'p', 'd', 'r', 'm', 'v', 't', 'k'], vog: Vogal[] = ['a', 'ó', 'é', 'ô', 'u', 'ê'];
      for (let fr = 0; fr < 2; fr++) {
        const n = 6 + Math.floor(R() * 3), base = (225 + fr * 45) * v(0.06);
        for (let i = 0; i < n; i++) {
          const ult = i === n - 1, u = i / (n - 1), d = ult ? 0.25 : 0.098 * v(0.16), f = base * (1 + 0.42 * Math.sin(u * Math.PI * (0.75 + R() * 0.2)) + (i % 2 ? 0.1 : 0));
          s.push({ t, d: d * 0.94, c: escolher(R, cons), v: escolher(R, vog), v2: ult ? escolher(R, ['a', 'ó'] as const) : undefined, f0: f * 1.06, f1: ult ? f * 0.72 : f * 0.97, forca: ult ? 1 : 0.7 + 0.25 * (i % 2), raspa: 0.35 + (ult ? 0.35 : 0), tremor: ult ? 0.05 : 0, vel: 13 });
          t += d;
        }
        t += 0.13;
      }
      break;
    }
    case 'hunf': s.push({ t, d: 0.1, c: 'h', v: 'm', f0: 300 * v(0.08), f1: 250, forca: 0.8, raspa: 0.3 }, { t: t + 0.1, d: 0.17, c: 'f', v: 'u', f0: 220, f1: 150, forca: 0.75, sopro: 0.85 }); t += 0.3; break;
    case 'suspiro': s.push({ t, d: 0.2, c: 'h', v: 'a', f0: 330 * v(0.08), f1: 370, forca: 0.45, sopro: 0.7 }, { t: t + 0.21, d: 0.95, c: 'h', v: 'a', v2: 'u', f0: 360 * v(0.06), f1: 120, forca: 0.65, sopro: 0.6 }); t += 1.2; break;
    case 'grito': {
      // a voz passa pela mola e sai em ondas
      const n = 1.15 + R() * 0.25;
      s.push({ t, d: n, c: '', v: 'a', v2: 'ê', f0: 340 * v(0.06), f1: 640 * v(0.08), forca: 1, tremor: 0.2, vel: 8.2, raspa: 0.12 });
      t += n + 0.05;
      break;
    }
    case 'ue': s.push({ t, d: 0.13, c: '', v: 'u', f0: 270 * v(0.07), f1: 300, forca: 0.6 }, { t: t + 0.13, d: 0.24, c: '', v: 'é', v2: 'ê', f0: 330, f1: 590 * v(0.08), forca: 0.75 }); t += 0.4; break;
    case 'cantarola': {
      // boca fechada, notas de uma escala alegre
      const esc = [0, 2, 4, 7, 9, 12], n = 6, b = 262 * 2 ** (Math.round((R() - 0.5) * 4) / 12);
      let g = 1 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const f = b * 2 ** (esc[g] / 12), d = i === n - 1 ? 0.42 : i % 3 === 2 ? 0.34 : 0.19;
        s.push({ t, d: d * 0.93, c: 'm', v: i % 3 === 2 ? 'ô' : 'm', f0: f * 0.985, f1: f, forca: 0.5, tremor: 0.018, vel: 6 });
        t += d;
        g = limitar(g + (R() < 0.55 ? 1 : -1) * (R() < 0.3 ? 2 : 1), 0, esc.length - 1);
      }
      break;
    }
    case 'tada': s.push({ t, d: 0.12, c: 't', v: 'a', f0: 330 * v(0.05), f1: 330, forca: 0.8 }, { t: t + 0.16, d: 0.52, c: 'd', v: 'a', f0: 440 * v(0.05), f1: 455, forca: 1, tremor: 0.045, vel: 6.5 }); t += 0.7; break;
    case 'opa': s.push({ t, d: 0.13, c: '', v: 'ó', f0: 420 * v(0.08), f1: 520, forca: 0.8 }, { t: t + 0.15, d: 0.2, c: 'p', v: 'a', f0: 470, f1: 300, forca: 0.85 }); t += 0.36; break;
    case 'ai': s.push({ t, d: 0.2 + R() * 0.08, c: '', v: 'a', v2: 'i', f0: 560 * v(0.12), f1: 380 * v(0.1), forca: 0.85 }); t += 0.29; break;
    case 'soluco': s.push({ t, d: 0.055, c: 'h', v: 'i', f0: 420 * v(0.12), f1: 900, forca: 1 }, { t: t + 0.075, d: 0.045, c: 'k', v: 'u', f0: 380, f1: 240, forca: 0.5 }); t += 0.14; break;
    case 'panico': {
      // robozinho correndo em círculos
      const n = 3 + Math.floor(R() * 3), b = 720 * v(0.16);
      for (let i = 0; i < n; i++) { const d = 0.1 * v(0.25), f = b * (i % 2 ? 1.22 : 1); s.push({ t, d, c: escolher(R, ['', 'p', 'b', 'k'] as const), v: escolher(R, ['i', 'é', 'u', 'a'] as const), f0: f, f1: f * 1.16, forca: 0.8 }); t += d + 0.035; }
      break;
    }
    case 'dica': s.push({ t, d: 0.09, c: 'h', v: 'm', f0: 330 * v(0.1), f1: 380, forca: 0.6 }, { t: t + 0.12, d: 0.13, c: '', v: 'm', f0: 420, f1: 500 * v(0.1), forca: 0.6 }); t += 0.27; break;
  }
  return { tipo, dur: t, silabas: s };
}

/** Curva do tom dentro da sílaba, com o tremor. */
export const tomDaSilaba = (s: Silaba, u: number): number => {
  const k = u / s.d, f = s.f0 * Math.pow(s.f1 / s.f0, k);
  return s.tremor ? f * (1 + s.tremor * Math.sin(TAU * (s.vel ?? 6) * u) * suave(u / 0.08)) : f;
};
