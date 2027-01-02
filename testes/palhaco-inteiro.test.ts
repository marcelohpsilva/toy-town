// O palhaço é caixa, mola e corpo separados: uma conta estragada num quadro não pode levar as luvas embora para sempre.
import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fazerCorpo } from '../src/bonecos/fantoche';
import { Palhaco } from '../src/bonecos/palhaco/modelo';

const bom = (p: Palhaco): void => { p.raiz.updateMatrixWorld(true); p.raiz.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true); }); };
const luvas = (p: Palhaco): THREE.Group[] => (p as unknown as { maos: { grupo: THREE.Group }[] }).maos.map((x) => x.grupo);
describe('o palhaço inteiro', () => {
  it('um quadro com número estragado não some com as mãos', () => {
    const p = new Palhaco(null); for (let i = 0; i < 20; i++) p.atualizar(1 / 60, { anim: 'solto', t: i / 60 });
    p.atualizar(1 / 60, { anim: 'solto', t: 1, ajuste: (x) => { x.m[0].x = NaN; x.p.alt = NaN; } });
    for (let i = 0; i < 40; i++) p.atualizar(1 / 60, { anim: 'solto', t: 2 + i / 60 });
    bom(p); for (const g of luvas(p)) { expect(g.visible).toBe(true); expect(g.position.y).toBeGreaterThan(0.5); }
  });
  it('na cidade ele se abaixa, mas nunca some na caixa', () => {
    const p = fazerCorpo('palhaco', null, true) as Palhaco;
    for (let i = 0; i < 60; i++) { p.atualizar(1 / 30, { anim: 'solto', t: i / 30, ajuste: (x) => { x.p.alt = 0.02; x.p.tampa = 0; } }); expect(p.escondido).toBe(false); for (const g of luvas(p)) expect(g.visible).toBe(true); }
  });
});
