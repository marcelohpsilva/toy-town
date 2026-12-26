// A oficina: uma caixa de papelão aberta de lado, com as ferramentas penduradas em clipes. O que ainda não foi comprado aparece riscado a giz, com o preço.
import * as THREE from 'three';
import { TAU, sorteio } from '../../nucleo/matematica';
import { arco, giz, mapear, papelao } from '../../nucleo/papelao';
import { ACO, Cola, encaixe, grupo, malha, material, verniz } from '../../nucleo/pecas';
import type { FerramentaId } from '../../regras/conteudo';
import { FERRAMENTAS } from '../../regras/precos';
import { escritaDeGiz } from '../cidade/maquete';
import { pecinha } from '../cidade/pecinhas';
import { cabo, cerdas, chaveDeFenda, esponja, linhaEAgulha, martelinho, potinhos } from './ferramentas';

const L = 2.3, A = 1.5, P = 1.72, FUNDO = -0.8, ESP = 0.03, PX = 430;
/** Onde a grama não pode nascer. */
export const semGrama = (x: number, z: number): boolean => Math.abs(x) < L / 2 + 0.5 && z > FUNDO - 0.35 && z < P + FUNDO + 0.12;
/** Lugar de cada ferramenta: o prego, o tamanho na parede e como ela pende. */
const PREGO: Partial<Record<FerramentaId, { x: number; y: number; k: number }>> = { agulha: { x: -0.43, y: 1.0, k: 0.72 }, esponja: { x: -0.43, y: 0.68, k: 0.72 }, martelo: { x: 0.43, y: 1.0, k: 0.5 }, chave: { x: 0.43, y: 0.63, k: 0.62 } };
const MESINHA = { x: -0.5, z: -0.52 };
type Ctx = CanvasRenderingContext2D;

function parede(x: Ctx, falta: readonly FerramentaId[]): void {
  const R = sorteio(41), X = (v: number) => (v + L / 2) * PX, Y = (v: number) => (A - v) * PX, creme = '#fff8e7';
  escritaDeGiz(x, 'OFICINA', X(0), Y(1.115), 62, 520, ['#d7263d', '#2f62d9', '#fff8e7', '#7a3fc6', '#ffcb2e', '#2f9a35'], 8);
  // rabiscos de quem projetou tudo isto
  for (const [cx, cy, r, cor] of [[-0.16, 0.86, 0.07, '#2f62d9'], [0.17, 0.72, 0.09, creme], [-0.84, 0.75, 0.12, '#2f9a35'], [0.86, 0.95, 0.14, creme]] as const) {
    giz(x, cor, 5, arco(X(cx), Y(cy), r * PX * 0.62, 0, TAU, 20), R); giz(x, cor, 4, arco(X(cx), Y(cy), r * PX * 0.22, 0, TAU, 10), R);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; giz(x, cor, 6, [[X(cx) + Math.cos(a) * r * PX * 0.64, Y(cy) + Math.sin(a) * r * PX * 0.64], [X(cx) + Math.cos(a) * r * PX * 0.9, Y(cy) + Math.sin(a) * r * PX * 0.9]], R); }
  }
  // régua de altura: ninguém aqui cresce, mas todos conferem
  giz(x, creme, 6, [[X(-0.72), Y(0.03)], [X(-0.72), Y(1.2)]], R); for (let i = 1; i <= 11; i++) giz(x, creme, 5, [[X(-0.72), Y(i * 0.1)], [X(i % 5 ? -0.69 : -0.655), Y(i * 0.1)]], R);
  // parafuso com seta: “para dentro”
  giz(x, '#d7263d', 6, [[X(0.7), Y(0.55)], [X(0.7), Y(0.32)], [X(0.67), Y(0.37)]], R); giz(x, '#d7263d', 6, [[X(0.7), Y(0.32)], [X(0.73), Y(0.37)]], R); giz(x, creme, 7, arco(X(0.7), Y(0.25), 16, 0, TAU, 14), R); giz(x, creme, 5, [[X(0.7) - 9, Y(0.25)], [X(0.7) + 9, Y(0.25)]], R);
  const conta = (n: number, cx: number, cy: number) => { x.fillStyle = '#2f7de1'; x.beginPath(); x.arc(X(cx) - 34, Y(cy), 12, 0, TAU); x.fill(); giz(x, creme, 4, arco(X(cx) - 34, Y(cy), 6, 0.4, 2.4, 6), R); escritaDeGiz(x, String(n), X(cx) + 14, Y(cy), 36, 70, ['#d7263d'], n); };
  if (falta.includes('martelo')) { const { x: a, y: b } = PREGO.martelo!; giz(x, creme, 6, [[X(a - 0.065), Y(b)], [X(a + 0.065), Y(b)], [X(a + 0.065), Y(b - 0.085)], [X(a - 0.065), Y(b - 0.085)], [X(a - 0.065), Y(b)]], R); giz(x, creme, 6, [[X(a - 0.012), Y(b - 0.09)], [X(a - 0.016), Y(b - 0.24)], [X(a + 0.016), Y(b - 0.24)], [X(a + 0.012), Y(b - 0.09)]], R); conta(FERRAMENTAS.martelo, a, b - 0.3); }
  if (falta.includes('tintas')) { for (const [dx, dy, cor] of [[-0.055, 0, '#2f7de1'], [0.055, 0, '#d7263d'], [0, 0.1, '#ffcb2e']] as const) { const a = MESINHA.x + 0.075 + dx, b = 0.25 + dy; giz(x, cor, 6, [[X(a - 0.045), Y(b)], [X(a - 0.05), Y(b + 0.085)], [X(a + 0.05), Y(b + 0.085)], [X(a + 0.045), Y(b)], [X(a - 0.045), Y(b)]], R); } conta(FERRAMENTAS.tintas, MESINHA.x + 0.075, 0.18); }
}
function chao(x: Ctx, w: number, h: number): void {
  const R = sorteio(28), cx = w / 2, cz = (0 - FUNDO) * PX;
  // alvo onde o paciente fica, com setas de “gire aqui”
  giz(x, '#fff8e7', 9, arco(cx, cz, 0.37 * PX, 0, TAU, 40), R); giz(x, '#ffcb2e', 6, arco(cx, cz, 0.325 * PX, 0, TAU, 36), R);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = 0.37 * PX, s = i % 6 ? 1.08 : 1.17; giz(x, '#fff8e7', i % 6 ? 4 : 8, [[cx + Math.cos(a) * r * 1.03, cz + Math.sin(a) * r * 1.03], [cx + Math.cos(a) * r * s, cz + Math.sin(a) * r * s]], R); }
  // manchas de trabalho
  for (const [a, b, r, cor] of [[0.72, 0.5, 30, 'rgba(47,125,225,.5)'], [0.79, 0.56, 13, 'rgba(47,125,225,.5)'], [0.2, 0.72, 24, 'rgba(227,32,44,.42)'], [0.24, 0.66, 9, 'rgba(227,32,44,.42)'], [0.3, 0.2, 34, 'rgba(70,44,20,.28)']] as const) { x.fillStyle = cor; x.beginPath(); for (let i = 0; i <= 14; i++) { const g = (i / 14) * TAU, q = r * (0.8 + 0.35 * R()); x.lineTo(a * w + Math.cos(g) * q, b * h + Math.sin(g) * q); } x.fill(); }
}

interface Pendurada { g: THREE.Group; t: number; forca: number; some: number }
export class Bancada {
  readonly raiz = grupo();
  private pecas = new Map<FerramentaId, Pendurada>();
  private fundo: THREE.MeshStandardMaterial;
  private falta = '-';
  private soltas: { m: THREE.Mesh; t: number }[] = [];
  private mesinha: THREE.Group;

  constructor(env: THREE.Texture | null) {
    const G = this.raiz, borda = material('#b27f47', 1), kraft = (map: THREE.Texture | null) => material(0xffffff, 0.95, { map }), v = verniz(env);
    const chapa = (pontos: [number, number][], l: number, a: number, m: THREE.Material) => { const g = new THREE.Mesh(mapear(new THREE.ExtrudeGeometry(new THREE.Shape(pontos.map(([p, q]) => new THREE.Vector2(p, q))), { depth: ESP, bevelEnabled: false }), l, a, 0), [m, borda]); g.castShadow = g.receiveShadow = true; g.userData.parte = 'papelao'; return g; };
    const piso = malha(new THREE.PlaneGeometry(L, P), kraft(papelao(L, P, chao, 6, PX)), 0, 0.004, FUNDO + P / 2); piso.rotation.x = -Math.PI / 2; piso.castShadow = false; piso.userData.parte = 'papelao';
    this.fundo = kraft(null);
    const atras = chapa([[0, 0], [L, 0], [L, A], [0, A]], L, A, this.fundo); atras.position.set(-L / 2, 0, FUNDO - ESP); atras.rotation.x = -0.035;
    G.add(piso, atras);
    // lados abertos para fora, cortados na diagonal
    for (const s of [1, -1]) { const c = 1.28, m = chapa([[0, 0], [c, 0], [c, 0.42], [0, A]], c, A, kraft(papelao(c, A, undefined, 60 + s, 150))); m.position.set((s * L) / 2, 0, FUNDO); m.rotation.y = s > 0 ? -1.27 : -Math.PI + 1.27; G.add(m); }
    // aba da frente, caída na grama
    const aba = chapa([[0, 0], [L - 0.1, 0], [L - 0.2, 0.42], [0.1, 0.42]], L, 0.42, kraft(papelao(L, 0.42, undefined, 71, 150))); aba.position.set(-L / 2 + 0.05, 0.002, FUNDO + P); aba.rotation.x = Math.PI / 2 - 0.02; G.add(aba);
    // carretel que serve de mesinha
    const c = new Cola(); for (const y of [0.012, 0.188]) c.por(new THREE.CylinderGeometry(0.15, 0.15, 0.024, 26), '#e0b078', [0, y, 0], [0, 0.6]); c.por(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 22), '#2f9a35', [0, 0.1, 0], [0, 0.95]); for (let i = 0; i < 8; i++) c.por(new THREE.TorusGeometry(0.095, 0.0105, 5, 24), i % 2 ? '#2f9a35' : '#257f2b', encaixe(0, 0.034 + i * 0.0189, 0, Math.PI / 2, 0.05), [0, 0.95]);
    this.mesinha = grupo(MESINHA.x, 0.004, MESINHA.z, malha(c.geometria(), v)); G.add(this.mesinha);
    // clipes na parede
    const clipes = new Cola();
    for (const { x, y } of Object.values(PREGO)) clipes.por(new THREE.TorusGeometry(0.021, 0.0055, 6, 16), '#cfd8e1', encaixe(x, y + 0.012, FUNDO + 0.03), ACO).por(new THREE.CylinderGeometry(0.0055, 0.0055, 0.04, 6), '#cfd8e1', encaixe(x, y + 0.032, FUNDO + 0.012, Math.PI / 2), ACO);
    const cl = malha(clipes.geometria(), v); cl.raycast = () => {}; G.add(cl);
    this.pendurar(v);
    // miudezas pelo chão, só do lado em que nenhuma ferramenta descansa
    for (const [f, cor, x, z, g, k] of [['botao', '#ff6fae', -0.62, 0.2, 0.4, 0.8], ['engrenagem', '#cfd8e1', -0.72, -0.12, 1.2, 0.9], ['clipe', '#2f7de1', 0.62, -0.42, 2.1, 0.9], ['tampinha', '#d7263d', 0.72, -0.2, 0, 0.8], ['roda', '#ffc629', -0.53, 0.68, 0.8, 0.7], ['mola', '#cfd8e1', 0.56, 0.7, 2.6, 0.65]] as const) { const m = malha(pecinha(f, cor), v, x, 0.006, z); m.rotation.y = g; m.scale.setScalar(k); m.userData.solta = this.soltas.length; this.soltas.push({ m, t: 9 }); G.add(m); }
    G.visible = false;
  }
  private pendurar(v: THREE.Material): void {
    const por = (f: FerramentaId, ...filhos: THREE.Object3D[]) => { const g = grupo(0, 0, 0, ...filhos); g.traverse((o) => { o.userData.ferramenta = f; }); this.pecas.set(f, { g, t: 9, forca: 0, some: 1 }); return g; }, barbante = (de: number, ate: number) => malha(new THREE.CylinderGeometry(0.0045, 0.0045, de - ate, 5).translate(0, (de + ate) / 2, 0), material('#efe1c0', 0.9));
    for (const [f, peca] of [['agulha', () => { const m = malha(linhaEAgulha(), v, 0, -0.27, 0.06); return [m, barbante(0, -0.06)]; }], ['esponja', () => { const m = malha(esponja(), v, 0, -0.17, 0.012); m.rotation.set(Math.PI / 2, 0, 0.12); return [m, barbante(0, -0.09)]; }], ['martelo', () => { const m = malha(martelinho(), v, 0, -0.11, 0.07); return [m, barbante(0, -0.03)]; }], ['chave', () => { const m = malha(chaveDeFenda(), v, 0, -0.45, 0.05); return [m, barbante(0, -0.04)]; }]] as const) {
      const p = PREGO[f]!, g = por(f, ...peca()); g.position.set(p.x, p.y, FUNDO + 0.035); g.scale.setScalar(p.k); this.raiz.add(g);
    }
    const pincel = grupo(0.115, 0.03, 0.03, malha(cabo(), v), malha(cerdas(), material('#43b649', 0.35))); pincel.rotation.set(0.15, 0, -0.5); pincel.scale.setScalar(0.62);
    const t = por('tintas', malha(potinhos(), v), pincel); t.position.y = 0.2; t.scale.setScalar(0.88); t.rotation.y = 0.25; this.mesinha.add(t);
  }
  /** Põe na parede o que já é do jogador e risca o resto. */
  equipar(tem: readonly FerramentaId[]): void {
    const falta = (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !tem.includes(f));
    for (const [f, p] of this.pecas) p.g.visible = tem.includes(f);
    if (falta.join() === this.falta) return;
    this.falta = falta.join();
    this.fundo.map?.dispose();
    this.fundo.map = papelao(L, A, (x) => parede(x, falta), 19, PX); this.fundo.needsUpdate = true;
  }
  private naMao: FerramentaId | null = null;
  /** A ferramenta em uso sai do prego. */
  usar(f: FerramentaId | null): void { if (this.naMao && this.naMao !== f) this.balancar(this.naMao, 0.6); this.naMao = f; }
  balancar(f: FerramentaId, forca = 1): void { const p = this.pecas.get(f); if (p) { p.t = 0; p.forca = forca; } }
  /** Que ferramenta está riscada a giz naquele ponto da parede, se houver. */
  riscada(p: THREE.Vector3): FerramentaId | null { if (p.z > FUNDO + 0.15) return null; const l = this.falta.split(','); return l.includes('martelo') && Math.hypot(p.x - 0.43, p.y - 0.85) < 0.24 ? 'martelo' : l.includes('tintas') && Math.hypot(p.x + 0.43, p.y - 0.27) < 0.24 ? 'tintas' : null; }
  pular(i: number): void { const s = this.soltas[i]; if (s) s.t = 0; }

  avancar(dt: number, t: number): void {
    for (const [f, p] of this.pecas) {
      p.t += dt; p.some += ((f === this.naMao ? 0.001 : 1) - p.some) * (1 - Math.exp(-14 * dt));
      const k = PREGO[f]?.k ?? 0.88; p.g.scale.setScalar(k * p.some);
      const b = p.forca * Math.exp(-p.t * 2.2) * Math.sin(p.t * 9);
      if (f === 'tintas') { p.g.rotation.z = 0.1 * b; p.g.position.y = 0.2 + 0.05 * p.forca * Math.exp(-p.t * 5) * Math.abs(Math.sin(p.t * 9)); } else { p.g.rotation.z = 0.5 * b + 0.012 * Math.sin(t * 1.1 + p.g.position.x * 5); p.g.rotation.x = -0.05 * Math.abs(b); }
    }
    for (const s of this.soltas) { if (s.t > 2) continue; s.t += dt; const u = s.t / 0.42; s.m.position.y = 0.006 + (u < 1 ? 0.16 * Math.sin(u * Math.PI) : u < 1.5 ? 0.04 * Math.sin((u - 1) * 2 * Math.PI) : 0); s.m.rotation.x = u < 1 ? u * TAU : 0; if (u < 1.5) s.m.rotation.y += 3 * dt; }
  }
}
