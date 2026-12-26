import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DURACAO_PALHACO, Palhaco, type AnimPalhaco } from '../src/bonecos/palhaco/modelo';

const ANIMS = (Object.keys(DURACAO_PALHACO) as AnimPalhaco[]).filter((a) => a !== 'solto');
const camera = new THREE.Vector3(0.4, 0.7, 2.4), outro = new THREE.Vector3(-0.8, 1.4, 0);

describe('palhaço de mola', () => {
  it.each([['completo', false], ['leve', true]])('mexe em todas as animações sem quebrar nenhuma peça (%s)', (_, leve) => {
    const p = new Palhaco(new THREE.Texture(), leve);
    for (const anim of ANIMS) {
      p.reiniciar();
      for (let t = 0; t <= DURACAO_PALHACO[anim] * 2; t += 1 / 30) {
        p.atualizar(1 / 30, { anim, t, camera, outro: anim === 'encontro' ? outro : null });
        p.raiz.updateMatrixWorld(true);
        p.raiz.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${anim} em ${t.toFixed(2)} s: ${o.name || o.type}`); });
      }
    }
  });
  it('aguenta um quadro muito lento sem a mola disparar', () => {
    const p = new Palhaco(new THREE.Texture());
    for (let i = 0; i < 40; i++) { p.cutucar('corpo'); p.atualizar(i % 7 ? 0.016 : 0.05, { anim: 'parado', t: i * 0.05, camera }); }
    const caixa = new THREE.Box3().setFromObject(p.raiz);
    expect(caixa.max.y).toBeLessThan(2.2);
    expect(caixa.min.y).toBeGreaterThan(-0.3);
  });
});
