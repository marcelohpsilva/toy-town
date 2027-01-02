// Uma caixa da cidade: o chão de papelão com seis lotes de giz e as ruas, e um muro baixo na cor da caixa, com o nome dos dois lados do portão. A planta é sempre a mesma.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tela } from '../../nucleo/desenho';
import { TAU, limitar, sorteio, suave } from '../../nucleo/matematica';
import { giz, arco, papelao } from '../../nucleo/papelao';
import { Cola, PANO, PAPEL, TINTA, grupo, malha, material } from '../../nucleo/pecas';
import { NO_MURO, TEXTO_DA_CAIXA } from '../../regras/conteudo';
import { AREAS, type AreaId, type BairroId } from '../../regras/precos';
import { tintaDaCidade } from './construcao';
import { pegadas } from './estampas';
import { CORES_DE_GIZ as CORES, escritaDeGiz, florDeGiz, pintarDeGiz, pintarRoda, type Ctx } from './giz';
import { CAIXA as C, FILA, LOTE, LOTES, PATIO as Y, PRACA, TRAVESSAS } from './planta';

const L = C.x * 2, P = C.z1 - C.z0, PX = 150, DEITA = Math.PI / 2;

/** O chão: seis lotes riscados, a rua do meio, as travessas e, na primeira caixa, a pracinha da prefeitura. */
function chao(x: Ctx, w: number, h: number, a: AreaId): void {
  const R = sorteio(21), X = (v: number) => (v + C.x) * PX, Z = (v: number) => (v - C.z0) * PX, t = TEXTO_DA_CAIXA[a], praca = a === PRACA.area;
  const solo = CHAO_DO_BAIRRO[AREAS[a].bairro];
  if (a !== 'encomenda') { x.fillStyle = t.papel; x.globalAlpha = 0.34; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
  if (solo) pintarDeGiz(x, solo, 0, 0, w, h, R, 0.5);
  pintarDeGiz(x, '#7d8798', X(-0.44), 0, 0.88 * PX, h, R, 0.72);
  for (const z of TRAVESSAS) pintarDeGiz(x, '#7d8798', 0, Z(z - 0.13), w, 0.26 * PX, R, 0.62);
  for (let z = C.z0 + 0.12; z < C.z1; z += 0.36) if (!praca || Math.abs(z + 0.08 - PRACA.z) > 0.8) giz(x, '#fff8e7', 8, [[X(0), Z(z)], [X(0), Z(z + 0.17)]], R);
  if (praca) {
    const cx = X(PRACA.x), cy = Z(PRACA.z + 0.05); x.fillStyle = '#e9d9b4'; x.beginPath(); x.ellipse(cx, cy, 0.5 * PX, 0.74 * PX, 0, 0, TAU); x.fill();
    giz(x, '#d7263d', 8, Array.from({ length: 33 }, (_, i): [number, number] => { const g = (i / 32) * TAU; return [cx + Math.cos(g) * 0.5 * PX, cy + Math.sin(g) * 0.74 * PX]; }), R);
    for (let i = 0; i < 14; i++) { const g = (i / 14) * TAU + 0.1; florDeGiz(x, cx + Math.cos(g) * 0.43 * PX, cy + Math.sin(g) * 0.66 * PX, 7, CORES[i % 6], R); }
  }
  LOTES.forEach((l, i) => {
    const cor = CORES[i], e = X(l.x - LOTE.meia), g = LOTE.meia * 2 * PX, c = Z(l.z - LOTE.tras), d = Z(l.z + LOTE.frente);
    x.globalAlpha = 0.72; x.fillStyle = i % 2 ? '#86c95f' : '#98d373'; x.fillRect(e, c, g, d - c); x.globalAlpha = 1; pintarDeGiz(x, i % 2 ? '#79bf54' : '#8ccb64', e, c, g, d - c, R, 0.5);
    giz(x, cor, 9, [[e, c], [e + g, c + 3], [e + g - 2, d], [e + 2, d - 2], [e, c]], R);
    escritaDeGiz(x, String(i + 1), X(l.x + l.lado * 0.86), Z(l.z + 0.6), 50, 80, ['#fff8e7'], 30 + i);
    for (const [u, v] of [[-0.82, -0.62], [-0.14, 0.62], [-0.86, 0.3]]) florDeGiz(x, X(l.x + l.lado * u), Z(l.z + v), 11, CORES[(i + Math.round(u * 7 + 9)) % 6], R);
  });
  // faixa de pedestres na entrada e pegadas de urso, que passou por aqui antes
  for (let i = 0; i < 7; i++) giz(x, '#fff8e7', 13, [[X(-0.33 + i * 0.11), Z(C.z1 - 0.24)], [X(-0.33 + i * 0.11), Z(C.z1 - 0.04)]], R);
  pegadas(x, X(0.28), Z(1.7), 'rgba(90,66,40,.35)');
}
/** O muro da frente, dos dois lados do portão: a cor da caixa e o nome. Na primeira, o nome é o da cidade. */
function letreiro(x: Ctx, w: number, h: number, texto: string, a: AreaId, ate?: number): number {
  const R = sorteio(12), t = TEXTO_DA_CAIXA[a], minha = a === 'encomenda', b = h * 0.09;
  x.fillStyle = t.papel; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, w, h * 0.16); x.fillStyle = 'rgba(40,20,0,.12)'; x.fillRect(0, h * 0.84, w, h * 0.16);
  giz(x, minha ? '#fff8e7' : t.detalhe, h * 0.055, [[b, b], [w - b, b + 2], [w - b, h - b], [b, h - b - 2], [b, b]], R);
  return texto ? escritaDeGiz(x, texto.toUpperCase(), w / 2, h * 0.52, h * 0.66, w * 0.86, minha ? ['#d7263d', '#2f62d9', '#fff8e7', '#7a3fc6', '#ffcb2e', '#2f9a35'] : [t.tinta], 8, ate) : 0;
}
/** Segundos por letra, quando alguém escreve o nome na hora. */
const LETRA = 0.095;
/** O chão de cada bairro do quintal aparece nas ruas de dentro da caixa. */
const CHAO_DO_BAIRRO: Record<BairroId, string | null> = { comeco: null, varanda: '#c9764f', canteiro: '#7a4b2a', gramado: '#8fd255', arvore: '#8f6a3e', galpao: '#9aa3ad' };
/** O pátio: grama na frente, papelão onde se trabalha e as rodas de quem espera. */
function patio(x: Ctx, w: number, h: number): void {
  const R = sorteio(33), X = (v: number) => (v + Y.x) * PX, Z = (v: number) => (v - Y.z0) * PX;
  pintarDeGiz(x, '#7fc65a', 0, Z(5.5), w, h - Z(5.5), R, 0.9); pintarDeGiz(x, '#92cf6b', 0, Z(5.62), w, h - Z(5.62), R, 0.55);
  for (let i = 0; i < 16; i++) florDeGiz(x, X(-2.4 + 4.8 * R()), Z(6.7 + 2.1 * R()), 8, CORES[i % 6], R);
  FILA.forEach((f, i) => { const cx = X(f.x), cy = Z(f.z), r = 0.25 * PX; pintarRoda(x, cx, cy, r, ['#ff8f6b', '#ffd23c', '#7cc7ee'][i], R); giz(x, ['#d7263d', '#f0a800', '#2f62d9'][i], 7, arco(cx, cy, r, 0, TAU, 26), R); });
  escritaDeGiz(x, 'MONTE DE SUCATA', X(-1.62), Z(3.5), 24, 280, ['#1b2747'], 6);
}

const M = C.alto, VAO = 0.5;
/** Os muros baixos, na cor da caixa: portão na frente, no fundo e dos dois lados, sempre no mesmo lugar, para as ruas se encontrarem. */
function muros(a: AreaId): THREE.BufferGeometry {
  const c = new Cola(), cor = a === 'encomenda' ? '#b98449' : TEXTO_DA_CAIXA[a].papel, topo = new THREE.Color(cor).lerp(new THREE.Color('#ffffff'), 0.3).getStyle(), e = C.esp, t = TRAVESSAS[0];
  const parede = (x0: number, z0: number, x1: number, z1: number) => { const l = Math.max(x1 - x0, e), p = Math.max(z1 - z0, e), x = (x0 + x1) / 2, z = (z0 + z1) / 2; c.por(new THREE.BoxGeometry(l, M, p), cor, [x, M / 2, z], PAPEL).por(new THREE.BoxGeometry(l + 0.014, 0.022, p + 0.014), topo, [x, M, z], PAPEL); };
  for (const s of [-1, 1]) { const x = s * (C.x + e / 2); parede(x, C.z0 - e, x, t - VAO / 2); parede(x, t + VAO / 2, x, C.z1 + e); for (const z of [C.z0 - e / 2, C.z1 + e / 2]) parede(s < 0 ? -C.x : VAO, z, s < 0 ? -VAO : C.x, z); }
  // pés de portão: um lápis de cada lado
  for (const z of [C.z0 - e / 2, C.z1 + e / 2]) for (const s of [-1, 1]) c.por(new THREE.CylinderGeometry(0.04, 0.04, M + 0.09, 10), a === 'encomenda' ? '#e3202c' : TEXTO_DA_CAIXA[a].detalhe, [s * VAO, (M + 0.09) / 2, z], TINTA).por(new THREE.ConeGeometry(0.04, 0.08, 10), '#f3dcb2', [s * VAO, M + 0.13, z], PANO);
  return c.geometria();
}

export class Maquete {
  readonly grupo = grupo();
  private nome = '';
  /** O nome sendo escrito agora: o tempo e quantas letras já saíram. */
  private escrita: { t: number; letras: number } | null = null;
  private toco: THREE.Mesh | null = null;
  private chao: THREE.MeshStandardMaterial; private placa: THREE.MeshStandardMaterial;
  /** Caixa nova caindo no lugar. Negativo: já caiu. */
  private nasce = -1;
  /** O chão já tem o desenho, ou ainda é só papelão liso? */
  desenhada = false;

  constructor(env: THREE.Texture | null, readonly area: AreaId) {
    const G = this.grupo, meio = (C.z0 + C.z1) / 2, minha = area === 'encomenda', t = TEXTO_DA_CAIXA[area];
    this.chao = material(minha ? '#cf9f66' : t.papel, 0.95); this.placa = material('#ffffff', 0.9);
    const base = malha(new THREE.BoxGeometry(L + 0.1, C.chao - 0.004, P + 0.1), material(minha ? '#b27f47' : t.papel, 1), 0, (C.chao - 0.004) / 2, meio), piso = malha(new THREE.PlaneGeometry(L, P), this.chao, 0, C.chao, meio), m = malha(muros(area), tintaDaCidade(env));
    piso.rotation.x = -DEITA; piso.castShadow = base.castShadow = false;
    const g = new THREE.PlaneGeometry(C.x - VAO - 0.06, M - 0.03), a = g.clone().translate(-(C.x + VAO) / 2, M / 2 - 0.005, C.z1 + C.esp + 0.006), b = g.translate((C.x + VAO) / 2, M / 2 - 0.005, C.z1 + C.esp + 0.006), nomes = malha(mergeGeometries([a, b]), this.placa); nomes.castShadow = false;
    for (const o of [base, piso, m]) o.userData.parte = 'papelao'; nomes.userData.parte = 'letreiro'; G.userData.area = area; G.add(base, piso, m, nomes); this.repintar();
  }
  /** Pinta o chão. Demora uns milésimos: quem chama espalha pelos quadros. */
  desenhar(): void { if (this.desenhada) return; this.desenhada = true; this.chao.map = papelao(L, P, (x, w, h) => chao(x, w, h, this.area), 5, PX); this.chao.color.set('#ffffff'); this.chao.needsUpdate = true; }
  /** Uma caixa nova cai no quintal. Devolve quando ela bate no chão. */
  cair(): number { this.nasce = 0; this.grupo.position.y = 7; return 0.55; }
  private get escrito(): string { return this.area === 'encomenda' ? this.nome : NO_MURO[this.area]; }
  private repintar(): void { this.escrita = null; if (this.toco) this.toco.visible = false; this.placa.map?.dispose(); this.placa.map = tela(Math.round((C.x - VAO) * 190), Math.round(M * 190), (x, w, h) => { letreiro(x, w, h, this.escrito, this.area); }, true); this.placa.needsUpdate = true; }
  /** O nome da cidade, no muro da primeira caixa. */
  batizar(nome: string): void { if (nome === this.nome) return; this.nome = nome; if (this.area === 'encomenda') this.repintar(); }
  /** Um giz escreve o nome na hora, letra por letra. Devolve quantos segundos leva. */
  escrever(nome: string): number {
    this.batizar(''); this.nome = nome; this.escrita = { t: 0, letras: 0 };
    if (!this.toco) { this.toco = malha(new THREE.CapsuleGeometry(0.034, 0.2, 4, 12).rotateZ(-0.7).translate(0.09, 0.09, 0), material('#fff4dd', 0.95), 0, 0, C.z1 + 0.16); this.grupo.add(this.toco); }
    return [...nome].length * LETRA;
  }
  private correrGiz(dt: number): void {
    const e = this.escrita!, n = [...this.nome].length, mapa = this.placa.map!, c = mapa.image as HTMLCanvasElement, toco = this.toco!;
    e.t += dt;
    const k = Math.min(n, 1 + Math.floor(e.t / LETRA));
    if (k > e.letras) { e.letras = k; toco.userData.x = -(C.x + VAO) / 2 + (letreiro(c.getContext('2d')!, c.width, c.height, this.nome, this.area, k) / c.width - 0.5) * (C.x - VAO); mapa.needsUpdate = true; if (!toco.visible || k === 1) toco.position.x = toco.userData.x; toco.visible = true; }
    toco.position.x += (toco.userData.x + 0.04 * Math.sin(e.t * 47) - toco.position.x) * (1 - Math.exp(-dt * 34)); toco.position.y = M * (0.45 + 0.28 * Math.sin(e.t * 61));
    if (e.t > n * LETRA + 0.05) { this.escrita = null; toco.visible = false; }
  }
  avancar(dt: number): void {
    if (this.escrita) this.correrGiz(dt);
    if (this.nasce < 0) return;
    const u = (this.nasce += dt), cai = limitar(u / 0.55, 0, 1), v = u - 0.55, k = v > 0 ? Math.exp(-v * 5) * Math.cos(v * 21) : 0, g = this.grupo;
    g.position.y = 7 * (1 - cai * cai); g.scale.set(1 + 0.05 * k, 1 - 0.16 * k, 1 + 0.05 * k); g.rotation.y = 0.5 * (1 - suave(cai));
    if (u > 1.6) { this.nasce = -1; g.position.y = 0; g.scale.set(1, 1, 1); g.rotation.y = 0; }
  }
}
/** O chão do pátio: uma chapa de papelão com grama na frente. */
export function chaoDoPatio(): THREE.Mesh {
  const l = Y.x * 2, p = Y.z1 - Y.z0, m = malha(new THREE.BoxGeometry(l, C.chao - 0.002, p), [material('#9c6f3c', 1), material('#ffffff', 0.95, { map: papelao(l, p, patio, 29, PX) })], 0, (C.chao - 0.002) / 2, (Y.z0 + Y.z1) / 2), g = m.geometry, i = [...g.getIndex()!.array];
  g.setIndex([...i.slice(0, 12), ...i.slice(18), ...i.slice(12, 18)]); g.clearGroups(); g.addGroup(0, 30, 0); g.addGroup(30, 6, 1); m.castShadow = false; m.userData.parte = 'grama'; return m;
}
