// A Snow como visita: de quanto em quanto tempo vem, o que apronta, o que não estraga e as cartas sobre ela. E a conta de vários robôs.
// O que ela rouba e o que o escudo faz estão em rodada3.test.ts.
import { describe, expect, it } from 'vitest';
import { moradorDe, moradias, quebradosDaCasa, sucata, type Cidade } from '../src/regras/cidade';
import { CARTAS, TIPOS } from '../src/regras/conteudo';
import { conferir, reclamar } from '../src/regras/correio';
import { DIA, FUNCAO, MINUTO, SEGUNDO, SNOW } from '../src/regras/precos';
import { lerSalvo, novoSalvo } from '../src/regras/salvo';
import { irEmbora, planejar, revirar, snowPronta } from '../src/regras/snow';
import { abrir } from '../src/regras/tempo';
import { anda, caixaPronta, casa, nova, papelaoCheio, rica } from './ajuda';

/** Horas, em segundos de jogo aberto, em que ela aparece. */
function visitas(c: Cidade, minutos: number): number[] { const l: number[] = []; for (let s = 1; s <= minutos * 60; s++) { anda(c, SEGUNDO); if (snowPronta(c)) { l.push(s); irEmbora(c, planejar(c)); } } return l; }

describe('visitas', () => {
  it('a primeira vem perto do minuto oito, a segunda cinco minutos depois, e as outras a cada três ou quatro', () => {
    for (const c of [nova(), caixaPronta(), papelaoCheio()]) {
      const l = visitas(c, 40), vao = l.slice(1).map((s, i) => s - l[i]); expect(l[0]).toBeGreaterThanOrEqual(7 * 60); expect(l[0]).toBeLessThanOrEqual(8 * 60 + 5);
      expect(Math.abs(vao[0] - 300)).toBeLessThanOrEqual(1); for (const v of vao.slice(1)) { expect(v).toBeGreaterThanOrEqual(180); expect(v).toBeLessThanOrEqual(241); }
    }
  });
  it('com o jogo fechado ela não vem; ao voltar, há um sossego antes', () => { const c = caixaPronta(); irEmbora(c, planejar(c)); const espera = c.snow.espera; anda(c, DIA, false); expect(c.snow.espera).toBe(espera); c.snow.espera = 0; abrir(c); expect(c.snow.espera).toBe(SNOW.sossego); });
  it('faz uma ou duas artes, varia e não entra na conta das catástrofes', () => {
    const c = papelaoCheio(), viu = new Set<string>(), conta = new Set<number>(); let antes: string[] = [];
    for (let i = 0; i < 40; i++) { const v = planejar(c); conta.add(v.artes.length); for (const a of v.artes) { viu.add(a.que); expect(antes).not.toContain(a.que); } antes = v.artes.map((a) => a.que); irEmbora(c, v); }
    expect([...viu].sort()).toEqual(['cerca', 'late', 'lixo', 'rola']); expect(conta).toEqual(new Set([1, 2])); expect(c.catastrofes).toEqual([]);
  });
  it('as artes de passagem não custam nada: ninguém paga conserto por causa delas', () => {
    const c = caixaPronta(), antes = { b: c.bolinhas, s: sucata(c), h: c.moradores.map((m) => m.humor) };
    for (let i = 0; i < 60; i++) irEmbora(c, planejar(c));
    expect(c.bolinhas).toBe(antes.b); expect(sucata(c)).toBe(antes.s); expect(c.moradores.map((m) => m.humor)).toEqual(antes.h); expect(moradias(c).flatMap((x) => quebradosDaCasa(x.predio))).toEqual([]);
  });
  it('o lixo revirado vira sucata para catar', () => { const c = nova(), antes = c.quintal.montinhos.length; expect(revirar(c)).toHaveLength(SNOW.lixo.montinhos); expect(c.quintal.montinhos).toHaveLength(antes + SNOW.lixo.montinhos); });
});

describe('cartas sobre ela', () => {
  it('cada um tem as suas, com até 95 letras', () => { for (const t of TIPOS) { expect(CARTAS[t].snow.length).toBeGreaterThanOrEqual(3); expect(CARTAS[t].atraiu).toContain('{vizinho}'); for (const f of [...CARTAS[t].snow, CARTAS[t].atraiu]) expect(f.length).toBeLessThanOrEqual(95); } });
  it('no máximo uma por partida, sem ocupar as três que interrompem nem esconder uma briga', () => {
    const c = caixaPronta(); c.marcos.push('primeiraCarta'); let n = 0;
    for (let i = 0; i < 30; i++) if (irEmbora(c, { protegida: false })) n++;
    expect(n).toBe(1); const k = c.cartas[0]; expect(k).toMatchObject({ snow: true, chamou: false }); expect(c.partida.cartas).toBe(0);
    // outro morador tem um problema de verdade: a carta dele vem mesmo assim, e a da Snow não gasta o lugar de uma queixa
    const x = moradias(c).find((y) => y.predio.morador !== null && y.predio.morador !== k.de)!; x.predio.coco = 0; expect(reclamar(c)).toMatchObject({ problema: 'coco' }); expect(c.cartas.some((y) => y.snow)).toBe(true);
    c.relogio += SNOW.carta + MINUTO; conferir(c, true); expect(c.cartas.some((y) => y.snow)).toBe(false);
  });
  it('antes da primeira briga entre vizinhos, ninguém fala dela', () => { const c = caixaPronta(); for (let i = 0; i < 20; i++) expect(irEmbora(c, { protegida: false })).toBeNull(); });
});

it('a visita e a carta voltam iguais do arquivo', () => {
  const c = caixaPronta(); c.marcos.push('primeiraCarta'); for (let i = 0; i < 40 && !c.cartas.length; i++) irEmbora(c, planejar(c)); expect(c.cartas).toHaveLength(1);
  const s = novoSalvo(); s.cidade = c; const l = lerSalvo(JSON.stringify(s)); expect(l?.ok).toBe(true); if (l?.ok) { expect(l.salvo.cidade!.snow).toEqual(c.snow); expect(l.salvo.cidade!.cartas).toEqual(c.cartas); }
});

describe('mais de um robô', () => {
  it('o segundo rende 60% do primeiro, e os seguintes, 40%', () => {
    const rende = (n: number) => { const c = rica(); for (let i = 0; i < n; i++) casa(c, 'encomenda', i, 'robo'); const antes = sucata(c); for (let i = 0; i < 12 * 5; i++) { for (const m of c.moradores) m.humor = 65; for (const x of moradias(c)) if (moradorDe(c, x.predio)) for (const k of quebradosDaCasa(x.predio)) x.predio.comodos[k].quebrou = null; anda(c, 5 * MINUTO, false); } return (sucata(c) - antes) / 5; };
    expect(rende(1)).toBeCloseTo(FUNCAO.robo, 0); expect(rende(2)).toBeCloseTo(FUNCAO.robo * 1.6, 0); expect(rende(4)).toBeCloseTo(FUNCAO.robo * 2.4, 0);
  });
});
