// Palhaço visto de longe: as mesmas formas e cores, com um décimo dos triângulos e nenhuma peça que se redesenha.
// É esta versão que aparece quando há dezenas de moradores na tela.
import * as THREE from 'three';
import { TAU, limitar, misturar } from '../../nucleo/matematica';
import { formaEstrela } from '../../nucleo/desenho';
import { ACO, Cola, PANO, TINTA, encaixe, grupo, malha, material, verniz } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';
import { ALTURA, CORES } from './partes';
import { forma, naFrente, pintura, type Expressao } from './rosto';

const bola = (r: number, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const caixote = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const giro = Math.PI / 2;
const marcar = <T extends THREE.Object3D>(o: T, parte: string): T => { o.traverse((k) => { k.userData.parte = parte; }); return o; };

/** Tinta que muda de cor em cada boneco e tinta que nunca muda, como a do nariz. */
export interface Tintas { roupa: THREE.Material; fixa: THREE.Material; rosto: THREE.Material }
let prontas: { env: THREE.Texture | null; t: Tintas } | null = null;
/** Todos os palhaços leves usam as mesmas tintas: a pintura do rosto é desenhada uma vez só. */
export const tintas = (envMap: THREE.Texture | null): Tintas => (prontas?.env === envMap ? prontas : (prontas = { env: envMap, t: misturarTintas(envMap) })).t;
const misturarTintas = (envMap: THREE.Texture | null): Tintas => ({ roupa: verniz(envMap), fixa: verniz(envMap), rosto: material(0xffffff, 0.42, { map: pintura(512), ...(envMap ? { envMap, envMapIntensity: 0.42 } : {}) }) });

export function caixaLeve(m: THREE.Material): THREE.Mesh {
  const c = new Cola(), H = ALTURA;
  for (const x of [-1, 1]) for (const z of [-1, 1]) c.por(caixote(0.115, H, 0.115), CORES.amarelo, [x * 0.455, H / 2, z * 0.455], TINTA);
  for (const y of [0.045, H - 0.045]) for (const s of [-1, 1]) { c.por(caixote(0.8, 0.085, 0.08), CORES.amarelo, [0, y, s * 0.465], TINTA); c.por(caixote(0.08, 0.085, 0.8), CORES.amarelo, [s * 0.465, y, 0], TINTA); }
  for (const s of [-1, 1]) { c.por(caixote(0.05, H - 0.02, 0.84), '#b98245', [s * 0.42, H / 2, 0], PANO); c.por(caixote(0.84, H - 0.02, 0.05), '#b98245', [0, H / 2, s * 0.42], PANO); }
  c.por(caixote(0.84, 0.04, 0.84), '#8d5f30', [0, 0.03, 0], PANO);
  const chapa = new THREE.PlaneGeometry(0.82, H - 0.1);
  [[0.4615, 0, giro], [0, 0.4615, 0], [0, -0.4615, Math.PI], [-0.4615, 0, -giro]].forEach(([x, z, g], i) => {
    const em = (px: number, py: number, frente: number) => encaixe(x, H / 2, z, 0, g, 0).multiply(new THREE.Matrix4().makeTranslation(px, py, frente));
    c.por(chapa, CORES.azul, em(0, 0, 0), TINTA);
    if (i % 3 === 0) { for (const [r, cor, k] of [[0.31, CORES.creme, 0.003], [0.255, CORES.amarelo, 0.006]] as const) c.por(new THREE.ShapeGeometry(formaEstrela(r)), cor, em(0, -0.02, k), TINTA); c.por(new THREE.CircleGeometry(0.065, 8), CORES.vermelho, em(0, -0.02, 0.009), TINTA); }
    else if (i === 1) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) c.por(new THREE.CircleGeometry(0.5, 4), (a + b) % 2 ? CORES.amarelo : CORES.vermelho, em((a - 1.5) * 0.18, (b - 1) * 0.24, 0.003).multiply(new THREE.Matrix4().makeScale(0.165, 0.225, 1)), TINTA);
    else [[-1, 1, CORES.vermelho], [1, 1, CORES.amarelo], [0, 0, CORES.creme], [-1, -1, CORES.amarelo], [1, -1, CORES.vermelho]].forEach(([a, b, cor]) => c.por(new THREE.CircleGeometry(0.095, 9), cor as string, em((a as number) * 0.2, (b as number) * 0.2, 0.003), TINTA));
  });
  return marcar(malha(c.geometria(), m), 'caixa');
}
export function tampaLeve(m: THREE.Material): THREE.Mesh {
  const c = new Cola(), deitado = (y: number, baixo = false) => encaixe(0.53, y, 0, baixo ? giro : -giro);
  c.por(caixote(1.06, 0.075, 1.06), CORES.amarelo, [0.53, 0.03, 0], TINTA).por(new THREE.PlaneGeometry(0.9, 0.9), CORES.vermelho, deitado(0.0695), TINTA).por(new THREE.PlaneGeometry(0.9, 0.9), '#20493f', deitado(-0.0095, true), PANO);
  c.por(new THREE.CircleGeometry(0.075, 9), CORES.creme, deitado(0.072), TINTA);
  for (const r of [0.15, 0.29]) c.por(new THREE.RingGeometry(r, r + 0.07, 16), CORES.creme, deitado(0.072), TINTA);
  for (let i = 0; i < 9; i++) c.por(caixote(0.16, 0.002, 0.016), '#f4f7ee', [0.42 + 0.22 * Math.floor(i / 5), -0.011, -0.26 + 0.12 * (i % 5)], PANO);
  return marcar(malha(c.geometria(), m), 'tampa');
}
export function manivelaLeve(m: THREE.Material): THREE.Group {
  const ferro = '#dbe3ea', c = new Cola()
    .por(new THREE.CylinderGeometry(0.075, 0.09, 0.03, 9), CORES.vermelho, encaixe(0, 0, 0, giro), TINTA).por(new THREE.CylinderGeometry(0.023, 0.023, 0.12, 5), ferro, encaixe(0, 0, 0.06, giro), ACO)
    .por(new THREE.CylinderGeometry(0.023, 0.023, 0.21, 5), ferro, encaixe(0, -0.1, 0.115), ACO).por(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 5), ferro, encaixe(0, -0.2, 0.15, giro), ACO).por(bola(0.066, 7, 5), CORES.amarelo, [0, -0.2, 0.225], TINTA);
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'manivela');
}
export function sapatoLeve(lado: number, m: THREE.Material): THREE.Group {
  const c = new Cola()
    .por(bola(1, 9, 6), CORES.verde, encaixe(0.1, 0.115, 0, 0, 0, 0, 0.2, 0.1, 0.115), TINTA).por(bola(1, 10, 7), '#ffffff', encaixe(0.37, 0.125, lado * 0.02, 0, 0, 0, 0.165, 0.11, 0.148), TINTA)
    .por(new THREE.CylinderGeometry(1, 1, 0.05, 14), CORES.amarelo, encaixe(0.2, 0.028, lado * 0.008, 0, 0, 0, 0.36, 1, 0.155), TINTA).por(caixote(0.05, 0.03, 0.12), '#ffffff', encaixe(0.17, 0.212, 0, 0, 0, -0.35), PANO);
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'sapato');
}
/** Tecido listrado de y = 0 a y = 1, para esticar entre dois pontos. */
function listrado(raio: number, faixas: number, cor: string, lados = 7): THREE.BufferGeometry {
  const c = new Cola();
  for (let i = 0; i < faixas; i++) c.por(new THREE.CylinderGeometry(raio, raio, 1 / faixas, lados, 1, true), i % 2 ? '#ffffff' : cor, [0, (i + 0.5) / faixas, 0], PANO);
  return c.geometria();
}
export const meiaLeve = (): THREE.BufferGeometry => listrado(0.057, 5, CORES.vermelho);
export const mangaLeve = (): THREE.BufferGeometry => listrado(0.054, 5, CORES.verde, 6);
export function molaLeve(): THREE.BufferGeometry {
  const N = 57, t = new Tubo(N, 4, () => '#aebccb');
  for (let i = 0; i < N; i++) { const u = i / (N - 1), a = u * TAU * 8, r = 0.185 * (1.12 - 0.2 * u); t.ponto(i, Math.cos(a) * r, u, Math.sin(a) * r); }
  t.refazer(0.027);
  return new Cola().por(t.geometria, '#ffffff', undefined, ACO).geometria();
}
export function roupaLeve(m: THREE.Material): THREE.Group {
  const perfil = [[0.001, 0], [0.2, 0], [0.235, 0.05], [0.205, 0.15], [0.13, 0.29], [0.001, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), c = new Cola().por(new THREE.LatheGeometry(perfil, 11), CORES.vermelho, undefined, PANO);
  for (let i = 0; i < 14; i++) { const cima = i % 2, a = (i / 14) * TAU + 0.22, r = cima ? 0.19 : 0.232; c.por(new THREE.CircleGeometry(0.028, 6), CORES.creme, encaixe(0, 0, 0, 0, -a, 0).multiply(encaixe(r + 0.004, cima ? 0.18 : 0.075, 0, 0, giro, 0).multiply(new THREE.Matrix4().makeRotationX(cima ? -0.4 : 0))), PANO); }
  for (const [y, x] of [[0.09, 0.236], [0.185, 0.2]]) c.por(bola(0.042, 6, 5), CORES.amarelo, [x, y, 0], PANO);
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'corpo');
}
export function golaLeve(m: THREE.Material): THREE.Group {
  const c = new Cola();
  for (const [r0, r1, y, cor, fase] of [[0.1, 0.4, 0, CORES.amarelo, 0], [0.08, 0.3, 0.045, CORES.verde, 1.6]] as const) {
    const A = 44, pos: number[] = [], idx: number[] = [], raios = [r0, misturar(r0, r1, 0.84), r1];
    for (const [j, r] of raios.entries()) for (let i = 0; i <= A; i++) { const a = (i / A) * TAU, w = Math.sin(a * 11 + fase); pos.push(Math.cos(a) * r, y + 0.05 * w * (j / 2) - 0.05 * (j / 2) ** 2, Math.sin(a) * r); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
    for (const avesso of [false, true]) {
      const g = new THREE.BufferGeometry(), ix = avesso ? idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]) : idx;
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      c.por(g, (x, _y, z) => (Math.hypot(x, z) > r1 * 0.95 ? cor : '#ffffff'), undefined, PANO);
    }
  }
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'corpo');
}
export function cabeloLeve(lado: number, m: THREE.Material): THREE.Mesh {
  const c = new Cola();
  for (const [x, y, z, r] of [[0, 0, 0, 0.17], [-0.05, 0.14, -0.015, 0.125], [0.02, -0.14, 0.01, 0.13], [-0.1, -0.03, 0, 0.13], [0.07, 0.06, 0.05, 0.11], [0.04, -0.05, 0.09, 0.1], [-0.03, 0.05, 0.1, 0.11]]) c.por(bola(r, 7, 5), CORES.cabelo, [x, y, z * lado], PANO);
  return marcar(malha(c.geometria(), m), 'cabelo');
}
export function chapeuLeve(m: THREE.Material): { grupo: THREE.Group; flor: THREE.Group } {
  const perfil = [[0.001, -0.012], [0.25, 0.006], [0.262, 0.026], [0.2, 0.004], [0.17, 0.02], [0.166, 0.1], [0.12, 0.175], [0.001, 0.2]].map(([a, b]) => new THREE.Vector2(a, b));
  const c = new Cola().por(new THREE.LatheGeometry(perfil, 12), CORES.amarelo, undefined, PANO).por(new THREE.CylinderGeometry(0.173, 0.178, 0.045, 12, 1, true), CORES.vermelho, [0, 0.042, 0], PANO);
  c.por(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), '#3aa24a', encaixe(0.02, 0.13, 0.18, 0.2), PANO);
  const g = marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'chapeu'), flor = new Cola();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; flor.por(new THREE.OctahedronGeometry(1), '#ffffff', encaixe(0.032, 0.225 + 0.045 * Math.sin(a), 0.2 + 0.045 * Math.cos(a), -a, 0, 0, 0.012, 0.022, 0.036), PANO); }
  // margarida para elas, pompom para eles: a roupa escolhe
  const dela = malha(flor.por(bola(0.028, 6, 4), '#ffb81f', [0.04, 0.225, 0.2], PANO).geometria(), m), dele = malha(new Cola().por(bola(0.042, 7, 5), '#ff7a24', [0.03, 0.225, 0.2], PANO).geometria(), m);
  dela.userData.so = 'menina'; dele.userData.so = 'menino'; dela.visible = false; g.add(marcar(grupo(0, 0, 0, dela, dele), 'chapeu'));
  return { grupo: g, flor: grupo() };
}
export function maoLeve(lado: number, m: THREE.Material): THREE.Group {
  const c = new Cola().por(new THREE.CylinderGeometry(0.084, 0.084, 0.05, 9), CORES.amarelo, undefined, PANO).por(bola(1, 8, 6), '#ffffff', encaixe(0, 0.1, 0, 0, 0, 0, 0.058, 0.09, 0.085), PANO);
  for (const i of [-1, 0, 1]) c.por(new THREE.CapsuleGeometry(0.031, 0.075, 2, 5), '#ffffff', encaixe(0, 0.165 - Math.abs(i) * 0.012, i * 0.053, i * 0.12, 0, -0.45).multiply(new THREE.Matrix4().makeTranslation(0, 0.042, 0)), PANO);
  c.por(new THREE.CapsuleGeometry(0.031, 0.06, 2, 5), '#ffffff', encaixe(0.012, 0.085, lado * 0.068, lado * 0.7, 0, -0.2).multiply(new THREE.Matrix4().makeTranslation(0, 0.04, 0)), PANO);
  return marcar(grupo(0, 0, 0, malha(c.geometria(), m)), 'mao');
}

/** Boca pronta: lábios, céu e dentes numa malha só. */
function boca(aberta: number, riso: number, larga: number): THREE.BufferGeometry {
  const N = 9, L = 0.185 * larga, H = 0.225 * aberta, y0 = -0.187, s = riso * 0.085, aro = new Tubo(N * 2, 4, () => '#ffffff', true), v = new THREE.Vector3(), c = new Cola();
  const tira = (linhas: [number, number, number][][]) => { const g = new THREE.BufferGeometry(), idx: number[] = []; for (let i = 0; i < N - 1; i++) idx.push(i, i + N, i + 1, i + 1, i + N, i + N + 1); const p = linhas.flat(2); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 ? 0 : 1)), 3)); g.setIndex(idx); return g; };
  const cima: [number, number, number][] = [], baixo: [number, number, number][] = [], dente: [number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const u = (i / (N - 1)) * 2 - 1, z = u * L, meio = y0 + s * (u * u - 0.45), abre = H * Math.max(0, 1 - u * u) ** 0.55, a = meio + abre * 0.2, b = meio - abre * 0.8;
    naFrente(a, z, 0.012, v); aro.ponto(i, v.x, v.y, v.z); cima.push([v.x - 0.004, a, z]);
    naFrente(b, z, 0.012, v); aro.ponto(N * 2 - 1 - i, v.x, v.y, v.z); baixo.push([v.x - 0.004, b, z]);
    const d = a - Math.min(0.07, abre * 0.45); naFrente(d, z, 0.012, v); dente.push([v.x + 0.004, d, z]);
  }
  aro.refazer(0.027);
  if (H > 0.02) c.por(tira([cima, baixo]), '#5a1024', undefined, PANO).por(tira([cima.map(([x, y, z]) => [x + 0.004, y, z] as [number, number, number]), dente]), '#fffdf6', undefined, TINTA);
  return c.por(aro.geometria, '#d81f30', undefined, [0, 0.25]).geometria();
}

type Boca = 'riso' | 'sorriso' | 'triste' | 'grito';
export class RostoLeve {
  readonly grupo = grupo();
  readonly nariz: THREE.Mesh;
  private olhos: { s: number; tudo: THREE.Group; pupila: THREE.Group; cima: THREE.Object3D; baixo: THREE.Object3D }[] = [];
  private sobr: THREE.Mesh[] = [];
  private bocas: Record<Boca, THREE.Mesh>;

  constructor({ roupa, fixa, rosto }: Tintas) {
    const g = this.grupo, ovo = new THREE.SphereGeometry(1, 16, 11), p = ovo.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = forma(x, y, z); p.setXYZ(i, x * r, y * r, z * r); }
    g.add(marcar(malha(ovo, rosto), 'cabeca'));
    this.nariz = marcar(malha(new Cola().por(bola(0.1, 10, 8), '#e3202c', undefined, [0, 0.16]).geometria(), fixa, 0.415, -0.03, 0), 'nariz');
    g.add(this.nariz);
    const casca = new Cola().por(new THREE.SphereGeometry(1.075, 10, 4, 0, TAU, 0, giro), '#57b8ee', undefined, TINTA).geometria(), globo = new Cola().por(bola(1, 10, 7), '#ffffff', undefined, [0, 0.16]).geometria();
    const preta = new Cola().por(new THREE.SphereGeometry(1.03, 9, 3, 0, TAU, 0, 0.57).rotateZ(-giro), '#14121a', undefined, [0, 0.1]).por(bola(0.17, 5, 4), '#ffffff', [0.98, 0.28, 0.19], TINTA).geometria(), arco = new Cola().por(new THREE.CapsuleGeometry(0.029, 0.14, 2, 6), '#1f2a4d', encaixe(0, 0, 0, giro), TINTA).geometria();
    for (const s of [1, -1]) {
      const r = s > 0 ? 0.122 : 0.098, tudo = grupo(0.262, s > 0 ? 0.118 : 0.108, s * 0.132), pupila = grupo(0, 0, 0, malha(preta, fixa)), cima = grupo(0, 0, 0, malha(casca, roupa)), baixo = grupo(0, 0, 0, malha(casca, roupa)), dentro = grupo(0, 0, 0, malha(globo, fixa), pupila, cima, baixo);
      dentro.scale.setScalar(r); tudo.add(dentro); g.add(marcar(tudo, 'olho'));
      this.olhos.push({ s, tudo, pupila, cima, baixo });
      const b = marcar(malha(arco, fixa), 'cabeca');
      this.sobr.push(b); g.add(b);
    }
    const fazer = (a: number, r: number, l: number) => { const m = marcar(malha(boca(a, r, l), fixa), 'cabeca'); m.castShadow = false; g.add(m); return m; };
    this.bocas = { riso: fazer(0.62, 1, 1.1), sorriso: fazer(0.02, 0.8, 1), triste: fazer(0.04, -0.7, 0.95), grito: fazer(0.8, -0.2, 0.72) };
  }

  atualizar(e: Expressao): void {
    const n = Math.max(0.02, e.nariz), a = 1 + 0.55 * e.narizP;
    this.nariz.scale.set(n * (1 - 0.68 * e.narizP), n * a, n * a);
    for (const o of this.olhos) {
      const abre = o.s > 0 ? e.palpE : e.palpD, sb = this.sobr[o.s > 0 ? 0 : 1], alt = o.s > 0 ? e.sobE : e.sobD;
      o.pupila.rotation.set(0, -limitar(e.olhoX - o.s * e.vesgo, -1.2, 1.2) * 0.62, limitar(e.olhoY, -1.1, 1.1) * 0.6, 'YZX');
      o.tudo.scale.setScalar(1 + (0.14 * Math.max(0, abre - 1)) / 0.35);
      o.cima.rotation.set(-o.s * e.raiva * 0.42, 0, misturar(-1.42, 0.95, limitar(abre, 0, 1.3)), 'XZY');
      o.baixo.rotation.set(Math.PI, 0, misturar(0.95, 0.06, limitar(e.aperta, 0, 1)), 'XZY');
      sb.position.set(0.3, 0.296 + alt * 0.06, o.s * 0.147);
      sb.rotation.set(-o.s * (e.raiva * 0.6 - 0.24), -o.s * 0.45, 0);
    }
    const qual: Boca = e.boca > 0.3 ? (e.riso > -0.05 ? 'riso' : 'grito') : e.riso < -0.1 ? 'triste' : 'sorriso';
    for (const k in this.bocas) this.bocas[k as Boca].visible = k === qual;
  }
}
