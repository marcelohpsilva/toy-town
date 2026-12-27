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
import { LOTES, MONTE_EM, chaoEm, indice, noLote, type Ponto } from './planta';

const ESCALA = 0.72, VELOCIDADE = 2.3, LONGE = 4.1, Z = 4.44, PALMO = 0.375, FRENTE = -Math.PI / 2, ALTO = 0.5 * ESCALA;
/** Onde os soldados fazem fila para atirar: na entrada da caixa, de frente para a calçada. */
const FILEIRA: readonly Ponto[] = [{ x: -0.42, z: 2.98 }, { x: 0.3, z: 3.06 }, { x: 0.86, z: 2.98 }, { x: -0.06, z: 2.72 }, { x: 0.56, z: 2.72 }];
/** Quantos tiros aparecem um a um. Com o quartel no máximo, saem todos juntos. */
const TIROS = 3;
interface Quadro { anim: 'correr' | 'latir' | 'roubo' | 'resgate' | null; tempo: number; rola: number; salta: number; treme?: number; olha?: number }
const malhaDe = (n: 'missil' | 'bolaDeTenis'): THREE.BufferGeometry => formaDe(n).clone();
const P = new THREE.Vector3(), D = new THREE.Vector3(), sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
type Passo = { que: 'corre'; por: Ponto[]; pressa: number } | { que: 'age'; arte: Arte; onde: Ponto; olha: number } | { que: 'rouba'; alvo: NonNullable<Visita['alvo']>; olha: number } | { que: 'tiro'; tiros: Tiro[]; ultimo: boolean } | { que: 'sai'; como: 'corre' | 're' | 'boia' };
export interface AoVivo {
  rouba: (a: NonNullable<Visita['alvo']>) => Roubo | null; vai: () => void; soldado: (id: number) => Soldado | undefined;
  /** A casa balança, a cerca deita e a sujeira voa. */
  sacode: (lote: number) => void; derruba: (lote: number) => void; lixo: (de: THREE.Vector3) => void; recado: (texto: string) => void;
}
interface Praca { b: Corpo; roupa: Roupa; em: Ponto; quem: number; t: number; arma: ArmaId; atira: number; sorte: 'normal' | 'boia' | 'molhou' | 'medalha'; mostra: boolean }

export class VisitaDaSnow {
  passando = false;
  readonly grupo = new THREE.Group();
  private t = 0; private u = 0; private x = 0; private z = Z; private y = 0; private giro = 0; private galopou = 0; private lado: 1 | -1 = -1;
  private passos: Passo[] = []; private fez = false; private roteiro_: Visita | null = null;
  private refem: Ator | null = null; private boca = new THREE.Vector3(); private medo: { a: Ator; como: Defesa; t: number }[] = [];
  /** O que ela tem na boca, e o que os tiros deixaram nela. */
  private carga: THREE.Mesh | null = null; private molhada = 0; private boia = 0; private zonza = 0; private latiu = 9;
  private pracas: Praca[] = []; private mostrados: string[] = [];
  private e: Ensaio; private voam: { que: 'bolaDePapel' | 'bolinha' | 'bolaDeTenis' | 'bolhaDeSabao' | 'bexiga' | 'missil'; de: THREE.Vector3; para: THREE.Vector3 | null; t: number; dura: number; casa?: number; em?: Ator }[] = [];
  constructor(private readonly m: Mundo, private readonly elenco: Elenco, private readonly vivo: AoVivo) {
    this.e = new Ensaio(m.reflexo, { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.5, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.5 }); }, sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f, cor), tremer: () => {}, luz: () => {} }, PALMO);
    this.e.letreiro = 1.4; this.grupo.add(this.e.grupo);
  }
  get comRefem(): boolean { return !!this.refem; }
  /** O que ela vai fazer agora e depois, para os testes. */
  get roteiro(): string[] { return this.passos.map((p) => (p.que === 'age' ? p.arte.que : p.que)); }
  get onde(): Ponto { return { x: this.x, z: this.z }; }

  comecar(v: Visita): boolean {
    const b = this.m.snow;
    if (this.passando || !b.pronta) return false;
    this.passando = true; this.t = this.u = this.galopou = this.molhada = this.boia = this.zonza = 0; this.latiu = 9; this.lado = this.lado > 0 ? -1 : 1; this.x = -LONGE * this.lado; this.z = Z; this.y = 0; this.giro = this.lado > 0 ? 0 : Math.PI; this.fez = false; this.roteiro_ = v; this.voam = []; this.mostrados = [];
    b.raiz.rotation.order = 'YXZ'; b.raiz.scale.setScalar(ESCALA); b.raiz.visible = true;
    this.passos = []; let de: Ponto = { x: this.x, z: Z };
    const ate = (o: Ponto) => { this.passos.push({ que: 'corre', por: this.rota(de, o), pressa: 1 }); de = o; };
    for (const a of v.artes) { const o = this.lugar(a); ate(o); this.passos.push({ que: 'age', arte: a, onde: o, olha: o.olha }); }
    if (v.tiros.length) {
      ate({ x: -0.5 * this.lado, z: Z }); const juntos = v.tiros.length > 6, l = juntos ? v.tiros.slice(0, FILEIRA.length) : v.tiros.slice(0, TIROS), certo = l.findIndex((t) => !t.errado);
      // o último tiro da cena é sempre um que funciona: é ele que a põe para correr
      if (certo >= 0) l.push(...l.splice(certo, 1));
      this.convocar(l); if (juntos) this.passos.push({ que: 'tiro', tiros: l, ultimo: true }); else l.forEach((t, i) => this.passos.push({ que: 'tiro', tiros: [t], ultimo: i === l.length - 1 }));
    } else if (v.alvo) { const o = v.alvo.que === 'sucata' ? this.lugar({ que: 'lixo' }) : this.lugar({ que: 'late', onde: v.alvo.onde! }); ate(o); this.passos.push({ que: 'rouba', alvo: v.alvo, olha: o.olha }); }
    this.passos.push({ que: 'sai', como: 'corre' });
    this.e.comecar([{ tipo: 'robo', escala: NA_CIDADE.robo }]); this.elenco.recolherse(); if (!v.tiros.length) this.assustar();
    return true;
  }
  /** Os soldados descem para a entrada, já em posição. */
  private convocar(l: Tiro[]): void {
    l.forEach((t, i) => {
      const q = this.vivo.soldado(t.soldado); let p = this.pracas[i];
      if (!p) { const b = fazerCorpo('soldado', this.m.reflexo, true); b.escala = NA_CIDADE.soldado * 0.86; this.grupo.add(b.raiz); p = { b, roupa: new Roupa(b, 'soldado'), em: FILEIRA[i], quem: 0, t: 0, arma: 'tenis', atira: -1, sorte: 'normal', mostra: false }; this.pracas.push(p); }
      if (q) p.roupa.vestir(q); Object.assign(p, { quem: t.soldado, t: -0.4 - 0.18 * i, arma: t.arma, atira: -1, sorte: 'normal', mostra: true }); p.b.reiniciar(); p.b.raiz.visible = true;
    });
    this.m.dizer('corneta', { vol: 0.7 }, 0.3);
  }
  /** De onde ela faz a arte: ao pé do monte, no meio da rua ou por fora da faixa. */
  private lugar(a: Arte): Ponto & { olha: number } {
    if (a.que === 'lixo') return { x: MONTE_EM.x + 0.95, z: Z - 0.1, olha: Math.PI * 0.8 };
    // as casas da frente ela alcança da rua; as de trás, por cima do muro
    const l = LOTES[indice(a.onde)]; return l.z > 1 ? { x: l.x > 0 ? -0.12 : 0.12, z: l.z + 0.3, olha: l.x > 0 ? 0.25 : Math.PI - 0.25 } : { x: 3.35 * l.lado, z: l.z + 0.15, olha: l.lado > 0 ? Math.PI : 0 };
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
    let anim: 'correr' | 'resgate' | 'latir' | 'roubo' = 'correr', tempo = this.t, rola = 0, salta = 0, treme = 0;
    this.latiu += dt; const late = this.latiu < 0.7;
    if (passo && !late) {
      this.u += dt;
      if (passo.que === 'corre') { if (this.correr(dt, passo.por, passo.pressa)) this.proximo(); }
      else if (passo.que === 'sai') { if (this.fora || this.boia > 3.4) { this.vivo.vai(); this.parar(); return; } if (passo.como === 'boia') { this.boia += dt * (0.5 + 0.5 * this.boia); this.x += this.lado * dt * 0.9; anim = 'resgate'; tempo = 1 + (this.u % 1.2); } else { this.correr(dt, this.saida, passo.como === 're' ? 0.9 : 1.35, passo.como === 're'); } }
      else {
        const r = passo.que === 'age' ? this.agir(passo) : passo.que === 'rouba' ? this.levar(passo) : this.levarTiro(passo, dt); if (r.anim) { anim = r.anim; tempo = r.tempo; } rola = r.rola; salta = r.salta; treme = r.treme ?? 0;
        const olha = passo.que === 'tiro' ? r.olha ?? Math.PI / 2 : passo.olha; this.giro += Math.atan2(Math.sin(olha - this.giro), Math.cos(olha - this.giro)) * (1 - Math.exp(-dt * 9));
      }
    } else if (late) { anim = 'latir'; tempo = this.latiu; }
    // o chão muda de altura, e o monte ela pula
    const chao = chaoEm({ x: this.x, z: this.z }), monte = limitar(1 - Math.hypot(this.x - MONTE_EM.x, (this.z - MONTE_EM.z) * 1.35) / 1.15, 0, 1);
    this.y += (chao - this.y) * (1 - Math.exp(-dt * 10));
    const pula = (passo?.que === 'age' ? 0.3 : 0.85) * suave(monte * 1.25) + salta + (this.boia ? 0.25 * this.boia + 0.22 * this.boia ** 2 : 0);
    b.raiz.userData.giro = this.giro; b.raiz.position.set(this.x, this.y + pula, this.z); b.raiz.rotation.x = 0;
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
  private cavar(u: number, r: Quadro, faz: () => void): void { r.anim = 'latir'; r.tempo = 0.1 + (u % 0.3) * 0.2; r.salta = 0.06 * Math.abs(Math.sin(u * 15)); if (Math.floor(u / 0.16) !== Math.floor((u - 0.017) / 0.16) && u < 2.3) { this.vivo.lixo(P.set(MONTE_EM.x + 0.3, 0.45, MONTE_EM.z + 0.1)); if (Math.random() < 0.5) this.m.dizer('cavar', { vol: 0.5, tom: Math.round(4 * Math.random()) }); } faz(); }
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

  // ---------- os quatro tiros ----------
  /** Prepara, atira, acerta ou erra. Com `ultimo`, o que acertou decide como ela vai embora. */
  private levarTiro(p: Extract<Passo, { que: 'tiro' }>, dt: number): Quadro {
    const { u, m } = this, r: Quadro = { anim: null, tempo: 0, rola: 0, salta: 0, treme: 0 }, SAI = 0.85, VOA = 0.5, BATE = SAI + VOA, passou = (q: number) => u >= q && u - dt < q, focinho = () => new THREE.Vector3(this.x, this.y + 0.62, this.z - 0.35);
    r.anim = 'latir'; r.tempo = 0.1 + 0.05 * Math.sin(u * 5);
    if (!this.fez) { this.fez = true; for (const t of p.tiros) { const q = this.pracas.find((k) => k.quem === t.soldado && k.mostra); if (q) q.atira = 0; } const t = p.tiros[p.tiros.length - 1]; if (!this.mostrados.includes(t.arma + t.errado)) { this.mostrados.push(t.arma + t.errado); this.vivo.recado(t.errado ? ARMAS[t.arma].errado : ARMAS[t.arma].faz); } }
    for (const t of p.tiros) {
      const q = this.pracas.find((k) => k.quem === t.soldado && k.mostra), de = new THREE.Vector3(q?.em.x ?? 0, 0.75, (q?.em.z ?? 3) + 0.2); if (!q) continue;
      if (passou(SAI)) {
        if (t.arma === 'bexiga' && t.errado) { m.dizer('bexigada', { vol: 0.8 }); q.sorte = 'molhou'; for (let i = 0; i < 9; i++) m.sopros.soltar('gota', de, D.set(Math.cos(i * 0.7), 1, Math.sin(i * 0.7)), 1.3); }
        else if (t.arma === 'bolha') { m.dizer('plop', { vol: 0.6 }); if (t.errado) q.sorte = 'boia'; else this.voam.push({ que: 'bolhaDeSabao', de, para: focinho(), t: 0, dura: VOA + 0.3 }); }
        else if (t.arma === 'missil') { m.dizer('foguete', { vol: 0.8 }); if (t.errado) { const o = this.pracas.find((k) => k !== q && k.mostra) ?? q; this.voam.push({ que: 'missil', de, para: new THREE.Vector3(o.em.x, 0.8, o.em.z + 0.2), t: 0, dura: VOA }); o.sorte = 'medalha'; } else this.voam.push({ que: 'missil', de, para: focinho(), t: 0, dura: VOA }); }
        else if (t.arma === 'bexiga') { m.dizer('fup', { vol: 0.6 }); this.voam.push({ que: 'bexiga', de, para: focinho(), t: 0, dura: VOA }); }
        else { m.dizer('fup', { vol: 0.6, tom: 4 }); if (t.errado) this.quicar(de); else this.voam.push({ que: 'bolaDeTenis', de, para: new THREE.Vector3(this.x + this.lado * 1.7, 0.1, Z + 0.1), t: 0, dura: VOA + 0.2 }); }
      }
      if (t.errado || u < BATE) continue; const v = u - BATE;
      if (t.arma === 'bexiga') { if (passou(BATE)) { this.molhada = 1; m.dizer('bexigada', { vol: 0.9 }); m.palco.tremer(0.4); for (let i = 0; i < 12; i++) m.sopros.soltar('gota', focinho(), D.set(Math.cos(i * 0.53), 0.9, Math.sin(i * 0.53)), 1.5); } r.anim = v < 0.8 ? 'resgate' : 'latir'; r.tempo = v; if (v > 0.9 && v < 2) { r.treme = 1; if (Math.random() < dt * 60) m.sopros.soltar('gota', P.set(this.x, this.y + 0.6, this.z), D.set(Math.random() - 0.5, 0.8, Math.random() - 0.5), 1.8); if (passou(BATE + 0.92)) { m.dizer('chocalho', { vol: 0.6 }); for (const a of this.elenco.gente) if (Math.hypot(a.x - this.x, a.z - this.z) < 3) this.elenco.assustar(a, 0.3 * Math.random()); } } if (v > 2) this.molhada = Math.max(0.55, this.molhada - dt); }
      else if (t.arma === 'missil') { if (passou(BATE)) { this.morder(malhaDe('missil'), 0.75); this.carga!.position.set(0.24, 0.05, 0); this.carga!.rotation.set(0, 0, Math.PI); this.zonza = 3.4; m.dizer('tapinha', { vol: 0.9 }); m.dizer('ganido', { vol: 0.7 }, 0.3); } r.anim = 'resgate'; r.tempo = v; }
      else if (t.arma === 'bolha') { r.anim = 'latir'; r.tempo = 0.1; r.olha = Math.PI / 2 + 0.5 * Math.sin(v * 3); r.salta = 0.18 * Math.abs(Math.sin(v * 5)); if (passou(BATE + 1.1)) m.dizer('nhac', { vol: 0.6 }); if (!p.ultimo && passou(BATE + 1.3)) m.dizer('bolhaEstoura', { vol: 0.7 }); }
      else { if (passou(BATE + 0.1)) m.dizer('latido', { vol: 0.8, tom: 4 }); r.anim = 'correr'; r.tempo = this.t; r.olha = this.lado > 0 === v < 0.9 ? 0 : Math.PI; const x0 = -0.5 * this.lado, k = v < 0.9 ? suave(v / 0.9) : 1 - suave((v - 1.1) / 0.8); if (!p.ultimo) this.x = misturar(x0, x0 + 1.9 * this.lado, k); else { this.x = misturar(x0, x0 + 1.9 * this.lado, suave(v / 0.9)); } if (passou(BATE + 0.9)) { this.morder(malhaDe('bolaDeTenis'), 0.7); m.dizer('nhac', { vol: 0.5 }); } }
    }
    const certo = p.tiros.filter((t) => !t.errado).pop(), dura = certo ? BATE + { tenis: p.ultimo ? 1 : 2, bolha: 1.5, bexiga: 2.3, missil: 1.3 }[certo.arma] : 2.6;
    if (u > dura) { if (p.ultimo) { if (certo?.arma === 'bolha') { m.dizer('plop', { vol: 0.8 }); this.boia = 0.01; } for (const q of this.pracas) if (q.mostra && q.sorte === 'normal') { q.atira = 99; } m.dizer('soFeliz', { vol: 0.6 }); this.comemorar(); this.proximo(certo?.arma === 'bolha' ? 'boia' : certo?.arma === 'missil' ? 're' : 'corre'); } else { if (this.carga && certo?.arma !== 'missil') this.largarCarga(); this.proximo(); } }
    return r;
  }
  /** A bola errada quica pelos telhados. Quem dormia não dorme mais. */
  private quicar(de: THREE.Vector3): void {
    const l = [0, 3, 1].map((i) => this.naCasa(i, 1.25)); let a = de; l.forEach((b, i) => { this.voam.push({ que: 'bolaDeTenis', de: a, para: b, t: -0.45 * i, dura: 0.45, casa: [0, 3, 1][i] }); a = b; });
    const u = this.elenco.gente.find((x) => x.tipo === 'urso' && this.elenco.livre(x)) ?? this.elenco.gente.find((x) => this.elenco.livre(x)); if (u) this.voam.push({ que: 'bolaDeTenis', de: a, para: new THREE.Vector3(u.x, chaoEm(u) + 0.7, u.z), t: -1.35, dura: 0.45, em: u });
  }
  private comemorar(): void { const l = this.elenco.gente.filter((a) => this.elenco.livre(a)); l.forEach((a, i) => this.elenco.comemorar(a, 0.2 + 0.12 * i)); }
  /** A fila de soldados, quadro a quadro. */
  private formar(dt: number): void {
    const { e } = this; for (const p of this.pracas) {
      if (!p.mostra) continue; p.t += dt; if (p.atira >= 0) p.atira += dt; const chega = suave(limitar(p.t / 0.35, 0, 1)), boia = p.sorte === 'boia' && p.atira > 0.85 ? p.atira - 0.85 : 0, y = 0.05 + 1.4 * (1 - chega) + (boia ? Math.min(2.6, 0.5 * boia) + 0.05 * Math.sin(this.t * 3) : 0); p.b.casa.x = p.em.x + (boia ? 0.12 * Math.sin(boia) : 0); p.b.casa.z = p.em.z; p.b.casa.giro = FRENTE;
      const a = p.atira, venceu = a >= 90; p.b.raiz.visible = p.t > 0;
      mover(p.b, dt, { t: this.t, camera: this.m.palco.camera.position, pose: (g) => {
        const arma = a >= 0 && a < 0.85 ? suave(a / 0.3) : 0, joga = a >= 0.85 && a < 1.4 ? 1 : 0; G.cara(g, venceu ? 'feliz' : boia || p.sorte === 'molhou' ? 'susto' : 'esforco'); if (venceu) { g.p.y = 0.2 * Math.abs(Math.sin(this.t * 7)); G.maos(g, 0, 0.9, 0.3); return; }
        if (boia) { G.maos(g, 0, 0.3, 0.9); g.p.p1x = 0.3 * Math.sin(this.t * 8); g.p.p2x = -0.3 * Math.sin(this.t * 8); return; } if (p.sorte === 'medalha' && a > 1.4) { G.cara(g, 'orgulho'); G.mao(g, 0, 0.35, 0.75, 0.05); return; }
        if (a < 0) { G.maos(g, 0.05, -0.95, 0.1); g.p.cabP = 0.1; return; } if (p.arma === 'bolha') { G.mao(g, 0, 0.75, 0.35, -0.05, 1); g.p.boca = 0.5 * arma; } else { G.mao(g, 0, -0.45, 0.8, 0.15, arma); G.mao(g, 0, 0.95, 0.2, 0, joga); g.p.frente = -0.2 * arma + 0.3 * joga; }
      } });
      p.b.raiz.position.y += y; const E = p.b.escala / PALMO, X = p.b.casa.x / PALMO, Y = y / PALMO, W = p.em.z / PALMO;
      if (a >= 0 && a < 0.85) e.poe(p.arma === 'tenis' ? 'bolaDeTenis' : p.arma === 'bolha' ? 'bolhaDeSabao' : p.arma === 'bexiga' ? 'bexiga' : 'missil', X + (p.arma === 'bolha' ? 0 : -0.45 * E), Y + (p.arma === 'bolha' ? 1.4 : 1.7) * E, W + (p.arma === 'bolha' ? 0.75 : -0.2) * E, { tam: p.arma === 'bolha' ? 0.3 + 1.5 * (a / 0.85) : 1.1, giro: p.arma === 'missil' ? -Math.PI / 2 : 0 });
      if (boia) e.poe('bolhaDeSabao', X, Y + 1.05 * E, W, { tam: 6.4 * E }); if (p.sorte === 'medalha' && this.t > 0 && !this.voam.some((v) => v.que === 'missil')) e.poe('missil', X, Y + 1.72 * E, W + 0.62 * E, { tam: 0.7, giro: Math.PI / 2 });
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
