// Peças do robô de lata: cabeça, tronco com porta de pilhas, braços de garra e pés de borracha.
// Medidas em palmos, como o palhaço. A frente é +X. `leve` monta a mesma peça com menos triângulos, para a multidão.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TAU, sorteio } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, TINTA, encaixe, grupo, malha, placa, type Acabamento } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';

export const CORES_ROBO = {
  lata: '#ff7a24', lataEscura: '#d8570f', aco: '#cfd8e1', acoEscuro: '#8796a6', visor: '#1d2636', creme: '#fff0cf', verde: '#14b8a6', vermelho: '#e3202c', amarelo: '#ffc629', borracha: '#2f394c', cobre: '#d9864a',
};
const C = CORES_ROBO;
const FOSCO: Acabamento = [0, 0.6], VIDRO: Acabamento = [0, 0.12];

type Mat = THREE.Material;
const marcar = <T extends THREE.Object3D>(o: T, parte: string): T => { o.traverse((x) => (x.userData.parte ??= parte)); return o; };
const caixa = (x: number, y: number, z: number, r: number, leve: boolean) => new RoundedBoxGeometry(x, y, z, leve ? 1 : 3, r);
const rolo = (r: number, h: number, leve: boolean, r2 = r, lados = 22) => new THREE.CylinderGeometry(r2, r, h, leve ? 10 : lados);
const bola = (r: number, leve: boolean) => new THREE.SphereGeometry(r, leve ? 10 : 20, leve ? 7 : 14);

/** Sanfona de borracha de y = 0 a y = 1: serve de perna, pescoço e braço, sempre esticada entre dois pontos. */
export function sanfona(r: number, gomos: number, leve: boolean): THREE.BufferGeometry {
  const perfil: THREE.Vector2[] = [], n = leve ? gomos * 2 : gomos * 6;
  for (let i = 0; i <= n; i++) { const u = i / n; perfil.push(new THREE.Vector2(r * (1 + 0.16 * Math.cos(u * gomos * TAU + Math.PI)), u)); }
  return new THREE.LatheGeometry(perfil, leve ? 8 : 18);
}

/** Lascas na tinta perto das bordas: brinquedo de verdade já caiu no chão. */
function lascas(c: Cola, semente: number, n: number, onde: (R: () => number) => THREE.Matrix4): void {
  const R = sorteio(semente);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape(), k = 6 + Math.floor(R() * 3), r = 0.012 + R() * 0.02;
    for (let j = 0; j < k; j++) { const a = (j / k) * TAU, q = r * (0.55 + 0.6 * R()); s.lineTo(Math.cos(a) * q * 1.6, Math.sin(a) * q); }
    c.por(new THREE.ShapeGeometry(s), i % 3 ? C.aco : C.acoEscuro, onde(R), ACO);
  }
}

// ---------- pés e pernas ----------
export function pe(m: Mat, leve: boolean): THREE.Group {
  const c = new Cola()
    .por(caixa(0.47, 0.12, 0.31, 0.05, leve), C.borracha, [0.07, 0.06, 0], BORRACHA)
    .por(caixa(0.41, 0.13, 0.265, 0.06, leve), C.lata, [0.065, 0.145, 0], TINTA)
    .por(rolo(0.105, 0.05, leve), C.aco, [0, 0.215, 0], ACO);
  if (!leve) for (const z of [-0.075, 0, 0.075]) c.por(new THREE.CapsuleGeometry(0.0105, 0.055, 3, 6), C.lataEscura, encaixe(0.225, 0.205, z, 0, 0, Math.PI / 2 - 0.12), TINTA);
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'pe');
}

// ---------- tronco ----------
export const TRONCO = { alto: 0.8, ombro: [0.0, 0.655, 0.47] as const, porta: 0.235 };

/** Raio, desenho da porta das pilhas. */
function raio(): THREE.ShapeGeometry {
  const s = new THREE.Shape(([[0.02, 0.085], [-0.055, -0.012], [-0.008, -0.012], [-0.026, -0.085], [0.055, 0.02], [0.006, 0.02]] as const).map(([a, b]) => new THREE.Vector2(a, b)));
  return new THREE.ShapeGeometry(s);
}

export interface PecasTronco { grupo: THREE.Group; porta: THREE.Group; pilhas: THREE.Mesh[]; ponteiro: THREE.Group; barras: THREE.Mesh }
export function tronco(m: Mat, leve: boolean): PecasTronco {
  const { alto } = TRONCO, c = new Cola();
  c.por(caixa(0.58, alto - 0.05, 0.84, 0.1, leve), C.lata, [0, alto / 2, 0], TINTA);
  for (const y of [0.05, alto - 0.05]) c.por(caixa(0.64, 0.075, 0.9, 0.036, leve), C.aco, [0, y, 0], ACO);
  for (const s of [1, -1]) c.por(rolo(0.135, 0.07, leve), C.aco, encaixe(0, TRONCO.ombro[1], s * 0.435, Math.PI / 2), ACO);
  // painel do peito
  c.por(placa(0.62, 0.25, 0.06, 0.03), C.creme, [0.288, 0.575, 0], FOSCO);
  c.por(placa(0.29, 0.125, 0.03, 0.018), C.visor, [0.312, 0.575, 0.12], VIDRO);
  c.por(new THREE.BoxGeometry(0.02, 0.05, 0.022), C.visor, [0.32, 0.575, -0.034], VIDRO);
  c.por(rolo(0.094, 0.022, leve, 0.094, 28), C.verde, encaixe(0.318, 0.58, -0.175, 0, 0, -Math.PI / 2), TINTA);
  c.por(rolo(0.077, 0.026, leve, 0.077, 28), '#ffffff', encaixe(0.319, 0.58, -0.175, 0, 0, -Math.PI / 2), FOSCO);
  if (!leve) {
    for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35; c.por(new THREE.BoxGeometry(0.004, 0.017, 0.007), i > 4 ? C.vermelho : C.visor, encaixe(0.3335, 0.58 + Math.cos(a) * 0.06, -0.175 - Math.sin(a) * 0.06, a), FOSCO); }
    const rebite = new THREE.SphereGeometry(0.019, 8, 6);
    for (const y of [0.05, alto - 0.05]) for (const z of [-0.33, -0.11, 0.11, 0.33]) { c.por(rebite, C.acoEscuro, [0.318, y, z], ACO); c.por(rebite, C.acoEscuro, [-0.318, y, z], ACO); }
    for (const s of [1, -1]) for (const x of [-0.18, 0.18]) for (const y of [0.05, alto - 0.05]) c.por(rebite, C.acoEscuro, [x, y, s * 0.448], ACO);
    // nas costas: respiro e chapinha do quintal
    for (const y of [0.5, 0.57, 0.64]) c.por(placa(0.36, 0.034, 0.017, 0.014, 0.004, 3), C.visor, encaixe(-0.287, y, 0, 0, Math.PI, 0), FOSCO);
    c.por(placa(0.3, 0.13, 0.03, 0.02), C.creme, encaixe(-0.287, 0.28, 0, 0, Math.PI, 0), FOSCO);
    lascas(c, 71, 9, (R) => encaixe(0.2915, 0.13 + R() * 0.56, (R() < 0.5 ? 1 : -1) * (0.325 + R() * 0.03), 0, Math.PI / 2, R() * 6));
  }
  // caixa das pilhas: moldura para fora, fundo escuro
  const y0 = TRONCO.porta;
  c.por(placa(0.47, 0.27, 0.03, 0.012), C.visor, [0.286, y0, 0], FOSCO);
  for (const s of [1, -1]) { c.por(caixa(0.11, 0.035, 0.52, 0.014, true), C.aco, [0.335, y0 + s * 0.145, 0], ACO); c.por(caixa(0.11, 0.31, 0.035, 0.014, true), C.aco, [0.335, y0, s * 0.245], ACO); }
  const g = marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'corpo');

  // duas pilhas deitadas. A faixa clara de um lado só mostra quando elas rolam
  const pilhas = [1, -1].map((s) => {
    const p = new Cola()
      .por(rolo(0.058, 0.3, leve), C.visor, encaixe(0, 0, 0, Math.PI / 2), TINTA)
      .por(rolo(0.0592, 0.104, leve), C.cobre, encaixe(0, 0, s * 0.1, Math.PI / 2), ACO)
      .por(rolo(0.022, 0.03, true), C.aco, encaixe(0, 0, s * 0.165, Math.PI / 2), ACO)
      .por(new THREE.BoxGeometry(0.012, 0.03, 0.12), C.creme, [0.054, 0, -s * 0.05], FOSCO)
      .por(new THREE.BoxGeometry(0.012, 0.03, 0.12), C.amarelo, [-0.054, 0, -s * 0.05], FOSCO);
    const a = malha(p.geometria(), m, 0.352, y0 + s * 0.066, 0);
    a.userData.parte = 'pilha';
    g.add(a);
    return a;
  });
  const p = new Cola()
    .por(placa(0.45, 0.255, 0.035, 0.03), C.creme, [0, 0, -0.225], TINTA)
    .por(raio(), C.vermelho, encaixe(0.0315, 0, -0.225, 0, Math.PI / 2, 0), TINTA)
    .por(rolo(0.018, 0.09, true), C.aco, [0.045, 0, -0.405], ACO)
    .por(rolo(0.016, 0.22, true), C.acoEscuro, [0, 0, 0], ACO);
  const porta = grupo(0.392, y0, 0.225, malha(p.geometria(), m));
  g.add(marcar(porta, 'porta'));

  const ponteiro = grupo(0.336, 0.565, -0.175, malha(new Cola().por(new THREE.BoxGeometry(0.004, 0.068, 0.012), C.vermelho, [0, 0.026, 0], TINTA).por(new THREE.SphereGeometry(0.012, 8, 6), C.visor, undefined, TINTA).geometria(), m));
  g.add(ponteiro);
  // quatro barras de carga, acesas uma a uma
  const barras = new Cola();
  for (let i = 0; i < 4; i++) barras.por(placa(0.047, 0.08, 0.01, 0.01, 0.003, 2), '#ffffff', [0.327, 0.575, 0.215 - i * 0.0635], FOSCO);
  const b = malha(barras.geometria(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  b.castShadow = b.receiveShadow = false;
  b.userData.parte = 'corpo';
  g.add(b);
  return { grupo: g, porta, pilhas, ponteiro, barras: b };
}

// ---------- cabeça ----------
export const CABECA = { alto: 0.56, olho: [0.262, 0.332, 0.162] as const, raio: 0.128, boca: 0.118 };

export interface PecasCabeca { grupo: THREE.Group; cranio: THREE.Mesh; tampa: THREE.Group; antena: THREE.Group; ponta: THREE.Group; bulbo: THREE.Mesh; orelhas: THREE.Group[] }
export function cabeca(m: Mat, pintura: Mat, leve: boolean): PecasCabeca {
  const { alto } = CABECA, g = grupo(), c = new Cola(), [ox, oy, oz] = CABECA.olho;
  // só a lata pintada esquenta quando ele fica bravo; por isso ela é uma malha separada
  const lata = new Cola().por(caixa(0.54, alto, 0.8, 0.15, leve), C.lata, [0, alto / 2, 0], TINTA);
  const cranio = malha(lata.geometria(), pintura);
  c.por(placa(0.69, 0.43, 0.13, 0.03), C.visor, [0.256, 0.262, 0], VIDRO);
  c.por(caixa(0.4, 0.05, 0.5, 0.024, leve), C.aco, [0, 0.0, 0], ACO);
  for (const s of [1, -1]) c.por(new THREE.TorusGeometry(CABECA.raio + 0.012, 0.021, leve ? 5 : 9, leve ? 14 : 30), C.aco, encaixe(ox + 0.02, oy, s * oz, 0, Math.PI / 2, 0), ACO);
  c.por(placa(0.45, 0.012, 0.006, 0.006, 0.002, 2), C.acoEscuro, [0.284, 0.045, 0], ACO); // fenda por onde sai o papel
  if (!leve) for (const s of [1, -1]) for (const y of [0.09, 0.45]) c.por(new THREE.SphereGeometry(0.017, 8, 6), C.acoEscuro, [-0.12, y, s * 0.398], ACO);
  // boca do forno: aparece quando a tampa pula
  c.por(new THREE.CylinderGeometry(0.19, 0.19, 0.01, leve ? 10 : 24), C.visor, [-0.01, alto + 0.002, 0], FOSCO);
  const miolo = malha(c.geometria(), m);
  g.add(cranio, miolo);

  const t = new Cola()
    .por(caixa(0.44, 0.075, 0.62, 0.034, leve), C.lataEscura, [0, 0.03, 0], TINTA)
    .por(rolo(0.075, 0.05, leve, 0.05), C.aco, [-0.02, 0.09, 0], ACO);
  const tampa = grupo(0, alto - 0.01, 0, malha(t.geometria(), m));
  // antena: duas metades de mola, para poder cair como orelha triste
  const fio = (h: number) => {
    const N = leve ? 14 : 34, tb = new Tubo(N, leve ? 3 : 5, () => C.aco);
    for (let i = 0; i < N; i++) { const u = i / (N - 1), a = u * TAU * 2.5; tb.ponto(i, Math.cos(a) * 0.026, u * h, Math.sin(a) * 0.026); }
    tb.refazer(0.0085);
    return new Cola().por(tb.geometria, '#ffffff', undefined, ACO).geometria();
  };
  const antena = grupo(-0.02, 0.11, 0, malha(fio(0.12), m)), ponta = grupo(0, 0.12, 0, malha(fio(0.12), m));
  const bulbo = malha(bola(0.062, leve), new THREE.MeshStandardMaterial({ color: C.vermelho, roughness: 0.15, emissive: C.vermelho, emissiveIntensity: 0.25 }), 0, 0.165, 0);
  bulbo.userData.parte = 'antena';
  ponta.add(bulbo);
  antena.add(ponta);
  tampa.add(antena);
  g.add(tampa);
  marcar(antena, 'antena');

  const orelhas = [1, -1].map((s) => {
    const o = new Cola().por(rolo(0.1, 0.075, leve), C.verde, encaixe(0, 0, s * 0.03, Math.PI / 2), TINTA).por(rolo(0.055, 0.03, leve), C.aco, encaixe(0, 0, s * 0.075, Math.PI / 2), ACO);
    if (!leve) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; o.por(new THREE.BoxGeometry(0.018, 0.018, 0.07), C.verde, encaixe(Math.cos(a) * 0.1, Math.sin(a) * 0.1, s * 0.03, 0, 0, a), TINTA); }
    o.por(new THREE.BoxGeometry(0.014, 0.05, 0.012), C.creme, [0, 0.07, s * 0.063], FOSCO);
    const e = grupo(-0.02, 0.29, s * 0.4, malha(o.geometria(), m));
    marcar(e, 'orelha');
    g.add(e);
    return e;
  });
  marcar(g, 'cabeca');
  return { grupo: g, cranio, tampa, antena, ponta, bulbo, orelhas };
}

// ---------- braços ----------
export const BRACO = { cima: 0.33, baixo: 0.31 };
export interface PecasBraco { ombro: THREE.Mesh; cima: THREE.Mesh; cotovelo: THREE.Mesh; baixo: THREE.Mesh; mao: THREE.Group; dedos: THREE.Group[] }
export function braco(m: Mat, leve: boolean): PecasBraco {
  const punho = new Cola().por(rolo(0.062, 0.62, leve, 0.092), C.lata, [0, 0.42, 0], TINTA).por(rolo(0.096, 0.09, leve), C.aco, [0, 0.77, 0], ACO).por(rolo(0.05, 0.3, leve), C.aco, [0, 0.12, 0], ACO).por(rolo(0.052, 0.18, leve), C.acoEscuro, [0, 0.9, 0], ACO);
  const mao = grupo(), palma = new Cola().por(bola(0.062, leve), C.aco, [0, 0.01, 0], ACO).por(rolo(0.05, 0.05, leve), C.verde, [0, 0.045, 0], TINTA);
  mao.add(malha(palma.geometria(), m));
  // garra em C: dois ganchos de borracha
  const arco = new THREE.TorusGeometry(0.092, 0.031, leve ? 5 : 9, leve ? 7 : 14, Math.PI * 0.86);
  const dedos = [1, -1].map((s) => {
    const d = new Cola().por(arco, C.verde, encaixe(s * 0.0, 0.092, 0, 0, s > 0 ? 0 : Math.PI, -Math.PI / 2 + 0.1), TINTA), f = arco.parameters.arc;
    for (const a of [0, f]) d.por(new THREE.SphereGeometry(0.031, leve ? 6 : 10, leve ? 5 : 8), C.verde, encaixe(s * 0.0, 0.092, 0, 0, s > 0 ? 0 : Math.PI, -Math.PI / 2 + 0.1).multiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.092, Math.sin(a) * 0.092, 0)), TINTA);
    const e = grupo(0, 0.045, 0, malha(d.geometria(), m));
    mao.add(e);
    return e;
  });
  const parte = <T extends THREE.Object3D>(o: T) => marcar(o, 'mao');
  return {
    ombro: parte(malha(new Cola().por(bola(0.108, leve), C.aco, undefined, ACO).geometria(), m)),
    cima: parte(malha(new Cola().por(sanfona(0.062, 5, leve), C.borracha, undefined, BORRACHA).geometria(), m)),
    cotovelo: parte(malha(new Cola().por(bola(0.078, leve), C.aco, undefined, ACO).geometria(), m)),
    baixo: parte(malha(punho.geometria(), m)), mao: parte(mao), dedos,
  };
}
