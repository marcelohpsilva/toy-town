import { describe, expect, it } from 'vitest';
import { TAXA } from '../src/som/dsp';
import { NOMES, fazer, receita, sortearVariacao } from '../src/som/receitas';

describe('sons', () => {
  it.concurrent.each(NOMES)('%s sai limpo e com variações diferentes', (nome) => {
    const r = receita(nome), marcas = new Set<string>();
    if (nome !== 'musica') expect(r.variacoes).toBeGreaterThanOrEqual(5);
    for (let v = 1; v <= r.variacoes; v++) {
      const y = fazer(nome, v);
      let pico = 0, soma = 0;
      for (const x of y) { if (!Number.isFinite(x)) throw new Error(`${nome} ${v} tem valor inválido`); pico = Math.max(pico, Math.abs(x)); soma += x; }
      expect(pico).toBeGreaterThan(0.01);
      expect(pico).toBeLessThanOrEqual(0.9);
      expect(Math.abs(soma / y.length)).toBeLessThan(0.02);
      // começa e termina perto do zero, senão estala
      expect(Math.abs(y[y.length - 1])).toBeLessThan(0.01);
      expect(y.length / TAXA).toBeLessThan(nome === 'musica' ? 20 : 5);
      // um ponto só pode cair num silêncio que todas têm
      marcas.add([0.1, 0.2, 0.33, 0.5, 0.7].map((k) => y[Math.floor(y.length * k)].toFixed(5)).join());
    }
    expect(marcas.size).toBe(r.variacoes);
  });
  it('nunca repete a mesma variação e guarda a rara para poucas vezes', () => {
    for (const nome of NOMES.filter((n) => receita(n).variacoes > 1)) {
      let antes = 0, raras = 0;
      for (let i = 0; i < 900; i++) { const v = sortearVariacao(nome, antes); expect(v).not.toBe(antes); expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(receita(nome).variacoes); if (v === receita(nome).variacoes) raras++; antes = v; }
      if (receita(nome).raro) expect(raras).toBeLessThan(160);
    }
  });
});
