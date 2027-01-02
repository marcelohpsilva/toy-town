// A visita da Snow. Ela é um gigante aqui: entra pela calçada, faz uma ou duas artes e quer levar alguma coisa. Com escudo, os soldados atiram e ela foge. Sem ele, os moradores tentam, e não conseguem.
// As regras escrevem o roteiro antes de ela entrar; esta cena mostra, e o roubo só vale no instante em que acontece. Ninguém machuca a Snow: ela sai molhada, tonta ou distraída, com cara de que ganhou.
import * as THREE from 'three';
import { PASSADA } from '../../bonecos/snow/modelo';
import { TAU, limitar, misturar, pulso, suave } from '../../nucleo/matematica';
import { malha, verniz } from '../../nucleo/pecas';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import { Roupa, type Corpo } from '../../bonecos/roupas';
import type { Soldado } from '../../regras/cidade';
import { ARMAS, relacao, type ArmaId } from '../../regras/conteudo';
import type { Arte, Roubo, Tiro, Visita } from '../../regras/snow';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio } from '../teatro/ensaio';
import { ARREMESSO, DEFESA, defende, naBoca, type Defesa } from '../teatro/rua';
import { formaDe } from '../teatro/coisas';
import type { Ator, Elenco } from './moradores';
import { CORES_DE_SUCATA, ENTULHO, pecinha } from './pecinhas';
import { LOTES, MONTE_EM, SENTINELAS, chaoEm, frente, indice, noLote, type Ponto } from './planta';

const ESCALA = 0.72, VELOCIDADE = 2.3, LONGE = 4.1, Z = 2.9, PALMO = 0.375, FRENTE = -Math.PI / 2, ALTO = 0.5 * ESCALA;
/** Meio segundo para mirar, e o voo. Depois: quando ela vai buscar, quando os dois atiram juntos e quando acaba. Com a chegada e a saída, dá uns 7 segundos. */
const SAI = 0.45, VOA = 0.4, BATE = SAI + VOA, BRINCA = { joga: 1.55, pega: 2.55, larga: 3.25, longe: 3.6, juntos: 4.0, fim: 5.25 };
/** De onde cada um atira, medido para o lado de onde ela veio: ficam na faixa, de frente para ela, e a cena se vê de perfil. */
const TRINCHEIRA = [{ x: 0.02, z: 2.72 }, { x: -0.72, z: 3.0 }] as const, ELA = 1.08;
interface Quadro { anim: 'correr' | 'latir' | 'roubo' | 'resgate' | null; tempo: number; rola: number; salta: number; treme?: number; olha?: number; /** Peito no chão e rabo no ar: o convite dela para brincar. */ curva?: number }
const malhaDe = (n: 'missil' | 'bolaDeTenis' | 'bexiga'): THREE.BufferGeometry => formaDe(n).clone();
const P = new THREE.Vector3(), D = new THREE.Vector3(), sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
type Passo = { que: 'corre'; por: Ponto[]; pressa: number } | { que: 'age'; arte: Arte; onde: Ponto; olha: number } | { que: 'rouba'; alvo: NonNullable<Visita['alvo']>; olha: number } | { que: 'brinca'; tiros: Tiro[] } | { que: 'chama'; tiros: Tiro[] } | { que: 'sai'; como: 'corre' | 're' | 'boia' };
export interface AoVivo {
  rouba: (a: NonNullable<Visita['alvo']>) => Roubo | null; vai: () => void; soldado: (id: number) => Soldado | undefined;
  /** A casa balança, a cerca deita e a sujeira voa. */
  sacode: (lote: number) => void; derruba: (lote: number) => void; lixo: (de: THREE.Vector3) => void; recado: (texto: string) => void;
}
interface Praca { b: Corpo; roupa: Roupa; em: Ponto; quem: number; t: number; arma: ArmaId; atira: number; sorte: 'normal' | 'boia' | 'molhou' | 'medalha' | 'vazio'; mostra: boolean; /** De onde veio, e em quanto tempo. */ de: Ponto; chega: number; /** Depois da brincadeira: um acena, o outro percebe que a bolinha era dele. */ fim: 'acena' | 'percebe' | null; u: number }

export class VisitaDaSnow {
  passando = false;
  readonly grupo = new THREE.Group();
  private t = 0; private u = 0; private x = 0; private z = Z; private y = 0; private giro = 0; private galopou = 0; private lado: 1 | -1 = -1;
  private passos: Passo[] = []; private fez = false; private roteiro_: Visita | null = null;
  private refem: Ator | null = null; private boca = new THREE.Vector3(); private medo: { a: Ator; como: Defesa; t: number }[] = [];
  /** O que ela tem na boca, e o que os tiros deixaram nela. */
  private carga: THREE.Mesh | null = null; private molhada = 0; private boia = 0; private zonza = 0; private latiu = 9;
  private curva = 0; private pracas: Praca[] = [];
  private e: Ensaio; private voam: { que: 'bolaDePapel' | 'bolinha' | 'bolaDeTenis' | 'bolhaDeSabao' | 'bexiga' | 'missil'; de: THREE.Vector3; para: THREE.Vector3 | null; t: number; dura: number; casa?: number; em?: Ator }[] = [];
  constructor(private readonly m: Mundo, private readonly elenco: Elenco, private readonly vivo: AoVivo) {
    this.e = new Ensaio(m.reflexo, { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.5, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.5 }); }, sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f, cor), tremer: () => {}, luz: () => {} }, PALMO);
    this.e.letreiro = 1.4; this.grupo.add(this.e.grupo);
  }
  /** Os soldados da caixa estão na cena: o posto fica vazio enquanto isso. */
  /** A brincadeira cabe numa vista mais de perto, na frente do portão. */
  get dePerto(): boolean { const p = this.passos[0]?.que; return this.passando && this.pracas.some((q) => q.mostra && q.sorte !== 'vazio') && (p === 'brinca' || p === 'chama' || p === 'corre' || p === 'sai'); }
  get comTropa(): boolean { return this.passando && this.pracas.some((p) => p.mostra); }
  get comRefem(): boolean { return !!this.refem; }
  /** O que ela vai fazer agora e depois, para os testes. */
  get roteiro(): string[] { return this.passos.map((p) => (p.que === 'age' ? p.arte.que : p.que)); }
  get onde(): Ponto { return { x: this.x, z: this.z }; }

  comecar(v: Visita): boolean {
    const b = this.m.snow;
    if (this.passando || !b.pronta) return false;
    this.passando = true; this.t = this.u = this.galopou = this.molhada = this.boia = this.zonza = 0; this.latiu = 9; this.lado = this.lado > 0 ? -1 : 1; this.x = -LONGE * this.lado; this.z = Z; this.y = 0; this.giro = this.lado > 0 ? 0 : Math.PI; this.fez = false; this.roteiro_ = v; this.voam = [];
    b.raiz.rotation.order = 'YXZ'; b.raiz.scale.setScalar(ESCALA); b.raiz.visible = true;
    this.passos = []; let de: Ponto = { x: this.x, z: Z };
    const ate = (o: Ponto) => { this.passos.push({ que: 'corre', por: this.rota(de, o), pressa: 1 }); de = o; };
    for (const a of v.artes) { const o = this.lugar(a); ate(o); this.passos.push({ que: 'age', arte: a, onde: o, olha: o.olha }); }
    if (v.tiros.length) {
      const l = v.tiros.slice(0, 2);
      if (!v.correndo) this.convocar(l, false);
      ate({ x: -ELA * this.lado, z: Z }); if (v.correndo) this.passos.push({ que: 'chama', tiros: l }); this.passos.push({ que: 'brinca', tiros: l });
    } else if (v.alvo) { const o = v.alvo.que === 'sucata' ? this.lugar({ que: 'lixo' }) : this.lugar({ que: 'late', onde: v.alvo.onde! }); ate(o); this.passos.push({ que: 'rouba', alvo: v.alvo, olha: o.olha }); }
    this.passos.push({ que: 'sai', como: 'corre' });
    // há guarda, mas acabou a munição: os dois mostram as mãos
    if (v.maosVazias.length && !v.tiros.length) { this.convocar(v.maosVazias.slice(0, 2).map((soldado) => ({ soldado, arma: 'tenis', errado: false })), false); for (const q of this.pracas) if (q.mostra) q.sorte = 'vazio'; this.vivo.recado('Sem munição: recarregue o escudo no quartel.'); }
    this.e.comecar([{ tipo: 'robo', escala: NA_CIDADE.robo }]); this.elenco.recolherse(); if (!v.tiros.length) this.assustar();
    return true;
  }
  /** Apito, e os dois correm em direções opostas até a entrada. `deLonge`: vêm pela rua, de outra caixa. */
  private convocar(l: readonly Tiro[], deLonge: boolean): void {
    for (const p of this.pracas) { p.mostra = false; p.b.raiz.visible = false; }
    l.forEach((t, i) => {
      const q = this.vivo.soldado(t.soldado); let p = this.pracas[i]; const s = (i ? 1 : -1) * this.lado, em = { x: -this.lado * TRINCHEIRA[i].x, z: TRINCHEIRA[i].z };
      if (!p) { const b = fazerCorpo('soldado', this.m.reflexo, true); b.escala = NA_CIDADE.soldado * 0.86; this.grupo.add(b.raiz); p = { b, roupa: new Roupa(b, 'soldado'), em, quem: 0, t: 0, arma: 'tenis', atira: -1, sorte: 'normal', mostra: false, de: em, chega: 1, fim: null, u: 0 }; this.pracas.push(p); }
      if (q) p.roupa.vestir(q);
      Object.assign(p, { quem: t.soldado, t: -0.12 * i, arma: t.arma, atira: -1, sorte: 'normal', mostra: true, fim: null, u: 0, em, de: deLonge ? { x: (LONGE + 0.3) * this.lado, z: Z + (i ? 0.16 : -0.2) } : SENTINELAS[s > 0 ? 0 : 1], chega: deLonge ? 1.35 : 1.15 }); p.b.reiniciar(); p.b.raiz.visible = true;
    });
    this.m.dizer('apito', { vol: 0.7 }); this.m.dizer('apito', { vol: 0.5, tom: -3 }, 0.22);
  }
  /** De onde ela faz a arte: ao pé do monte, no meio da rua ou por fora da faixa. */
  private lugar(a: Arte): Ponto & { olha: number } {
    // longe do centro não há monte grande: ela cava a entrada da caixa
    if (a.que === 'lixo') return frente.patio ? { x: MONTE_EM.x + 0.95, z: Z - 0.1, olha: Math.PI * 0.8 } : { x: 0.1, z: Z - 0.15, olha: Math.PI * 0.6 };
    // as casas da frente ela alcança da rua; as de trás, por cima do muro
    const l = LOTES[indice(a.onde)]; return l.z > 1 ? { x: l.x > 0 ? -0.12 : 0.12, z: l.z + 0.3, olha: l.x > 0 ? 0.25 : Math.PI - 0.25 } : { x: 3.2 * l.lado, z: l.z + 0.15, olha: l.lado > 0 ? Math.PI : 0 };
  }
  /** Por onde um gigante passa sem pisar em ninguém: a calçada, o meio da rua e a grama de fora. */
  private rota(de: Ponto, para: Ponto): Ponto[] {
    const fora = (p: Ponto) => Math.abs(p.x) > 3.1, l: Ponto[] = [], entra = (p: Ponto, volta: Ponto[]) => { if (fora(p)) volta.push({ x: p.x, z: Z }); else if (p.z < 2.6) volta.push({ x: 0, z: 2.9 }, { x: 0, z: Z - 0.2 }); };
    const ida: Ponto[] = []; if (de.z < 3.8) entra(de, ida); l.push(...ida);
    const chega: Ponto[] = []; if (para.z < 3.8) entra(para, chega); l.push(...chega.reverse(), para);
    return l;
  }
  /** Cada morador perto da confusão se defende do jeito dele. */
  private assustar(): void {
    const g = this.elenco.gente.filter((a) => this.elenco.livre(a)), v = this.roteiro_!, casas = [...v.artes.flatMap((a) => (a.que === 'lixo' ? [] : [indice(a.onde)])), ...(v.alvo?.onde ? [indice(v.alvo.onde)] : [])], quem = v.alvo?.que === 'morador' ? v.alvo.quem : null;
    const perto = (a: Ator) => Math.min(...(casas.length ? casas : [0, 1]).map((i) => Math.hypot(LOTES[i].x - a.x, LOTES[i].z - a.z)));
    this.medo = g.filter((a) => perto(a) < 2.4 && (a.quem.id !== quem || a.tipo === 'robo' || a.tipo === 'urso')).sort((a, b) => perto(a) - perto(b)).slice(0, 5).map((a) => ({ a, como: DEFESA[a.tipo], t: -0.6 - 0.5 * Math.random() }));
    for (const x of this.medo) {
      if (x.como === 'esconde') { const h = g.filter((o) => o !== x.a && relacao(x.a.tipo, o.tipo) > 0 && Math.hypot(o.x - x.a.x, o.z - x.a.z) < 2.6)[0]; if (h) { this.elenco.postar(x.a, { x: h.x - 0.03, z: h.z - 0.22, giro: FRENTE }, null, 'normal'); this.elenco.assustar(h, 0.4); } else x.como = 'papel'; }
      if (x.como === 'foge') { const l = noLote(x.a.vaga, 'placa'); this.elenco.postar(x.a, { x: l.x, z: l.z + 0.05, giro: FRENTE }, null, 'normal'); }
    }
  }
  /** Um toque só arranca um latido. Quem defende é o quartel. */
  tocar(): boolean { if (!this.passando) return false; this.m.snow.cutucar(); this.latiu = 0; this.m.dizer('latido', { vol: 0.9 }); return true; }
  parar(): void {
    const b = this.m.snow;
    this.largarCarga(); if (this.refem) { this.elenco.sumir(this.refem); this.refem = null; }
    for (const p of this.pracas) { p.mostra = false; p.b.raiz.visible = false; }
    this.acalmar(); this.e.limpar(); this.voam = [];
    this.passando = false; b.raiz.visible = false; b.raiz.scale.setScalar(1); b.raiz.userData.giro = 0; b.raiz.position.set(0, 0, 0); b.raiz.rotation.set(0, 0, 0);
  }
  private acalmar(): void {
    for (const { a, como } of this.medo) { if (!this.elenco.gente.includes(a)) continue; if (a.boca) continue; a.atua = null; if (a.posto) this.elenco.postar(a, null, null, 'bravo'); else if (como === 'morto') { const { e } = this; let t = 9; a.atua = (g, dt) => { t += dt; defende(e, g, a.tipo, 'morto', t, 1); if (t > 20) a.atua = null; }; } }
    this.medo = [];
  }

  avancar(dt: number): void {
    if (!this.passando) return;
    const { snow: b, palco } = this.m, passo = this.passos[0]; this.t += dt; this.e.abrirQuadro(dt);
    let anim: 'correr' | 'resgate' | 'latir' | 'roubo' = 'correr', tempo = this.t, rola = 0, salta = 0, treme = 0, curva = 0;
    this.latiu += dt; const late = this.latiu < 0.7;
    if (passo && !late) {
      this.u += dt;
      if (passo.que === 'corre') { if (this.correr(dt, passo.por, passo.pressa)) this.proximo(); }
      else if (passo.que === 'sai') { if ((this.fora || this.boia > 3.4) && !this.pracas.some((q) => q.mostra && q.fim && q.u < 1.9)) { this.vivo.vai(); this.parar(); return; } if (passo.como === 'boia') { this.boia += dt * (0.5 + 0.5 * this.boia); this.x += this.lado * dt * 0.9; anim = 'resgate'; tempo = 1 + (this.u % 1.2); } else { this.correr(dt, this.saida, passo.como === 're' ? 0.9 : 1.35, passo.como === 're'); } }
      else {
        const r = passo.que === 'age' ? this.agir(passo) : passo.que === 'rouba' ? this.levar(passo) : passo.que === 'chama' ? this.chamar(passo) : this.brincar(passo, dt); if (r.anim) { anim = r.anim; tempo = r.tempo; } rola = r.rola; salta = r.salta; treme = r.treme ?? 0; curva = r.curva ?? 0;
        const olha = passo.que === 'brinca' || passo.que === 'chama' ? r.olha ?? Math.PI / 2 : passo.olha; this.giro += Math.atan2(Math.sin(olha - this.giro), Math.cos(olha - this.giro)) * (1 - Math.exp(-dt * 9));
      }
    } else if (late) { anim = 'latir'; tempo = this.latiu; }
    // o chão muda de altura, e o monte ela pula
    const chao = chaoEm({ x: this.x, z: this.z }), monte = !frente.patio ? 0 : limitar(1 - Math.hypot(this.x - MONTE_EM.x, (this.z - MONTE_EM.z) * 1.35) / 1.15, 0, 1);
    this.y += (chao - this.y) * (1 - Math.exp(-dt * 10));
    const pula = (passo?.que === 'age' ? 0.3 : 0.85) * suave(monte * 1.25) + salta + (this.boia ? 0.25 * this.boia + 0.22 * this.boia ** 2 : 0);
    b.raiz.userData.giro = this.giro; b.raiz.position.set(this.x, this.y + pula, this.z); b.raiz.rotation.x = 0; this.curva += (curva - this.curva) * (1 - Math.exp(-dt * 12)); b.raiz.rotation.z = -0.3 * this.curva;
    b.atualizar(dt, { anim, t: tempo, camera: palco.camera.position });
    if (rola) { const c = Math.cos(rola), s = Math.sin(rola), h = misturar(ALTO, 0.24, 0.5 - 0.5 * c); b.raiz.rotation.x = rola; b.raiz.position.set(this.x - Math.sin(this.giro) * ALTO * s, this.y + h - ALTO * c, this.z - Math.cos(this.giro) * ALTO * s); }
    if (treme) b.raiz.rotation.x = 0.3 * treme * Math.sin(this.t * 46);
    // encharcada, a poodle é metade pelo e metade surpresa
    const seca = 1 - 0.3 * this.molhada; b.raiz.scale.set(ESCALA * misturar(1, 0.96, this.molhada), ESCALA * misturar(1, 0.95, this.molhada), ESCALA * seca); if (this.molhada > 0.3 && Math.random() < dt * 14) this.m.sopros.soltar('gota', P.set(this.x + 0.5 * (Math.random() - 0.5), this.y + 0.5, this.z + 0.1), D.set(0, -0.4, 0.3), 0.7);
    if (this.boia) this.e.poe('bolhaDeSabao', this.x / PALMO, (this.y + pula + 0.42) / PALMO, this.z / PALMO, { tam: 9.2, rz: 0.1 * Math.sin(this.t * 3) });
    if (this.zonza > 0) { this.zonza -= dt; for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; this.e.poe('coracao', (this.x + Math.cos(this.giro) * 0.35 + 0.22 * Math.cos(a)) / PALMO, (this.y + pula + 0.95) / PALMO, (this.z - Math.sin(this.giro) * 0.35 + 0.22 * Math.sin(a)) / PALMO, { tam: 0.4, giro: a }); } }
    for (const k of b.mordida.children) if (k !== this.carga) k.visible = false;
    if (this.refem) { b.raiz.updateMatrixWorld(true); b.mordida.getWorldPosition(this.boca); if (Math.floor(this.t / 1.3) !== Math.floor((this.t - dt) / 1.3)) this.elenco.dizer(this.refem, sorte(VOZES[this.refem.tipo][this.refem.tipo === 'urso' ? 'fala' : this.refem.tipo === 'palhaco' ? 'feliz' : 'susto']), 0.6); }
    const galope = Math.floor(this.t / (TAU / PASSADA / 2));
    if (galope !== this.galopou && anim === 'correr' && pula < 0.1) { this.galopou = galope; this.m.dizer('patinha', { vol: 0.45, tom: galope % 2 ? -3 : 0 }); }
    this.defender(dt); this.formar(dt); this.voar(dt); this.e.fecharQuadro();
  }
  private saida: Ponto[] = [];
  private proximo(como?: 'corre' | 're' | 'boia'): void {
    this.passos.shift(); this.u = 0; this.fez = false; const p = this.passos[0];
    if (p?.que === 'sai') { if (como) p.como = como; const l = this.x > 0 ? 1 : -1; this.lado = l; this.saida = this.rota({ x: this.x, z: this.z }, { x: (LONGE + 0.6) * l, z: Z }); }
  }
  /** Corre pelos pontos da rota. Verdadeiro quando chega. */
  private correr(dt: number, por: Ponto[], pressa: number, re = false): boolean {
    if (!por.length) { if (this.passos[0]?.que === 'sai') this.saida = [{ x: (LONGE + 0.6) * (this.x > 0 ? 1 : -1), z: Z }]; return true; }
    const o = por[0], dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz), anda = VELOCIDADE * pressa * dt, quer = Math.atan2(-dz, dx) + (re ? Math.PI : 0);
    if (d > 0.05) this.giro += Math.atan2(Math.sin(quer - this.giro), Math.cos(quer - this.giro)) * (1 - Math.exp(-dt * 11));
    if (d <= anda) { this.x = o.x; this.z = o.z; por.shift(); return !por.length; }
    this.x += (dx / d) * anda; this.z += (dz / d) * anda; return false;
  }
  /** Uma arte: prepara, acontece e comemora. */
  private agir(p: Extract<Passo, { que: 'age' }>): Quadro {
    const { u, m } = this, { arte } = p, lote = arte.que === 'lixo' ? -1 : indice(arte.onde), r: Quadro = { anim: null, tempo: 0, rola: 0, salta: 0 }, dura = { lixo: 2.8, cerca: 2.2, rola: 3.2, late: 2.6 }[arte.que];
    const faz = (quando: number, f: () => void) => { if (this.fez || u < quando) return; this.fez = true; f(); };
    if (arte.que === 'lixo') this.cavar(u, r, () => faz(1.1, () => m.dizer('poeirada', { vol: 0.8 })));
    else if (arte.que === 'cerca') { r.salta = 0.3 * pulso(u, 0.75, 0.18); faz(0.85, () => { m.dizer('toco', { vol: 0.8 }); m.palco.tremer(0.7); this.vivo.derruba(lote); this.vivo.sacode(lote); this.poeira(lote); }); r.anim = u > 1.2 ? 'latir' : null; r.tempo = u - 1.2; }
    else if (arte.que === 'rola') { r.rola = u < 2.7 ? -TAU * 2 * suave(limitar(u / 2.7, 0, 1)) : 0; if (Math.floor(u / 0.4) !== Math.floor((u - 0.017) / 0.4) && u < 2.7) { this.poeira(lote); m.dizer('fumf', { vol: 0.5 }); } faz(1.4, () => this.vivo.sacode(lote)); }
    else { r.anim = 'latir'; r.tempo = u; for (const k of [0.35, 0.95, 1.55]) if (u >= k && u - 0.017 < k) { m.dizer('latido', { vol: 0.9, tom: Math.round(2 * Math.random()) }); this.vivo.sacode(lote); const a = this.elenco.gente.find((x) => x.papel === 'mora' && x.vaga === lote); if (a && !a.atua && !a.posto) this.elenco.pular(a, 0, 1.1); } }
    if (u > dura && this.passos[0] === p) this.proximo();
    return r;
  }
  /** Cava com vontade: sai sucata para todo lado. */
  private cavar(u: number, r: Quadro, faz: () => void): void { r.anim = 'latir'; r.tempo = 0.1 + (u % 0.3) * 0.2; r.salta = 0.06 * Math.abs(Math.sin(u * 15)); if (Math.floor(u / 0.16) !== Math.floor((u - 0.017) / 0.16) && u < 2.3) { this.vivo.lixo(frente.patio ? P.set(MONTE_EM.x + 0.3, 0.45, MONTE_EM.z + 0.1) : P.set(this.x, 0.2, this.z - 0.3)); if (Math.random() < 0.5) this.m.dizer('cavar', { vol: 0.5, tom: Math.round(4 * Math.random()) }); } faz(); }
  /** O roubo: sucata do monte, o imposto da porta ou alguém pela roupa. Vale quando a boca fecha. */
  private levar(p: Extract<Passo, { que: 'rouba' }>): Quadro {
    const { u, m } = this, { alvo } = p, r: Quadro = { anim: null, tempo: 0, rola: 0, salta: 0 };
    if (alvo.que === 'sucata') this.cavar(u, r, () => {}); else r.salta = -0.05 * pulso(u, 0.5, 0.3);
    if (!this.fez && u > (alvo.que === 'sucata' ? 1.5 : 0.9)) {
      this.fez = true; const a = alvo.quem === null ? undefined : this.elenco.ator(alvo.quem), x = this.vivo.rouba(alvo); m.dizer('nhac', { vol: 0.9 });
      if (alvo.que === 'morador' && x && a) { this.medo = this.medo.filter((q) => q.a !== a); a.posto = a.naPose = null; m.snow.raiz.updateMatrixWorld(true); m.snow.mordida.getWorldPosition(this.boca); this.refem = a; this.elenco.naBocaDela(a, this.boca, (g) => { naBoca(this.miudo(a), g, a.tipo); }); this.elenco.dizer(a, sorte(VOZES[a.tipo].susto), 0.9, 0.1); }
      else if (x) this.morder(pecinha(alvo.que === 'sucata' ? sorte(ENTULHO) : 'tampinha', alvo.que === 'sucata' ? sorte(CORES_DE_SUCATA) : '#3aa0e8'), alvo.que === 'sucata' ? 2.2 : 1.6);
      if (alvo.onde) this.vivo.sacode(indice(alvo.onde));
    }
    if (u > (alvo.que === 'sucata' ? 2.4 : 1.6)) this.proximo();
    return r;
  }
  private morder(g: THREE.BufferGeometry, tam: number): void { this.largarCarga(); this.carga = malha(g, verniz(this.m.reflexo)); this.carga.position.set(0.06, -0.04, 0); this.carga.rotation.set(0.3, Math.PI / 2, 0); this.carga.scale.setScalar(tam); this.m.snow.mordida.add(this.carga); }
  private largarCarga(): void { if (this.carga) { this.m.snow.mordida.remove(this.carga); this.carga = null; } }

  // ---------- sete segundos com a Snow ----------
  /** Vieram de longe: ela escuta o apito, para tudo e espera abanando o rabo. */
  private chamar(p: Extract<Passo, { que: 'chama' }>): Quadro {
    if (!this.fez) { this.fez = true; this.convocar(p.tiros, true); this.m.dizer('latido', { vol: 0.7, tom: 3 }, 0.5); }
    if (this.u > 1.25) this.proximo(); return { olha: this.lado > 0 ? 0 : Math.PI, anim: 'latir', tempo: 0.1 + 0.05 * Math.sin(this.u * 9), rola: 0, salta: 0, curva: 0.6 };
  }
  /** O focinho, quando ela está de perfil, virada para os soldados. */
  private focinho(): THREE.Vector3 { return new THREE.Vector3(this.x + 0.42 * this.lado, this.y + 0.62, this.z); }
  private gotas(de: THREE.Vector3, n: number, f: number): void { for (let i = 0; i < n; i++) this.m.sopros.soltar('gota', de, D.set(Math.cos((i * TAU) / n), 0.95, Math.sin((i * TAU) / n)), f); }
  /** Um tiro sai. O que dá errado dá errado para quem atirou. */
  private disparar(q: Praca, t: Tiro, para: THREE.Vector3): void {
    const { m } = this, de = new THREE.Vector3(q.em.x - 0.2 * this.lado, 0.62, q.em.z), voa = (que: 'bolaDeTenis' | 'bolhaDeSabao' | 'bexiga' | 'missil', ate = para, dura = VOA) => this.voam.push({ que, de, para: ate, t: 0, dura });
    if (t.errado) this.vivo.recado(ARMAS[t.arma].errado);
    if (t.arma === 'bexiga') { if (t.errado) { m.dizer('bexigada', { vol: 0.8 }); q.sorte = 'molhou'; this.gotas(de, 9, 1.3); } else { m.dizer('fup', { vol: 0.6 }); voa('bexiga'); } }
    else if (t.arma === 'bolha') { m.dizer('plop', { vol: 0.6 }); if (t.errado) q.sorte = 'boia'; else voa('bolhaDeSabao', para, VOA + 0.15); }
    else if (t.arma === 'missil') { m.dizer('foguete', { vol: 0.8 }); if (t.errado) { const o = this.pracas.find((k) => k !== q && k.mostra) ?? q; voa('missil', new THREE.Vector3(o.em.x, 0.8, o.em.z + 0.2)); o.sorte = 'medalha'; } else voa('missil'); }
    else { m.dizer('fup', { vol: 0.6, tom: 4 }); if (t.errado) this.quicar(de); else voa('bolaDeTenis'); }
  }
  /** O que acontece com ela quando o tiro chega. Nada dói: ela acha que ganhou um presente. */
  private acertar(a: ArmaId): void {
    const { m } = this;
    if (a === 'bexiga') { this.molhada = 1; m.dizer('bexigada', { vol: 0.9 }); m.palco.tremer(0.35); this.gotas(this.focinho(), 12, 1.5); }
    else if (a === 'missil') { this.morder(malhaDe('missil'), 0.75); this.carga!.position.set(0.24, 0.05, 0); this.carga!.rotation.set(0, 0, Math.PI); this.zonza = 1.6; m.dizer('tapinha', { vol: 0.9 }); }
    else if (a === 'bolha') m.dizer('bolhaEstoura', { vol: 0.6 }); else m.dizer('latido', { vol: 0.8, tom: 4 });
  }
  /** Primeiro tiro; ela pede mais, busca, devolve no pé do soldado e recua; os dois atiram juntos; ela perde tudo e sai feliz. */
  private brincar(p: Extract<Passo, { que: 'brinca' }>, dt: number): Quadro {
    const { u, m, lado } = this, r: Quadro = { anim: 'latir', tempo: 0.1 + 0.05 * Math.sin(u * 9), rola: 0, salta: 0, treme: 0 }, B = BRINCA, passou = (q: number) => u >= q && u - dt < q, na = (x: number) => x * -lado, q = (t: Tiro | undefined) => this.pracas.find((k) => k.quem === t?.soldado && k.mostra), [ta, tb] = p.tiros, a = q(ta), b = q(tb), arma = ta.arma;
    const frente = lado > 0 ? 0 : Math.PI, costas = Math.PI - frente; r.olha = frente;
    if (!this.fez) { this.fez = true; if (a) a.atira = 0; }
    const vai = (de: number, ate: number, x0: number, x1: number) => misturar(na(x0), na(x1), suave(limitar((u - de) / (ate - de), 0, 1)));
    // 1: o primeiro tiro. Ela para, abana o rabo e se abaixa, pedindo mais
    if (passou(SAI) && a) this.disparar(a, ta, arma === 'tenis' ? new THREE.Vector3(na(0.5), 0.09, Z + 0.1) : this.focinho());
    if (passou(BATE)) this.acertar(arma);
    if (u < B.joga) {
      if (u > BATE && arma === 'bexiga') { if (u < BATE + 0.3) { r.anim = 'resgate'; r.tempo = u - BATE; } else { r.treme = 0.8; if (Math.random() < dt * 60) m.sopros.soltar('gota', P.set(this.x, this.y + 0.6, this.z), D.set(Math.random() - 0.5, 0.8, Math.random() - 0.5), 1.8); } }
      else if (u > BATE && arma === 'missil' && u < BATE + 0.4) { r.anim = 'resgate'; r.tempo = u - BATE; } else { r.curva = 1; r.olha = frente + (arma === 'bolha' ? 0.4 * Math.sin(u * 4) : 0); }
      if (passou(B.joga - 0.3)) m.dizer('latido', { vol: 0.7, tom: 3 });
      return r;
    }
    // 2: alguém joga, ela busca, traz de volta e larga no pé do soldado
    const bola = arma === 'bexiga' ? 'bexiga' : arma === 'missil' ? 'missil' : 'bolaDeTenis', c = b ?? a;
    if (passou(B.joga) && c) { if (this.carga) this.largarCarga(); this.voam.push({ que: arma === 'bolha' ? 'bolhaDeSabao' : bola, de: new THREE.Vector3(c.em.x, 0.7, c.em.z), para: new THREE.Vector3(na(2.75), arma === 'bolha' ? 0.8 : 0.1, Z - 0.05), t: 0, dura: 0.5 }); m.dizer('fup', { vol: 0.5, tom: 3 }); }
    if (u < B.pega) { this.x = vai(B.joga + 0.1, B.pega, ELA, 2.35); r.anim = 'correr'; r.tempo = this.t; r.olha = costas; if (arma === 'bolha') r.salta = 0.25 * pulso(u, B.pega - 0.2, 0.2); return r; }
    if (passou(B.pega)) { m.dizer('nhac', { vol: 0.7 }); if (arma === 'bolha') { this.gotas(this.focinho(), 5, 0.8); m.dizer('bolhaEstoura', { vol: 0.6 }); } else this.morder(malhaDe(bola), 0.7); }
    if (u < B.larga) { this.x = vai(B.pega + 0.05, B.larga, 2.35, 0.82); r.anim = 'correr'; r.tempo = this.t; return r; }
    if (passou(B.larga)) { this.largarCarga(); m.dizer(arma === 'bexiga' ? 'bexigada' : 'toco', { vol: 0.5 }); if (arma === 'bexiga' && a) { this.gotas(new THREE.Vector3(a.em.x - 0.3 * lado, 0.2, a.em.z + 0.1), 8, 1); } else m.dizer('soFeliz', { vol: 0.4 }); }
    // 3: ele joga mais longe, e ela recua
    if (a && u < B.longe && (arma === 'tenis' || arma === 'missil')) this.e.poe(bola, (a.em.x - 0.26 * lado) / PALMO, 0.06 / PALMO, (a.em.z + 0.14) / PALMO, { tam: 0.95 });
    if (passou(B.longe) && a) { this.voam.push({ que: arma === 'bolha' ? 'bolhaDeSabao' : bola, de: new THREE.Vector3(a.em.x, 0.7, a.em.z), para: new THREE.Vector3(na(3.5), 0.1, Z), t: 0, dura: 0.6 }); m.dizer('fup', { vol: 0.5, tom: 5 }); }
    if (u < B.juntos) { this.x = vai(B.longe - 0.1, B.juntos, 0.82, 1.5); r.curva = u < B.longe ? 1 : 0.2; if (u > B.longe - 0.1) { r.anim = 'correr'; r.tempo = -this.t; } return r; }
    // 4: os dois atiram juntos. Ela pula, tenta pegar tudo e perde tudo
    if (passou(B.juntos)) { if (a) a.atira = 0; if (b) b.atira = 0; }
    if (passou(B.juntos + SAI)) { if (a) this.disparar(a, ta, this.focinho()); if (b) this.disparar(b, tb, this.focinho().setY(this.y + 0.9)); }
    if (passou(B.juntos + BATE)) { this.acertar(arma); if (b && !tb.errado && tb.arma !== arma) this.acertar(tb.arma); m.dizer('nhac', { vol: 0.5 }, 0.12); for (const dx of [-0.5, 0.45, 0.1]) this.voam.push({ que: arma === 'bolha' ? 'bolinha' : 'bolaDeTenis', de: this.focinho(), para: new THREE.Vector3(this.x + dx, 0.08, Z + 0.25 * dx), t: -0.1 * Math.abs(dx), dura: 0.5 }); }
    r.salta = 0.34 * Math.abs(Math.sin((u - B.juntos - 0.2) * 5.2)) * limitar((u - B.juntos - 0.2) * 4, 0, 1); r.olha = frente + 0.6 * Math.sin(u * 7); r.tempo = (u * 1.3) % 0.7;
    if (u > B.fim) {
      // 5: sai feliz, com uma bolinha na boca. Um acena; o outro percebe que a bolinha era dele
      if (arma === 'bolha') { m.dizer('plop', { vol: 0.8 }); this.boia = 0.01; } else if (arma !== 'missil') this.morder(malhaDe('bolaDeTenis'), 0.7);
      if (a) { a.fim = b ? 'acena' : 'percebe'; a.u = 0; } if (b) { b.fim = 'percebe'; b.u = 0; }
      m.dizer('soFeliz', { vol: 0.6 }); this.comemorar(); this.proximo(arma === 'bolha' ? 'boia' : arma === 'missil' ? 're' : 'corre');
    }
    return r;
  }
  /** A bola errada quica pelos telhados. Quem dormia não dorme mais. */
  private quicar(de: THREE.Vector3): void {
    const l = [0, 3, 1].map((i) => this.naCasa(i, 1.25)); let a = de; l.forEach((b, i) => { this.voam.push({ que: 'bolaDeTenis', de: a, para: b, t: -0.45 * i, dura: 0.45, casa: [0, 3, 1][i] }); a = b; });
    const u = this.elenco.gente.find((x) => x.tipo === 'urso' && this.elenco.livre(x)) ?? this.elenco.gente.find((x) => this.elenco.livre(x)); if (u) this.voam.push({ que: 'bolaDeTenis', de: a, para: new THREE.Vector3(u.x, chaoEm(u) + 0.7, u.z), t: -1.35, dura: 0.45, em: u });
  }
  private comemorar(): void { const l = this.elenco.gente.filter((a) => this.elenco.livre(a)); l.forEach((a, i) => this.elenco.comemorar(a, 0.2 + 0.12 * i)); }
  /** Os soldados, quadro a quadro. O pé deles é preso na base: correr é pular depressa. */
  private formar(dt: number): void {
    const { e } = this; for (const p of this.pracas) {
      if (!p.mostra) continue; p.t += dt; if (p.atira >= 0) p.atira += dt; if (p.fim) p.u += dt; const k = suave(limitar(p.t / p.chega, 0, 1)), corre = k > 0 && k < 1, boia = p.sorte === 'boia' && p.atira > SAI ? p.atira - SAI : 0, vira = p.de.x < p.em.x ? 0 : Math.PI;
      const y = 0.05 + (corre ? 0.13 * Math.abs(Math.sin(p.t * 15)) : 0) + (boia ? Math.min(2.6, 0.5 * boia) + 0.05 * Math.sin(this.t * 3) : 0);
      p.b.casa.x = misturar(p.de.x, p.em.x, k) + (boia ? 0.12 * Math.sin(boia) : 0); p.b.casa.z = misturar(p.de.z, p.em.z, k); p.b.casa.giro = corre ? vira : p.sorte === 'vazio' ? FRENTE : p.fim === 'percebe' && p.u > 0.7 ? FRENTE : this.lado > 0 ? Math.PI : 0; p.b.raiz.visible = p.t > -0.1;
      const a = p.atira, mira = a >= 0 && a < SAI;
      mover(p.b, dt, { t: this.t, camera: this.m.palco.camera.position, pose: (g) => {
        if (corre) { G.cara(g, 'susto'); G.maos(g, 0.5, 0.2 + 0.25 * Math.sin(p.t * 15), 0.2); g.p.frente = 0.22; return; }
        if (p.sorte === 'vazio') { const s = 0.5 + 0.5 * Math.sin(this.t * 2.2 + p.quem); G.cara(g, 'triste'); G.maos(g, 0.45, -0.1 + 0.12 * s, 0.6); g.p.cabT = 0.22 * Math.sin(this.t * 1.6 + p.quem); g.p.amassa = 1 - 0.05 * s; return; }
        if (boia) { G.cara(g, 'susto'); G.maos(g, 0, 0.3, 0.9); g.p.p1x = 0.3 * Math.sin(this.t * 8); g.p.p2x = -0.3 * Math.sin(this.t * 8); return; }
        if (p.fim === 'acena' || (p.fim === 'percebe' && p.u < 0.7)) { G.cara(g, 'feliz'); G.mao(g, 0, 0.1, 0.95, 0.25 + 0.3 * Math.sin(this.t * 11)); g.p.y = 0.06 * Math.abs(Math.sin(this.t * 6)); return; }
        if (p.fim === 'percebe') { const v = p.u - 0.7; G.cara(g, v < 0.5 ? 'desconfiado' : 'susto'); G.mao(g, 0, 0.5, 0.1, 0.1); g.p.cabP = v < 0.55 ? -0.35 : 0.1; if (v > 0.55) G.mao(g, 1, 0.95, 0.35, 0.1); return; }
        if (p.sorte === 'molhou') { G.cara(g, 'susto'); G.maos(g, 0.1, -0.5, 0.5); return; } if (p.sorte === 'medalha' && a > 1) { G.cara(g, 'orgulho'); G.mao(g, 0, 0.35, 0.75, 0.05); return; }
        const arma = mira ? suave(a / 0.2) : 0, joga = a >= SAI && a < SAI + 0.45 ? 1 : 0; G.cara(g, 'esforco');
        if (a < 0) { G.maos(g, 0.05, -0.95, 0.1); g.p.cabP = 0.1; return; }
        if (p.arma === 'bolha') { G.mao(g, 0, 0.75, 0.35, -0.05, 1); g.p.boca = 0.5 * arma; } else { G.mao(g, 0, -0.45, 0.8, 0.15, arma); G.mao(g, 0, 0.95, 0.2, 0, joga); g.p.frente = -0.2 * arma + 0.3 * joga; }
      } });
      p.b.raiz.position.y += y; const E = p.b.escala / PALMO, X = p.b.casa.x / PALMO, Y = y / PALMO, W = p.b.casa.z / PALMO;
      if (corre && Math.floor(p.t * 4.8) !== Math.floor((p.t - dt) * 4.8)) this.m.dizer('toco', { vol: 0.25, tom: 5 });
      if (p.sorte === 'vazio' && Math.floor(this.t / 2.4) !== Math.floor((this.t - dt) / 2.4)) this.m.dizer('servo', { vol: 0.25, tom: -4 });
      if (mira) e.poe(p.arma === 'tenis' ? 'bolaDeTenis' : p.arma === 'bolha' ? 'bolhaDeSabao' : p.arma === 'bexiga' ? 'bexiga' : 'missil', X - this.lado * (p.arma === 'bolha' ? 0.75 : -0.2) * E, Y + (p.arma === 'bolha' ? 1.4 : 1.7) * E, W + (p.arma === 'bolha' ? 0 : 0.45) * E, { tam: p.arma === 'bolha' ? 0.3 + 1.5 * (a / SAI) : 1.1, giro: p.arma === 'missil' ? (this.lado > 0 ? Math.PI : 0) : 0 });
      if (boia) e.poe('bolhaDeSabao', X, Y + 1.05 * E, W, { tam: 6.4 * E }); if (p.sorte === 'medalha' && !this.voam.some((v) => v.que === 'missil')) e.poe('missil', X, Y + 1.72 * E, W + 0.62 * E, { tam: 0.7, giro: Math.PI / 2 });
    }
  }
  /** Os objetos na mão de alguém acompanham quem os segura: o palco anda junto com ele. */
  private maos = new Map<Ator, Ensaio>();
  private miudo(a: Ator): Ensaio {
    let e = this.maos.get(a); if (!e) { e = new Ensaio(this.m.reflexo, this.e.b, PALMO); e.letreiro = 1.4; this.maos.set(a, e); this.grupo.add(e.grupo); e.comecar([{ tipo: a.tipo, escala: NA_CIDADE[a.tipo] }]); }
    e.grupo.position.set(a.x, a.boca ? Math.max(chaoEm(a), a.b.raiz.position.y) : chaoEm(a), a.z); e.grupo.updateMatrixWorld(true); return e;
  }
  private defender(dt: number): void {
    for (const e of this.maos.values()) e.abrirQuadro(dt);
    for (const x of this.medo) {
      const { a } = x, d = Math.hypot(a.x - this.x, a.z - this.z), lado = this.x >= a.x ? 1 : -1; if (!this.elenco.gente.includes(a)) continue;
      if (a.anda || a.voo) continue;
      const antes = x.t; if (x.t < 0 ? d < 2.6 : true) x.t += dt; if (x.t < 0) continue;
      if (!a.atua && !a.naPose) { if (x.como === 'foge') { this.elenco.assustar(a); a.naPose = (g) => defende(this.miudo(a), g, a.tipo, 'esconde', x.t, lado); } else if (a.posto) a.naPose = (g) => defende(this.miudo(a), g, a.tipo, x.como, x.t, this.x >= a.x ? 1 : -1); else a.atua = (g) => defende(this.miudo(a), g, a.tipo, x.como, x.t, this.x >= a.x ? 1 : -1); this.elenco.dizer(a, sorte(VOZES[a.tipo][x.como === 'cataloga' ? 'fala' : x.como === 'papel' ? 'bravo' : 'susto']), 0.5); }
      if (x.como === 'papel' && Math.floor((x.t - ARREMESSO.sai) / ARREMESSO.volta) !== Math.floor((antes - ARREMESSO.sai) / ARREMESSO.volta) && x.t > ARREMESSO.sai) { this.voam.push({ que: 'bolaDePapel', de: new THREE.Vector3(a.x + 0.1 * lado, chaoEm(a) + 0.55, a.z), para: null, t: 0, dura: 0.55 }); this.m.dizer('fup', { vol: 0.3, tom: 5 }); }
      // o susto do palhaço: ela acha que é brincadeira e pula junto
      if (x.como === 'susta') { const k = Math.floor((x.t - 1.08) / 2.2); if (k !== Math.floor((antes - 1.08) / 2.2) && k >= 0) { this.elenco.dizer(a, 'boing', 0.7); if (d < 2.6) { this.m.dizer('latido', { vol: 0.35, tom: 5 }); for (const s of [-1, 1]) this.m.sopros.soltar('nota', P.set(this.x + 0.2 * s, 1.1, this.z), D.set(s, 1, 0.3), 1); } } }
    }
    for (const [a, e] of this.maos) { if (a.atua || a.naPose) e.fecharQuadro(); else e.limpar(); }
  }
  /** Papel amassado e bolinhas pelo ar. */
  private voar(dt: number): void {
    const { e, m } = this;
    for (const v of [...this.voam]) {
      v.t += dt; if (v.t < 0) continue; const u = v.t / v.dura, fim = v.para ?? P.set(this.x, this.y + 0.55, this.z + 0.15).clone();
      if (u >= 1) { this.voam.splice(this.voam.indexOf(v), 1); m.sopros.soltar(v.que === 'bolinha' ? 'estrela' : 'poeira', fim, D.set(0, 1, 0.5), 0.8); m.dizer(v.que === 'bolinha' ? 'gude' : 'tapinha', { vol: 0.35, tom: Math.round(5 * Math.random()) }); if (v.casa !== undefined) { this.vivo.sacode(v.casa); m.dizer('cabecada', { vol: 0.4 }); } if (v.em) { this.elenco.assustar(v.em); m.dizer('urAcordou', { vol: v.em.tipo === 'urso' ? 0.9 : 0 }); } continue; }
      e.voa(v.que, u, [v.de.x / PALMO, v.de.y / PALMO, v.de.z / PALMO], [fim.x / PALMO, fim.y / PALMO, fim.z / PALMO], v.que === 'bolinha' ? 0.6 : v.que === 'missil' ? 0.3 : 1.4, { tam: v.que === 'bolhaDeSabao' ? 1.5 + 4 * u : 1.5, giro: v.que === 'missil' ? -Math.PI / 2 : 0 }, v.que === 'missil' || v.que === 'bolhaDeSabao' ? 0 : 2);
    }
  }
  private naCasa(i: number, y: number): THREE.Vector3 { const o = noLote(i, 'casa'); return new THREE.Vector3(o.x, LOTES[i].y + y, o.z + 0.2); }
  private poeira(i: number): void { const o = this.naCasa(i, 0.08); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; this.m.sopros.soltar('poeira', P.set(o.x + 0.3 * Math.cos(a), o.y, o.z + 0.3 * Math.sin(a)), D.set(Math.cos(a), 0.6, Math.sin(a)), 1.2); } }
  get fora(): boolean { return Math.abs(this.x) > LONGE + 0.1; }
}
