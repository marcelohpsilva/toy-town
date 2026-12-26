// Pintar: a cor é do jogador, pedaço por pedaço. O brinquedo sente cócega, fecha os olhos e conta quantas vezes mudaram de ideia.
import * as THREE from 'three';
import { ORIGINAL, pedacoDe } from '../../../bonecos/roupas';
import { aproximar, janela, misturar, sorteio, suave, trilha } from '../../../nucleo/matematica';
import { grupo, malha, verniz } from '../../../nucleo/pecas';
import { BRINQUEDOS, NOME_DO_PEDACO, POTES } from '../../../regras/conteudo';
import { cabo, cerdas } from '../../oficina/ferramentas';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';
import { INTEIRO, Paciente } from './paciente';

const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), Q = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0), LADO = new THREE.Vector3(0.45, 0.62, 0.6), R = sorteio(37);
const CARA = ['cabeca', 'touca', 'cabelo', 'chapeu'];
/** Na terceira cor do mesmo pedaço ele perde a paciência. */
const CANSA = 3, QUEIXAS = ['Terceira cor. Ele está contando.', 'Decida-se. Está ficando pesado.', 'Já dava para ter pintado a cidade.', 'Debaixo disso ainda tem um brinquedo?'];

export class Pintar extends Gesto {
  get dica(): string {
    if (this.mau < 2.2) return QUEIXAS[this.queixa % QUEIXAS.length];
    const f = [...this.falta].map((p) => NOME_DO_PEDACO[p]), todos = BRINQUEDOS[this.tipo].pedacos.length;
    if (!f.length) return this.pintou ? 'Dá para trocar de ideia. Um pouco' : 'Escolha um pote e toque num pedaço';
    return f.length === todos ? 'Escolha um pote e passe o dedo nele' : `Ainda sem cor: ${f.length > 1 ? `${f.slice(0, -1).join(', ')} e ${f.at(-1)}` : f[0]}`;
  }
  get enquadro() { return INTEIRO[this.tipo]; }
  /** Cor que está no pincel. Texto vazio é a cor de fábrica. */
  cor: string = POTES[1];
  /** Pedaços ainda sem cor nenhuma. Quem manda chegar desbotado é a cena. */
  readonly falta = new Set<string>();
  /** A cor de cada pedaço agora, para saber se mudou. */
  private cores: Partial<Record<string, string>> = {};
  private vezes: Record<string, number> = {}; private pintou = 0; private queixa = -1;
  aoPintar: (pedaco: string, cor: string | null) => void = () => {};
  private quem!: Paciente;
  private pincel: THREE.Group | null = null; private pelo!: THREE.MeshStandardMaterial;
  private ponto = new THREE.Vector3(); private normal = new THREE.Vector3(0, 0, 1);
  /** Tempos: desde a última pincelada, desde que foi ao pote, desde a queixa e desde a última cócega. */
  private passou = 9; private pote = 9; private mau = 9; private riu = 9; private gostou = 9;
  private poteX = 0; private segura = false; private nele = false; private pedaco = ''; private acertou = false; private xy = [0, 0]; private anda = 0;
  private ki = 0; private kf = 0; private vendo = new THREE.Vector3();
  private fila: { p: string; cor: string; falta: number }[] = [];

  /** As cores com que ele chega. */
  receber(cores: Partial<Record<string, string>>, falta: Iterable<string>): void { this.cores = { ...cores }; this.falta.clear(); for (const p of falta) this.falta.add(p); this.pronto = !this.falta.size; }
  entrar(): void {
    this.quem = new Paciente(this.m, this.tipo);
    this.quem.por();
    if (!this.pincel) this.montar();
    this.pincel!.visible = true;
    this.vezes = {}; this.pintou = 0; this.fila = []; this.passou = this.pote = this.mau = this.riu = this.gostou = 9; this.quieto = 0; this.segura = this.nele = false;
    if (this.repete) { this.receber({}, BRINQUEDOS[this.tipo].pedacos); this.quem.roupa.vestir({ cores: {}, enfeite: 'nenhum' }, 'tudo'); }
    this.pelo.color.set(this.tintaDe(''));
    this.descansar(this.pincel!.position, 0);
  }
  sair(): void { this.quem.tirar(); if (this.pincel) this.pincel.visible = false; if (this.repete) this.quem.roupa.vestir({ cores: {}, enfeite: 'nenhum' }); }
  private montar(): void {
    this.pelo = new THREE.MeshStandardMaterial({ color: '#d9b27a', roughness: 0.32 });
    this.pincel = grupo(0, 0, 0, malha(cabo(), verniz(this.m.reflexo)), malha(cerdas(), this.pelo));
    this.pincel.traverse((o) => { o.raycast = () => {}; }); this.pincel.scale.setScalar(1.2);
    this.m.quintal.cena.add(this.pincel);
  }
  /** Que cor o pincel mostra. A de fábrica depende do pedaço. */
  private tintaDe(p: string): string { return this.cor || ORIGINAL[this.tipo][p] || '#fff4dd'; }
  private descansar(em: THREE.Vector3, t: number): THREE.Vector3 { return em.set(0.34, 0.24 + 0.012 * Math.sin(t * 2.3), 0.34); }

  // ---------- potes ----------
  /** Molha o pincel noutro pote. `x` é onde o pote está na tela, de -1 a 1. */
  escolher(cor: string, x = 0): void { this.cor = cor; this.poteX = x; this.pote = 0; this.quieto = 0; this.fila = []; this.m.dizer('pote', { tom: 4 * R() - 2 }, 0.12); }
  /** Uma cor por pedaço, tirada no dado. */
  surpreender(): void {
    const l = [...POTES].sort(() => R() - 0.5);
    this.fila = BRINQUEDOS[this.tipo].pedacos.map((p, i) => ({ p, cor: l[i % l.length], falta: 0.12 + 0.17 * i }));
    this.quieto = 0; this.segura = false;
    this.m.dizer('toco', { vol: 0.8 }); this.m.dizer(this.quem.voz.susto[0], { vol: 0.8 }, 0.1);
  }

  // ---------- dedo ----------
  override pegar(x: number, y: number): void { this.segura = true; this.quieto = 0; this.acertou = false; this.pedaco = ''; this.xy = [x, y]; this.anda = 99; this.fila = []; this.encostar(x, y); }
  override arrastar(x: number, y: number): void {
    if (!this.segura) return;
    const d = Math.hypot(x - this.xy[0], y - this.xy[1]);
    if (d < 3) return;
    this.xy = [x, y]; this.quieto = 0; this.anda += d;
    this.encostar(x, y);
  }
  override soltar(): void { this.segura = this.nele = false; }
  /** O nariz e os olhos não aceitam tinta: neles, o toque continua sendo um cutucão. */
  override tocar(a: Alvo): boolean { return this.acertou || a.quem !== this.tipo; }
  private encostar(x: number, y: number): void {
    const l = this.quem.pele(x, y), p = l ? pedacoDe(this.tipo, l.h.object) : null;
    this.nele = !!p;
    if (!l || !p) { this.noPlano(x, y, v.set(0, 0, 0.3), this.ponto); this.normal.set(0, 0, 1); return; }
    this.ponto.copy(l.h.point); this.normal.copy(l.normal);
    if (p !== this.pedaco && this.anda > 12) { this.anda = 0; this.pedaco = p; this.acertou = true; this.pintar(p); }
    else if (this.anda > 70) { this.anda = 0; this.passou = 0; this.m.dizer('pincel', { vol: 0.6, tom: 3 }); }
  }
  private pintar(p: string): void {
    const { m, quem } = this, cor = this.cor, igual = !this.falta.has(p) && (this.cores[p] ?? '') === cor, tinta = this.tintaDe(p);
    this.passou = 0;
    m.dizer('pincel', { vol: igual ? 0.6 : 1, tom: Math.min(9, 2 * this.pintou) % 10 });
    this.kf = CARA.includes(p) ? 1 : this.kf;
    if (igual) return;
    this.cores[p] = cor; this.pintou++; this.vezes[p] = (this.vezes[p] ?? 0) + 1;
    quem.roupa.tingir(p, cor);
    for (const s of [-1, 1]) m.sopros.soltar('gota', this.ponto, w.copy(this.normal).add(v.set(0.6 * s, 0.7, 0)), 0.8, tinta);
    const faltava = this.falta.delete(p);
    this.aoPintar(p, cor || null);
    if (faltava && !this.falta.size) {
      this.pronto = true; this.gostou = 0;
      m.dizer('consertou', {}, 0.2); m.dizer(quem.voz.gostou[0], {}, 0.42); this.estrelas(v.set(0, INTEIRO[this.tipo].y * 1.3, 0.25).clone(), 10);
    } else if (this.vezes[p] >= CANSA) { this.vezes[p] = 0; this.mau = 0; this.queixa++; m.dizer(m.sortear(quem.voz.reclama), {}, 0.2); m.palco.tremer(0.3); }
    else if (this.riu > 1.5) { this.riu = 0; m.dizer(m.sortear(CARA.includes(p) ? quem.voz.aguenta : quem.voz.ri), { vol: 0.8 }, 0.12); }
    m.aoNotar();
  }
  /** Um ponto da frente daquele pedaço. */
  private ondeFica(p: string, em: THREE.Vector3): boolean {
    let melhor: THREE.Mesh | null = null, r = 0;
    this.quem.corpo.raiz.traverseVisible((o) => { const g = (o as THREE.Mesh).geometry; if (o.userData.pedaco !== p || !g) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere!.radius > r) { r = g.boundingSphere!.radius; melhor = o as THREE.Mesh; } });
    if (!melhor) return false;
    const m = melhor as THREE.Mesh; m.localToWorld(em.copy(m.geometry.boundingSphere!.center));
    const [x, y] = this.m.naTela(em), l = this.quem.pele(x, y);
    if (l) { em.copy(l.h.point); n.copy(l.normal); } else n.set(0, 0, 1);
    return true;
  }

  avancar(dt: number, t: number): void {
    const { m, quem } = this;
    this.quieto += dt; this.passou += dt; this.pote += dt; this.mau += dt; this.riu += dt; this.gostou += dt;
    for (const f of [...this.fila]) if ((f.falta -= dt) <= 0) { this.fila.splice(this.fila.indexOf(f), 1); this.cor = f.cor; if (this.ondeFica(f.p, v)) { this.ponto.copy(v); this.normal.copy(n); } this.vezes[f.p] = 0; this.pintar(f.p); }
    quem.roupa.avancar(dt);
    const pinta = this.nele || this.fila.length ? 1 : janela(this.passou, 0, 0.3, 0.08);
    this.ki = misturar(this.ki, pinta * (CARA.includes(this.pedaco) ? 0.25 : 0.7), aproximar(11, dt)); this.kf = misturar(this.kf, pinta && CARA.includes(this.pedaco) ? 1 : 0, aproximar(14, dt));
    const bravo = janela(this.mau, 0.05, 1.5, 0.15), feliz = janela(this.gostou, 0.1, 1.6, 0.2), q = (this.gostou - 0.15) % 0.44;
    this.vendo.copy(this.pincel!.position);
    quem.avancar(dt, t, { ve: this.segura && !this.nele ? this.vendo : null, cocega: this.ki * (1 - bravo), fecha: this.kf, bravo, alegre: Math.max(feliz, this.falta.size ? 0 : 0.4), bracos: feliz, pula: feliz > 0.5 && q > 0 && q < 0.3 ? 0.5 * Math.sin((q / 0.3) * Math.PI) : 0, aflito: this.falta.size && !pinta ? 0.6 * (this.falta.size / BRINQUEDOS[this.tipo].pedacos.length) : 0 });
    this.moverPincel(dt, t, pinta);
    m.quintal.animar(dt, t, false);
  }
  private moverPincel(dt: number, t: number, pinta: number): void {
    const o = this.pincel!, molha = this.pote < 0.46;
    let rapido = 10;
    n.set(0.3, 0.9, 0.35);
    if (molha) {
      // mergulha atrás do pote que o dedo escolheu e volta pingando
      const k = trilha(this.pote, 0, 0, 0.16, 1, 0.24, 1, 0.46, 0);
      this.descansar(v, t).lerp(this.m.vidro.noMundo(this.poteX, -1.02, this.m.palco.distancia * 0.8, w), k); rapido = 30;
      if (this.pote > 0.17 && this.pote - dt <= 0.17) this.pelo.color.set(this.tintaDe(this.pedaco));
    } else if (pinta > 0.05) {
      // vaivém curto, com o cabo virado para o jogador
      v.copy(this.ponto); n.copy(this.normal).multiplyScalar(0.35).add(LADO).normalize();
      w.crossVectors(this.normal, CIMA); if (w.lengthSq() < 0.05) w.set(1, 0, 0); v.addScaledVector(w.normalize(), 0.028 * Math.sin(t * 34)).addScaledVector(this.normal, 0.004 + 0.03 * (1 - pinta)); n.addScaledVector(w, 0.16 * Math.sin(t * 34 + 0.7)).normalize();
      rapido = 40; this.pelo.color.lerp(COR.set(this.tintaDe(this.pedaco)), aproximar(16, dt));
    } else if (this.segura) { v.copy(this.ponto); n.copy(LADO); rapido = 30; }
    else {
      this.descansar(v, t);
      // ninguém pintou: ele aponta para um pedaço sem cor
      const p = [...this.falta][0];
      if (p && this.quieto > 2.8) { const u = (this.quieto - 2.8) % 3.2, k = janela(u, 0.3, 1.9, 0.3), a = v.clone(), g = n.clone(); if (this.ondeFica(p, w)) { v.copy(w).addScaledVector(n, 0.02).lerp(a, 1 - k); v.x += 0.03 * k * Math.sin(u * 14); n.lerp(LADO, 0.7).normalize().lerp(g, 1 - k); } }
    }
    const a = aproximar(rapido, dt); o.position.lerp(v, a);
    Q.setFromUnitVectors(CIMA, n.normalize()); o.quaternion.slerp(Q, aproximar(Math.min(26, rapido), dt));
    const aperta = suave(pinta); o.children[1].scale.set(1 + 0.22 * aperta, 1 - 0.25 * aperta, 1 + 0.22 * aperta);
  }
}
const COR = new THREE.Color();
