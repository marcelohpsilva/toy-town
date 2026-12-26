// O que toda construção sabe fazer: ser montada, balançar com o toque, ganhar nível, entortar quando quebra e voltar ao lugar a marteladas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { limitar, suave } from '../../nucleo/matematica';
import { Cola, grupo, malha, verniz } from '../../nucleo/pecas';
import type { PredioId } from '../../regras/precos';

/** Uma cor por lote: ninguém erra de porta. */
export const CORES_DE_CASA = ['#d7263d', '#2f62d9', '#2f9a35', '#f0a800', '#8a4be0', '#ee6a1f'];
/** O que o corpo inteiro faz neste quadro. */
export interface Jeito { x: number; y: number; rx: number; ry: number; rz: number; sx: number; sy: number }

let tinta: THREE.MeshStandardMaterial | null = null;
/** O mesmo verniz para todas as construções. */
export const tintaDaCidade = (env: THREE.Texture | null): THREE.MeshStandardMaterial => (tinta ??= verniz(env));
/** Largura, altura e fundo do que o dedo acerta. Uma caixa folgada, e não cada palito: é mais fácil de tocar e mais leve de conferir. */
const ALCANCE: Record<PredioId, readonly [l: number, a: number, p: number]> = { barraco: [0.82, 0.74, 0.72], mineradora: [1, 1.05, 0.72], torre: [0.62, 1.62, 0.6], quartel: [0.9, 0.8, 0.78], casa: [0.82, 1, 0.72] };
const invisivel = new THREE.MeshBasicMaterial({ visible: false }), caixote = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
/** Caixa que só o dedo enxerga. */
export function alcance(l: number, a: number, p: number, parte: string): THREE.Mesh { const m = new THREE.Mesh(caixote, invisivel); m.scale.set(l, a, p); m.userData.parte = parte; return m; }
const prontas = new Map<string, unknown>();
/** Guarda o que dá trabalho montar. A chave diz tudo o que muda. */
export function guardar<T>(k: string, f: () => T): T { let g = prontas.get(k) as T | undefined; if (g === undefined) prontas.set(k, (g = f())); return g; }

export abstract class Construcao {
  /** Quanto dura a montagem. A cena usa para os barulhos e para a mudança. */
  static readonly DURACAO = 1.5;
  readonly raiz = grupo();
  protected corpo = grupo();
  protected idade = 99; private tranco = 99; private subiu = 99; private pancada = 99;
  /** De 0 (inteira) a 1 (torta). `alvo` é para onde ela vai. */
  protected torta = 0; private alvo = 0;
  constructor(readonly tipo: PredioId, readonly nivel: number) { this.raiz.add(this.corpo); }
  /** Deixa o dedo achar a construção pela caixa, e não pelas peças. Chame depois de pôr todas. */
  protected assinar(): void { this.raiz.traverse((o) => { o.raycast = () => {}; }); this.raiz.add(alcance(...ALCANCE[this.tipo], 'casinha')); }

  montar(): void { this.idade = 0; this.avancar(0); }
  get montando(): boolean { return this.idade < Construcao.DURACAO; }
  get quando(): number { return this.idade; }
  balancar(): void { this.tranco = 0; }
  /** Acabou de ganhar um nível. */
  festejar(): void { this.subiu = 0; }
  get quebrada(): boolean { return this.alvo > 0; }
  /** Quebra ou conserta. `ja`: sem cerimônia. `quanto` diz o que ainda falta endireitar. */
  entortar(quanto: number, ja = false): void { if (quanto > this.alvo && !ja) this.tranco = 0; this.alvo = quanto; if (ja) this.torta = quanto; }
  martelar(): void { this.pancada = 0; }

  /** De onde sai a fumaça, no espaço da cena. */
  abstract chamine(em: THREE.Vector3): THREE.Vector3;
  protected abstract montagem(t: number, j: Jeito): void;
  /** O que se mexe sozinho depois de pronta. */
  protected viver(_dt: number, _j: Jeito): void {}
  /** Peças que se soltam com o tranco ou ficam tortas. */
  protected soltar(_tranco: number): void {}

  avancar(dt: number): void {
    const c = this.corpo, j: Jeito = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1 };
    this.idade += dt; this.tranco += dt; this.subiu += dt; this.pancada += dt;
    this.torta += limitar(this.alvo - this.torta, -3.2 * dt, 2.4 * dt);
    if (this.montando) this.montagem(this.idade, j); else this.viver(dt, j);
    const t = this.tranco < 1.1 ? this.tranco : 9, k = Math.exp(-t * 4.6);
    j.sy *= 1 - 0.2 * k * Math.cos(t * 25); j.sx *= 1 + 0.1 * k * Math.cos(t * 25); j.rz += 0.1 * k * Math.sin(t * 19);
    // ganhou nível: encolhe, estica e assenta
    if (this.subiu < 1) { const u = this.subiu, q = Math.exp(-u * 5); j.sy *= 1 + 0.32 * q * Math.sin(u * 21); j.sx *= 1 - 0.16 * q * Math.sin(u * 21); }
    if (this.pancada < 0.6) { const u = this.pancada, q = Math.exp(-u * 11); j.sy *= 1 - 0.24 * q; j.sx *= 1 + 0.13 * q; j.rz += 0.07 * q * Math.sin(u * 40); }
    const e = suave(this.torta); j.rz += 0.13 * e; j.sy *= 1 - 0.1 * e; j.sx *= 1 + 0.03 * e;
    this.soltar(k);
    c.scale.set(j.sx, j.sy, j.sx); c.position.set(j.x, j.y, 0); c.rotation.set(j.rx, j.ry, j.rz);
  }
}

/** Um pedaço de construção. `cai` é quando ele encosta na montagem; `torto`, onde ele vai parar quando tudo quebra. */
export interface Pedaco { cola: Cola; cai: number; torto?: { x?: number; y?: number; z?: number; rx?: number; rz?: number } }
interface Pronta { inteira: THREE.BufferGeometry; partes: THREE.BufferGeometry[]; pedacos: readonly Pedaco[]; eixos: THREE.Vector3[] }
/** Junta os pedaços numa malha só. Cada um ainda pode ser desenhado sozinho, sem copiar nada: é só um trecho da mesma lista. */
function colar(pedacos: readonly Pedaco[]): Pronta {
  const l = pedacos.map((p) => p.cola.geometria()), inteira = mergeGeometries(l); let de = 0;
  // cada um tomba em volta do meio da própria base, e não do centro do lote
  const eixos = l.map((g) => { g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()); return c.setY(b.min.y); });
  const partes = l.map((g) => { const p = new THREE.BufferGeometry(), n = g.index!.count; for (const a of Object.keys(inteira.attributes)) p.setAttribute(a, inteira.attributes[a]); p.setIndex(inteira.index); p.setDrawRange(de, n); de += n; g.dispose(); return p; });
  return { inteira, partes, pedacos, eixos };
}

/** Construção de sucata: chove do céu em pedaços e, quando quebra, cada um vai para um lado. */
export abstract class DePedacos extends Construcao {
  private inteira: THREE.Mesh; private partes: THREE.Mesh[]; private pedacos: readonly Pedaco[]; private eixos: readonly THREE.Vector3[];
  constructor(tipo: PredioId, nivel: number, chave: string, env: THREE.Texture | null, fazer: () => readonly Pedaco[]) {
    super(tipo, nivel);
    const p = guardar(chave, () => colar(fazer())), m = tintaDaCidade(env);
    this.pedacos = p.pedacos; this.eixos = p.eixos; this.inteira = malha(p.inteira, m); this.partes = p.partes.map((g) => malha(g, m));
    for (const x of this.partes) { x.visible = false; x.frustumCulled = false; }
    this.corpo.add(this.inteira, ...this.partes);
  }
  /** Desloca e gira um pedaço em volta do próprio pé. */
  private pousar(i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number): void { const m = this.partes[i], c = this.eixos[i]; m.rotation.set(rx, ry, rz); m.position.copy(c).applyEuler(m.rotation).negate().add(c); m.position.x += x; m.position.y += y; m.position.z += z; }
  private emPartes(sim: boolean): void { this.inteira.visible = !sim; for (const p of this.partes) p.visible = sim; }
  protected montagem(t: number, j: Jeito): void {
    this.emPartes(true);
    this.pedacos.forEach((p, i) => {
      const m = this.partes[i], u = (t - p.cai + 0.34) / 0.34, w = 1 - limitar(u, 0, 1), v = t - p.cai, s = i % 2 ? 1 : -1;
      m.visible = u > 0; this.pousar(i, 0.25 * s * w, 3 * (1 - (1 - w) ** 2), 0, 0.5 * w, 1.1 * s * w, 0.6 * s * w);
      if (v > 0) { const k = Math.exp(-v * 8); j.sy *= 1 - (i ? 0.13 : 0.2) * k * Math.cos(v * 27); j.sx *= 1 + 0.07 * k * Math.cos(v * 27); }
    });
  }
  protected override soltar(tranco: number): void {
    if (this.montando) return;
    const e = suave(this.torta), abre = e > 0.004 || tranco > 0.02;
    this.emPartes(abre);
    if (!abre) return;
    this.pedacos.forEach((p, i) => { const q = p.torto ?? {}, pula = i ? 0.09 * i * tranco * Math.max(0, Math.sin(tranco * 9)) : 0; this.pousar(i, e * (q.x ?? 0), e * (q.y ?? 0) + pula, e * (q.z ?? 0), e * (q.rx ?? 0), 0, e * (q.rz ?? 0)); });
  }
}
