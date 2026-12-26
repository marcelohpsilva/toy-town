// O barraco: palitos de sorvete, uma carta de baralho de porta e um teto de lata que só não voa por causa da rodinha em cima.
import * as THREE from 'three';
import { sorteio } from '../../nucleo/matematica';
import { ACO, Cola, PANO, TINTA, encaixe } from '../../nucleo/pecas';
import { CORES_DE_CASA, DePedacos, type Pedaco } from './construcao';
import { LATA, PALITOS, botao, canudo, entre, fosforo, palito, rodinha, tampa } from './retalhos';

const W = 0.74, F = 0.46, T = 0.35, D = 0.54;
/** Altura da parede em cada profundidade: o teto cai para trás. */
const alto = (z: number): number => T + (F - T) * (z / D + 0.5);

/** Telha de lata: ondas, tinta da cor da porta descascando e ferrugem nas beiras. */
function telha(c: Cola, cor: string, l: number, a: number, m: THREE.Matrix4): Cola {
  const g = new THREE.BoxGeometry(l, 0.014, a, 40, 1, 6), p = g.getAttribute('position'), tom = new THREE.Color(), base = new THREE.Color(cor);
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.016 * Math.sin((p.getX(i) / l) * Math.PI * 18));
  g.computeVertexNormals();
  return c.por(g, (x, _y, z) => { const n = Math.sin(x * 13 + z * 5) + Math.sin(z * 17 - x * 7) * 0.8, beira = Math.max(Math.abs(x) / (l / 2), Math.abs(z) / (a / 2)); return beira > 0.93 || n > 1.25 ? '#b5683a' : n < -1.1 ? '#b9c4cd' : tom.copy(base).multiplyScalar(0.94 + 0.08 * Math.sin(x * 41)); }, m, [0.25, 0.5]);
}
function pedacos(nivel: number, cor: string): Pedaco[] {
  const R = sorteio(cor.length * 7 + parseInt(cor.slice(1, 3), 16)), sorte = <T,>(l: readonly T[]) => l[Math.floor(R() * l.length)], paredes = new Cola(), porta = new Cola(), teto = new Cola();
  paredes.por(new THREE.BoxGeometry(W + 0.1, 0.018, D + 0.12), '#c48f55', [0, 0.009, 0], PANO).por(new THREE.BoxGeometry(W - 0.06, T, 0.02), '#a9713a', [0, T / 2, -D / 2 + 0.03], PANO);
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const z = -D / 2 + 0.05 + (i * (D - 0.1)) / 5; palito(paredes, s * (W / 2 - 0.012), 0.01, z, alto(z) + 0.02 * R(), sorte(PALITOS), { ry: Math.PI / 2, rz: 0.05 * (R() - 0.5), larg: 0.094 }); }
  // na frente, um vão para a porta e outro para a janela
  for (let i = 0; i < 8; i++) { const x = -W / 2 + 0.048 + i * 0.0925; if (x > -0.26 && x < 0.02) continue; palito(paredes, x, 0.01, D / 2 - 0.012, F + 0.03 * R(), sorte(PALITOS), { rz: 0.06 * (R() - 0.5), larg: 0.094 }); }
  fosforo(paredes, [-0.32, F - 0.03, D / 2 + 0.016], [0.08, F - 0.012, D / 2 + 0.016], 0.015);
  // porta de carta de baralho: dois de copas, uma ponta já dobrou
  const ox = -0.12, coracao = (x: number, y: number, s: number, m: THREE.Matrix4) => { for (const k of [1, -1]) porta.por(new THREE.CircleGeometry(0.024 * s, 12), '#e3202c', m.clone().multiply(encaixe(x + 0.018 * k * s, y + 0.012 * s, 0)), PANO); const t = new THREE.Shape([[-0.041 * s, 0.004 * s], [0.041 * s, 0.004 * s], [0, -0.05 * s]].map(([a, b]) => new THREE.Vector2(a, b))); porta.por(new THREE.ShapeGeometry(t), '#e3202c', m.clone().multiply(encaixe(x, y, 0.0005)), PANO); };
  porta.por(new THREE.BoxGeometry(0.235, 0.36, 0.01), '#fffaf0', encaixe(ox, 0.19, D / 2 + 0.012, 0, 0, 0.03), [0, 0.5]);
  const carta = encaixe(ox, 0.19, D / 2 + 0.0185, 0, 0, 0.03); coracao(0, 0.085, 1.15, carta); coracao(0, -0.075, 1.15, carta);
  porta.por(new THREE.SphereGeometry(0.018, 10, 8), '#f6b73c', [ox + 0.09, 0.19, D / 2 + 0.03], ACO);
  botao(porta, '#ffcf3a', encaixe(0.21, 0.27, D / 2 + 0.002), 0.088); tampa(porta, cor, encaixe(ox, 0.004, D / 2 + 0.13, 0, 0.4, 0, 1.1, 0.5, 1.1));
  // teto
  const incl = Math.atan2(F - T, D), topo = (z: number) => alto(z) + 0.034;
  telha(teto, cor, W + 0.17, D + 0.2, encaixe(0, topo(0), 0.01, -incl, 0, 0.015));
  if (nivel < 3) rodinha(teto, '#ffc629', encaixe(0.19, topo(-0.06) + 0.012, -0.06, -incl, 0, 0), 0.115);
  teto.por(new THREE.CylinderGeometry(0.05, 0.05, 0.034, 6), '#b9c4cd', encaixe(-0.24, topo(0.12) + 0.03, 0.12, -incl, 0.4, 0), ACO).por(new THREE.CylinderGeometry(0.025, 0.025, 0.036, 12), '#3a4152', encaixe(-0.24, topo(0.12) + 0.031, 0.12, -incl, 0, 0), PANO);
  const l: Pedaco[] = [{ cola: paredes, cai: 0.36 }, { cola: porta, cai: 0.62, torto: { x: -0.03, y: -0.03, z: 0.05, rx: 0.1, rz: 0.12 } }, { cola: teto, cai: 0.9, torto: { x: 0.1, y: -0.05, z: 0.05, rz: -0.16, rx: 0.06 } }];
  if (nivel >= 2) {
    // chaminé de canudo, uma flor no dedal e um poste de fósforo com lâmpada de tampinha
    const c = new Cola(); canudo(c, [-0.25, topo(-0.12) - 0.04, -0.12], [-0.25, 0.72, -0.12], 0.034, ['#cfd8e1', '#aab6c2'], 5); canudo(c, [-0.25, 0.71, -0.12], [-0.13, 0.79, -0.12], 0.034, ['#cfd8e1', '#aab6c2'], 3);
    c.por(new THREE.CylinderGeometry(0.052, 0.04, 0.075, 14), '#cfd8e1', [0.36, 0.04, D / 2 + 0.1], ACO); palito(c, 0.36, 0.06, D / 2 + 0.1, 0.14, '#4c9a2e', { larg: 0.018, esp: 0.018 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.por(new THREE.SphereGeometry(0.024, 9, 7), '#ff6fae', [0.36 + Math.cos(a) * 0.034, 0.215 + Math.sin(a) * 0.034, D / 2 + 0.1], TINTA); } c.por(new THREE.SphereGeometry(0.02, 9, 7), '#ffd23c', [0.36, 0.215, D / 2 + 0.114], TINTA);
    fosforo(c, [-0.37, 0, D / 2 + 0.08], [-0.37, 0.42, D / 2 + 0.08], 0.012); c.por(new THREE.CylinderGeometry(0.02, 0.055, 0.04, 14, 1, true), '#2f9a35', [-0.37, 0.445, D / 2 + 0.08], LATA).por(new THREE.SphereGeometry(0.028, 12, 9), '#fff0a8', [-0.37, 0.425, D / 2 + 0.08], [0, 0.2]);
    l.push({ cola: c, cai: 1.12, torto: { rz: 0.12, y: -0.02 } });
  }
  if (nivel >= 3) {
    // puxadinho no segundo andar: caixa de fósforos, com antena de clipe e varal de meia
    const c = new Cola(), y = topo(-0.02) + 0.02, m = encaixe(0.13, y, -0.02, 0, -0.06, 0.02), pos = (a: number, b: number, d: number) => m.clone().multiply(encaixe(a, b, d));
    c.por(new THREE.BoxGeometry(0.42, 0.26, 0.32), '#ffc629', pos(0, 0.13, 0), PANO).por(new THREE.BoxGeometry(0.424, 0.055, 0.324), '#8a4b2a', pos(0, 0.03, 0), PANO).por(new THREE.BoxGeometry(0.425, 0.03, 0.325), '#e3202c', pos(0, 0.235, 0), PANO);
    botao(c, '#8fd8ff', pos(-0.09, 0.14, 0.162), 0.066); c.por(new THREE.BoxGeometry(0.11, 0.15, 0.008), cor, pos(0.1, 0.135, 0.163), PANO);
    // o segundo teto é um livro aberto
    for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.29, 0.022, 0.4), s > 0 ? '#2f62d9' : '#2858c4', pos(s * 0.12, 0.305, 0).multiply(encaixe(0, 0, 0, 0, 0, -s * 0.5)), PANO).por(new THREE.BoxGeometry(0.27, 0.014, 0.37), '#fff8e7', pos(s * 0.115, 0.29, 0).multiply(encaixe(0, 0, 0, 0, 0, -s * 0.5)), PANO);
    const a = new THREE.CatmullRomCurve3([[0.02, 0.36, -0.06], [0.02, 0.6, -0.06], [0.06, 0.64, -0.06], [0.1, 0.6, -0.06], [0.1, 0.46, -0.06], [0.07, 0.43, -0.06], [0.05, 0.46, -0.06], [0.05, 0.56, -0.06]].map(([p, q, r]) => new THREE.Vector3(p, q, r)));
    c.por(new THREE.TubeGeometry(a, 40, 0.009, 6), '#d7dfe8', pos(0, 0, 0), ACO);
    fosforo(c, [-0.36, topo(0) - 0.05, 0.02], [-0.36, 0.86, 0.02], 0.011); c.por(new THREE.CylinderGeometry(0.004, 0.004, 1, 5), '#fff4dd', entre([-0.36, 0.83, 0.02], [-0.07, 0.72, 0.02]), PANO);
    for (const [x, k] of [[-0.27, '#e3202c'], [-0.17, '#2f62d9']] as const) c.por(new THREE.BoxGeometry(0.062, 0.1, 0.02), k, encaixe(x, 0.735, 0.02, 0, 0, 0.1), PANO).por(new THREE.BoxGeometry(0.05, 0.036, 0.02), k, encaixe(x + 0.026, 0.688, 0.02, 0, 0, 0.1), PANO).por(new THREE.BoxGeometry(0.064, 0.022, 0.022), '#fff8e7', encaixe(x, 0.765, 0.02, 0, 0, 0.1), PANO);
    l.push({ cola: c, cai: 1.28, torto: { x: 0.08, y: -0.06, rz: -0.24 } });
  }
  return l;
}

export class Barraco extends DePedacos {
  constructor(nivel: number, cor: number, env: THREE.Texture | null) {
    const k = CORES_DE_CASA[cor % 6];
    super('barraco', nivel, `barraco${nivel}${k}`, env, () => pedacos(nivel, k));
    this.assinar();
  }
  chamine(em: THREE.Vector3): THREE.Vector3 { return this.corpo.localToWorld(this.nivel > 1 ? em.set(-0.1, 0.84, -0.12) : em.set(0.1, 0.58, -0.1)); }
}
