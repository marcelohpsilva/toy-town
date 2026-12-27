// Os pets da caixa que está na tela: onde moram, a rotina, a cena com o dono preferido, o encontro de dois e a bagunça do dia.
// Regras.ts diz o que aconteceu; aqui só se vê. Um pet sem quintal pronto dorme na porta, de malinha.
import * as THREE from 'three';
import { janela as j, limitar, misturar, suave } from '../../nucleo/matematica';
import { grupo } from '../../nucleo/pecas';
import { moradias, moradorDe, type Cidade } from '../../regras/cidade';
import { PETS, PREFERIDO, type PetId, type Tipo } from '../../regras/conteudo';
import { petsAtivos } from '../../regras/humor';
import type { Travessura } from '../../regras/pets';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Bicho, DUETOS, ENCONTROS, ROTINA, novaPoseDoBicho, type PoseDoBicho } from '../teatro/bichos';
import { coisa } from '../teatro/coisas';
import { Ensaio, type Bastidor } from '../teatro/ensaio';
import type { Ator, Elenco } from './moradores';
import { LOTES, indice, noLote, type Ponto } from './planta';

const PALMO = 0.375, FRENTE = -Math.PI / 2, P = new THREE.Vector3(), sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
interface Casa { dono: number; quem: Tipo; pet: PetId; nome: string; lote: number; ativo: boolean; b: Bicho; e: Ensaio; em: THREE.Vector3; t: number; ato: Ato | null; pulo: number }
/** Uma cena em andamento. Devolve falso quando acaba. */
type Ato = (dt: number, p: PoseDoBicho) => boolean;

export class Bichos {
  readonly grupo = grupo();
  private casas: Casa[] = []; private livres = new Map<PetId, Bicho[]>(); private ensaios: Ensaio[] = []; private vez = 9; private palco: Bastidor;
  constructor(private readonly m: Mundo, private readonly elenco: Elenco) {
    this.palco = { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.7, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.55 }); }, sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f * 0.7, cor), tremer: (f) => m.palco.tremer(f * 0.3), luz: () => {} };
  }
  private largar(x: Casa): void { x.b.raiz.visible = false; x.e.limpar(); this.livres.set(x.pet, [...(this.livres.get(x.pet) ?? []), x.b]); this.ensaios.push(x.e); const a = this.elenco.ator(x.dono); if (a && x.ato) a.atua = null; }
  sincronizar(c: Cidade): void {
    const ativos = new Set(petsAtivos(c, c.aberta).map(({ m }) => m.id)), quer = moradias(c).filter((x) => x.area === c.aberta).flatMap((x) => { const m = moradorDe(c, x.predio); return m?.pet ? [{ x, m, pet: m.pet }] : []; });
    for (const k of [...this.casas]) if (!quer.some((q) => q.m.id === k.dono && q.pet.tipo === k.pet && indice(q.x) === k.lote)) { this.casas.splice(this.casas.indexOf(k), 1); this.largar(k); }
    for (const { x, m, pet } of quer) {
      const lote = indice(x), ativo = ativos.has(m.id), tem = this.casas.find((k) => k.dono === m.id); if (tem) { if (tem.ativo !== ativo) { tem.ativo = ativo; this.assentar(tem); } tem.nome = pet.nome; continue; }
      const b = this.livres.get(pet.tipo)?.pop() ?? new Bicho(pet.tipo, this.m.reflexo), e = this.ensaios.pop() ?? new Ensaio(this.m.reflexo, this.palco, PALMO); e.letreiro = 1.3; this.grupo.add(b.raiz, e.grupo); b.raiz.visible = true;
      const k: Casa = { dono: m.id, quem: m.tipo, pet: pet.tipo, nome: pet.nome, lote, ativo, b, e, em: new THREE.Vector3(), t: Math.random() * 5, ato: null, pulo: 9 }; this.assentar(k); this.casas.push(k);
    }
    // o sofá que a formiga levou fica no quintal do vizinho até alguém ir buscar
    const fora = moradias(c).flatMap((x) => (x.predio.sofa?.area === c.aberta ? [x.predio.sofa] : []));
    fora.forEach((o, i) => { let f = this.sofas[i]; if (!f) { this.sofas.push((f = coisa('sofazinho', this.m.reflexo))); f.scale.setScalar(PALMO * 1.15); this.grupo.add(f); } const q = noLote(indice(o), 'cria'); f.position.set(q.x + 0.12, LOTES[indice(o)].y, q.z - 0.1); f.rotation.y = 0.6; f.visible = true; });
    this.fora = fora.length;
  }
  private sofas: THREE.Mesh[] = []; private fora = 0;
  private assentar(k: Casa): void { const o = noLote(k.lote, k.ativo ? 'pet' : 'cria'); k.em.set(o.x, LOTES[k.lote].y, o.z + (k.ativo ? 0 : 0.06)); k.ato = null; k.t = 0; this.centrar(k, k.em); k.e.comecar([{ tipo: k.quem, escala: NA_CIDADE[k.quem] }]); }
  private centrar(k: Casa, o: { x: number; y: number; z: number }): void { k.e.grupo.position.set(o.x, o.y, o.z); k.e.grupo.updateMatrixWorld(true); }
  parar(): void { for (const k of this.casas) this.largar(k); this.casas = []; }
  /** A graça que está em cena agora, para a câmera ir ver. A `chave` diz se é novidade; bagunça sempre é. */
  cena: { chave: string | null; onde: Ponto; largo: boolean; visto: boolean } | null = null;
  private marcar(lote: number, chave: string | null, largo = false): void { const l = LOTES[lote], o = noLote(lote, 'pet'); this.cena = { chave, onde: { x: (l.x + o.x) / 2, z: o.z }, largo, visto: false }; }
  get ocupados(): boolean { return this.casas.some((k) => k.ato); }
  /** Quem está debaixo do dedo. */
  alvo(px: number, py: number): { dono: number; nome: string; pet: PetId } | null { for (const k of this.casas) { const [x, y] = this.m.naTela(P.copy(k.b.raiz.position).setY(k.b.raiz.position.y + k.b.alto * PALMO * 0.5)); if (Math.hypot(x - px, y - py) < 22) return k; } return null; }
  cutucar(dono: number): void { const k = this.casas.find((x) => x.dono === dono); if (!k) return; k.pulo = 0; this.falar(k, 0.6); }
  private falar(k: Casa, vol: number): void { this.m.dizer(({ cachorro: 'caozinho', gato: 'miau', pato: 'patinho', formiga: 'formiguinha' } as const)[k.pet], { vol: k.pet === 'formiga' ? vol * 2 : vol }); }

  // ---------- cenas ----------
  /** O dono e o preferido dele. Falso quando não dá agora. */
  dueto(dono: number): boolean {
    const k = this.casas.find((x) => x.dono === dono), a = this.elenco.ator(dono), d = k && PREFERIDO[k.quem]?.pet === k.pet ? DUETOS[k.quem] : undefined; if (!k?.ativo || !a || !d || k.ato || !this.elenco.livre(a) || a.anda || a.papo) return false;
    const o = noLote(k.lote, 'frente'), em = new THREE.Vector3(o.x, LOTES[k.lote].y, o.z), de = k.em.clone(); this.centrar(k, em); k.t = 0; k.e.comecar([{ tipo: k.quem, escala: NA_CIDADE[k.quem] }]); a.gira = a.giro = FRENTE; Object.assign(a, { x: o.x, z: o.z });
    const atua: NonNullable<Ator['atua']> = (g) => { d.dono(k.e, g, k.e.t); const [px, , pz] = k.e.ponto(g, 0, 0, 0); a.dx = px * PALMO; a.dz = pz * PALMO; }; a.atua = atua;
    this.marcar(k.lote, `pet|${k.quem}|${k.pet}`);
    k.ato = (_dt, p) => {
      const t = k.e.t, meu = a.atua === atua; if (!meu || t >= d.dura) { if (meu) { a.atua = null; a.dx = a.dz = 0; } this.centrar(k, k.em); return false; }
      d.pet(k.e, p, t, (n, v = 1, tom = 0) => { this.m.dizer(n, { vol: v, tom }); });
      // vem andando de casa até o dono, e volta do mesmo jeito
      const vai = suave(limitar(t / 0.7, 0, 1)) * suave(limitar((d.dura - t) / 0.7, 0, 1)), x0 = (de.x - em.x) / PALMO, z0 = (de.z - em.z) / PALMO; if (vai < 1) { p.x = misturar(x0, p.x, vai); p.z = misturar(z0, p.z, vai); p.anda = t * 24; } return true;
    };
    return true;
  }
  /** Dois pets da caixa se encontram na casa do segundo. */
  encontro(): boolean {
    for (const a of this.casas) for (const b of this.casas) { const n = a !== b && a.ativo && b.ativo && !a.ato && !b.ato ? ENCONTROS[`${a.pet}|${b.pet}`] : undefined; if (!n) continue;
      this.marcar(b.lote, `pet|${a.pet}|${b.pet}`); let pa = novaPoseDoBicho(), t = 0; b.e.comecar([]); const dx = (a.em.x - b.em.x) / PALMO, dz = (a.em.z - b.em.z) / PALMO, s = (x: Parameters<Ensaio['toca']>[0], v = 1, tom = 0): void => { this.m.dizer(x, { vol: v, tom }); };
      b.ato = (_dt, p) => { t = b.e.t; if (t >= n.dura) return false; pa = novaPoseDoBicho(); n.faz(b.e, pa, p, t, s); return true; };
      a.ato = (_dt, p) => { const u = t; if (!b.ato || u >= n.dura - 0.05) return false; const k = suave(limitar(u / 0.9, 0, 1)) * suave(limitar((n.dura - u) / 1.1, 0, 1)); Object.assign(p, pa); p.x = misturar(0, pa.x - dx, k); p.z = misturar(0, pa.z - dz, k); if (k < 1) p.anda = u * 26; return true; };
      return true; }
    return false;
  }
  /** Ele late antes de a Snow entrar, olhando para o lado de onde ela vem. */
  avisar(dono: number, lado: number): void { const k = this.casas.find((x) => x.dono === dono); if (!k) return; let t = 0; k.ato = (dt, p) => { t += dt; if (t > 5) return false; p.giro = 1.1 * lado; p.rabo = 0.2; p.y = 0.12 * Math.abs(Math.sin(t * 6)); p.cabX = -0.3; if (Math.floor(t / 0.62) !== Math.floor((t - dt) / 0.62)) this.falar(k, 0.9); return true; }; }
  /** A bagunça do dia. `aoFim` corre quando a cena termina. */
  aprontar(x: Travessura, aoFim: () => void = () => {}): boolean {
    const k = this.casas.find((q) => q.dono === x.dono), a = this.elenco.ator(x.dono); if (!k) { aoFim(); return false; }
    this.marcar(k.lote, null, x.pet === 'formiga');
    let t = 0; k.e.comecar([{ tipo: k.quem, escala: NA_CIDADE[k.quem] }]); const casa = noLote(k.lote, 'casa'), rel = (o: Ponto): readonly [number, number] => [(o.x - k.em.x) / PALMO, (o.z - k.em.z) / PALMO], [hx, hz] = rel(casa), porta = hz + 1.35, { e } = k, fim = (): false => { aoFim(); return false; }, em = (s: number, dt: number) => t - dt < s && t >= s;
    if (x.pet === 'cachorro') k.ato = (dt, p) => { // abre o portão, senta do lado e abana o rabo para quem chegar
      t += dt; const [rx, rz] = rel({ x: LOTES[k.lote].x - LOTES[k.lote].lado * 0.9, z: LOTES[k.lote].z + 0.5 }), u = suave(t / 1), w = suave((t - 7) / 1); p.x = rx * (u - w); p.z = rz * (u - w); p.anda = t < 1 || (t > 7 && t < 8) ? t * 26 : 0; p.rabo = 1.1 * Math.sin(t * 19); if (t > 1) { p.giro = 0.4; p.y = 0.1 * Math.abs(Math.sin(t * 6)); e.poe('porta', rx - 0.35, 0, rz + 0.2, { tam: 0.8, giro: -1.5 * suave((t - 1.1) / 0.4) }); } if (em(1.1, dt)) this.m.dizer('portinha', { vol: 0.8 }); if (em(2.2, dt)) this.falar(k, 0.7); return t < 8 || fim(); };
    else if (x.pet === 'gato') k.ato = (dt, p) => { // em cima da prateleira, sem tirar os olhos de você
      t += dt; const u = suave(t / 0.8), w = suave((t - 6.6) / 0.8), k1 = u * (1 - w), mao = (i: number) => j(t, i, i + 0.35, 0.08), y = 0.85; const px = hx * 0.5 - 0.1, pz = porta; e.poe('laje', px, 0, pz, { tam: k1 * 0.95, tz: 0.4 }); e.poe('caixote', px - 0.05, 0.08 * k1, pz, { tam: k1 }); p.x = px * k1 - 0.2 * k1; p.z = pz * k1; p.y = 0.6 * k1; p.anda = u < 1 || (w > 0 && w < 1) ? t * 22 : 0; const empurra = Math.max(mao(2.2), mao(3), mao(3.8)); p.cabZ = 0.25 * empurra; p.rola = -0.18 * empurra; p.rabo = 0.3 * Math.sin(t * 2.2);
      const passo = [2.4, 3.2, 4].filter((q) => t > q).length, cai = limitar((t - 4) / 0.4, 0, 1); if (t > 0.8 && t < 6.6) e.poe('abajur', px + 0.18 + 0.07 * passo + 0.35 * cai, y * 0.68 * (1 - cai * cai), pz + 0.1 * cai, { tam: 0.55, rz: -1.55 * cai }); for (const q of [2.3, 3.1]) if (em(q, dt)) this.m.dizer('servo', { vol: 0.25 }); if (em(4.4, dt)) { this.m.dizer('quebrou', { vol: 0.6 }); e.poeira(px + 0.7, 0.1, pz, 0.3); if (a) this.elenco.assustar(a, 0.2); } if (em(5, dt)) this.falar(k, 0.6); return t < 7.4 || fim(); };
    else if (x.pet === 'pato') { // a sala vira lago; o dono atravessa num barquinho, e o pato cobra passagem
      const livre = !!a && this.elenco.livre(a) && !a.anda && !a.papo, o = noLote(k.lote, 'frente'), [dx, dz] = rel(o); if (livre) { a!.gira = a!.giro = FRENTE; Object.assign(a!, { x: o.x, z: o.z }); a!.atua = (g) => { const v = suave((t - 1.6) / 4.6); g.p.y = 0.34 * suave((t - 1) / 0.4) * suave((8.6 - t) / 0.4) + 0.03 * Math.sin(t * 5); g.p.giro = 0.5; g.p.abaixa = 0.45; g.p.rola = 0.06 * Math.sin(t * 3); g.p.x = 0; a!.dx = LOTES[k.lote].lado * 0.62 * v; g.p.z = -a!.dx / NA_CIDADE[k.quem]; } }
      k.ato = (dt, p) => { t += dt; const cheio = suave(t / 1.1) * suave((9 - t) / 0.8), v = suave((t - 1.6) / 4.6), bx = dx + (LOTES[k.lote].lado * 0.62 * v) / PALMO; e.poe('agua', dx + 0.5 * LOTES[k.lote].lado, 0.01, dz + 0.1, { tam: 1.9 * cheio, ty: 0.5, tx: 1.15 }); if (livre && t > 1) e.poe('barquinho', bx, 0.06 + 0.03 * Math.sin(t * 5), dz + 0.12, { tam: 1.35 * suave((t - 0.9) / 0.4) * suave((8.8 - t) / 0.4), rz: 0.05 * Math.sin(t * 3) }); p.x = bx + 0.95; p.z = dz + 0.55; p.y = 0.08 + 0.03 * Math.sin(t * 4); p.giro = -1.1; p.cabX = 0.25 * j(t, 5.8, 7.4, 0.15) * Math.sin(t * 7); if (em(0.05, dt)) this.m.dizer('enxurrada', { vol: 0.8 }); if (em(6, dt)) this.falar(k, 0.8); if (em(7.2, dt)) this.m.dizer('moeda', { vol: 0.6 }); if (t < 9) return true; if (livre && a) { a.atua = null; a.dx = a.dz = 0; } return fim(); };
    } else { // o sofá inteiro nas costas dela, com o morador sentado
      const livre = !!a && this.elenco.livre(a) && !a.anda && !a.papo, de = noLote(k.lote, 'frente'), v = x.para ? noLote(indice(x.para), 'frente') : de, [ax, az] = rel(de), [bx, bz] = rel(v), meio: readonly [number, number] = [(ax + bx) / 2, Math.max(az, bz) + 0.5], onde = { x: ax, z: az }; if (livre) { a!.gira = a!.giro = FRENTE; Object.assign(a!, { x: de.x, z: de.z }); a!.atua = (g) => { const r = NA_CIDADE[k.quem]; g.p.y = (0.62 * PALMO) / r * suave(t / 0.5); g.p.abaixa = 0.8; g.p.p1x = g.p.p2x = 0.25; a!.dx = (onde.x - ax) * PALMO; a!.dz = (onde.z - az) * PALMO; g.p.x = a!.dz / r; g.p.z = -a!.dx / r; g.p.cabY = 0.6 * Math.sin(t * 1.3); g.cara = t < 2 ? 'susto' : 'orgulho'; }; }
      k.ato = (dt, p) => { t += dt; const u = suave((t - 0.6) / 5.6), w = 1 - u; onde.x = w * w * ax + 2 * u * w * meio[0] + u * u * bx; onde.z = w * w * az + 2 * u * w * meio[1] + u * u * bz; p.x = onde.x; p.z = onde.z; p.giro = Math.atan2(bx - ax, bz - az); p.anda = t < 6.2 ? t * 40 : 0; if (t < 8.4) e.poe('sofazinho', onde.x, 0.26 + 0.03 * Math.sin(t * 22), onde.z - 0.08, { tam: 1.05, rz: 0.03 * Math.sin(t * 11) }); if (em(0.6, dt) || em(2.6, dt) || em(4.6, dt)) this.m.dizer('arrasta', { vol: 0.6 }); if (t > 7) { const q = suave((t - 7) / 1.4); p.x = misturar(bx, 0, q); p.z = misturar(bz, 0, q); p.anda = t * 40; } if (t < 8.4) return true; if (livre && a) { a.atua = null; a.x += a.dx ?? 0; a.z += a.dz ?? 0; a.dx = a.dz = 0; this.elenco.paraCasa(a, 'bravo'); } return fim(); };
    }
    return true;
  }
  /** O sofá que está na casa de outro continua lá, no quintal alheio, até alguém tocar. */
  avancar(dt: number, anda: boolean, c: Cidade | null): void {
    if (this.cena && !this.ocupados) this.cena = null;
    // enquanto ela carrega o sofá, ele ainda não chegou
    const leva = this.casas.some((k) => k.pet === 'formiga' && k.ato && this.cena?.chave === null); this.sofas.forEach((f, i) => { f.visible = i < this.fora && !leva; });
    if (anda && c && (this.vez -= dt) < 0) { this.vez = 24 + 22 * Math.random(); if (!this.ocupados && !(Math.random() < 0.4 && this.encontro())) { const l = this.casas.filter((k) => k.ativo && PREFERIDO[k.quem]?.pet === k.pet); if (l.length) this.dueto(sorte(l).dono); } }
    for (const k of this.casas) {
      const { e } = k; e.abrirQuadro(dt); k.pulo += dt; const p = novaPoseDoBicho();
      if (k.ato) { if (!k.ato(dt, p)) { k.ato = null; k.t = 0; e.comecar([{ tipo: k.quem, escala: NA_CIDADE[k.quem] }]); } }
      else if (!k.ativo) { p.amassa = 0.8 + 0.03 * Math.sin(e.t * 2); p.cabX = 0.35; p.giro = 0.3; e.poe('maleta', 0.6, 0, 0, { tam: 0.55 }); }
      else { const r = ROTINA[k.pet]; if (e.t >= r.dura) e.comecar([]); r.faz(e, p, e.t, (n, v = 1, tom = 0) => { if (Math.random() < 0.7) this.m.dizer(n, { vol: v * 0.45, tom }); }); }
      const q = k.pulo < 0.7 ? Math.exp(-k.pulo * 5) : 0; p.y += 0.5 * q * Math.abs(Math.sin(k.pulo * 12)); p.amassa *= 1 - 0.2 * q * Math.cos(k.pulo * 22);
      k.b.posar(P.copy(e.grupo.position), PALMO, p);
    }
  }
  fechar(): void { for (const k of this.casas) k.e.fecharQuadro(); }
  /** O que dizer quando o dedo encosta nele. */
  static recado(k: { nome: string; pet: PetId }): string { const p = PETS[k.pet]; return `${k.nome}: ${p.frase}`; }
}
