// Como cada um dança quando é convidado. Ninguém dança igual a ninguém. O compasso é de meio segundo.
import * as G from '../../bonecos/gesto';
import { TAU, janela, limitar, pulso, suave } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';
import { quica, type Ensaio } from './ensaio';

export const COMPASSO = 0.5;
const bate = (t: number): number => { const u = (t / COMPASSO) % 1; return Math.exp(-u * 5); };
/** `x` e `z` são o lugar dele na pista. */
export function dancar(e: Ensaio, g: G.Gesto, i: number, x: number, z: number, t = e.t): void {
  const { p } = g, tipo: Tipo = e.elenco[i].tipo, n = Math.floor(t / COMPASSO), u = (t / COMPASSO) % 1, b = bate(t), par = n % 2 ? 1 : -1;
  switch (tipo) {
    // quatro passos exatos, e a contagem na ponta da garra
    case 'robo': { const q = n % 4, dx = [0, -0.3, 0, 0.3][q], ant = [0.3, 0, -0.3, 0][q]; e.anda(g, i, x + ant + (dx - ant) * suave(u / 0.3), z, 0); G.mao(g, 0, 0.5, q === 0 ? 0.9 : 0.1, 0.2); G.mao(g, 1, 0.5, q === 2 ? 0.9 : 0.1, 0.2); p.cabY = [0, 0.5, 0, -0.5][q]; p.amassa = 1 - 0.04 * b; break; }
    // dança dormindo em pé, e escorrega
    case 'urso': e.anda(g, i, x, z, 0.1 * Math.sin(t)); G.cara(g, 'dorme'); p.rola = 0.22 * Math.sin((t * TAU) / 4); p.frente = 0.1; p.cabT = 0.25 * Math.sin((t * TAU) / 4 + 0.5); p.bolha = 0.5 + 0.5 * Math.sin(t * 1.6); if (e.cada(0.8, 1e6, 3.2) >= 0) { const [hx, hy, hz] = e.cabeca(g, i); e.sopro('ze', hx, hy + 0.3, hz); } break;
    case 'palhaco': e.anda(g, i, x + 0.12 * par * b, z, 0); p.mola = 0.32 * Math.abs(Math.sin(u * Math.PI)); p.rola = 0.3 * par * (1 - b); G.cara(g, n % 8 > 5 ? 'gargalha' : 'feliz'); G.maos(g, 0.1, 0.75 + 0.2 * par * (1 - b), 0.55); p.chapeu = n % 8 === 7 ? 0.4 * Math.sin(u * Math.PI) : 0; break;
    // aos pulinhos: a base não solta do pé
    case 'soldado': e.anda(g, i, x, z, (n % 4) * (Math.PI / 2) * (n % 8 > 3 ? 1 : 0) + (n % 8 > 3 ? 0 : 0), 0.16 * Math.sin(u * Math.PI)); G.mao(g, 0, 0.2, 0.62, 0.14, n % 4 === 3 ? 1 : 0); G.cara(g, 'orgulho', n % 4 === 3 ? 1 : 0.3); break;
    case 'mecanico': e.anda(g, i, x, z, 0); p.abaixa = 0.22 * b; p.rola = 0.14 * par; G.mao(g, 0, 0.45, 0.2 + 0.4 * (par > 0 ? b : 0), 0.3); G.mao(g, 1, 0.45, 0.2 + 0.4 * (par < 0 ? b : 0), 0.3); G.cara(g, 'feliz'); p.cabT = 0.12 * par; break;
    // uma pose por compasso, e nunca olha para o chão
    case 'boneca': { const q = Math.floor(n / 2) % 4, k = suave(((t / COMPASSO) % 2) / 0.35); e.anda(g, i, x, z, [0.4, -0.4, 0, 2.6][q] * k); p.rola = [0.16, -0.16, 0.05, 0.1][q] * k; p.cabT = [0.15, -0.18, 0, 0.1][q]; G.mao(g, 0, 0, q % 2 ? 0.85 : -0.4, 0.35); G.mao(g, 1, 0, q % 2 ? -0.4 : 0.85, 0.35); G.cara(g, q === 1 ? 'sonso' : 'orgulho'); break; }
    case 'carrinho': { const a = t * 2.4; e.anda(g, i, x + 0.42 * Math.cos(a), z + 0.3 * Math.sin(a), -a); p.roda = t * 22; p.rola = 0.12; G.cara(g, 'feliz'); G.maos(g, 0.1, 0.8, 0.5, n % 4 > 1 ? 1 : 0); break; }
    // estátua. Troca de pose e trava de novo
    case 'articulado': { const q = Math.floor(n / 4) % 3, k = suave(((t / COMPASSO) % 4) / 0.4); e.anda(g, i, x, z, [0.3, -0.35, 0][q]); G.mao(g, 0, [0.4, 0, 0.8][q], [0.9, -0.5, 0.1][q], 0.3, k); G.mao(g, 1, [0, 0.5, -0.4][q], [-0.5, 0.8, 0.5][q], 0.35, k); p.p1x = 0.2; p.frente = [0.08, -0.05, 0.2][q]; G.cara(g, k < 1 ? 'susto' : 'orgulho'); break; }
    case 'massinha': e.anda(g, i, x, z, 0); p.alto = 1 + 0.22 * Math.sin(u * Math.PI) - 0.16 * b; p.largo = 1 - 0.1 * Math.sin(u * Math.PI) + 0.14 * b; p.rola = 0.2 * par * Math.sin(u * Math.PI); G.maos(g, 0, 0.85, 0.3 + 0.3 * par * b); G.cara(g, 'feliz'); break;
    case 'dinossauro': e.anda(g, i, x, z, 0.2 * Math.sin(t * 1.6), 0.26 * Math.max(0, Math.sin(u * Math.PI))); p.rabo = 0.9 * Math.sin((t * TAU) / 1); p.amassa = 1 - 0.07 * b; G.cara(g, 'feliz'); G.maos(g, 0.7, 0.4, 0.3); if (e.cada(0, 1e6, COMPASSO) >= 0) e.tremer(0.25); break;
  }
}
/** Riso que sacode o corpo inteiro. */
export function gargalhar(g: G.Gesto, t: number, k = 1): void { G.cara(g, 'gargalha', k); g.p.frente += 0.12 * k * Math.sin(t * 17); g.p.amassa *= 1 + 0.03 * k * Math.sin(t * 34); g.p.cabP += 0.2 * k; }
/** Passos de quem vai de um lugar a outro. `anda` é a distância já percorrida em palmos. */
export function passos(g: G.Gesto, tipo: Tipo, d: number, k = 1): void {
  const { p } = g, a = d * 5.4, s = Math.sin(a), q = Math.cos(a);
  if (k <= 0.01) return;
  switch (tipo) {
    case 'carrinho': p.roda = d * 4.6; break;
    case 'massinha': { const u = (d * 1.5) % 1; p.alto = 1 + k * (0.22 * Math.sin(u * TAU)); p.largo = 1 - k * (0.12 * Math.sin(u * TAU)); p.frente += 0.12 * k; break; }
    case 'soldado': p.y += k * 0.2 * Math.abs(Math.sin(d * 4)); p.frente += 0.05 * k; p.amassa *= 1 - 0.07 * k * pulso((d * 4) % Math.PI, 0, 0.3); break;
    case 'palhaco': p.y += k * 0.26 * Math.abs(Math.sin(d * 3.4)); p.mola += 0.14 * k * Math.sin(d * 6.8); p.rola += 0.1 * k * Math.sin(d * 3.4); break;
    default: { const L = tipo === 'urso' || tipo === 'dinossauro' ? 0.2 : 0.26; p.p1x += k * L * s; p.p2x -= k * L * s; p.p1y += k * 0.14 * Math.max(0, q); p.p2y += k * 0.14 * Math.max(0, -q); p.p1r += k * 0.25 * -s * (q > 0 ? 1 : 0); p.rola += k * (tipo === 'dinossauro' ? 0.1 : 0.055) * s; p.amassa *= 1 + 0.02 * k * Math.cos(2 * a); if (tipo !== 'boneca') { G.mao(g, 0, 0.1 - 0.5 * s, -0.8, 0.22, 0.6 * k); G.mao(g, 1, 0.1 + 0.5 * s, -0.8, 0.22, 0.6 * k); } }
  }
}
/** Uma cabeçada de sono, um susto curto: pequenas reações que qualquer um pode ter. */
export const pulinho = (t: number, quando: number, alto = 0.3): number => { const u = (t - quando) / 0.34; return u > 0 && u < 1 ? alto * 4 * u * (1 - u) : 0; };
export { janela, limitar, quica };
