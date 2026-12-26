// Dar corda no palhaço, vinte vezes seguidas e parando no meio: as pernas não podem virar do avesso, entrar na caixa nem afundar no chão.
import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DURACAO_PALHACO, Palhaco, type AnimPalhaco } from '../src/bonecos/palhaco/modelo';
import { Caminhada, Rota, andarPalhaco } from '../src/cena/cidade/andar';
import { Corda } from '../src/cena/cenas/consertos/corda';
import type { Mundo } from '../src/cena/mundo';

const dentro = (b: Palhaco) => b as unknown as { meias: THREE.Mesh[]; sapatos: THREE.Group[] };
const A = new THREE.Vector3(), C = new THREE.Vector3(), inv = new THREE.Matrix4();
/** Devolve o primeiro problema que encontrar nas duas pernas. */
function perna(b: Palhaco): string | null {
  const { meias, sapatos } = dentro(b);
  for (const i of [0, 1]) {
    const m = meias[i], sp = sapatos[i];
    sp.updateMatrix();
    // a meia tem forma fixa: só vira e estica inteira
    const l = m.scale.y, d = A.set(0, 1, 0).applyQuaternion(m.quaternion); if (!(l > 0.02)) return `meia ${i} sem comprimento`; if (l > 0.5) return `meia ${i} esticada: ${l.toFixed(2)}`; if (d.y < 0.35) return `meia ${i} deitada`;
    for (const [x, y] of [[-0.12, 0], [0.54, 0]]) { const h = C.set(x, y, 0).applyMatrix4(sp.matrix).y; if (h < -0.012) return `sapato ${i} afundou ${h.toFixed(3)}`; }
    // o peito do pé contra o fundo da caixa, no lugar em que ele está
    C.set(0.17, 0.215, 0).applyMatrix4(sp.matrix).applyMatrix4(inv.copy(b.caixa.matrix).invert());
    if (Math.abs(C.x) < 0.48 && C.y > 0.125) return `sapato ${i} dentro da caixa ${C.y.toFixed(3)}`;
  }
  return null;
}
function montar() {
  const palhaco = new Palhaco(null), v = new THREE.Vector3(), n = new THREE.Vector3(), nada = () => {};
  const m = {
    palhaco, dizer: nada, sortear: <T,>(l: readonly T[]) => l[0], palco: { camera: new THREE.PerspectiveCamera(), enquadrar: nada, tremer: nada }, quintal: { animar: nada },
    // o dedo chega como ângulo em volta da manivela, e a lente devolve um raio que passa bem ali
    raio: (a: number) => { palhaco.raiz.updateMatrixWorld(); const c = palhaco.caixa; v.set(0.02 - 0.3 * Math.sin(a), 0.5 - 0.3 * Math.cos(a), 0.692); c.localToWorld(v); n.set(0, 0, 1).transformDirection(c.matrixWorld); return { ray: new THREE.Ray(v.clone().add(n), n.clone().negate()) }; },
  };
  const g = new Corda(m as unknown as Mundo); g.entrar();
  return { palhaco, g };
}

describe('pernas do palhaço', () => {
  it('vinte cordas seguidas, com paradas, tranco para trás e saída no meio', () => {
    const { palhaco, g } = montar(); let s = 7, t = 0, a = 0, saltos = 0; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647, dt = 1 / 60;
    for (let vez = 0; vez < 20; vez++) {
      let vel = 0, muda = 0, fora = false; g.pronto = false;
      const fim = t + 11;
      while (t < fim) {
        if (t >= muda) { const antes = vel; vel = sorte() < 0.3 ? 0 : sorte() < 0.12 ? -9 : 5 + 24 * sorte(); muda = t + 0.2 + 1.6 * sorte(); if (vel && !antes) g.pegar(a, 0); if (!vel && antes) g.soltar(); }
        if (vel) { a += vel * dt; g.arrastar(a, 0); }
        g.avancar(dt, (t += dt)); if (g.pronto && !fora) { fora = true; saltos++; }
        const ruim = perna(palhaco); if (ruim) throw new Error(`corda ${vez + 1}, ${t.toFixed(2)} s: ${ruim}`);
      }
      // metade das vezes o jogador sai com o palhaço pela metade e volta
      if (vez % 2) { g.sair(); g.entrar(); }
    }
    expect(saltos).toBeGreaterThan(12);
  });
  it('girando no ritmo de um dedo, os pés nunca tremem, nem com quadros lentos', () => {
    for (const dt of [1 / 60, 1 / 30, 1 / 20]) for (const vel of [6, 12, 20, 30]) {
      const { palhaco, g } = montar(), { sapatos } = dentro(palhaco); let a = 0, t = 0, muda = 0, antes = 0, sinal = 0; g.pegar(0, 0);
      const fim = 2.4; let n = 0;
      while (t < fim && !g.pronto) { a += vel * dt; g.arrastar(a, 0); g.avancar(dt, (t += dt)); const z = sapatos[0].rotation.z, d = z - antes; expect(Math.abs(d), `tranco com ${vel} rad/s`).toBeLessThan(0.12); const s = Math.abs(d) > 0.02 ? Math.sign(d) : 0; if (s && s !== sinal) { if (sinal) muda++; sinal = s; } antes = z; n++; }
      // no máximo sobe e desce uma vez por volta da manivela
      expect(muda, `${vel} rad/s a ${Math.round(1 / dt)} quadros`).toBeLessThanOrEqual(Math.ceil((2 * a) / (Math.PI * 2)) + 1); expect(n).toBeGreaterThan(10);
    }
  });
  it('todas as animações dele, uma emendada na outra', () => {
    const b = new Palhaco(null), l = Object.keys(DURACAO_PALHACO) as AnimPalhaco[]; let k = 0;
    for (const de of l) for (const para of l) {
      for (const anim of [de, para]) { const dura = Math.min(DURACAO_PALHACO[anim], 8), t0 = (k++ * 0.37 * dura) % dura; for (let i = 0; i < 30; i++) { b.atualizar(1 / 30, { anim, t: t0 + i / 30 }); const r = perna(b); if (r) throw new Error(`${de} → ${para}: ${r}`); } }
    }
  });
  it('andando pela cidade', () => {
    const b = new Palhaco(null), c = new Caminhada(new Rota([{ x: 0, z: 0 }, { x: 1, z: 0 }]), 'palhaco', 0.25);
    while (!c.chegou) { c.avancar(1 / 60); b.atualizar(1 / 60, { anim: 'solto', t: 0, ajuste: (x) => andarPalhaco(x, c.passo) }); expect(perna(b)).toBeNull(); }
  });
});
