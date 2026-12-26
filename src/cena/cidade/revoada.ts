// Coisas miúdas que o jogador junta: esperam em pilhas, voam até o contador, estouram e pagam. Bolinhas de gude e sucata se mexem igual; cada uma se desenha do seu jeito.
import * as THREE from 'three';
import { TAU, limitar, misturar, sorteio, suave } from '../../nucleo/matematica';

export type Lugar = readonly [x: number, y: number, z: number];
interface Pilha { em: THREE.Vector3; n: number; cor: number; nasceu: number[]; pula: number; tam: number }
interface Voo { de: THREE.Vector3; para: () => THREE.Vector3; t: number; dura: number; alto: number; cor: number; tam: number; fim: number; aoChegar?: () => void }
interface Solta { p: THREE.Vector3; v: THREE.Vector3; t: number; cor: number; vai: number; para: () => THREE.Vector3; aoChegar?: () => void; de?: THREE.Vector3 }
type AoChegar = (i: number, de: number) => void;

export abstract class Revoada {
  /** As pilhas só aparecem quando a cidade está em cena; o que voa aparece sempre. */
  comPilhas = true;
  private pilhas = new Map<string, Pilha>();
  private voos: Voo[] = [];
  private soltas: Solta[] = [];
  private relogio = 0;
  protected sorte = sorteio(12);
  /** Quem aparece primeiro na pilha: do meio para fora, embaixo antes de em cima. */
  private ordem: number[];

  /** `monte` diz onde fica cada peça de uma pilha cheia, e `raio`, a que altura uma peça solta encosta no chão. */
  constructor(private readonly monte: readonly Lugar[], private readonly raio: number) {
    this.ordem = monte.map((p, i) => ({ i, d: Math.hypot(p[0], p[2]) + p[1] * 3 })).sort((a, b) => a.d - b.d).map((x) => x.i);
  }
  protected abstract comecar(): void;
  /** Desenha uma peça. `cor` é um número qualquer, sempre o mesmo para a mesma peça. */
  protected abstract por(p: THREE.Vector3, escala: number, cor: number, giro: number): void;
  protected abstract terminar(): void;

  /** Quantas esperam num lugar. As novas pingam uma a uma. `tam` encolhe ou estica a pilha inteira. */
  pilha(chave: string, em: { x: number; y: number; z: number }, quantas: number, tam = 1): void {
    let p = this.pilhas.get(chave);
    if (!p) { if (quantas < 1) return; this.pilhas.set(chave, (p = { em: new THREE.Vector3(), n: 0, cor: Math.floor(this.sorte() * 60), nasceu: [], pula: 9, tam })); }
    p.em.set(em.x, em.y, em.z); p.tam = tam;
    const n = Math.min(this.monte.length, Math.max(0, Math.floor(quantas)));
    while (p.nasceu.length < n) p.nasceu.push(this.relogio + 0.09 * (p.nasceu.length - p.n));
    p.nasceu.length = n; p.n = n;
  }
  naPilha(chave: string): number { return this.pilhas.get(chave)?.n ?? 0; }
  /** Esquece as pilhas que não estão na lista. */
  manter(chaves: ReadonlySet<string>): void { for (const k of this.pilhas.keys()) if (!chaves.has(k)) this.pilhas.delete(k); }
  /** Uma pilha dá um pulinho, para o dedo lembrar dela. */
  pular(chave: string): void { const p = this.pilhas.get(chave); if (p) p.pula = 0; }
  esvaziarTudo(): void { this.pilhas.clear(); this.pousar(); }
  /** As que estavam no ar somem: a cena mudou. */
  pousar(): void { this.voos.length = this.soltas.length = 0; }

  /** Uma pilha voa, em fila, para onde `para` disser. */
  recolher(chave: string, para: () => THREE.Vector3, aoChegar?: AoChegar): number {
    const p = this.pilhas.get(chave), n = p?.n ?? 0;
    if (!p || !n) return 0;
    for (let i = 0; i < n; i++) { const o = this.monte[this.ordem[n - 1 - i]]; this.voos.push({ de: new THREE.Vector3(o[0], o[1], o[2]).multiplyScalar(p.tam).add(p.em), para, t: -i * 0.035, dura: 0.55 + 0.1 * this.sorte(), alto: 0.5 + 0.3 * this.sorte(), cor: p.cor + n - 1 - i, tam: p.tam, fim: 0.34, aoChegar: aoChegar && (() => aoChegar(i, n)) }); }
    p.nasceu.length = p.n = 0;
    return n;
  }
  /** Estouram de um ponto, quicam no chão e depois voam para o contador. */
  estourar(de: THREE.Vector3, quantas: number, para: () => THREE.Vector3, aoChegar?: AoChegar): void {
    const n = Math.min(24, Math.max(1, quantas)), R = this.sorte;
    for (let i = 0; i < n; i++) { const a = R() * TAU, f = 0.5 + 0.8 * R(); this.soltas.push({ p: de.clone(), v: new THREE.Vector3(Math.cos(a) * f * 0.8 + 0.25, 2.5 + 1.3 * R(), Math.sin(a) * f * 0.7), t: -0.012 * i, cor: Math.floor(R() * 60), vai: 0.62 + 0.03 * i, para, aoChegar: aoChegar && (() => aoChegar(i, n)) }); }
  }
  /** Sobem de um lugar direto para o contador, como quem entrega na mão. */
  entregar(de: THREE.Vector3, quantas: number, para: () => THREE.Vector3, aoChegar?: AoChegar): void {
    const n = Math.min(12, Math.max(1, quantas));
    for (let i = 0; i < n; i++) this.voos.push({ de: de.clone(), para, t: -i * 0.07, dura: 0.7, alto: 0.6, cor: Math.floor(this.sorte() * 60), tam: 1, fim: 0.34, aoChegar: aoChegar && (() => aoChegar(i, n)) });
  }
  /** Do contador para um lugar da cidade: é o jogador pagando. */
  pagar(de: () => THREE.Vector3, para: THREE.Vector3, quantas: number, aoChegar?: AoChegar): void {
    const n = Math.min(14, Math.max(1, quantas));
    for (let i = 0; i < n; i++) this.voos.push({ de: de().clone(), para: () => para, t: -i * 0.04, dura: 0.5, alto: 0.2, cor: Math.floor(this.sorte() * 60), tam: 0.6, fim: 1, aoChegar: aoChegar && (() => aoChegar(i, n)) });
  }
  get voando(): number { return this.voos.length + this.soltas.length; }

  avancar(dt: number): void {
    const v = P, t = (this.relogio += dt);
    this.comecar();
    if (this.comPilhas) for (const p of this.pilhas.values()) {
      p.pula += dt;
      for (let i = 0; i < p.n; i++) {
        // cai de um palmo, quica uma vez e assenta
        const o = this.monte[this.ordem[i]], u = t - p.nasceu[i], w = limitar((p.pula - 0.03 * i) / 0.34, 0, 1);
        if (u < 0) continue;
        const y = u < 0.3 ? 0.5 * (1 - (u / 0.3) ** 2) : u < 0.52 ? 0.11 * Math.sin(((u - 0.3) / 0.22) * Math.PI) : 0.16 * Math.sin(w * Math.PI);
        this.por(v.set(o[0], o[1] + y, o[2]).multiplyScalar(p.tam).add(p.em), p.tam, p.cor + i, u < 0.52 ? u * 9 : w > 0 && w < 1 ? w * TAU : 0);
      }
    }
    this.soltas = this.soltas.filter((s) => {
      s.t += dt;
      if (s.t < 0) return true;
      if (s.t < s.vai) { s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < this.raio) { s.p.y = this.raio; s.v.y = Math.abs(s.v.y) * 0.42; s.v.x *= 0.7; s.v.z *= 0.7; } this.por(s.p, 1, s.cor, s.t * 12); return true; }
      s.de ??= s.p.clone();
      const u = limitar((s.t - s.vai) / 0.5, 0, 1);
      if (u >= 1) { s.aoChegar?.(); return false; }
      this.voar(s.de, s.para(), u, 0.45, s.cor, 1, 0.34);
      return true;
    });
    this.voos = this.voos.filter((f) => {
      f.t += dt;
      const u = f.t / f.dura;
      if (u >= 1) { f.aoChegar?.(); return false; }
      if (u < 0) this.por(f.de, f.tam, f.cor, 0); else this.voar(f.de, f.para(), u, f.alto, f.cor, f.tam, f.fim);
      return true;
    });
    this.terminar();
  }
  private voar(de: THREE.Vector3, para: THREE.Vector3, u: number, alto: number, cor: number, tam: number, fim: number): void {
    const k = u * u * (1.7 - 0.7 * u);
    P2.lerpVectors(de, para, k); P2.y += alto * Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - k);
    this.por(P2, misturar(tam, fim, suave(u)), cor, u * 14);
  }
}
const P = new THREE.Vector3(), P2 = new THREE.Vector3();
/** Manda para o aparelho só o começo usado de cada lista. */
export function enviar(m: THREE.InstancedMesh, n: number, ...outros: THREE.InstancedBufferAttribute[]): void {
  m.count = n; m.visible = n > 0;
  for (const a of [m.instanceMatrix, m.instanceColor!, ...outros]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}
