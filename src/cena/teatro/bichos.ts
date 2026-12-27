// O corpo dos quatro pets e o que eles fazem: sozinhos, com o dono preferido, com outro pet e quando aprontam. Cada cena é uma função do tempo.
// O bicho olha para o jogador com giro 0. As medidas dele são em palmos do palco da cidade, a partir do lugar em que mora.
import * as THREE from 'three';
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, limitar, misturar, suave } from '../../nucleo/matematica';
import { Cola, PANO, TINTA, encaixe, grupo, malha, verniz } from '../../nucleo/pecas';
import type { PetId, Tipo } from '../../regras/conteudo';
import type { Ensaio } from './ensaio';

const bola = (r: number, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), cone = (r: number, a: number) => new THREE.ConeGeometry(r, a, 12), cil = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 12), pilula = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10), PRETO = '#1d1a26';
const olhos = (c: Cola, x: number, y: number, z: number, r = 0.035): void => { for (const s of [1, -1]) c.por(bola(r, 10), PRETO, [s * x, y, z], [0, 0.15]).por(bola(r * 0.35, 6), '#ffffff', [s * x + r * 0.3, y + r * 0.35, z + r * 0.8], [0, 0.15]); };
interface Molde { corpo: () => Cola; cabeca: () => Cola; rabo: () => Cola; pescoco: readonly [y: number, z: number]; raboEm: readonly [y: number, z: number] }
const MOLDES: Record<PetId, Molde> = {
  // vira-lata de meia, com remendo no olho e coleira
  cachorro: {
    corpo: () => { const c = new Cola().por(pilula(0.15, 0.2), '#c98a4a', encaixe(0, 0.27, 0, Math.PI / 2), PANO).por(bola(0.13), '#fff1d8', encaixe(0, 0.23, 0.12, 0, 0, 0, 0.9, 0.9, 0.9), PANO).por(new THREE.TorusGeometry(0.115, 0.024, 7, 18), '#d7263d', encaixe(0, 0.36, 0.17, 1.1), TINTA).por(cil(0.034, 0.034, 0.012), '#ffd23c', encaixe(0, 0.29, 0.27, Math.PI / 2), TINTA); for (const x of [0.08, -0.08]) for (const z of [0.13, -0.13]) c.por(pilula(0.042, 0.1), z > 0 && x > 0 ? '#fff1d8' : '#c98a4a', [x, 0.09, z], PANO); return c; },
    cabeca: () => { const c = new Cola().por(bola(0.165), '#c98a4a', [0, 0.06, 0], PANO).por(bola(0.09), '#fff1d8', encaixe(0, 0.02, 0.13, 0, 0, 0, 1, 0.8, 1), PANO).por(bola(0.036, 10), PRETO, [0, 0.06, 0.21], TINTA).por(bola(0.07), '#7a4a22', encaixe(0.065, 0.1, 0.105, 0, 0, 0, 1, 1.1, 0.6), PANO); olhos(c, 0.062, 0.1, 0.145); for (const s of [1, -1]) c.por(pilula(0.055, 0.1), '#7a4a22', encaixe(s * 0.16, 0.06, 0, 0, 0, s * 0.35, 1, 1, 0.5), PANO); return c.por(bola(0.034, 8), '#ff6f8f', encaixe(0, -0.045, 0.17, 0.4, 0, 0, 0.9, 0.35, 1.3), TINTA); },
    rabo: () => new Cola().por(pilula(0.032, 0.14), '#c98a4a', encaixe(0, 0.09, -0.02, -0.3), PANO).por(bola(0.036, 8), '#fff1d8', [0, 0.18, -0.05], PANO), pescoco: [0.4, 0.17], raboEm: [0.34, -0.2],
  },
  // gato de feltro cinza, que não deve nada a ninguém
  gato: {
    corpo: () => { const c = new Cola().por(new THREE.LatheGeometry([[0, 0], [0.16, 0.01], [0.175, 0.1], [0.13, 0.26], [0.085, 0.36], [0, 0.37]].map(([a, b]) => new THREE.Vector2(a, b)), 20), (_x, y) => (Math.floor(y * 22) % 3 ? '#8f97a8' : '#747c8e'), undefined, PANO).por(bola(0.085), '#f4f1ea', encaixe(0, 0.2, 0.09, 0, 0, 0, 0.8, 1.3, 0.7), PANO); for (const s of [1, -1]) c.por(bola(0.05), '#f4f1ea', encaixe(s * 0.06, 0.03, 0.15, 0, 0, 0, 0.9, 0.7, 1.3), PANO); return c; },
    cabeca: () => { const c = new Cola().por(bola(0.15), '#8f97a8', encaixe(0, 0.06, 0, 0, 0, 0, 1.1, 0.92, 0.95), PANO).por(bola(0.055), '#f4f1ea', encaixe(0, 0.015, 0.115, 0, 0, 0, 1.2, 0.7, 0.8), PANO).por(cone(0.018, 0.02), '#ff8fa8', encaixe(0, 0.043, 0.158, Math.PI), TINTA); for (const s of [1, -1]) { c.por(cone(0.06, 0.11), '#8f97a8', encaixe(s * 0.095, 0.2, 0, 0, 0, -s * 0.2, 1, 1, 0.6), PANO).por(cone(0.034, 0.07), '#ffb3c4', encaixe(s * 0.093, 0.195, 0.016, 0, 0, -s * 0.2, 1, 1, 0.5), PANO).por(bola(0.036, 12), '#ffe07a', [s * 0.062, 0.085, 0.112], [0, 0.15]).por(bola(0.034, 12), PRETO, encaixe(s * 0.062, 0.085, 0.124, 0, 0, 0, 0.36, 1, 0.9), [0, 0.15]); c.por(new THREE.BoxGeometry(0.085, 0.034, 0.05), '#8f97a8', encaixe(s * 0.062, 0.122, 0.118, 0.2), PANO); for (const k of [-1, 1]) c.por(cil(0.003, 0.003, 0.13), '#ffffff', encaixe(s * 0.12, 0.02 + k * 0.012, 0.11, 0, s * 0.4, Math.PI / 2 + k * 0.14), TINTA); } return c; },
    rabo: () => new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.12, 0.01, 0], [0.2, 0.05, 0.06], [0.2, 0.12, 0.12]].map(([a, b, d]) => new THREE.Vector3(a, b, d))), 16, 0.032, 8), '#8f97a8', undefined, PANO).por(bola(0.034, 8), '#747c8e', [0.2, 0.12, 0.12], PANO), pescoco: [0.36, 0.02], raboEm: [0.05, -0.12],
  },
  // pato de borracha. De verdade: tem o apito
  pato: {
    corpo: () => new Cola().por(bola(0.18), '#ffd23c', encaixe(0, 0.16, -0.01, 0, 0, 0, 0.95, 0.85, 1.15), [0, 0.18]).por(cone(0.08, 0.13), '#ffd23c', encaixe(0, 0.26, -0.2, -0.9), [0, 0.18]).por(bola(0.1), '#ffc019', encaixe(0.16, 0.18, -0.02, 0, 0, 0, 0.4, 0.75, 1.2), [0, 0.18]).por(bola(0.1), '#ffc019', encaixe(-0.16, 0.18, -0.02, 0, 0, 0, 0.4, 0.75, 1.2), [0, 0.18]).por(cil(0.035, 0.035, 0.02), '#8a8f98', [0, 0.012, 0], TINTA),
    cabeca: () => { const c = new Cola().por(bola(0.13), '#ffd23c', [0, 0.05, 0], [0, 0.18]).por(bola(0.07), '#ff7a24', encaixe(0, 0.03, 0.13, 0, 0, 0, 1.05, 0.34, 1), [0, 0.2]).por(bola(0.066), '#e8611a', encaixe(0, 0.012, 0.12, 0.12, 0, 0, 0.95, 0.24, 0.9), [0, 0.2]).por(cone(0.03, 0.08), '#ffd23c', encaixe(0, 0.19, -0.02, -0.4), [0, 0.18]); olhos(c, 0.058, 0.09, 0.1, 0.028); return c; },
    rabo: () => new Cola().por(bola(0.02, 6), '#ffd23c', [0, 0, 0], [0, 0.18]), pescoco: [0.33, 0.07], raboEm: [0.22, -0.16],
  },
  // formiga de coleira azul: três bolinhas e seis clipes
  formiga: {
    corpo: () => { const c = new Cola().por(bola(0.085), '#7a2f1a', encaixe(0, 0.13, -0.13, -0.3, 0, 0, 0.95, 0.85, 1.35), [0, 0.2]).por(bola(0.055), '#93391f', [0, 0.12, 0], [0, 0.2]).por(new THREE.TorusGeometry(0.05, 0.016, 7, 16), '#2f7de1', encaixe(0, 0.135, 0.055, 0.3), TINTA).por(bola(0.014, 8), '#ffd23c', [0, 0.085, 0.075], TINTA); for (const s of [1, -1]) for (const z of [-0.05, 0.005, 0.055]) c.por(cil(0.009, 0.009, 0.13), '#4a1c10', encaixe(s * 0.085, 0.1, z * 1.2, 0, 0, s * 1.0), TINTA).por(cil(0.009, 0.006, 0.11), '#4a1c10', encaixe(s * 0.148, 0.055, z * 1.6, 0, 0, s * 0.25), TINTA); return c; },
    cabeca: () => { const c = new Cola().por(bola(0.075), '#93391f', encaixe(0, 0.03, 0.03, 0, 0, 0, 1, 0.92, 1), [0, 0.2]); olhos(c, 0.036, 0.05, 0.09, 0.022); for (const s of [1, -1]) c.por(cil(0.006, 0.006, 0.11), '#4a1c10', encaixe(s * 0.04, 0.13, 0.05, 0.3, 0, -s * 0.4), TINTA).por(bola(0.014, 8), '#ffd23c', [s * 0.062, 0.182, 0.066], TINTA); return c; },
    rabo: () => new Cola().por(bola(0.012, 6), '#7a2f1a', [0, 0, 0], TINTA), pescoco: [0.135, 0.08], raboEm: [0.12, -0.2],
  },
};
const prontas = new Map<string, THREE.BufferGeometry>(), forma = (k: string, f: () => Cola): THREE.BufferGeometry => { let g = prontas.get(k); if (!g) prontas.set(k, (g = f().geometria())); return g; };

/** A pose de um bicho neste quadro. x e z em palmos do palco, a partir da casa dele. */
export interface PoseDoBicho { x: number; y: number; z: number; giro: number; amassa: number; largo: number; tomba: number; rola: number; cabX: number; cabY: number; cabZ: number; rabo: number; anda: number; tam: number }
export const novaPoseDoBicho = (): PoseDoBicho => ({ x: 0, y: 0, z: 0, giro: 0, amassa: 1, largo: 1, tomba: 0, rola: 0, cabX: 0, cabY: 0, cabZ: 0, rabo: 0, anda: 0, tam: 1 });
/** Tamanho de cada um diante do palmo da cidade. A formiga é pequena, mas tem de ser vista. */
const TAM: Record<PetId, number> = { cachorro: 1.45, gato: 1.4, pato: 1.35, formiga: 1.5 };
export class Bicho {
  readonly raiz = grupo(); private cabeca = grupo(); private rabo = grupo(); private corpo: THREE.Mesh;
  constructor(readonly tipo: PetId, env: THREE.Texture | null) {
    const m = MOLDES[tipo], v = verniz(env), p = (k: string, f: () => Cola) => { const x = malha(forma(`${tipo}${k}`, f), v); x.raycast = () => {}; return x; };
    this.corpo = p('corpo', m.corpo); this.cabeca.add(p('cabeca', m.cabeca)); this.rabo.add(p('rabo', m.rabo)); this.cabeca.position.set(0, ...m.pescoco); this.rabo.position.set(0, ...m.raboEm); this.raiz.add(this.corpo, this.cabeca, this.rabo);
  }
  get alto(): number { return (this.tipo === 'formiga' ? 0.32 : 0.62) * TAM[this.tipo]; }
  /** `em` é o lugar no mundo; `palmo`, quanto mede um palmo ali. */
  posar(em: THREE.Vector3, palmo: number, p: PoseDoBicho): void {
    const r = this.raiz, e = palmo * TAM[this.tipo] * p.tam, passo = p.anda ? Math.abs(Math.sin(p.anda)) : 0;
    r.position.set(em.x + p.x * palmo, em.y + p.y * palmo + 0.05 * e * passo, em.z + p.z * palmo); r.rotation.set(p.tomba, p.giro, p.rola + (p.anda ? 0.1 * Math.sin(p.anda) : 0), 'YXZ'); r.scale.set(e * p.largo, e * p.amassa, e * p.largo);
    this.cabeca.rotation.set(p.cabX, p.cabY, p.cabZ, 'YXZ'); this.rabo.rotation.set(0, 0, p.rabo);
  }
}

// ---------- o que eles fazem ----------
type Som = (nome: Parameters<Ensaio['toca']>[0], vol?: number, tom?: number) => void;
/** Vai e volta entre dois pontos, virando para onde anda. */
function corre(p: PoseDoBicho, u: number, a: readonly [number, number], b: readonly [number, number], ritmo = 24): void { const k = limitar(u, 0, 1); p.x = misturar(a[0], b[0], k); p.z = misturar(a[1], b[1], k); if (u > 0 && u < 1) { p.giro = Math.atan2(b[0] - a[0], b[1] - a[1]); p.anda = k * ritmo; } }
/** O que cada um faz o dia inteiro. */
export const ROTINA: Record<PetId, { dura: number; faz: (e: Ensaio, p: PoseDoBicho, t: number, s: Som) => void }> = {
  // enterra o controle remoto. Traz de volta um osso. Traz de volta o vizinho não coube no quintal
  cachorro: { dura: 14, faz(e, p, t, s) {
    p.rabo = 0.7 * Math.sin(t * 13); p.giro = 0.3;
    const cava = j(t, 2, 4.6, 0.15), some = j(t, 5, 7.4, 0.12); if (t < 1) { e.poe('capacete', -0.5, 0.05, 0.35, { tam: 0.22 }); }
    if (cava) { p.giro = -0.9; p.tomba = 0.35 * cava; p.cabX = 0.35; p.y = 0.05 * Math.abs(Math.sin(t * 14)); if (e.cada(2, 4.6, 0.22) >= 0) { e.sopro('poeira', -0.4, 0.06, 0.3, [0.7, 0.9, -0.2], 0.9); s('patinha', 0.25, 3); } }
    if (t > 2.4) e.poe('tufo', -0.55, 0, 0.35, { tam: 0.22 * j(t, 2.4, 13.6, 0.4) });
    if (some > 0) { p.giro = -0.9; p.tomba = 0.9 * some; p.y = -0.12 * some; p.rabo = 1 * Math.sin(t * 20); }
    if (t > 7.4) { const k = suave((t - 7.4) / 0.4); p.giro = 0.4 * k; p.cabX = -0.15 * k; e.poe(t > 10 ? 'pantufa' : 'espeto', 0.05, 0.36 + 0.02 * Math.sin(t * 8), 0.5, { tam: 0.55 }); p.y = 0.14 * Math.abs(Math.sin(t * 7)) * j(t, 7.6, 9.4, 0.2); if (e.em(7.6) || e.em(10.1)) s('caozinho', 0.4, 2); }
  } },
  // ignora a cama nova e dorme na caixa em que ela veio
  gato: { dura: 16, faz(e, p, t) {
    e.poe('travesseiro', 0.55, 0.02, 0.05, { tam: 0.62 }); e.poe('caixote', -0.1, 0, 0, { tam: 0.72 }); const olha = j(t, 1, 3, 0.2), lava = j(t, 4.4, 7, 0.2), dorme = suave((t - 8) / 1) * (1 - suave((t - 15.2) / 0.6));
    p.x = -0.1; p.y = 0.26; p.cabY = 0.9 * olha; p.rabo = 0.25 * Math.sin(t * 1.6); p.cabX = 0.3 * lava + 0.12 * lava * Math.sin(t * 9); p.cabZ = 0.3 * lava; p.amassa = 1 - 0.36 * dorme + 0.02 * dorme * Math.sin(t * 2); p.largo = 1 + 0.16 * dorme; p.cabX += 0.35 * dorme; if (dorme > 0.9 && e.cada(9, 15, 1.7) >= 0) e.sopro('nota', -0.1, 0.8, 0.1, [0.2, 1, 0], 0.5);
  } },
  // goteira, para ele, é chuveiro
  pato: { dura: 10, faz(e, p, t, s) {
    e.poe('agua', 0, 0, 0, { tam: 0.5, tx: 1.1 }); p.y = 0.03 + 0.02 * Math.sin(t * 2.2); p.giro = t * 0.63; p.rola = 0.06 * Math.sin(t * 2.7); const aperta = j(t, 6, 6.35, 0.08); p.amassa = 1 - 0.35 * aperta; p.largo = 1 + 0.2 * aperta; if (e.em(6.05)) s('patinho', 0.35); if (e.cada(0.5, 9.5, 1.3) >= 0) { e.sopro('gota', 0, 1.3, 0, [0, -1, 0], 0.5); s('pinga', 0.18); }
  } },
  // anda em fila, sozinha, com um pedaço dez vezes maior que ela
  formiga: { dura: 12, faz(e, p, t, s) {
    const vai = (t % 6) / 6, volta = t >= 6, x0 = -0.55, x1 = 0.6; corre(p, vai * 1.12, volta ? [x1, 0.2] : [x0, 0.2], volta ? [x0, 0.2] : [x1, 0.2], 60); if (vai > 0.9) p.giro = 0.2;
    if (!volta) e.poe('caixote', p.x, 0.3 + 0.02 * Math.sin(t * 20), 0.2, { tam: 0.5, rz: 0.06 * Math.sin(t * 11), giro: 0.3 }); if (e.cada(0, 12, 0.5) >= 0) s('formiguinha', 0.12);
  } },
};
/** O pet e o preferido dele. Anda junto com o corpo do dono, que é o único no elenco. `L` é o lado da tela em que o pet fica. */
export const DUETOS: Partial<Record<Tipo, { dura: number; dono: (e: Ensaio, g: G.Gesto, t: number) => void; pet: (e: Ensaio, p: PoseDoBicho, t: number, s: Som) => void }>> = {
  robo: { dura: 10, // finalmente alguém que trabalha mais do que ele
    dono(e, g, t) { const olha = j(t, 0.4, 4, 0.2); g.p.giro = 0.5; g.p.cabP = -0.35 * olha; G.cara(g, 'desconfiado', olha); if (t > 1 && t < 6.4) { G.mao(g, 0, 0.6, 0, -0.3); G.mao(g, 1, 0.6, 0.06 * Math.sin(t * 22), -0.3); const [x, y, z] = e.mao(g, 0, 0); e.mostra('papel', 'grafico', x, y + 0.08, z + 0.08, { tam: 0.45 }); } const org = j(t, 6.4, 8, 0.15); G.cara(g, 'orgulho', org); const medo = j(t, 8, 9.8, 0.12); G.cara(g, 'susto', medo); g.p.treme = 0.5 * medo; G.encara(g, medo); e.voz(6.5, 'robo', 'feliz', 0.6); e.voz(8.1, 'robo', 'susto', 0.6); },
    pet(e, p, t, s) { const n = Math.floor(t / 2.5), u = (t % 2.5) / 2.5; corre(p, u, [1.5, 0.5], [0.45, 0.75], 40); const o = (['tijolo1', 'caixote', 'geladeira', 'sofazinho'] as const)[Math.min(3, n)]; e.poe(o, p.x, 0.27, p.z, { tam: [1, 0.7, 0.55, 0.6][Math.min(3, n)], rz: 0.05 * Math.sin(t * 13) }); for (let i = 0; i < Math.min(3, n); i++) e.poe((['tijolo1', 'caixote', 'geladeira'] as const)[i], 0.3 + 0.24 * i, 0, 1.0, { tam: 0.42 }); if (e.cada(0, 10, 0.4) >= 0) s('formiguinha', 0.12); } },
  urso: { dura: 11, // disputam quem dorme mais. O júri também dormiu
    dono(e, g, t) { const d = suave(t / 0.8), espia = j(t, 6.2, 7.6, 0.12); g.p.giro = 0.3; g.p.abaixa = 0.8 * d; G.cara(g, 'dorme'); g.p.cabT = 0.24; g.p.bolha = (0.5 + 0.5 * Math.sin(t * 1.9)) * (1 - espia); g.p.palpD = 0.8 * espia; g.p.cabY = 0.7 * espia; g.p.amassa = 1 + 0.03 * Math.sin(t * 1.9); if (e.cada(1.5, 10, 2.2) >= 0) e.toca('ronco', 0.3); e.mostra('placa', 'sono', -0.95, 0.7, 0, { tam: 0.7, rz: 0.1 * Math.sin(t * 1.9) }); },
    pet(_e, p, t) { const espia = j(t, 6.6, 8, 0.12); p.x = 0.85; p.z = 0.35; p.giro = -0.4; p.amassa = 0.64 + 0.03 * Math.sin(t * 2) + 0.2 * espia; p.largo = 1.16; p.cabX = 0.4 * (1 - espia); p.cabY = -0.7 * espia; } },
  palhaco: { dura: 10, // o pato aperta a si mesmo na hora da piada
    dono(e, g, t) { g.p.giro = 0.35; const conta = j(t, 0.2, 3.4, 0.15); G.cara(g, 'feliz'); G.maos(g, 0.5, 0.3 + 0.3 * Math.sin(t * 6), 0.3, conta); g.p.boca = conta * Math.abs(Math.sin(t * 12)) * 0.6; const ouve = j(t, 3.6, 5.4, 0.12); G.cara(g, 'susto', ouve); G.encara(g, ouve); const tenta = j(t, 5.6, 7, 0.1); G.cara(g, 'orgulho', tenta); g.p.mola = 0.5 * tenta * Math.abs(Math.sin(t * 6)); const fim = j(t, 7.4, 9.9, 0.2); G.cara(g, 'triste', fim); g.p.amassa = 1 - 0.1 * fim; e.voz(0.3, 'palhaco', 'fala', 0.6); e.som(5.7, 'boing', 0.5); e.voz(7.7, 'palhaco', 'triste', 0.6); },
    pet(e, p, t, s) { p.x = 0.95; p.z = 0.5; p.giro = -0.3; const q = Math.max(j(t, 3.4, 3.8, 0.07), j(t, 7, 7.3, 0.07), j(t, 7.45, 7.75, 0.07)); p.amassa = 1 - 0.4 * q; p.largo = 1 + 0.25 * q; p.cabY = -0.4 * j(t, 0.5, 3, 0.2); for (const x of [3.45, 7.05, 7.5]) if (e.em(x)) { s('patinho', 0.6); e.sopro('nota', 0.95, 1.1, 0.5); } } },
  mecanico: { dura: 10, // pede a chave. O cachorro traz a colher. Ele usa a colher
    dono(e, g, t) { g.p.giro = 0.4; const pede = j(t, 0.3, 4.2, 0.15), usa = j(t, 5.4, 9.8, 0.2); G.mao(g, 1, 0.8, 0, 0, pede); G.cara(g, 'normal'); const olha = j(t, 4.2, 5.4, 0.12); G.encara(g, olha); G.cara(g, 'desconfiado', olha); if (t > 4) { const [x, y, z] = e.mao(g, 0, usa > 0.3 ? 0 : 1); e.poe('colher', x, y, z + 0.06, { tam: 0.8, rz: 0.9 }); } if (usa) { g.p.frente = 0.25; G.mao(g, 0, 0.7, -0.1 + 0.25 * Math.sin(t * 9), 0, usa); G.cara(g, 'orgulho', usa); if (e.cada(5.6, 9.6, 0.7) >= 0) e.toca('bloco', 0.4); } e.som(0.4, 'assobio', 0.4); },
    pet(e, p, t, s) { if (t < 1.8) corre(p, t / 1.2, [0.8, 0.5], [2.1, 0.7]); else corre(p, (t - 2.6) / 1.2, [2.1, 0.7], [0.8, 0.5]); p.rabo = 0.8 * Math.sin(t * 14); if (t > 2.4 && t < 4) e.poe('colher', p.x - 0.15, 0.55, p.z + 0.1, { tam: 0.8 }); if (t > 4.2) { p.y = 0.12 * Math.abs(Math.sin(t * 8)); p.giro = -0.7; } if (e.em(4.1)) s('caozinho', 0.5); } },
  boneca: { dura: 10, // os dois se ignoram com elegância, na mesma almofada
    dono(e, g, t) { e.poe('travesseiro', 0.3, 0.02, 0.2, { tam: 1.7 }); g.p.giro = -0.75; g.p.y = 0.1; g.p.cabP = 0.28; G.cara(g, 'orgulho'); G.cruza(g); const espia = j(t, 4, 5.2, 0.12); g.p.cabY = 0.9 * espia; g.p.palpD = 0.8 * espia; e.voz(8.2, 'boneca', 'bravo', 0.5); },
    pet(_e, p, t) { p.x = 0.85; p.z = 0.25; p.y = 0.12; p.giro = 0.75; p.cabX = -0.25; const espia = j(t, 5.6, 6.8, 0.12); p.cabY = -1.1 * espia; p.rabo = 0.2 * Math.sin(t * 1.4); } },
  carrinho: { dura: 11, // o cachorro corre atrás dele o dia todo. Um dia alcança
    dono(e, g, t) { const u = limitar(t / 6.4, 0, 1), a = u * TAU * 2; if (t < 6.4) { e.anda(g, 0, 1.1 * Math.sin(a), 0.7 - 0.7 * Math.cos(a), a + Math.PI / 2); g.p.roda = t * 22; G.cara(g, 'gargalha'); if (e.cada(0.2, 6, 0.12) >= 0) e.sopro('poeira', 1.1 * Math.sin(a), 0.05, 0.7 - 0.7 * Math.cos(a)); } else { e.anda(g, 0, 0, 0, 0.7); const nada = j(t, 7, 9.6, 0.2); G.cara(g, 'susto', nada); G.encara(g, nada, true); G.cara(g, 'feliz', j(t, 9.8, 11, 0.2)); } e.som(0.2, 'vrum', 0.5); e.som(3.3, 'vrum', 0.5); e.voz(9.9, 'carrinho', 'feliz', 0.5); },
    pet(_e, p, t, s) { const a = (limitar(t / 6.4, 0, 1) * TAU * 2) - 0.95; if (t < 6.4) { p.x = 1.1 * Math.sin(a); p.z = 0.7 - 0.7 * Math.cos(a); p.giro = a + Math.PI / 2; p.anda = t * 26; if (Math.floor(t / 1.3) !== Math.floor((t - 0.03) / 1.3)) s('caozinho', 0.35, 3); } else { p.x = 0.95; p.z = 0.5; p.giro = -0.9; p.cabZ = 0.35 * j(t, 7.2, 9.6, 0.2); p.rabo = t > 9.8 ? Math.sin(t * 15) : 0; } } },
  articulado: { dura: 10, // ele ensaia uma pose heroica. O pato imita e fica melhor
    dono(e, g, t) { g.p.giro = 0.2; const pose = j(t, 0.6, 5.6, 0.15), ve = j(t, 5.8, 9.8, 0.2); G.cara(g, 'orgulho'); G.mao(g, 0, 0.2, 0.95, 0.3, pose); G.mao(g, 1, 0.1, -0.5, 0.42, pose); g.p.cabP = 0.25 * pose; g.p.p1x = 0.3 * pose; G.encara(g, ve, true); G.cara(g, 'triste', ve); G.maos(g, 0.05, -0.95, 0.12, ve); e.voz(0.7, 'articulado', 'feliz', 0.6); e.voz(6.2, 'articulado', 'triste', 0.6); },
    pet(e, p, t, s) { p.x = 1; p.z = 0.5; p.giro = -0.1; const k = suave((t - 3) / 0.4) * (1 - suave((t - 9.6) / 0.3)); p.amassa = 1 + 0.34 * k; p.largo = 1 - 0.1 * k; p.cabX = -0.4 * k; p.rola = -0.2 * k; if (e.em(3.1)) { s('patinho', 0.5); for (let i = 0; i < 4; i++) e.sopro('estrela', 1, 0.9 + 0.1 * i, 0.5); } if (e.em(3.5)) s('plateia', 0.4); } },
  massinha: { dura: 10, // ela vira um osso por gentileza. Arrepende-se
    dono(e, g, t) { const o = suave((t - 1) / 0.5) * (1 - suave((t - 9) / 0.5)), pega = t > 3.4 && t < 8.6; g.p.alto = 1 - 0.5 * o; g.p.largo = 1 + 0.5 * o; G.cara(g, t < 3.4 ? 'feliz' : 'susto'); G.maos(g, 0, 0.3, 0.9, o); g.p.rola = pega ? 0.5 * Math.sin(t * 15) : 0; if (pega) { e.anda(g, 0, 0.35 * Math.sin(t * 2.2), 0.15, 0, 0.35 + 0.1 * Math.sin(t * 15)); } e.som(1, 'luva', 0.5); e.voz(3.5, 'massinha', 'susto', 0.6); e.voz(6, 'massinha', 'bravo', 0.6); e.voz(9.1, 'massinha', 'triste', 0.5); },
    pet(e, p, t, s) { const pega = t > 3.4 && t < 8.6; p.rabo = Math.sin(t * 16); p.x = pega ? 0.9 + 0.35 * Math.sin(t * 2.2) : 1; p.z = 0.3; p.giro = -1.2; p.cabX = -0.15; if (pega) p.cabZ = 0.5 * Math.sin(t * 15); p.y = t < 3.2 ? 0.16 * Math.abs(Math.sin(t * 7)) : 0; if (e.em(1.7) || e.em(3)) s('caozinho', 0.5); } },
  dinossauro: { dura: 11, // passa o dia olhando para o chão, com medo de pisar nela
    dono(e, g, t) { const u = Math.floor(t / 1.1) % 2, k = Math.sin(((t % 1.1) / 1.1) * Math.PI); g.p.giro = 0.4; g.p.cabP = -0.5; g.p.cabY = 0.7 * Math.sin(t * 0.9); G.cara(g, 'susto'); if (u) { g.p.p1y = 0.35 * k; g.p.p1x = 0.15 * k; } else { g.p.p2y = 0.35 * k; g.p.p2x = 0.15 * k; } g.p.rola = (u ? -1 : 1) * 0.12 * k; g.p.rabo = 0.5 * Math.sin(t * 5); G.maos(g, 0.4, 0.4, 0.4); if (e.cada(1.1, 10, 1.1) >= 0) e.toca('passoFofo', 0.35, -4); e.voz(0.3, 'dinossauro', 'susto', 0.5); e.voz(6, 'dinossauro', 'triste', 0.5); },
    pet(e, p, t, s) { const a = t * 1.5; p.x = 0.55 * Math.sin(a); p.z = 0.35 + 0.3 * Math.cos(a); p.giro = a + Math.PI / 2; p.anda = t * 26; if (e.cada(0, 11, 0.5) >= 0) s('formiguinha', 0.12); } },
};

/** Dois pets na mesma caixa. O primeiro vai até a casa do segundo; as poses são medidas na casa dele. */
export const ENCONTROS: Partial<Record<`${PetId}|${PetId}`, { dura: number; faz: (e: Ensaio, a: PoseDoBicho, b: PoseDoBicho, t: number, s: Som) => void }>> = {
  'cachorro|gato': { dura: 10, faz(e, a, b, t, s) { // o gato para. O cachorro lembra que tinha um compromisso
    if (t < 3.6) { const w = t * 2.3; b.x = 0.8 * Math.sin(w); b.z = 0.5 - 0.5 * Math.cos(w); b.giro = w + Math.PI / 2; b.anda = t * 26; const v = w - 0.9; a.x = 0.8 * Math.sin(v); a.z = 0.5 - 0.5 * Math.cos(v); a.giro = v + Math.PI / 2; a.anda = t * 28; } else { b.x = 0.2; b.z = 0.5; b.giro = 1.35; b.cabX = -0.1; b.amassa = 1 + 0.12 * j(t, 3.7, 6.4, 0.1); const foge = (t - 6.6) / 1.2; a.x = 1; a.z = 0.5; a.giro = -1.35; const pensa = j(t, 4.6, 6.6, 0.15); a.cabY = 0.8 * Math.sin(t * 3) * pensa; a.cabZ = 0.3 * pensa; if (foge > 0) corre(a, foge, [1, 0.5], [2.6, 0.9]); a.rabo = t < 4 ? Math.sin(t * 14) : 0; if (t > 8) b.cabX = 0.3 + 0.12 * Math.sin(t * 9); } if (e.cada(0.2, 3.4, 0.6) >= 0) s('caozinho', 0.4, 2); if (e.em(3.8)) s('miau', 0.5, -4); if (e.em(6.6)) s('caozinho', 0.3, 7);
  } },
  'formiga|pato': { dura: 10, faz(e, a, b, t, s) { // atravessa a poça num barco de folha. Ele cobra passagem
    e.poe('agua', 0.2, 0, 0.2, { tam: 1, tx: 1.2 }); const u = suave((t - 1) / 3.4), v = suave((t - 6.4) / 2.4), x = misturar(misturar(-0.7, 0.1, u), 1, v); a.x = x; a.z = 0.35; a.y = 0.1 + 0.02 * Math.sin(t * 5); a.giro = 1.2; e.poe('flanela', x, 0.09 + 0.02 * Math.sin(t * 5), 0.35, { tam: 1.5, rz: 0.05 * Math.sin(t * 3) }); b.x = 0.45; b.z = 0.05; b.giro = misturar(-0.9, 0.3, v); b.y = 0.04; const cobra = j(t, 4.4, 6.2, 0.12); b.cabX = 0.25 * cobra * Math.sin(t * 7); if (e.em(4.5)) s('patinho', 0.5); if (t > 5.4) e.poe('bolinha', misturar(0.1, 0.45, suave((t - 5.4) / 0.6)), 0.36, 0.25, { tam: 0.7 }); if (e.em(6)) s('moeda', 0.4);
  } },
};
