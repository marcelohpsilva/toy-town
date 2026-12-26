// O parafuso do palhaço: fica preso de primeira, sempre, por mais que o dedo exagere, volte ou desista no meio.
import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Palhaco } from '../src/bonecos/palhaco/modelo';
import { Parafusar } from '../src/cena/cenas/consertos/parafusar';
import type { Mundo } from '../src/cena/mundo';

function montar() {
  const nada = () => {}, palhaco = new Palhaco(null), sons: string[] = [];
  const m = { palhaco, reflexo: null, dizer: (n: string) => { sons.push(n); }, sortear: <T>(l: readonly T[]) => l[0], naTela: () => [0, 0], vidro: { por: nada, atras: () => [0, 0] }, sopros: { soltar: nada }, palco: { camera: new THREE.PerspectiveCamera(), tremer: nada, enquadrar: nada }, quintal: { cena: new THREE.Scene(), animar: nada } };
  const g = new Parafusar(m as unknown as Mundo); g.entrar(); let t = 0, a = 0;
  const gira = (voltas: number) => { g.pegar(60, 0); a = 0; const n = Math.ceil(Math.abs(voltas) * 24), d = (voltas * Math.PI * 2) / n; for (let i = 0; i < n; i++) { a += d; g.arrastar(60 * Math.cos(a), 60 * Math.sin(a)); g.avancar(1 / 30, (t += 1 / 30)); } g.soltar(); };
  return { g, gira, espera: (s: number) => { for (let i = 0; i < s * 30; i++) g.avancar(1 / 30, (t += 1 / 30)); }, sons };
}
describe('parafuso do palhaço', () => {
  it('três voltas bastam, e nem voltas demais nem para trás o soltam', () => {
    for (const depois of [4, -6, 12]) { const { g, gira, espera } = montar(); gira(3.2); expect(g.pronto).toBe(true); gira(depois); espera(3); expect(g.pronto).toBe(true); }
  });
  it('quem para no meio encontra o parafuso onde deixou', () => { const { g, gira, espera } = montar(); gira(1.6); espera(20); expect(g.pronto).toBe(false); gira(-3); gira(1.6); expect(g.pronto).toBe(true); });
});
