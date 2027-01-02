// O que faz de cada brinquedo um só: as cores de cada pedaço, a lama e o enfeite. Vale para a versão de perto e para a de longe.
import * as THREE from 'three';
import { TAU, aproximar } from '../nucleo/matematica';
import { Cola, encaixe, malha } from '../nucleo/pecas';
import { desbotar, mesmoTom, pintavel, type Pintavel } from '../nucleo/tinta';
import type { Boneco } from '../regras/cidade';
import { classeInicial } from '../regras/classes';
import type { Classe, Enfeite, Estrago, Tipo } from '../regras/conteudo';
import { CORES as PALHACO } from './palhaco/partes';
import type { Figura } from './novos/figura';
import { CORES_NOVOS, type TipoNovo } from './novos/partes';
import type { Palhaco } from './palhaco/modelo';
import { CORES_ROBO as ROBO } from './robo/partes';
import type { Robo } from './robo/modelo';
import { CORES_URSO as URSO } from './urso/partes';
import type { Urso } from './urso/modelo';

export type Corpo = Robo | Urso | Palhaco | Figura;
interface Regra { partes: string[]; base: string; pedaco: string }
/** Que cor original pertence a que pedaço. A garra e a orelha do robô são da mesma cor de propósito. */
const REGRAS: Record<Exclude<Tipo, TipoNovo>, Regra[]> = {
  robo: [
    { partes: ['corpo', 'nenhuma'], base: ROBO.lata, pedaco: 'corpo' }, { partes: ['cabeca'], base: ROBO.lata, pedaco: 'cabeca' }, { partes: ['mao', 'orelha'], base: ROBO.verde, pedaco: 'mao' }, { partes: ['mao'], base: ROBO.lata, pedaco: 'corpo' }, { partes: ['pe'], base: ROBO.lata, pedaco: 'pe' },
  ],
  urso: [
    { partes: ['barriga', 'nenhuma'], base: URSO.pelo, pedaco: 'corpo' }, { partes: ['cabeca', 'orelha', 'nenhuma'], base: URSO.pelo, pedaco: 'cabeca' }, { partes: ['mao'], base: URSO.pelo, pedaco: 'mao' }, { partes: ['pe'], base: URSO.pelo, pedaco: 'pe' }, { partes: ['touca'], base: URSO.touca, pedaco: 'touca' },
  ],
  palhaco: [
    { partes: ['caixa'], base: PALHACO.azul, pedaco: 'caixa' }, { partes: ['corpo'], base: PALHACO.vermelho, pedaco: 'corpo' }, { partes: ['mao'], base: PALHACO.verde, pedaco: 'mao' }, { partes: ['sapato'], base: PALHACO.verde, pedaco: 'sapato' }, { partes: ['cabelo'], base: PALHACO.cabelo, pedaco: 'cabelo' }, { partes: ['chapeu'], base: PALHACO.amarelo, pedaco: 'chapeu' },
  ],
};
/** Cor de fábrica de cada pedaço. */
export const ORIGINAL: Record<Tipo, Record<string, string>> = { ...CORES_NOVOS, ...(Object.fromEntries((Object.keys(REGRAS) as (keyof typeof REGRAS)[]).map((t) => [t, Object.fromEntries([...REGRAS[t]].reverse().map((r) => [r.pedaco, r.base]))])) as Record<keyof typeof REGRAS, Record<string, string>>) };
const regrasDe = (t: Tipo): Regra[] => (t in REGRAS ? REGRAS[t as keyof typeof REGRAS] : []);

const parteDe = (o: THREE.Object3D): string => { for (let k: THREE.Object3D | null = o; k; k = k.parent) if (k.userData.parte) return String(k.userData.parte); return 'nenhuma'; };
/** A regra que vale para esta malha: a parte bate e a cor original aparece nela de verdade. */
function regraDe(tipo: Tipo, o: THREE.Mesh, m: THREE.MeshStandardMaterial): Regra | null {
  // os brinquedos novos já nascem com cada peça marcada
  const pinta = o.userData.pinta as { pedaco: string } | undefined; if (pinta) return { partes: [], base: ORIGINAL[tipo][pinta.pedaco], pedaco: pinta.pedaco };
  const parte = parteDe(o), l = regrasDe(tipo).filter((r) => r.partes.includes(parte)), cor = o.geometry.getAttribute('color'), c = new THREE.Color();
  for (const r of l) {
    if (m.map) return r;
    const base = new THREE.Color(r.base);
    if (!m.vertexColors || !cor) { if (mesmoTom(m.color, base)) return r; continue; }
    // uma chapa inteira pode ter só quatro pontos: dois da mesma cor já dizem que ela está aqui
    for (let i = 0, n = 0; i < cor.count; i++) if (mesmoTom(c.fromBufferAttribute(cor as THREE.BufferAttribute, i).multiply(m.color), base) && ++n > 1) return r;
  }
  return null;
}
/** Coisa que um gesto pendurou no boneco e que não faz parte dele. */
const avulsa = (o: THREE.Object3D): boolean => { for (let k: THREE.Object3D | null = o; k; k = k.parent) if (k.userData.avulso) return true; return false; };
/** Que pedaço o dedo tocou. Parte sem cor própria, como olho e visor, conta como o pedaço em volta. */
export function pedacoDe(tipo: Tipo, o: THREE.Object3D): string | null { for (let k: THREE.Object3D | null = o; k; k = k.parent) if (k.userData.pedaco) return String(k.userData.pedaco); const p = parteDe(o); return regrasDe(tipo).find((r) => r.partes.includes(p) && p !== 'nenhuma')?.pedaco ?? null; }
const pintar = (m: THREE.Material): m is THREE.MeshStandardMaterial => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial;

// ---------- enfeites ----------
/** Onde cada enfeite se prende: olhos, embaixo do nariz, pescoço, testa e orelha, medidos em cada cabeça. */
interface Medidas { olhos: [number, number, number]; raio: number; labio: [number, number]; gravata: [number, number]; testa: [number, number, number, number]; flor: [number, number, number]; }
export const MEDIDAS: Record<Tipo, Medidas> = {
  robo: { olhos: [0.4, 0.332, 0.166], raio: 0.165, labio: [0.4, 0.2], gravata: [0.345, 0.76], testa: [0.25, 0.505, -0.16, 0.3], flor: [0.06, 0.585, 0.3] },
  urso: { olhos: [0.43, 0.078, 0.155], raio: 0.128, labio: [0.545, -0.145], gravata: [0.33, 0.52], testa: [0.33, 0.2, -0.2, 0.35], flor: [0.06, 0.37, 0.36] },
  soldado: { olhos: [0.335, 0.3, 0.115], raio: 0.1, labio: [0.345, 0.15], gravata: [0.27, 0.6], testa: [0.27, 0.42, -0.17, 0.2], flor: [0.05, 0.5, 0.33] },
  mecanico: { olhos: [0.325, 0.33, 0.125], raio: 0.1, labio: [0.31, 0.14], gravata: [0.24, 0.58], testa: [0.27, 0.42, -0.17, 0.2], flor: [0.05, 0.5, 0.3] },
  boneca: { olhos: [0.345, 0.34, 0.125], raio: 0.115, labio: [0.34, 0.19], gravata: [0.15, 0.55], testa: [0.27, 0.5, -0.12, 0.4], flor: [0.08, 0.56, 0.3] },
  carrinho: { olhos: [0.47, 0.2, 0.145], raio: 0.14, labio: [0.52, 0.03], gravata: [0.9, 0.32], testa: [0.3, 0.34, -0.2, 0.7], flor: [0.05, 0.44, 0.32] },
  articulado: { olhos: [0.3, 0.35, 0.1], raio: 0.088, labio: [0.27, 0.18], gravata: [0.2, 0.66], testa: [0.23, 0.44, -0.14, 0.3], flor: [0.02, 0.42, 0.29] },
  massinha: { olhos: [0.44, 0.3, 0.135], raio: 0.125, labio: [0.42, 0.2], gravata: [0.44, 0.62], testa: [0.32, 0.44, -0.17, 0.4], flor: [0.02, 0.5, 0.33] },
  dinossauro: { olhos: [0.335, 0.53, 0.185], raio: 0.135, labio: [0.69, 0.22], gravata: [0.33, 0.82], testa: [0.28, 0.4, -0.22, 0.6], flor: [-0.02, 0.52, 0.27] },
  palhaco: { olhos: [0.41, 0.115, 0.134], raio: 0.135, labio: [0.435, -0.125], gravata: [0.3, 0.215], testa: [0.33, 0.235, -0.15, 0.3], flor: [0.1, 0.2, 0.42] },
};
let tintaDeEnfeite: THREE.MeshStandardMaterial | null = null;
function fazerEnfeites(t: Tipo, leve: boolean): Record<Exclude<Enfeite, 'nenhum'>, THREE.Mesh> {
  const M = MEDIDAS[t], n = leve ? 0.4 : 1, q = (x: number) => Math.max(5, Math.round(x * n)), mat = (tintaDeEnfeite ??= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42 }));
  const pronta = (c: Cola, x = 0, y = 0, z = 0) => { const m = malha(c.geometria(), mat, x, y, z); m.userData.enfeite = true; m.visible = false; m.receiveShadow = false; return m; };
  // óculos de armação grossa, com um remendo de fita no meio
  const oculos = new Cola(), [, , oz] = M.olhos;
  for (const s of [1, -1]) { oculos.por(new THREE.TorusGeometry(M.raio, 0.022, q(8), q(30)), '#d7263d', encaixe(0, 0, s * oz, 0, Math.PI / 2)); oculos.por(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), '#d7263d', encaixe(-0.17, 0.02, s * (oz + M.raio), 0, 0, Math.PI / 2)); }
  oculos.por(new THREE.CylinderGeometry(0.026, 0.026, Math.max(0.05, 2 * (oz - M.raio) + 0.06), q(12)), '#fff4dd', encaixe(0.004, 0.018, 0, Math.PI / 2));
  // bigode de escova: dois gomos com a ponta para cima
  const bigode = new Cola();
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const u = i / 4; bigode.por(new THREE.SphereGeometry(1, q(12), q(9)), i % 2 ? '#2c1a12' : '#3a2318', encaixe(-0.035 * u * u, 0.02 - 0.05 * Math.sin(u * 2.4) + 0.085 * u ** 3, s * (0.03 + 0.18 * u), 0, 0, 0, 0.045 * (1 - 0.55 * u), 0.058 * (1 - 0.62 * u), 0.062 * (1 - 0.35 * u))); }
  // gravata-borboleta de bolinhas
  const gravata = new Cola().por(new THREE.SphereGeometry(1, q(12), q(8)), '#ffc629', encaixe(0.02, 0, 0, 0, 0, 0, 0.04, 0.045, 0.04));
  for (const s of [1, -1]) {
    const asa = new THREE.Shape(); asa.moveTo(0, 0.03); asa.quadraticCurveTo(0.1, 0.12, 0.2, 0.115); asa.quadraticCurveTo(0.215, 0, 0.2, -0.115); asa.quadraticCurveTo(0.1, -0.12, 0, -0.03);
    gravata.por(new THREE.ExtrudeGeometry(asa, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: q(8) }), '#2f62d9', encaixe(-0.015, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0));
    for (const [a, b] of [[0.075, 0.03], [0.14, -0.035], [0.15, 0.055]]) gravata.por(new THREE.CircleGeometry(0.017, q(10)), '#fff4dd', encaixe(0.0355, b, s * a, 0, Math.PI / 2, 0));
  }
  // curativo em cruz
  const curativo = new Cola(), [tx, ty, tz, tg] = M.testa;
  for (const g of [0.75, -0.75]) { const m = encaixe(0, 0, 0, g); curativo.por(new THREE.CapsuleGeometry(0.042, 0.15, 3, q(10)), '#f3b98f', m.clone().multiply(encaixe(0, 0, 0, 0, 0, 0, 0.3, 1, 1))); curativo.por(new THREE.BoxGeometry(0.014, 0.075, 0.07), '#ffe3c8', m.multiply(encaixe(0.008, 0, 0))); }
  // margarida atrás da orelha
  const flor = new Cola();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; flor.por(new THREE.SphereGeometry(1, q(10), q(7)), '#ffffff', encaixe(0, Math.sin(a) * 0.085, Math.cos(a) * 0.085, -a, 0, 0, 0.018, 0.03, 0.055)); }
  flor.por(new THREE.SphereGeometry(1, q(12), q(9)), '#ffb81f', encaixe(0.012, 0, 0, 0, 0, 0, 0.034, 0.05, 0.05));
  const r = { oculos: pronta(oculos, M.olhos[0], M.olhos[1]), bigode: pronta(bigode, ...M.labio), gravata: pronta(gravata, ...M.gravata), curativo: pronta(curativo, tx, ty, tz), flor: pronta(flor, ...M.flor) };
  r.curativo.rotation.set(0, -tz * 2.2, tg * 0.6); r.flor.rotation.set(-0.35, -0.5, 0.35);
  return r;
}
/** O que ele passa a usar quando sobe de classe: gravata no robô, travesseiro de seda no urso, talão de ingressos no palhaço, e laço dourado em quem não tem mania própria. */
function fazerDistintivo(t: Tipo, leve: boolean): THREE.Mesh {
  const n = leve ? 0.4 : 1, q = (x: number) => Math.max(5, Math.round(x * n)), c = new Cola(), [gx, gy] = MEDIDAS[t].gravata, caixa = (l: number, a: number, f: number) => new THREE.BoxGeometry(l, a, f), O = '#ffc21f';
  if (t === 'robo') {
    const lamina = new THREE.Shape(); lamina.moveTo(-0.05, 0); lamina.lineTo(0.05, 0); lamina.lineTo(0.1, -0.36); lamina.lineTo(0, -0.46); lamina.lineTo(-0.1, -0.36);
    c.por(new THREE.ExtrudeGeometry(lamina, { depth: 0.025, bevelEnabled: false }), '#d7263d', encaixe(0, -0.03, 0, 0, Math.PI / 2)).por(new THREE.SphereGeometry(0.06, q(10), q(8)), '#b3122a', encaixe(0.02, 0, 0, 0, 0, 0, 0.7, 0.9, 1)); for (const y of [-0.14, -0.25, -0.36]) c.por(caixa(0.006, 0.028, 0.13), O, encaixe(0.029, y, 0, 0.5));
  } else if (t === 'urso') { c.por(new THREE.TorusGeometry(0.33, 0.095, q(10), q(26), 4.6), '#c9a6ff', encaixe(-0.32, 0.03, 0, Math.PI / 2, 0, 2.3 + Math.PI, 1, 1.1, 1)); for (const s of [-1, 1]) c.por(new THREE.SphereGeometry(0.035, q(8), q(6)), O, encaixe(0.0, 0.02, s * 0.27)); }
  else if (t === 'palhaco') { for (let i = 0; i < 3; i++) c.por(caixa(0.012, 0.13, 0.26), i % 2 ? '#fff4dd' : '#ffe07a', encaixe(0.08 + 0.02 * i, -0.1 - 0.115 * i, 0, 0, 0, 0.2 - 0.12 * i)).por(caixa(0.014, 0.05, 0.05), '#d7263d', encaixe(0.082 + 0.02 * i, -0.1 - 0.115 * i, 0, Math.PI / 4, 0, 0.2 - 0.12 * i)); }
  else { c.por(new THREE.SphereGeometry(0.05, q(10), q(8)), '#e0a000', encaixe(0.02, 0, 0)); for (const s of [1, -1]) c.por(new THREE.ConeGeometry(0.115, 0.22, q(12)), O, encaixe(0.01, 0, s * 0.12, s * -Math.PI / 2, 0, 0, 0.5, 1, 1)).por(caixa(0.02, 0.2, 0.07), O, encaixe(0.015, -0.12, s * 0.06, s * 0.35)); }
  const m = malha(c.geometria(), tintaDeEnfeite!, gx, gy); m.userData.enfeite = true; m.visible = false; m.receiveShadow = false; return m;
}
// ---------- estragos vistos de longe ----------
/** Galos de quem chega amassado: onde nascem, para onde apontam e o tamanho. O martelinho encontra os mesmos. */
export interface Galo { em: 'cabeca' | 'corpo'; p: [number, number, number]; n: [number, number, number]; r: number }
export const GALOS: readonly Galo[] = [
  { em: 'cabeca', p: [0.12, 0.53, 0.25], n: [0.25, 1, 0.45], r: 0.135 }, { em: 'cabeca', p: [0.22, 0.5, -0.2], n: [0.6, 1, -0.3], r: 0.105 }, { em: 'corpo', p: [0.27, 0.4, -0.29], n: [1, 0.25, -0.35], r: 0.12 },
];
/** Altura de um galo em relação ao raio, e o vermelho da ponta. */
export const ALTO_DO_GALO = 1.6, PONTA_DO_GALO = '#ff3f35';
/** O que denuncia o problema antes de abrir a oficina: galos na lata, algodão fugindo da barriga, parafuso saindo da testa. */
function fazerMarcas(b: Corpo, leve: boolean): Partial<Record<Estrago, THREE.Mesh[]>> {
  const mat = (tintaDeEnfeite ??= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42 })), n = leve ? 0.5 : 1, q = (x: number) => Math.max(6, Math.round(x * n));
  const pronta = (c: Cola, em: THREE.Object3D, mais: Partial<THREE.Object3D['userData']> = {}) => { const m = malha(c.geometria(), mat); m.visible = false; m.userData.marca = true; Object.assign(m.userData, mais); em.add(m); return m; };
  if ('toucaG' in b) {
    // rasgo escuro com um punhado de algodão saindo
    const c = new Cola().por(new THREE.SphereGeometry(1, q(14), q(10)), '#5a2413', encaixe(0.36, 0.02, 0, 0, 0, 0.12, 0.09, 0.24, 0.1));
    for (const [y, z, r] of [[0.17, 0.02, 0.075], [0.06, -0.05, 0.095], [-0.05, 0.05, 0.1], [-0.16, -0.02, 0.08], [0.02, 0.03, 0.09]] as const) c.por(new THREE.IcosahedronGeometry(r, leve ? 1 : 2), '#fffdf6', [0.44 - 0.5 * y * y, y, z]);
    return { descosturado: [pronta(c, b.tronco.barriga)] };
  }
  if ('cab' in b && !('solta' in b && 'planta' in b)) {
    const cab = new Cola(), corpo = new Cola();
    for (const g of GALOS) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...g.p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...g.n).normalize()), new THREE.Vector3(g.r, g.r * ALTO_DO_GALO, g.r)), c = g.em === 'cabeca' ? cab : corpo;
      c.por(new THREE.SphereGeometry(1, q(16), q(10), 0, TAU, 0, 1.75), ROBO.lata, m).por(new THREE.SphereGeometry(0.74, q(14), q(8), 0, TAU, 0, 1.25), PONTA_DO_GALO, m.clone().multiply(encaixe(0, 0.32, 0)));
    }
    return { amassado: [pronta(cab, b.cab.grupo), pronta(corpo, b.tronco.grupo)] };
  }
  if (!('aviso' in b)) return {};
  const c = new Cola(), em = encaixe(0.276, 0.262, 0, 0, 0, 0.62);
  c.por(new THREE.CylinderGeometry(0.036, 0.036, 0.34, q(12)), '#c98a22', em.clone().multiply(encaixe(0.14, 0, 0, 0, 0, Math.PI / 2))).por(new THREE.CylinderGeometry(0.115, 0.125, 0.06, q(20)), '#f6b73c', em.clone().multiply(encaixe(0.32, 0, 0, 0, 0, -Math.PI / 2)));
  for (const g of [0, Math.PI / 2]) c.por(new THREE.BoxGeometry(0.02, 0.17, 0.036), '#3a2a18', em.clone().multiply(encaixe(0.348, 0, 0, g)));
  return { frouxo: [pronta(c, b.cabeca)] };
}
export const cabecaDe = (b: Corpo): THREE.Object3D => ('toucaG' in b ? b.cab.miolo : 'cab' in b ? b.cab.grupo : b.cabeca), peitoDe = (b: Corpo): THREE.Object3D => ('planta' in b ? b.tronco : 'tronco' in b ? b.tronco.grupo : b.corpo);

/** Cor de cada pedaço agora: a pintada ou, sem tinta, a original. */
const corDe = (t: Tipo, b: Pick<Boneco, 'cores'>, pedaco: string): string => b.cores[pedaco] ?? ORIGINAL[t][pedaco];

/** Veste um corpo com as cores e o enfeite de alguém. Trocar de dono é só chamar `vestir` de novo. */
export class Roupa {
  private demaos: Record<string, { de: THREE.Vector4; para: THREE.Vector4; agora: THREE.Vector4; u: number }> = {};
  private lamas: { value: number }[] = [];
  private enfeites: ReturnType<typeof fazerEnfeites>; private distintivo: THREE.Mesh;
  private marcas: Partial<Record<Estrago, THREE.Mesh[]>>;
  private lamaAgora = 0; private dosDois: THREE.Object3D[] = [];
  /** `juntos`: o corpo é desenhado em lote, e a tinta vai num atributo de cada peça. */
  constructor(readonly corpo: Corpo, readonly tipo: Tipo, juntos = false) {
    for (const p of Object.keys(ORIGINAL[tipo])) this.demaos[p] = { de: new THREE.Vector4(1, 1, 1, 0), para: new THREE.Vector4(1, 1, 1, 0), agora: new THREE.Vector4(1, 1, 1, 0), u: 1 };
    const copias = new Map<string, Pintavel>(), lama = { value: 0 };
    this.marcas = fazerMarcas(corpo, juntos);
    if (juntos) this.lamas.push(lama);
    corpo.raiz.traverse((o) => {
      const m = o as THREE.Mesh; if (o.userData.so) this.dosDois.push(o);
      if (!m.isMesh || Array.isArray(m.material) || !pintar(m.material) || avulsa(m)) return;
      const r = regraDe(tipo, m, m.material);
      if (juntos) { m.userData.tinta = r ? this.demaos[r.pedaco].agora : null; m.userData.lama = lama; m.userData.base = r?.base ?? null; m.userData.pedaco = r?.pedaco; return; }
      const k = `${m.material.uuid}|${r?.pedaco ?? ''}`;
      let c = copias.get(k);
      if (!c) { copias.set(k, (c = pintavel(m.material, r?.base ?? null))); if (r) c.userData.tinta.value = this.demaos[r.pedaco].agora; this.lamas.push(c.userData.lama); }
      m.material = c; m.userData.pedaco = r?.pedaco;
    });
    this.enfeites = fazerEnfeites(tipo, juntos); this.distintivo = fazerDistintivo(tipo, juntos);
    const { gravata, ...cara } = this.enfeites;
    cabecaDe(corpo).add(...Object.values(cara)); peitoDe(corpo).add(gravata, this.distintivo);
    if (juntos) for (const m of [...Object.values(this.enfeites), this.distintivo]) { m.userData.tinta = null; m.userData.lama = lama; m.userData.base = null; }
  }
  /** Peças que já vêm no corpo, mas que só um dos lados usa: bigode do mecânico, margarida do palhaço. */
  private avisar(menina: boolean, crianca: boolean): void { for (const m of this.dosDois) { const so = m.userData.so as string; m.visible = so === 'menina' ? menina : so === 'menino' ? !menina : !menina && !crianca; } }
  /** `sem` são os pedaços que perderam a cor. */
  vestir(b: Pick<Boneco, 'cores' | 'enfeite'> & { classe?: Classe; menina?: boolean; crianca?: boolean }, sem: readonly string[] | 'tudo' = []): void {
    for (const p in this.demaos) this.tingir(p, sem === 'tudo' || sem.includes(p) ? null : (b.cores[p] ?? ''), true, corDe(this.tipo, b, p));
    this.avisar(!!b.menina, !!b.crianca);
    for (const e in this.enfeites) this.enfeites[e as keyof typeof this.enfeites].visible = e === b.enfeite;
    // subiu de classe: o distintivo toma o lugar da gravata comum
    if ((this.distintivo.visible = b.classe !== undefined && b.classe > classeInicial(this.tipo))) this.enfeites.gravata.visible = false;
  }
  /** Pinta um pedaço. Texto vazio devolve a cor de fábrica; null desbota. Sem `ja`, a tinta escorre em meio segundo. */
  tingir(pedaco: string, cor: string | null, ja = false, antes = ORIGINAL[this.tipo][pedaco]): void {
    const d = this.demaos[pedaco];
    if (!d) return;
    const c = cor === null ? desbotar(antes) : new THREE.Color(cor || ORIGINAL[this.tipo][pedaco]);
    d.de.copy(d.agora); if (d.de.w < 0.01) { const o = new THREE.Color(ORIGINAL[this.tipo][pedaco]); d.de.set(o.r, o.g, o.b, 1); }
    d.para.set(c.r, c.g, c.b, cor === '' ? 0 : 1);
    d.u = ja ? 1 : 0;
    if (ja) d.agora.copy(d.para);
  }
  /** A cor que um pedaço tem agora. */
  corAgora(p: string): THREE.Color { const c = this.demaos[p]?.agora; return c && c.w > 0.5 ? new THREE.Color(c.x, c.y, c.z) : new THREE.Color(ORIGINAL[this.tipo][p]); }
  /** Mostra no corpo o que ainda falta consertar. */
  estragar(l: readonly Estrago[]): void { for (const e in this.marcas) for (const m of this.marcas[e as Estrago]!) m.visible = l.includes(e as Estrago); this.lama = l.includes('sujo') ? 1 : 0; }
  get lama(): number { return this.lamaAgora; }
  set lama(v: number) { this.lamaAgora = v; for (const l of this.lamas) l.value = v; }
  avancar(dt: number): void {
    for (const p in this.demaos) { const d = this.demaos[p]; if (d.u >= 1) continue; d.u = Math.min(1, d.u + dt / 0.45); const k = aproximar(6, d.u) / aproximar(6, 1), fim = d.para.w; d.para.w = 1; if (!fim) { const o = new THREE.Color(ORIGINAL[this.tipo][p]); d.para.set(o.r, o.g, o.b, 1); } d.agora.lerpVectors(d.de, d.para, k); if (d.u >= 1) { d.agora.w = fim; } d.para.w = fim; }
  }
}
