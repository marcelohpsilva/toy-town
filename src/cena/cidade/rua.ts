// O diretor da rua. Decide quem encena o quê, chama os dois ao palco, corre a cena e manda cada um para casa. Uma cena de cada vez: na primeira a câmera vai ver, nas outras um balão convida.
import * as THREE from 'three';
import { limitar } from '../../nucleo/matematica';
import type { Cidade, Morador } from '../../regras/cidade';
import { clima } from '../../regras/cidade';
import { provoca, relacao, type Tipo } from '../../regras/conteudo';
import { DUPLAS } from '../../regras/conteudo/duplas';
import { moradias, moradorDe } from '../../regras/cidade';
import { melhores, nivel, proximaCena, temAparelho } from '../../regras/relacoes';
import type { Pirraca } from '../../regras/vida';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import { CENAS_DA_DUPLA as DO_TRIO } from '../teatro/duplas';
import { CENAS_JUNTOS } from '../teatro/juntos';
import type { CenaDeCasa } from '../teatro/index';
import { AMIGOS, BATE_BOCA, BOING, CARETA, MARCA, NUVEM, nuvem, pirracaDe } from '../teatro/rua';
import type { Ator, Elenco } from './moradores';
import { PALCOS, chaoEm, type Ponto } from './planta';

const CENAS_DA_DUPLA = { ...DO_TRIO, ...CENAS_JUNTOS };
/** Um palmo do palco da rua: do tamanho dos bonecos da cidade. */
const PALMO = 0.375, FRENTE = -Math.PI / 2, D = new THREE.Vector3();
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
export type Que = 'boing' | 'pirraca' | 'careta' | 'boca' | 'nuvem' | 'amigos' | 'cena';
export interface Ato { que: Que; de: number; em: number; /** Qual cena da dupla, o texto dela, e se é briga de verdade. */ qual?: string; texto?: string; briga?: boolean; /** O jogador acabou de pedir esta cena: a câmera vai ver, mesmo que não seja a primeira vez. */ ver?: boolean; aoFim?: (apartou: boolean) => void }
interface Cartaz extends Ato { a: Ator; b: Ator; cena: CenaDeCasa; onde: Ponto; fase: 'convida' | 'chama' | 'vira' | 'corre'; estreia: boolean; t: number; chegaram: number; solta: number; visto: boolean; apartou?: boolean }
interface Palco { e: Ensaio; x: Cartaz | null }
/** De quanto em quanto tempo a rua inventa alguma coisa por conta própria. */
const RITMO = { minimo: 13, folga: 12, desiste: 16, convite: 9 } as const;

export class Rua {
  readonly grupo = new THREE.Group();
  private palcos: Palco[]; private fila: Ato[] = []; private proxima = 14;
  /** O caderno da cidade: que cenas a câmera já foi ver. */
  private caderno: Record<string, string[]> = {};
  /** Um duelo acabou: apartado pelo jogador, ou até o fim. */
  aoAcabarBriga: (de: number, em: number, apartou: boolean) => void = () => {};
  constructor(private readonly m: Mundo, private readonly elenco: Elenco) {
    const b: Bastidor = {
      som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.62, tom }); },
      voz: (t, tom, vol) => { const x = this.palcos.flatMap((p) => (p.x ? [p.x.a, p.x.b] : [])).find((a) => a.tipo === t); if (x) elenco.dizer(x, sorte(VOZES[t][tom]), vol * 0.62); else m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.5 }); },
      sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.72, cor), tremer: (f) => m.palco.tremer(f * 0.35), luz: () => {},
    };
    this.palcos = [0].map(() => { const e = new Ensaio(m.reflexo, b, PALMO); e.letreiro = 1.45; this.grupo.add(e.grupo); return { e, x: null }; });
  }
  get ocupada(): boolean { return this.palcos.some((p) => p.x); }
  /** A cena que merece a câmera agora, se for a primeira vez dela nesta cidade. */
  get novidade(): Ponto | null { const x = this.palcos.find((p) => p.x && p.x.fase === 'corre' && p.x.estreia && !p.x.visto)?.x; return x ? x.onde : null; }
  olhou(): void { for (const p of this.palcos) if (p.x) { p.x.visto = true; this.caderno[this.nome(p.x)] = ['1']; } }
  /** Uma cena que o jogador pode ir ver, e a casa onde o balão aparece. */
  get convite(): { lote: number; onde: Ponto } | null { const x = this.palcos.find((p) => p.x && !p.x.visto && !p.x.estreia && p.x.que !== 'careta')?.x; return x ? { lote: x.a.vaga, onde: x.onde } : null; }
  /** Tocou no balão: a cena começa já, e a câmera vai junto. */
  assistir(): Ponto | null { const p = this.palcos.find((q) => q.x), x = p?.x; if (!p || !x) return null; if (x.fase === 'convida') this.chamar(p, x); this.olhou(); return x.onde; }
  /** A briga em cena agora, enquanto ainda dá para apartar. */
  get briga(): { de: Ator; em: Ator } | null { const x = this.palcos.find((p) => p.x?.briga && p.x.fase === 'corre' && p.x.solta < 0)?.x; return x ? { de: x.a, em: x.b } : null; }
  apartar(): boolean { const p = this.palcos.find((q) => q.x?.briga && q.x.fase === 'corre' && q.x.solta < 0); if (!p) return false; this.separar(p); return true; }
  /** O texto da cena que está passando. */
  get legenda(): string | null { return this.palcos.find((p) => p.x?.fase === 'corre')?.x?.texto ?? null; }
  /** Ainda há cena neste ponto? */
  naCena(o: Ponto): boolean { return this.palcos.some((p) => p.x?.onde === o); }
  private nome(x: Ato & { a: Ator; b: Ator }): string { return x.que === 'cena' && CENAS_DA_DUPLA[x.qual!] && DUPLAS.some((d) => d.id === x.qual) ? `zoom|${x.qual}` : x.que === 'cena' ? `zoom|${x.qual}` : `zoom|${x.que}|${x.a.tipo}|${x.b.tipo}`; }
  em(a: Ator): Ato | null { return this.palcos.find((p) => p.x && (p.x.a === a || p.x.b === a))?.x ?? null; }
  /** Tem cena marcada ou em andamento? Quem tem não sai à rua com carta antes de ela acabar. */
  marcado(id: number): boolean { return [...this.fila, ...this.palcos.flatMap((p) => p.x ?? [])].some((x) => x.que !== 'careta' && (x.de === id || x.em === id)); }
  ondeEsta(a: Ator): Ponto | null { return this.palcos.find((p) => p.x && (p.x.a === a || p.x.b === a))?.x?.onde ?? null; }

  pedir(x: Ato): void {
    // só encena quem mora na caixa que está na tela
    if (!this.elenco.ator(x.de) || !this.elenco.ator(x.em)) return;
    if ([...this.fila, ...this.palcos.flatMap((p) => p.x ?? [])].some((y) => y.que === x.que && y.de === x.de && y.em === x.em)) return;
    if (x.que === 'boing' || x.ver) this.fila.unshift(x); else this.fila.push(x);
    while (this.fila.length > 4) this.fila.splice(this.fila.findIndex((y) => y.que !== 'boing'), 1);
  }
  /** As regras avisaram de uma pirraça. As duplas do trio têm histórias próprias; as outras, a pirraça de sempre. */
  deUmaPirraca(p: Pirraca, c: Cidade): void {
    if (p.estreia) { this.pedir({ que: 'boing', de: p.de, em: p.em }); return; }
    const a = this.elenco.ator(p.de), b = this.elenco.ator(p.em); if (!a || !b) return;
    if (Math.random() < 0.75 && this.daDupla(c, a, b)) return; this.pedir({ que: nivel(c, a.quem, b.quem) === 'neutro' && relacao(a.tipo, b.tipo) <= 0 ? 'careta' : 'pirraca', de: p.de, em: p.em });
  }
  private daDupla(c: Cidade, a: Ator, b: Ator): boolean {
    if (this.fila.length || this.ocupada) return false; const x = proximaCena(c, a.quem, b.quem); if (!x || !CENAS_DA_DUPLA[x.id]) return false;
    this.pedir({ que: 'cena', de: x.de, em: x.em, qual: x.id, texto: x.texto, briga: DUPLAS.some((d) => d.id === x.id && d.fase === 'briga') }); return true;
  }
  /** Quem mora na caixa aberta e está em cena. */
  private daqui(c: Cidade): Ator[] { return moradias(c).flatMap((x) => { const m = x.area === c.aberta ? moradorDe(c, x.predio) : undefined, a = m && this.elenco.ator(m.id); return a && a.papel === 'mora' ? [a] : []; }); }
  /** Alguém acabou de se mudar: careta para quem ele não engole, cena curta com o amigo. */
  chegou(c: Cidade, id: number): void {
    const eu = this.elenco.ator(id); if (!eu) return; const l = this.daqui(c).filter((a) => a !== eu), briga = l.find((a) => nivel(c, eu.quem, a.quem) === 'desafeto') ?? l.find((a) => nivel(c, eu.quem, a.quem) === 'neutro' && (provoca(eu.tipo, a.tipo) || provoca(a.tipo, eu.tipo)));
    if (briga) { this.pedir({ que: 'careta', de: id, em: briga.quem.id }); return; }
    const am = l.find((a) => nivel(c, eu.quem, a.quem) === 'amigo'); if (am) this.deAmigos(c, eu, am);
  }
  /** Dois amigos: a cena antiga da dupla deles, ou uma das que servem para qualquer um. */
  private deAmigos(c: Cidade, a: Ator, b: Ator): void { if (melhores(c, a.quem, b.quem) && Math.random() < 0.55) { this.pedir({ que: 'cena', qual: 'aperto', de: a.quem.id, em: b.quem.id, texto: 'O aperto de mão secreto dos melhores amigos. São onze passos, e eles erram no décimo.' }); return; } const q = Object.values(AMIGOS).find(([x, y]) => (x === a.tipo && y === b.tipo) || (x === b.tipo && y === a.tipo)); if (q && Math.random() < 0.4) { const vira = q[0] !== a.tipo; this.pedir({ que: 'amigos', de: vira ? b.quem.id : a.quem.id, em: vira ? a.quem.id : b.quem.id }); } else this.daDupla(c, a, b); }
  /** Sem nada marcado, a rua se vira: quem está de mal briga, quem fez as pazes se encontra, e a implicância de sempre volta de vez em quando. */
  private inventar(c: Cidade): void {
    const l = this.daqui(c), opcoes: (() => void)[] = [], bravo = (m: Morador) => clima(m) === 'quebra';
    l.forEach((a, i) => l.slice(i + 1).forEach((b) => {
      const n = nivel(c, a.quem, b.quem), ma = c.moradores.find((m) => m.id === a.quem.id)!, mb = c.moradores.find((m) => m.id === b.quem.id)!; if (ma.greve || mb.greve) return;
      const [de, em] = Math.random() < 0.5 ? [a, b] : [b, a];
      if (n === 'desafeto' && !temAparelho(c, a.quem, b.quem)) opcoes.push(() => { if (Math.random() < 0.6 && this.daDupla(c, a, b)) return; this.pedir({ que: bravo(ma) && bravo(mb) ? 'nuvem' : Math.random() < 0.5 ? (Math.random() < 0.4 ? 'nuvem' : 'boca') : 'pirraca', de: de.quem.id, em: em.quem.id }); });
      else if (n === 'amigo') opcoes.push(() => this.deAmigos(c, a, b)); else if (DUPLAS.some((d) => d.fase === 'tregua' && [d.de, d.em].sort().join() === [a.tipo, b.tipo].sort().join())) opcoes.push(() => { this.daDupla(c, a, b); });
      // vizinho que só provoca faz careta e pronto; quem já foi desafeto ainda apronta, e ninguém perde nada
      if (n === 'neutro' && !temAparelho(c, a.quem, b.quem)) { const implica = (x: Ator, y: Ator) => relacao(x.tipo, y.tipo) > 0, rixa = implica(a, b) || implica(b, a), p = implica(a, b) || (!rixa && provoca(a.tipo, b.tipo)) ? [a, b] : implica(b, a) || (!rixa && provoca(b.tipo, a.tipo)) ? [b, a] : null; if (p) opcoes.push(() => this.pedir({ que: rixa ? 'pirraca' : 'careta', de: p[0].quem.id, em: p[1].quem.id })); }
    }));
    if (opcoes.length) sorte(opcoes)();
  }

  private cenaDo(x: Ato, a: Tipo, b: Tipo): CenaDeCasa | null {
    if (x.que === 'cena') return CENAS_DA_DUPLA[x.qual!] ?? null;
    if (x.que === 'amigos') return Object.values(AMIGOS).find(([p, q]) => p === a && q === b)?.[2] ?? null;
    return x.que === 'boing' ? BOING : x.que === 'careta' ? CARETA : x.que === 'boca' ? BATE_BOCA : x.que === 'nuvem' ? { dura: 1e6, faz: () => {} } : pirracaDe(a, b);
  }
  private montar(p: Palco, x: Ato): boolean {
    const a = this.elenco.ator(x.de), b = this.elenco.ator(x.em);
    if (!a || !b || !this.elenco.livre(a) || !this.elenco.livre(b)) return false;
    const cena = this.cenaDo(x, a.tipo, b.tipo), longe = (o: Ponto) => Math.hypot(o.x - b.x, o.z - b.z) + 0.4 * Math.hypot(o.x - a.x, o.z - a.z);
    const postos = this.elenco.gente.filter((q) => q !== a && q !== b && !q.anda) /* o que o jogador pediu acontece no meio da rua, onde nenhum telhado tapa */ , onde = x.ver ? PALCOS[0] : PALCOS.filter((o) => !this.palcos.some((q) => q.x && Math.hypot(q.x.onde.x - o.x, q.x.onde.z - o.z) < 1)).sort((o, q) => longe(o) + this.aperto(o, postos) - longe(q) - this.aperto(q, postos))[0];
    if (!cena || !onde) return true;
    const base = { ...x, briga: x.briga ?? (x.que === 'boca' || x.que === 'nuvem'), a, b }, estreia = !!x.ver || !this.caderno[this.nome(base)];
    const ato: Cartaz = (p.x = { ...base, cena, onde, fase: 'convida', t: 0, estreia, chegaram: 0, solta: -1, visto: false });
    // da primeira vez a cena vem até o jogador; depois, o balão espera um pouco antes de ela acontecer sem ele
    if (estreia || x.que === 'careta') this.chamar(p, ato);
    return true;
  }
  private chamar(p: Palco, x: Cartaz): void {
    const { a, b, onde } = x, e = p.e; if (!this.elenco.livre(a) || !this.elenco.livre(b)) { p.x = null; return; }
    x.fase = 'chama'; x.t = 0; e.lado = a.x >= b.x ? 1 : -1; const chega = () => { if (p.x === x) x.chegaram++; }, amigos = x.que === 'amigos' || (x.que === 'cena' && !x.briga);
    // com briga marcada os dois vêm de cara fechada; quem vai aprontar vem disfarçando
    const jeitoA = amigos ? 'feliz' : x.que === 'pirraca' || x.que === 'boing' || x.que === 'cena' ? 'sonso' : 'bravo', jeitoB = amigos ? 'feliz' : x.que === 'boca' || x.que === 'nuvem' ? 'bravo' : 'normal' as const;
    this.elenco.levar(b, { x: onde.x + MARCA.em * e.lado * PALMO, z: onde.z }, jeitoB, chega); this.elenco.levar(a, { x: onde.x + MARCA.de * e.lado * PALMO, z: onde.z }, jeitoA, chega);
  }
  /** Quem está parado bem no lugar da cena atrapalha. */
  private aperto(o: Ponto, l: Ator[]): number { return l.reduce((s, q) => s + 0.8 * limitar(1 - Math.hypot(q.x - o.x, q.z - o.z) / 0.6, 0, 1), 0); }

  /** Antes de mover os bonecos. */
  avancar(dt: number, anda: boolean, c: Cidade | null): void {
    if (c) this.caderno = c.cenas;
    if (anda && c && (this.proxima -= dt) < 0) { this.proxima = RITMO.minimo + RITMO.folga * Math.random(); if (!this.fila.length && !this.ocupada) this.inventar(c); }
    for (const p of this.palcos) {
      if (!p.x && anda && this.fila.length) { const i = this.fila.findIndex((x) => this.montar(p, x)); if (i >= 0) this.fila.splice(i, 1); }
      const { x, e } = p; if (!x) continue;
      const some = !this.elenco.gente.includes(x.a) || !this.elenco.gente.includes(x.b) || x.a.papel !== 'mora' || x.b.papel !== 'mora' || !!x.a.estragos.length || !!x.b.estragos.length;
      if (some) { this.desmontar(p, false); continue; }
      x.t += dt;
      if (x.fase === 'convida') { if (x.t > RITMO.convite) this.chamar(p, x); }
      else if (x.fase === 'chama') { if (x.chegaram >= 2) { x.fase = 'vira'; x.t = 0; x.a.gira = FRENTE - 0.95 * e.lado; x.b.gira = FRENTE + 0.95 * e.lado; } else if (x.t > RITMO.desiste) this.desmontar(p, false); }
      else if (x.fase === 'vira') { if (x.t > 0.4) this.comecar(p, x); }
      else { e.abrirQuadro(dt); if (x.que === 'nuvem' && x.solta < 0 && e.t > NUVEM.dura) this.separar(p, false); if (x.solta >= 0) x.solta += dt; if (x.solta >= 0 || x.que === 'nuvem' ? x.solta > NUVEM.sai : e.t >= x.cena.dura) this.desmontar(p, true); }
    }
  }
  /** Depois de mover os bonecos: o que ninguém pediu neste quadro some. */
  fechar(): void { for (const p of this.palcos) if (p.x?.fase === 'corre') p.e.fecharQuadro(); }
  private comecar(p: Palco, x: Cartaz): void {
    const { e } = p, { onde } = x; x.fase = 'corre'; x.t = 0;
    e.comecar([x.a, x.b].map((a) => ({ tipo: a.tipo, escala: NA_CIDADE[a.tipo] })), Math.floor(Math.random() * 1e4));
    e.grupo.position.set(onde.x, chaoEm(onde), onde.z); e.grupo.updateMatrixWorld(true);
    [x.a, x.b].forEach((a, i) => {
      Object.assign(a, { x: onde.x, z: onde.z, giro: FRENTE, gira: FRENTE, anda: null, papo: null });
      a.atua = (g) => { if (x.que === 'nuvem' || x.solta >= 0) nuvem(e, g, i, x.solta); else x.cena.faz(e, g, i); const [px, , pz] = e.ponto(g, i, 0, 0); a.dx = px * PALMO; a.dz = pz * PALMO; a.dg = g.p.giro; };
    });
  }
  private desmontar(p: Palco, inteira: boolean): void {
    const x = p.x!, apartou = x.apartou === true; p.x = null; p.e.limpar(); if (x.fase === 'convida') return;
    [x.a, x.b].forEach((a, i) => {
      if (!this.elenco.gente.includes(a)) return;
      if (x.fase === 'corre') { a.x += a.dx ?? 0; a.z += a.dz ?? 0; a.giro = a.gira = FRENTE + (a.dg ?? 0); }
      a.dx = a.dz = 0; a.atua = null;
      if (a.papel === 'mora' && !a.posto) this.elenco.paraCasa(a, x.que === 'amigos' || (x.que === 'cena' && !x.briga) ? 'feliz' : !inteira ? 'normal' : x.que === 'pirraca' || x.que === 'boing' || x.que === 'cena' ? (i ? 'bravo' : 'feliz') : 'bravo');
    });
    if (x.briga && inteira) this.aoAcabarBriga(x.de, x.em, apartou); x.aoFim?.(apartou);
  }
  /** Um toque separa os dois: cada um cai sentado do seu lado. Cansados de brigar, eles param sozinhos. */
  private separar(p: Palco, foi = true): void { const x = p.x!; if (x.solta >= 0) return; x.solta = 0; x.apartou = foi; this.m.dizer('ploft', { vol: 0.8 }); this.m.palco.tremer(0.5); D.set(x.onde.x, chaoEm(x.onde) + 0.2, x.onde.z); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; this.m.sopros.soltar('poeira', D, new THREE.Vector3(Math.cos(a), 0.5, Math.sin(a)), 1.3); } }
  /** Verdadeiro quando o toque caiu numa nuvem de briga e a desfez. */
  tocar(a: Ator): boolean { const p = this.palcos.find((q) => q.x && (q.x.a === a || q.x.b === a)); if (!p || p.x!.que !== 'nuvem' || p.x!.fase !== 'corre' || p.x!.solta >= 0) return false; this.separar(p); return true; }
  /** Larga tudo, sem cerimônia: a tela mudou ou a cidade é outra. */
  parar(): void { this.fila = []; for (const p of this.palcos) { const x = p.x; p.x = null; p.e.limpar(); if (x) for (const a of [x.a, x.b]) { a.atua = null; a.dx = a.dz = 0; if (this.elenco.gente.includes(a) && a.papel === 'mora') this.elenco.paraCasa(a); } } this.proxima = 9; }
  /** Para testes e para o modo de teste. */
  get encenando(): Ato[] { return this.palcos.flatMap((p) => p.x ?? []); }
}
