// O mecânico em serviço. As regras dizem em que cômodo ele está e quanto falta; aqui ele atravessa a rua com a maleta, encaixa bloco por bloco e deixa a marca dele na casa.
import * as THREE from 'three';
import { CASA } from '../../regras/precos';
import { moradorDe, moradias, podePagar, quebradosDaCasa, type Cidade, type Endereco, type Morador } from '../../regras/cidade';
import { relacao, type ComodoId, type Tipo } from '../../regras/conteudo';
import { CONVERSA_DO_MECANICO, RESMUNGOS } from '../../regras/conteudo/cartas';
import { alcanceDoMecanico } from '../../regras/vida';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { coisa, folha } from '../teatro/coisas';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import { CORES_DO_REMENDO, consertando, noTelhado, semServico } from '../teatro/rua';
import type { Ator, Elenco, Posto } from './moradores';
import { CASA_GRANDE, LOTES, indice, naRua, noLote } from './planta';

const PALMO = 0.375, FRENTE = -Math.PI / 2;
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
type Servico = 'conserta' | 'espera' | 'telhado';
interface Turno { id: number; que: Servico; lote: number; e: Ensaio; dono: Tipo | null; feito: number; rancor: boolean; mudou: number }

export class Oficio {
  readonly grupo = new THREE.Group();
  private turnos: Turno[] = []; private livres: Ensaio[] = []; private marcas = new Map<number, { k: string; g: THREE.Group }>(); private confere = 0;
  constructor(private readonly m: Mundo, private readonly elenco: Elenco, private readonly telhado: (lote: number) => number) {}
  private ensaio(): Ensaio {
    const { m, elenco } = this, b: Bastidor = {
      som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.4, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.45 }); },
      sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.7, cor), tremer: () => {}, luz: () => {},
    };
    void elenco; const e = this.livres.pop() ?? new Ensaio(m.reflexo, b, PALMO); e.letreiro = 1.4; this.grupo.add(e.grupo); return e;
  }
  /** O que ele deveria estar fazendo agora. */
  private plano(c: Cidade, m: Morador, casa: Endereco): Pick<Turno, 'que' | 'lote' | 'dono' | 'feito' | 'rancor'> | null {
    const perto = alcanceDoMecanico(c, casa), dono = (o: Endereco) => { const x = perto.find((y) => y.area === o.area && y.lote === o.lote); return x ? moradorDe(c, x.predio)?.tipo ?? null : null; }, pior = perto.filter((x) => x.predio.morador !== null && quebradosDaCasa(x.predio).length).sort((a, b) => quebradosDaCasa(b.predio).length - quebradosDaCasa(a.predio).length)[0];
    if (m.greve) return pior ? { que: 'telhado', lote: indice(pior), dono: null, feito: 0, rancor: false } : null;
    if (m.obra) { const d = dono(m.obra); return { que: 'conserta', lote: indice(m.obra), dono: d, feito: m.obra.feito, rancor: !!d && relacao('mecanico', d) > 0 }; }
    return pior && !podePagar(c, { quanto: CASA.conserto, moeda: 'sucata' }) ? { que: 'espera', lote: indice(casa), dono: null, feito: 0, rancor: false } : null;
  }
  private posto(p: Pick<Turno, 'que' | 'lote'>): Posto {
    const l = LOTES[p.lote], o = noLote(p.lote, 'casa');
    if (p.que === 'telhado') return { x: o.x, z: o.z + 0.02, giro: FRENTE, y: this.telhado(p.lote) };
    if (p.que === 'espera') { const r = naRua(p.lote); return { ...r, giro: FRENTE }; }
    // trabalha do lado da casa que dá para a rua, sem tapar a porta
    return { x: o.x - l.lado * 0.06, z: o.z + 0.42 * CASA_GRANDE, giro: FRENTE };
  }
  avancar(dt: number, anda: boolean, c: Cidade): void {
    if ((this.confere -= dt) < 0) { this.confere = 0.5; if (anda) this.conferir(c); this.marcar(c); }
    for (const t of this.turnos) { t.mudou += dt; t.e.abrirQuadro(dt); }
  }
  fechar(): void { for (const t of this.turnos) t.e.fecharQuadro(); }
  private conferir(c: Cidade): void {
    for (const x of moradias(c).filter((y) => y.area === c.aberta)) {
      const m = moradorDe(c, x.predio); if (m?.tipo !== 'mecanico') continue;
      const a = this.elenco.ator(m.id), t = this.turnos.find((q) => q.id === m.id), p = this.plano(c, m, x);
      if (!a) continue;
      if (t && p && p.que === t.que && p.lote === t.lote) { Object.assign(t, p); continue; }
      if (t && t.mudou < 3) continue;
      if (t) { this.encerrar(t); if (!p) this.elenco.postar(a, null, null, t.que === 'telhado' ? 'bravo' : 'feliz'); }
      if (!p || (!this.elenco.livre(a) && !a.posto) || a.voo || a.atua || a.pede === 'envelope') continue;
      const e = this.ensaio(), n: Turno = { id: m.id, e, mudou: 0, ...p }, o = this.posto(p); e.comecar([{ tipo: 'mecanico', escala: NA_CIDADE.mecanico }]); e.lado = LOTES[p.lote].lado > 0 ? -1 : 1; e.grupo.position.set(o.x, o.y ?? LOTES[p.lote].y, o.z); e.grupo.updateMatrixWorld(true);
      this.turnos.push(n);
      this.elenco.postar(a, o, (g) => { if (n.que === 'telhado') noTelhado(e, g); else if (n.que === 'espera') semServico(e, g); else consertando(e, g, n.feito, n.rancor); const [px, , pz] = e.ponto(g, 0, 0, 0); a.dx = px * PALMO; a.dz = pz * PALMO; }, n.que === 'espera' ? 'normal' : n.rancor ? 'bravo' : n.que === 'telhado' ? 'bravo' : 'feliz');
      a.pede = p.que === 'espera' ? 'sucata' : p.que === 'telhado' ? 'greve' : null;
      if (n.que === 'conserta' && n.rancor && n.dono) this.dizer(sorte(RESMUNGOS[n.dono as 'carrinho'].chega));
    }
    for (const t of [...this.turnos]) if (!c.moradores.some((m) => m.id === t.id)) this.encerrar(t);
  }
  private dizer(texto: string): void { this.m.recado(`“${texto}”`, 'martelo'); }
  private encerrar(t: Turno): void { this.turnos.splice(this.turnos.indexOf(t), 1); t.e.limpar(); this.livres.push(t.e); const a = this.elenco.ator(t.id); if (a) { a.pede = null; a.dx = a.dz = 0; } }
  /** Um cômodo ficou pronto. O recado muda com quem mora lá. */
  acabou(q: { onde: Endereco; comodo: ComodoId; quem: number }, c: Cidade): void {
    const x = moradias(c).find((y) => y.area === q.onde.area && y.lote === q.onde.lote), d = x && moradorDe(c, x.predio)?.tipo, a = this.elenco.ator(q.quem), o = noLote(indice(q.onde), 'casa');
    this.confere = 0; if (a) this.elenco.dizer(a, sorte(VOZES.mecanico[d && relacao('mecanico', d) > 0 ? 'bravo' : 'feliz']), 0.5);
    this.m.sopros.soltar('estrela', new THREE.Vector3(o.x, 0.7, o.z), new THREE.Vector3(0, 1, 0.4), 1);
    if (d && relacao('mecanico', d) > 0) this.dizer(sorte(RESMUNGOS[d as 'carrinho'].fim)); else if (d && relacao('mecanico', d) < 0) this.dizer(sorte(CONVERSA_DO_MECANICO.amigo)); else this.dizer(sorte(CONVERSA_DO_MECANICO.fim));
  }
  /** O que ele responde quando alguém o cutuca no trabalho. */
  fala(a: Ator, c: Cidade): string | null {
    void c; const t = this.turnos.find((q) => q.id === a.quem.id); if (!t || !a.naPose) return null;
    const l = t.que === 'espera' ? CONVERSA_DO_MECANICO.semSucata : t.que === 'telhado' ? CONVERSA_DO_MECANICO.greve : t.rancor && t.dono ? RESMUNGOS[t.dono as 'carrinho'].meio : CONVERSA_DO_MECANICO.meio;
    return `“${sorte(l)}”`;
  }
  /** Remendo não some: os blocos coloridos ficam na parede até a reforma, e na casa de um desafeto fica também a placa. */
  private marcar(c: Cidade): void {
    const vivas = new Set<number>();
    for (const x of moradias(c).filter((y) => y.area === c.aberta)) {
      const l = Object.values(x.predio.comodos).map((q) => q.remendo ?? 0).filter((r) => r > 0), i = indice(x); if (!l.length) continue;
      vivas.add(i); const k = l.join(''), tem = this.marcas.get(i); if (tem?.k === k) continue;
      if (tem) this.grupo.remove(tem.g);
      const g = new THREE.Group(), o = noLote(i, 'casa'), t = CASA_GRANDE;
      l.forEach((r, n) => { for (const q of [0, 1]) { const b = coisa(`tijolo${CORES_DO_REMENDO[r > 1 ? 'ruim' : 'bom'][(n + q) % 4]}` as 'tijolo0', this.m.reflexo); b.scale.setScalar(0.22 * t); b.position.set(0.2 * (n % 3 - 1) + 0.05 * q, 0.05 + 0.04 * q + 0.12 * Math.floor(n / 3), 0.27 * t); b.rotation.y = 0.3 * (n - 1); g.add(b); } });
      if (l.some((r) => r > 1)) { const f = folha('placa', 'bravo'); f.scale.setScalar(0.24 * t); f.position.set(-0.3 * LOTES[i].lado * t, 0.17, 0.3 * t); g.add(f); }
      g.traverse((q) => { q.raycast = () => {}; }); g.position.set(o.x, LOTES[i].y, o.z); this.grupo.add(g); this.marcas.set(i, { k, g });
    }
    for (const [i, x] of this.marcas) if (!vivas.has(i)) { this.grupo.remove(x.g); this.marcas.delete(i); }
  }
  parar(): void { for (const t of [...this.turnos]) { const a = this.elenco.ator(t.id); this.encerrar(t); if (a) { a.posto = a.naPose = null; } } for (const x of this.marcas.values()) this.grupo.remove(x.g); this.marcas.clear(); this.confere = 0; }
}
