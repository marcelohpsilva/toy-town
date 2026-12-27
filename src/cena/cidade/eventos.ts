// Os acontecimentos grandes do quarteirão, um de cada vez: a festa dos quatro, a passeata dos grevistas e a despedida de quem foi mandado embora.
import * as THREE from 'three';
import { limitar, suave } from '../../nucleo/matematica';
import type { Cidade } from '../../regras/cidade';
import type { Despejo } from '../../regras/casa';
import type { Tipo } from '../../regras/conteudo';
import { DESPEDIDAS } from '../../regras/conteudo/greves';
import type { Festa } from '../../regras/festas';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { ADEUS, ESQUECEU, FESTA, RODA, comemoraNaJanela, despede, naFesta, protesta } from '../teatro/duplas';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import type { Ator, Elenco } from './moradores';
import { CALCADA, PALCOS, PASSEATA, caminho, chaoEm, naRua, noLote, type Ponto } from './planta';

const PALMO = 0.375, FRENTE = -Math.PI / 2;
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
export type NomeDoEvento = 'festa' | 'churrasco' | 'passeata' | 'despedida';
interface Evento { nome: NomeDoEvento; onde: Ponto; gente: Ator[]; ensaios: Ensaio[]; t: number; visto: boolean; /** Falso quando acabou. */ anda: (dt: number) => boolean; fim: () => void }
export interface NoLugar { sacode: (lote: number) => void; discursa: (segundos: number) => void }

/** Uma rota fechada ou aberta, medida em distância. */
class Trilho {
  private readonly soma: number[] = [0];
  constructor(private readonly p: readonly Ponto[], private readonly volta = false) { const n = p.length; for (let i = 1; i < n + (volta ? 1 : 0); i++) this.soma.push(this.soma[i - 1] + Math.hypot(p[i % n].x - p[i - 1].x, p[i % n].z - p[i - 1].z)); }
  get tamanho(): number { return this.soma.at(-1)!; }
  em(d: number): Ponto & { giro: number } {
    const T = this.tamanho || 1, q = this.volta ? ((d % T) + T) % T : limitar(d, 0, T); let i = 1; while (i < this.soma.length - 1 && this.soma[i] < q) i++;
    const a = this.p[i - 1], b = this.p[i % this.p.length], u = (q - this.soma[i - 1]) / Math.max(1e-6, this.soma[i] - this.soma[i - 1]);
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, giro: Math.atan2(b.x - a.x, b.z - a.z) };
  }
}

export class Eventos {
  readonly grupo = new THREE.Group();
  private agora: Evento | null = null; private fila: { faz: () => Evento | null; espera: number }[] = []; private livres: Ensaio[] = []; private correndo = false;
  constructor(private readonly m: Mundo, private readonly elenco: Elenco, private readonly lugar: NoLugar) {}
  get ocupado(): boolean { return !!this.agora; }
  get pendente(): boolean { return this.fila.length > 0; }
  /** O acontecimento em andamento, para a câmera e para o balão. */
  get cena(): { nome: NomeDoEvento; onde: Ponto; visto: boolean } | null { return this.agora && this.correndo ? this.agora : null; }
  olhou(): void { if (this.agora) this.agora.visto = true; }
  em(a: Ator): boolean { return !!this.agora?.gente.includes(a); }

  private ensaio(tipos: readonly Tipo[], onde: Ponto = { x: 0, z: 0 }, y = chaoEm(onde)): Ensaio {
    const { m } = this, b: Bastidor = { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.6, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.55 }); }, sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.75, cor), tremer: (f) => m.palco.tremer(f * 0.3), luz: () => {} };
    const e = this.livres.pop() ?? new Ensaio(m.reflexo, b, PALMO); e.letreiro = 1.3; e.lado = 1; e.comecar(tipos.map((tipo) => ({ tipo, escala: NA_CIDADE[tipo] })), Math.floor(Math.random() * 1e4)); e.grupo.position.set(onde.x, y, onde.z); this.grupo.add(e.grupo); e.grupo.updateMatrixWorld(true); return e;
  }
  /** Prende o boneco à cena: daqui até o fim é ela que diz onde ele está. */
  private prender(a: Ator, e: Ensaio, i: number, base: Ponto, faz: NonNullable<Ator['atua']>): void {
    Object.assign(a, { x: base.x, z: base.z, giro: FRENTE, gira: FRENTE, anda: null, papo: null, fora: null, aoChegar: null, preso: true });
    a.atua = (g, dt) => { faz(g, dt); const [x, , z] = e.ponto(g, i, 0, 0); a.dx = x * PALMO; a.dz = z * PALMO; a.dg = g.p.giro; };
  }
  private soltar(a: Ator, humor: 'bravo' | 'feliz' | 'normal'): void { if (!this.elenco.gente.includes(a)) return; a.x += a.dx ?? 0; a.z += a.dz ?? 0; a.giro = a.gira = FRENTE + (a.dg ?? 0); a.dx = a.dz = 0; a.atua = null; a.preso = false; if (a.papel === 'mora') this.elenco.paraCasa(a, humor); }

  // ---------- a festa ----------
  festa(f: Festa): void { this.fila.push({ espera: 0, faz: () => {
    const { elenco } = this, gente = f.quem.map((id) => elenco.ator(id)).filter((a): a is Ator => !!a && a.papel === 'mora' && !a.preso && !a.atua && !a.boca && !a.voo && !a.estragos.length).slice(0, RODA.length); if (gente.length < 2) return null;
    // quem esperava na porta com uma carta na mão também vem: a festa passa na frente da reclamação
    for (const a of gente) a.posto = a.naPose = null;
    const alvo = f.casa ? naRua(f.casa.lote) : { x: 0, z: 1.72 }, onde = [...PALCOS].sort((a, b) => Math.hypot(a.x - alvo.x, a.z - alvo.z) - Math.hypot(b.x - alvo.x, b.z - alvo.z))[0], tipos = gente.map((a) => a.tipo), e = this.ensaio(tipos, onde);
    let chegaram = 0, espera = 0, comecou = false; this.correndo = false;
    gente.forEach((a, i) => elenco.levar(a, { x: onde.x + RODA[i][0] * PALMO, z: onde.z + RODA[i][1] * PALMO }, 'feliz', () => { chegaram++; }));
    const ev: Evento = { nome: f.churrasco ? 'churrasco' : 'festa', onde, gente, ensaios: [e], t: 0, visto: false, fim: () => { for (const a of gente) this.soltar(a, 'feliz'); }, anda: (dt) => {
      if (!comecou) { espera += dt; if (chegaram < gente.length && espera < 9) return true; comecou = this.correndo = true; e.t = 0; gente.forEach((a, i) => this.prender(a, e, i, onde, (g) => naFesta(e, g, i, tipos, f.churrasco))); this.m.dizer('tada', { vol: 0.6 }); }
      e.abrirQuadro(dt); return e.t < FESTA.dura;
    } }; return ev;
  } }); }

  // ---------- a passeata ----------
  passeata(ids: readonly number[]): void { if (this.fila.length > 2) return; this.fila.push({ espera: 0, faz: () => {
    const { elenco } = this, ordem = (t: Tipo) => (t === 'carrinho' ? 0 : t === 'articulado' ? 1 : 2), gente = ids.map((id) => elenco.ator(id)).filter((a): a is Ator => !!a && a.papel === 'mora' && !a.preso && !a.boca && !a.voo && !a.estragos.length).sort((a, b) => ordem(a.tipo) - ordem(b.tipo)); if (gente.length < 2) return null;
    const rota = new Trilho(PASSEATA, true), V = 0.55, PARA = 8, FICA = 2.6, trava = gente.some((a) => a.tipo === 'articulado'), n = gente.length, ini = (i: number) => (n - 1 - i) * 0.62, ensaios = gente.map((a) => this.ensaio([a.tipo], { x: 0, z: 0 })); let t = -99, espera = 0, chegaram = 0; this.correndo = false;
    gente.forEach((a, i) => { a.posto = a.naPose = null; elenco.levar(a, rota.em(ini(i)), 'bravo', () => { chegaram++; }); });
    return { nome: 'passeata', onde: { x: 0, z: 1.6 }, gente, ensaios, t: 0, visto: false, fim: () => { for (const a of gente) this.soltar(a, 'bravo'); }, anda: (dt) => {
      if (t < -9) { espera += dt; if (chegaram < n && espera < 9) return true; t = 0; this.correndo = true; gente.forEach((a, i) => this.prender(a, ensaios[i], 0, { x: 0, z: 0 }, (g) => {
        const e = ensaios[i], segue = !trava || a.tipo === 'carrinho', parado = !segue && t > PARA && t < PARA + FICA ? t - PARA : 0, d = segue || t < PARA ? V * t : t < PARA + FICA ? V * PARA : Math.min(V * t, V * PARA + 2 * V * (t - PARA - FICA)), junto = parado && a.tipo !== 'articulado' ? 0.24 * suave(limitar(parado / 0.4 - 0.25 * (i - 1), 0, 1)) * (i - 1) : 0, o = rota.em(ini(i) + d + junto);
        e.anda(g, 0, o.x / PALMO, o.z / PALMO, o.giro); protesta(e, g, a.tipo, d / PALMO, t, parado); if (parado && i > 1 && e.em(PARA + 0.1 + 0.1 * i)) e.toca('toco', 0.5, i * 2);
      })); }
      const antes = t; t += dt; for (const e of ensaios) e.abrirQuadro(dt); if (antes < 6 && t >= 6) this.lugar.discursa(9); return t < 20;
    } };
  } }); }

  // ---------- mandado embora ----------
  /** O discurso, a saída, a volta para buscar o que esqueceu e a porta. O trabalhador faz o mesmo e volta para a fila da oficina. */
  despedida(c: Cidade, d: Despejo, lote: number, desafetos: readonly number[]): boolean {
    const { elenco, m } = this, a = elenco.ator(d.quem.id), fala = DESPEDIDAS[d.quem.tipo]; if (!a || !fala) return false;
    this.largar(); if (a.papo) a.papo = null;
    const tipo = a.tipo, porta = noLote(lote, 'porta'), ini = noLote(lote, 'frente'), saida = new Trilho([ini, ...caminho(ini, { x: 3.3, z: CALCADA })]), entra = new Trilho([porta, ...caminho(porta, { x: 3.3, z: CALCADA })]), e = this.ensaio([tipo]), V = tipo === 'urso' ? 0.75 : 1, ida = V * ADEUS.volta, T1 = ADEUS.discurso, T2 = T1 + ADEUS.volta, T3 = T2 + ADEUS.volta * 0.8, T4 = T3 + ADEUS.busca, chega = Math.hypot(ini.x - porta.x, ini.z - porta.z) / V;
    let t = 0; const passou = (x: number, dt: number) => t >= x && t - dt < x;
    this.prender(a, e, 0, { x: 0, z: 0 }, (g) => {
      const poe = (o: Ponto & { giro: number }, giro = o.giro) => e.anda(g, 0, o.x / PALMO, o.z / PALMO, giro);
      if (t < T1) { poe(saida.em(0), 0.1); despede(e, g, tipo, 'discurso', t, 0); }
      else if (t < T2) { const q = V * (t - T1); poe(saida.em(q)); despede(e, g, tipo, 'anda', t, q / PALMO); }
      else if (t < T3) { const q = ida * (1 - (t - T2) / (T3 - T2)), o = saida.em(q); poe(o, o.giro + Math.PI); despede(e, g, tipo, 'volta', t, q / PALMO); }
      else if (t < T4) { const u = t - T3; if (u < chega) { poe({ ...ini, x: ini.x + (porta.x - ini.x) * (u / chega), z: ini.z + (porta.z - ini.z) * (u / chega), giro: Math.atan2(porta.x - ini.x, porta.z - ini.z) }); despede(e, g, tipo, 'volta', t, u * 2); } else { poe({ ...porta, giro: 0 }); g.p.y = -9; } }
      else { const q = V * (t - T4); poe(entra.em(q)); despede(e, g, tipo, 'anda', t, q / PALMO); const [x, y, z] = e.mao(g, 0, 0); e.poe(ESQUECEU[tipo], x, y, z, { tam: tipo === 'mecanico' ? 0.35 : tipo === 'urso' ? 0.5 : 0.9, giro: g.p.giro }); g.m[0].k = Math.max(g.m[0].k, 0.9); g.m[0].x = 0.5; g.m[0].y = 0.1; }
    });
    // quem não o suportava comemora na porta de casa, e disfarça quando alguém olha
    const alegres = desafetos.map((id) => elenco.ator(id)).filter((x): x is Ator => elenco.livre(x)), festa = alegres.map((x) => this.ensaio([x.tipo], x, chaoEm(x))); alegres.forEach((x, i) => this.prender(x, festa[i], 0, { x: x.x, z: x.z }, (g) => { if (t > 1.2) comemoraNaJanela(festa[i], g, t - 1.2); }));
    this.correndo = true;
    this.agora = { nome: 'despedida', onde: { x: ini.x, z: ini.z }, gente: [a, ...alegres], ensaios: [e, ...festa], t: 0, visto: false, anda: (dt) => {
      t += dt; for (const x of [e, ...festa]) x.abrirQuadro(dt);
      if (passou(0.4, dt)) { m.recado(`“${fala.discurso}”`, 'mala'); e.b.voz(tipo, 'triste', 1); } if (passou(2.9, dt)) e.b.voz(tipo, 'fala', 0.8); if (passou(T1, dt)) m.dizer('valsaTriste', { vol: 0.35 });
      if (passou(T3 + chega, dt)) { m.dizer('portaAbre', { vol: 0.8 }); this.lugar.sacode(lote); } if (passou(T4 - 0.9, dt)) m.dizer('blocosCaem', { vol: 0.5 });
      if (passou(T4, dt)) { m.recado(`“${fala.volta}”`, 'mala'); e.b.voz(tipo, 'fala', 0.9); } if (passou(T4 + 0.5, dt)) { m.dizer('portaBate'); this.lugar.sacode(lote); m.palco.tremer(0.8); }
      return V * (t - T4) < entra.tamanho;
    }, fim: () => { for (const x of alegres) this.soltar(x, 'feliz'); a.preso = false; a.atua = null; if (!elenco.gente.includes(a)) return; if (d.trabalhador) { Object.assign(a, { x: 2.9, z: CALCADA, dx: 0, dz: 0 }); elenco.sincronizar(c); } else elenco.sumir(a); } };
    return true;
  }

  // ---------- quadro a quadro ----------
  /** Antes de mover os bonecos. `anda`: a rua está livre para uma cena grande. */
  avancar(dt: number, anda: boolean): void {
    for (const x of this.fila) x.espera += dt; this.fila = this.fila.filter((x) => x.espera < 90);
    if (!this.agora && anda && this.fila.length) { const x = this.fila[0].faz(); this.fila.shift(); this.agora = x; }
    const e = this.agora; if (!e) return;
    // alguém saiu da cidade ou da caixa no meio: a cena acaba ali
    if (e.gente.some((a) => !this.elenco.gente.includes(a)) || !e.anda(dt)) this.largar();
  }
  fechar(): void { for (const e of this.agora?.ensaios ?? []) e.fecharQuadro(); }
  largar(): void { const e = this.agora; if (!e) return; this.agora = null; this.correndo = false; e.fim(); for (const x of e.ensaios) { x.limpar(); this.grupo.remove(x.grupo); this.livres.push(x); } }
  parar(): void { this.fila = []; this.largar(); }
}
