import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Palhaco } from '../src/bonecos/palhaco/modelo';
import { DURACAO_ROBO, Robo, type AnimRobo } from '../src/bonecos/robo/modelo';
import { DURACAO_URSO, Urso, type AnimUrso } from '../src/bonecos/urso/modelo';
import { Turma } from '../src/cena/multidao';

const camera = new THREE.Vector3(0.4, 0.7, 2.4), outro = new THREE.Vector3(-0.8, 0.6, 0.3);
const inteiro = (raiz: THREE.Object3D, quando: string) => {
  raiz.updateMatrixWorld(true);
  raiz.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${quando}: ${o.name || o.type}`); });
};
const contar = (raiz: THREE.Object3D) => { let n = 0; raiz.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g && o.visible) n += (g.index?.count ?? g.getAttribute('position').count) / 3; }); return n; };

describe.each([['robô', Robo, DURACAO_ROBO], ['urso', Urso, DURACAO_URSO]] as const)('%s', (_, Tipo, duracoes) => {
  it.each([['completo', false], ['leve', true]])('mexe em todas as animações sem quebrar nenhuma peça (%s)', (_v, leve) => {
    const b = new Tipo(new THREE.Texture(), leve);
    for (const anim of Object.keys(duracoes)) {
      const fim = Math.min(20, (duracoes as Record<string, number>)[anim]);
      for (const vez of [0, 1]) {
        b.reiniciar();
        for (let t = 0; t <= fim; t += 1 / 30) { (b as Robo).atualizar(1 / 30, { anim: anim as AnimRobo & AnimUrso, t, vez, camera, outro }); if (Math.round(t * 30) % 4 === 0) inteiro(b.raiz, `${anim} em ${t.toFixed(2)} s`); }
      }
    }
  });
});

describe('multidão', () => {
  it('quarenta bonecos leves cabem em 350 mil triângulos', () => {
    const env = new THREE.Texture();
    expect(14 * contar(new Robo(env, true).raiz) + 13 * contar(new Urso(env, true).raiz) + 13 * contar(new Palhaco(env, true).raiz)).toBeLessThan(350_000);
  });
  it('desenha em lote só as peças visíveis de cada boneco', () => {
    const env = new THREE.Texture(), a = new Robo(env, true), b = new Robo(env, true), turma = new Turma(a.raiz, 2, () => true);
    turma.entrar(a.raiz, [0, 1, 1]); turma.entrar(b.raiz, [2, 1, 1]);
    for (const r of [a, b]) r.atualizar(1 / 30, { anim: 'parado', t: 1, camera });
    turma.atualizar();
    const total = () => turma.grupo.children.reduce((s, m) => s + (m as THREE.InstancedMesh).count, 0), antes = total();
    expect(antes).toBeGreaterThan(40);
    b.raiz.visible = false;
    turma.atualizar();
    expect(total() * 2).toBe(antes);
  });
});
