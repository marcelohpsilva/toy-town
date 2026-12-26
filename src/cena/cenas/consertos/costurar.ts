// Costurar: a barriga do urso abriu e o algodão está saindo. O dedo leva a agulha de furo em furo; ele dorme e sente cócegas.
import * as THREE from 'three';
import { barriga } from '../../../bonecos/urso/partes';
import type { CtxUrso } from '../../../bonecos/urso/modelo';
import { balanco, mao, ronco } from '../../../bonecos/urso/gestos';
import { CARAS_URSO as CARA } from '../../../bonecos/urso/rosto';
import { fazer } from '../../../bonecos/boneco';
import { aproximar, janela, limitar, misturar, suave, trilha } from '../../../nucleo/matematica';
import { ACO, Cola, comPele, encaixe, grupo, malha, material, pelucia, verniz } from '../../../nucleo/pecas';
import { Tubo } from '../../../nucleo/tubo';
import type { Alvo } from '../cena';
import { Gesto } from './gesto';

const FUROS = 7, ALTO = 0.4, BAIXO = -0.66, LADO = 0.2, LINHA = '#d9273a', E = 0.42;
/** Folga da ponta da agulha em relação ao dedo, em pixels: assim dá para ver onde ela entra. */
const FOLGA_X = -10, FOLGA_Y = -58, PERTO = 25;
const NOTAS = [0, 2, 4, 5, 7, 9, 12];
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);

/** Raio da barriga perto da costura, numa tabela: a forma é cara demais para recalcular a cada quadro. */
const LATS = 40, LONS = 12, LON = 0.3, LAT0 = -0.9, LAT1 = 0.65;
let tabela: Float32Array | null = null;
function raio(lon: number, lat: number): number {
  if (!tabela) {
    tabela = new Float32Array((LATS + 1) * (LONS + 1));
    for (let i = 0; i <= LATS; i++) for (let j = 0; j <= LONS; j++) { const la = misturar(LAT0, LAT1, i / LATS), lo = misturar(-LON, LON, j / LONS); tabela[i * (LONS + 1) + j] = barriga(v.set(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo))); }
  }
  const a = limitar(((lat - LAT0) / (LAT1 - LAT0)) * LATS, 0, LATS - 1e-3), b = limitar(((lon + LON) / (2 * LON)) * LONS, 0, LONS - 1e-3), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, L = LONS + 1, T = tabela;
  return misturar(misturar(T[i * L + j], T[i * L + j + 1], g), misturar(T[(i + 1) * L + j], T[(i + 1) * L + j + 1], g), f);
}
/** Ponto na barriga, `sobe` acima do tecido claro. */
function pano(lon: number, lat: number, sobe: number, em: THREE.Vector3): THREE.Vector3 {
  const r = raio(lon, lat) + 0.012 + sobe;
  return em.set(Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r);
}
const curva = (u: number): number => 0.035 * Math.sin(u * 7.3);
const latDe = (u: number): number => misturar(ALTO, BAIXO, u);

function agulha(m: THREE.Material): THREE.Group {
  // ponta em y = 0, corpo para cima
  const c = new Cola(), aco = '#e9f0f7', perfil = [[0, 0], [0.0035, 0.018], [0.0066, 0.05], [0.007, 0.125], [0.0085, 0.142]].map(([r, y]) => new THREE.Vector2(r, y));
  c.por(new THREE.LatheGeometry(perfil, 14), aco, undefined, ACO);
  c.por(new THREE.TorusGeometry(0.0105, 0.0042, 8, 20), aco, encaixe(0, 0.158, 0, 0, 0, 0, 1, 1.75, 1), ACO);
  return grupo(0, 0, 0, malha(c.geometria(), m));
}
/** Laço de fita que segura a costura. */
function laco(): THREE.Mesh {
  const c = new Cola(), aba = new THREE.TorusGeometry(0.052, 0.0135, 7, 22);
  for (const s of [1, -1]) {
    c.por(aba, LINHA, encaixe(0.012, 0.012, s * 0.056, s * 0.35, Math.PI / 2 - s * 0.35, 0, 1, 0.68, 1));
    c.por(new THREE.CapsuleGeometry(0.011, 0.09, 3, 8), LINHA, encaixe(0.006, -0.052, s * 0.036, -s * 0.5, 0, 0));
  }
  c.por(new THREE.SphereGeometry(0.022, 12, 9), LINHA, [0.014, 0, 0]);
  return malha(comPele(c.geometria()), pelucia({}, 0.5, 0.05));
}

export class Costurar extends Gesto {
  get dica(): string { return this.fase === 'aberto' ? (this.dados ? 'Continue até o último furo' : 'Leve a agulha de furo em furo') : this.fase === 'aperta' ? 'Agora ele vai respirar fundo…' : this.fase === 'estourou' ? 'Não aguentou' : 'Costurado. Não cutuque a barriga'; }
  readonly enquadro = { x: 0, y: 0.375, z: 0, meiaLargura: 0.225, meiaAltura: 0.305, elevacao: 0.12 };
  private corpo: THREE.Group | null = null;
  private fundo = new THREE.BufferGeometry(); private beiras: Tubo[] = []; private fio = new Tubo(FUROS * 6 + 16, 7, () => LINHA);
  private tufos: THREE.Mesh[] = []; private furos: THREE.Group[] = []; private no!: THREE.Mesh; private agulha!: THREE.Group;
  private fase: 'aberto' | 'aperta' | 'inteiro' | 'estourou' = 'aberto';
  private tf = 0; private dados = 0; private consertos = 0; private toques = 0;
  /** Quanto cada trecho ainda está aberto, e quanto os furos se juntaram. */
  private abre = new Float32Array(FUROS + 1).fill(1); private junta = 0;
  private ponta = new THREE.Vector3(); private alvo = new THREE.Vector3(); private antes = new THREE.Vector3(); private segura = false; private espeta = 9; private furado = -1;
  private riu = -9; private comichao = 0; private espirro = 9; private agora = 0; private xy = [0, 0]; private pousada = true;

  entrar(): void {
    const { urso: u } = this.m;
    u.raiz.visible = u.cenario.visible = true;
    u.escala = E; u.casa.x = u.casa.z = 0; u.casa.giro = -Math.PI / 2;
    u.reiniciar();
    if (!this.corpo) this.montar();
    this.corpo!.visible = this.agulha.visible = true;
    this.fio.pontos.fill(0);
    this.rasgar();
  }
  sair(): void { const { urso: u } = this.m; u.raiz.visible = u.cenario.visible = false; if (this.corpo) this.corpo.visible = this.agulha.visible = false; }

  private montar(): void {
    const b = this.m.urso.tronco.barriga, N = 26, g = this.fundo, idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    const buraco = malha(g, new THREE.MeshBasicMaterial({ color: '#5a2413', side: THREE.DoubleSide })); buraco.castShadow = false;
    const lado = pelucia({}, 0.35, 0.08);
    this.beiras = [0, 1].map(() => { const t = new Tubo(N, 7, () => '#e6cd9c'); comPele(t.geometria, (i) => [0, i * 0.01, (i % 7) * 0.02]); t.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); return t; });
    // algodão: cada tufo é um punhado de bolinhas
    const la = material('#fffdf8', 1, { emissive: '#fff6e6', emissiveIntensity: 0.16 });
    this.tufos = Array.from({ length: 6 }, (_, k) => {
      const c = new Cola();
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, r = i ? 0.034 : 0; c.por(new THREE.IcosahedronGeometry(0.03 + 0.012 * ((i * 7 + k * 3) % 5) / 4, 2), '#ffffff', [0.012 * ((i * 3 + k) % 3), Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
      const m = malha(c.geometria(), la); m.userData.parte = 'algodao'; return m;
    });
    const furoG = new THREE.CircleGeometry(0.013, 16), aroG = new THREE.TorusGeometry(0.019, 0.0052, 8, 22), escuro = new THREE.MeshBasicMaterial({ color: '#4a1f12' });
    this.furos = Array.from({ length: FUROS }, () => { const f = malha(furoG, escuro), a = malha(aroG, new THREE.MeshBasicMaterial({ color: '#c98f4e' })); f.castShadow = a.castShadow = a.receiveShadow = false; return grupo(0, 0, 0, f, a); });
    this.no = laco();
    const linha = malha(this.fio.geometria, material(0xffffff, 0.7, { vertexColors: true }));
    this.fio.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
    this.corpo = grupo(0, 0, 0, buraco, ...this.beiras.map((t) => malha(t.geometria, lado)), ...this.tufos, ...this.furos, this.no, linha);
    this.corpo.traverse((o) => { o.userData.parte ??= 'barriga'; }); this.corpo.userData.avulso = true;
    b.add(this.corpo);
    this.agulha = agulha(verniz(this.m.reflexo));
    this.agulha.scale.setScalar(1.05);
    this.agulha.traverse((o) => { o.raycast = () => {}; });
    this.m.quintal.cena.add(this.agulha);
  }

  private rasgar(): void {
    this.fase = 'aberto'; this.tf = 0; this.dados = 0; this.toques = 0; this.quieto = 0; this.pronto = false; this.abre.fill(1); this.junta = 0; this.segura = false; this.pousada = true; this.furado = -1;
    this.m.urso.raiz.updateMatrixWorld(true);
    this.descansar(this.alvo); this.ponta.copy(this.alvo);
  }
  private furo(k: number, em: THREE.Vector3, sobe = 0.004): THREE.Vector3 {
    const u = k / (FUROS - 1), s = k % 2 ? 1 : -1;
    return pano(curva(u) + s * LADO * (1 - 0.42 * this.junta), latDe(u), sobe, em);
  }
  private furoNoMundo(k: number, em: THREE.Vector3): THREE.Vector3 { return this.m.urso.tronco.barriga.localToWorld(this.furo(k, em)); }
  /** Onde a agulha espera quando ninguém a segura: perto do próximo furo. */
  private descansar(em: THREE.Vector3): THREE.Vector3 {
    const k = Math.min(this.dados, FUROS - 1);
    this.furoNoMundo(k, em); em.x += k % 2 ? -0.035 : 0.035; em.z += 0.035; em.y += 0.01;
    return em;
  }
  /** Abertura do rasgo na altura `u`. */
  private aberto(u: number): number {
    const x = u * (FUROS - 1), i = Math.min(FUROS - 2, Math.floor(x)), f = x - i;
    return misturar(this.abre[i], this.abre[i + 1], suave(f)) * Math.sin(Math.PI * limitar(0.02 + 0.96 * u, 0, 1)) ** 0.65;
  }

  // ---------- dedo ----------
  private seguir(x: number, y: number): void {
    const frente = this.m.urso.tronco.barriga.localToWorld(v.set(0.49, 0, 0));
    frente.z += 0.012;
    this.noPlano(x + FOLGA_X, y + FOLGA_Y, frente, this.alvo);
  }
  override pegar(x: number, y: number): void {
    if (this.fase !== 'aberto' || this.espirro < 1.2) return;
    this.segura = true; this.quieto = 0; this.xy = [x, y]; this.antes.set(x + FOLGA_X, y + FOLGA_Y, 0);
    this.seguir(x, y);
  }
  override arrastar(x: number, y: number): void {
    if (!this.segura) return;
    const { m } = this;
    this.quieto = 0;
    this.seguir(x, y);
    const ax = this.antes.x, ay = this.antes.y, bx = x + FOLGA_X, by = y + FOLGA_Y, anda = Math.hypot(bx - ax, by - ay);
    this.antes.set(bx, by, 0); this.pousada = false;
    // passou por cima do próximo furo, mesmo depressa: entrou
    while (this.dados < FUROS) {
      const [px, py] = m.naTela(this.furoNoMundo(this.dados, v)), dx = bx - ax, dy = by - ay, u = limitar(((px - ax) * dx + (py - ay) * dy) / Math.max(1e-3, dx * dx + dy * dy), 0, 1);
      if (Math.hypot(ax + dx * u - px, ay + dy * u - py) > PERTO) break;
      this.furar();
    }
    if (this.fase !== 'aberto') return;
    // agulha passeando pelo nariz: isso não vai acabar bem
    const nariz = m.urso.ventas, noNariz = this.longe(nariz, bx, by) < 34;
    this.comichao = noNariz ? this.comichao + anda * 0.012 : Math.max(0, this.comichao - 0.02);
    if (this.comichao > 1) { this.espirrar(); return; }
    // roçar a barriga faz cócegas
    if (anda > 5 && this.agora - this.riu > 1.5 && m.tocarEm(bx, by).parte === 'barriga') this.rir(0.8);
  }
  override soltar(x: number, y: number): void { this.segura = false; if (this.fase === 'aberto' && !this.pousada && Math.hypot(x - this.xy[0], y - this.xy[1]) > 9) this.alvo.copy(this.ponta); else this.descansar(this.alvo); }
  private rir(vol: number): void { this.riu = this.agora; this.m.dizer('urRisada', { vol }); }

  private furar(): void {
    const { m } = this, k = this.dados++;
    this.espeta = 0; this.furado = k;
    m.dizer('fura', { tom: NOTAS[k] }); m.dizer('linha', { vol: 0.85, tom: NOTAS[k] * 0.5 }, 0.05);
    for (let i = 0; i < k; i++) this.abre[i] = Math.min(this.abre[i], 0.42);
    m.sopros.soltar('algodao', this.furoNoMundo(k, v), w.set(k % 2 ? -0.6 : 0.6, 0.7, 0.6), 0.6);
    if (k === 2 || k === 4) this.rir(0.9);
    if (this.dados === FUROS) {
      this.fase = 'aperta'; this.tf = 0; this.segura = false;
      m.dizer('esticaPano', {}, 0.18); m.dizer('no', {}, 0.5); m.dizer('consertou', {}, 0.62); m.dizer('urContente', { vol: 0.9 }, 0.95); m.dizer('ronco', { vol: 1.15 }, 2.3);
      for (let i = 0; i < 4; i++) m.dizer('esticaPano', { vol: 0.55 + 0.12 * i, tom: 2 + 2 * i }, 2.7 + 0.27 * i);
    }
  }
  private espirrar(): void {
    const { m } = this;
    this.comichao = 0; this.espirro = 0; this.segura = false;
    m.dizer('urAh'); m.dizer('tchum', {}, 0.95); m.palco.tremer(0.1);
  }
  override tocar(a: Alvo): boolean {
    if (a.quem !== 'urso') return false;
    if (a.parte === 'algodao') { this.m.sopros.soltar('algodao', a.ponto!, new THREE.Vector3(0, 0.8, 0.8), 0.9); this.m.dizer('fumf', { vol: 0.6, tom: 6 }); return true; }
    if (this.fase === 'inteiro' && a.parte === 'barriga' && ++this.toques >= 3) { this.estourar(); return true; }
    if (a.parte === 'barriga') { this.riu = this.agora; if (this.fase === 'inteiro') this.m.dizer('esticaPano', { vol: 0.7, tom: 4 }); }
    return false;
  }
  private estourar(): void {
    const { m } = this;
    this.fase = 'estourou'; this.tf = 0; this.pronto = false; this.abre.fill(1); this.junta = 0;
    m.dizer('descostura'); m.dizer('fumf', { tom: 3 }, 0.32); m.dizer('urAcordou', {}, 0.5); m.palco.tremer(0.5);
    for (let k = 0; k < FUROS; k++) m.sopros.soltar('algodao', this.furoNoMundo(k, v), new THREE.Vector3(k % 2 ? -1 : 1, 0.7, 1.1), 1.3);
  }

  avancar(dt: number, t: number): void {
    const { urso: u, palco, quintal: Q } = this.m;
    this.agora = t; this.quieto += dt; this.tf += dt; this.espeta += dt;
    const e0 = this.espirro; this.espirro += dt;
    if (e0 < 0.95 && this.espirro >= 0.95) { palco.tremer(0.9); for (let k = 0; k < FUROS; k += 1) this.m.sopros.soltar('algodao', this.furoNoMundo(k, v), new THREE.Vector3(k % 2 ? -0.8 : 0.8, 0.5, 1.4), 1.2); }
    if (this.fase === 'aperta') {
      const f = trilha(this.tf, 0.18, 0, 0.55, 1);
      for (let i = 0; i <= FUROS; i++) this.abre[i] = Math.min(this.abre[i], 1 - f);
      this.junta = f;
      if (this.tf - dt < 0.55 && this.tf >= 0.55) { this.estrelas(this.furoNoMundo(3, new THREE.Vector3()), 8); this.no.scale.setScalar(0.01); }
      // de vez em quando, a respirada seguinte é grande demais para a costura
      if (this.tf > 3.62 && this.consertos % 4 === 2) { this.consertos++; this.estourar(); }
      else if (this.tf > 5) { this.fase = 'inteiro'; this.tf = 0; this.pronto = true; this.consertos++; }
    }
    if (this.fase === 'estourou' && this.tf > 1.9) this.rasgar();
    u.atualizar(dt, { anim: 'costura', t, camera: palco.camera.position, ajuste: (x) => this.posar(x, t) });
    this.costurar(dt, t);
    Q.animar(dt, t, false);
  }

  // ---------- pano, linha e agulha ----------
  private costurar(dt: number, t: number): void {
    const b = this.m.urso.tronco.barriga, N = 26, p = this.fundo.getAttribute('position') as THREE.BufferAttribute, sopro = 0.5 + 0.5 * Math.sin(t * 2.1);
    b.updateWorldMatrix(true, false);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), la = latDe(u), a = this.aberto(u), l = 0.13 * a, c = curva(u);
      for (const [j, s] of [[0, -1], [1, 0], [2, 1]] as const) { pano(c + s * l, la, 0.0035, v); p.setXYZ(i * 3 + j, v.x, v.y, v.z); }
      for (const [j, s] of [[0, -1], [1, 1]] as const) { pano(c + s * (l + 0.022), la, 0.004 + 0.012 * a, v); this.beiras[j].ponto(i, v.x, v.y, v.z); }
    }
    p.needsUpdate = true;
    for (const x of this.beiras) x.refazer((u) => 0.0145 * Math.min(1, 0.25 + 8 * Math.min(u, 1 - u)));
    this.tufos.forEach((o, k) => {
      const u = (k + 0.7) / (this.tufos.length + 0.4), a = this.aberto(u);
      pano(curva(u) + 0.05 * Math.sin(k * 2.6) * a, latDe(u), -0.012 + 0.03 * a + 0.006 * sopro * a, o.position);
      o.scale.setScalar(Math.max(0.001, 0.25 + 0.95 * a) * suave(a * 6)); o.rotation.set(k * 1.3, 0, k); o.visible = a > 0.03;
    });
    this.furos.forEach((o, k) => {
      this.furo(k, o.position, 0.002);
      n.copy(o.position).setY(o.position.y * 0.8).normalize(); o.quaternion.setFromUnitVectors(Z, n);
      const vez = k === this.dados && this.fase === 'aberto', aro = o.children[1] as THREE.Mesh;
      (aro.material as THREE.MeshBasicMaterial).color.set(vez ? '#ff4b3a' : '#c98f4e');
      aro.scale.setScalar(vez ? 1.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * 8)) : 1); aro.visible = k >= this.dados; o.visible = this.junta < 0.98;
    });

    // agulha
    if (!this.segura && this.fase === 'aberto' && this.espirro > 1.5) {
      this.descansar(w); if (this.quieto > 1.2) this.alvo.lerp(w, aproximar(4, dt));
      // cansou de esperar: a agulha mostra o caminho
      if (this.quieto > 2.6) { const k = janela((this.quieto - 2.6) % 1.5, 0.1, 0.55, 0.22); this.furoNoMundo(this.dados, v); v.z += 0.012; this.alvo.lerpVectors(w, v, k); }
    }
    if (this.fase === 'aperta') { const f = trilha(this.tf, 0.05, 0, 0.4, 1); this.furoNoMundo(FUROS - 1, v); this.alvo.set(v.x + 0.02 + 0.13 * f, v.y + 0.1 * f, v.z + 0.05 + 0.1 * f); }
    if (this.espirro < 1.5 && this.espirro > 0.95) this.alvo.set(0.32, 0.6, 0.35);
    this.ponta.lerp(this.alvo, aproximar(this.fase === 'aperta' ? 12 : 38, dt));
    const ag = this.agulha, mergulho = this.espeta < 0.16 && this.furado >= 0 ? Math.sin((this.espeta / 0.16) * Math.PI) : 0;
    ag.position.copy(this.ponta);
    if (mergulho) { this.furoNoMundo(this.furado, v); v.z -= 0.02; ag.position.lerp(v, mergulho); }
    // deitada como lápis: a ponta no pano, o olho perto do dedo
    v.set(0.2 + 0.25 * Math.sin(this.ponta.x * 22), -0.72, 0.5).normalize(); q.setFromUnitVectors(w.set(0, 1, 0), v); ag.quaternion.slerp(q, 0.3);
    ag.visible = !(this.fase === 'inteiro' || (this.fase === 'aperta' && this.tf > 0.62) || this.fase === 'estourou');
    ag.updateMatrixWorld(true);

    // linha: os pontos já dados, por cima do rasgo, e a sobra até o olho da agulha
    const f = this.fio, dados = this.dados, livre = ag.visible, total = f.aneis, sobra = livre ? 16 : 1, presos = total - sobra;
    const fim = b.worldToLocal(ag.localToWorld(w.set(0, 0.158, 0))).clone();
    if (dados === 0) {
      // ainda solta: pende do olho, com um nó na ponta
      for (let i = 0; i < total; i++) { const u = i / (total - 1); f.ponto(i, fim.x + 0.03 * Math.sin(u * 3), fim.y - 0.34 * (1 - u) * (0.8 + 0.2 * u), fim.z + 0.05 * Math.sin(u * 5 + t * 2.2) * (1 - u)); }
    } else {
      for (let i = 0; i < presos; i++) {
        const x = (i / Math.max(1, presos - 1)) * Math.max(0.001, dados - 1), k = Math.min(dados - 1, Math.floor(x)), g = x - k;
        this.furo(k, v); this.furo(Math.min(dados - 1, k + 1), n); v.lerp(n, g);
        const lat = Math.asin(limitar(v.y / v.length(), -1, 1)), lon = Math.atan2(v.z, v.x);
        pano(lon, lat, 0.006 + 0.022 * Math.sin(g * Math.PI) * (1 - 0.5 * this.junta), v); f.ponto(i, v.x, v.y, v.z);
      }
      this.furo(dados - 1, v);
      const cai = limitar(0.42 - v.distanceTo(fim), 0.03, 0.3);
      for (let i = 0; i < sobra; i++) { const u = (i + (livre ? 1 : 0)) / sobra, a = 1 - u; f.ponto(presos + i, livre ? a * a * v.x + 2 * a * u * ((v.x + fim.x) / 2 + 0.05) + u * u * fim.x : v.x, livre ? a * a * v.y + 2 * a * u * (Math.min(v.y, fim.y) - cai) + u * u * fim.y : v.y, livre ? a * a * v.z + 2 * a * u * ((v.z + fim.z) / 2) + u * u * fim.z : v.z); }
    }
    f.refazer(0.0088);
    // laço no último furo
    const L = this.no; L.visible = this.junta > 0.98;
    if (L.visible) { pano(curva(1) * 0.5, latDe(1) + 0.02, 0.012, L.position); n.copy(L.position).normalize(); L.quaternion.setFromUnitVectors(w.set(1, 0, 0), n); L.scale.setScalar(misturar(L.scale.x, 1 + 0.25 * Math.max(0, Math.sin((this.tf - 0.55) * 14)) * Math.exp(-(this.tf - 0.55) * 4) * (this.fase === 'aperta' ? 1 : 0), aproximar(18, dt))); }
  }

  private posar(x: CtxUrso, t: number): void {
    const { p, m } = x, tf = this.tf;
    fazer(p, CARA.dormindo); p.cabP -= 0.13; p.frente += 0.02; balanco(x, 0.45);
    for (const i of [0, 1]) mao(m[i], { x: -0.02, y: 0.1, z: (i ? -1 : 1) * 0.56 });
    // com a agulha por perto, um olho espia e a boca treme de vontade de rir
    const cocega = 1 - suave((this.agora - this.riu) / 1.1);
    p.riso = misturar(p.riso, 1, cocega); p.sobE += 0.7 * cocega; p.sobD += 0.7 * cocega; p.barriga += 0.3 * cocega * Math.sin(t * 34); p.cy += 0.012 * cocega * Math.sin(t * 34); p.cabT += 0.1 * cocega * Math.sin(t * 11); p.cabP += 0.1 * cocega;
    for (const i of [0, 1]) mao(m[i], { y: 0.1 + 0.16 * cocega * Math.abs(Math.sin(t * 13 + i)), z: (i ? -1 : 1) * (0.56 + 0.05 * cocega) });
    if (this.espeta < 0.5) { const e = Math.exp(-this.espeta * 7); p.amassa *= 1 - 0.05 * e * Math.cos(this.espeta * 30); p.palpD = 0.3 * janela(this.espeta, 0.05, 0.3, 0.06); p.barriga -= 0.25 * e; }
    // coceira no nariz e espirro
    if (this.comichao > 0) { p.franze = limitar(this.comichao * 1.4, 0, 1) * (0.6 + 0.4 * Math.sin(t * 24)); p.nariz = 1 + 0.12 * Math.sin(t * 24) * this.comichao; }
    const s = this.espirro;
    if (s < 2.2) {
      const a = suave(s / 0.85) * (1 - suave((s - 0.92) / 0.05)), b = Math.exp(-(s - 0.95) * 5) * (s > 0.95 ? 1 : 0);
      p.cabP += 0.42 * a - 0.55 * b; p.boca = Math.max(p.boca, 0.75 * a + 1.1 * b); p.franze = Math.max(a, b); p.barriga += 0.6 * a - 0.7 * b; p.frente += -0.08 * a + 0.22 * b; p.amassa *= 1 + 0.05 * a - 0.2 * b; p.palpE = p.palpD = 0.5 * a; p.sobE += a; p.sobD += a; p.cy += 0.03 * a;
    }
    if (this.fase === 'aperta') {
      // a linha puxa a cintura; depois ele enche o peito e todo mundo prende a respiração
      const cinta = trilha(tf, 0.18, 0, 0.5, 1, 0.62, 1, 0.8, -0.35, 1, 0.12, 1.2, 0), cheio = trilha(tf, 2.2, 0, 3.55, 1, 4.1, 1, 4.55, 0);
      p.barriga -= 1.5 * cinta; p.amassa *= 1 + 0.09 * cinta; p.boca = Math.max(p.boca, 0.5 * janela(tf, 0.2, 0.6, 0.08)); p.sobE += janela(tf, 0.2, 0.8, 0.1); p.sobD += janela(tf, 0.2, 0.8, 0.1);
      p.riso = misturar(p.riso, 1, janela(tf, 0.8, 2.2, 0.2)); p.barriga += 1.9 * cheio + (tf > 3.55 && tf < 4.1 ? 0.12 * Math.sin(t * 60) : 0); p.cabP += 0.16 * cheio; p.cy += 0.03 * cheio; p.boca = Math.max(p.boca, 0.3 * janela(tf, 2.3, 3.5, 0.1) * (0.9 + 0.1 * Math.sin(t * 74)));
      p.sobE += 0.8 * cheio; p.sobD += 0.8 * cheio; this.folga(cheio * (0.17 + (tf > 3.2 && tf < 4.1 ? 0.05 * Math.sin(t * 47) : 0)));
      if (tf > 4.1) p.bolha = trilha(tf, 4.1, 0.1, 5, 1);
    }
    if (this.fase === 'inteiro') {
      const c = tf % 5.4, u = (c - 1) / 2.6; ronco({ ...x, c }, u, 1);
      if (u > 0 && u - x.dt / 2.6 <= 0) this.m.dizer('ronco');
      this.folga(0.07 * suave(u / 0.44) * (1 - suave((u - 0.5) / 0.4)));
      p.riso = 1; for (const i of [0, 1]) mao(m[i], { x: 0.2, y: 0.02, z: (i ? -1 : 1) * 0.5 });
    }
    if (this.fase === 'estourou') {
      const k = Math.exp(-tf * 5), d = suave((tf - 1.2) / 0.5);
      fazer(p, CARA.acordou, 1 - d); p.barriga += 1.1 * k; p.amassa *= 1 - 0.18 * k * Math.cos(tf * 20); p.olhoY = -0.9 * janela(tf, 0.35, 1.1, 0.1); p.cabP -= 0.2 * janela(tf, 0.35, 1.1, 0.1); p.boca = Math.max(p.boca, 0.6 * (1 - d) * janela(tf, 0, 0.5, 0.1));
      for (const i of [0, 1]) mao(m[i], { x: 0.1, y: misturar(0.75, 0.1, suave((tf - 0.8) / 0.4)), z: (i ? -1 : 1) * 0.6, dobra: 0 });
    }
  }
  /** Barriga cheia: a costura cede um tiquinho e dá para ver o algodão. */
  private folga(k: number): void { for (let i = 0; i <= FUROS; i++) this.abre[i] = k; }
}
