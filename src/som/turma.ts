// A fala dos sete brinquedos novos. Cada um tem ritmo, altura e vogais próprias: de olhos fechados, dá para saber quem é.
import { misturar } from '../nucleo/matematica';
import type { Consoante, Fala, Silaba, Vogal } from './fala';

export type Prefixo = 'so' | 'me' | 'bo' | 'ca' | 'ar' | 'ma' | 'di';
export type Fala7 = 'Oi' | 'Fala' | 'Feliz' | 'Bravo' | 'Susto' | 'Triste';
export type FalaNova = `${Prefixo}${Fala7}`;
export const HUMORES_DE_VOZ: readonly Fala7[] = ['Oi', 'Fala', 'Feliz', 'Bravo', 'Susto', 'Triste'];
export const ehFalaNova = (t: string): t is FalaNova => /^(so|me|bo|ca|ar|ma|di)(Oi|Fala|Feliz|Bravo|Susto|Triste)$/.test(t);

interface Sotaque { c: Consoante[]; v: Vogal[]; }
const SOTAQUE: Record<Prefixo, Sotaque> = {
  so: { c: ['t', 'k', 'p', 't', 'k', 'r'], v: ['a', 'é', 'ô', 'a'] }, me: { c: ['m', 'n', 'v', 'b', 'nh', 'l'], v: ['ó', 'ã', 'ê', 'ô'] }, bo: { c: ['', 'm', 'x', 'l', 's', 'n'], v: ['a', 'i', 'é', 'ê'] }, ca: { c: ['r', 'v', 'b', 'd', 'r', 'g'], v: ['u', 'ó', 'a', 'ê'] },
  ar: { c: ['b', 'd', 'v', 'g', 'm'], v: ['a', 'ó', 'ô', 'ã'] }, ma: { c: ['b', 'l', 'b', 'g', 'm', 'p'], v: ['u', 'ô', 'ó', 'u'] }, di: { c: ['h', 'm', 'g', '', 'n'], v: ['ô', 'u', 'ó', 'ã'] },
};

export function falaDaTurma(tipo: FalaNova, R: () => number): Fala {
  const q = tipo.slice(0, 2) as Prefixo, h = tipo.slice(2) as Fala7, s: Silaba[] = [], { c: C, v: V } = SOTAQUE[q], va = (a: number) => 1 + (R() * 2 - 1) * a, um = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(R() * l.length))];
  let t = 0.01;
  const diz = (d: number, f0: number, f1: number, m: Partial<Silaba> = {}, resta = 0): void => { s.push({ t, d, c: um(C), v: um(V), f0, f1, forca: 0.85, ...m }); t += d + resta; };
  switch (q) {
    case 'so': {
      // ordem unida: sílabas iguais, secas, e a última gritada para cima
      const ordem = (n: number, f: number, d: number, fim: number) => { for (let i = 0; i < n; i++) diz(d * 0.72, f * (i % 2 ? 1.12 : 1), f * (i % 2 ? 1.06 : 0.95), { raspa: 0.25 }, d * 0.28); if (fim) diz(0.26, f * 1.25, f * fim, { c: um(['h', 't']), v: 'a', forca: 1, raspa: 0.35 }); };
      if (h === 'Oi') { ordem(2, 215 * va(0.05), 0.12, 1.75); } else if (h === 'Fala') { ordem(4, 205 * va(0.06), 0.125, 0); t += 0.1; ordem(3, 215 * va(0.05), 0.125, 1.4); } else if (h === 'Feliz') { for (let i = 0; i < 4; i++) diz(0.085, 260 + 26 * i, 250 + 26 * i, { c: 'h', v: 'a' }, 0.045); ordem(0, 260, 0.1, 1.7); } else if (h === 'Bravo') { ordem(3, 250, 0.095, 0); ordem(4, 290, 0.085, 1.6); s.forEach((x) => (x.raspa = 0.7)); } else if (h === 'Susto') { diz(0.07, 420, 520, { c: 'p', v: 'i' }, 0.05); diz(0.3, 360, 230, { c: '', v: 'a', v2: 'ó', forca: 1 }); } else { ordem(2, 170, 0.2, 0); diz(0.5, 190, 118, { v: 'ó', v2: 'u', tremor: 0.04, vel: 7 }); }
      break;
    }
    case 'me': {
      // fala arrastada de quem está dando orçamento
      const arrasta = (n: number, f: number, fim: Vogal = 'ó') => { for (let i = 0; i < n; i++) { const u = i === n - 1; diz(u ? 0.42 : 0.15 * va(0.3), f * va(0.08), f * (u ? 0.72 : 0.98), { v: u ? fim : um(V), v2: u ? 'm' : undefined, sopro: 0.1 }, u ? 0 : 0.02); } };
      if (h === 'Oi') { diz(0.3, 132, 158, { c: 'h', v: 'm' }, 0.05); arrasta(2, 150); } else if (h === 'Fala') { arrasta(4, 146 * va(0.08), 'ê'); t += 0.14; arrasta(3, 134); } else if (h === 'Feliz') { for (let i = 0; i < 4; i++) diz(0.13, 178 - 9 * i, 140 - 7 * i, { c: 'h', v: 'é', forca: 0.9 }, 0.04); arrasta(1, 168, 'a'); } else if (h === 'Bravo') { for (let i = 0; i < 9; i++) diz(0.1 * va(0.25), (150 + 6 * (i % 4)) * va(0.05), 140, { raspa: 0.75, forca: 0.8 }, i % 3 === 2 ? 0.06 : 0); diz(0.34, 176, 104, { v: 'ã', raspa: 0.8 }); } else if (h === 'Susto') { diz(0.13, 220, 260, { c: '', v: 'ê' }); diz(0.3, 240, 150, { c: 'p', v: 'a' }); } else { diz(0.3, 150, 136, { v: 'ê' }, 0.06); diz(0.75, 142, 88, { c: 'l', v: 'a', v2: 'u', sopro: 0.35 }); }
      break;
    }
    case 'bo': {
      // vogal comprida que passeia: tudo é um acontecimento
      const passeia = (d: number, a: number, b: number, m: Partial<Silaba> = {}) => diz(d, a, b, { tremor: 0.03, vel: 6.5, ...m });
      if (h === 'Oi') { passeia(0.16, 520, 640, { c: '', v: 'a' }); passeia(0.5, 700 * va(0.05), 470, { c: 'l', v: 'ó', v2: 'a' }); } else if (h === 'Fala') { for (let i = 0; i < 3; i++) diz(0.105, 500 * va(0.12), 560, {}, 0.01); passeia(0.4, 660, 480, { c: 'x', v: 'i', v2: 'a' }); t += 0.09; for (let i = 0; i < 2; i++) diz(0.11, 540 * va(0.08), 520); passeia(0.34, 480, 700, { v: 'é' }); } else if (h === 'Feliz') { for (let i = 0; i < 6; i++) diz(0.085, 860 - 52 * i, 700 - 46 * i, { c: 'h', v: 'i', sopro: 0.25 }, 0.035); passeia(0.3, 520, 640, { c: '', v: 'a' }); } else if (h === 'Bravo') { passeia(0.2, 560, 760, { c: 'h', v: 'a', sopro: 0.5 }); diz(0.09, 640, 620, { c: 'k' }); diz(0.09, 660, 640, { c: 't' }); passeia(0.55, 880, 420, { c: '', v: 'é', v2: 'a', forca: 1, raspa: 0.3 }); } else if (h === 'Susto') { passeia(0.95, 720, 1080 * va(0.05), { c: '', v: 'i', forca: 1, tremor: 0.06, vel: 11 }); } else { passeia(0.2, 540, 600, { c: 'h', v: 'a', sopro: 0.6 }); passeia(0.85, 600, 300, { c: '', v: 'a', v2: 'i', sopro: 0.25, tremor: 0.06 }); }
      break;
    }
    case 'ca': {
      // locutor de corrida com motor na garganta
      const ronca = (d: number, a: number, b: number, m: Partial<Silaba> = {}) => diz(d, a, b, { c: 'v', v: 'u', tremor: 0.16, vel: 27, raspa: 0.55, ...m }), narra = (n: number, a: number, b: number) => { for (let i = 0; i < n; i++) { const f = misturar(a, b, i / Math.max(1, n - 1)) * (i % 2 ? 1.06 : 1); diz(0.068, f, f * 1.03, { forca: 0.8 }); } };
      if (h === 'Oi') { ronca(0.34, 170, 330); narra(2, 330, 380); } else if (h === 'Fala') { narra(9, 270 * va(0.06), 360); ronca(0.36, 360, 420, { c: 'r', v: 'ó' }); } else if (h === 'Feliz') { ronca(0.3, 180, 420); ronca(0.26, 260, 520); diz(0.42, 520, 560, { c: 'h', v: 'u', tremor: 0.03, forca: 1 }); } else if (h === 'Bravo') { for (let i = 0; i < 3; i++) ronca(0.17, 130 + 30 * i, 260 + 40 * i, { raspa: 0.9 }); narra(4, 380, 430); } else if (h === 'Susto') { diz(0.62, 900, 520, { c: '', v: 'i', tremor: 0.05, vel: 24, forca: 1, raspa: 0.3 }); } else { ronca(0.4, 210, 120); for (let i = 0; i < 3; i++) ronca(0.1, 125 - 14 * i, 95 - 10 * i, { forca: 0.6 }); }
      break;
    }
    case 'ar': {
      // barítono de anúncio: poucas palavras, todas em pé
      const nobre = (d: number, a: number, b: number, m: Partial<Silaba> = {}) => diz(d, a, b, { tremor: 0.028, vel: 5.4, forca: 0.95, ...m }, 0.05);
      if (h === 'Oi') { nobre(0.17, 126, 132); nobre(0.55, 176, 150, { v: 'ó', v2: 'a' }); } else if (h === 'Fala') { nobre(0.2, 122, 128); nobre(0.2, 134, 136); nobre(0.42, 164, 142, { v: 'a' }); t += 0.12; nobre(0.22, 140, 130); nobre(0.5, 124, 100, { v: 'ó', v2: 'ã' }); } else if (h === 'Feliz') { for (let i = 0; i < 3; i++) nobre(0.22, 164 - 10 * i, 128 - 8 * i, { c: 'h', v: 'a' }); } else if (h === 'Bravo') { nobre(0.14, 170, 176); nobre(0.14, 184, 190); nobre(0.6, 236, 158, { c: 'n', v: 'ã', raspa: 0.35 }); } else if (h === 'Susto') { nobre(0.42, 190, 420, { c: '', v: 'a', v2: 'i', tremor: 0 }); } else { nobre(0.34, 150, 132, { c: '', v: 'ó' }); nobre(0.8, 142, 86, { c: '', v: 'ó', v2: 'u', tremor: 0.05 }); }
      break;
    }
    case 'ma': {
      // bolha estourando: cada sílaba sobe e desce depressa
      const blub = (f: number, d = 0.12, m: Partial<Silaba> = {}) => { diz(d * 0.5, f * 0.72, f * 1.3, { c: um(['b', 'g', 'p']), v: 'u', v2: 'ô', ...m }); s.push({ t, d: d * 0.6, c: '', v: 'ô', v2: 'u', f0: f * 1.3, f1: f * 0.8, forca: 0.7, ...m }); t += d * 0.6 + 0.025; };
      if (h === 'Oi') { blub(330); blub(420); blub(370, 0.24); } else if (h === 'Fala') { for (let i = 0; i < 6; i++) blub(340 * va(0.22), 0.1 * va(0.3)); } else if (h === 'Feliz') { for (let i = 0; i < 6; i++) blub(360 + 45 * i, 0.085); diz(0.3, 620, 480, { c: 'm', v: 'm', v2: 'ô', tremor: 0.05, vel: 9 }); } else if (h === 'Bravo') { for (let i = 0; i < 4; i++) blub(200 + 20 * i, 0.15, { raspa: 0.7 }); diz(0.4, 240, 150, { c: 'b', v: 'ô', v2: 'u', raspa: 0.8, tremor: 0.12, vel: 14 }); } else if (h === 'Susto') { diz(0.34, 330, 900, { c: 'b', v: 'u', v2: 'i', forca: 1 }); blub(560, 0.08); } else { diz(0.8, 380, 190, { c: 'm', v: 'u', v2: 'm', tremor: 0.1, vel: 6 }); blub(210, 0.2); }
      break;
    }
    case 'di': {
      // corpo enorme, educação enorme: grave, com muito ar, e um fio de voz quando se assusta
      const grande = (d: number, a: number, b: number, m: Partial<Silaba> = {}) => diz(d, a, b, { sopro: 0.42, tremor: 0.05, vel: 8, ...m }, 0.04);
      if (h === 'Oi') { grande(0.34, 88, 104, { c: 'h', v: 'ô' }); grande(0.4, 108, 84, { c: 'm', v: 'u' }); } else if (h === 'Fala') { grande(0.26, 92, 98); grande(0.24, 102, 96); grande(0.5, 106, 80, { v: 'ô', v2: 'm' }); } else if (h === 'Feliz') { for (let i = 0; i < 4; i++) grande(0.13, 122 - 7 * i, 92 - 5 * i, { c: 'h', v: 'ó', forca: 1 }); diz(0.13, 760, 940, { c: 'h', v: 'i', forca: 0.55 }); } else if (h === 'Bravo') { grande(0.95, 78, 128, { c: 'g', v: 'a', forca: 1, raspa: 0.95, sopro: 0.3, tremor: 0.2, vel: 21 }); diz(0.1, 880, 700, { c: 'k', v: 'é', forca: 0.8 }, 0.05); diz(0.12, 840, 620, { c: 'k', v: 'é', forca: 0.7 }); } else if (h === 'Susto') { diz(0.5, 980, 720, { c: '', v: 'i', forca: 0.9, tremor: 0.08, vel: 13 }); } else { grande(0.3, 104, 96, { c: 'n', v: 'u' }); grande(1.0, 98, 60, { c: '', v: 'u', v2: 'm', tremor: 0.07 }); }
      break;
    }
  }
  return { tipo, dur: t, silabas: s };
}
