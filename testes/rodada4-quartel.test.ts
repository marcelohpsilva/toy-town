// Rodada 4, quartel: um posto por caixa, dois soldados em cada um, e quem aparece quando a Snow vem.
import { describe, expect, it } from 'vitest';
import { sucata, type Cidade } from '../src/regras/cidade';
import { criarBoneco } from '../src/regras/oficina';
import { HORA, QUARTEL } from '../src/regras/precos';
import { alistar, cabeSoldado, daGuarda, erguerPosto, lotacao, mandar, semPosto } from '../src/regras/quartel';
import { assentar } from '../src/regras/mudanca-5';
import { passarQuintal } from '../src/regras/quintal';
import { planejar } from '../src/regras/snow';
import { papelaoCheio } from './ajuda';

const base = (soldados = 0): Cidade => { const c = papelaoCheio(); c.tropa = []; c.postos = []; c.snow.visitas = 2; c.escudo = 0; for (let i = 0; i < soldados; i++) alistar(c, criarBoneco(c, 'soldado')); return c; };
describe('postos', () => {
  it('cabem dois soldados por caixa aberta, seja qual for o nível do quartel', () => { const c = base(); expect(lotacao(c)).toBe(2 * Object.keys(c.areas).length); while (cabeSoldado(c)) alistar(c, criarBoneco(c, 'soldado')); expect(c.tropa).toHaveLength(lotacao(c)); });
  it('erguer custa 20 de sucata, uma vez por caixa, e quem sobrava no quartel já vai', () => { const c = base(3), n = sucata(c); expect(semPosto(c)).toHaveLength(3); expect(erguerPosto(c, 'sapato')).toBe(true); expect(sucata(c)).toBe(n - QUARTEL.posto); expect(daGuarda(c, 'sapato')).toHaveLength(2); expect(erguerPosto(c, 'sapato')).toBe(false); expect(erguerPosto(c, 'pizza')).toBe(false); });
  it('soldado novo vai para o posto mais vazio; mandar escolhe, e no terceiro não cabe', () => {
    const c = base(); erguerPosto(c, 'encomenda'); erguerPosto(c, 'sapato'); const l = [0, 1, 2].map(() => alistar(c, criarBoneco(c, 'soldado'))); expect(l.map((s) => s.posto)).toEqual(['encomenda', 'sapato', 'encomenda']);
    expect(mandar(c, l[1].id, 'encomenda')).toBe(false); expect(mandar(c, l[0].id, 'sapato')).toBe(true); expect(daGuarda(c, 'sapato')).toHaveLength(2); expect(mandar(c, l[0].id, 'cereal')).toBe(false);
  });
  it('com guarda, a brincadeira começa na hora; sem guarda, ela apronta uma e os mais perto vêm correndo', () => {
    const c = base(2); c.escudo = c.relogio + HORA; erguerPosto(c, 'encomenda'); c.aberta = 'encomenda'; expect(planejar(c)).toMatchObject({ artes: [], correndo: false, alvo: null }); expect(planejar(c).tiros[0].errado).toBe(false);
    c.aberta = 'cereal'; const v = planejar(c); expect(v).toMatchObject({ correndo: true, alvo: null, maosVazias: [] }); expect(v.artes).toHaveLength(1); expect(v.tiros).toHaveLength(2);
  });
  it('sem escudo ela rouba mesmo com posto, e os soldados mostram as mãos vazias', () => { const c = base(2); erguerPosto(c, 'encomenda'); c.escudo = 0; c.aberta = 'encomenda'; const v = planejar(c); expect(v.alvo).not.toBeNull(); expect(v.tiros).toEqual([]); expect(v.maosVazias).toHaveLength(2); });
  it('na mudança, os primeiros postos são de graça: um soldado por caixa, com o treino que tinha; quem sobra fica no quartel', () => {
    const c = base(4), n = sucata(c); c.tropa[1].arma = 'bolha'; assentar(c); expect(sucata(c)).toBe(n); expect(c.postos).toEqual(['encomenda', 'sapato', 'cereal']); expect(c.tropa.map((s) => s.posto)).toEqual(['encomenda', 'sapato', 'cereal', undefined]); expect(c.tropa[1].arma).toBe('bolha');
  });
  it('mais soldados não viram mais sucata da ronda', () => { const ganha = (n: number) => { const c = base(n); const t = sucata(c); c.areas = { encomenda: c.areas.encomenda!.map((p) => (p?.tipo === 'quartel' ? p : null)) }; passarQuintal(c, HORA / 2, true); return sucata(c) - t; }; expect(ganha(6)).toBe(ganha(3)); });
});
