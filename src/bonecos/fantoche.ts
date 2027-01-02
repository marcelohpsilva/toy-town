// Um corpo qualquer dos dez, movido pela língua comum de gesto.ts. Robô, urso e palhaço têm esqueleto próprio: aqui a pose é traduzida para eles.
import type * as THREE from 'three';
import { limitar, misturar, suave } from '../nucleo/matematica';
import type { Tipo } from '../regras/conteudo';
import { fazer } from './boneco';
import { novoGesto, type Cara, type Gesto, type MaoG } from './gesto';
import { Figura } from './novos/figura';
import { ehNovo } from './novos/partes';
import { mao as maoP } from './palhaco/gestos';
import { Palhaco, type Contexto, type Pose as PoseP } from './palhaco/modelo';
import { CARAS as CP, fazerCara } from './palhaco/rosto';
import { Robo, type CtxRobo } from './robo/modelo';
import { CARAS_ROBO as CR, type NomeDaBoca } from './robo/rosto';
import type { Corpo } from './roupas';
import { Urso, type CtxUrso } from './urso/modelo';
import { CARAS_URSO as CU } from './urso/rosto';

export function fazerCorpo(t: Tipo, env: THREE.Texture | null, leve = false): Corpo { return ehNovo(t) ? new Figura(t, env, leve) : t === 'robo' ? new Robo(env, leve) : t === 'urso' ? new Urso(env, leve) : inteiro(new Palhaco(env, leve)); }
function inteiro(p: Palhaco): Palhaco { p.inteiro = true; return p; }

/** Ombro e comprimento do braço de cada um dos três primeiros, e o tamanho da cabeça. */
const O_ROBO = [0, 0.655, 0.47, 0.64], O_URSO = [0, 0.53, 0.24, 0.53], O_PAL = [0.01, 0.235, 0.15, 0.95];
const FACE_ROBO: Record<Cara, [keyof typeof CR, NomeDaBoca]> = { normal: ['gentil', 'sorriso'], feliz: ['gentil', 'riso'], gargalha: ['aliviado', 'riso'], bravo: ['bravo', 'brava'], furioso: ['bravo', 'brava'], susto: ['susto', 'ooo'], triste: ['aflito', 'triste'], sono: ['sonso', 'sorriso'], dorme: ['aliviado', 'sorriso'], sonso: ['sonso', 'sorriso'], orgulho: ['aliviado', 'sorriso'], esforco: ['bravo', 'triste'], desconfiado: ['desconfiado', 'brava'] };
const FACE_URSO: Record<Cara, keyof typeof CU> = { normal: 'sono', feliz: 'manso', gargalha: 'manso', bravo: 'bravo', furioso: 'bravo', susto: 'acordou', triste: 'sono', sono: 'sono', dorme: 'dormindo', sonso: 'disfarca', orgulho: 'manso', esforco: 'forca', desconfiado: 'disfarca' };
const FACE_PAL: Record<Cara, keyof typeof CP> = { normal: 'feliz', feliz: 'feliz', gargalha: 'feliz', bravo: 'bravo', furioso: 'bravo', susto: 'susto', triste: 'cansado', sono: 'tedio', dorme: 'orgulhoso', sonso: 'semgraca', orgulho: 'orgulhoso', esforco: 'concentrado', desconfiado: 'desconfiado' };

/** Põe a mão pedida no lugar, medido no corpo de quem recebe. */
function levarMao(h: MaoG, i: number, [ox, oy, oz, L]: number[], cab: [number, number], repouso: { esp: string; x: number; y: number; z: number }): { esp: 'corpo' | 'cabeca' | 'raiz'; x: number; y: number; z: number } | null {
  if (h.k <= 0) return null;
  const s = i ? -1 : 1, a = h.em === 'ombro' ? { esp: 'corpo' as const, x: ox + h.x * L, y: oy + h.y * L, z: s * (oz + h.z * L) } : h.em === 'cabeca' ? { esp: 'cabeca' as const, x: h.x * cab[0], y: cab[1] + h.y * cab[0], z: s * h.z * cab[0] } : { esp: 'raiz' as const, x: h.x, y: h.y, z: h.z };
  if (h.k < 1 && a.esp === repouso.esp) { a.x = misturar(repouso.x, a.x, h.k); a.y = misturar(repouso.y, a.y, h.k); a.z = misturar(repouso.z, a.z, h.k); }
  return a;
}
type Comum = 'cabP' | 'cabY' | 'cabT' | 'gira' | 'rola' | 'p1x' | 'p1y' | 'p1r' | 'p2x' | 'p2y' | 'p2r';
function comuns(p: Record<Comum, number>, g: Gesto): void { for (const k of ['cabP', 'cabY', 'cabT', 'gira', 'rola', 'p1x', 'p1y', 'p1r', 'p2x', 'p2y', 'p2r'] as const) p[k] += g.p[k]; }

export function paraRobo(x: CtxRobo, g: Gesto): void {
  const { p, m } = x, q = g.p, [c, boca] = FACE_ROBO[g.cara];
  comuns(p, g); fazer(p, CR.gentil, 0.6); fazer(p, CR[c], g.forca); x.boca = q.boca > 0.25 && g.cara !== 'susto' ? (g.cara === 'bravo' || g.cara === 'furioso' ? 'brava' : 'riso') : g.forca > 0.4 ? boca : 'sorriso';
  if (g.cara === 'sono') p.palpE = p.palpD = 0.35;
  p.olhoX = q.olhoX; p.olhoY = q.olhoY; p.frente += q.frente; p.amassa *= q.amassa; p.cy -= 0.22 * q.abaixa; p.pesc += q.pesc; p.treme += q.treme; p.calor = Math.max(p.calor, q.calor); p.antena = Math.max(p.antena, q.antena); p.tampa += q.chapeu; p.tombo += q.tomba; p.tomboZ += q.tombaZ;
  for (const i of [0, 1]) { const a = levarMao(g.m[i], i, O_ROBO, [0.42, 0.28], m[i]); if (a) Object.assign(m[i], a, { garra: 0.7 }); }
  Object.assign(x.b.passeio, { x: q.x, y: q.y, z: q.z, giro: q.giro });
}
export function paraUrso(x: CtxUrso, g: Gesto): void {
  const { p, m } = x, q = g.p;
  comuns(p, g); fazer(p, CU.sono, 0.5); fazer(p, CU[FACE_URSO[g.cara]], g.forca);
  if (g.cara === 'triste') { p.raiva = -0.9; p.riso = -0.6; } else if (g.cara === 'gargalha') { p.palpE = p.palpD = 0.03; p.boca = Math.max(p.boca, 0.8 * g.forca); } else if (g.cara === 'furioso') p.franze = Math.max(p.franze, 0.8 * g.forca); else if (g.cara === 'susto') p.boca = Math.max(p.boca, 0.5 * g.forca);
  p.olhoX = q.olhoX; p.olhoY = q.olhoY; p.frente += q.frente; p.amassa *= q.amassa; p.cy -= 0.2 * q.abaixa; p.pesc += q.pesc; p.barriga += q.barriga; p.bolha = Math.max(p.bolha, q.bolha); p.boca = Math.max(p.boca, q.boca); p.tombo += q.tomba; p.tomboZ += q.tombaZ; p.rola += q.treme * 0.03 * Math.sin(x.t * 55);
  for (const i of [0, 1]) { const a = levarMao(g.m[i], i, O_URSO, [0.42, 0.05], m[i]); if (a) Object.assign(m[i], a, { dobra: a.y > 0.7 ? -0.6 : 0.2, mole: 0 }); }
  Object.assign(x.b.passeio, { x: q.x, y: q.y, z: q.z, giro: q.giro });
}
export function paraPalhaco(x: Contexto, g: Gesto): void {
  const { p, m } = x, q = g.p;
  fazerCara(p, { boca: 0.1, riso: 0.7, palpE: 0.95, palpD: 0.95 }, 1); fazerCara(p, CP[FACE_PAL[g.cara]], g.forca);
  if (g.cara === 'gargalha') { p.boca = Math.max(p.boca, 0.85 * g.forca); p.palpE = p.palpD = misturar(p.palpE, 0.04, g.forca); } else if (g.cara === 'furioso') p.boca = Math.max(p.boca, 0.55 * g.forca); else if (g.cara === 'normal') fazerCara(p, { boca: 0.08, riso: 0.6 }, 1);
  p.boca = Math.max(p.boca, q.boca); p.olhoX = q.olhoX; p.olhoY = q.olhoY; p.cabP += q.cabP; p.cabY += q.cabY; p.cabT += q.cabT; p.gira += q.gira;
  // quem se mexe é a mola: inclinar o corpo vira balanço
  p.lx += 0.55 * q.frente; p.lz += -0.55 * q.rola; p.bRola += 0.2 * q.rola; p.alt += q.mola - 0.32 * q.abaixa; p.bAperta *= misturar(1, q.amassa, 0.7); p.alt *= misturar(1, q.amassa, 0.6); p.chY += q.chapeu; p.vib += q.treme; p.manivela += q.manivela; p.tampa = misturar(p.tampa, 0, q.fecha); if (q.fecha > 0.5) { p.alt = misturar(p.alt, 0.04, suave((q.fecha - 0.5) * 2)); }
  p.s1x += q.p1x; p.s1y += q.p1y; p.s1r += q.p1r; p.s2x += q.p2x; p.s2y += q.p2y; p.s2r += q.p2r;
  for (const i of [0, 1]) {
    const h = g.m[i], s = i ? -1 : 1, a = levarMao(h, i, O_PAL, [0.44, 0.05], m[i]); if (!a) continue;
    const dy = h.em === 'ombro' ? h.y : 0.6, dz = h.em === 'ombro' ? h.z : 0, dx = h.em === 'ombro' ? h.x : 0.4, fora = Math.atan2(Math.abs(dz), dy);
    m[i] = maoP({ ...a, rx: s * limitar(dz < 0 ? -0.9 : fora, -1.4, 2.2), rz: -limitar(dx * 1.3, -0.4, 1.5), abre: 0.8, dobra: 0.08, polegar: 0.1 });
  }
  // tombar, para uma caixa, é rolar inteira
  p.bRola += q.tombaZ; p.bInclina -= q.tomba; if (q.tombaZ || q.tomba) p.by += 0.5 * Math.min(1, Math.abs(q.tombaZ) + Math.abs(q.tomba));
  Object.assign(x.b.passeio, { x: q.x, z: q.z, giro: q.giro });
}
export type { PoseP };

/** Quanto um palmo de cada um mede no mundo. */
export interface EntradaFantoche { t: number; camera?: THREE.Vector3 | null; outro?: THREE.Vector3 | null; pose: (g: Gesto) => void }
/** Move qualquer corpo com a pose comum. O palhaço não tem altura própria: quem o levanta do chão é este. */
export function mover(b: Corpo, dt: number, { t, camera, outro, pose }: EntradaFantoche): Gesto {
  let g = novoGesto();
  const de = (x: { olhoY: number; olhoP: number; outroY: number; outroP: number }): Gesto => { g = novoGesto(); g.olhoY = x.olhoY; g.olhoP = x.olhoP; g.outroY = x.outroY; g.outroP = x.outroP; pose(g); return g; };
  if (b instanceof Figura) b.atualizar(dt, { t, camera, outro, ajuste: (x) => { g = x; pose(x); } });
  else if (b instanceof Robo) b.atualizar(dt, { anim: 'montagem', t, camera, outro, ajuste: (x) => paraRobo(x, de(x)) });
  else if (b instanceof Urso) b.atualizar(dt, { anim: 'costura', t, camera, outro, ajuste: (x) => paraUrso(x, de(x)) });
  else { b.atualizar(dt, { anim: 'solto', t, camera, outro, ajuste: (x) => paraPalhaco(x, de(x)) }); b.raiz.position.y += g.p.y * b.escala; }
  return g;
}
