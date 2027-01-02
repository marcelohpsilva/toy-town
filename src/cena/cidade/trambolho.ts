// O Trambolho: robô de corda que vai buscar sucata enquanto houver mola. Sem corda, para no meio do que estiver fazendo.
import * as THREE from 'three';
import { fazer } from '../../bonecos/boneco';
import { Robo, type AnimRobo } from '../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../bonecos/robo/rosto';
import { TAU, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha, verniz } from '../../nucleo/pecas';
import type { Maquina } from '../../regras/cidade';
import type { Anim, Mundo } from '../mundo';
import { Caminhada, Rota, andarRobo, type Ponto } from './andar';
import type { Ator } from './moradores';
import { chaveDeCorda } from './pecinhas';
import { CALCADA, LATA, RUA, VAGA } from './planta';

/** Ele sai pela rua do lado e desce até sumir; volta pelo mesmo caminho. */
const FORA: Ponto = { x: RUA.x, z: 8.8 }, DOBRA: Ponto = { x: RUA.x, z: CALCADA }, DESPEJA: Ponto = { x: -0.68, z: 4.93 }, FRENTE = -Math.PI / 2;
/** Onde a chave entra, nas costas, medido no tronco. */
export const NAS_COSTAS = encaixe(-0.33, 0.44, 0, 0, Math.PI, 0);
type Fase = 'parado' | 'acorda' | 'vai' | 'fora' | 'traz' | 'despeja' | 'recolhe' | 'apaga';

function saco(): THREE.Mesh {
  // uma meia listrada, amarrada com barbante
  const c = new Cola(), perfil = [[0.001, 0.0], [0.12, 0.012], [0.185, 0.08], [0.195, 0.16], [0.16, 0.25], [0.085, 0.315], [0.05, 0.335], [0.075, 0.365], [0.1, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(perfil, 20);
  c.por(g, (_x, y) => (y > 0.33 ? '#fff8e7' : Math.floor(y / 0.056) % 2 ? '#fff8e7' : '#d7263d'), undefined, PANO).por(new THREE.TorusGeometry(0.054, 0.014, 6, 16), '#c98a4a', encaixe(0, 0.335, 0, Math.PI / 2), PANO);
  c.por(new THREE.BoxGeometry(0.09, 0.09, 0.012), '#2f62d9', encaixe(0.13, 0.15, 0.13, 0, 0.78, 0.2), PANO);
  const m = malha(c.geometria(), verniz(null)); m.raycast = () => {};
  return m;
}

/** A casa dele: uma lata de biscoito em pé, com porta recortada, janela acesa e a tampa de telhado. */
function lata(): THREE.Mesh {
  const c = new Cola(), R = 0.2, H = 0.4, arco = (l: number, a: number, r: number) => { const f = new THREE.Shape(); f.moveTo(-l, 0); f.lineTo(-l, a); f.absarc(0, a, l, Math.PI, 0, true); f.lineTo(l, 0); const g = new THREE.ShapeGeometry(f, 10), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r; p.setXYZ(i, Math.sin(x) * r, p.getY(i), Math.cos(x) * r); } g.computeVertexNormals(); return g; };
  c.por(new THREE.CylinderGeometry(R, R, H, 28, 1), '#c3ced8', [0, H / 2, 0], ACO).por(new THREE.CylinderGeometry(R + 0.003, R + 0.003, H - 0.1, 28, 1, true), '#e8762c', [0, H / 2, 0], TINTA);
  for (const y of [0.012, H - 0.012]) c.por(new THREE.TorusGeometry(R + 0.002, 0.012, 6, 28), '#dbe3ea', encaixe(0, y, 0, Math.PI / 2), ACO);
  // faixa creme com rebites, porta e janela
  c.por(new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.035, 28, 1, true), '#fff1d2', [0, 0.31, 0], TINTA);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.por(new THREE.SphereGeometry(0.008, 6, 4), '#c3ced8', [Math.sin(a) * (R + 0.006), 0.31, Math.cos(a) * (R + 0.006)], ACO); }
  c.por(arco(0.078, 0.135, R + 0.006), '#fff1d2', undefined, TINTA).por(arco(0.06, 0.13, R + 0.009), '#2a3550', undefined, TINTA).por(new THREE.SphereGeometry(0.011, 8, 6), '#ffd23c', [0.04, 0.09, R + 0.008], ACO);
  const janela = encaixe(Math.sin(0.86) * (R + 0.007), 0.205, Math.cos(0.86) * (R + 0.007), 0, 0.86); c.por(new THREE.CircleGeometry(0.047, 16), '#fff1d2', janela, TINTA).por(new THREE.CircleGeometry(0.036, 16), '#ffe58a', janela.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.004)), TINTA);
  // a tampa virou telhado, meio torta, com antena e tampinha de capacho
  const T = encaixe(0, H + 0.035, 0, 0.06, 0, -0.13); c.por(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.05, 28), '#17a398', T, TINTA).por(new THREE.CylinderGeometry(0.12, 0.14, 0.02, 24), '#fff1d2', T.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.035, 0)), TINTA);
  c.por(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 6), '#c3ced8', [-0.08, H + 0.12, 0], ACO).por(new THREE.SphereGeometry(0.02, 10, 8), '#e4202c', [-0.08, H + 0.19, 0], TINTA);
  c.por(new THREE.CylinderGeometry(0.075, 0.08, 0.014, 18), '#d7263d', [0, 0.008, R + 0.1], TINTA);
  const m = malha(c.geometria(), verniz(null)); m.position.set(LATA.x, 0.05, LATA.z); m.rotation.y = LATA.giro; m.scale.setScalar(1.2); m.raycast = () => {};
  return m;
}

export class Trambolho {
  readonly grupo = grupo();
  readonly casa = lata(); private sacode = 9;
  /** A lata balança: é aqui que ele mora. */
  mostrarCasa(): void { this.sacode = 0; }
  maquina: Maquina | null = null;
  fase: Fase = 'parado';
  /** Punhados que as regras já puseram no monte e ele ainda não chegou trazendo. */
  devendo = 0;
  /** A cena joga a sucata no monte. `cheio` diz se era um punhado inteiro ou só um botão. */
  aoDespejar: (de: THREE.Vector3, cheio: boolean) => void = () => {};
  private u = 0; private anda: Caminhada | null = null; private torce = 0; private despejou = false; private espera = 4;
  private chave: THREE.Mesh; private saco = saco(); private incha = 0.6;
  private cor = { x: VAGA.x as number, z: VAGA.z as number, giro: VAGA.giro as number };

  constructor(private readonly m: Mundo) {
    this.chave = malha(chaveDeCorda().geometria(), verniz(m.reflexo)); this.chave.matrixAutoUpdate = false; this.chave.raycast = () => {};
    this.chave.visible = this.saco.visible = false;
    this.casa.visible = false; this.grupo.add(this.chave, this.saco, this.casa);
  }
  get trabalhando(): boolean { return !!this.maquina?.pronta && this.maquina.corda > 0; }
  /** Fora de cena, buscando coisa. */
  get longe(): boolean { return this.fase === 'fora'; }
  pedido(a: Ator): 'maos' | 'martelo' | 'corda' | null { const e = a.estragos[0]; return e ? (e === 'amassado' ? 'martelo' : 'maos') : this.fase === 'parado' && this.maquina?.pronta && !this.trabalhando ? 'corda' : null; }
  /** Volta para a vaga, sem caminhada. O saco e a chave somem: se há Trambolho, o próximo quadro devolve; se a cidade não tem um, eles não ficam para trás. */
  estacionar(): void { this.ir('parado'); this.devendo = 0; this.espera = 1.4; this.chave.visible = this.saco.visible = false; }
  /** A casa existe enquanto houver Trambolho, mesmo com ele na rua. */
  cuidarDaCasa(dt: number): void { this.sacode += dt; const u = this.sacode, k = Math.exp(-u * 3.2); this.casa.visible = !!this.maquina; this.casa.rotation.z = u < 2 ? 0.13 * k * Math.sin(u * 21) : 0; this.casa.scale.y = 1.2 * (u < 2 ? 1 + 0.1 * k * Math.sin(u * 16) : 1); }
  private ir(f: Fase, caminho?: Ponto[], pressa = 1): void { this.fase = f; this.u = 0; this.despejou = false; this.anda = caminho ? new Caminhada(new Rota(caminho), 'robo', this.escala, pressa) : null; }
  private escala = 0.375;

  mover(a: Ator, dt: number, anim: Anim): void {
    const b = a.b as Robo, m = this.maquina, quebrado = a.estragos[0], antes = this.fase, camera = this.m.palco.camera.position, coro = anim === 'coro';
    this.escala = b.escala; this.u += dt; a.t += dt;
    if (!m) return;
    if (!m.pronta && this.fase !== 'parado') this.estacionar();
    // ---------- o que ele faz agora ----------
    if (this.fase === 'parado') { Object.assign(this.cor, VAGA); if (this.trabalhando && (this.espera -= dt) < 0) { this.ir('acorda'); this.m.dizer('liga', { vol: 0.7 }); } }
    else if (this.fase === 'acorda') { if (this.u > 0.9) this.ir('vai', [VAGA, { x: 0.7, z: CALCADA }, DOBRA, FORA], 1.15); }
    else if (this.fase === 'vai') { if (this.anda!.chegou) this.ir('fora'); }
    else if (this.fase === 'fora') { if (this.u > 3.2) this.ir('traz', [FORA, DOBRA, { x: 0.6, z: CALCADA }, DESPEJA]); }
    else if (this.fase === 'traz') { if (this.anda!.chegou) this.ir('despeja'); }
    else if (this.fase === 'despeja') {
      if (this.u > 0.62 && !this.despejou) { this.despejou = true; const cheio = this.devendo > 0; if (cheio) this.devendo--; this.aoDespejar(this.saco.position.clone().add(P.set(-0.14, 0.6, 0)), cheio); a.pulo = 0.2; a.forca = 0.8; }
      if (this.u > (this.devendo ? 1.2 : 1.9)) { if (this.devendo) this.ir('despeja'); else if (this.trabalhando) this.ir('vai', [DESPEJA, { x: 0.6, z: CALCADA }, DOBRA, FORA], 1.15); else this.ir('recolhe', [DESPEJA, VAGA], 0.7); }
    } else if (this.fase === 'recolhe') { if (this.anda!.chegou) { this.ir('apaga'); this.m.dizer('bipFraco', { vol: 0.8 }); this.m.dizer('apaga', { vol: 0.6 }, 0.5); } }
    else if (this.fase === 'apaga' && this.u > 1.4) this.ir('parado');
    if (this.fase !== antes && this.fase === 'parado') this.espera = 1.2;

    // ---------- onde ele está ----------
    let passo: Caminhada['passo'] | null = null, giro = this.cor.giro;
    if (this.anda && !coro) { if (this.anda.avancar(dt)) this.m.dizer('passoLata', { vol: this.fase === 'traz' ? 0.13 : 0.1, tom: -3 }); const l = this.anda.lugar; this.cor.x = l.x; this.cor.z = l.z; giro = l.giro; passo = this.anda.passo; }
    else if (this.fase === 'despeja') giro = Math.PI + 0.45;
    else if (this.fase === 'acorda') giro = VAGA.giro;
    this.cor.giro += Math.atan2(Math.sin(giro - this.cor.giro), Math.cos(giro - this.cor.giro)) * (1 - Math.exp(-9 * dt));
    a.x = this.cor.x; a.z = this.cor.z; a.giro = this.cor.giro;
    b.raiz.visible = !this.longe;
    const p = (a.pulo += dt), sobe = p > 0 && p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0, pousa = p >= 0.28 && p < 1 ? Math.exp(-(p - 0.28) * 9) * Math.cos((p - 0.28) * 24) : 0;
    const semCorda = m.pronta && !quebrado && !this.trabalhando && (this.fase === 'parado' || this.fase === 'apaga'), murcha = semCorda ? (this.fase === 'apaga' ? suave(this.u / 1.2) : 1) : 0, u = this.u, f = this.fase;
    // ---------- como ele está ----------
    b.casa.x = a.x; b.casa.z = a.z; b.casa.giro = a.giro;
    // a cabeça do Trambolho cai para o lado da câmera
    if (quebrado === 'desmontado') { b.solta.cabeca ??= { m: new THREE.Matrix4(), local: false }; b.solta.cabeca.m.compose(P.set(a.x + 0.31, 0.012, a.z + 0.25), Q.setFromEuler(E.set(0.16 + 0.05 * Math.sin(a.t * 2), FRENTE + 0.3 * Math.sin(a.t * 0.8), 0.1, 'YXZ')), S.setScalar(b.escala)); } else b.solta.cabeca = null;
    b.atualizar(dt, { anim: (semCorda || quebrado || passo || f === 'despeja' || f === 'acorda' || coro ? 'montagem' : 'parado') as AnimRobo, t: a.t, vez: a.vez, camera, outro: a.vendo, ajuste: (x) => {
      const q = x.p, h = x.m;
      if (passo) { andarRobo(x, passo); if (f === 'traz') { q.frente += 0.14; Object.assign(h[1], { esp: 'corpo', x: -0.3, y: 0.3, z: -0.42, garra: 0 }); fazer(q, CARAS_ROBO.aflito, 0.5); } }
      if (quebrado === 'desmontado') { fazer(q, CARAS_ROBO.aflito, 1); x.boca = 'ooo'; for (const i of [0, 1]) Object.assign(h[i], { esp: 'corpo', x: 0.32, y: 0.75 + 0.1 * Math.sin(a.t * 5 + i * 2.4), z: (i ? -1 : 1) * (0.38 + 0.1 * Math.sin(a.t * 3.6 + i)), garra: 0.5 + 0.5 * Math.sin(a.t * 6) }); }
      else if (quebrado) { fazer(q, CARAS_ROBO.aflito, 0.9); q.cabT += 0.15; }
      if (murcha) { fazer(q, CARAS_ROBO.apagado, murcha); q.cabP -= 0.34 * murcha; q.frente += 0.16 * murcha; q.cy -= 0.03 * murcha; for (const i of [0, 1]) Object.assign(h[i], { x: misturar(h[i].x, 0.2, murcha), y: misturar(h[i].y, -0.12, murcha), z: (i ? -1 : 1) * misturar(0.6, 0.44, murcha) }); }
      if (f === 'acorda') { const k = trilha(u, 0, 0, 0.16, 1, 0.6, 1, 0.9, 0); fazer(q, CARAS_ROBO.susto, k); q.treme = 0.8 * k; q.antena = -0.4 * k; }
      if (f === 'despeja') { const k = trilha(u, 0, 0, 0.35, 1, 0.55, 1, 0.75, 0.2, 1.4, 0); q.frente += trilha(u, 0, 0, 0.35, -0.2, 0.62, 0.35, 0.9, 0); for (const i of [0, 1]) Object.assign(h[i], { esp: 'corpo', x: misturar(h[i].x, 0.42, k), y: misturar(h[i].y, 0.9, k), z: misturar(h[i].z, (i ? -1 : 1) * 0.26, k), garra: 0 }); fazer(q, this.despejou ? CARAS_ROBO.gentil : CARAS_ROBO.aflito, 0.8); if (this.despejou) x.boca = 'riso'; }
      const olha = limitar((1.1 - Math.abs(a.olha - 0.5)) * 2, 0, 1) * (a.olha > 0 && a.olha < 1.2 ? 1 : 0); a.olha += dt; if (olha && !murcha) q.cabY = misturar(q.cabY, limitar(x.outroY, -1.1, 1.1), olha);
      q.amassa *= 1 - 0.16 * pousa;
    } });
    b.raiz.position.y += 0.012 + 0.2 * a.forca * sobe;
    // ---------- a chave e o saco ----------
    this.torce += dt * (this.trabalhando && !quebrado ? (f === 'parado' ? 1.4 : 3.4) : murcha && f === 'apaga' ? 3 * (1 - murcha) : 0);
    b.raiz.updateMatrixWorld(true);
    this.chave.visible = b.raiz.visible && m.pronta; this.chave.matrix.multiplyMatrices(b.tronco.grupo.matrixWorld, NAS_COSTAS).multiply(M.makeRotationX(this.torce));
    const cheio = this.devendo ? 1 : 0.42 + 0.5 * limitar(m.rumo, 0, 1);
    this.incha = misturar(this.incha, f === 'traz' || (f === 'despeja' && !this.despejou) ? cheio : 0.3, 1 - Math.exp(-(f === 'despeja' ? 14 : 5) * dt));
    this.saco.visible = f === 'traz' || f === 'despeja' || f === 'vai';
    const cx = Math.cos(a.giro), sz = -Math.sin(a.giro), ergue = f === 'despeja' ? trilha(u, 0, 0, 0.35, 1, 0.8, 1, 1.3, 0.2) : 0, atras = misturar(-0.32, 0.26, ergue), bate = passo ? Math.abs(Math.sin((passo.n + passo.u) * Math.PI)) : 0, k = 0.6 + 0.9 * this.incha;
    this.saco.position.set(a.x + cx * atras, 0.012 + 0.36 * ergue + 0.02 * bate, a.z + sz * atras);
    this.saco.rotation.set(0, a.giro, f === 'despeja' ? trilha(u, 0, 0.25, 0.35, 0.3, 0.62, -2.1, 1.1, -2.2, 1.5, -0.4) : 0.42 + 0.1 * bate, 'YXZ');
    this.saco.scale.set(k * (1 + 0.05 * bate), k * (1 - 0.06 * bate), k);
  }
  /** Quantas voltas a chave já deu, para o gesto de corda continuar de onde a cidade parou. */
  get giroDaChave(): number { return this.torce % TAU; }
}
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), M = new THREE.Matrix4();
