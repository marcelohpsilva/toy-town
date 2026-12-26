import { describe, expect, it } from 'vitest';
import { receita, type NomeSom } from '../src/som/receitas';
import { sortearRodada } from '../src/telas/MesaDeSons';

describe('votação rápida', () => {
  it('traz dez sons sem voto, sem repetir e misturando os donos', () => {
    const votados = new Set<NomeSom>();
    for (let k = 0; k < 14; k++) {
      const r = sortearRodada((n) => votados.has(n));
      expect(r.length).toBe(10);
      expect(new Set(r).size).toBe(10);
      for (const n of r) { expect(votados.has(n)).toBe(false); expect(receita(n).oculto).toBeFalsy(); votados.add(n); }
      if (!k) expect(new Set(r.map((n) => receita(n).dono)).size).toBeGreaterThanOrEqual(6);
    }
  });
  it('acaba quando não falta mais nada', () => { expect(sortearRodada(() => true)).toEqual([]); });
});
