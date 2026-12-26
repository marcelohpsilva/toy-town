// Encaixar: o brinquedo veio desmontado. Qualquer peça entra em qualquer buraco, e ele tenta funcionar assim mesmo. Serve para o robô e para os sete novos.
import * as THREE from 'three';
import { BRACO, TRONCO } from '../../../bonecos/robo/partes';
import type { CtxRobo } from '../../../bonecos/robo/modelo';
import { CARAS_ROBO as CARA } from '../../../bonecos/robo/rosto';
import { DURACAO_ROBO } from '../../../bonecos/robo/tempos';
import { ERGUIDA, mao } from '../../../bonecos/robo/gestos';
import { fazer } from '../../../bonecos/boneco';
import { mover as moverCorpo } from '../../../bonecos/fantoche';
import * as G from '../../../bonecos/gesto';
import { Figura } from '../../../bonecos/novos/figura';
import { ehNovo } from '../../../bonecos/novos/partes';
import type { Robo } from '../../../bonecos/robo/modelo';
import { janela, limitar, misturar, suave } from '../../../nucleo/matematica';
import { malha, material } from '../../../nucleo/pecas';
import type { Tipo } from '../../../regras/conteudo';
import type { NomeSom } from '../../../som/receitas';
import { DE_PERTO, POUSO, VOZES } from '../../gente';
import type { Enquadro } from '../../palco';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';

const GIRO = -1.5, PESO = 5.2;
/** 0 é o pescoço; 1 e 2, os ombros. */
type Buraco = 0 | 1 | 2;
interface Peca {
  cabeca: boolean; i: 0 | 1; lugar: 'chao' | 'dedo' | Buraco;
  /** Ponta que encaixa e, no braço, a ponta da garra. */
  p: THREE.Vector3; v: THREE.Vector3; q: THREE.Vector3; w: THREE.Vector3;
  giro: number; vg: number; repouso: number;
}
/** O que muda de um corpo para o outro: tamanho, comprimento do braço, onde ficam os buracos e com que voz ele fala. */
interface Molde { E: number; comprido: number; buracos: readonly THREE.Vector3[]; aro: number; aros: THREE.Mesh[]; fundos: THREE.Mesh[]; festa: number }
type Fala = 'oi' | 'duvida' | 'susto' | 'feliz' | 'passo' | 'cai' | 'braco';
const DO_ROBO: Record<Fala, NomeSom> = { oi: 'bipOi', duvida: 'bipDuvida', susto: 'bipSusto', feliz: 'bipContente', passo: 'passoLata', cai: 'lata', braco: 'garra' };
const CHAO: [number, number][] = [[-0.34, 0.36], [0.26, 0.32], [0.1, 0.54]];
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();

export class Encaixar extends Gesto {
  get dica(): string { return this.fase === 'inteiro' ? 'Cutuque três vezes para desmontar' : this.fase === 'festa' ? 'Consertado!' : this.fase === 'testa' ? 'Será que assim funciona?' : 'Arraste cada peça até um buraco'; }
  /** Quem tem o buraco do pescoço atrás do corpo é visto mais de cima. */
  get enquadro(): Enquadro { return { x: 0, y: 0.35, z: 0.1, meiaLargura: 0.585, meiaAltura: 0.52, elevacao: this.tipo === 'carrinho' ? 0.68 : this.tipo === 'massinha' ? 0.42 : 0.24 }; }
  private pecas: Peca[] = [];
  private mao: Peca | null = null; private puxando: Peca | null = null;
  private dedo = new THREE.Vector3(); private inicio = [0, 0]; private vira: Buraco | null = null;
  private fase: 'montando' | 'testa' | 'festa' | 'inteiro' = 'montando';
  private tf = 0; private bateu = 9; private toques = 0;
  private moldes: Partial<Record<Tipo, Molde>> = {};

  /** Nos bastidores, quem não se desmonta empresta a vez ao robô. */
  private get dono(): Tipo { return ehNovo(this.tipo) ? this.tipo : 'robo'; }
  private get b(): Robo | Figura { return this.m.corpo(this.dono) as Robo | Figura; }
  private get tronco(): THREE.Group { const { b } = this; return b instanceof Figura ? b.tronco : b.tronco.grupo; }
  private get k(): Molde { return (this.moldes[this.dono] ??= this.medir()); }
  private medir(): Molde {
    const { b, dono } = this, E = DE_PERTO[dono], P = b instanceof Figura ? b.planta : null, ombro = P ? P.ombro : [0, TRONCO.ombro[1], 0.5], aro = P ? limitar(P.braco * 0.18, 0.075, 0.115) : 0.115;
    const buracos = [new THREE.Vector3(dono === 'massinha' ? 0.1 : 0, P ? P.pescoco + (dono === 'massinha' ? 0.07 : dono === 'carrinho' ? 0.1 : 0) : TRONCO.alto + 0.03, 0), new THREE.Vector3(ombro[0], ombro[1], ombro[2]), new THREE.Vector3(ombro[0], ombro[1], -ombro[2])], aros: THREE.Mesh[] = [], fundos: THREE.Mesh[] = [];
    buracos.forEach((o, k) => {
      const a = malha(new THREE.TorusGeometry(aro, aro * 0.21, 10, 28), material('#19c3b2', 0.35, { emissive: '#19c3b2', emissiveIntensity: 0 })), f = malha(new THREE.CircleGeometry(aro * 0.87, 24), material('#141a2b', 0.9));
      for (const q of [a, f]) { q.position.copy(o); if (k) q.position.z += P ? Math.sign(o.z) * 0.02 : -Math.sign(o.z) * 0.032; else q.position.y -= P ? -0.012 : 0.02; q.rotation.set(k ? (o.z > 0 ? 0 : Math.PI) : -Math.PI / 2, 0, 0); q.castShadow = false; }
      f.position.addScaledVector(o.clone().setX(0).setY(k ? 0 : o.y).normalize(), 0.004);
      a.userData.avulso = f.userData.avulso = true; aros.push(a); fundos.push(f); this.tronco.add(a, f);
    });
    return { E, comprido: (P ? P.braco : (BRACO.cima + BRACO.baixo) * 0.985) * E, buracos, aro, aros, fundos, festa: P ? 2.4 : DURACAO_ROBO.festa };
  }
  private falar(f: Fala, o: { vol?: number; tom?: number } = {}, quando = 0): void {
    const t = this.dono, V = VOZES[t]; if (t === 'robo') { this.m.dizer(DO_ROBO[f], o, quando); return; }
    this.m.dizer(f === 'passo' || f === 'cai' ? POUSO[t] : f === 'braco' ? 'encaixa' : this.m.sortear(V[f === 'duvida' ? 'fala' : f]), f === 'braco' ? { ...o, vol: (o.vol ?? 1) * 0.35, tom: (o.tom ?? 0) + 8 } : o, quando);
  }

  entrar(): void {
    const { b, k } = this;
    b.raiz.visible = b.cenario.visible = true;
    b.escala = k.E; b.casa.x = 0; b.casa.giro = GIRO;
    // o carrinho é comprido: recua para as peças caberem na frente dele
    b.casa.z = this.dono === 'carrinho' ? -0.24 : 0;
    b.reiniciar();
    this.desmontar(false);
  }
  sair(): void {
    const { b, k } = this;
    b.solta.cabeca = null; b.solta.bracos = [null, null]; b.casa.z = 0;
    b.raiz.visible = b.cenario.visible = false;
    for (const o of [...k.aros, ...k.fundos]) o.visible = false;
    this.mao = null;
  }

  /** Espalha as peças na grama. Com `pulo`, elas saltam de onde estão. */
  private desmontar(pulo: boolean): void {
    const antes = this.pecas;
    this.pecas = [0, 1, 2].map((k) => {
      const [x, z] = CHAO[k], de = pulo && antes[k] ? this.k.buracos[k].clone().applyMatrix4(this.tronco.matrixWorld) : new THREE.Vector3(x, pulo ? 0.4 : 0.02, z);
      return { cabeca: k === 0, i: (k === 2 ? 1 : 0) as 0 | 1, lugar: 'chao' as const, p: de, v: new THREE.Vector3(), q: de.clone().add(new THREE.Vector3(k === 1 ? 0.18 : -0.19, 0, k === 1 ? 0.14 : 0.05)), w: new THREE.Vector3(), giro: 0, vg: 0, repouso: [-0.24, 0, 0][k] };
    });
    if (pulo) this.pecas.forEach((o, k) => this.lancar(o, CHAO[k][0], CHAO[k][1], 1.3 + 0.25 * k));
    this.fase = 'montando'; this.tf = 0; this.toques = 0; this.pronto = false; this.mao = this.puxando = null; this.vira = null;
  }
  /** Joga a peça até um ponto do chão, em arco. */
  private lancar(o: Peca, x: number, z: number, sobe: number): void {
    const voo = (sobe + Math.sqrt(sobe * sobe + 2 * PESO * Math.max(0, o.p.y))) / PESO;
    o.lugar = 'chao'; o.v.set((x - o.p.x) / voo, sobe, (z - o.p.z) / voo); o.w.copy(o.v).multiplyScalar(0.8); o.vg = -o.v.x * 6;
  }
  private get cabeca(): THREE.Object3D { const { b } = this; return b instanceof Figura ? b.cabeca : b.cab.grupo; }
  private em(b: Buraco): Peca | undefined { return this.pecas.find((o) => o.lugar === b); }
  private ponto(b: Buraco, em: THREE.Vector3): THREE.Vector3 { return em.copy(this.k.buracos[b]).applyMatrix4(this.tronco.matrixWorld); }
  /** Quão perto do dedo está a peça, em pixels. */
  private perto(o: Peca, x: number, y: number): number {
    if (o.cabeca) return this.longe(this.cabeca.localToWorld(v1.set(0, 0.28, 0)), x, y) - 22;
    const [ax, ay] = this.m.naTela(o.p), [bx, by] = this.m.naTela(o.q), dx = bx - ax, dy = by - ay, u = limitar(((x - ax) * dx + (y - ay) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1);
    return Math.hypot(ax + dx * u - x, ay + dy * u - y);
  }

  override pegar(x: number, y: number): void {
    this.quieto = 0;
    if (this.fase !== 'montando') return;
    const o = [...this.pecas].map((q) => [this.perto(q, x, y) + (typeof q.lugar === 'number' ? 14 : 0), q] as const).sort((a, b) => a[0] - b[0])[0];
    if (!o || o[0] > 44) return;
    this.inicio = [x, y];
    if (typeof o[1].lugar === 'number') { this.puxando = o[1]; return; }
    this.agarrar(o[1], x, y);
  }
  private agarrar(o: Peca, x: number, y: number): void {
    o.lugar = 'dedo'; this.mao = o; this.vira = null;
    this.seguir(x, y);
    if (o.cabeca) this.falar((['susto', 'duvida', 'oi'] as const)[Math.floor(Math.random() * 3)], { vol: 0.9 }); else for (let k = 0; k < 3; k++) this.falar('braco', { tom: k * 2, vol: 0.9 }, k * 0.08);
  }
  private seguir(x: number, y: number): void {
    // a peça fica um pouco acima do dedo, para dar para ver
    this.noPlano(x, y - 26, this.ponto(0, v2).setZ(0.12), this.dedo);
    this.dedo.y = Math.max(0.03, this.dedo.y - (this.mao?.cabeca ? 0.1 : 0));
  }
  override arrastar(x: number, y: number): void {
    this.quieto = 0;
    if (this.puxando && Math.hypot(x - this.inicio[0], y - this.inicio[1]) > 16) {
      const o = this.puxando;
      this.puxando = null; this.bateu = 0;
      if (typeof o.lugar === 'number') { const b = o.lugar; this.ponto(b, o.p); o.q.copy(o.p).y -= this.k.comprido * 0.9; o.v.set(0, 0, 0); o.w.set(0, 0, 0); this.m.dizer('salta', { vol: 0.8 }); this.agarrar(o, x, y); this.vira = b; }
    }
    if (!this.mao) return;
    this.seguir(x, y);
    // chegou perto do buraco certo, a peça entra sozinha. No errado, só passando bem em cima ou soltando ali: trocar as peças é brincadeira, não armadilha
    const c = this.alvo(x, y, 30), b = c !== null && this.mao.cabeca !== (c === 0) && this.alvo(x, y, 9) !== c ? null : c;
    if (this.vira !== null && (b === null || b !== this.vira) && this.alvo(x, y, 70) !== this.vira) this.vira = null;
    if (b !== null && b !== this.vira) this.encaixar(this.mao, b);
  }
  override soltar(x: number, y: number): void {
    this.puxando = null;
    const o = this.mao;
    if (!o) return;
    this.mao = null;
    const b = this.alvo(x, y, 62, o);
    if (b !== null) { this.encaixar(o, b); return; }
    o.lugar = 'chao'; o.v.clampLength(0, 1.6);
  }
  /** Buraco vazio mais perto da ponta da peça. */
  private alvo(x: number, y: number, raio: number, o = this.mao): Buraco | null {
    let melhor: Buraco | null = null, menor = raio;
    for (const b of [0, 1, 2] as const) {
      if (this.em(b)) continue;
      const d = Math.min(this.longe(this.ponto(b, v1), x, y - 26), o ? this.longe(this.ponto(b, v1), ...this.m.naTela(o.p)) : 99);
      if (d < menor) { menor = d; melhor = b; }
    }
    return melhor;
  }
  private encaixar(o: Peca, b: Buraco): void {
    this.mao = null; this.bateu = 0; this.quieto = 0;
    // os braços são iguais: o que entrou neste ombro passa a ser o deste lado
    if (!o.cabeca && b && o.i !== b - 1) { const outro = this.pecas.find((q) => !q.cabeca && q !== o)!; outro.i = o.i; o.i = (b - 1) as 0 | 1; }
    o.lugar = b;
    const certo = o.cabeca === (b === 0);
    this.m.dizer('encaixa', { tom: [0, 4, 7][3 - this.pecas.filter((q) => typeof q.lugar !== 'number').length - 1] ?? 7 });
    this.m.palco.tremer(0.25);
    if (!certo) this.falar(o.cabeca ? 'duvida' : 'braco', { tom: o.cabeca ? -3 : 4 }, 0.22);
    if (this.pecas.every((q) => typeof q.lugar === 'number')) { this.fase = this.pecas[0].lugar === 0 ? 'festa' : 'testa'; this.tf = 0; if (this.fase === 'festa') this.comemorar(); }
  }
  private comemorar(): void {
    this.estrelas(this.ponto(0, new THREE.Vector3()));
    this.m.dizer('consertou', {}, 0.3); this.falar('feliz', {}, 0.95);
    if (this.dono !== 'robo') { for (let k = 0; k < 3; k++) this.falar('passo', { vol: 0.7, tom: k * 2 }, 0.5 + k * 0.6); return; }
    for (let k = 0; k < 7; k++) { this.m.dizer('passoLata', { vol: 0.7, tom: k % 2 ? 3 : 0 }, 0.77 + k * 0.385); this.m.dizer('garra', { vol: 0.7, tom: k % 3 }, 0.58 + k * 0.385); }
  }
  override tocar(a: Alvo): boolean {
    if (this.fase === 'inteiro' && a.quem === this.dono && ++this.toques >= 3) {
      this.m.dizer('salta'); this.m.dizer('salta', { tom: 3 }, 0.09); this.m.dizer('salta', { tom: -3 }, 0.18); this.falar('susto', {}, 0.15);
      this.desmontar(true);
      return true;
    }
    // cutucar peça solta: ela pula um pouco
    if (this.fase === 'montando' && a.quem === this.dono) { const o = this.pecas.find((q) => q.lugar === 'chao' && (q.cabeca ? this.perto(q, ...this.m.naTela(a.ponto!)) < 20 : a.parte === 'mao')); if (o) { o.v.y = 0.8; o.w.y = 0.9; o.vg += 5; } }
    return false;
  }

  // ---------- peso, quique e balanço ----------
  private mover(o: Peca, dt: number): void {
    const n = Math.max(1, Math.ceil(dt * 180)), h = dt / n;
    for (let s = 0; s < n; s++) {
      if (o.lugar === 'dedo') {
        v1.subVectors(this.dedo, o.p);
        o.v.addScaledVector(v1, 420 * h).multiplyScalar(Math.exp(-32 * h));
      } else o.v.y -= PESO * h;
      o.p.addScaledVector(o.v, h);
      if (o.p.y < 0.012 && o.lugar === 'chao') {
        if (o.v.y < -0.45) { this.falar(o.cabeca ? 'cai' : 'passo', { vol: limitar(-o.v.y * 0.55, 0.2, 1), tom: o.cabeca ? -2 : 5 }); o.vg += (o.repouso > 0 ? -1 : 1) * 2.2; }
        o.p.y = 0.012; o.v.y *= -0.34; o.v.x *= 0.55; o.v.z *= 0.55; if (Math.abs(o.v.y) < 0.2) o.v.y = 0;
      }
      if (o.cabeca) {
        // pendurada, a cabeça balança; no chão, assenta torta
        const alvo = o.lugar === 'dedo' ? limitar(-o.v.x * 0.45, -0.6, 0.6) : o.repouso;
        o.vg += (-90 * (o.giro - alvo) - 7 * o.vg) * h; o.giro += o.vg * h;
        continue;
      }
      // a garra vai atrás do ombro como um pêndulo
      o.w.y -= PESO * h; o.w.multiplyScalar(Math.exp(-(o.lugar === 'chao' ? 5 : 1.6) * h)); o.q.addScaledVector(o.w, h);
      v1.subVectors(o.q, o.p); const l = v1.length() || 1e-4, quer = limitar(l, this.k.comprido * 0.86, this.k.comprido), erro = (quer - l) / l;
      if (Math.abs(erro) > 1e-6) { o.q.addScaledVector(v1, erro); o.w.addScaledVector(v1, erro / Math.max(h, 1e-3) * 0.9); }
      if (o.q.y < 0.035) { o.q.y = 0.035; if (o.w.y < 0) o.w.y *= -0.2; o.w.x *= 0.9; o.w.z *= 0.9; }
      o.w.clampLength(0, 4);
    }
    // cansou de esperar: a peça dá pulinhos na direção do corpo
    if (o.lugar === 'chao' && this.fase === 'montando' && this.quieto > 3.2 && !this.mao && o.v.y === 0) {
      const vez = Math.floor(this.quieto / 1.1) % 3, k = this.pecas.indexOf(o);
      if (vez === k && (this.quieto % 1.1) < dt * 1.5) { o.v.y = 0.75; o.vg += 3; if (!o.cabeca) o.w.y = 1.1; this.falar(o.cabeca ? 'duvida' : 'braco', { vol: 0.6, tom: o.cabeca ? 3 : 0 }); }
    }
  }

  avancar(dt: number, t: number): void {
    const { palco, quintal: q } = this.m, { b: r, k } = this;
    this.quieto += dt; this.tf += dt; this.bateu += dt;
    for (const o of this.pecas) if (typeof o.lugar !== 'number') this.mover(o, dt);
    if (this.fase === 'testa' && this.tf > 1.95) {
      // não serviu: as peças erradas saltam fora
      this.bateu = 0; this.m.dizer('salta', { tom: -2 }); this.falar('susto', { vol: 0.8 }, 0.1);
      for (const o of this.pecas) if (typeof o.lugar === 'number' && o.cabeca !== (o.lugar === 0)) {
        const b = o.lugar, lado = b === 1 ? -1 : b === 2 ? 1 : 0;
        this.ponto(b, o.p); if (!o.cabeca) o.q.copy(o.p).y += k.comprido * 0.9;
        this.lancar(o, o.cabeca ? -0.36 : 0.3 + 0.1 * lado, o.cabeca ? 0.4 : 0.42, 1.7);
      }
      this.fase = 'montando'; this.tf = 0;
    }
    if (this.fase === 'festa' && this.tf > k.festa) { this.fase = 'inteiro'; this.tf = 0; this.pronto = true; }

    // entrega ao boneco o lugar de cada peça
    const [cab, ...bracos] = this.pecas;
    if (cab.lugar === 0) r.solta.cabeca = null;
    else {
      const f = (r.solta.cabeca ??= { m: new THREE.Matrix4(), local: false });
      f.local = typeof cab.lugar === 'number';
      if (f.local) { const s = cab.lugar === 1 ? 1 : -1; f.m.compose(v1.copy(k.buracos[cab.lugar as Buraco]), q1.setFromEuler(e1.set((s * Math.PI) / 2, 0, 0)), v2.set(1, 1, 1)); }
      else f.m.compose(v1.copy(cab.p), q1.setFromEuler(e1.set(cab.giro, GIRO, 0.04, 'YXZ')), v2.setScalar(k.E));
    }
    for (const o of bracos) {
      if (o.lugar === o.i + 1) { r.solta.bracos[o.i] = null; continue; }
      const f = (r.solta.bracos[o.i] ??= { ombro: new THREE.Vector3(), pulso: new THREE.Vector3(), polo: new THREE.Vector3(), local: false });
      f.local = o.lugar === 0;
      if (f.local) {
        // braço no lugar da cabeça: olha em volta e coça onde deveria haver um rosto
        const u = this.fase === 'testa' ? this.tf : t, coca = this.fase === 'testa' ? janela(u, 1.0, 1.7, 0.12) : 0;
        const alto = k.buracos[0].y, L = k.comprido / k.E / 0.63; f.ombro.set(0, alto + 0.02, 0);
        f.pulso.set((0.22 + 0.1 * Math.sin(u * 7) * coca) * L, alto + misturar(0.55, 0.13, coca) * L, 0.2 * L * Math.sin(u * 5.2) * (1 - coca)); f.polo.set(-0.5, 0.2, 0.6);
      } else { f.ombro.copy(o.p); f.pulso.copy(o.q); f.polo.set(0.1, 1, 0.25); }
    }
    const naFesta = this.fase === 'festa' || this.fase === 'inteiro';
    k.aros.forEach((a, b) => {
      const vazio = !this.em(b as Buraco), chama = this.mao ? 0.55 + 0.45 * Math.sin(t * 9) : 0.12;
      a.visible = k.fundos[b].visible = vazio && !naFesta;
      (a.material as THREE.MeshStandardMaterial).emissiveIntensity = chama; a.scale.setScalar(this.mao ? 1.12 + 0.12 * Math.sin(t * 9) : 1);
    });
    if (r instanceof Figura) moverCorpo(r, dt, { t, camera: palco.camera.position, outro: this.mao?.p ?? null, pose: (g) => this.posarNovo(g, t) });
    else if (this.fase === 'festa') r.atualizar(dt, { anim: 'festa', t: Math.min(this.tf, DURACAO_ROBO.festa - 0.01), camera: palco.camera.position });
    else if (this.fase === 'inteiro') r.atualizar(dt, { anim: 'parado', t: this.tf, vez: 1, camera: palco.camera.position });
    else r.atualizar(dt, { anim: 'montagem', t, camera: palco.camera.position, ajuste: (x) => this.posar(x, t, r) });
    q.animar(dt, t, false);
  }

  /** Os sete novos falam pela pose comum. A cabeça, esteja onde estiver, continua olhando e reclamando. */
  private posarNovo(g: G.Gesto, t: number): void {
    const { p } = g, cab = this.pecas[0], B = Math.exp(-this.bateu * 7) * Math.cos(this.bateu * 34), u = this.tf, espera = suave((this.quieto - 2.6) / 0.4), solto = (i: 0 | 1) => this.pecas.find((o) => !o.cabeca && o.i === i)!.lugar !== i + 1;
    if (this.fase === 'festa') {
      const k = suave(u / 0.3), y = Math.abs(Math.sin((Math.min(u, 1.9) / 0.6) * Math.PI)); G.cara(g, u < 0.35 ? 'susto' : u < 1.9 ? 'gargalha' : 'orgulho'); G.encara(g, 0.8);
      if (u < 1.9) { p.y = 0.22 * y * k; p.amassa = 1 - 0.12 * (1 - y) * k; for (const i of [0, 1] as const) G.mao(g, i, 0.15, 0.85 + 0.08 * Math.sin(t * 17 + i), 0.45, k); } else G.naCintura(g, suave((u - 1.9) / 0.2));
      p.rabo = 0.6 * Math.sin(t * 8); return;
    }
    if (this.fase === 'inteiro') { G.cara(g, 'feliz', 0.6); G.encara(g, 0.8); return; }
    p.amassa = 1 - 0.14 * B; p.treme = 0.5 * Math.exp(-this.bateu * 5); p.p1r = 0.34 * espera * Math.max(0, Math.sin(t * 11));
    // presa no pescoço, ela vira para olhar; no chão ou na mão, só as pupilas correm
    this.cabeca.worldToLocal(this.mao && this.mao !== cab ? v1.copy(this.mao.p) : this.mao === cab ? this.ponto(0, v1) : v1.copy(this.m.palco.camera.position));
    p.olhoX = limitar(Math.atan2(v1.z, v1.x) * 1.1, -1, 1); p.olhoY = limitar(Math.atan2(v1.y - 0.3, Math.hypot(v1.x, v1.z)) * 1.1, -1, 1);
    if (this.mao === cab) G.cara(g, 'susto', 0.85); else if (typeof cab.lugar === 'number' && cab.lugar) G.cara(g, 'desconfiado'); else if (this.quieto > 3.2) G.cara(g, 'triste', 0.7); else G.cara(g, 'feliz', 0.5);
    if (this.mao) { p.rola = 0.12 * limitar(this.mao.p.x * 2, -1, 1); p.frente = 0.08; for (const i of [0, 1] as const) if (!solto(i)) G.mao(g, i, 0.75, 0.1 + 0.12 * Math.sin(t * 9), 0.25); }
    if (this.fase === 'testa') {
      const oi = janela(u, 0.35, 1.5, 0.1); if (u > 0.35 && u - 0.35 < 0.02) this.falar('duvida', { tom: -2 });
      for (const i of [0, 1] as const) if (!solto(i)) G.mao(g, i, 0.15, 0.8, 0.45 + 0.14 * Math.sin(u * 17), oi);
      p.rola = 0.1 * Math.sin(u * 9) * oi; p.treme = 1.4 * suave((u - 1.5) / 0.35); G.cara(g, u < 0.5 || u > 1.5 ? 'susto' : 'desconfiado');
    }
  }
  private posar(x: CtxRobo, t: number, r: Robo): void {
    const { p, m } = x, cab = this.pecas[0], B = Math.exp(-this.bateu * 7) * Math.cos(this.bateu * 34);
    p.amassa = 1 - 0.16 * B; p.cy = -0.05 * B; p.treme = 0.5 * Math.exp(-this.bateu * 5);
    const espera = suave((this.quieto - 2.6) / 0.4);
    p.p1r = 0.34 * espera * Math.max(0, Math.sin(t * 11));
    // para onde a cabeça olha, esteja ela onde estiver
    const alvo = this.mao && this.mao !== cab ? v1.copy(this.mao.p) : this.mao === cab ? this.ponto(0, v1) : v1.copy(this.m.palco.camera.position);
    r.cab.grupo.worldToLocal(alvo);
    p.olhoX = limitar(Math.atan2(alvo.z, alvo.x) * 1.1, -1, 1); p.olhoY = limitar(Math.atan2(alvo.y - 0.3, Math.hypot(alvo.x, alvo.z)) * 1.1, -1, 1);
    fazer(p, CARA.gentil, 0.7); x.boca = 'sorriso';
    if (this.mao === cab) { fazer(p, CARA.susto, 0.85); x.boca = 'ooo'; }
    else if (typeof cab.lugar === 'number' && cab.lugar) { fazer(p, CARA.desconfiado); x.boca = 'torta'; }
    else if (this.quieto > 3.2) { fazer(p, CARA.aflito, 0.6); x.boca = 'reta'; }
    // o corpo pede a peça que está no ar
    if (this.mao) { const lado = limitar(-this.mao.p.x * 2, -1, 1); p.rola = -0.12 * lado; p.frente = 0.08; }
    for (const o of this.pecas) {
      if (o.cabeca || o.lugar !== o.i + 1) { if (!o.cabeca) m[o.i].garra = o.lugar === 'dedo' ? 0.5 + 0.5 * Math.sin(t * 26) : 0.3 + 0.3 * Math.max(0, Math.sin(t * 13)) * espera; continue; }
      if (this.mao) { const a = r.raiz.worldToLocal(v2.copy(this.mao.p)); mao(m[o.i], { esp: 'raiz', x: limitar(a.x * 0.55 + 0.2, 0.1, 0.8), y: limitar(a.y, 0.4, 1.5), z: limitar(a.z * 0.7, -0.95, 0.95), garra: 0.5 + 0.5 * Math.sin(t * 17) }); }
    }
    if (this.fase === 'testa') {
      const u = this.tf, oi = janela(u, 0.35, 1.5, 0.1);
      if (u > 0.35 && u - 0.35 < 0.02) this.m.dizer('bipDuvida', { tom: -2 });
      for (const o of this.pecas) if (!o.cabeca && o.lugar === o.i + 1) mao(m[o.i], oi > 0.4 ? { ...ERGUIDA, z: (o.i ? -1 : 1) * (0.92 + 0.12 * Math.sin(u * 17)), garra: 0.6 } : {});
      p.rola = 0.1 * Math.sin(u * 9) * oi; fazer(p, u < 0.5 ? CARA.susto : CARA.desconfiado); x.boca = u < 0.5 ? 'ooo' : 'torta';
      p.treme = 1.4 * suave((u - 1.5) / 0.35); if (u > 1.5) { fazer(p, CARA.aflito); x.boca = 'ooo'; }
    }
    }
}
