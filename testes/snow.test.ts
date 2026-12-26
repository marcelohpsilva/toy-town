import './tela-falsa';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { gerarSnow } from '../src/bonecos/snow/gerador';
import { Snow, DURACAO_SNOW, type AnimSnow } from '../src/bonecos/snow/modelo';

const completa = gerarSnow(0);
const triangulos = (m: ReturnType<typeof gerarSnow>) => Object.values(m).reduce((s, p) => s + p.idx.length / 3, 0);

describe('Snow', () => {
  it('tem exatamente a forma e as cores aprovadas', () => {
    // Tirado do arquivo aprovado. Se este teste falhar, a Snow mudou: desfaça, não atualize o número.
    const h = createHash('sha256');
    for (const nome of Object.keys(completa).sort() as (keyof typeof completa)[]) {
      const { pos, cor, idx } = completa[nome];
      h.update(Int32Array.from(pos, (v) => Math.round(v * 1e4))).update(Int32Array.from(cor, (v) => Math.round(v * 1e3))).update(Uint32Array.from(idx));
    }
    expect(h.digest('hex').slice(0, 16)).toBe('ca2bd86d600cd7bb');
  });
  it('tem uma versão leve com no máximo um terço dos triângulos', () => {
    expect(triangulos(gerarSnow(1)) * 3).toBeLessThanOrEqual(triangulos(completa) * 1.001);
  });
  it('mexe em todas as animações sem quebrar nenhuma peça', () => {
    const b = new Snow(completa);
    for (const anim of Object.keys(DURACAO_SNOW) as AnimSnow[]) {
      for (let t = 0; t <= DURACAO_SNOW[anim] + 0.5; t += 1 / 30) {
        b.atualizar(1 / 30, { anim, t });
        b.raiz.updateMatrixWorld(true);
        b.raiz.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${anim} em ${t.toFixed(2)} s: ${o.name || o.type}`); });
      }
    }
  });
});
