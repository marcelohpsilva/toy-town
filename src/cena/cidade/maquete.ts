// A caixa que está na tela: papelão impresso com a marca dela, seis lotes de giz, ruas e o letreiro lá atrás. Trocar de caixa troca a impressão; a planta é sempre a mesma.
import * as THREE from 'three';
import { caminhoEstrela } from '../../nucleo/desenho';
import { TAU, limitar, sorteio, suave } from '../../nucleo/matematica';
import { giz, arco, mapear, papelao } from '../../nucleo/papelao';
import { Cola, TINTA, grupo, malha, material, verniz } from '../../nucleo/pecas';
import { TEXTO_DA_CAIXA } from '../../regras/conteudo';
import type { AreaId } from '../../regras/precos';
import { estampar, pegadas } from './estampas';
import { CORES_DE_GIZ as CORES, escritaDeGiz, florDeGiz, pintarDeGiz, pintarRoda, type Ctx } from './giz';
import { CAIXA as C, FILA, LOTE, LOTES, PRACA, RAMPA, TRAVESSAS } from './planta';

/** Altura da aba que faz de letreiro. */
export const ABA = 0.56;
const L = C.x * 2, P = C.z1 - C.z0, PX = 210, DEITA = Math.PI / 2;

/** O chão: seis lotes riscados, a rua do meio, as travessas e, na primeira caixa, a pracinha da prefeitura. */
function chao(x: Ctx, w: number, h: number, a: AreaId): void {
  const R = sorteio(21), X = (v: number) => (v + C.x) * PX, Z = (v: number) => (v - C.z0) * PX, t = TEXTO_DA_CAIXA[a], praca = a === PRACA.area;
  if (a !== 'encomenda') { x.fillStyle = t.papel; x.globalAlpha = 0.34; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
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
    pintarDeGiz(x, i % 2 ? '#7fc65a' : '#92cf6b', e, c, g, d - c, R, 0.62);
    giz(x, cor, 9, [[e, c], [e + g, c + 3], [e + g - 2, d], [e + 2, d - 2], [e, c]], R);
    escritaDeGiz(x, String(i + 1), X(l.x + l.lado * 0.86), Z(l.z + 0.6), 50, 80, ['#fff8e7'], 30 + i);
    for (const [u, v] of [[-0.82, -0.62], [-0.14, 0.62], [-0.86, 0.3]]) florDeGiz(x, X(l.x + l.lado * u), Z(l.z + v), 11, CORES[(i + Math.round(u * 7 + 9)) % 6], R);
  });
  // faixa de pedestres na entrada e pegadas de urso, que passou por aqui antes
  for (let i = 0; i < 7; i++) giz(x, '#fff8e7', 13, [[X(-0.33 + i * 0.11), Z(C.z1 - 0.24)], [X(-0.33 + i * 0.11), Z(C.z1 - 0.04)]], R);
  pegadas(x, X(0.28), Z(1.7), 'rgba(90,66,40,.35)');
}
/** A aba do fundo, em pé. Na primeira caixa ela leva o nome da cidade; nas outras, a marca. */
function letreiro(x: Ctx, w: number, h: number, texto: string, a: AreaId): void {
  const R = sorteio(12), b = h * 0.085, t = TEXTO_DA_CAIXA[a], minha = a === 'encomenda';
  if (!minha) { x.fillStyle = t.papel; x.globalAlpha = 0.92; x.fillRect(0, 0, w, h); x.globalAlpha = 1; }
  giz(x, minha ? '#fff8e7' : t.tinta, 9, [[b, b], [w - b, b + 2], [w - b, h - b], [b, h - b - 2], [b, b]], R);
  for (const cx of [b * 2.6, w - b * 2.6]) { x.fillStyle = minha ? '#f0a800' : t.detalhe; caminhoEstrela(x, cx, h / 2, h * 0.17); x.fill(); }
  if (texto) nomeNaAba(x, w, h, texto, a);
}
const nomeNaAba = (x: Ctx, w: number, h: number, nome: string, a: AreaId, ate?: number): number => { const t = TEXTO_DA_CAIXA[a]; return escritaDeGiz(x, nome.toUpperCase(), w / 2, h * 0.52, h * 0.72, w * 0.8, a === 'encomenda' ? ['#d7263d', '#2f62d9', '#fff8e7', '#7a3fc6', '#ffcb2e', '#2f9a35'] : [t.tinta, t.tinta, t.detalhe], 8, ate); };
/** Segundos por letra, quando alguém escreve o nome na hora. */
const LETRA = 0.095;
/** A aba da frente: entrada de um lado, sala de espera da oficina do outro. */
function rampa(x: Ctx, _w: number, h: number): void {
  const R = sorteio(33), X = (v: number) => (v + C.x) * PX;
  for (const b of [0.16, 0.5]) giz(x, '#fff8e7', 10, [[X(-0.1), h * (b + 0.14)], [X(0), h * b], [X(0.1), h * (b + 0.14)]], R);
  FILA.forEach((f, i) => { const cx = X(f.x), cy = (f.z - C.z1) * PX; pintarRoda(x, cx, cy, 52, ['#ff8f6b', '#ffd23c', '#7cc7ee'][i], R); giz(x, ['#d7263d', '#f0a800', '#2f62d9'][i], 8, arco(cx, cy, 52, 0, TAU, 26), R); });
  escritaDeGiz(x, 'MONTE DE SUCATA', X(-1.62), h * 0.2, 30, 360, ['#1b2747'], 6);
}

interface Pele { chao: THREE.CanvasTexture; fundo: THREE.CanvasTexture; lado: THREE.CanvasTexture }
export class Maquete {
  readonly grupo = grupo();
  private placa: THREE.MeshStandardMaterial;
  private nome = ''; private area: AreaId = 'encomenda';
  /** O nome sendo escrito agora: a aba ainda lisa, o tempo e quantas letras já saíram. */
  private escrita: { lisa: HTMLCanvasElement; t: number; letras: number } | null = null;
  private toco: THREE.Mesh; private bandeiras: THREE.InstancedMesh;
  private painel = grupo(0, C.alto + ABA / 2, C.z0 - C.esp);
  private borda = material('#b27f47', 1);
  private mChao: THREE.MeshStandardMaterial; private mFundo: THREE.MeshStandardMaterial; private mLado: THREE.MeshStandardMaterial;
  /** As últimas caixas visitadas ficam prontas: ir e voltar não redesenha nada. */
  private peles = new Map<AreaId, Pele>();
  /** Caixa nova caindo no lugar. Negativo: já caiu. */
  private nasce = -1;

  constructor(env: THREE.Texture | null) {
    const G = this.grupo, { borda } = this, v = verniz(env), p = this.pele('encomenda');
    const chapa = (l: number, a: number, dentro: THREE.Material) => {
      const s = new THREE.Shape([[-l / 2, 0], [l / 2, 0], [l / 2, a], [-l / 2, a]].map(([q, r]) => new THREE.Vector2(q, r)));
      const m = new THREE.Mesh(mapear(new THREE.ExtrudeGeometry(s, { depth: C.esp, bevelEnabled: false }), l, a), [dentro, borda]); m.castShadow = m.receiveShadow = true; m.userData.parte = 'papelao'; return m;
    };
    this.mChao = kraft(p.chao); this.mFundo = kraft(p.fundo); this.mLado = kraft(p.lado); this.placa = kraft(this.pintarLetreiro());
    const meio = (C.z0 + C.z1) / 2, piso = malha(new THREE.PlaneGeometry(L, P), this.mChao, 0, C.chao, meio), base = malha(new THREE.BoxGeometry(L, C.chao - 0.004, P), borda, 0, (C.chao - 0.004) / 2, meio);
    piso.rotation.x = -DEITA; piso.castShadow = false; piso.userData.parte = base.userData.parte = 'papelao'; G.add(piso, base);
    // paredes baixas: as casas é que precisam aparecer
    for (const s of [1, -1]) { const m = chapa(P, C.alto * 0.62, this.mLado); m.position.set(s * (C.x + C.esp), 0, meio); m.rotation.y = -s * DEITA; G.add(m); const dobra = chapa(P - 0.12, 0.3, borda); dobra.position.set(s * (C.x + C.esp), C.alto * 0.62 - 0.01, meio); dobra.rotation.set(0, -s * DEITA, 0); dobra.rotation.order = 'YXZ'; dobra.rotation.x = -2.2; G.add(dobra); }
    const fundo = chapa(L + 0.09, C.alto, this.mFundo); fundo.position.set(0, 0, C.z0 - C.esp); G.add(fundo);
    const letras = chapa(L - 0.16, ABA, this.placa); letras.position.set(0, -ABA / 2 - 0.005, 0); letras.rotation.x = -0.16; letras.userData.parte = 'letreiro'; this.painel.add(letras); G.add(this.painel);
    const tr = kraft(papelao(L, RAMPA.z - C.z1, rampa, 29, PX)), r = chapa(L - 0.05, RAMPA.z - C.z1, tr);
    // a textura foi desenhada de cima para baixo: a borda de cima da chapa é a dobra
    r.position.set(0, 0.012, RAMPA.z); r.rotation.x = -DEITA + 0.03; G.add(r);
    this.toco = malha(new THREE.CapsuleGeometry(0.034, 0.2, 4, 12).rotateZ(-0.7).translate(0.09, 0.09, 0), material('#fff4dd', 0.95), -L / 2, 0, C.esp + 0.1); this.toco.visible = false; this.painel.add(this.toco);
    // varal de bandeirinhas por baixo do nome
    const tri = new THREE.Shape([[-0.075, 0], [0.075, 0], [0, -0.15]].map(([a, b]) => new THREE.Vector2(a, b))), n = 23, M = new THREE.Object3D(), cor = new THREE.Color(), pontos: THREE.Vector3[] = [];
    this.bandeiras = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri), material('#ffffff', 0.9, { side: THREE.DoubleSide }), n);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), y = -ABA / 2 - 0.02 - 0.09 * Math.abs(Math.sin(u * TAU * 1.5)); M.position.set((u - 0.5) * (L - 0.2), y, C.esp + 0.03); M.rotation.set(0.12, 0, (u - 0.5) * 0.1); M.updateMatrix(); this.bandeiras.setMatrixAt(i, M.matrix); this.bandeiras.setColorAt(i, cor.set(CORES[(i * 5) % 6])); pontos.push(new THREE.Vector3(M.position.x, y, M.position.z)); }
    this.bandeiras.castShadow = true; this.bandeiras.raycast = () => {};
    this.painel.add(this.bandeiras, malha(new Cola().por(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), 60, 0.007, 5), '#fff4dd', undefined, TINTA).geometria(), v));
  }
  private pele(a: AreaId): Pele {
    let p = this.peles.get(a);
    if (p) { this.peles.delete(a); this.peles.set(a, p); return p; }
    const t = TEXTO_DA_CAIXA[a];
    p = { chao: papelao(L, P, (x, w, h) => chao(x, w, h, a), 5, PX), fundo: papelao(L, C.alto, (x, w, h) => estampar(x, w, h, t, 3), 13, PX), lado: papelao(P, C.alto * 0.62, (x, w, h) => estampar(x, w, h, t, 5), 11, PX) };
    this.peles.set(a, p);
    if (this.peles.size > 3) { const [k, velha] = this.peles.entries().next().value!; for (const x of Object.values(velha) as THREE.Texture[]) x.dispose(); this.peles.delete(k); }
    return p;
  }

  /** Mostra esta caixa. Trocar de impressão é instantâneo: quem faz a passagem é a câmera. */
  mostrar(a: AreaId): void {
    if (a === this.area) return;
    this.area = a; const p = this.pele(a);
    this.mChao.map = p.chao; this.mFundo.map = p.fundo; this.mLado.map = p.lado; this.borda.color.set(a === 'encomenda' ? '#b27f47' : TEXTO_DA_CAIXA[a].papel).lerp(new THREE.Color('#b27f47'), a === 'encomenda' ? 0 : 0.35);
    this.repintar();
  }
  get aberta(): AreaId { return this.area; }
  /** Uma caixa nova cai no quintal. Devolve quando ela bate no chão. */
  cair(): number { this.nasce = 0; this.grupo.position.y = 7; return 0.55; }
  private get escrito(): string { return this.area === 'encomenda' ? this.nome : TEXTO_DA_CAIXA[this.area].marca; }
  private pintarLetreiro(): THREE.CanvasTexture { const a = this.area, n = this.escrito; return papelao(L, ABA, (x, w, h) => letreiro(x, w, h, n, a), 23, 300); }
  private repintar(): void { this.escrita = null; this.toco.visible = false; this.placa.map?.dispose(); this.placa.map = this.pintarLetreiro(); this.placa.needsUpdate = true; }
  /** O nome da cidade, no letreiro da primeira caixa. */
  batizar(nome: string): void { if (nome === this.nome) return; this.nome = nome; if (this.area === 'encomenda') this.repintar(); }
  /** Um giz escreve o nome na hora, letra por letra. Devolve quantos segundos leva. */
  escrever(nome: string): number {
    this.batizar(''); this.nome = nome;
    const c = this.placa.map!.image as HTMLCanvasElement, lisa = document.createElement('canvas'); lisa.width = c.width; lisa.height = c.height; lisa.getContext('2d')!.drawImage(c, 0, 0);
    this.escrita = { lisa, t: 0, letras: 0 };
    return [...nome].length * LETRA;
  }
  private correrGiz(dt: number): void {
    const e = this.escrita!, n = [...this.nome].length, mapa = this.placa.map!, c = mapa.image as HTMLCanvasElement;
    e.t += dt;
    const k = Math.min(n, 1 + Math.floor(e.t / LETRA));
    if (k > e.letras) { e.letras = k; const x = c.getContext('2d')!; x.drawImage(e.lisa, 0, 0); this.toco.userData.x = (nomeNaAba(x, c.width, c.height, this.nome, this.area, k) / c.width - 0.5) * L; mapa.needsUpdate = true; this.toco.visible = true; }
    this.toco.position.x += (this.toco.userData.x + 0.05 * Math.sin(e.t * 47) - this.toco.position.x) * (1 - Math.exp(-dt * 34)); this.toco.position.y = ABA * (0.02 + 0.3 * Math.sin(e.t * 61));
    if (e.t > n * LETRA + 0.05) { this.escrita = null; this.toco.visible = false; }
  }
  avancar(dt: number, t: number): void {
    if (this.escrita) this.correrGiz(dt);
    if (this.nasce >= 0) {
      const u = (this.nasce += dt), cai = limitar(u / 0.55, 0, 1), v = u - 0.55, k = v > 0 ? Math.exp(-v * 5) * Math.cos(v * 21) : 0, g = this.grupo;
      g.position.y = 7 * (1 - cai * cai); g.scale.set(1 + 0.05 * k, 1 - 0.16 * k, 1 + 0.05 * k); g.rotation.y = 0.5 * (1 - suave(cai));
      if (u > 1.6) { this.nasce = -1; g.position.y = 0; g.scale.set(1, 1, 1); g.rotation.y = 0; }
    }
    this.bandeiras.position.y = 0.006 * Math.sin(t * 1.7);
  }
}
const kraft = (map: THREE.Texture): THREE.MeshStandardMaterial => material(0xffffff, 0.95, { map });
