// Os corpos dos sete brinquedos que chegaram com o upgrade. Cada um é uma lista de peças penduradas no mesmo esqueleto; quem mexe é figura.ts.
// Todos olham para +X, com o chão em y = 0 e perto de dois palmos de altura.
import * as THREE from 'three';
import { TAU } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, placa, type Acabamento } from '../../nucleo/pecas';
import type { Tipo } from '../../regras/conteudo';

export type TipoNovo = Exclude<Tipo, 'robo' | 'urso' | 'palhaco'>;
export const NOVOS: readonly TipoNovo[] = ['soldado', 'mecanico', 'boneca', 'carrinho', 'articulado', 'massinha', 'dinossauro'];
export const ehNovo = (t: Tipo): t is TipoNovo => (NOVOS as readonly Tipo[]).includes(t);

/** Cor de fábrica de cada pedaço que aceita tinta. */
export const CORES_NOVOS: Record<TipoNovo, Record<string, string>> = {
  soldado: { corpo: '#5f8f3b', cabeca: '#5f8f3b', mao: '#5f8f3b', pe: '#5f8f3b', capacete: '#41692a' },
  mecanico: { macacao: '#17a398', camisa: '#ffc629', cabeca: '#f2a65a', mao: '#49505f', pe: '#8a5a2b', bone: '#8a4be0' },
  boneca: { vestido: '#ff4fa0', cabelo: '#f3c84b', sapato: '#d7263d', mao: '#b06be8' },
  carrinho: { corpo: '#e3202c', faixa: '#fff4dd', mao: '#f1ead8', roda: '#2a2d36' },
  articulado: { corpo: '#e3302c', calca: '#2f4fb5', mao: '#ffc629', pe: '#ffc629', cabelo: '#3a2318' },
  massinha: { corpo: '#8a4be0', mao: '#8a4be0', bolinha: '#ffc629' },
  dinossauro: { corpo: '#57b45a', barriga: '#f6e3a4', espinho: '#ff7a24', mao: '#57b45a', pe: '#57b45a' },
};
/** Cor da pele em volta dos olhos: as pálpebras são dela. */
export const PELE: Record<TipoNovo, { cor: string; pedaco: string | null }> = {
  soldado: { cor: '#5f8f3b', pedaco: 'cabeca' }, mecanico: { cor: '#f2a65a', pedaco: 'cabeca' }, boneca: { cor: '#f4bf98', pedaco: null }, carrinho: { cor: '#e3202c', pedaco: 'corpo' }, articulado: { cor: '#e2a578', pedaco: null }, massinha: { cor: '#8a4be0', pedaco: 'corpo' }, dinossauro: { cor: '#57b45a', pedaco: 'corpo' },
};

export type No = 'tronco' | 'cabeca' | 'mandibula' | 'mao' | 'pe' | 'base' | 'braco' | 'antebraco' | 'coxa' | 'canela' | 'rabo0' | 'rabo1' | 'rabo2' | 'roda0' | 'roda1';
export interface Peca { em: No; geo: Cola; pedaco?: string; sombra?: boolean; /** Nome para o toque. */ parte?: string; /** Só aparece em quem pode usar: ver Roupa.vestir. */ so?: 'menina' | 'menino' | 'homem' }
export interface Planta {
  /** Altura do quadril, meia distância entre os pés, pescoço medido no tronco. */
  quadril: number; pes: number; pescoco: number; ombro: [number, number, number]; braco: number;
  /** Joelho de verdade, perna de um pedaço só, ou nenhuma. */
  pernas: 0 | 1 | 2; coxa: [number, number, number];
  olho: [number, number, number]; raio: number; sobrancelha: number; corDaSobrancelha: string;
  /** Lugar e largura da boca. Sem boca: quem fala é a mandíbula. */
  boca: [number, number, number] | null; bocaNoCorpo?: boolean; /** Onde a mão descansa. */ repouso?: [number, number, number]; mandibula?: [number, number]; rabo?: [number, number, number, number];
  altura: number; olhos: number;
  /** Até onde as pupilas correm. */
  corre: number;
}

const caixa = (x: number, y: number, z: number, r = 0.05, n = 3): THREE.BufferGeometry => { const g = placa(z, y, r, x, Math.min(0.03, x * 0.3), n); g.translate(-x / 2, 0, 0); return g; };
const bola = (n: number, m = n * 0.7): THREE.SphereGeometry => new THREE.SphereGeometry(1, Math.max(8, Math.round(n)), Math.max(6, Math.round(m)));
const torno = (pontos: [number, number][], n: number): THREE.LatheGeometry => new THREE.LatheGeometry(pontos.map(([r, y]) => new THREE.Vector2(r, y)), Math.max(10, Math.round(n)));
const cano = (r0: number, r1: number, n: number): THREE.BufferGeometry => { const g = new THREE.CylinderGeometry(r1, r0, 1, Math.max(6, Math.round(n)), 1); g.translate(0, 0.5, 0); return g; };
const PLASTICO: Acabamento = [0, 0.32], FOSCO: Acabamento = [0, 0.6], PELE_DE_PLASTICO: Acabamento = [0, 0.45];

/** `n` é a finura: 1 de perto, 0.5 de longe. */
export function moldar(t: TipoNovo, n: number): { planta: Planta; pecas: Peca[] } { return MOLDES[t](n); }

const MOLDES: Record<TipoNovo, (n: number) => { planta: Planta; pecas: Peca[] }> = {
  // ---------- soldado: plástico verde de uma cor só, pés presos na base ----------
  soldado: (n) => {
    const C = CORES_NOVOS.soldado, q = (k: number) => k * n, tronco = new Cola(), cab = new Cola(), capa = new Cola(), base = new Cola(), mao = new Cola();
    // rebarba de molde: a linha em volta da base, que ninguém limou
    base.por(new THREE.CylinderGeometry(0.5, 0.54, 0.09, q(28)), C.pe, encaixe(0.02, 0.045, 0, 0, 0, 0, 1.05, 1, 0.92), PLASTICO).por(new THREE.TorusGeometry(0.535, 0.012, 5, q(28)), C.pe, encaixe(0.02, 0.05, 0, Math.PI / 2, 0, 0, 1.05, 0.92, 1), PLASTICO);
    for (const s of [1, -1]) { base.por(bola(q(16)), C.pe, encaixe(0.1, 0.15, s * 0.2, 0, 0, 0, 0.21, 0.13, 0.14), PLASTICO).por(cano(0.12, 0.14, q(12)), C.pe, encaixe(0.02, 0.12, s * 0.19, 0, 0, 0, 1, 0.42, 1), PLASTICO).por(new THREE.TorusGeometry(0.125, 0.025, 6, q(14)), C.pe, encaixe(0.02, 0.27, s * 0.19, Math.PI / 2), PLASTICO); }
    tronco.por(torno([[0, -0.1], [0.2, -0.1], [0.27, -0.04], [0.27, 0.1], [0.24, 0.2], [0.3, 0.42], [0.29, 0.56], [0.17, 0.66], [0, 0.68]], q(20)), C.corpo, encaixe(0, 0, 0, 0, 0, 0, 0.86, 1, 1.08), PLASTICO)
      .por(new THREE.TorusGeometry(0.265, 0.035, 6, q(22)), C.corpo, encaixe(0, 0.12, 0, Math.PI / 2, 0, 0, 0.88, 1.08, 1), PLASTICO).por(caixa(0.05, 0.1, 0.13, 0.02, 2), C.corpo, [0.245, 0.12, 0], PLASTICO)
      .por(caixa(0.2, 0.38, 0.4, 0.08, 3), C.corpo, [-0.32, 0.38, 0], PLASTICO).por(new THREE.CapsuleGeometry(0.085, 0.34, 3, q(10)), C.corpo, encaixe(-0.32, 0.64, 0, Math.PI / 2), PLASTICO);
    for (const s of [1, -1]) tronco.por(caixa(0.06, 0.13, 0.14, 0.03, 2), C.corpo, encaixe(0.235, 0.4, s * 0.15, 0, -s * 0.35), PLASTICO).por(bola(q(12)), C.corpo, encaixe(0, 0.52, s * 0.3, 0, 0, 0, 0.12, 0.11, 0.11), PLASTICO);
    cab.por(bola(q(24)), C.cabeca, encaixe(0.02, 0.28, 0, 0, 0, 0, 0.3, 0.31, 0.3), PLASTICO).por(bola(q(12)), C.cabeca, encaixe(0.32, 0.2, 0, 0, 0, 0, 0.075, 0.065, 0.07), PLASTICO).por(bola(q(14)), C.cabeca, encaixe(0.13, 0.05, 0, 0, 0, 0, 0.18, 0.1, 0.2), PLASTICO);
    for (const s of [1, -1]) cab.por(bola(q(10)), C.cabeca, encaixe(0, 0.24, s * 0.3, 0, 0, 0, 0.06, 0.08, 0.04), PLASTICO);
    capa.por(new THREE.SphereGeometry(1, Math.round(q(26)), Math.round(q(12)), 0, TAU, 0, 1.62), C.capacete, encaixe(-0.01, 0.36, 0, 0, 0, 0.09, 0.37, 0.33, 0.38), PLASTICO).por(new THREE.TorusGeometry(0.37, 0.026, 6, q(28)), C.capacete, encaixe(-0.01, 0.35, 0, Math.PI / 2 , 0.09, 0, 1.03, 1.05, 1), PLASTICO)
      .por(new THREE.TorusGeometry(0.31, 0.016, 5, q(20), Math.PI), '#2c4a1c', encaixe(0.05, 0.33, 0, 0, Math.PI / 2, Math.PI, 1, 1.02, 1), FOSCO).por(placa(0.13, 0.13, 0.03, 0.012), '#f6e3a4', encaixe(0.335, 0.5, 0, 0, 0, 0.42), FOSCO);
    mao.por(bola(q(12)), C.mao, encaixe(0, 0.03, 0, 0, 0, 0, 0.085, 0.1, 0.075), PLASTICO).por(bola(q(8)), C.mao, encaixe(0.07, 0.03, 0, 0, 0, 0.5, 0.035, 0.07, 0.035), PLASTICO);
    return {
      planta: { quadril: 0.6, pes: 0.2, pescoco: 0.66, ombro: [0, 0.52, 0.32], braco: 0.56, pernas: 0, coxa: [0, 0, 0], olho: [0.275, 0.3, 0.115], raio: 0.078, sobrancelha: 0.13, corDaSobrancelha: '#2c4a1c', boca: [0.305, 0.09, 0.17], altura: 2.05, olhos: 1.55, corre: 0.4 },
      pecas: [{ em: 'base', geo: base, pedaco: 'pe', sombra: true }, { em: 'tronco', geo: tronco, pedaco: 'corpo', sombra: true }, { em: 'cabeca', geo: cab, pedaco: 'cabeca', sombra: true }, { em: 'cabeca', geo: capa, pedaco: 'capacete', sombra: true, parte: 'capacete' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'braco', geo: new Cola().por(cano(0.088, 0.078, q(10)), C.corpo, undefined, PLASTICO).por(bola(q(10)), C.corpo, encaixe(0, 1, 0, 0, 0, 0, 0.078, 0.14, 0.078), PLASTICO), pedaco: 'corpo' }, { em: 'antebraco', geo: new Cola().por(cano(0.075, 0.062, q(10)), C.corpo, undefined, PLASTICO), pedaco: 'corpo' }],
    };
  },
  // ---------- mecânico: feito de blocos, com pinos quadrados, macacão, boné e luvas de encaixe ----------
  mecanico: (n) => {
    const C = CORES_NOVOS.mecanico, mac = new Cola(), cam = new Cola(), cab = new Cola(), bone = new Cola(), mao = new Cola(), pe = new Cola(), r = n > 0.7 ? 4 : 2;
    mac.por(caixa(0.44, 0.34, 0.62, 0.05, r), C.macacao, [0, 0.07, 0], PLASTICO).por(caixa(0.05, 0.3, 0.4, 0.05, r), C.macacao, [0.215, 0.36, 0], PLASTICO).por(caixa(0.03, 0.13, 0.22, 0.03, r), '#0f7d74', [0.245, 0.33, 0], FOSCO).por(new THREE.CapsuleGeometry(0.016, 0.12, 2, 6), '#ffd75e', [0.265, 0.4, -0.05], PLASTICO);
    for (const s of [1, -1]) mac.por(caixa(0.44, 0.24, 0.085, 0.03, 2), C.macacao, [0, 0.5, s * 0.17], PLASTICO).por(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), '#ffd75e', encaixe(0.245, 0.45, s * 0.16, 0, 0, Math.PI / 2), ACO);
    cam.por(caixa(0.4, 0.4, 0.58, 0.05, r), C.camisa, [0, 0.4, 0], PLASTICO);
    // pinos quadrados em cima dos ombros e da cabeça: é por eles que tudo se encaixa
    for (const s of [1, -1]) cam.por(caixa(0.11, 0.06, 0.11, 0.02, 2), C.camisa, [0.0, 0.62, s * 0.235], PLASTICO);
    cab.por(caixa(0.5, 0.46, 0.54, 0.1, r + 1), C.cabeca, [0, 0.28, 0], PELE_DE_PLASTICO).por(caixa(0.09, 0.1, 0.11, 0.025, 2), '#e08b3e', [0.285, 0.22, 0], PELE_DE_PLASTICO);
    // bigode de duas pecinhas inclinadas, só para eles
    const bigode = new Cola(); for (const s of [1, -1]) bigode.por(caixa(0.05, 0.065, 0.15, 0.025, 2), '#5a3216', encaixe(0.272, 0.138, s * 0.075, s * 0.22), FOSCO);
    for (const s of [1, -1]) cab.por(caixa(0.12, 0.12, 0.05, 0.02, 2), C.cabeca, [0.0, 0.24, s * 0.28], PELE_DE_PLASTICO);
    bone.por(caixa(0.54, 0.15, 0.58, 0.07, r), C.bone, [-0.005, 0.55, 0], PLASTICO).por(caixa(0.3, 0.05, 0.5, 0.03, r), C.bone, [0.36, 0.5, 0], PLASTICO).por(caixa(0.13, 0.07, 0.13, 0.02, 2), C.bone, [-0.06, 0.655, 0], PLASTICO).por(caixa(0.03, 0.1, 0.16, 0.02, 2), '#fff4dd', [0.272, 0.575, 0], FOSCO).por(caixa(0.012, 0.05, 0.05, 0.01, 1), '#d7263d', [0.292, 0.575, 0], FOSCO);
    mao.por(caixa(0.15, 0.13, 0.13, 0.03, 2), C.mao, [0, 0.05, 0], PLASTICO).por(caixa(0.05, 0.1, 0.12, 0.02, 2), C.mao, [0.05, 0.14, 0], PLASTICO).por(caixa(0.05, 0.1, 0.05, 0.02, 2), C.mao, [-0.05, 0.13, 0.02], PLASTICO);
    pe.por(caixa(0.36, 0.17, 0.26, 0.04, r), C.pe, [0.06, 0.085, 0], PLASTICO).por(caixa(0.37, 0.05, 0.27, 0.02, 2), '#4d3218', [0.06, 0.025, 0], BORRACHA);
    return {
      planta: { quadril: 0.52, pes: 0.17, pescoco: 0.63, ombro: [0, 0.48, 0.35], braco: 0.58, pernas: 1, coxa: [0, 0.0, 0.17], olho: [0.255, 0.33, 0.125], raio: 0.078, sobrancelha: 0.115, corDaSobrancelha: '#5a3216', boca: [0.266, 0.088, 0.18], altura: 2.0, olhos: 1.48, corre: 0.4 },
      pecas: [{ em: 'tronco', geo: mac, pedaco: 'macacao', sombra: true }, { em: 'tronco', geo: cam, pedaco: 'camisa' }, { em: 'cabeca', geo: cab, pedaco: 'cabeca', sombra: true }, { em: 'cabeca', geo: bone, pedaco: 'bone', sombra: true, parte: 'bone' }, { em: 'cabeca', geo: bigode, so: 'homem' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'pe', geo: pe, pedaco: 'pe', sombra: true },
        { em: 'braco', geo: new Cola().por(caixa(0.16, 1, 0.16, 0.03, 2), C.camisa, [0, 0.5, 0], PLASTICO), pedaco: 'camisa' }, { em: 'antebraco', geo: new Cola().por(caixa(0.13, 1, 0.13, 0.03, 2), C.camisa, [0, 0.5, 0], PLASTICO), pedaco: 'camisa' }, { em: 'coxa', geo: new Cola().por(caixa(0.26, 1, 0.24, 0.03, 2), C.macacao, [0, 0.5, 0], PLASTICO), pedaco: 'macacao', sombra: true }],
    };
  },
  // ---------- boneca: salto que não sai do pé, vestido e um cabelo que ocupa espaço ----------
  boneca: (n) => {
    const C = CORES_NOVOS.boneca, P = PELE.boneca.cor, q = (k: number) => k * n, corpo = new Cola(), ves = new Cola(), cab = new Cola(), cabelo = new Cola(), mao = new Cola(), pe = new Cola();
    corpo.por(cano(0.07, 0.06, q(12)), P, encaixe(0, 0.6, 0, 0, 0, 0, 1, 0.16, 1), PELE_DE_PLASTICO).por(bola(q(14)), P, encaixe(0, 0.55, 0, 0, 0, 0, 0.13, 0.09, 0.22), PELE_DE_PLASTICO);
    for (let i = 0; i < 9; i++) { const a = -1.25 + (i / 8) * 2.5; corpo.por(bola(q(8)), '#fff8ec', encaixe(Math.cos(a) * 0.095, 0.61 - Math.cos(a) * 0.035, Math.sin(a) * 0.1, 0, 0, 0, 0.022), PLASTICO); }
    ves.por(torno([[0.62, -0.34], [0.6, -0.3], [0.44, -0.12], [0.27, 0.06], [0.15, 0.18], [0.14, 0.24], [0.19, 0.38], [0.2, 0.48], [0.15, 0.54], [0, 0.55]], q(26)), C.vestido, encaixe(0, 0, 0, 0, 0, 0, 0.95, 1, 1), PANO).por(torno([[0, -0.2], [0.5, -0.2], [0.62, -0.34]], q(22)), '#ffd3e6', undefined, PANO).por(new THREE.TorusGeometry(0.15, 0.03, 6, q(18)), '#fff4dd', encaixe(0, 0.2, 0, Math.PI / 2), PANO);
    // babado: gomos na barra
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ves.por(bola(q(9), 5), C.vestido, encaixe(Math.cos(a) * 0.585, -0.33, Math.sin(a) * 0.61, 0, -a, 0, 0.075, 0.07, 0.14), PANO); }
    for (const s of [1, -1]) ves.por(bola(q(10)), '#fff4dd', encaixe(0.14, 0.2, s * 0.075, 0, 0, 0, 0.04, 0.055, 0.075), PANO);
    cab.por(bola(q(26)), P, encaixe(0, 0.32, 0, 0, 0, 0, 0.33, 0.35, 0.34), PELE_DE_PLASTICO).por(bola(q(9)), P, encaixe(0.335, 0.25, 0, 0, 0, 0, 0.04, 0.035, 0.035), PELE_DE_PLASTICO);
    for (const s of [1, -1]) {
      cab.por(bola(q(10)), '#ff8fae', encaixe(0.262, 0.2, s * 0.185, 0, -s * 0.6, 0, 0.02, 0.05, 0.06), FOSCO).por(bola(q(8)), '#ffd75e', encaixe(0.02, 0.1, s * 0.36, 0, 0, 0, 0.045, 0.06, 0.045), ACO);
      // cílios: três de cada lado, do tamanho do ego
      for (let i = 0; i < 3; i++) cab.por(new THREE.CapsuleGeometry(0.009, 0.075, 2, 5), '#1c1a22', encaixe(0.3 - 0.018 * i, 0.43 - 0.014 * i, s * (0.15 + 0.055 * i), s * (0.25 + 0.38 * i), 0, -0.6), FOSCO);
    }
    const mechas: [number, number, number, number][] = [[-0.12, 0.5, 0, 0.36], [0.1, 0.62, 0.12, 0.2], [0.13, 0.6, -0.1, 0.18], [-0.1, 0.76, 0, 0.24], [0.02, 0.86, 0.07, 0.15], [-0.18, 0.3, 0.26, 0.2], [-0.18, 0.3, -0.26, 0.2], [-0.2, 0.08, 0.27, 0.17], [-0.2, 0.08, -0.27, 0.17], [-0.2, -0.08, 0.25, 0.13], [-0.2, -0.08, -0.25, 0.13], [-0.26, 0.12, 0, 0.24]];
    for (const [x, y, z, r] of mechas) cabelo.por(bola(q(16)), C.cabelo, encaixe(x, y, z, 0, 0, 0, r), PANO);
    for (const s of [1, -1]) cabelo.por(bola(q(10)), '#ff5fa2', encaixe(0.1, 0.72, 0.17 + s * 0.085, s * 0.5, 0, 0, 0.045, 0.07, 0.09), PANO); cabelo.por(bola(q(8)), '#fff4dd', encaixe(0.14, 0.72, 0.17, 0, 0, 0, 0.035), PANO);
    mao.por(bola(q(12)), C.mao, encaixe(0, 0.04, 0, 0, 0, 0, 0.055, 0.075, 0.05), PANO); for (let i = 0; i < 3; i++) mao.por(new THREE.CapsuleGeometry(0.016, 0.07, 2, 6), C.mao, encaixe(0.0, 0.125, (i - 1) * 0.034, (i - 1) * 0.3), PANO); mao.por(new THREE.CapsuleGeometry(0.016, 0.05, 2, 6), C.mao, encaixe(0.05, 0.06, 0, 0, 0, -0.8), PANO);
    pe.por(bola(q(14)), C.sapato, encaixe(0.1, 0.07, 0, 0, 0, -0.28, 0.16, 0.06, 0.072), PLASTICO).por(cano(0.018, 0.045, q(8)), C.sapato, encaixe(-0.09, 0, 0, 0, 0, 0, 1, 0.17, 1), PLASTICO).por(bola(q(12)), C.sapato, encaixe(-0.05, 0.17, 0, 0, 0, -0.2, 0.09, 0.075, 0.07), PLASTICO).por(bola(q(8)), '#fff4dd', encaixe(0.14, 0.12, 0, 0, 0, 0, 0.03), PLASTICO);
    return {
      planta: { quadril: 0.86, pes: 0.11, pescoco: 0.72, ombro: [0, 0.5, 0.2], braco: 0.62, pernas: 2, coxa: [0, 0.02, 0.1], olho: [0.27, 0.34, 0.125], raio: 0.09, sobrancelha: 0.155, corDaSobrancelha: '#9a6a1c', boca: [0.315, 0.13, 0.13], repouso: [0.1, -0.72, 0.52], altura: 2.75, olhos: 1.92, corre: 0.42 },
      pecas: [{ em: 'tronco', geo: corpo }, { em: 'tronco', geo: ves, pedaco: 'vestido', sombra: true }, { em: 'cabeca', geo: cab, sombra: true }, { em: 'cabeca', geo: cabelo, pedaco: 'cabelo', sombra: true, parte: 'cabelo' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'pe', geo: pe, pedaco: 'sapato', parte: 'sapato' },
        { em: 'braco', geo: new Cola().por(cano(0.055, 0.048, q(10)), P, undefined, PELE_DE_PLASTICO) }, { em: 'antebraco', geo: new Cola().por(cano(0.052, 0.045, q(10)), C.mao, undefined, PANO), pedaco: 'mao' }, { em: 'coxa', geo: new Cola().por(cano(0.07, 0.085, q(10)), P, undefined, PELE_DE_PLASTICO) }, { em: 'canela', geo: new Cola().por(cano(0.05, 0.068, q(10)), P, undefined, PELE_DE_PLASTICO) }],
    };
  },
  // ---------- carrinho: olhos no para-brisa, boca no para-choque e luvas que saem das portas ----------
  carrinho: (n) => {
    const C = CORES_NOVOS.carrinho, q = (k: number) => k * n, cor = new Cola(), faixa = new Cola(), cab = new Cola(), roda = new Cola(), mao = new Cola(), VIDRO: Acabamento = [0.2, 0.12];
    const perfil = (p: [number, number][], larg: number, ch: number): THREE.BufferGeometry => { const s = new THREE.Shape(); s.moveTo(...p[0]); for (let i = 1; i < p.length; i++) s.lineTo(...p[i]); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: larg - ch * 2, bevelEnabled: true, bevelSize: ch, bevelThickness: ch, bevelSegments: n > 0.7 ? 4 : 2, curveSegments: 6 }); g.translate(0, 0, -(larg / 2 - ch)); return g; };
    cor.por(perfil([[-0.78, 0.02], [0.72, 0.02], [0.82, 0.12], [0.8, 0.26], [0.66, 0.37], [0.3, 0.43], [-0.6, 0.43], [-0.78, 0.36], [-0.83, 0.2]], 0.86, 0.08), C.corpo, undefined, PLASTICO);
    for (const s of [1, -1]) for (const x of [0.48, -0.5]) cor.por(new THREE.TorusGeometry(0.235, 0.055, 7, q(20), Math.PI), C.corpo, encaixe(x, 0.06, s * 0.42), PLASTICO);
    // aerofólio, faróis, placa de número e escapamento
    cor.por(caixa(0.2, 0.045, 0.92, 0.02, 2), C.corpo, encaixe(-0.76, 0.66, 0, 0, 0, 0.12), PLASTICO); for (const s of [1, -1]) cor.por(caixa(0.07, 0.22, 0.05, 0.02, 2), '#2a2d36', [-0.74, 0.55, s * 0.3], FOSCO).por(bola(q(14)), '#ffe9a0', encaixe(0.835, 0.24, s * 0.3, 0, 0, 0, 0.05, 0.085, 0.1), PLASTICO).por(new THREE.TorusGeometry(0.1, 0.016, 5, q(16)), '#cfd6de', encaixe(0.84, 0.24, s * 0.3, 0, Math.PI / 2), ACO).por(new THREE.CylinderGeometry(0.045, 0.05, 0.14, q(10)), '#aab3bd', encaixe(-0.9, 0.05, s * 0.2, 0, 0, Math.PI / 2), ACO);
    cor.por(caixa(0.09, 0.11, 0.9, 0.05, 3), '#cfd6de', [0.86, -0.0, 0], ACO);
    for (const s of [1, -1]) faixa.por(caixa(0.42, 0.02, 0.075, 0.01, 2), C.faixa, encaixe(0.6, 0.445, s * 0.075, 0, 0, -0.24), PLASTICO); for (const s of [1, -1]) faixa.por(new THREE.CylinderGeometry(0.15, 0.15, 0.02, q(20)), C.faixa, encaixe(-0.02, 0.25, s * 0.435, Math.PI / 2), PLASTICO).por(caixa(0.02, 0.15, 0.04, 0.01, 1), '#23262e', encaixe(-0.02, 0.25, s * 0.448, 0, Math.PI / 2, 0), FOSCO);
    // cabine: o para-brisa branco é o branco dos olhos do mundo dele
    cab.por(perfil([[-0.5, 0], [0.42, 0], [0.2, 0.4], [-0.3, 0.42]], 0.74, 0.07), C.corpo, undefined, PLASTICO).por(placa(0.64, 0.36, 0.1, 0.02), '#cfeaf5', encaixe(0.375, 0.19, 0, 0, 0, 0.5), VIDRO);
    for (const s of [1, -1]) cab.por(caixa(0.5, 0.24, 0.02, 0.06, 2), '#38506b', [-0.08, 0.2, s * 0.37], VIDRO);
    // chave de corda nas costas: ele jura que é turbo
    cor.por(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), '#e0a82e', encaixe(-0.95, 0.28, 0, 0, 0, Math.PI / 2), ACO); for (const s of [1, -1]) cor.por(new THREE.TorusGeometry(0.07, 0.024, 6, q(14)), '#e0a82e', encaixe(-1.04, 0.28 + s * 0.08, 0, 0, Math.PI / 2), ACO);
    for (const s of [1, -1]) roda.por(new THREE.CylinderGeometry(0.205, 0.205, 0.15, q(22)), C.roda, encaixe(0, 0, s * 0.4, Math.PI / 2), BORRACHA).por(new THREE.CylinderGeometry(0.115, 0.115, 0.165, q(16)), '#e4e8ee', encaixe(0, 0, s * 0.4, Math.PI / 2), ACO).por(caixa(0.17, 0.035, 0.02, 0.005, 1), '#d7263d', [0, 0, s * 0.485], PLASTICO).por(caixa(0.035, 0.17, 0.02, 0.005, 1), '#d7263d', [0, 0, s * 0.485], PLASTICO);
    mao.por(bola(q(12)), C.mao, encaixe(0, 0.05, 0, 0, 0, 0, 0.08, 0.09, 0.075), PANO).por(new THREE.TorusGeometry(0.055, 0.024, 6, q(12)), C.mao, encaixe(0, -0.02, 0, Math.PI / 2), PANO); for (let i = 0; i < 3; i++) mao.por(new THREE.CapsuleGeometry(0.028, 0.06, 3, 7), C.mao, encaixe(0.0, 0.15, (i - 1) * 0.05, (i - 1) * 0.35), PANO); mao.por(new THREE.CapsuleGeometry(0.026, 0.05, 3, 7), C.mao, encaixe(0.075, 0.07, 0, 0, 0, -0.9), PANO);
    return {
      planta: { quadril: 0.2, pes: 0.4, pescoco: 0.46, ombro: [0.02, 0.36, 0.44], braco: 0.62, pernas: 0, coxa: [0, 0, 0], olho: [0.36, 0.2, 0.145], raio: 0.118, sobrancelha: 0.2, corDaSobrancelha: '#7a0f16', boca: [0.93, 0.2, 0.36], bocaNoCorpo: true, repouso: [0.12, -0.3, 0.34], altura: 1.25, olhos: 0.9, corre: 0.42 },
      pecas: [{ em: 'tronco', geo: cor, pedaco: 'corpo', sombra: true }, { em: 'tronco', geo: faixa, pedaco: 'faixa' }, { em: 'cabeca', geo: cab, pedaco: 'corpo', sombra: true }, { em: 'roda0', geo: roda, pedaco: 'roda', sombra: true, parte: 'roda' }, { em: 'roda1', geo: roda, pedaco: 'roda', sombra: true, parte: 'roda' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'braco', geo: new Cola().por(cano(0.032, 0.032, 7), '#2a2d36', undefined, BORRACHA) }, { em: 'antebraco', geo: new Cola().por(cano(0.032, 0.032, 7), '#2a2d36', undefined, BORRACHA) }],
    };
  },
  // ---------- articulado: herói de loja, com todas as juntas à mostra ----------
  articulado: (n) => {
    const C = CORES_NOVOS.articulado, P = PELE.articulado.cor, q = (k: number) => k * n, cor = new Cola(), cal = new Cola(), cab = new Cola(), cabelo = new Cola(), mao = new Cola(), pe = new Cola();
    cor.por(torno([[0, 0.1], [0.17, 0.1], [0.19, 0.2], [0.27, 0.44], [0.29, 0.56], [0.2, 0.67], [0.08, 0.72], [0, 0.72]], q(20)), C.corpo, encaixe(0, 0, 0, 0, 0, 0, 0.72, 1, 1.12), PLASTICO).por(cano(0.075, 0.075, q(10)), P, encaixe(0, 0.68, 0, 0, 0, 0, 1, 0.12, 1), PELE_DE_PLASTICO);
    for (const s of [1, -1]) cor.por(bola(q(12)), C.corpo, encaixe(0.13, 0.5, s * 0.13, 0, 0, 0, 0.1, 0.11, 0.14), PLASTICO).por(bola(q(14)), '#2f3a55', encaixe(0, 0.57, s * 0.345, 0, 0, 0, 0.1), PLASTICO);
    // o emblema é uma estrela feita de duas pecinhas, um pouco torta
    for (const g of [0, 0.8]) cor.por(caixa(0.025, 0.1, 0.1, 0.01, 1), '#ffc629', encaixe(0.225, 0.5, 0, g), PLASTICO);
    cal.por(bola(q(16)), C.calca, encaixe(0, 0.03, 0, 0, 0, 0, 0.17, 0.13, 0.25), PLASTICO).por(new THREE.TorusGeometry(0.185, 0.035, 6, q(20)), '#ffc629', encaixe(0, 0.12, 0, Math.PI / 2, 0, 0, 0.82, 1.18, 1), PLASTICO).por(caixa(0.05, 0.1, 0.12, 0.02, 2), '#ffe08a', [0.17, 0.12, 0], ACO); for (const s of [1, -1]) cal.por(bola(q(12)), '#2f3a55', encaixe(0, -0.02, s * 0.15, 0, 0, 0, 0.1), PLASTICO);
    cab.por(bola(q(24)), P, encaixe(0, 0.33, 0, 0, 0, 0, 0.27, 0.3, 0.27), PELE_DE_PLASTICO).por(caixa(0.3, 0.2, 0.36, 0.09, 3), P, [0.045, 0.12, 0], PELE_DE_PLASTICO).por(bola(q(10)), P, encaixe(0.17, 0.045, 0, 0, 0, 0, 0.07, 0.05, 0.1), PELE_DE_PLASTICO).por(caixa(0.09, 0.12, 0.075, 0.03, 2), P, encaixe(0.285, 0.27, 0, 0, 0, 0.2), PELE_DE_PLASTICO);
    for (const s of [1, -1]) cab.por(bola(q(9)), P, encaixe(0, 0.28, s * 0.27, 0, 0, 0, 0.05, 0.07, 0.035), PELE_DE_PLASTICO);
    cabelo.por(new THREE.SphereGeometry(1, Math.round(q(22)), Math.round(q(10)), 0, TAU, 0, 1.5), C.cabelo, encaixe(-0.035, 0.38, 0, 0, 0, 0.35, 0.3, 0.29, 0.3), PLASTICO); for (let i = 0; i < 4; i++) cabelo.por(bola(q(12)), C.cabelo, encaixe(0.19 - 0.05 * i, 0.6 + 0.02 * i, 0.12 - 0.09 * i, 0.4, 0, -0.5, 0.13, 0.075, 0.09), PLASTICO);
    mao.por(caixa(0.14, 0.15, 0.14, 0.05, 3), C.mao, [0, 0.06, 0], PLASTICO).por(new THREE.CapsuleGeometry(0.032, 0.06, 3, 7), C.mao, encaixe(0.07, 0.1, 0, 0, 0, -0.5), PLASTICO).por(new THREE.TorusGeometry(0.075, 0.025, 6, q(12)), C.mao, encaixe(0, -0.03, 0, Math.PI / 2), PLASTICO);
    pe.por(bola(q(14)), C.pe, encaixe(0.07, 0.08, 0, 0, 0, 0, 0.19, 0.085, 0.105), PLASTICO).por(caixa(0.34, 0.04, 0.2, 0.02, 2), '#c98a1c', [0.07, 0.02, 0], BORRACHA).por(cano(0.085, 0.1, q(12)), C.pe, encaixe(-0.02, 0.08, 0, 0, 0, 0, 1, 0.2, 1), PLASTICO);
    const junta = (cola: Cola, r: number): Cola => cola.por(new THREE.CylinderGeometry(r, r, r * 1.9, q(12)), '#2f3a55', encaixe(0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 1), PLASTICO);
    return {
      planta: { quadril: 0.76, pes: 0.17, pescoco: 0.74, ombro: [0, 0.57, 0.36], braco: 0.64, pernas: 2, coxa: [0, -0.02, 0.15], olho: [0.235, 0.35, 0.1], raio: 0.066, sobrancelha: 0.1, corDaSobrancelha: '#3a2318', boca: [0.232, 0.115, 0.15], repouso: [0.12, -0.86, 0.22], altura: 2.35, olhos: 1.85, corre: 0.4 },
      pecas: [{ em: 'tronco', geo: cor, pedaco: 'corpo', sombra: true }, { em: 'tronco', geo: cal, pedaco: 'calca', sombra: true }, { em: 'cabeca', geo: cab, sombra: true }, { em: 'cabeca', geo: cabelo, pedaco: 'cabelo', parte: 'cabelo' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'pe', geo: pe, pedaco: 'pe', sombra: true },
        { em: 'braco', geo: new Cola().por(cano(0.09, 0.075, q(10)), C.corpo, undefined, PLASTICO), pedaco: 'corpo' }, { em: 'antebraco', geo: junta(new Cola().por(cano(0.068, 0.075, q(10)), P, undefined, PELE_DE_PLASTICO), 0.062) }, { em: 'coxa', geo: new Cola().por(cano(0.095, 0.115, q(10)), C.calca, undefined, PLASTICO), pedaco: 'calca', sombra: true }, { em: 'canela', geo: new Cola().por(cano(0.085, 0.085, q(10)), C.calca, undefined, PLASTICO), pedaco: 'calca' }],
    };
  },
  // ---------- massinha: um bolo de massa com marcas de dedo e pedacinhos de outros ----------
  massinha: (n) => {
    const C = CORES_NOVOS.massinha, q = (k: number) => k * n, cor = new Cola(), cab = new Cola(), bol = new Cola(), mao = new Cola(), MASSA: Acabamento = [0, 0.72];
    // superfície apertada à mão: a bola cede em alguns lugares
    const amassada = (rx: number, ry: number, rz: number, dedos: [number, number, number, number][], fase: number): THREE.BufferGeometry => {
      const g = new THREE.SphereGeometry(1, Math.round(q(38)), Math.round(q(26))), p = g.getAttribute('position'), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let r = 1 + 0.035 * Math.sin(v.x * 4.1 + fase) * Math.sin(v.y * 3.7 + 1.2 * fase) + 0.03 * Math.sin(v.z * 5.3 - fase);
        for (const [a, b, c, f] of dedos) { const d = Math.hypot(v.x - a, v.y - b, v.z - c); r -= f * Math.exp(-(d * d) / 0.045); }
        p.setXYZ(i, v.x * r * rx, v.y * r * ry, v.z * r * rz);
      }
      g.computeVertexNormals();
      return g;
    };
    cor.por(amassada(0.55, 0.52, 0.58, [[0.75, 0.2, 0.62, 0.1], [0.55, -0.2, -0.8, 0.12], [0.86, -0.3, 0.3, 0.07], [-0.5, 0.4, 0.75, 0.1]], 0.4), C.corpo, encaixe(0, 0.4, 0, 0, 0, 0, 1, 0.92, 1), MASSA).por(new THREE.CylinderGeometry(0.46, 0.6, 0.18, q(24)), C.corpo, encaixe(0, 0.075, 0), MASSA);
    cab.por(amassada(0.4, 0.38, 0.42, [[0.4, 0.72, 0.55, 0.08], [-0.3, 0.5, -0.8, 0.1]], 2.1), C.corpo, encaixe(0, 0.24, 0), MASSA);
    // impressões digitais, em anéis finos
    for (const [x, y, z, ry, em] of [[0.44, 0.52, 0.33, -0.62, cor], [0.36, 0.3, -0.42, 0.85, cor]] as [number, number, number, number, Cola][]) for (let i = 1; i < 4; i++) em.por(new THREE.TorusGeometry(0.026 * i, 0.006, 4, q(14)), '#6a35b5', encaixe(x, y, z, 0, Math.PI / 2 + ry, 0, 1, 1.25, 1), MASSA);
    // o que ficou de cada abraço
    bol.por(bola(q(14)), C.bolinha, encaixe(0.03, 0.66, 0.05, 0, 0, 0, 0.11, 0.1, 0.11), MASSA).por(bola(q(9)), '#ff5fa2', encaixe(-0.02, 0.53, -0.27, 0, 0, 0, 0.055), MASSA).por(bola(q(9)), '#2fa8e1', encaixe(0.12, 0.48, 0.31, 0, 0, 0, 0.045), MASSA);
    mao.por(bola(q(14)), C.mao, encaixe(0, 0.03, 0, 0, 0, 0, 0.12, 0.13, 0.115), MASSA);
    return {
      planta: { quadril: 0.02, pes: 0.2, pescoco: 0.78, ombro: [0.02, 0.56, 0.5], braco: 0.52, pernas: 0, coxa: [0, 0, 0], olho: [0.35, 0.3, 0.135], raio: 0.1, sobrancelha: 0.17, corDaSobrancelha: '#5a2ba0', boca: [0.395, 0.13, 0.2], repouso: [0.12, -0.55, 0.3], altura: 1.55, olhos: 1.12, corre: 0.42 },
      pecas: [{ em: 'tronco', geo: cor, pedaco: 'corpo', sombra: true }, { em: 'cabeca', geo: cab, pedaco: 'corpo', sombra: true }, { em: 'cabeca', geo: bol, pedaco: 'bolinha', parte: 'bolinha' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'braco', geo: new Cola().por(cano(0.135, 0.1, q(12)), C.corpo, undefined, MASSA), pedaco: 'corpo' }, { em: 'antebraco', geo: new Cola().por(cano(0.105, 0.09, q(12)), C.corpo, undefined, MASSA).por(bola(q(10)), C.corpo, encaixe(0, 0, 0, 0, 0, 0, 0.102, 0.2, 0.102), MASSA), pedaco: 'corpo' }],
    };
  },
  // ---------- dinossauro: cabeça enorme, bracinhos mínimos, rabo com vida própria ----------
  dinossauro: (n) => {
    const C = CORES_NOVOS.dinossauro, q = (k: number) => k * n, cor = new Cola(), bar = new Cola(), esp = new Cola(), espC = new Cola(), cab = new Cola(), queixo = new Cola(), mao = new Cola(), pe = new Cola(), BO: Acabamento = [0, 0.5];
    cor.por(bola(q(26)), C.corpo, encaixe(-0.05, 0.22, 0, 0, 0, 0, 0.5, 0.5, 0.47), BO).por(bola(q(20)), C.corpo, encaixe(0.03, 0.6, 0, 0, 0, 0.1, 0.33, 0.36, 0.32), BO).por(cano(0.27, 0.22, q(16)), C.corpo, encaixe(0.03, 0.66, 0, 0, 0, 0, 1, 0.26, 1), BO);
    for (const [x, y, z] of [[-0.3, 0.52, 0.27], [-0.42, 0.3, -0.24], [-0.12, 0.74, -0.27], [-0.3, 0.05, 0.36]]) cor.por(bola(q(9)), '#3f9243', encaixe(x, y, z, 0, 0, 0, 0.09, 0.08, 0.07), BO);
    bar.por(bola(q(22)), C.barriga, encaixe(0.13, 0.24, 0, 0, 0, 0, 0.375, 0.42, 0.36), BO).por(bola(q(16)), C.barriga, encaixe(0.13, 0.58, 0, 0, 0, 0.1, 0.25, 0.3, 0.24), BO); for (let i = 0; i < 4; i++) bar.por(new THREE.TorusGeometry(0.3 - 0.03 * Math.abs(i - 1), 0.009, 4, q(16), 1.7), '#d9bd74', encaixe(0.205 - 0.012 * i, 0.08 + 0.14 * i, 0, Math.PI / 2, 0, -0.85, 1, 1, 1), BO);
    const espinho = (cola: Cola, x: number, y: number, g: number, r: number) => cola.por(new THREE.ConeGeometry(r, r * 2.1, 6), C.espinho, encaixe(x, y, 0, 0, 0, g, 1, 1, 0.42), PLASTICO);
    [[-0.27, 0.86, 0.75, 0.1], [-0.42, 0.66, 1.0, 0.12], [-0.55, 0.42, 1.25, 0.13]].forEach(([x, y, g, r]) => espinho(esp, x, y, g, r)); [[-0.02, 0.6, 0.15, 0.09], [-0.2, 0.52, 0.55, 0.1], [-0.3, 0.34, 1.05, 0.1]].forEach(([x, y, g, r]) => espinho(espC, x, y, g, r));
    // cabeça: focinho comprido com narinas, e os olhos em cima, saltados
    cab.por(bola(q(24)), C.corpo, encaixe(0.02, 0.27, 0, 0, 0, 0, 0.36, 0.31, 0.34), BO).por(bola(q(22)), C.corpo, encaixe(0.36, 0.22, 0, 0, 0, 0, 0.32, 0.19, 0.27), BO);
    for (const s of [1, -1]) { cab.por(bola(q(12)), C.corpo, encaixe(0.15, 0.48, s * 0.19, 0, 0, 0, 0.15, 0.15, 0.13), BO).por(bola(q(8)), '#33702f', encaixe(0.63, 0.29, s * 0.09, 0, 0, 0, 0.03, 0.028, 0.03), BO); for (let i = 0; i < 4; i++) cab.por(new THREE.ConeGeometry(0.03, 0.075, 5), '#fff8e6', encaixe(0.58 - 0.1 * i, 0.1, s * (0.13 + 0.03 * i), Math.PI), PLASTICO); }
    queixo.por(bola(q(20)), C.corpo, encaixe(0.3, -0.005, 0, 0, 0, 0, 0.32, 0.1, 0.24), BO).por(bola(q(14)), '#e0566f', encaixe(0.32, 0.055, 0, 0, 0, 0, 0.24, 0.05, 0.15), PLASTICO); for (const s of [1, -1]) for (let i = 0; i < 3; i++) queixo.por(new THREE.ConeGeometry(0.026, 0.06, 5), '#fff8e6', encaixe(0.5 - 0.11 * i, 0.09, s * (0.13 + 0.03 * i)), PLASTICO);
    mao.por(bola(q(9)), C.mao, encaixe(0, 0.01, 0, 0, 0, 0, 0.05, 0.05, 0.05), BO); for (const s of [1, -1]) mao.por(new THREE.ConeGeometry(0.02, 0.07, 5), '#fff8e6', encaixe(0.01, 0.065, s * 0.025, s * 0.25), PLASTICO);
    pe.por(bola(q(16)), C.pe, encaixe(0.08, 0.1, 0, 0, 0, 0, 0.29, 0.12, 0.19), BO); for (let i = 0; i < 3; i++) pe.por(bola(q(8)), '#fff8e6', encaixe(0.34 - 0.025 * Math.abs(i - 1), 0.055, (i - 1) * 0.105, 0, 0, 0, 0.055, 0.05, 0.045), PLASTICO);
    const rabo = (r0: number, r1: number, l: number, ponta: boolean): Cola => { const c = new Cola(); c.por(cano(r0, r1, q(14)), C.corpo, encaixe(0, 0, 0, 0, 0, Math.PI / 2, 1, l, 1), BO).por(bola(q(12)), C.corpo, encaixe(-l, 0, 0, 0, 0, 0, ponta ? r1 * 2.2 : r1, r1, r1), BO); return c; };
    return {
      planta: { quadril: 0.46, pes: 0.27, pescoco: 0.86, ombro: [0.24, 0.62, 0.23], braco: 0.27, pernas: 1, coxa: [-0.04, 0.08, 0.29], olho: [0.235, 0.52, 0.185], raio: 0.105, sobrancelha: 0.14, corDaSobrancelha: '#2f6b2f', boca: null, repouso: [0.75, -0.35, 0], mandibula: [0.06, 0.12], rabo: [-0.45, 0.1, 0.36, 0.3], altura: 2.1, olhos: 1.8, corre: 0.4 },
      pecas: [{ em: 'tronco', geo: cor, pedaco: 'corpo', sombra: true }, { em: 'tronco', geo: bar, pedaco: 'barriga', parte: 'barriga' }, { em: 'tronco', geo: esp, pedaco: 'espinho', parte: 'espinho' }, { em: 'cabeca', geo: cab, pedaco: 'corpo', sombra: true }, { em: 'cabeca', geo: espC, pedaco: 'espinho', parte: 'espinho' }, { em: 'mandibula', geo: queixo, pedaco: 'corpo' }, { em: 'mao', geo: mao, pedaco: 'mao' }, { em: 'pe', geo: pe, pedaco: 'pe', sombra: true },
        { em: 'braco', geo: new Cola().por(cano(0.05, 0.042, q(8)), C.corpo, undefined, BO), pedaco: 'corpo' }, { em: 'antebraco', geo: new Cola().por(cano(0.042, 0.036, q(8)), C.corpo, undefined, BO), pedaco: 'corpo' }, { em: 'coxa', geo: new Cola().por(cano(0.15, 0.2, q(14)), C.corpo, undefined, BO), pedaco: 'corpo', sombra: true }, { em: 'rabo0', geo: rabo(0.3, 0.2, 0.36, false), pedaco: 'corpo', sombra: true }, { em: 'rabo1', geo: rabo(0.2, 0.12, 0.3, false), pedaco: 'corpo', sombra: true }, { em: 'rabo2', geo: rabo(0.12, 0.05, 0.28, true), pedaco: 'corpo' }],
    };
  },
};
/** Para o toque e as fichas: geometrias que todo rosto usa. */
export const TINTA_DOS_OLHOS = TINTA;
