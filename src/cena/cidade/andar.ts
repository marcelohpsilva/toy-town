// Como os brinquedos andam pela cidade. O pé que pisa fica parado no chão: quem avança é o corpo.
import { fazer } from '../../bonecos/boneco';
import type { Contexto } from '../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../bonecos/palhaco/rosto';
import { levar, mao } from '../../bonecos/palhaco/gestos';
import { passo } from '../../bonecos/robo/gestos';
import type { CtxRobo } from '../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../bonecos/robo/rosto';
import { passada } from '../../bonecos/urso/gestos';
import type { CtxUrso } from '../../bonecos/urso/modelo';
import { CARAS_URSO } from '../../bonecos/urso/rosto';
import * as G from '../../bonecos/gesto';
import type { TipoNovo } from '../../bonecos/novos/partes';
import { limitar, misturar, suave } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';

export interface Ponto { x: number; z: number }
/** Tamanho do passo em palmos, quanto ele dura e que parte do caminho já foi andada em cada momento dele. */
export const ANDAR: Record<Tipo, { passo: number; dura: number; avanco: (u: number) => number }> = {
  robo: { passo: 0.42, dura: 0.33, avanco: (u) => suave((u - 0.12) / 0.68) },
  urso: { passo: 0.44, dura: 0.42, avanco: suave },
  palhaco: { passo: 0.5, dura: 0.31, avanco: (u) => (1 - Math.cos(Math.PI * u)) / 2 },
  // pés presos na base: ele pula e jura que é marcha
  soldado: { passo: 0.4, dura: 0.34, avanco: (u) => suave((u - 0.2) / 0.55) },
  mecanico: { passo: 0.4, dura: 0.36, avanco: suave }, boneca: { passo: 0.38, dura: 0.29, avanco: (u) => u }, articulado: { passo: 0.5, dura: 0.42, avanco: (u) => suave((u - 0.1) / 0.8) },
  carrinho: { passo: 0.5, dura: 0.2, avanco: (u) => u },
  // junta o corpo todo atrás e escorre para a frente
  massinha: { passo: 0.42, dura: 0.5, avanco: (u) => suave((u - 0.42) / 0.5) },
  dinossauro: { passo: 0.55, dura: 0.56, avanco: suave },
};

/** Um caminho com as esquinas arredondadas, medido em distância. */
export class Rota {
  private p: { x: number; z: number; s: number }[] = [];
  readonly comprimento: number;
  constructor(pontos: readonly Ponto[], raio = 0.17) {
    const q = pontos.filter((a, i) => !i || Math.hypot(a.x - pontos[i - 1].x, a.z - pontos[i - 1].z) > 0.01), por = (x: number, z: number) => { const u = this.p[this.p.length - 1]; this.p.push({ x, z, s: u ? u.s + Math.hypot(x - u.x, z - u.z) : 0 }); };
    q.forEach((b, i) => {
      const a = q[i - 1], c = q[i + 1];
      if (!a || !c) { por(b.x, b.z); return; }
      const la = Math.hypot(b.x - a.x, b.z - a.z), lc = Math.hypot(c.x - b.x, c.z - b.z), r = Math.min(raio, la / 2, lc / 2), e = { x: b.x + ((a.x - b.x) * r) / la, z: b.z + ((a.z - b.z) * r) / la }, f = { x: b.x + ((c.x - b.x) * r) / lc, z: b.z + ((c.z - b.z) * r) / lc };
      for (let k = 0; k <= 5; k++) { const u = k / 5, v = 1 - u; por(v * v * e.x + 2 * v * u * b.x + u * u * f.x, v * v * e.z + 2 * v * u * b.z + u * u * f.z); }
    });
    this.comprimento = this.p[this.p.length - 1]?.s ?? 0;
  }
  /** Lugar e direção depois de andar `s`. */
  em(s: number): Ponto & { giro: number } {
    const l = this.p; let i = 1;
    while (i < l.length - 1 && l[i].s < s) i++;
    const b = l[i] ?? l[0], a = l[i - 1] ?? b, u = b.s > a.s ? limitar((s - a.s) / (b.s - a.s), 0, 1) : 0;
    return { x: misturar(a.x, b.x, u), z: misturar(a.z, b.z, u), giro: Math.atan2(-(b.z - a.z), b.x - a.x) };
  }
}

/** Alguém no meio de um caminho: conta os passos e diz onde ele está. */
export class Caminhada {
  private n: number; private S: number; private c = 0;
  constructor(readonly rota: Rota, readonly tipo: Tipo, private readonly escala: number, readonly pressa = 1) {
    const { passo } = ANDAR[tipo];
    this.n = Math.max(1, Math.ceil(rota.comprimento / (passo * escala)));
    this.S = rota.comprimento / this.n;
  }
  /** Devolve verdadeiro quando um pé acaba de pisar. */
  avancar(dt: number): boolean { const antes = Math.floor(this.c); this.c = Math.min(this.n, this.c + (dt * this.pressa) / ANDAR[this.tipo].dura); return Math.floor(this.c) > antes; }
  get chegou(): boolean { return this.c >= this.n; }
  /** Passo atual, momento dentro dele, tamanho em palmos e força: o primeiro e o último saem menores. */
  get passo(): { n: number; u: number; S: number; k: number } { const n = Math.min(this.n - 1, Math.floor(this.c)); return { n, u: this.c - n, S: this.S / this.escala, k: Math.min(1, 0.25 + this.c * 2, 0.25 + (this.n - this.c) * 2) }; }
  get lugar(): Ponto & { giro: number } { const { n, u } = this.passo; return this.rota.em(this.S * (n + ANDAR[this.tipo].avanco(u))); }
}

export function andarRobo(x: CtxRobo, { n, u, S, k }: Caminhada['passo']): void { fazer(x.p, CARAS_ROBO.gentil, k); passo(x, n, u, S, k); }
export function andarUrso(x: CtxUrso, { n, u, S, k }: Caminhada['passo']): void {
  const f = (n + u) * Math.PI;
  fazer(x.p, CARAS_URSO.sono, k); passada(x, n, u, S, k);
  x.p.barriga += 0.12 * k * Math.abs(Math.sin(f)); for (const i of [0, 1]) x.m[i].x += (i ? 1 : -1) * 0.12 * k * Math.cos(f);
}
/** Quem manda são os sapatos: a caixa pula de um para o outro e o corpo vem atrás, atrasado. */
export function andarPalhaco({ p, m }: Contexto, { n, u, S, k }: Caminhada['passo']): void {
  const f = (n + u) * Math.PI, a = Math.sin(f), b = -a, A = (S / 2) * k;
  p.s1x = -A * Math.cos(f); p.s2x = A * Math.cos(f); p.s1y = 0.2 * Math.max(0, a) * k; p.s2y = 0.2 * Math.max(0, b) * k; p.s1r = 0.5 * Math.max(0, a) * k; p.s2r = 0.5 * Math.max(0, b) * k;
  p.by = 0.07 * Math.abs(a) * k; p.bRola = 0.11 * a * k; p.bInclina = -0.05 * k; p.bAperta = 1 + 0.035 * Math.cos(2 * f) * k;
  p.lx = -0.3 * k; p.lz = 0.1 * a * k; p.alt = 1.12 + 0.07 * Math.cos(2 * f); p.cabP = 0.22 * k; p.cabT = 0.13 * Math.sin(f + 0.8) * k;
  fazerCara(p, { ...CARAS.feliz, boca: 0.32, riso: 0.1, palpE: 1.12, palpD: 1.12, sobE: 0.7, sobD: 0.7, raiva: -0.4 }, k);
  for (const i of [0, 1]) { const s = i ? -1 : 1, g = f + i * Math.PI; m[i] = levar(m[i], mao({ x: 0.28 + 0.2 * Math.sin(g), y: 0.3 + 0.22 * Math.sin(g + 1.2), z: s * 0.66, rx: s * (0.9 + 0.35 * Math.sin(g)), rz: -0.4 + 0.5 * Math.cos(g), abre: 0.9, dobra: 0.05 }), k); }
}

/** O andar dos sete novos, na pose comum. Cada um anda como é. */
export function andarNovo(t: TipoNovo, g: G.Gesto, { n, u, S, k }: Caminhada['passo']): void {
  const { p } = g, par = n % 2 === 0, l = par ? 1 : -1, ar = Math.sin(Math.PI * u), e = suave(u), f = (n + u) * Math.PI;
  const pes = (alto: number, bico: number): void => { const vai = S * (e - 0.5) * k, fica = S * (0.5 - e) * k; p.p1x += par ? fica : vai; p.p2x += par ? vai : fica; if (par) { p.p2y += alto * ar * k; p.p2r += bico * Math.cos(Math.PI * u) * k; } else { p.p1y += alto * ar * k; p.p1r += bico * Math.cos(Math.PI * u) * k; } };
  switch (t) {
    case 'soldado': { const h = suave((u - 0.12) / 0.2) * (1 - suave((u - 0.72) / 0.16)); p.y += 0.3 * h * k; p.frente += (0.1 - 0.16 * h) * k; p.amassa *= 1 - 0.13 * Math.exp(-(((u - 0.93) / 0.09) ** 2)) * k; p.rola += 0.06 * l * h * k; G.mao(g, 0, 0.35 * Math.sin(f), -0.75, 0.12, k); G.mao(g, 1, -0.35 * Math.sin(f), -0.75, 0.12, k); G.cara(g, 'orgulho', 0.0); p.palpE = p.palpD = 0.85; break; }
    case 'mecanico': pes(0.14, 0.3); p.rola -= l * 0.1 * ar * k; p.cabT += l * 0.09 * ar * k; G.mao(g, 0, 0.4 * Math.cos(f), -0.85, 0.16, k); G.mao(g, 1, -0.4 * Math.cos(f), -0.85, 0.16, k); break;
    // quadril de passarela: um pé na frente do outro e o queixo no alto
    case 'boneca': pes(0.1, 0.35); p.rola += l * 0.13 * Math.cos(Math.PI * u) * k; p.gira += l * 0.2 * Math.cos(Math.PI * u) * k; p.cabP += 0.14 * k; p.cabT -= l * 0.07 * Math.cos(Math.PI * u) * k; G.mao(g, 0, 0.25 * Math.cos(f), -0.55, 0.6, k); G.mao(g, 1, -0.25 * Math.cos(f), -0.55, 0.6, k); G.cara(g, 'orgulho', 0.35 * k); break;
    case 'carrinho': p.roda = f * 0.78; p.y += 0.018 * Math.abs(Math.sin(f * 2.3)) * k; p.frente -= 0.05 * k; p.rola += 0.02 * Math.sin(f * 1.7) * k; G.maos(g, -0.25, -0.1, 0.55, k); G.cara(g, 'feliz', 0.7 * k); break;
    case 'articulado': pes(0.2, 0.25); p.rola -= l * 0.05 * ar * k; p.frente += 0.05 * k; p.gira -= l * 0.16 * Math.cos(Math.PI * u) * k; G.mao(g, 0, 0.72 * Math.cos(f), -0.42 + 0.1 * Math.abs(Math.cos(f)), 0.12, k); G.mao(g, 1, -0.72 * Math.cos(f), -0.42 + 0.1 * Math.abs(Math.cos(f)), 0.12, k); break;
    case 'massinha': { const junta = Math.sin(Math.PI * limitar(u / 0.45, 0, 1)), solta = Math.sin(Math.PI * limitar((u - 0.42) / 0.55, 0, 1)); p.amassa *= 1 + (0.2 * junta - 0.17 * solta) * k; p.frente += (0.2 * solta - 0.1 * junta) * k; p.rola += 0.05 * l * k; G.maos(g, 0.4 * solta - 0.15 * junta, -0.3 - 0.2 * solta, 0.35, k); break; }
    // pisa como quem tenta não pisar
    case 'dinossauro': pes(0.24, 0.45); p.rola -= l * 0.12 * ar * k; p.cabT += l * 0.1 * ar * k; p.cabP += 0.07 * Math.cos(2 * f) * k; p.rabo += 0.55 * Math.cos(f) * k; p.amassa *= 1 - 0.05 * Math.exp(-(((u - 0.95) / 0.08) ** 2)) * k; break;
  }
}
