// A gente dos bairros que não estão na tela. Cada morador é um retrato de uma peça só: no meio do zoom ele passeia aos pulinhos, e de muito longe fica parado.
import * as THREE from 'three';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import { Roupa } from '../../bonecos/roupas';
import { grupo } from '../../nucleo/pecas';
import { moradias, moradorDe, type Boneco, type Cidade } from '../../regras/cidade';
import type { Tipo } from '../../regras/conteudo';
import { lugarDaCaixa } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import { NA_CIDADE } from '../gente';
import { Rota } from './andar';
import { assar, deLonge } from './assar';
import { CALCADA_DE_ESPERA, FILA, PASSEIOS, caminho, naRua, noLote, type Ponto } from './planta';

interface Figurante { id: number; area: AreaId; malha: THREE.Mesh; chave: string; casa: Ponto; x: number; z: number; giro: number; gira: number; rota: Rota | null; s: number; volta: boolean; espera: number; tam: number; anda: boolean }
const FRENTE = -Math.PI / 2, VELOCIDADE = 0.5, GUARDA = 120;
/** Só os passeios de dentro da caixa e da rua da frente: o pátio é de quem mora no centro. */
const PERTO = PASSEIOS.filter((p) => p.z < 3);

export class Povo {
  readonly grupo = grupo();
  readonly gente = new Map<number, Figurante>();
  private moldes = new Map<Tipo, { b: ReturnType<typeof fazerCorpo>; r: Roupa }>();
  private prontos = new Map<string, THREE.BufferGeometry>();
  private vazia = new THREE.BufferGeometry();
  private proximo = 1;
  constructor(private readonly env: THREE.Texture | null) {}

  /** Um retrato por jeito de ser: tipo, cores e enfeite. Devolve null quando já fez um neste quadro. */
  private retrato(q: Boneco, chave: string): THREE.BufferGeometry {
    const g = this.prontos.get(chave); if (g) { this.prontos.delete(chave); this.prontos.set(chave, g); return g; }
    let m = this.moldes.get(q.tipo); if (!m) { const b = fazerCorpo(q.tipo, this.env, true); m = { b, r: new Roupa(b, q.tipo, true) }; this.moldes.set(q.tipo, m); }
    m.b.escala = 1; m.b.casa.x = m.b.casa.z = 0; m.b.casa.giro = 0; m.b.reiniciar(); m.r.vestir(q, []);
    for (let i = 0; i < 3; i++) mover(m.b, 1 / 30, { t: 0.2, pose: (x) => { G.cara(x, 'feliz', 0.8); } });
    const n = assar(m.b.raiz, 0.075); this.prontos.set(chave, n);
    if (this.prontos.size > GUARDA) for (const [k, v] of this.prontos) { if ([...this.gente.values()].some((f) => f.chave === k)) continue; v.dispose(); this.prontos.delete(k); break; }
    return n;
  }
  /** Quem aparece de longe: todo mundo, menos quem mora na caixa da tela. `de` diz onde alguém estava, para ninguém pular de lugar na troca. */
  ajustar(c: Cidade | null, tela: AreaId, de?: ReadonlyMap<number, Ponto>): void {
    const querem = new Map<number, { q: Boneco; area: AreaId; casa: Ponto; tam: number; anda: boolean }>();
    if (c) {
      for (const x of moradias(c)) {
        if (x.area === tela) continue; const m = moradorDe(c, x.predio); if (!m) continue; const fora = m.greve || c.cartas.some((k) => k.de === m.id);
        if (m.levado === null) querem.set(m.id, { q: m, area: x.area, casa: fora ? naRua(x.lote) : noLote(x.lote, 'frente'), tam: 1, anda: !fora });
        if (m.filhote) querem.set(-m.id, { q: m, area: x.area, casa: noLote(x.lote, 'cria'), tam: 0.56, anda: false });
      }
      if (tela !== 'encomenda') {
        c.oficina.filter((s) => s.origem !== 'maquina').slice(0, FILA.length).forEach((s, i) => querem.set(s.quem.id, { q: s.quem, area: 'encomenda', casa: FILA[i], tam: 1, anda: false }));
        c.esperando.slice(0, CALCADA_DE_ESPERA.length).forEach((b, i) => querem.set(b.id, { q: b, area: 'encomenda', casa: CALCADA_DE_ESPERA[i], tam: 1, anda: false }));
      }
    }
    for (const [id, f] of this.gente) { const d = querem.get(id); if (!d || d.area !== f.area) { this.grupo.remove(f.malha); this.gente.delete(id); } }
    for (const [id, d] of querem) {
      const chave = `${d.q.tipo}|${JSON.stringify(d.q.cores)}|${d.q.enfeite}|${(d.q as { classe?: number }).classe ?? 0}`, o = lugarDaCaixa(d.area), casa = { x: d.casa.x + o.x, z: d.casa.z + o.z }; let f = this.gente.get(id);
      if (!f) { const em = de?.get(id) ?? casa; f = { id, area: d.area, malha: new THREE.Mesh(this.vazia, deLonge), chave: '', casa, x: em.x, z: em.z, giro: FRENTE, gira: FRENTE, rota: null, s: 0, volta: false, espera: 0, tam: 1, anda: d.anda }; f.malha.userData.area = d.area; f.malha.userData.parte = 'figurante'; f.malha.userData.id = Math.abs(id); this.grupo.add(f.malha); this.gente.set(id, f); if (Math.hypot(em.x - casa.x, em.z - casa.z) > 0.2) this.ir(f, casa, true); }
      if (Math.hypot(f.casa.x - casa.x, f.casa.z - casa.z) > 0.05) { f.casa = casa; this.ir(f, casa, true); }
      f.anda = d.anda; f.tam = d.tam; if (f.chave !== chave) { f.chave = chave; f.malha.geometry = this.prontos.get(chave) ?? this.vazia; if (f.malha.geometry === this.vazia) this.falta.set(chave, d.q); }
    }
  }
  /** Retratos por fazer: um por quadro, para a tela não travar. */
  private falta = new Map<string, Boneco>();
  get devendo(): number { return this.falta.size; }
  private revelar(): void { const [k, q] = this.falta.entries().next().value!; this.falta.delete(k); const g = this.retrato(q, k); for (const f of this.gente.values()) if (f.chave === k) f.malha.geometry = g; }
  private ir(f: Figurante, para: Ponto, volta: boolean): void { const o = lugarDaCaixa(f.area), a = { x: f.x - o.x, z: f.z - o.z }, b = { x: para.x - o.x, z: para.z - o.z }; f.rota = new Rota(caminho(a, b).map((p) => ({ x: p.x + o.x, z: p.z + o.z }))); f.s = 0; f.volta = volta; }
  /** `vivo`: dá para ver que andam. De muito longe, todos param e a conta fica barata. */
  avancar(dt: number, t: number, vivo: boolean): void {
    if (this.falta.size) this.revelar();
    if (vivo && (this.proximo -= dt) < 0) {
      const l = [...this.gente.values()].filter((f) => f.anda && !f.rota && f.tam === 1), naRua = [...this.gente.values()].filter((f) => f.rota || f.espera > 0).length; this.proximo = 0.5 + 0.9 * Math.random();
      if (l.length && naRua < Math.max(1, l.length * 0.4)) { const f = l[Math.floor(Math.random() * l.length)], p = PERTO[Math.floor(Math.random() * PERTO.length)], o = lugarDaCaixa(f.area); this.ir(f, { x: p.x + o.x + 0.2 * (Math.random() - 0.5), z: p.z + o.z }, false); }
    }
    for (const f of this.gente.values()) {
      let y = 0.05, rz = 0;
      if (f.rota && vivo) {
        f.s += dt * VELOCIDADE; const p = f.rota.em(f.s); f.x = p.x; f.z = p.z; f.gira = p.giro; const u = f.s * 9 + f.id; y += 0.05 * Math.abs(Math.sin(u)); rz = 0.1 * Math.sin(u);
        if (f.s >= f.rota.comprimento) { f.rota = null; f.gira = FRENTE; f.espera = f.volta ? 0 : 3 + 5 * Math.random(); }
      } else if (f.espera > 0 && vivo && (f.espera -= dt) <= 0) this.ir(f, f.casa, true);
      const v = Math.atan2(Math.sin(f.gira - f.giro), Math.cos(f.gira - f.giro)); f.giro += v * (1 - Math.exp(-8 * dt));
      const s = NA_CIDADE[this.tipoDe(f)] * f.tam * (1 + (vivo && !f.rota ? 0.02 * Math.sin(t * 2.4 + f.id) : 0)), e = f.tam * NA_CIDADE[this.tipoDe(f)];
      f.malha.position.set(f.x, y, f.z); f.malha.rotation.set(0, f.giro, rz); f.malha.scale.set(e, s, e);
    }
  }
  private tipoDe(f: Figurante): Tipo { return f.chave.slice(0, f.chave.indexOf('|')) as Tipo; }
  /** Onde cada um está agora, para o boneco de verdade nascer no mesmo lugar. */
  lugares(area: AreaId): Map<number, Ponto> { const l = new Map<number, Ponto>(); for (const f of this.gente.values()) if (f.area === area && f.id > 0) l.set(f.id, { x: f.x, z: f.z }); return l; }
}
