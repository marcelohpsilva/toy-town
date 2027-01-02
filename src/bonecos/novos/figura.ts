// O esqueleto dos sete brinquedos novos: tronco, cabeça, braços com cotovelo, pernas quando existem, e um rosto que serve em todos.
// Quem dá o jeito de cada um são as peças (partes.ts), o andar (andar.ts) e as cenas. Aqui só se obedece à pose.
import * as THREE from 'three';
import { aproximar, limitar, misturar, suave, TAU, trilha } from '../../nucleo/matematica';
import { BORRACHA, Cola, encaixe, grupo, ligar, malha, verniz } from '../../nucleo/pecas';
import { Boneco } from '../boneco';
import { CARAS, DIRETO, POSE, novoGesto, type Gesto, type Pose } from '../gesto';
import type { BracoSolto } from '../robo/modelo';
import { PELE, moldar, type No, type Planta, type TipoNovo } from './partes';

export interface EntradaFigura { t?: number; camera?: THREE.Vector3 | null; outro?: THREE.Vector3 | null; ajuste?: (g: Gesto) => void }

// ---------- rosto ----------
const curvar = (g: THREE.BufferGeometry, k: number): THREE.BufferGeometry => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - k * p.getZ(i) ** 2); g.computeVertexNormals(); return g; };
/** Meia-lua com dentes e língua, de largura 2 e altura 1, com o lado reto para cima. */
function meiaLua(): THREE.BufferGeometry {
  const s = new THREE.Shape(), l = new THREE.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(-0.96, -1, 0, -1); s.quadraticCurveTo(0.96, -1, 1, 0); s.closePath(); l.absellipse(0, -0.7, 0.44, 0.24, 0, TAU);
  const plana = (f: THREE.Shape, x: number) => { const g = new THREE.ShapeGeometry(f, 8); g.rotateY(Math.PI / 2); g.translate(x, 0, 0); return curvar(g, 0.22); }, d = new THREE.PlaneGeometry(1.5, 0.2, 6, 1); d.rotateY(Math.PI / 2); d.translate(0.05, -0.1, 0);
  return new Cola().por(plana(s, 0), '#4a1220', undefined, BORRACHA).por(plana(l, 0.03), '#ff6b81', undefined, BORRACHA).por(curvar(d, 0.22), '#fffdf4').geometria();
}
function redonda(): THREE.BufferGeometry { const f = (rz: number, ry: number, x: number, y = 0) => { const g = new THREE.CircleGeometry(1, 18); g.scale(rz, ry, 1); g.rotateY(Math.PI / 2); g.translate(x, y, 0); return g; }; return new Cola().por(f(1, 1, 0), '#4a1220', undefined, BORRACHA).por(f(0.62, 0.4, 0.03, -0.5), '#ff6b81', undefined, BORRACHA).geometria(); }
const arco = (): THREE.BufferGeometry => { const g = new THREE.TorusGeometry(1, 0.13, 6, 16, Math.PI); g.rotateZ(Math.PI); g.rotateY(Math.PI / 2); return new Cola().por(curvar(g, 0.22), '#3a1620', undefined, BORRACHA).geometria(); };
const pupila = (n: number): THREE.BufferGeometry => { const g = new THREE.SphereGeometry(1.03, Math.round(16 * n) + 4, 5, 0, TAU, 0, 0.62); g.rotateZ(-Math.PI / 2); return new Cola().por(g, '#1d1a26').por(new THREE.SphereGeometry(0.17, 7, 5), '#ffffff', [0.96, 0.27, -0.2]).geometria(); };
const palpebra = (cor: string, n: number): THREE.BufferGeometry => new Cola().por(new THREE.SphereGeometry(1.09, Math.round(16 * n) + 4, Math.round(7 * n) + 2, 0, TAU, 0, Math.PI / 2), cor).por(new THREE.TorusGeometry(1.1, 0.05, 4, Math.round(12 * n) + 4, Math.PI * 0.8), '#241a22', encaixe(0, 0.02, 0, Math.PI / 2, 0, -Math.PI * 0.4), BORRACHA).geometria();

/** Formas prontas, repartidas por todos os do mesmo tipo: a memória e os lotes de desenho agradecem. */
const PRONTAS = new Map<string, THREE.BufferGeometry>(), pronta = (k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry => { let g = PRONTAS.get(k); if (!g) PRONTAS.set(k, (g = f())); return g; };
const MOLDES = new Map<string, ReturnType<typeof moldar>>();
const PLASTICOS = new Map<THREE.Texture | null, THREE.MeshStandardMaterial>();
const plastico = (env: THREE.Texture | null): THREE.MeshStandardMaterial => { let m = PLASTICOS.get(env); if (!m) PLASTICOS.set(env, (m = verniz(env, { side: THREE.DoubleSide }))); return m; };

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), cot = new THREE.Vector3(), dir = new THREE.Vector3(), q1 = new THREE.Quaternion(), inv = new THREE.Matrix4(), CIMA = new THREE.Vector3(0, 1, 0);

export class Figura extends Boneco {
  protected alturaDosOlhos: number;
  readonly planta: Planta;
  readonly tronco = grupo(); readonly cabeca = grupo(); readonly mandibula = grupo();
  readonly maos = [grupo(), grupo()]; readonly pes = [grupo(), grupo()];
  readonly bracos = [grupo(), grupo()]; private antebracos = [grupo(), grupo()];
  private coxas = [grupo(), grupo()]; private canelas = [grupo(), grupo()];
  private rodas = [grupo(), grupo()]; private rabos = [grupo(), grupo(), grupo()]; private base = grupo();
  private olhos: { tudo: THREE.Group; pupila: THREE.Mesh; tampa: THREE.Mesh; sobre: THREE.Mesh }[] = [];
  private bocas: { arco: THREE.Mesh; lua: THREE.Mesh; redonda: THREE.Mesh } | null = null;
  private atual: Pose = { ...POSE };
  private pos = [new THREE.Vector3(), new THREE.Vector3()];
  private rabo = new THREE.Vector2(); private raboV = new THREE.Vector2(); private ultimoGiro = 0;
  /** Peças fora do lugar, como no robô: a cena diz onde estão. */
  readonly solta: { cabeca: { m: THREE.Matrix4; local: boolean } | null; bracos: [BracoSolto | null, BracoSolto | null] } = { cabeca: null, bracos: [null, null] };

  private caiu = false;

  constructor(readonly tipo: TipoNovo, envMap: THREE.Texture | null = null, readonly leve = false) {
    super();
    const k = `${tipo}|${leve}`, n = leve ? 0.52 : 1, mat = plastico(envMap);
    let molde = MOLDES.get(k); if (!molde) MOLDES.set(k, (molde = moldar(tipo, n)));
    const P = (this.planta = molde.planta), pele = PELE[tipo], { tudo, tronco, cabeca } = this;
    this.alturaDosOlhos = P.olhos;
    const nos: Record<No, THREE.Group[]> = { tronco: [tronco], cabeca: [cabeca], mandibula: [this.mandibula], mao: this.maos, pe: this.pes, base: [this.base], braco: this.bracos, antebraco: this.antebracos, coxa: this.coxas, canela: this.canelas, rabo0: [this.rabos[0]], rabo1: [this.rabos[1]], rabo2: [this.rabos[2]], roda0: [this.rodas[0]], roda1: [this.rodas[1]] };
    const nome: Partial<Record<No, string>> = { cabeca: 'cabeca', mandibula: 'cabeca', mao: 'mao', pe: 'pe', base: 'pe', braco: 'mao', antebraco: 'mao', coxa: 'pe', canela: 'pe', roda0: 'roda', roda1: 'roda', rabo0: 'rabo', rabo1: 'rabo', rabo2: 'rabo' };
    molde.pecas.forEach((p, i) => { for (const em of nos[p.em]) { const m = malha(pronta(`${k}|${i}`, () => p.geo.geometria()), mat); m.castShadow = !leve || !!p.sombra; m.receiveShadow = !leve; m.userData.parte = p.parte ?? nome[p.em] ?? 'corpo'; if (p.so) m.userData.so = p.so; if (p.pedaco) m.userData.pinta = { pedaco: p.pedaco }; em.add(m); } });
    // rosto
    const r = P.raio, peca = (g: string, f: () => THREE.BufferGeometry): THREE.Mesh => { const m = malha(pronta(`${g}|${leve}`, f), mat); m.castShadow = m.receiveShadow = false; m.userData.parte = 'cabeca'; return m; };
    for (const s of [1, -1]) {
      const o = grupo(P.olho[0], P.olho[1], s * P.olho[2]), branco = peca('branco', () => new Cola().por(new THREE.SphereGeometry(1, Math.round(18 * n) + 4, Math.round(12 * n) + 3), '#fffdf8').geometria()), pup = peca('pupila', () => pupila(n)), tampa = peca(`palpebra|${tipo}`, () => palpebra(pele.cor, n)), sobre = peca(`sobrancelha|${tipo}`, () => new Cola().por(new THREE.CapsuleGeometry(0.2, 1.15, 3, 8), P.corDaSobrancelha, encaixe(0, 0, 0, Math.PI / 2), BORRACHA).geometria());
      if (pele.pedaco) tampa.userData.pinta = { pedaco: pele.pedaco };
      o.scale.set(r * 0.92, r * 1.14, r); o.add(branco, pup, tampa); cabeca.add(o, sobre); sobre.scale.setScalar(r * 0.95);
      this.olhos.push({ tudo: o, pupila: pup, tampa, sobre });
    }
    if (P.boca) { const b = { arco: peca('arco', arco), lua: peca('lua', meiaLua), redonda: peca('redonda', redonda) }, em = P.bocaNoCorpo ? tronco : cabeca; for (const m of Object.values(b)) { m.position.set(P.boca[0], P.boca[1], 0); em.add(m); } this.bocas = b; }
    if (P.mandibula) { this.mandibula.position.set(P.mandibula[0], P.mandibula[1], 0); cabeca.add(this.mandibula); }
    tronco.add(cabeca, ...this.maos, ...this.bracos, ...this.antebracos);
    if (P.rabo) { tronco.add(this.rabos[0]); this.rabos[0].position.set(P.rabo[0], P.rabo[1], 0); this.rabos[0].add(this.rabos[1]); this.rabos[1].position.x = -P.rabo[2]; this.rabos[1].add(this.rabos[2]); this.rabos[2].position.x = -P.rabo[3]; }
    if (tipo === 'carrinho') { this.rodas[0].position.set(0.48, 0.205, 0); this.rodas[1].position.set(-0.5, 0.205, 0); tudo.add(...this.rodas); }
    tudo.add(tronco, this.base);
    if (P.pernas) tudo.add(...this.pes, ...this.coxas); if (P.pernas === 2) tudo.add(...this.canelas);
    this.posicionar(); this.atualizar(0);
  }

  atualizar(dt: number, e: EntradaFigura = {}): void {
    const { t = 0, camera, outro, ajuste } = e, g = novoGesto(), { p } = g;
    this.relogio += dt;
    Object.assign(this.passeio, { x: 0, y: 0, z: 0, giro: 0 });
    this.raiz.updateMatrixWorld();
    [g.olhoY, g.olhoP] = this.mirar(camera); [g.outroY, g.outroP] = this.mirar(outro); this.verCamera(camera);
    ajuste?.(g);
    // a cara é um destino: o quanto ela pega depende da força
    const c = CARAS[g.cara]; for (const n in c) { const i = n as keyof Pose; p[i] = misturar(p[i], c[i]!, g.forca); }
    this.reagir(p, dt);
    const pisca = (t + 0.4 * (this.planta.altura * 7 % 3)) % 3.3; if (p.palpE > 0.2 && p.palpE < 1.15) { const f = trilha(pisca, 2.95, 1, 3.03, 0.03, 3.1, 0.03, 3.2, 1); p.palpE *= f; p.palpD *= f; }
    const voz = this.voz(); if (voz.abre > 0) { p.boca = Math.max(p.boca * 0.4, 0.1 + 0.75 * voz.abre); p.larga *= misturar(1, voz.larga, 0.6); }
    const s = this.atual, a = this.novo ? 1 : aproximar(24, dt);
    for (const k in p) { const i = k as keyof Pose; s[i] = DIRETO.has(i) ? p[i] : misturar(s[i], p[i], a); }
    if (g.fora.cabeca || this.caiu) { const c = g.fora.cabeca; this.solta.cabeca = c ? { m: new THREE.Matrix4().compose(v1.set(c[0], c[1], c[2]), q1.setFromEuler(new THREE.Euler(c[3], c[4], 0, 'YXZ')), v2.set(1, 1, 1)), local: true } : null; }
    if (g.fora.bracos[0] || g.fora.bracos[1] || this.caiu) for (const i of [0, 1] as const) { const b = g.fora.bracos[i]; this.solta.bracos[i] = b ? { ombro: new THREE.Vector3(b[0], b[1], b[2]), pulso: new THREE.Vector3(b[3], b[4], b[5]), polo: new THREE.Vector3(0, 1, 0), local: true } : null; }
    this.caiu = !!(g.fora.cabeca || g.fora.bracos[0] || g.fora.bracos[1]);
    Object.assign(this.passeio, { x: s.x, y: s.y, z: s.z, giro: s.giro });
    this.posicionar();
    if (s.treme) { const w = this.relogio; this.raiz.position.x += 0.012 * s.treme * Math.sin(w * 61); this.raiz.position.z += 0.012 * s.treme * Math.sin(w * 73 + 1); }
    this.montar(s, g, dt); this.rosto(s);
    this.novo = false;
  }
  private reagir(p: Pose, dt: number): void {
    const u = (this.cutucao += dt); if (u > 1) return;
    const k = 1 - suave((u - 0.55) / 0.45), bate = Math.exp(-u * 5);
    p.amassa *= 1 - (this.tipo === 'massinha' ? 0.34 : 0.12) * bate * Math.cos(u * 24); p.rola += 0.08 * bate * Math.sin(u * 22);
    p.palpE = misturar(p.palpE, 1.25, k); p.palpD = misturar(p.palpD, 1.25, k); p.sobE = p.sobD = misturar(p.sobE, 0.9, k);
  }

  private montar(s: Pose, g: Gesto, dt: number): void {
    const P = this.planta, { tronco: T, cabeca: H, tipo } = this, mole = tipo === 'massinha' ? 1 : tipo === 'soldado' || tipo === 'mecanico' || tipo === 'carrinho' ? 0.5 : 0.75;
    this.tombar(s.tomba, s.tombaZ, s.tomba > 0 ? P.pes + 0.2 : -P.pes - 0.1, (s.tombaZ > 0 ? 1 : -1) * (P.pes + 0.12));
    const am = misturar(1, s.amassa, mole === 1 ? 1 : 0.85) * s.alto, largo = s.largo / Math.sqrt(Math.max(0.2, misturar(1, s.amassa, mole)));
    T.position.set(-0.04 * s.frente, P.quadril * (1 - 0.48 * s.abaixa), 0);
    T.rotation.set(s.rola, -s.gira, -s.frente, 'YZX'); T.scale.set(largo, am, largo); T.updateMatrix();
    if (tipo === 'soldado') { T.rotation.x *= 0.7; this.base.rotation.set(s.rola * 0.5, -s.gira * 0.2, -s.frente * 0.15); }
    // a cabeça não amassa junto
    const fora = this.solta.cabeca;
    if (fora) { if (fora.local) H.matrix.copy(fora.m); else H.matrix.copy(inv.copy(T.matrixWorld).invert()).multiply(fora.m); H.matrix.decompose(H.position, H.quaternion, H.scale); }
    else {
      const cabMole = tipo === 'massinha' ? 0.5 : 0;
      H.position.set(0, P.pescoco + s.pesc / am, 0); H.scale.set(misturar(1 / largo, 1, cabMole), misturar(1 / am, 1, cabMole), misturar(1 / largo, 1, cabMole));
      H.rotation.set(s.cabT, -s.cabY * (tipo === 'carrinho' ? 0.3 : 1), s.cabP * (tipo === 'carrinho' ? 0.4 : 1), 'YZX');
    }
    H.updateMatrix();
    // pés e pernas
    if (P.pernas) for (const i of [0, 1]) {
      const l = i ? -1 : 1, x = i ? s.p2x : s.p1x, y = i ? s.p2y : s.p1y, r = i ? s.p2r : s.p1r, pe = this.pes[i];
      pe.position.set(x, Math.max(0, y), l * P.pes); pe.rotation.set(0, 0, r); pe.updateMatrix();
      const alto = v1.set(P.coxa[0], P.coxa[1], l * P.coxa[2]).applyMatrix4(T.matrix), baixo = v2.set(tipo === 'boneca' ? -0.05 : 0, tipo === 'boneca' ? 0.2 : 0.12, 0).applyMatrix4(pe.matrix);
      if (P.pernas === 1) { ligar(this.coxas[i], baixo, alto); continue; }
      const L = (P.quadril - 0.14) / 2 + 0.03, d = Math.max(0.05, alto.distanceTo(baixo)), h = Math.sqrt(Math.max(0, L * L - (d * d) / 4));
      dir.subVectors(baixo, alto).normalize(); v3.set(1, 0, l * 0.18).addScaledVector(dir, -dir.x).normalize(); cot.addVectors(alto, baixo).multiplyScalar(0.5).addScaledVector(v3, h);
      ligar(this.canelas[i], baixo, cot); ligar(this.coxas[i], cot, alto);
    }
    if (tipo === 'carrinho') for (const r of this.rodas) r.rotation.z = -s.roda;
    if (P.rabo) this.balancarRabo(s, dt);
    this.moverBracos(g, dt);
  }
  private balancarRabo(s: Pose, dt: number): void {
    // o rabo chega atrasado em tudo o que ele faz: é assim que ele derruba as coisas
    const giro = this.raiz.rotation.y, vira = this.novo ? 0 : Math.atan2(Math.sin(giro - this.ultimoGiro), Math.cos(giro - this.ultimoGiro)); this.ultimoGiro = giro;
    const passos = Math.max(1, Math.ceil(dt * 120)), h = dt / passos;
    this.raboV.x += vira * 22;
    for (let i = 0; i < passos && dt > 0; i++) { this.raboV.x += (120 * (s.rabo - this.rabo.x) - 9 * this.raboV.x) * h; this.rabo.x += this.raboV.x * h; this.raboV.y += (150 * (s.raboY - this.rabo.y) - 9 * this.raboV.y) * h; this.rabo.y += this.raboV.y * h; }
    const l = limitar(this.rabo.x, -1.4, 1.4), y = limitar(this.rabo.y, -0.6, 1.2), w = 0.06 * Math.sin(this.relogio * 2.1);
    this.rabos.forEach((r, i) => r.rotation.set(0, (l + w * (i + 1)) * (0.35 + 0.2 * i), [0.12, -0.12, -0.2][i] - y * 0.4, 'YZX'));
  }
  private moverBracos(g: Gesto, dt: number): void {
    const P = this.planta, { tronco: T, cabeca: H } = this, a = this.novo ? 1 : aproximar(26, dt), L = P.braco, R = P.repouso ?? [0.06, -0.9, 0.16];
    for (const i of [0, 1] as const) {
      const h = g.m[i], l = i ? -1 : 1, fora = this.solta.bracos[i];
      S.set(P.ombro[0], P.ombro[1], l * P.ombro[2]);
      v1.set(P.ombro[0] + R[0] * L, P.ombro[1] + R[1] * L, l * (P.ombro[2] + R[2] * L));
      if (h.k > 0) {
        if (h.em === 'ombro') v2.set(P.ombro[0] + h.x * L, P.ombro[1] + h.y * L, l * (P.ombro[2] + h.z * L));
        else if (h.em === 'cabeca') v2.set(h.x * 0.38, 0.3 + h.y * 0.38, l * h.z * 0.38).applyMatrix4(H.matrix);
        else v2.set(h.x, h.y, h.z).applyMatrix4(inv.copy(this.tudo.matrix).multiply(T.matrix).invert());
        v1.lerp(v2, Math.min(1, h.k));
      }
      if (fora) { v1.copy(fora.pulso); if (!fora.local) T.worldToLocal(v1); this.pos[i].copy(v1); } else this.pos[i].lerp(v1, a);
      W.copy(this.pos[i]);
      if (fora) { S.copy(fora.ombro); if (!fora.local) T.worldToLocal(S); }
      // braço curto demais para o que a cena pede: a massinha e as luvas do carrinho esticam, os outros param no limite
      let d = Math.max(0.03, S.distanceTo(W)); const max = L * (this.tipo === 'massinha' || this.tipo === 'carrinho' ? 1.9 : 1.02);
      dir.subVectors(W, S).divideScalar(d); if (d > max && !fora) { W.copy(S).addScaledVector(dir, max); d = max; }
      const l1 = Math.max(L / 2, d / 2 + 0.002), polo = v3.set(-0.5, -0.55, l * 0.6);
      if (fora) polo.copy(fora.polo);
      polo.addScaledVector(dir, -polo.dot(dir)).normalize();
      cot.copy(S).addScaledVector(dir, d / 2).addScaledVector(polo, Math.sqrt(Math.max(0, l1 * l1 - (d * d) / 4)));
      ligar(this.bracos[i], S, cot); ligar(this.antebracos[i], cot, W);
      const M = this.maos[i]; M.position.copy(W); M.quaternion.slerp(q1.setFromUnitVectors(CIMA, v2.subVectors(W, cot).normalize()), this.novo ? 1 : a);
    }
  }

  private rosto(s: Pose): void {
    const P = this.planta, r = P.raio;
    this.olhos.forEach((o, i) => {
      const l = i ? -1 : 1, abre = limitar(i ? s.palpD : s.palpE, 0, 1.3), sob = i ? s.sobD : s.sobE;
      o.pupila.rotation.set(0, -s.olhoX * P.corre, s.olhoY * P.corre, 'YZX'); o.pupila.scale.set(1, s.pupila, s.pupila);
      o.tampa.rotation.z = misturar(-1.42, 0.62, limitar(abre, 0, 1)); o.tudo.scale.y = r * 1.14 * (1 + 0.16 * Math.max(0, abre - 1));
      o.sobre.position.set(P.olho[0] + r * (0.72 - 0.2 * Math.abs(sob)), P.olho[1] + P.sobrancelha + r * 0.6 * sob - (abre < 0.6 ? 0.25 * r * (0.6 - abre) : 0), l * P.olho[2] * 1.03);
      o.sobre.rotation.set(-l * s.raiva * 0.45, 0, 0);
    });
    if (P.mandibula) { this.mandibula.rotation.z = -limitar(0.03 + 0.62 * s.boca - 0.03 * s.riso, 0, 0.7); return; }
    const b = this.bocas!, w = P.boca![2] * 0.5 * s.larga, abre = s.boca, aberta = abre > 0.07, rd = aberta && Math.abs(s.riso) < 0.3;
    b.arco.visible = !aberta; b.lua.visible = aberta && !rd; b.redonda.visible = rd;
    const vira = s.riso < 0 ? Math.PI : 0;
    if (!aberta) { b.arco.scale.set(w, w * (0.12 + 0.62 * Math.min(1, Math.abs(s.riso))), w); b.arco.rotation.x = vira; b.arco.position.y = P.boca![1] + (s.riso < 0 ? -0.35 : 0.3) * w * Math.abs(s.riso); }
    else if (rd) b.redonda.scale.set(1, w * (0.35 + 1.1 * abre), w * 0.8);
    else { b.lua.scale.set(w, w * (0.3 + 1.35 * abre), w); b.lua.rotation.x = vira; b.lua.position.y = P.boca![1] + (s.riso < 0 ? -0.6 : 0.45) * w * (0.3 + abre); }
  }
}
