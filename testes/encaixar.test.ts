// O último gesto da fabricação: cada brinquedo desmontado na bancada é ele mesmo, e fica inteiro quando as três peças entram.
import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Figura } from '../src/bonecos/novos/figura';
import type { TipoNovo } from '../src/bonecos/novos/partes';
import { Robo } from '../src/bonecos/robo/modelo';
import { Encaixar } from '../src/cena/cenas/consertos/encaixar';
import type { Mundo } from '../src/cena/mundo';
import { BRINQUEDOS, TIPOS, type Tipo } from '../src/regras/conteudo';
import { RECEITAS } from '../src/som/receitas';

const ESCALA = 600, desmonta = TIPOS.filter((t) => BRINQUEDOS[t].estragos.includes('desmontado'));
interface Dentro { pecas: { cabeca: boolean; lugar: unknown; p: THREE.Vector3; q: THREE.Vector3 }[]; ponto(b: number, em: THREE.Vector3): THREE.Vector3; cabeca: THREE.Object3D; fase: string }
function montar(tipo: Tipo) {
  const nada = () => {}, corpos = new Map<Tipo, Robo | Figura>(), camera = new THREE.PerspectiveCamera(); camera.position.set(0, 0.6, 3); camera.lookAt(0, 0.6, 0); camera.updateMatrixWorld();
  const m = {
    corpo: (t: Tipo) => { if (!corpos.has(t)) corpos.set(t, t === 'robo' ? new Robo(null) : new Figura(t as TipoNovo, null)); return corpos.get(t)!; },
    dizer: (n: string) => { expect(n in RECEITAS, n).toBe(true); }, sortear: <T>(l: readonly T[]) => l[0], sopros: { soltar: nada }, palco: { camera, tremer: nada }, quintal: { animar: nada },
    naTela: (p: THREE.Vector3) => [p.x * ESCALA, -p.y * ESCALA], raio: (x: number, y: number) => ({ ray: new THREE.Ray(new THREE.Vector3(x / ESCALA, -y / ESCALA, 5), new THREE.Vector3(0, 0, -1)) }),
  };
  const g = new Encaixar(m as unknown as Mundo), d = g as unknown as Dentro; g.tipo = tipo; g.repete = false; g.entrar(); let t = 0; const roda = (s: number) => { for (let i = 0; i < s * 30; i++) g.avancar(1 / 30, (t += 1 / 30)); }; roda(1.5);
  const leva = (k: number, b: number) => { const o = d.pecas[k], v = new THREE.Vector3(), [x, y] = m.naTela(o.cabeca ? d.cabeca.localToWorld(v.set(0, 0.28, 0)) : v.copy(o.p).lerp(o.q, 0.5)); g.pegar(x, y); const [bx, by] = m.naTela(d.ponto(b, v)); g.arrastar(bx, by + 26); roda(0.4); g.soltar(bx, by + 26); roda(0.2); };
  return { g, d, roda, leva, corpos };
}
describe('encaixar', () => {
  it('serve para o robô e para os sete novos', () => { expect([...desmonta].sort()).toEqual(['articulado', 'boneca', 'carrinho', 'dinossauro', 'massinha', 'mecanico', 'robo', 'soldado']); });
  it.each(desmonta)('%s: as três peças entram e ele comemora inteiro', (t) => {
    const { g, d, roda, leva, corpos } = montar(t); expect([...corpos.keys()]).toEqual([t]);
    for (const k of [0, 1, 2]) leva(k, k);
    expect(d.pecas.map((o) => o.lugar)).toEqual([0, 1, 2]); roda(7); expect(g.pronto).toBe(true);
    const b = corpos.get(t)!; expect(b.solta.cabeca).toBeNull(); expect(b.solta.bracos).toEqual([null, null]); b.raiz.updateMatrixWorld(true); b.raiz.traverse((o: THREE.Object3D) => { expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true); });
  });
  it.each(desmonta)('%s: peça trocada é piada, e no fim ela salta fora sozinha', (t) => {
    const { g, d, roda, leva } = montar(t); leva(1, 0); leva(0, 1); leva(2, 2); expect(d.fase).toBe('testa'); roda(4);
    expect(d.fase).toBe('montando'); expect(d.pecas[0].lugar).toBe('chao'); leva(0, 0); leva(1, 1); if (d.pecas[1].lugar === 'chao') leva(1, 2); roda(7); expect(g.pronto).toBe(true);
  });
});
