// Encaixar: o robô veio desmontado. Qualquer peça entra em qualquer buraco, e ele tenta funcionar assim mesmo.
import * as THREE from 'three';
import { BRACO, TRONCO } from '../../../bonecos/robo/partes';
import type { CtxRobo } from '../../../bonecos/robo/modelo';
import { CARAS_ROBO as CARA } from '../../../bonecos/robo/rosto';
import { DURACAO_ROBO } from '../../../bonecos/robo/tempos';
import { ERGUIDA, mao } from '../../../bonecos/robo/gestos';
import { fazer } from '../../../bonecos/boneco';
import { janela, limitar, misturar, suave } from '../../../nucleo/matematica';
import { malha, material } from '../../../nucleo/pecas';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';

const E = 0.42, GIRO = -1.5, COMPRIDO = (BRACO.cima + BRACO.baixo) * 0.985 * E, PESO = 5.2;
/** 0 é o pescoço; 1 e 2, os ombros. */
type Buraco = 0 | 1 | 2;
interface Peca {
  cabeca: boolean; i: 0 | 1; lugar: 'chao' | 'dedo' | Buraco;
  /** Ponta que encaixa e, no braço, a ponta da garra. */
  p: THREE.Vector3; v: THREE.Vector3; q: THREE.Vector3; w: THREE.Vector3;
  giro: number; vg: number; repouso: number;
}
const BURACOS: readonly THREE.Vector3[] = [new THREE.Vector3(0, TRONCO.alto + 0.03, 0), new THREE.Vector3(0, TRONCO.ombro[1], 0.5), new THREE.Vector3(0, TRONCO.ombro[1], -0.5)];
const CHAO: [number, number][] = [[-0.34, 0.36], [0.26, 0.32], [0.1, 0.54]];
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();

export class Encaixar extends Gesto {
  get dica(): string { return this.fase === 'inteiro' ? 'Cutuque três vezes para desmontar' : this.fase === 'festa' ? 'Consertado!' : this.fase === 'testa' ? 'Será que assim funciona?' : 'Arraste cada peça até um buraco'; }
  readonly enquadro = { x: 0, y: 0.35, z: 0.1, meiaLargura: 0.585, meiaAltura: 0.52, elevacao: 0.24 };
  private pecas: Peca[] = [];
  private mao: Peca | null = null; private puxando: Peca | null = null;
  private dedo = new THREE.Vector3(); private inicio = [0, 0]; private vira: Buraco | null = null;
  private fase: 'montando' | 'testa' | 'festa' | 'inteiro' = 'montando';
  private tf = 0; private bateu = 9; private toques = 0;
  private aros: THREE.Mesh[] = []; private fundos: THREE.Mesh[] = [];

  entrar(): void {
    const { robo: r } = this.m;
    r.raiz.visible = r.cenario.visible = true;
    r.escala = E; r.casa.x = 0; r.casa.z = 0; r.casa.giro = GIRO;
    r.reiniciar();
    if (!this.aros.length) {
      const aro = new THREE.TorusGeometry(0.115, 0.024, 10, 28), fundo = new THREE.CircleGeometry(0.1, 24);
      BURACOS.forEach((b, k) => {
        const a = malha(aro, material('#19c3b2', 0.35, { emissive: '#19c3b2', emissiveIntensity: 0 })), f = malha(fundo, material('#141a2b', 0.9));
        for (const o of [a, f]) { o.position.copy(b); if (k) o.position.z -= Math.sign(b.z) * 0.032; else o.position.y -= 0.02; o.rotation.set(k ? (b.z > 0 ? 0 : Math.PI) : -Math.PI / 2, 0, 0); o.castShadow = false; }
        f.position.addScaledVector(b.clone().setY(k ? 0 : b.y).normalize(), 0.004);
        a.userData.avulso = f.userData.avulso = true; this.aros.push(a); this.fundos.push(f); r.tronco.grupo.add(a, f);
      });
    }
    this.desmontar(false);
  }
  sair(): void {
    const { robo: r } = this.m;
    r.solta.cabeca = null; r.solta.bracos = [null, null];
    r.raiz.visible = r.cenario.visible = false;
    for (const o of [...this.aros, ...this.fundos]) o.visible = false;
    this.mao = null;
  }

  /** Espalha as peças na grama. Com `pulo`, elas saltam de onde estão. */
  private desmontar(pulo: boolean): void {
    const antes = this.pecas;
    this.pecas = [0, 1, 2].map((k) => {
      const [x, z] = CHAO[k], de = pulo && antes[k] ? BURACOS[k].clone().applyMatrix4(this.m.robo.tronco.grupo.matrixWorld) : new THREE.Vector3(x, pulo ? 0.4 : 0.02, z);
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
  private em(b: Buraco): Peca | undefined { return this.pecas.find((o) => o.lugar === b); }
  private ponto(b: Buraco, em: THREE.Vector3): THREE.Vector3 { return em.copy(BURACOS[b]).applyMatrix4(this.m.robo.tronco.grupo.matrixWorld); }
  /** Quão perto do dedo está a peça, em pixels. */
  private perto(o: Peca, x: number, y: number): number {
    if (o.cabeca) return this.longe(this.m.robo.ponto('cabeca', 0, 0.28, 0, v1), x, y) - 22;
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
    if (o.cabeca) this.m.dizer(this.m.sortear(['bipSusto', 'bipDuvida', 'bipOi']), { vol: 0.9 }); else for (let k = 0; k < 3; k++) this.m.dizer('garra', { tom: k * 2, vol: 0.9 }, k * 0.08);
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
      if (typeof o.lugar === 'number') { const b = o.lugar; this.ponto(b, o.p); o.q.copy(o.p).y -= COMPRIDO * 0.9; o.v.set(0, 0, 0); o.w.set(0, 0, 0); this.m.dizer('salta', { vol: 0.8 }); this.agarrar(o, x, y); this.vira = b; }
    }
    if (!this.mao) return;
    this.seguir(x, y);
    // chegou perto do buraco: a peça entra sozinha
    const b = this.alvo(x, y, 30);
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
    if (!certo) this.m.dizer(o.cabeca ? 'bipDuvida' : 'garra', { tom: o.cabeca ? -3 : 4 }, 0.22);
    if (this.pecas.every((q) => typeof q.lugar === 'number')) { this.fase = this.pecas[0].lugar === 0 ? 'festa' : 'testa'; this.tf = 0; if (this.fase === 'festa') this.comemorar(); }
  }
  private comemorar(): void {
    this.estrelas(this.ponto(0, new THREE.Vector3()));
    this.m.dizer('consertou', {}, 0.3); this.m.dizer('bipContente', {}, 0.95);
    for (let k = 0; k < 7; k++) { this.m.dizer('passoLata', { vol: 0.7, tom: k % 2 ? 3 : 0 }, 0.77 + k * 0.385); this.m.dizer('garra', { vol: 0.7, tom: k % 3 }, 0.58 + k * 0.385); }
  }
  override tocar(a: Alvo): boolean {
    if (this.fase === 'inteiro' && a.quem === 'robo' && ++this.toques >= 3) {
      this.m.dizer('salta'); this.m.dizer('salta', { tom: 3 }, 0.09); this.m.dizer('salta', { tom: -3 }, 0.18); this.m.dizer('bipSusto', {}, 0.15);
      this.desmontar(true);
      return true;
    }
    // cutucar peça solta: ela pula um pouco
    if (this.fase === 'montando' && a.quem === 'robo') { const o = this.pecas.find((q) => q.lugar === 'chao' && (q.cabeca ? this.perto(q, ...this.m.naTela(a.ponto!)) < 20 : a.parte === 'mao')); if (o) { o.v.y = 0.8; o.w.y = 0.9; o.vg += 5; } }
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
        if (o.v.y < -0.45) { this.m.dizer(o.cabeca ? 'lata' : 'passoLata', { vol: limitar(-o.v.y * 0.55, 0.2, 1), tom: o.cabeca ? -2 : 5 }); o.vg += (o.repouso > 0 ? -1 : 1) * 2.2; }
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
      v1.subVectors(o.q, o.p); const l = v1.length() || 1e-4, quer = limitar(l, COMPRIDO * 0.86, COMPRIDO), erro = (quer - l) / l;
      if (Math.abs(erro) > 1e-6) { o.q.addScaledVector(v1, erro); o.w.addScaledVector(v1, erro / Math.max(h, 1e-3) * 0.9); }
      if (o.q.y < 0.035) { o.q.y = 0.035; if (o.w.y < 0) o.w.y *= -0.2; o.w.x *= 0.9; o.w.z *= 0.9; }
      o.w.clampLength(0, 4);
    }
    // cansou de esperar: a peça dá pulinhos na direção do corpo
    if (o.lugar === 'chao' && this.fase === 'montando' && this.quieto > 3.2 && !this.mao && o.v.y === 0) {
      const vez = Math.floor(this.quieto / 1.1) % 3, k = this.pecas.indexOf(o);
      if (vez === k && (this.quieto % 1.1) < dt * 1.5) { o.v.y = 0.75; o.vg += 3; if (!o.cabeca) o.w.y = 1.1; this.m.dizer(o.cabeca ? 'bipDuvida' : 'garra', { vol: 0.6, tom: o.cabeca ? 3 : 0 }); }
    }
  }

  avancar(dt: number, t: number): void {
    const { robo: r, palco, quintal: q } = this.m;
    this.quieto += dt; this.tf += dt; this.bateu += dt;
    for (const o of this.pecas) if (typeof o.lugar !== 'number') this.mover(o, dt);
    if (this.fase === 'testa' && this.tf > 1.95) {
      // não serviu: as peças erradas saltam fora
      this.bateu = 0; this.m.dizer('salta', { tom: -2 }); this.m.dizer('bipSusto', { vol: 0.8 }, 0.1);
      for (const o of this.pecas) if (typeof o.lugar === 'number' && o.cabeca !== (o.lugar === 0)) {
        const b = o.lugar, lado = b === 1 ? -1 : b === 2 ? 1 : 0;
        this.ponto(b, o.p); if (!o.cabeca) o.q.copy(o.p).y += COMPRIDO * 0.9;
        this.lancar(o, o.cabeca ? -0.36 : 0.3 + 0.1 * lado, o.cabeca ? 0.4 : 0.42, 1.7);
      }
      this.fase = 'montando'; this.tf = 0;
    }
    if (this.fase === 'festa' && this.tf > DURACAO_ROBO.festa) { this.fase = 'inteiro'; this.tf = 0; this.pronto = true; }

    // entrega ao boneco o lugar de cada peça
    const [cab, ...bracos] = this.pecas;
    if (cab.lugar === 0) r.solta.cabeca = null;
    else {
      const f = (r.solta.cabeca ??= { m: new THREE.Matrix4(), local: false });
      f.local = typeof cab.lugar === 'number';
      if (f.local) { const s = cab.lugar === 1 ? 1 : -1; f.m.compose(v1.set(0, TRONCO.ombro[1], s * 0.5), q1.setFromEuler(e1.set((s * Math.PI) / 2, 0, 0)), v2.set(1, 1, 1)); }
      else f.m.compose(v1.copy(cab.p), q1.setFromEuler(e1.set(cab.giro, GIRO, 0.04, 'YXZ')), v2.setScalar(E));
    }
    for (const o of bracos) {
      if (o.lugar === o.i + 1) { r.solta.bracos[o.i] = null; continue; }
      const f = (r.solta.bracos[o.i] ??= { ombro: new THREE.Vector3(), pulso: new THREE.Vector3(), polo: new THREE.Vector3(), local: false });
      f.local = o.lugar === 0;
      if (f.local) {
        // braço no lugar da cabeça: olha em volta e coça onde deveria haver um rosto
        const u = this.fase === 'testa' ? this.tf : t, coca = this.fase === 'testa' ? janela(u, 1.0, 1.7, 0.12) : 0;
        f.ombro.set(0, TRONCO.alto + 0.05, 0);
        f.pulso.set(0.22 + 0.1 * Math.sin(u * 7) * coca, TRONCO.alto + misturar(0.58, 0.16, coca), 0.2 * Math.sin(u * 5.2) * (1 - coca)); f.polo.set(-0.5, 0.2, 0.6);
      } else { f.ombro.copy(o.p); f.pulso.copy(o.q); f.polo.set(0.1, 1, 0.25); }
    }
    const naFesta = this.fase === 'festa' || this.fase === 'inteiro';
    this.aros.forEach((a, b) => {
      const vazio = !this.em(b as Buraco), chama = this.mao ? 0.55 + 0.45 * Math.sin(t * 9) : 0.12;
      a.visible = this.fundos[b].visible = vazio && !naFesta;
      (a.material as THREE.MeshStandardMaterial).emissiveIntensity = chama; a.scale.setScalar(this.mao ? 1.12 + 0.12 * Math.sin(t * 9) : 1);
    });
    if (this.fase === 'festa') r.atualizar(dt, { anim: 'festa', t: Math.min(this.tf, DURACAO_ROBO.festa - 0.01), camera: palco.camera.position });
    else if (this.fase === 'inteiro') r.atualizar(dt, { anim: 'parado', t: this.tf, vez: 1, camera: palco.camera.position });
    else r.atualizar(dt, { anim: 'montagem', t, camera: palco.camera.position, ajuste: (x) => this.posar(x, t) });
    q.animar(dt, t, false);
  }

  private posar(x: CtxRobo, t: number): void {
    const { p, m } = x, cab = this.pecas[0], r = this.m.robo, B = Math.exp(-this.bateu * 7) * Math.cos(this.bateu * 34);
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
      if (this.mao) { const a = this.m.robo.raiz.worldToLocal(v2.copy(this.mao.p)); mao(m[o.i], { esp: 'raiz', x: limitar(a.x * 0.55 + 0.2, 0.1, 0.8), y: limitar(a.y, 0.4, 1.5), z: limitar(a.z * 0.7, -0.95, 0.95), garra: 0.5 + 0.5 * Math.sin(t * 17) }); }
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
