// A Snow apronta. Ela é um gigante aqui: entra pela calçada, faz uma ou duas artes e vai embora. As regras escolhem as artes; esta cena mostra, e cada arte só vale no instante em que acontece.
import * as THREE from 'three';
import { PASSADA } from '../../bonecos/snow/modelo';
import { TAU, limitar, misturar, pulso, suave } from '../../nucleo/matematica';
import { malha, verniz } from '../../nucleo/pecas';
import { relacao } from '../../regras/conteudo';
import type { Arte, Feito } from '../../regras/snow';
import { NA_CIDADE, VOZES } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio } from '../teatro/ensaio';
import { ARREMESSO, DEFESA, defende, naBoca, type Defesa } from '../teatro/rua';
import type { Ator, Elenco } from './moradores';
import { CORES_DE_SUCATA, ENTULHO, pecinha, type Entulho } from './pecinhas';
import { LOTES, MONTE_EM, PISO, PORTAO, chaoEm, indice, noLote, type Ponto } from './planta';

const ESCALA = 0.72, VELOCIDADE = 2.1, LONGE = 3.7, Z = 3.78, SUSTO = 0.75, FIM = 3.4, PALMO = 0.3, FRENTE = -Math.PI / 2, ALTO = 0.5 * ESCALA;
/** Quanto ela corre com alguém na boca antes de se cansar da brincadeira. */
const PASSEIO = 7;
const P = new THREE.Vector3(), D = new THREE.Vector3(), sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
type Passo = { que: 'corre'; por: Ponto[]; pressa: number } | { que: 'age'; arte: Arte; onde: Ponto; olha: number } | { que: 'solta' } | { que: 'sai' };
export interface AoVivo {
  apronta: (a: Arte) => Feito | null; solta: (id: number, salvo: boolean) => void; vai: (vitima: number | null) => void;
  /** A casa balança, e a sujeira voa. */
  sacode: (lote: number) => void; lixo: (de: THREE.Vector3) => void; recado: (texto: string) => void;
}

export class VisitaDaSnow {
  passando = false;
  readonly grupo = new THREE.Group();
  /** Instante em que ela largou o lixo que trazia. Negativo: ainda está com ele. */
  private largou = -1; private t = 0; private u = 0; private x = 0; private z = Z; private y = 0; private giro = 0; private galopou = 0; private lado: 1 | -1 = -1;
  private passos: Passo[] = []; private susto = -1; private fez = false; private artes: Arte[] = [];
  private refem: Ator | null = null; private vitima: number | null = null; private boca = new THREE.Vector3(); private medo: { a: Ator; como: Defesa; t: number }[] = [];
  private lixo: THREE.Mesh | null = null; private forma: Entulho = 'carretel';
  private e: Ensaio; private voam: { que: 'bolaDePapel' | 'bolinha'; de: THREE.Vector3; para: THREE.Vector3 | null; t: number; dura: number }[] = [];
  constructor(private readonly m: Mundo, private readonly elenco: Elenco, private readonly vivo: AoVivo) {
    this.e = new Ensaio(m.reflexo, { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.5, tom }); }, voz: (t, tom, vol) => { m.dizer(sorte(VOZES[t][tom]), { vol: vol * 0.5 }); }, sopro: (t, em, para, f, cor) => m.sopros.soltar(t, em, para, f, cor), tremer: () => {}, luz: () => {} }, PALMO);
    this.e.letreiro = 1.4; this.grupo.add(this.e.grupo);
  }
  get comLixo(): boolean { return this.passando && this.largou < 0; }
  get comRefem(): boolean { return !!this.refem; }
  /** O que ela tem na cabeça agora, para os testes. */
  get roteiro(): string[] { return this.passos.map((p) => (p.que === 'age' ? p.arte.que : p.que)); }

  comecar(artes: Arte[]): boolean {
    const b = this.m.snow;
    if (this.passando || !b.pronta) return false;
    this.passando = true; this.largou = this.susto = -1; this.t = this.u = this.galopou = 0; this.lado = this.lado > 0 ? -1 : 1; this.x = -LONGE * this.lado; this.z = Z; this.y = 0; this.fez = false; this.artes = artes; this.vitima = null; this.voam = [];
    this.forma = sorte(ENTULHO); this.lixo ??= malha(new THREE.BufferGeometry(), verniz(this.m.reflexo));
    this.lixo.geometry.dispose(); this.lixo.geometry = pecinha(this.forma, sorte(CORES_DE_SUCATA)); this.lixo.position.set(0.06, -0.04, 0); this.lixo.rotation.set(0.3, Math.PI / 2, 0); this.lixo.scale.setScalar(1.35); this.lixo.visible = true;
    b.mordida.add(this.lixo); b.raiz.rotation.order = 'YXZ'; b.raiz.scale.setScalar(ESCALA); b.raiz.visible = true;
    this.passos = []; let de: Ponto = { x: this.x, z: Z };
    for (const a of artes) { const o = this.lugar(a), por = this.rota(de, o); this.passos.push({ que: 'corre', por, pressa: 1 }, { que: 'age', arte: a, onde: o, olha: o.olha }); de = o; if (a.que === 'leva') { this.passos.push({ que: 'corre', por: [...this.rota(o, { x: 0.9, z: Z }), { x: 1.7, z: 4.15 }, { x: -1.5, z: 4.2 }, { x: -1.7, z: Z }, { x: 1.7, z: Z }, { x: 1.6, z: 4.2 }, { x: -0.6, z: 4.15 }], pressa: 1.15 }, { que: 'solta' }); de = { x: 0, z: 4 }; } }
    this.passos.push({ que: 'sai' });
    this.e.comecar([{ tipo: 'robo', escala: NA_CIDADE.robo }]); this.elenco.recolherse(); this.assustar();
    return true;
  }
  /** De onde ela faz a arte: ao pé do monte, no meio da rua ou por fora da faixa. */
  private lugar(a: Arte): Ponto & { olha: number } {
    if (a.que === 'lixo') return { x: MONTE_EM.x + 0.75, z: Z - 0.05, olha: Math.PI * 0.8 };
    const i = indice(a.onde), l = LOTES[i];
    if (l.area === 'esquerda' || l.area === 'direita') return { x: 3.55 * l.lado, z: l.z + 0.15, olha: l.lado > 0 ? Math.PI : 0 };
    if (l.area === 'fundos') return { x: limitar(l.x, -0.9, 0.9), z: -2.35, olha: Math.PI / 2 };
    return { x: l.x > 0 ? -0.12 : 0.12, z: l.z + 0.3, olha: l.x > 0 ? 0.25 : Math.PI - 0.25 };
  }
  /** Por onde um gigante passa sem pisar em ninguém: a calçada, o meio da rua e a grama de fora. */
  private rota(de: Ponto, para: Ponto): Ponto[] {
    const fora = (p: Ponto) => Math.abs(p.x) > 3, l: Ponto[] = [], entra = (p: Ponto, volta: Ponto[]) => { if (fora(p)) volta.push({ x: p.x, z: Z }); else if (p.z < 2.6) volta.push({ x: 0, z: 2.9 }, { x: 0, z: Z - 0.2 }); };
    const ida: Ponto[] = []; if (de.z < 3.4) entra(de, ida); l.push(...ida);
    const chega: Ponto[] = []; if (para.z < 3.4) entra(para, chega); l.push(...chega.reverse(), para);
    return l;
  }
  /** Cada morador perto da confusão se defende do jeito dele. */
  private assustar(): void {
    const g = this.elenco.gente.filter((a) => this.elenco.livre(a)), casas = this.artes.flatMap((a) => (a.que === 'lixo' ? [] : [indice(a.onde)])), alvo = this.artes.find((a) => a.que === 'leva'), quem = alvo?.que === 'leva' ? alvo.quem : null;
    const perto = (a: Ator) => Math.min(...(casas.length ? casas : [0]).map((i) => Math.hypot(LOTES[i].x - a.x, LOTES[i].z - a.z)));
    this.medo = g.filter((a) => perto(a) < 2.4 && (a.quem.id !== quem || a.tipo === 'robo' || a.tipo === 'urso')).sort((a, b) => perto(a) - perto(b)).slice(0, 5).map((a) => ({ a, como: DEFESA[a.tipo], t: -0.6 - 0.5 * Math.random() }));
    for (const x of this.medo) {
      if (x.como === 'esconde') { const h = g.filter((o) => o !== x.a && relacao(x.a.tipo, o.tipo) > 0 && Math.hypot(o.x - x.a.x, o.z - x.a.z) < 2.6)[0]; if (h) { this.elenco.postar(x.a, { x: h.x - 0.03, z: h.z - 0.22, giro: FRENTE }, null, 'normal'); this.elenco.assustar(h, 0.4); } else x.como = 'papel'; }
      if (x.como === 'foge') { const l = noLote(x.a.vaga, 'placa'); this.elenco.postar(x.a, { x: l.x, z: l.z + 0.05, giro: FRENTE }, null, 'normal'); }
    }
  }
  /** Um toque nela. Com alguém na boca, ela solta; senão, larga o lixo que trazia. Null quando não havia nada para largar. */
  tocar(): 'soltou' | { de: THREE.Vector3; forma: Entulho } | null {
    if (!this.passando) return null;
    this.m.snow.cutucar();
    if (this.refem) { this.soltar(true); this.susto = 0; return 'soltou'; }
    if (this.largou >= 0) return null;
    this.largou = this.t; this.susto = 0; this.lixo!.getWorldPosition(this.boca); this.lixo!.visible = false;
    return { de: this.boca.clone(), forma: this.forma };
  }
  private soltar(salvo: boolean): void {
    const a = this.refem; if (!a) return;
    this.refem = null; this.elenco.naBocaDela(a, null, null, salvo); this.vivo.solta(a.quem.id, salvo);
    this.passos = [{ que: 'sai' }]; this.u = 0;
  }
  parar(): void {
    const b = this.m.snow;
    if (this.lixo) b.mordida.remove(this.lixo);
    if (this.refem) { this.elenco.naBocaDela(this.refem, null, null, false); this.refem = null; }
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
    let anim: 'correr' | 'resgate' | 'latir' | 'roubo' = 'correr', tempo = this.t, rola = 0, salta = 0;
    if (this.susto >= 0) this.susto += dt;
    const parada = this.susto >= 0 && this.susto < SUSTO;
    if (this.susto >= 0 && this.susto < FIM) { anim = 'resgate'; tempo = this.susto; } else this.susto = -1;
    if (!parada && passo) {
      this.u += dt;
      if (passo.que === 'corre') { if (this.correr(dt, passo.por, passo.pressa)) this.proximo(); if (this.refem && this.u > PASSEIO) this.proximo(); }
      else if (passo.que === 'solta') { this.soltar(false); }
      else if (passo.que === 'sai') { if (!this.fora) this.correr(dt, this.saida, 1.35); else { this.vivo.vai(this.vitima); this.parar(); return; } }
      else { const r = this.agir(passo); if (r.anim) { anim = r.anim; tempo = r.tempo; } rola = r.rola; salta = r.salta; this.giro += Math.atan2(Math.sin(passo.olha - this.giro), Math.cos(passo.olha - this.giro)) * (1 - Math.exp(-dt * 9)); }
    }
    // o chão muda de altura, e o monte ela pula
    const aqui = { x: this.x, z: this.z }, chao = this.z < PORTAO.z + 0.3 && Math.abs(this.x) < PISO.x ? PISO.y : chaoEm(aqui), monte = limitar(1 - Math.hypot(this.x - MONTE_EM.x, (this.z - MONTE_EM.z) * 1.35) / 1.15, 0, 1);
    this.y += (chao - this.y) * (1 - Math.exp(-dt * 10));
    const pula = (passo?.que === 'age' ? 0.3 : 0.85) * suave(monte * 1.25) * (parada ? 0.2 : 1) + salta;
    b.raiz.userData.giro = this.giro; b.raiz.position.set(this.x, this.y + pula, this.z); b.raiz.rotation.x = 0;
    b.atualizar(dt, { anim, t: tempo, camera: palco.camera.position });
    if (rola) { const c = Math.cos(rola), s = Math.sin(rola), h = misturar(ALTO, 0.24, 0.5 - 0.5 * c); b.raiz.rotation.x = rola; b.raiz.position.set(this.x - Math.sin(this.giro) * ALTO * s, this.y + h - ALTO * c, this.z - Math.cos(this.giro) * ALTO * s); }
    for (const k of b.mordida.children) if (k !== this.lixo) k.visible = false;
    if (this.refem) { b.raiz.updateMatrixWorld(true); b.mordida.getWorldPosition(this.boca); if (Math.floor(this.t / 1.3) !== Math.floor((this.t - dt) / 1.3)) this.elenco.dizer(this.refem, sorte(VOZES[this.refem.tipo][this.refem.tipo === 'urso' ? 'fala' : this.refem.tipo === 'palhaco' ? 'feliz' : 'susto']), 0.6); }
    const galope = Math.floor(this.t / (TAU / PASSADA / 2));
    if (galope !== this.galopou && anim === 'correr' && pula < 0.1) { this.galopou = galope; this.m.dizer('patinha', { vol: 0.45, tom: galope % 2 ? -3 : 0 }); }
    this.defender(dt); this.voar(dt); this.e.fecharQuadro();
  }
  private saida: Ponto[] = [];
  private proximo(): void {
    this.passos.shift(); this.u = 0; this.fez = false;
    if (this.passos[0]?.que === 'sai') { const l = this.x > 0 ? 1 : -1; this.saida = [...this.rota({ x: this.x, z: this.z }, { x: (LONGE + 0.6) * l, z: Z })]; }
  }
  /** Corre pelos pontos da rota. Verdadeiro quando chega. */
  private correr(dt: number, por: Ponto[], pressa: number): boolean {
    if (!por.length) { if (this.passos[0]?.que === 'sai') this.saida = [{ x: (LONGE + 0.6) * (this.x > 0 ? 1 : -1), z: Z }]; return true; }
    const o = por[0], dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz), anda = VELOCIDADE * pressa * dt, quer = Math.atan2(-dz, dx);
    if (d > 0.05) this.giro += Math.atan2(Math.sin(quer - this.giro), Math.cos(quer - this.giro)) * (1 - Math.exp(-dt * 11));
    if (d <= anda) { this.x = o.x; this.z = o.z; por.shift(); return !por.length; }
    this.x += (dx / d) * anda; this.z += (dz / d) * anda; return false;
  }
  /** Uma arte: prepara, acontece e comemora. */
  private agir(p: Extract<Passo, { que: 'age' }>): { anim: 'latir' | 'roubo' | 'resgate' | null; tempo: number; rola: number; salta: number } {
    const { u, m } = this, { arte } = p, lote = arte.que === 'lixo' ? -1 : indice(arte.onde), r = { anim: null as 'latir' | 'roubo' | 'resgate' | null, tempo: 0, rola: 0, salta: 0 };
    const faz = (quando: number, f: (x: Feito | null) => void) => { if (this.fez || u < quando) return; this.fez = true; const x = this.vivo.apronta(arte); if (x?.espantada) { this.defesaDaCasa(lote, x); return; } f(x); }, dura = { lixo: 2.8, cerca: 2.2, rola: 3.2, late: 2.6, leva: 1.5 }[arte.que];
    if (arte.que === 'lixo') { // cava com vontade: sai sucata para todo lado
      r.anim = 'latir'; r.tempo = 0.1 + (u % 0.3) * 0.2; r.salta = 0.06 * Math.abs(Math.sin(u * 15)); if (Math.floor(u / 0.16) !== Math.floor((u - 0.017) / 0.16) && u < 2.3) { this.vivo.lixo(P.set(MONTE_EM.x + 0.3, 0.45, MONTE_EM.z + 0.1)); if (Math.random() < 0.5) m.dizer('cavar', { vol: 0.5, tom: Math.round(4 * Math.random()) }); } faz(1.1, () => m.dizer('poeirada', { vol: 0.8 }));
    } else if (arte.que === 'cerca') { r.salta = 0.3 * pulso(u, 0.75, 0.18); faz(0.85, (x) => { m.dizer(x?.quebrou ? 'quebrou' : 'toco', { vol: 0.8 }); m.palco.tremer(0.7); this.vivo.sacode(lote); this.poeira(lote); for (let i = 0; i < 5; i++) this.vivo.lixo(this.naCasa(lote, 0.2)); }); r.anim = u > 1.2 ? 'latir' : null; r.tempo = u - 1.2; }
    else if (arte.que === 'rola') { r.rola = u < 2.7 ? -TAU * 2 * suave(limitar(u / 2.7, 0, 1)) : 0; if (Math.floor(u / 0.4) !== Math.floor((u - 0.017) / 0.4) && u < 2.7) { this.poeira(lote); m.dizer('fumf', { vol: 0.5 }); } faz(1.4, (x) => { this.vivo.sacode(lote); if (x?.quebrou) m.dizer('quebrou', { vol: 0.6 }); }); }
    else if (arte.que === 'late') { r.anim = 'latir'; r.tempo = u; faz(0.35, () => {}); for (const k of [0.35, 0.95, 1.55]) if (u >= k && u - 0.017 < k) { m.dizer('latido', { vol: 0.9, tom: Math.round(2 * Math.random()) }); this.vivo.sacode(lote); const a = this.elenco.gente.find((x) => x.papel === 'mora' && x.vaga === lote); if (a && !a.atua && !a.posto) this.elenco.pular(a, 0, 1.1); } }
    else if (arte.que === 'leva') { // abaixa, fareja e leva
      const a = this.elenco.ator(arte.quem); r.salta = -0.05 * pulso(u, 0.5, 0.3); if (!this.fez && (!a || (!this.elenco.livre(a) && !this.medo.some((x) => x.a === a)) || a.anda)) { if (u > 0.3) { this.passos = [{ que: 'sai' }]; this.passos.unshift(p); this.proximo(); } return r; }
      if (a && u > 0.9 && !this.fez) { this.fez = true; const f = this.vivo.apronta(arte); if (f?.espantada) { this.defesaDaCasa(lote, f); return r; } this.medo = this.medo.filter((x) => x.a !== a); a.posto = a.naPose = null; m.snow.raiz.updateMatrixWorld(true); m.snow.mordida.getWorldPosition(this.boca); this.refem = a; this.vitima = a.quem.id; if (this.largou < 0) { this.largou = this.t; this.lixo!.visible = false; } this.elenco.naBocaDela(a, this.boca, (g) => { naBoca(this.miudo(a), g, a.tipo); }); m.dizer('nhac', { vol: 0.9 }); this.elenco.dizer(a, sorte(VOZES[a.tipo].susto), 0.9, 0.1); this.vivo.recado(`A Snow pegou ${a.quem.nome}. Toque nela para soltar.`); }
    }
    if (u > dura && this.passos[0] === p) this.proximo();
    return r;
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
      if (u >= 1) { this.voam.splice(this.voam.indexOf(v), 1); m.sopros.soltar(v.que === 'bolinha' ? 'estrela' : 'poeira', fim, D.set(0, 1, 0.5), 0.8); m.dizer(v.que === 'bolinha' ? 'gude' : 'tapinha', { vol: 0.35, tom: Math.round(5 * Math.random()) }); continue; }
      e.voa(v.que, u, [v.de.x / PALMO, v.de.y / PALMO, v.de.z / PALMO], [fim.x / PALMO, fim.y / PALMO, fim.z / PALMO], v.que === 'bolinha' ? 0.6 : 1.4, { tam: 1.5 });
    }
  }
  private naCasa(i: number, y: number): THREE.Vector3 { const o = noLote(i, 'casa'); return new THREE.Vector3(o.x, LOTES[i].y + y, o.z + 0.2); }
  private poeira(i: number): void { const o = this.naCasa(i, 0.08); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; this.m.sopros.soltar('poeira', P.set(o.x + 0.3 * Math.cos(a), o.y, o.z + 0.3 * Math.sin(a)), D.set(Math.cos(a), 0.6, Math.sin(a)), 1.2); } }
  /** O lança-bolinhas atira sozinho. Às vezes acerta o vizinho. */
  private defesaDaCasa(i: number, f: Feito): void {
    const de = this.naCasa(i, 0.6); for (let k = 0; k < 6; k++) this.voam.push({ que: 'bolinha', de, para: null, t: -0.11 * k, dura: 0.4 });
    const v = f.acertou === null ? null : this.elenco.ator(f.acertou); if (v) { this.voam.push({ que: 'bolinha', de, para: new THREE.Vector3(v.x, chaoEm(v) + 0.5, v.z), t: -0.7, dura: 0.6 }); this.elenco.assustar(v, 1.3); }
    this.m.dizer('ganido', { vol: 0.8 }, 0.45); this.vivo.sacode(i); this.vivo.recado(v ? `O lança-bolinhas espantou a Snow. E acertou ${v.quem.nome}, sem querer.` : 'O lança-bolinhas espantou a Snow.'); this.susto = 0; const p = this.passos[0]; this.passos = p ? [p, { que: 'sai' }] : [{ que: 'sai' }]; this.proximo();
  }
  get fora(): boolean { return Math.abs(this.x) > LONGE + 0.1; }
}
