// Palhaço de mola: uma caixa-surpresa de sapatos grandes. Ele olha para +X, com o chão em y = 0.
// As animações dizem onde o corpo quer estar; uma mola de verdade decide como ele chega lá.
import * as THREE from 'three';
import { TAU, aproximar, limitar, misturar, suave } from '../../nucleo/matematica';
import { grupo, ligar, malha, material } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';
import type { Fala } from '../../som/fala';
import { bocaDaFala } from '../../som/fala';
import { ANIMACOES, DURACAO_PALHACO, type AnimPalhaco } from './animacoes';
import { ALTURA, cabelo, caixa, gola, manivela, mao, roupa, sapato, tampa, type Mao } from './partes';
import * as L from './leve';
import { aviso } from './placa';
import { NEUTRO, Rosto, chapeu, type Expressao } from './rosto';

export { DURACAO_PALHACO, type AnimPalhaco };

/** Altura da base da caixa: ela fica apoiada nos sapatos. */
export const BASE = 0.2;
/** Lugares do sapato, em palmos a partir do meio dele: o laço, o tornozelo, o calcanhar e o bico. */
const PEITO = { x: 0.17, y: 0.215 }, TORNOZELO = { x: -0.02, y: 0.19 }, CALCANHAR = -0.12, BICO = 0.54;
/** Borda de cima da caixa. */
export const BORDA = BASE + ALTURA;
/** Comprimento da mola em repouso. */
export const REPOUSO = 1.3;
const ABERTURA = 1.98; // tampa toda aberta, em radianos
const BRACO = 1.02;

export type Espaco = 'corpo' | 'caixa' | 'raiz' | 'cabeca';

export interface PoseMao {
  esp: Espaco; x: number; y: number; z: number; rx: number; ry: number; rz: number;
  /** Dedos: 0 esticados, 1 punho fechado. `aponta` estica só o indicador. */
  dobra: number; aponta: number; abre: number; polegar: number;
}

export interface Pose extends Expressao {
  // caixa
  bx: number; by: number; bz: number; bGira: number; bRola: number; bInclina: number; bAperta: number;
  tampa: number; manivela: number;
  // sapatos: deslocamento, altura e bico para cima; 1 = lado +Z
  s1x: number; s1y: number; s1r: number; s2x: number; s2y: number; s2r: number;
  // corpo na ponta da mola
  alt: number; lx: number; lz: number; gira: number; inclina: number; rola: number;
  cabP: number; cabY: number; cabT: number; cabX: number; cabAperta: number;
  // chapéu: altura do pulo, tombo e quanto está amassado
  chY: number; chT: number; chS: number;
  /** Tremor da mola depois do bóing. */
  vib: number;
  /** 1 = alguém segura a mola, e ela para de balançar. */
  freio: number;
  /** 1 = rosto de frente para a câmera, aconteça o que acontecer com a mola. */
  vidro: number;
}

const POSE: Pose = {
  ...NEUTRO,
  bx: 0, by: 0, bz: 0, bGira: 0, bRola: 0, bInclina: 0, bAperta: 1, tampa: 1, manivela: 0,
  s1x: 0, s1y: 0, s1r: 0, s2x: 0, s2y: 0, s2r: 0,
  alt: REPOUSO, lx: 0, lz: 0, gira: 0, inclina: 0, rola: 0, cabP: 0, cabY: 0, cabT: 0, cabX: 0, cabAperta: 1,
  chY: 0, chT: 0, chS: 1, vib: 0, freio: 0, vidro: 0,
};
const semSuavizar = new Set<keyof Pose>(['alt', 'lx', 'lz', 'tampa', 'manivela', 'vib', 'freio', 'chY', 'by']);

/** Mãos apoiadas na borda da frente. */
export const maoNaBorda = (s: number): PoseMao => ({ esp: 'caixa', x: 0.47, y: ALTURA + 0.055, z: s * 0.3, rx: 0, ry: 0, rz: -1.72, dobra: 0.42, aponta: 0, abre: 0.25, polegar: 0.3 });

export interface Contexto {
  p: Pose; m: [PoseMao, PoseMao]; c: number; dt: number; t: number;
  /** Direção da câmera vista pelo boneco: para o lado +Z e para cima. */
  olhoY: number; olhoP: number;
  /** O mesmo, para o outro boneco da cena. */
  outroY: number; outroP: number;
  b: Palhaco;
  /** Verdadeiro só no quadro em que a animação passa pelo instante x. */
  passou: (x: number) => boolean;
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), cima = new THREE.Vector3(0, 1, 0);
// pontas da mola: ficam reservadas durante todo o quadro
const topo = new THREE.Vector3(), base = new THREE.Vector3(), eixo = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), olha = new THREE.Matrix4();

/** A meia listrada, em pé e com um palmo de altura. A forma nunca muda: quem a move só a vira e estica inteira, e placa de vídeo nenhuma chega a ver uma perna pela metade. */
function meiaInteira(): THREE.BufferGeometry {
  const t = new Tubo(9, 14, (u) => (Math.floor(u * 7.99) % 2 ? '#ffffff' : '#dd2b36'));
  for (let k = 0; k < t.aneis; k++) t.ponto(k, 0, k / (t.aneis - 1), 0);
  t.refazer((u) => 0.058 + 0.007 * Math.sin(u * Math.PI));
  return t.geometria;
}

/** Nenhum número estragado em nenhum eixo. */
const firme = (v: { x: number; y: number; z: number; w?: number }): boolean => Number.isFinite(v.x + v.y + v.z + (v.w ?? 0));
export class Palhaco {
  readonly raiz = grupo();
  readonly caixa = grupo(0, BASE, 0);
  private tampaG = grupo(-0.53, ALTURA, 0);
  private man: ReturnType<typeof manivela>;
  private sapatos: THREE.Group[] = [];
  private meias: THREE.Mesh[] = [];
  private mola: Tubo | null = null;
  private molaM: THREE.Mesh;
  readonly corpo = grupo();
  private pano: THREE.Group;
  private golaG: THREE.Group;
  readonly cabeca = grupo();
  private rosto: Rosto | L.RostoLeve;
  private cabelos: THREE.Mesh[];
  private chapeu: ReturnType<typeof chapeu>;
  private maos: Mao[];
  /** De perto, a manga é um tubo de pano; de longe, dois pedaços com cotovelo. */
  private bracos: { t: Tubo | null; m: THREE.Mesh; m2?: THREE.Mesh }[] = [];
  readonly bolinhas: THREE.Mesh[] = [];
  /** Placa de aberto e fechado, pendurada na frente da caixa. */
  readonly aviso: THREE.Group;

  /** Tamanho do boneco no mundo. */
  escala = 0.33;
  /** Lugar e direção dele na cena; as animações podem passear em volta disso. */
  readonly casa = { x: 0, z: 0, giro: 0 };
  readonly passeio = { x: 0, z: 0, giro: 0 };

  private atual: Pose = { ...POSE };
  private alvoMao = [new THREE.Vector3(), new THREE.Vector3()];
  private posMao = [new THREE.Vector3(), new THREE.Vector3()];
  private girMao = [new THREE.Quaternion(), new THREE.Quaternion()];
  private dedos = [{ dobra: 0, aponta: 0, abre: 0, polegar: 0 }, { dobra: 0, aponta: 0, abre: 0, polegar: 0 }];
  // mola: posição e velocidade do topo, em palmos, no espaço da cena
  private n = new THREE.Vector3(); private vn = new THREE.Vector3(); private acel = new THREE.Vector3();
  private tampaA = 1; private tampaV = 0;
  private bal = new THREE.Vector2(); private balV = new THREE.Vector2();
  private florA = new THREE.Vector2(); private florV = new THREE.Vector2();
  private inversa = new THREE.Matrix4();
  private camera: THREE.Vector3 | null = null;
  private relogio = 0; private novo = true; private ultima = ''; private cAnt = 0;
  private fala: { f: Fala; t0: number; vel: number } | null = null;
  private cutucao = 9; private cutucouOnde = '';
  /** Quanto a mola está balançando agora; o som do bóing usa isso. */
  energia = 0;

  /** `leve` monta a versão que aparece de longe, no meio da multidão. */
  constructor(envMap: THREE.Texture | null = null, readonly leve = false) {
    const brilho = envMap ? { envMap, envMapIntensity: 0.42 } : {};
    const { raiz, corpo, cabeca } = this, tintas = leve ? L.tintas(envMap) : null;
    this.aviso = leve ? grupo() : aviso();
    this.caixa.add(tintas ? L.caixaLeve(tintas.roupa) : caixa(brilho), this.tampaG);
    this.tampaG.add(tintas ? L.tampaLeve(tintas.roupa) : tampa(brilho));
    this.man = tintas ? { grupo: L.manivelaLeve(tintas.roupa), punho: grupo() } : manivela(brilho);
    this.man.grupo.position.set(0.02, 0.5, 0.492);
    this.caixa.add(this.man.grupo, this.aviso);
    raiz.add(this.caixa);

    const meiaG = leve ? L.meiaLeve() : meiaInteira(), mangaG = leve ? L.mangaLeve() : null;
    for (const s of [1, -1]) {
      const sp = tintas ? L.sapatoLeve(s, tintas.roupa) : sapato(s, brilho);
      this.sapatos.push(sp);
      raiz.add(sp);
      const m = malha(meiaG, leve ? tintas!.roupa : material(0xffffff, 0.9, { vertexColors: true }));
      m.userData.parte = 'sapato';
      this.meias.push(m);
      raiz.add(m);
    }

    if (!leve) this.mola = new Tubo(150, 6, () => '#ffffff');
    this.molaM = this.mola ? malha(this.mola.geometria, material(0xaebccb, 0.2, { metalness: envMap ? 0.9 : 0.1, ...(envMap ? { envMap, envMapIntensity: 1.15 } : {}) })) : malha(L.molaLeve(), tintas!.fixa);
    this.molaM.userData.parte = 'mola';
    raiz.add(this.molaM);

    this.pano = tintas ? L.roupaLeve(tintas.roupa) : roupa(brilho);
    this.golaG = tintas ? L.golaLeve(tintas.roupa) : gola();
    this.golaG.position.y = 0.27;
    corpo.add(this.pano, this.golaG, cabeca);
    this.rosto = tintas ? new L.RostoLeve(tintas) : new Rosto(brilho);
    cabeca.add(this.rosto.grupo);
    this.cabelos = [1, -1].map((s) => (tintas ? L.cabeloLeve(s, tintas.roupa) : cabelo(s)));
    this.chapeu = tintas ? L.chapeuLeve(tintas.roupa) : chapeu(brilho);
    cabeca.add(...this.cabelos, this.chapeu.grupo);
    raiz.add(corpo);

    // a luva do lado +Z tem o polegar para dentro, no lado -Z
    this.maos = [1, -1].map((s) => (tintas ? { grupo: L.maoLeve(-s, tintas.fixa), dedos: [], polegar: grupo() } : mao(-s, brilho)));
    // de longe, luva branca do tamanho certo some: a do palhaço da cidade é maior
    if (leve) for (const M of this.maos) M.grupo.scale.setScalar(1.4);
    for (const s of [0, 1]) {
      const t = leve ? null : new Tubo(20, 10, (u) => (Math.floor(u * 9.99) % 2 ? '#ffffff' : '#17b0a0')), m = t ? malha(t.geometria, material(0xffffff, 0.9, { vertexColors: true })) : malha(mangaG!, tintas!.roupa);
      m.userData.parte = 'mao';
      const b: (typeof this.bracos)[number] = { t, m };
      if (!t) { b.m2 = malha(mangaG!, tintas!.roupa); b.m2.userData.parte = 'mao'; raiz.add(b.m2); }
      this.bracos.push(b);
      raiz.add(m, this.maos[s].grupo);
    }

    // bolinhas de gude do malabarismo
    ['#19b36b', '#ffb11f', '#e33b8f'].forEach((cor) => {
      const m = malha(new THREE.SphereGeometry(0.078, leve ? 7 : 22, leve ? 5 : 16), material(cor, 0.05, envMap ? { envMap, envMapIntensity: 1.1 } : {}));
      m.visible = false;
      this.bolinhas.push(m);
      raiz.add(m);
    });
    this.atualizar(0);
  }

  // ---------- conversa com a cena ----------
  /** Começa a falar daqui a `quando` segundos: a boca segue as sílabas do som. */
  falar(f: Fala, quando = 0, vel = 1): void { this.fala = { f, t0: this.relogio + quando, vel }; }
  /** Dá um tranco no topo da mola, em palmos por segundo, no espaço do boneco. */
  empurrar(x: number, y: number, z: number): void {
    v1.set(x, y, z).applyAxisAngle(cima, this.raiz.rotation.y);
    this.vn.add(v1);
  }
  /** Alguém segura o nariz dele neste ponto da cena; a mola estica até lá. Com null, solta. */
  prender(ponto: THREE.Vector3 | null): void { if (ponto) (this.preso ??= new THREE.Vector3()).copy(ponto); else this.preso = null; }
  private preso: THREE.Vector3 | null = null;
  /** A cena diz onde fica, no quintal, um lugar do vidro da tela. */
  pontoDoVidro: (x: number, y: number, longe: number, em: THREE.Vector3) => THREE.Vector3 = (_x, _y, _l, em) => em;
  private encosta = new THREE.Vector3(); private partida = new THREE.Vector3(); private indo = false;
  /** Leva o nariz até um lugar do vidro. `k` vai de 0, onde ele estava, a 1, encostado; a mola solta sozinha quando ninguém chama. */
  encostar(x: number, y: number, longe: number, k: number): void {
    if (!this.indo && !this.pontaDoNariz(this.partida)) this.raiz.getWorldPosition(this.partida);
    this.indo = true; this.encostou = true;
    this.prender(this.encosta.lerpVectors(this.partida, this.pontoDoVidro(x, y, longe, this.encosta), k));
  }
  private encostou = false;
  /** Resposta ao toque em uma parte do corpo. */
  cutucar(parte: string): void {
    this.cutucao = 0;
    this.cutucouOnde = parte;
    const f = parte === 'caixa' || parte === 'sapato' || parte === 'manivela' ? 2.5 : 7;
    this.empurrar(-f, parte === 'chapeu' || parte === 'cabeca' ? -5 : 2.5, (Math.random() - 0.5) * f);
  }
  /** Recomeça sem carregar o balanço da cena anterior. */
  reiniciar(): void { this.novo = true; this.fala = null; this.preso = null; this.indo = false; }
  get escondido(): boolean { return !this.corpo.visible; }
  /** Onde está o nariz no mundo. Falso se ele estiver escondido ou sem nariz. */
  pontaDoNariz(em: THREE.Vector3): boolean {
    const n = this.rosto.nariz;
    if (this.escondido || !n.visible) return false;
    n.getWorldPosition(em);
    return true;
  }

  // ---------- quadro a quadro ----------
  atualizar(dt: number, e: { anim?: AnimPalhaco; t?: number; camera?: THREE.Vector3 | null; outro?: THREE.Vector3 | null; ajuste?: (c: Contexto) => void } = {}): void {
    const { anim = 'parado', t = 0, camera = null, outro = null, ajuste } = e, dur = DURACAO_PALHACO[anim], c = t % dur;
    this.relogio += dt;
    if (anim !== this.ultima) { this.cAnt = c; this.ultima = anim; }
    const p: Pose = { ...POSE }, m: [PoseMao, PoseMao] = [maoNaBorda(1), maoNaBorda(-1)];
    this.passeio.x = this.passeio.z = this.passeio.giro = 0;
    for (const b of this.bolinhas) b.visible = false;
    this.aviso.visible = false; this.encostou = false;

    this.raiz.scale.setScalar(this.escala);
    this.raiz.updateMatrixWorld();
    const mirar = (alvo: THREE.Vector3 | null): [number, number] => {
      if (!alvo) return [0, 0];
      this.raiz.worldToLocal(v1.copy(alvo));
      return [limitar(Math.atan2(v1.z, v1.x), -1.25, 1.25), limitar(Math.atan2(v1.y - 2.3, Math.hypot(v1.x, v1.z)), -0.6, 0.9)];
    };
    const [olhoY, olhoP] = mirar(camera), [outroY, outroP] = mirar(outro);
    const ant = this.cAnt, passou = (x: number) => (ant <= c ? ant < x && x <= c : x > ant || x <= c);
    const ctx: Contexto = { p, m, c, dt, t, olhoY, olhoP, outroY, outroP, b: this, passou };
    ANIMACOES[anim](ctx);
    ajuste?.(ctx);
    this.cAnt = c;
    if (this.indo && !this.encostou) { this.indo = false; this.preso = null; }
    this.camera = camera;

    // piscada
    const pisca = (t + 0.7) % 3.4;
    if (pisca > 3.26 && p.palpE > 0.3 && p.palpE < 1.15) p.palpE = p.palpD = 0;
    this.reagir(p, dt);

    const a = this.novo ? 1 : aproximar(24, dt), s = this.atual;
    for (const k in p) {
      const i = k as keyof Pose;
      s[i] = semSuavizar.has(i) ? p[i] : misturar(s[i], p[i], a);
    }
    if (p.palpE < 0.05 && p.palpD < 0.05) { s.palpE = misturar(s.palpE, 0, 0.6); s.palpD = misturar(s.palpD, 0, 0.6); }
    if (this.fala) {
      const f = this.fala.f, u = (this.relogio - this.fala.t0) * this.fala.vel;
      if (u > f.dur) this.fala = null;
      else if (u >= 0) { const b = bocaDaFala(f, u); s.boca = Math.max(s.boca * 0.25, b.abre); s.larga = misturar(s.larga, b.larga, 0.7 * b.voz); s.lingua *= 1 - b.voz; }
    }
    this.montar(s, m, dt);
    this.novo = false;
  }

  private reagir(p: Pose, dt: number): void {
    const u = (this.cutucao += dt);
    if (u > 1.1) return;
    const k = 1 - suave((u - 0.65) / 0.45), o = this.cutucouOnde;
    if (o === 'nariz') { p.cabAperta *= 1 - 0.12 * k * Math.cos(u * 30) * Math.exp(-u * 5); p.palpE = p.palpD = misturar(p.palpE, 1.3, k); p.sobE = p.sobD = misturar(p.sobE, 1.1, k); p.boca = misturar(p.boca, 0.45, k); p.larga = misturar(p.larga, 0.6, k); }
    else if (o === 'sapato') { p.s1y += 0.12 * k * Math.abs(Math.sin(u * 16)); p.s2y += 0.12 * k * Math.abs(Math.cos(u * 16)); }
    else { p.palpE = misturar(p.palpE, 1.25, k); p.palpD = misturar(p.palpD, 1.25, k); p.sobE = p.sobD = misturar(p.sobE, 1, k); p.chY += 0.35 * Math.sin(Math.min(1, u / 0.4) * Math.PI); }
    if (o === 'caixa' || o === 'tampa') p.bRola += 0.09 * Math.sin(u * 28) * Math.exp(-u * 4);
  }

  /** Na cidade e em casa ele nunca some na caixa: no máximo se abaixa até os ombros, com as luvas na borda. */
  inteiro = false;
  private montar(s: Pose, m: PoseMao[], dt: number): void {
    if (this.inteiro && s.alt < 0.9) { s.alt = 0.9; s.tampa = Math.max(s.tampa, 0.75); for (const i of [0, 1]) if (m[i].esp === 'caixa' && m[i].y < ALTURA) m[i] = maoNaBorda(i ? -1 : 1); }
    const { raiz, caixa: cx, corpo, cabeca } = this, esc = this.escala;
    const cg0 = Math.cos(this.casa.giro), sg0 = Math.sin(this.casa.giro), { x: ax0, z: az0 } = this.passeio;
    raiz.position.set(this.casa.x + (ax0 * cg0 + az0 * sg0) * esc, 0, this.casa.z + (az0 * cg0 - ax0 * sg0) * esc);
    raiz.rotation.y = this.casa.giro + this.passeio.giro;

    // caixa
    cx.position.set(s.bx, BASE + s.by, s.bz);
    cx.rotation.set(s.bRola, s.bGira, s.bInclina);
    cx.scale.set(1 / Math.sqrt(s.bAperta), s.bAperta, 1 / Math.sqrt(s.bAperta));
    cx.updateMatrix();
    this.man.grupo.rotation.z = -s.manivela;

    // onde a mola quer estar, no espaço da cena
    const giro = raiz.rotation.y, px = raiz.position.x / esc, pz = raiz.position.z / esc;
    const alvo = v1.set(s.lx, 0.06 + s.alt, s.lz).applyMatrix4(cx.matrix).applyAxisAngle(cima, giro);
    alvo.x += px; alvo.z += pz;
    if (this.novo || !firme(this.n) || !firme(this.vn)) { this.florA.set(0, 0); this.florV.set(0, 0); this.n.copy(alvo); this.vn.set(0, 0, 0); this.acel.set(0, 0, 0); this.tampaA = s.tampa; this.tampaV = 0; this.bal.set(0, 0); this.balV.set(0, 0); }
    const passos = Math.max(1, Math.ceil(dt * 240)), h = dt / passos;
    const wl = TAU * 2.35, wv = TAU * 3.1, zl = 0.12 + 0.9 * s.freio, zv = 0.17 + 0.8 * s.freio;
    for (let i = 0; i < passos && dt > 0 && !this.preso; i++) {
      const ax = wl * wl * (alvo.x - this.n.x) - 2 * zl * wl * this.vn.x, az = wl * wl * (alvo.z - this.n.z) - 2 * zl * wl * this.vn.z;
      const ay = wv * wv * (alvo.y - this.n.y) - 2 * zv * wv * this.vn.y;
      this.acel.set(ax, ay, az);
      this.vn.addScaledVector(this.acel, h);
      this.n.addScaledVector(this.vn, h);
      // cabeça e flor chegam atrasadas
      this.balV.x += (-420 * this.bal.x - 11 * this.balV.x + limitar(ax, -220, 220) * 0.9) * h; this.bal.x += this.balV.x * h;
      this.balV.y += (-420 * this.bal.y - 11 * this.balV.y + limitar(az, -220, 220) * 0.9) * h; this.bal.y += this.balV.y * h;
      this.florV.x += (-900 * this.florA.x - 5 * this.florV.x + limitar(ax + ay * 0.5, -260, 260) * 1.6) * h; this.florA.x += this.florV.x * h;
      this.florV.y += (-900 * this.florA.y - 5 * this.florV.y + limitar(az, -260, 260) * 1.6) * h; this.florA.y += this.florV.y * h;
    }
    this.energia = misturar(this.energia, limitar(this.vn.length() / 6, 0, 1), aproximar(8, dt));

    // de volta ao espaço do boneco
    topo.copy(this.n); topo.x -= px; topo.z -= pz; topo.applyAxisAngle(cima, -giro);
    base.set(0, 0.06, 0).applyMatrix4(cx.matrix); eixo.set(0, 1, 0).applyQuaternion(cx.quaternion);
    if (topo.y < base.y + 0.03) { topo.y = base.y + 0.03; if (this.vn.y < 0) this.vn.y *= -0.25; }
    const vib = s.vib * 0.05, fv = this.relogio * TAU * 8.2;
    topo.x += vib * 0.5 * Math.sin(fv * 0.98); topo.z += vib * Math.sin(fv);

    // o topo da mola inclina mais do que a linha entre as pontas
    const comp = topo.distanceTo(base), d = q1.setFromUnitVectors(eixo, new THREE.Vector3().subVectors(topo, base).normalize());
    const dobra = suave((comp - 0.12) / 0.5) * 1.5;
    const ang = 2 * Math.acos(limitar(d.w, -1, 1)), s2 = Math.sqrt(Math.max(1e-9, 1 - d.w * d.w));
    const ix = d.x / s2, iy = d.y / s2, iz = d.z / s2;
    corpo.quaternion.setFromAxisAngle(v1.set(ix, iy, iz).normalize(), limitar(ang * dobra, -1.9, 1.9)).multiply(cx.quaternion);
    corpo.quaternion.multiply(new THREE.Quaternion().setFromEuler(e1.set(s.rola + vib * 2.2 * Math.sin(fv + 0.8), s.gira, s.inclina, 'YXZ')));
    corpo.position.copy(topo);

    // dentro da caixa, tudo que é de pano se encolhe
    const alturaCab = topo.y + 0.63, dentro = 1 - suave((alturaCab - BORDA - 0.1) / 0.45), pano = misturar(1, 0.2, 1 - suave((topo.y - base.y - 0.03) / 0.36));
    this.pano.scale.set(1, pano, 1);
    this.golaG.position.y = 0.27 * pano;
    this.golaG.scale.set(misturar(1, 0.82, dentro), 1, misturar(1, 0.82, dentro));
    this.golaG.rotation.set(-this.bal.y * 0.3, 0, this.bal.x * 0.3);
    // abaixo da borda, a cabeça recua para o nariz não furar a tábua
    const abaixo = 1 - suave((alturaCab - BORDA + 0.05) / 0.4);
    cabeca.position.set(s.cabX - 0.15 * abaixo, 0.27 * pano + 0.36, 0);
    cabeca.rotation.set(s.cabT - this.bal.y * 0.62, -s.cabY, s.cabP + this.bal.x * 0.62, 'YZX');
    cabeca.scale.set(1 / Math.sqrt(s.cabAperta), s.cabAperta, 1 / Math.sqrt(s.cabAperta));
    if (s.vidro > 0.01 && this.camera) {
      // rosto de frente para a tela, em pé, qualquer que seja a curva da mola
      raiz.updateMatrixWorld(); corpo.updateMatrixWorld();
      const para = v1.copy(this.camera).sub(v2.copy(cabeca.position).applyMatrix4(corpo.matrixWorld)).normalize(), lado = v2.crossVectors(para, cima).normalize(), alto = v3.crossVectors(lado, para);
      q1.setFromRotationMatrix(olha.makeBasis(para, alto, lado)).multiply(q2.setFromEuler(e1.set(s.cabT, -s.cabY * (1 - s.vidro), 0, 'YZX')));
      cabeca.quaternion.slerp(q1.premultiply(corpo.getWorldQuaternion(q2).invert()), s.vidro);
    }
    this.cabelos.forEach((k, i) => {
      const lado = i ? -1 : 1;
      k.position.set(misturar(-0.075, -0.02, dentro), 0.05 + limitar(-this.vn.y * 0.006, -0.05, 0.05), lado * misturar(0.375, 0.235, dentro));
      k.rotation.set(lado * limitar(this.vn.y * 0.025, -0.35, 0.35) - this.bal.y * 0.25, 0, this.bal.x * 0.35);
      k.scale.setScalar(misturar(1, 0.8, dentro));
    });

    // tampa: mola própria. A cabeça empurra a tampa, também quando é jogada para trás
    corpo.updateMatrix();
    const topoCab = alturaCab + 0.37 * s.cabAperta, cb = v1.copy(cabeca.position).applyMatrix4(corpo.matrix);
    v2.copy(cb).applyMatrix4(this.inversa.copy(cx.matrix).invert());
    const dx = v2.x + 0.53, dy = v2.y - ALTURA, dd = Math.hypot(dx, dy), min = Math.max(0, (Math.atan2(dy, dx) + Math.asin(Math.min(1, 0.4 / dd))) / ABERTURA), max = Math.max(1.12, Math.min(min, 2));
    for (let i = 0; i < passos && dt > 0; i++) {
      const w = TAU * 2.7;
      this.tampaV += (w * w * (s.tampa - this.tampaA) - 2 * 0.2 * w * this.tampaV) * h;
      this.tampaA += this.tampaV * h;
      if (this.tampaA < min) { this.tampaA = Math.min(min, 2); if (this.tampaV < 0) this.tampaV *= -0.3; }
      if (this.tampaA > max) { this.tampaA = max; if (this.tampaV > 0) this.tampaV *= -0.45; }
    }
    this.tampaG.rotation.z = this.tampaA * ABERTURA;
    const sumiu = this.tampaA < 0.035 && topo.y - base.y < 0.2;
    corpo.visible = this.molaM.visible = !sumiu;

    // chapéu: amassa debaixo da tampa e atrasa no pulo
    const vao = BORDA + Math.tan(Math.min(1.45, this.tampaA * ABERTURA)) * 0.45 - topoCab;
    const ch = this.chapeu.grupo, amassa = this.tampaA < 0.75 ? limitar(vao / 0.2, 0.08, 1) : 1;
    ch.position.set(-0.03, 0.335 + s.chY + 0.07 * Math.max(0, (s.sobE + s.sobD) / 2 - 0.35), 0.045);
    ch.rotation.set(0.17 + s.chT - this.bal.y * 0.2, 0, 0.06 + this.bal.x * 0.2);
    ch.scale.set(1, s.chS * amassa, 1);
    this.chapeu.flor.rotation.set(-limitar(this.florA.y, -0.9, 0.9), 0, limitar(this.florA.x, -0.9, 0.9));

    this.rosto.atualizar(s);
    if (this.preso) {
      // puxa o topo da mola até o nariz chegar no ponto preso
      cabeca.updateMatrix();
      v2.set(0.42, -0.03, 0).applyMatrix4(cabeca.matrix).applyMatrix4(corpo.matrix).applyAxisAngle(cima, giro);
      v3.copy(this.preso).divideScalar(esc);
      this.n.x += (v3.x - v2.x - px) * 0.6; this.n.y += (v3.y - v2.y) * 0.6; this.n.z += (v3.z - v2.z - pz) * 0.6;
      this.vn.set(0, 0, 0);
    }
    this.desenharMola(s, vib, fv);
    this.moverSapatos(s);
    this.moverMaos(m, dt, sumiu);
  }

  private desenharMola(s: Pose, vib: number, fv: number): void {
    const mola = this.mola;
    if (!mola) { ligar(this.molaM, base, topo); return; }
    const comp = base.distanceTo(topo), k = comp * 0.36, voltas = 8, N = mola.aneis, R = 0.185 * limitar(Math.sqrt(1.0 / Math.max(comp, 0.2)), 0.78, 1.16);
    const u1 = v1.set(0, 1, 0).applyQuaternion(this.corpo.quaternion);
    const p1x = base.x + eixo.x * k, p1y = base.y + eixo.y * k, p1z = base.z + eixo.z * k, p2x = topo.x - u1.x * k, p2y = topo.y - u1.y * k, p2z = topo.z - u1.z * k;
    const n = new THREE.Vector3(1, 0, 0), bn = new THREE.Vector3(), tg = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), w = 1 - u, a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u;
      let x = a * base.x + b * p1x + c * p2x + d * topo.x;
      const y = a * base.y + b * p1y + c * p2y + d * topo.y;
      let z = a * base.z + b * p1z + c * p2z + d * topo.z;
      tg.set(
        w * w * (p1x - base.x) + 2 * w * u * (p2x - p1x) + u * u * (topo.x - p2x),
        w * w * (p1y - base.y) + 2 * w * u * (p2y - p1y) + u * u * (topo.y - p2y),
        w * w * (p1z - base.z) + 2 * w * u * (p2z - p1z) + u * u * (topo.z - p2z),
      );
      if (tg.lengthSq() < 1e-10) tg.set(0, 1, 0); else tg.normalize();
      n.addScaledVector(tg, -n.dot(tg)).normalize();
      bn.crossVectors(tg, n);
      // onda correndo pela mola enquanto ela vibra
      const onda = vib * 1.9 * Math.sin(u * Math.PI * 2) * Math.sin(fv * 1.02 + 0.5);
      x += onda * 0.6; z += onda;
      const g = u * voltas * TAU + s.gira, r = R * (1.12 - 0.2 * u), cg = Math.cos(g) * r, sg = Math.sin(g) * r;
      mola.ponto(i, x + n.x * cg + bn.x * sg, y + n.y * cg + bn.y * sg, z + n.z * cg + bn.z * sg);
    }
    mola.refazer(0.027);
  }

  /**
   * Os sapatos carregam a caixa, então a caixa manda no espaço que eles têm: o pé só sobe e só inclina o que cabe debaixo dela,
   * girando no calcanhar. A meia sai reta do sapato e o alto dela acompanha o pé por baixo da tábua. Sem isso, o sapato entrava na
   * caixa e no chão, e a meia, curta e dobrada em cima dela mesma, virava do avesso a cada nota da manivela.
   */
  private moverSapatos(s: Pose): void {
    for (let i = 0; i < 2; i++) {
      const lado = i ? -1 : 1, sx = i ? s.s2x : s.s1x, sy = i ? s.s2y : s.s1y, sr = i ? s.s2r : s.s1r, sp = this.sapatos[i], x = 0.27 + sx, z = lado * 0.235;
      // vão entre o peito do pé e o fundo da caixa. Só o pé que saiu inteiro pela frente tem o céu livre
      const vao = misturar(Math.max(0, v1.set(limitar(x + PEITO.x, -0.5, 0.5), 0, z).applyMatrix4(this.caixa.matrix).y - PEITO.y), 1, suave((x - 0.5) / 0.1)), y = limitar(sy, 0, vao + 0.025);
      const gira = limitar(sr, -0.5, Math.asin(Math.min(1, (vao - y + 0.04) / (PEITO.x - CALCANHAR)))), apoio = gira > 0 ? CALCANHAR : BICO;
      sp.position.set(x + apoio * (1 - Math.cos(gira)), y - apoio * Math.sin(gira), z);
      sp.rotation.set(0, -lado * 0.2, gira);
      const pe = v2.set(TORNOZELO.x, TORNOZELO.y, 0).applyQuaternion(sp.quaternion).add(sp.position), topo = v1.set(limitar(misturar(0.27 + TORNOZELO.x, pe.x, 0.6), -0.4, 0.4), 0.045, z).applyMatrix4(this.caixa.matrix);
      if (topo.y < pe.y + 0.035) topo.y = pe.y + 0.035;
      ligar(this.meias[i], pe, topo);
    }
  }

  /** Quando o corpo entra na caixa, as mãos ficam por cima da borda em vez de atravessar a parede. */
  private acimaDaBorda(alvo: THREE.Vector3): void {
    v1.copy(alvo).applyMatrix4(this.inversa.copy(this.caixa.matrix).invert());
    const fora = Math.max(Math.abs(v1.x), Math.abs(v1.z)), piso = ALTURA + 0.07;
    if (topo.y > BORDA + 0.35 || v1.y > piso) return;
    if (fora > 0.36) alvo.copy(v1.setY(misturar(v1.y, piso, suave((BORDA + 0.35 - topo.y) / 0.25)))).applyMatrix4(this.caixa.matrix);
  }

  private moverMaos(m: PoseMao[], dt: number, sumiu: boolean): void {
    this.corpo.updateMatrix();
    this.cabeca.updateMatrix();
    const a = this.novo ? 1 : aproximar(26, dt);
    for (let i = 0; i < 2; i++) {
      const h = m[i], alvo = this.alvoMao[i].set(h.x, h.y, h.z), giro = q1.setFromEuler(e1.set(h.rx, h.ry, h.rz, 'YXZ'));
      if (h.esp === 'cabeca') { alvo.applyMatrix4(this.cabeca.matrix); giro.premultiply(this.cabeca.quaternion); }
      if (h.esp === 'cabeca' || h.esp === 'corpo') { alvo.applyMatrix4(this.corpo.matrix); giro.premultiply(this.corpo.quaternion); }
      if (h.esp === 'caixa') { alvo.applyMatrix4(this.caixa.matrix); giro.premultiply(this.caixa.quaternion); }
      if (h.esp === 'corpo' || h.esp === 'cabeca') this.acimaDaBorda(alvo);
      // uma conta estragada ficava para sempre na luva, mesmo ao recomeçar: o resto do corpo voltava, e as mãos não. Agora elas voltam para a borda
      if (!firme(alvo) || !firme(giro)) { const r = maoNaBorda(i ? -1 : 1); alvo.set(r.x, r.y, r.z); giro.setFromEuler(e1.set(0, 0, r.rz, 'YXZ')); }
      if (a === 1 || !firme(this.posMao[i]) || !firme(this.girMao[i])) { this.posMao[i].copy(alvo); this.girMao[i].copy(giro); } else { this.posMao[i].lerp(alvo, a); this.girMao[i].slerp(giro, a); }
      const M = this.maos[i], d = this.dedos[i], lado = i ? -1 : 1;
      d.dobra = misturar(d.dobra, h.dobra, a); d.aponta = misturar(d.aponta, h.aponta, a); d.abre = misturar(d.abre, h.abre, a); d.polegar = misturar(d.polegar, h.polegar, a);
      M.grupo.position.copy(this.posMao[i]);
      M.grupo.quaternion.copy(this.girMao[i]);
      M.dedos.forEach((f, j) => {
        // o indicador é o dedo do lado do polegar
        const ind = (j - 1) * -lado > 0.5, curva = ind ? d.dobra * (1 - d.aponta) : d.dobra;
        f.rotation.set((j - 1) * d.abre * 0.5, 0, -curva * 1.75);
        f.scale.y = 1 - 0.38 * curva;
      });
      M.polegar.rotation.set(-lado * misturar(0.25, 1.25, d.polegar), 0, -0.35 * (1 - d.polegar));
      // braço de pano: sobra tecido, então ele faz barriga para baixo e para fora
      const om = v1.set(0.01, 0.235 * this.pano.scale.y, lado * 0.15).applyMatrix4(this.corpo.matrix), pulso = this.posMao[i], { t, m: malhaB, m2 } = this.bracos[i];
      const dist = om.distanceTo(pulso), folga = Math.sqrt(Math.max(0, (BRACO / 2) ** 2 - (Math.min(dist, BRACO) / 2) ** 2)) * 0.95;
      const dir = v2.set(0, 1, 0).applyQuaternion(this.girMao[i]), fora = v3.set(-0.35, -0.75, lado * 0.85).normalize().applyQuaternion(this.corpo.quaternion);
      const c1x = om.x + fora.x * folga + (pulso.x - om.x) * 0.2, c1y = om.y + fora.y * folga * 0.8 + (pulso.y - om.y) * 0.2, c1z = om.z + fora.z * folga + (pulso.z - om.z) * 0.2;
      if (!t) { v2.set(misturar(om.x, pulso.x, 0.5) + fora.x * folga * 0.72, misturar(om.y, pulso.y, 0.5) + fora.y * folga * 0.62, misturar(om.z, pulso.z, 0.5) + fora.z * folga * 0.72); ligar(malhaB, om, v2); ligar(m2!, v2, pulso); }
      const k = 0.22 + folga * 0.5, c2x = pulso.x - dir.x * k + fora.x * folga * 0.45, c2y = pulso.y - dir.y * k + fora.y * folga * 0.45, c2z = pulso.z - dir.z * k + fora.z * folga * 0.45;
      if (t) for (let j = 0; j < t.aneis; j++) {
        const u = j / (t.aneis - 1), w = 1 - u, a3 = w * w * w, b3 = 3 * w * w * u, c3 = 3 * w * u * u, d3 = u * u * u;
        t.ponto(j, a3 * om.x + b3 * c1x + c3 * c2x + d3 * pulso.x, a3 * om.y + b3 * c1y + c3 * c2y + d3 * pulso.y, a3 * om.z + b3 * c1z + c3 * c2z + d3 * pulso.z);
      }
      t?.refazer((u) => 0.056 - 0.008 * u);
      const escondida = sumiu && h.esp !== 'raiz';
      M.grupo.visible = malhaB.visible = !escondida;
      if (m2) m2.visible = !escondida;
    }
  }

  get triangulos(): number {
    let n = 0;
    this.raiz.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    return Math.round(n);
  }
}
