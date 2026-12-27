// O diretor da rua. Decide quem encena o quê, chama os dois ao palco, corre a cena e manda cada um para casa. No máximo duas cenas de cada vez.
import * as THREE from 'three';
import { limitar } from '../../nucleo/matematica';
import type { Cidade, Erguido, Morador } from '../../regras/cidade';
import { clima } from '../../regras/cidade';
import type { Tipo } from '../../regras/conteudo';
import { pares, rua as gentes } from '../../regras/humor';
import { vizinhas } from '../../regras/mapa';
import type { Pirraca } from '../../regras/vida';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import type { CenaDeCasa } from '../teatro/index';
import { AMIGOS, BATE_BOCA, BOING, CARETA, MARCA, NUVEM, nuvem, pirracaDe } from '../teatro/rua';
import type { Ator, Elenco } from './moradores';
import { PALCOS, caminho, chaoEm, type Ponto } from './planta';

/** Um palmo do palco da rua: do tamanho dos bonecos da cidade. */
const PALMO = 0.375, FRENTE = -Math.PI / 2, D = new THREE.Vector3();
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
export type Que = 'boing' | 'pirraca' | 'careta' | 'boca' | 'nuvem' | 'amigos';
export interface Ato { que: Que; de: number; em: number; aoFim?: () => void }
interface Cartaz extends Ato { a: Ator; b: Ator; cena: CenaDeCasa; onde: Ponto; fase: 'chama' | 'vira' | 'corre'; t: number; chegaram: number; solta: number; visto: boolean }
interface Palco { e: Ensaio; x: Cartaz | null }
/** De quanto em quanto tempo a rua inventa alguma coisa por conta própria. */
const RITMO = { minimo: 13, folga: 12, desiste: 16 } as const;

export class Rua {
  readonly grupo = new THREE.Group();
  private palcos: Palco[]; private fila: Ato[] = []; private proxima = 14;
  /** O que já foi visto nesta partida: a câmera só chega perto da novidade. */
  private vistas = new Set<string>();
  constructor(private readonly m: Mundo, private readonly elenco: Elenco) {
    const b: Bastidor = {
      som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.62, tom }); },
      voz: (t, tom, vol) => { const x = this.palcos.flatMap((p) => (p.x ? [p.x.a, p.x.b] : [])).find((a) => a.tipo === t); if (x) elenco.dizer(x, sorte(VOZES[t][tom]), vol * 0.62); else m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.5 }); },
      sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.72, cor), tremer: (f) => m.palco.tremer(f * 0.35), luz: () => {},
    };
    this.palcos = [0, 1].map(() => { const e = new Ensaio(m.reflexo, b, PALMO); e.letreiro = 1.45; this.grupo.add(e.grupo); return { e, x: null }; });
  }
  get ocupada(): boolean { return this.palcos.some((p) => p.x); }
  /** A cena que merece a câmera agora, se houver uma nova. */
  get novidade(): Ponto | null { const x = this.palcos.find((p) => p.x && p.x.fase === 'corre' && !this.vistas.has(this.nome(p.x)))?.x; return x ? x.onde : null; }
  olhou(): void { for (const p of this.palcos) if (p.x) { p.x.visto = true; this.vistas.add(this.nome(p.x)); } }
  /** Ainda há cena neste ponto? */
  naCena(o: Ponto): boolean { return this.palcos.some((p) => p.x?.onde === o); }
  private nome(x: Cartaz): string { return `${x.que}|${x.a.tipo}|${x.b.tipo}`; }
  em(a: Ator): Ato | null { return this.palcos.find((p) => p.x && (p.x.a === a || p.x.b === a))?.x ?? null; }
  /** Tem cena marcada ou em andamento? Quem tem não sai à rua com carta antes de ela acabar. */
  marcado(id: number): boolean { return [...this.fila, ...this.palcos.flatMap((p) => p.x ?? [])].some((x) => x.que !== 'careta' && (x.de === id || x.em === id)); }
  ondeEsta(a: Ator): Ponto | null { return this.palcos.find((p) => p.x && (p.x.a === a || p.x.b === a))?.x?.onde ?? null; }

  pedir(x: Ato): void {
    if ([...this.fila, ...this.palcos.flatMap((p) => p.x ?? [])].some((y) => y.que === x.que && y.de === x.de && y.em === x.em)) return;
    if (x.que === 'boing') this.fila.unshift(x); else this.fila.push(x);
    while (this.fila.length > 4) this.fila.splice(this.fila.findIndex((y) => y.que !== 'boing'), 1);
  }
  deUmaPirraca(p: Pirraca, aoFim?: () => void): void { this.pedir({ que: p.estreia ? 'boing' : 'pirraca', de: p.de, em: p.em, aoFim }); }
  /** Alguém acabou de se mudar: careta para quem ele não engole, cena curta com o amigo que mora do lado. */
  chegou(c: Cidade, id: number): void {
    const r = gentes(c), briga = pares(c, r).find((p) => p.de.id === id || p.em.id === id);
    if (briga) { this.pedir({ que: 'careta', de: id, em: briga.de.id === id ? briga.em.id : briga.de.id }); return; }
    const am = this.amizades(c).find((p) => p.de === id || p.em === id); if (am) this.pedir(am);
  }
  private amizades(c: Cidade): Ato[] {
    const r = gentes(c), l = Object.values(AMIGOS);
    return r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m ? vizinhas(c, x, r.casas).flatMap((v: Erguido) => { const q = r.quem.get(v.predio); return q && l.some(([a, b]) => a === m.tipo && b === q.tipo) ? [{ que: 'amigos' as const, de: m.id, em: q.id }] : []; }) : []; });
  }
  /** Sem nada marcado, a rua se vira: quem está de mal briga, quem é amigo se encontra, e a implicância de sempre volta de vez em quando. */
  private inventar(c: Cidade): void {
    const l = pares(c), bravo = (m: Morador) => clima(m) === 'quebra', opcoes: Ato[] = [];
    for (const { de, em } of l) if (!de.greve && !em.greve) opcoes.push({ que: bravo(de) && bravo(em) ? 'nuvem' : bravo(de) || bravo(em) ? 'boca' : 'pirraca', de: de.id, em: em.id });
    const brigas = opcoes.filter((x) => x.que !== 'pirraca'), am = this.amizades(c), escolha = brigas.length && Math.random() < 0.7 ? brigas : am.length && Math.random() < 0.5 ? am : opcoes;
    if (escolha.length) this.pedir(sorte(escolha));
  }

  private cenaDo(x: Ato, a: Tipo, b: Tipo): CenaDeCasa | null {
    if (x.que === 'amigos') return Object.values(AMIGOS).find(([p, q]) => p === a && q === b)?.[2] ?? null;
    return x.que === 'boing' ? BOING : x.que === 'careta' ? CARETA : x.que === 'boca' ? BATE_BOCA : x.que === 'nuvem' ? { dura: 1e6, faz: () => {} } : pirracaDe(a, b);
  }
  private montar(p: Palco, x: Ato): boolean {
    const a = this.elenco.ator(x.de), b = this.elenco.ator(x.em);
    if (!a || !b || !this.elenco.livre(a) || !this.elenco.livre(b)) return false;
    const cena = this.cenaDo(x, a.tipo, b.tipo), longe = (o: Ponto) => Math.hypot(o.x - b.x, o.z - b.z) + 0.4 * Math.hypot(o.x - a.x, o.z - a.z);
    const postos = this.elenco.gente.filter((q) => q !== a && q !== b && !q.anda), onde = PALCOS.filter((o) => caminho(a, o) && caminho(b, o) && !this.palcos.some((q) => q.x && Math.hypot(q.x.onde.x - o.x, q.x.onde.z - o.z) < 1)).sort((o, q) => longe(o) + this.aperto(o, postos) - longe(q) - this.aperto(q, postos))[0];
    if (!cena || !onde) return true;
    const e = p.e; e.lado = a.x >= b.x ? 1 : -1;
    const ato: Cartaz = (p.x = { ...x, a, b, cena, onde, fase: 'chama', t: 0, chegaram: 0, solta: -1, visto: false }), chega = () => { if (p.x === ato) ato.chegaram++; };
    // com briga marcada os dois vêm de cara fechada; quem vai aprontar vem disfarçando
    const jeitoA = x.que === 'amigos' ? 'feliz' : x.que === 'pirraca' || x.que === 'boing' ? 'sonso' : 'bravo', jeitoB = x.que === 'amigos' ? 'feliz' : x.que === 'boca' || x.que === 'nuvem' ? 'bravo' : 'normal';
    this.elenco.levar(b, { x: onde.x + MARCA.em * e.lado * PALMO, z: onde.z }, jeitoB, chega); this.elenco.levar(a, { x: onde.x + MARCA.de * e.lado * PALMO, z: onde.z }, jeitoA, chega);
    return true;
  }
  /** Quem está parado bem no lugar da cena atrapalha. */
  private aperto(o: Ponto, l: Ator[]): number { return l.reduce((s, q) => s + 0.8 * limitar(1 - Math.hypot(q.x - o.x, q.z - o.z) / 0.6, 0, 1), 0); }

  /** Antes de mover os bonecos. */
  avancar(dt: number, anda: boolean, c: Cidade | null): void {
    if (anda && c && (this.proxima -= dt) < 0) { this.proxima = RITMO.minimo + RITMO.folga * Math.random(); if (!this.fila.length && !this.ocupada) this.inventar(c); }
    for (const p of this.palcos) {
      if (!p.x && anda && this.fila.length) { const i = this.fila.findIndex((x) => this.montar(p, x)); if (i >= 0) this.fila.splice(i, 1); }
      const { x, e } = p; if (!x) continue;
      const some = !this.elenco.gente.includes(x.a) || !this.elenco.gente.includes(x.b) || x.a.papel !== 'mora' || x.b.papel !== 'mora' || !!x.a.estragos.length || !!x.b.estragos.length;
      if (some) { this.desmontar(p, false); continue; }
      x.t += dt;
      if (x.fase === 'chama') { if (x.chegaram >= 2) { x.fase = 'vira'; x.t = 0; x.a.gira = FRENTE - 0.95 * e.lado; x.b.gira = FRENTE + 0.95 * e.lado; } else if (x.t > RITMO.desiste) this.desmontar(p, false); }
      else if (x.fase === 'vira') { if (x.t > 0.4) this.comecar(p, x); }
      else { e.abrirQuadro(dt); if (x.que === 'nuvem' && x.solta < 0 && e.t > NUVEM.dura) this.separar(p); if (x.solta >= 0) x.solta += dt; if (x.que === 'nuvem' ? x.solta > NUVEM.sai : e.t >= x.cena.dura) this.desmontar(p, true); }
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
      a.atua = (g) => { if (x.que === 'nuvem') nuvem(e, g, i, x.solta); else x.cena.faz(e, g, i); const [px, , pz] = e.ponto(g, i, 0, 0); a.dx = px * PALMO; a.dz = pz * PALMO; a.dg = g.p.giro; };
    });
  }
  private desmontar(p: Palco, inteira: boolean): void {
    const x = p.x!; p.x = null; p.e.limpar();
    [x.a, x.b].forEach((a, i) => {
      if (!this.elenco.gente.includes(a)) return;
      if (x.fase === 'corre') { a.x += a.dx ?? 0; a.z += a.dz ?? 0; a.giro = a.gira = FRENTE + (a.dg ?? 0); }
      a.dx = a.dz = 0; a.atua = null;
      if (a.papel === 'mora' && !a.posto) this.elenco.paraCasa(a, x.que === 'amigos' ? 'feliz' : !inteira ? 'normal' : x.que === 'pirraca' || x.que === 'boing' ? (i ? 'bravo' : 'feliz') : 'bravo');
    });
    x.aoFim?.();
  }
  /** Um toque na nuvem separa os dois: cada um cai sentado do seu lado. */
  private separar(p: Palco): void { const x = p.x!; if (x.solta >= 0) return; x.solta = 0; this.m.dizer('ploft', { vol: 0.8 }); this.m.palco.tremer(0.5); D.set(x.onde.x, chaoEm(x.onde) + 0.2, x.onde.z); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; this.m.sopros.soltar('poeira', D, new THREE.Vector3(Math.cos(a), 0.5, Math.sin(a)), 1.3); } }
  /** Verdadeiro quando o toque caiu numa nuvem de briga e a desfez. */
  tocar(a: Ator): boolean { const p = this.palcos.find((q) => q.x && (q.x.a === a || q.x.b === a)); if (!p || p.x!.que !== 'nuvem' || p.x!.fase !== 'corre' || p.x!.solta >= 0) return false; this.separar(p); return true; }
  /** Larga tudo, sem cerimônia: a tela mudou ou a cidade é outra. */
  parar(): void { this.fila = []; for (const p of this.palcos) { const x = p.x; p.x = null; p.e.limpar(); if (x) for (const a of [x.a, x.b]) { a.atua = null; a.dx = a.dz = 0; if (this.elenco.gente.includes(a) && a.papel === 'mora') this.elenco.paraCasa(a); } } this.proxima = 9; }
  /** Para testes e para o modo de teste. */
  get encenando(): Ato[] { return this.palcos.flatMap((p) => p.x ?? []); }
}
