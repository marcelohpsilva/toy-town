// Limpar: o brinquedo chegou coberto de lama. A esponja faz espuma onde passa e cócegas onde não devia; no fim ele se sacode, e sobra para quem está do outro lado do vidro.
import * as THREE from 'three';
import { MEDIDAS, cabecaDe } from '../../../bonecos/roupas';
import { TAU, aproximar, janela, limitar, misturar, sorteio, suave, trilha } from '../../../nucleo/matematica';
import { malha, verniz } from '../../../nucleo/pecas';
import { esponja } from '../../oficina/ferramentas';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';
import { INTEIRO, Paciente } from './paciente';

/** Quantos lugares diferentes é preciso esfregar, e o tamanho de cada lugar. */
const LIMPO = 52, CELULA = 0.17, FLOCOS = 250, BOLHAS = 14;
/** Um punhado de espuma: preso a uma peça do corpo ou, depois da sacudida, voando. */
interface Floco { o: THREE.Object3D | null; p: THREE.Vector3; n: THREE.Vector3; v: THREE.Vector3; k: number; t: number; sai: number; giro: number }
interface Bolha { p: THREE.Vector3; t: number; dura: number; k: number }
const v = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), CIMA = new THREE.Vector3(0, 1, 0), R = sorteio(91);
const COCEGAS = ['barriga', 'corpo', 'pe', 'sapato', 'mao'], CARA = ['cabeca', 'nariz', 'touca', 'cabelo', 'orelha'];

/** Três gomos grudados, com poucas faces: são quase duzentos na tela. */
function floco(): THREE.BufferGeometry {
  const g = [[0, 0, 0, 1], [0.72, 0.28, 0.2, 0.62], [-0.5, 0.42, -0.3, 0.58]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)), pos: number[] = [], nor: number[] = [];
  g.forEach((a, i) => { const p = a.getAttribute('position'), [cx, cy, cz] = [[0, 0, 0], [0.72, 0.28, 0.2], [-0.5, 0.42, -0.3]][i]; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), p.getY(k), p.getZ(k)); v.set(p.getX(k) - cx, p.getY(k) - cy, p.getZ(k) - cz).normalize(); nor.push(v.x, v.y, v.z); } });
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return s;
}

export class Limpar extends Gesto {
  get dica(): string { return this.fase === 'suja' ? (this.feito > 0.05 ? 'Mais, ainda dá para ver que é ele' : 'Esfregue até ele sumir na espuma') : this.fase === 'espuma' || this.fase === 'sacode' ? 'Cuidado com os respingos' : this.fase === 'limpa' ? 'Limpinho' : 'Cutuque três vezes para sujar de novo'; }
  get enquadro() { return INTEIRO[this.tipo]; }
  private fase: 'suja' | 'espuma' | 'sacode' | 'limpa' | 'inteiro' = 'suja';
  private tf = 0; private toques = 0;
  private quem!: Paciente;
  private flocos: Floco[] = []; private bolhas: Bolha[] = [];
  private malhas: { espuma: THREE.InstancedMesh; bolhas: THREE.InstancedMesh; esponja: THREE.Mesh } | null = null;
  /** Lugares já esfregados e quanto da lama já saiu. */
  private lugares = new Set<string>(); private feito = 0; private extra = 0;
  private segura = false; private xy = [0, 0]; private anda = 0; private desdeSom = 9; private desdeRiso = 9; private desdeBolha = 0;
  private ponto = new THREE.Vector3(); private normal = new THREE.Vector3(0, 0, 1); private tocando = false; private aperta = 0; private balanco = 0;
  private cocega = 0; private fecha = 0; private vendo = new THREE.Vector3();

  entrar(): void {
    this.quem = new Paciente(this.m, this.tipo);
    this.quem.por();
    if (!this.malhas) this.montar();
    for (const o of Object.values(this.malhas!)) o.visible = true;
    this.sujar();
  }
  sair(): void { this.quem.tirar(); this.quem.roupa.lama = 0; if (this.malhas) for (const o of Object.values(this.malhas)) o.visible = false; }
  private montar(): void {
    const { quintal, reflexo } = this.m;
    const espuma = new THREE.InstancedMesh(floco(), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, emissive: '#dff2ff', emissiveIntensity: 0.22 }), FLOCOS);
    const bolhas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshStandardMaterial({ color: '#e8f8ff', roughness: 0.04, metalness: 0.2, envMap: reflexo, envMapIntensity: 1.6, transparent: true, opacity: 0.42, depthWrite: false }), BOLHAS);
    for (const o of [espuma, bolhas]) { o.frustumCulled = false; o.raycast = () => {}; o.count = 0; }
    espuma.castShadow = espuma.receiveShadow = true;
    const e = malha(esponja(), verniz(reflexo)); e.raycast = () => {};
    this.malhas = { espuma, bolhas, esponja: e };
    quintal.cena.add(espuma, bolhas, e);
  }
  private sujar(): void {
    this.fase = 'suja'; this.tf = 0; this.toques = 0; this.quieto = 0; this.pronto = false; this.segura = false; this.feito = this.extra = 0; this.cocega = this.fecha = 0;
    this.lugares.clear(); this.flocos.length = 0; this.bolhas.length = 0;
    this.quem.roupa.lama = 1;
    this.descansar(this.ponto); this.tocando = false;
  }
  /** Onde a esponja espera: no chão, do lado direito. */
  private descansar(em: THREE.Vector3): THREE.Vector3 { return em.set(0.33, 0.006, 0.26); }

  // ---------- dedo ----------
  private encostar(x: number, y: number): boolean {
    const q = this.quem.pele(x, y);
    this.tocando = !!q;
    if (!q) { this.noPlano(x, y, v.set(0, 0, 0.24), this.ponto); this.ponto.y = Math.max(0.03, this.ponto.y); this.normal.set(0, 0.2, 1).normalize(); return false; }
    this.ponto.copy(q.h.point); this.normal.copy(q.normal);
    this.esfregar(q.h);
    return true;
  }
  private esfregar(h: THREE.Intersection): void {
    let parte = ''; for (let k: THREE.Object3D | null = h.object; k && !parte; k = k.parent) if (k.userData.parte) parte = String(k.userData.parte);
    this.fecha = CARA.includes(parte) ? 1 : 0; this.cocega = COCEGAS.includes(parte) ? 1 : 0.25;
    this.quem.corpo.raiz.worldToLocal(v.copy(h.point));
    const lugar = [v.x, v.y, v.z].map((q) => Math.round(q / CELULA)).join();
    if (!this.lugares.has(lugar)) { this.lugares.add(lugar); for (let i = 0; i < 3; i++) this.ensaboar(h.object, h.point, this.normal, 0.03); }
    else if (this.anda > 26) { this.anda = 0; this.extra += 0.16; this.ensaboar(h.object, h.point, this.normal, 0.035); }
  }
  private ensaboar(o: THREE.Object3D, ponto: THREE.Vector3, normal: THREE.Vector3, folga: number, grande = 0): void {
    const f: Floco = this.flocos.length < FLOCOS ? { o, p: new THREE.Vector3(), n: new THREE.Vector3(), v: new THREE.Vector3(), k: 1, t: 0, sai: 0, giro: 0 } : this.flocos.shift()!;
    f.o = o; f.t = 0; f.k = 0.019 + 0.02 * R() + grande; f.sai = 0.08 + 0.6 * R(); f.giro = R() * TAU;
    f.p.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(folga * 2).add(ponto).addScaledVector(normal, 0.004); o.worldToLocal(f.p);
    f.n.copy(normal);
    this.flocos.push(f);
  }
  override pegar(x: number, y: number): void {
    for (const b of this.bolhas) if (b.t < b.dura && this.longe(b.p, x, y) < 30) { b.dura = b.t; this.m.dizer('ploc', { vol: 0.6, tom: 5 }); return; }
    if (this.fase !== 'suja') return;
    this.segura = true; this.quieto = 0; this.xy = [x, y]; this.anda = 0;
    if (this.encostar(x, y)) this.m.dizer('esponja', { vol: 0.6 });
  }
  override arrastar(x: number, y: number): void {
    if (!this.segura || this.fase !== 'suja') return;
    const dx = x - this.xy[0], dy = y - this.xy[1], d = Math.hypot(dx, dy);
    if (d < 3) return;
    this.xy = [x, y]; this.quieto = 0; this.anda += d; this.balanco = limitar(this.balanco + dx * 0.03, -0.7, 0.7); this.aperta = Math.min(1, this.aperta + d * 0.02);
    if (!this.encostar(x, y)) { this.cocega = this.fecha = 0; return; }
    if (this.desdeSom > 0.15) { this.desdeSom = 0; this.m.dizer('esponja', { vol: 0.55 + 0.35 * Math.min(1, d / 24), tom: 7 * this.feito + (dy < 0 ? 2 : 0) }); }
    const { voz } = this.quem;
    if (this.cocega > 0.5 && this.desdeRiso > 1.7) { this.desdeRiso = 0; this.m.dizer(this.m.sortear(voz.ri), { vol: 0.85 }); }
    else if (this.fecha && this.desdeRiso > 1.4) { this.desdeRiso = 0; this.m.dizer(this.m.sortear(voz.aguenta), { vol: 0.8 }); }
  }
  override soltar(): void { this.segura = false; this.tocando = false; }
  override tocar(a: Alvo): boolean {
    if (!this.repete || this.fase !== 'inteiro' || a.quem !== this.tipo) return false;
    if (++this.toques >= 3) { this.m.dizer('ploft', { tom: -2 }); this.m.dizer(this.quem.voz.susto[0], {}, 0.1); this.m.palco.tremer(0.4); this.sujar(); return true; }
    return false;
  }

  /** Um ponto qualquer da superfície dele, para a espuma cobrir o que faltou. Os olhos ficam de fora: alguém precisa espiar. */
  private cobrir(quantos: number): void {
    const l: THREE.Mesh[] = [], b = this.quem.corpo, olhos = MEDIDAS[this.tipo].olhos;
    b.raiz.traverseVisible((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.enfeite) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere!.radius > 0.06) l.push(m); });
    const pesos = l.map((m) => m.geometry.boundingSphere!.radius ** 2), soma = pesos.reduce((a, x) => a + x, 0);
    for (let i = 0; i < quantos; i++) {
      let q = R() * soma, k = 0; while (k < l.length - 1 && (q -= pesos[k]) > 0) k++;
      // um ponto qualquer de uma face qualquer
      const m = l[k], g = m.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, nor = g.getAttribute('normal') as THREE.BufferAttribute, f = 3 * Math.floor((R() * (g.index?.count ?? pos.count)) / 3), a = [0, 1, 2].map((j) => (g.index ? g.index.getX(f + j) : f + j)), r = Math.sqrt(R()), u = R(), peso = [1 - r, r * (1 - u), r * u];
      v.set(0, 0, 0); n.set(0, 0, 0); a.forEach((j, h) => { v.addScaledVector(w.fromBufferAttribute(pos, j), peso[h]); n.addScaledVector(w.fromBufferAttribute(nor, j), peso[h]); });
      m.localToWorld(v); n.transformDirection(m.matrixWorld);
      cabecaDe(b).worldToLocal(w.copy(v));
      if (w.x > olhos[0] * 0.55 && Math.abs(w.y - olhos[1]) < 0.17 && Math.abs(Math.abs(w.z) - olhos[2]) < 0.17) continue;
      if (n.z < -0.35 || v.y < 0.02) continue;
      this.ensaboar(m, v, n, 0.012, 0.013);
    }
  }

  avancar(dt: number, t: number): void {
    const { m, quem } = this, antes = this.tf, passou = (x: number) => antes < x && this.tf >= x;
    this.quieto += dt; this.tf += dt; this.desdeSom += dt; this.desdeRiso += dt;
    const alvo = Math.min(1, (this.lugares.size + this.extra) / LIMPO);
    this.feito = misturar(this.feito, alvo, aproximar(7, dt));
    if (this.fase === 'suja') {
      quem.roupa.lama = 1 - 0.86 * suave(this.feito);
      if (alvo >= 1) { this.fase = 'espuma'; this.tf = 0; this.segura = this.tocando = false; this.cocega = this.fecha = 0; m.dizer(quem.voz.susto[0], { vol: 0.8 }, 0.42); m.dizer('esponja', { tom: 9 }); m.dizer('esponja', { tom: 12, vol: 0.7 }, 0.14); }
    } else if (this.fase === 'espuma') {
      if (this.tf < 0.45) this.cobrir(Math.ceil(dt * 300));
      quem.roupa.lama = 0.14 * (1 - suave(this.tf / 0.5));
      if (this.tf > 1.15) { this.fase = 'sacode'; this.tf = 0; quem.roupa.lama = 0; m.dizer('sacode', { vol: 1.1 }); m.palco.tremer(0.5); }
    } else if (this.fase === 'sacode') {
      [0.16, 0.34, 0.5, 0.72].forEach((q, i) => { if (passou(q)) { const x = [-0.52, 0.56, 0.08, -0.1][i] + 0.16 * (R() - 0.5), y = [0.42, 0.12, -0.42, 0.66][i] + 0.12 * (R() - 0.5); m.vidro.por('espuma', x, y, 5, { de: m.vidro.atras(quem.corpo.raiz.getWorldPosition(v).setY(0.5)), dura: 2.2 + 0.5 * i, tamanho: 0.72 + 0.34 * R() }); m.dizer('ploft', { vol: 0.32, tom: 7 + 2 * i }, 0.24); } });
      if (this.tf < 0.95) for (let i = 0; i < 2; i++) { quem.corpo.raiz.getWorldPosition(v).setY(0.2 + 0.6 * R()); m.sopros.soltar('gota', v, w.set(R() - 0.5, 0.35 * R(), 0.6 * R()), 1.3); }
      if (this.tf > 1.05) { this.fase = 'limpa'; this.tf = 0; m.dizer('consertou'); m.dizer(quem.voz.gostou[0], {}, 0.3); this.estrelas(v.set(0, INTEIRO[this.tipo].y * 1.2, 0.2).clone(), 10); }
    } else if (this.fase === 'limpa' && this.tf > 1.7) { this.fase = 'inteiro'; this.tf = 0; this.pronto = true; }
    this.posar(dt, t);
    this.espumar(dt, t);
    this.borbulhar(dt);
    this.moverEsponja(dt);
    m.quintal.animar(dt, t, false);
  }
  private posar(dt: number, t: number): void {
    const { tf, fase, quem } = this, esfrega = this.tocando && this.quieto < 0.25 ? 1 : 0;
    // o olho segue a esponja que vem chegando, até ela encostar
    this.vendo.copy(this.ponto).addScaledVector(this.normal, 0.05);
    if (fase === 'suja') quem.avancar(dt, t, { ve: this.segura && !esfrega ? this.vendo : null, cocega: (this.k1 = misturar(this.k1, esfrega * this.cocega, aproximar(12, dt))), fecha: (this.k2 = misturar(this.k2, esfrega * this.fecha, aproximar(16, dt))), aflito: 0.85 * (1 - this.k1) * (1 - this.k2) });
    else if (fase === 'espuma') { this.k1 = this.k2 = 0; quem.avancar(dt, t, { susto: janela(tf, 0.42, 0.95, 0.1), pousa: 0.55 * suave((tf - 0.85) / 0.25) }); }
    else if (fase === 'sacode') { const k = suave(tf / 0.08) * (1 - suave((tf - 0.72) / 0.3)); quem.avancar(dt, t, { balanca: k * Math.sin(tf * TAU * 6.6), fecha: k, bracos: 0.25 * k }); }
    else { const a = fase === 'limpa' ? trilha(tf, 0.1, 0, 0.3, 1, 1.2, 1, 1.7, 0) : 0, q = (tf - 0.12) % 0.46, sobe = a > 0.5 && q > 0 && q < 0.32 ? Math.sin((q / 0.32) * Math.PI) : 0; quem.avancar(dt, t, { alegre: Math.max(a, 0.35), bracos: a, pula: 0.55 * sobe, pousa: a > 0.5 && q >= 0.32 ? 0.6 : 0, orgulho: fase === 'inteiro' ? janela(tf % 5, 1, 3, 0.2) : 0 }); }
  }
  private k1 = 0; private k2 = 0;

  private espumar(dt: number, t: number): void {
    const m = this.malhas!.espuma, voa = this.fase === 'sacode' || this.fase === 'limpa' || this.fase === 'inteiro'; let i = 0;
    this.flocos = this.flocos.filter((f) => {
      f.t += dt;
      let k = f.k * trilha(f.t, 0, 0, 0.1, 1.35, 0.2, 0.92, 0.3, 1);
      if (f.o && voa && this.tf > f.sai) {
        // soltou: sai para fora do corpo, com o embalo da sacudida
        f.o.localToWorld(f.p); f.v.copy(f.n).multiplyScalar(0.7 + 0.9 * R()); f.v.x += 1.5 * (R() - 0.5) + 0.9 * Math.sign(f.n.x || 1) * R(); f.v.y += 0.5 + 1.1 * R(); f.v.z += 0.5 * R(); f.o = null; f.t = 1;
      }
      if (!f.o) {
        f.v.y -= 4.6 * dt; f.p.addScaledVector(f.v, dt); f.giro += dt * 5;
        if (f.p.y < 0.012) { f.p.y = 0.012; f.v.set(f.v.x * 0.4, 0, f.v.z * 0.4); }
        k *= 1 - suave((f.t - 1.35) / 0.7);
        if (f.t > 2.05) return false;
        v.copy(f.p);
      } else f.o.localToWorld(v.copy(f.p));
      k *= 1 + 0.07 * Math.sin(t * 5 + f.giro * 3);
      m.setMatrixAt(i++, M.compose(v, Q.setFromEuler(E.set(f.giro, f.giro * 1.7, 0)), S.setScalar(k)));
      return true;
    });
    m.count = i; m.instanceMatrix.needsUpdate = true;
  }
  private borbulhar(dt: number): void {
    const m = this.malhas!.bolhas; let i = 0;
    if (this.tocando && this.quieto < 0.2 && (this.desdeBolha += dt) > 0.3 && this.bolhas.length < BOLHAS) { this.desdeBolha = 0; this.bolhas.push({ p: this.ponto.clone().addScaledVector(this.normal, 0.05), t: 0, dura: 1.3 + 1.6 * R(), k: 0.012 + 0.022 * R() }); }
    this.bolhas = this.bolhas.filter((b) => {
      b.t += dt;
      if (b.t >= b.dura) { if (this.fase === 'suja') this.m.dizer('ploc', { vol: 0.16, tom: 9 }); this.m.sopros.soltar('gota', b.p, CIMA, 0.5); return false; }
      b.p.x += 0.05 * Math.sin(b.t * 3 + b.k * 900) * dt; b.p.y += (0.13 + b.k) * dt;
      const q = b.k * trilha(b.t, 0, 0.2, 0.25, 1.1, 0.4, 1), e = 0.07 * Math.sin(b.t * 13);
      m.setMatrixAt(i++, M.compose(b.p, Q.identity(), S.set(q * (1 + e), q * (1 - e), q)));
      return true;
    });
    m.count = i; m.instanceMatrix.needsUpdate = true;
  }
  private moverEsponja(dt: number): void {
    const e = this.malhas!.esponja, livre = this.fase === 'suja';
    this.aperta *= Math.exp(-dt * 5); this.balanco *= Math.exp(-dt * 6);
    let deitada = 1;
    if (livre && this.segura) { v.copy(this.ponto).addScaledVector(this.normal, 0.012); n.copy(this.normal); deitada = 0; }
    else {
      this.descansar(v); n.copy(CIMA);
      // ninguém pegou: ela sobe sozinha e mostra como se faz
      if (livre && this.quieto > 2.6) { const u = (this.quieto - 2.6) % 3, k = janela(u, 0.35, 1.9, 0.3); w.set(0.1 + 0.08 * Math.sin(u * 13), 0.34 + 0.05 * Math.cos(u * 13), 0.25); v.lerp(w, k); n.lerp(w.set(0, 0.15, 1), k).normalize(); deitada = 1 - k; }
    }
    e.position.lerp(v, aproximar(livre && this.segura ? 38 : 9, dt));
    // o lado verde encosta na pele; de pé, ela gira com o vaivém do dedo
    Q.setFromUnitVectors(CIMA, n); if (deitada < 0.5) Q.multiply(new THREE.Quaternion().setFromAxisAngle(CIMA, 0.35 + this.balanco)); else Q.multiply(new THREE.Quaternion().setFromAxisAngle(CIMA, -0.4));
    e.quaternion.slerp(Q, aproximar(16, dt));
    const a = this.aperta * (this.tocando ? 1 : 0.3); e.scale.set(1 + 0.12 * a, 1 - 0.38 * a, 1 + 0.1 * a);
  }
}
