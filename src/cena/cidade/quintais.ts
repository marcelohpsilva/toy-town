// O diretor dos quintais. De tempos em tempos um morador sai pela porta, faz alguma coisa no próprio quintal e volta para dentro. Ninguém pediu, e nada rende.
import * as THREE from 'three';
import { clima, moradias, moradorDe, type Cidade } from '../../regras/cidade';
import { nivel } from '../../regras/relacoes';
import { trabalha } from '../../regras/trabalho';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import { SERVICO, atuar, cenaDeQuintal, disfarca, espia, type Atividade, type CenaDeQuintal, type Humor } from '../teatro/quintal';
import type { Ator, Elenco } from './moradores';
import { LOTES, chaoEm, noLote, type Ponto } from './planta';

const PALMO = 0.375, FRENTE = -Math.PI / 2, sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Cada um faz alguma coisa a cada tantos segundos, e nunca mais de três ao mesmo tempo na caixa da tela. */
export const RITMO_DO_QUINTAL = { minimo: 30, folga: 30, juntos: 3, primeira: 6, interrompe: 1.7, chanceDeAmigo: 0.45 } as const;
/** O dono entra em casa, sai pela porta, faz, volta e descansa lá dentro. O convidado vem, espera o dono começar e faz junto. Quem espia, só espia. */
type Papel = 'dono' | 'junto' | 'plateia';
type Fase = 'entra' | 'dentro' | 'sai' | 'espera' | 'faz' | 'volta' | 'descansa' | 'espia';
const PORTA = { dentro: 0.9, descanso: 3.5, desiste: 15 } as const;
interface Peca { a: Ator; papel: Papel; que: Atividade; cena: CenaDeQuintal | null; humor: Humor; fase: Fase; t: number; onde: Ponto; pausa: number; /** O dono da cena, para quem veio ver ou fazer junto. */ do: Peca | null; e: Ensaio }

export class Quintais {
  readonly grupo = new THREE.Group();
  private palcos: Ensaio[]; private pecas: Peca[] = []; private vez = new Map<number, number>(); private feitas = new Map<number, Atividade[]>();
  constructor(private readonly m: Mundo, private readonly elenco: Elenco) {
    // mais baixo que as cenas da rua: é o som de uma casa com gente dentro
    const b: Bastidor = {
      som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.42, tom }); }, voz: (t, tom, vol) => { const x = this.pecas.find((p) => p.a.tipo === t && (p.fase === 'faz' || p.fase === 'espia')); if (x) elenco.dizer(x.a, sorte(VOZES[t][tom]), vol * 0.45); },
      sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.6, cor), tremer: (f) => m.palco.tremer(f * 0.2), luz: () => {},
    };
    // três cenas e mais um palco para quem só espia
    this.palcos = Array.from({ length: RITMO_DO_QUINTAL.juntos + 1 }, () => { const e = new Ensaio(m.reflexo, b, PALMO); e.letreiro = 1.4; this.grupo.add(e.grupo); return e; });
  }
  private livre(): Ensaio | undefined { return this.palcos.find((e) => !this.pecas.some((p) => p.e === e)); }
  em(a: Ator): boolean { return this.pecas.some((p) => p.a === a); }
  /** O que cada um está fazendo, para as provas. */
  get passando(): { id: number; que: Atividade; fase: Fase }[] { return this.pecas.map((p) => ({ id: p.a.quem.id, que: p.que, fase: p.fase })); }
  /** O dedo interrompe por um instante: olha, disfarça e continua. Devolve se havia o que interromper. */
  tocar(a: Ator): boolean { const p = this.pecas.find((q) => q.a === a); if (!p || p.fase !== 'faz') return false; p.pausa = RITMO_DO_QUINTAL.interrompe; return true; }

  /** As que ele já fez não voltam antes de todas as outras. */
  private proxima(a: Ator, serve: boolean): Atividade {
    const todas: Atividade[] = ['planta', 'rega', 'canta', 'propria', ...(serve && SERVICO[a.tipo] ? ['servico' as const] : [])], ja = this.feitas.get(a.quem.id) ?? []; let l = todas.filter((q) => !ja.includes(q)); if (!l.length) { const ult = ja[ja.length - 1]; ja.length = 0; l = todas.filter((q) => q !== ult); }
    const q = sorte(l); this.feitas.set(a.quem.id, [...ja, q]); return q;
  }
  /** Quem tem carta aberta, está em greve ou anda com a Snow não brinca no quintal. */
  private podem(c: Cidade): { a: Ator; humor: Humor; serve: boolean }[] {
    return moradias(c).flatMap((x) => {
      const m = x.area === c.aberta ? moradorDe(c, x.predio) : undefined, a = m && this.elenco.ator(m.id); if (!m || !a || m.greve || m.levado !== null || c.cartas.some((k) => k.de === m.id) || !this.elenco.livre(a) || a.anda || a.papo || a.fora != null || !cenaDeQuintal(a.tipo, 'planta')) return [];
      const h = clima(m); return [{ a, humor: h === 'quebra' ? 'bravo' as const : h === 'festa' ? 'feliz' as const : 'normal' as const, serve: trabalha(m) }];
    });
  }
  /** Só para as provas e para o modo de teste. */
  pedir(c: Cidade, id: number, que: Atividade, ja = false, humor?: Humor): boolean { const x = this.podem(c).find((q) => q.a.quem.id === id); if (!x) return false; const p = this.chamar(x.a, que, humor ?? x.humor); if (p && ja) this.comecar(p); return !!p; }

  private nova(a: Ator, papel: Papel, que: Atividade, humor: Humor, onde: Ponto, dono: Peca | null = null): Peca | null { const e = this.livre(), cena = papel === 'plateia' ? null : cenaDeQuintal(a.tipo, que); if (!e || (papel !== 'plateia' && !cena)) return null; const p: Peca = { a, papel, que, cena, humor, fase: 'entra', t: 0, onde, pausa: 0, do: dono, e }; a.ocupado = true; this.pecas.push(p); return p; }
  private ir(p: Peca, fase: Fase, l: Ponto[], chega: () => void): void { p.fase = fase; p.t = 0; this.elenco.andarPor(p.a, l, () => { if (this.pecas.includes(p)) chega(); }); }
  private para(p: Peca, fase: Fase): void { p.fase = fase; p.t = 0; }
  private lar(a: Ator): Ponto { const d = noLote(a.vaga, 'casa'); return { x: d.x, z: d.z + 0.02 }; }
  private chamar(a: Ator, que: Atividade, humor: Humor): Peca | null { const l = LOTES[a.vaga], p = this.nova(a, 'dono', que, humor, { x: l.x - l.lado * 0.3, z: l.z + 0.34 }); if (p) this.ir(p, 'entra', [noLote(a.vaga, 'porta'), this.lar(a)], () => this.para(p, 'dentro')); return p; }
  private porta(a: Ator, vol = 0.3): void { const p = noLote(a.vaga, 'porta'); this.m.dizer('portinha', { vol, tom: 2 }); this.m.sopros.soltar('poeira', P.set(p.x, 0.1, p.z - 0.1), D.set(0, 1, 0.6), 0.5); }
  private comecar(p: Peca): void {
    const { a, e, onde } = p; p.fase = 'faz'; p.t = 0; p.pausa = 0; e.lado = 1; e.comecar([{ tipo: a.tipo, escala: NA_CIDADE[a.tipo] }], Math.floor(Math.random() * 1e4)); e.grupo.position.set(onde.x, chaoEm(onde), onde.z); e.grupo.updateMatrixWorld(true);
    Object.assign(a, { x: onde.x, z: onde.z, giro: FRENTE, gira: FRENTE, anda: null });
    a.atua = (g) => { atuar(e, g, p.cena!, p.humor); const [px, , pz] = e.ponto(g, 0, 0, 0); a.dx = px * PALMO; a.dz = pz * PALMO; a.dg = g.p.giro; if (p.pausa > 0) disfarca(g, RITMO_DO_QUINTAL.interrompe - p.pausa); };
  }
  private largar(p: Peca, paraCasa: boolean): void {
    const i = this.pecas.indexOf(p); if (i >= 0) this.pecas.splice(i, 1); const { a } = p; a.ocupado = false; if (!this.elenco.gente.includes(a)) { p.e.limpar(); return; }
    this.soltar(p); if (paraCasa && a.papel === 'mora' && !a.posto && !a.boca && !a.voo) this.elenco.paraCasa(a);
  }
  /** Outra coisa o chamou no meio: uma carta, a Snow, a mudança. O quintal fica para depois. */
  private perdido(p: Peca): boolean { const { a } = p; return !this.elenco.gente.includes(a) || a.papel !== 'mora' || !!a.posto || !!a.boca || !!a.voo || !!a.preso || !!a.estragos.length; }
  parar(): void { for (const p of [...this.pecas]) this.largar(p, true); }

  private convidar(c: Cidade): void {
    const l = this.podem(c), fazem = this.pecas.filter((p) => p.papel !== 'plateia').length; if (fazem >= RITMO_DO_QUINTAL.juntos) return; const agora = this.relogio, x = l.filter((q) => (this.vez.get(q.a.quem.id) ?? 0) <= agora).sort((p, q) => (this.vez.get(p.a.quem.id) ?? 0) - (this.vez.get(q.a.quem.id) ?? 0))[0]; if (!x) return;
    const que = this.proxima(x.a, x.serve), p = this.chamar(x.a, que, x.humor); if (!p) return; this.marcar(x.a);
    // amigo por perto: às vezes os dois fazem a mesma coisa, no mesmo quintal, cada um do seu jeito
    const outros = l.filter((q) => q.a !== x.a), am = outros.find((q) => nivel(c, x.a.quem, q.a.quem) === 'amigo');
    if (am && que !== 'propria' && que !== 'servico' && fazem < RITMO_DO_QUINTAL.juntos - 1 && Math.random() < RITMO_DO_QUINTAL.chanceDeAmigo) { const q = this.nova(am.a, 'junto', que, am.humor, { x: p.onde.x - LOTES[x.a.vaga].lado * 0.08, z: p.onde.z + 0.6 }, p); if (q) { this.marcar(am.a); this.elenco.levar(am.a, q.onde, 'feliz', () => { if (this.pecas.includes(q)) { am.a.gira = FRENTE; this.para(q, 'espera'); } }); return; } }
    // e quem não engole o vizinho vem olhar por cima da cerca
    const mau = outros.find((q) => nivel(c, x.a.quem, q.a.quem) === 'desafeto'); if (!mau || this.pecas.some((q) => q.papel === 'plateia')) return;
    const meu = LOTES[mau.a.vaga], dele = LOTES[x.a.vaga], onde = { x: meu.x - (dele.x === meu.x ? 0.3 : 0.72) * meu.lado, z: meu.z + (dele.z === meu.z ? 0.2 : 0.62 * Math.sign(dele.z - meu.z)) }, q = this.nova(mau.a, 'plateia', que, 'normal', onde, p); if (q) this.ir(q, 'entra', [onde], () => this.espiar(q));
  }
  private espiar(p: Peca): void { const { a, e, onde } = p, d = p.do!.onde; this.para(p, 'espia'); e.comecar([{ tipo: a.tipo, escala: NA_CIDADE[a.tipo] }], 3); e.grupo.position.set(onde.x, chaoEm(onde), onde.z); e.grupo.updateMatrixWorld(true); a.gira = Math.atan2(-(d.z - onde.z), d.x - onde.x); a.atua = (g) => { a.dx = a.dz = a.dg = 0; espia(e, g, p.t); }; }
  private relogio = 0; private pensa = 1.5;
  private marcar(a: Ator): void { this.vez.set(a.quem.id, this.relogio + RITMO_DO_QUINTAL.minimo + RITMO_DO_QUINTAL.folga * Math.random()); }
  /** Antes de mover os bonecos. `podeNovo`: a cidade está calma e perto o bastante para alguém começar. */
  avancar(dt: number, c: Cidade | null, podeNovo: boolean): void {
    this.relogio += dt; if (c && podeNovo && (this.pensa -= dt) < 0) { this.pensa = 1.2; for (const { a } of this.podem(c)) if (!this.vez.has(a.quem.id)) this.vez.set(a.quem.id, this.relogio + RITMO_DO_QUINTAL.primeira * Math.random() * 4); this.convidar(c); }
    for (const p of [...this.pecas]) {
      if (this.perdido(p)) { this.largar(p, false); continue; } p.t += dt; const { a } = p, dono = p.do, some = dono !== null && !this.pecas.includes(dono);
      switch (p.fase) {
        case 'entra': case 'sai': case 'volta': if (p.t > PORTA.desiste) this.largar(p, true); break;
        case 'dentro': if (p.t > PORTA.dentro) { this.porta(a); this.ir(p, 'sai', [noLote(a.vaga, 'porta'), p.onde], () => this.comecar(p)); } break;
        case 'espera': if (some || p.t > PORTA.desiste) this.largar(p, true); else if (dono!.fase === 'faz') this.comecar(p); break;
        case 'faz': if (p.pausa > 0) { p.pausa -= dt; p.e.abrirQuadro(0); } else p.e.abrirQuadro(dt); if (p.e.t >= p.cena!.dura) this.acabar(p); break;
        case 'espia': p.e.abrirQuadro(dt); if (some || (dono!.fase !== 'entra' && dono!.fase !== 'dentro' && dono!.fase !== 'sai' && dono!.fase !== 'faz') || p.t > 30) this.largar(p, true); break;
        case 'descansa': if (p.t > PORTA.descanso) { this.porta(a, 0.2); this.largar(p, true); } break;
      }
    }
  }
  /** Fim da cena. O dono volta para dentro; o convidado dá um pulo de contente e vai para a casa dele. */
  private acabar(p: Peca): void {
    const { a } = p; this.soltar(p); if (p.papel === 'junto') { this.largar(p, true); this.elenco.pular(a, 0, 1, false, true); return; }
    this.ir(p, 'volta', [noLote(a.vaga, 'porta'), this.lar(a)], () => this.para(p, 'descansa'));
  }
  /** O boneco fica onde a cena o deixou, e as coisas dela somem. */
  private soltar(p: Peca): void { const { a } = p; if (p.fase === 'faz' || p.fase === 'espia') { a.x += a.dx ?? 0; a.z += a.dz ?? 0; a.giro = a.gira = p.fase === 'faz' ? FRENTE + (a.dg ?? 0) : a.gira; a.atua = null; a.dx = a.dz = 0; } p.e.limpar(); }
  fechar(): void { for (const p of this.pecas) if (p.fase === 'faz' || p.fase === 'espia') p.e.fecharQuadro(); }
}
const P = new THREE.Vector3(), D = new THREE.Vector3();
