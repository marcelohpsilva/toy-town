// A Snow aprontando: de quanto em quanto tempo vem, o que faz, o que não pode estragar e as cartas sobre ela. E a conta de vários robôs.
import { describe, expect, it } from 'vitest';
import { moradorDe, moradias, quebradosDaCasa, sucata, type Cidade } from '../src/regras/cidade';
import { CARTAS, TIPOS } from '../src/regras/conteudo';
import { conferir } from '../src/regras/correio';
import { DIA, FUNCAO, HORA, MINUTO, SEGUNDO, SNOW } from '../src/regras/precos';
import { lerSalvo, novoSalvo } from '../src/regras/salvo';
import { aprontar, irEmbora, planejar, snowPronta, soltar } from '../src/regras/snow';
import { abrir } from '../src/regras/tempo';
import { anda, caixaPronta, casa, gente, nova, papelaoCheio, rica } from './ajuda';

/** Horas, em segundos de jogo aberto, em que ela aparece. */
function visitas(c: Cidade, minutos: number): number[] { const l: number[] = []; for (let s = 1; s <= minutos * 60; s++) { anda(c, SEGUNDO); if (snowPronta(c)) { l.push(s); for (const a of planejar(c)) aprontar(c, a); irEmbora(c); } } return l; }

describe('visitas', () => {
  it('a primeira vem em até dois minutos, e as outras a cada dois ou três', () => {
    for (const c of [nova(), caixaPronta(), papelaoCheio()]) {
      const l = visitas(c, 30); expect(l[0]).toBeLessThanOrEqual(120);
      for (let i = 1; i < l.length; i++) { expect(l[i] - l[i - 1]).toBeGreaterThanOrEqual(120); expect(l[i] - l[i - 1]).toBeLessThanOrEqual(181); }
    }
  });
  it('com o jogo fechado ela não vem; ao voltar, vem logo', () => { const c = caixaPronta(); irEmbora(c); const espera = c.snow.espera; anda(c, DIA, false); expect(c.snow.espera).toBe(espera); abrir(c); expect(c.snow.espera).toBeLessThanOrEqual(120 * SEGUNDO); });
  it('faz uma ou duas artes, varia e não entra na conta das catástrofes', () => {
    const c = papelaoCheio(), viu = new Set<string>(), conta: number[] = []; let antes: string[] = [];
    for (let i = 0; i < 40; i++) { const l = planejar(c); conta.push(l.length); for (const a of l) { viu.add(a.que); expect(antes).not.toContain(a.que); } antes = l.map((a) => a.que); for (const a of l) aprontar(c, a); irEmbora(c); }
    expect([...viu].sort()).toEqual(['cerca', 'late', 'leva', 'lixo', 'rola']); expect(new Set(conta)).toEqual(new Set([1, 2])); expect(c.catastrofes).toEqual([]);
  });
  it('na primeira visita com gente em casa ela leva alguém na boca; sem ninguém, revira o lixo', () => { expect(planejar(caixaPronta()).at(-1)!.que).toBe('leva'); expect(planejar(nova())).toEqual([{ que: 'lixo' }]); });
});

describe('o que ela faz', () => {
  it('o lixo revirado vira sucata para catar', () => { const c = nova(), antes = c.quintal.montinhos.length, f = aprontar(c, { que: 'lixo' }); expect(f.montinhos).toHaveLength(SNOW.lixo.montinhos); expect(c.quintal.montinhos).toHaveLength(antes + 3); });
  it('no começo não há perda grave: a cerca cai, custa só sucata, não tira humor e nada mais quebra', () => {
    const c = caixaPronta(), antes = { b: c.bolinhas, s: sucata(c), h: c.moradores.map((m) => m.humor) };
    for (let i = 0; i < 60; i++) { for (const a of planejar(c)) aprontar(c, a); irEmbora(c); }
    expect(c.bolinhas).toBe(antes.b); expect(sucata(c)).toBeGreaterThanOrEqual(antes.s); expect(c.moradores.map((m) => m.humor)).toEqual(antes.h);
    const caidos = moradias(c).flatMap((x) => quebradosDaCasa(x.predio)); expect(caidos.length).toBeLessThanOrEqual(SNOW.juntas); expect(caidos.every((k) => k === 'cerca')).toBe(true);
    conferir(c, true); expect(c.cartas.filter((k) => !k.snow)).toEqual([]);
  });
  it('solto com um toque, o morador agradece; largado, não', () => { const c = rica(), { m } = casa(c, 'caixa', 0, 'robo'), s = sucata(c); expect(soltar(c, m.id, false)).toBe(0); expect(m.humor).toBe(65); expect(soltar(c, m.id, true)).toBe(SNOW.resgate.sucata); expect(sucata(c)).toBe(s + 2); expect(m.humor).toBe(68); });
  it('o lança-bolinhas espanta a Snow, e às vezes sobra para o vizinho', () => {
    const c = rica(), { p } = casa(c, 'caixa', 0, 'urso'), v = casa(c, 'caixa', 1, 'boneca').m; p.utensilios[0] = 'lancaBolinhas'; let sobrou = 0;
    for (let i = 0; i < 40; i++) { const h = v.humor, f = aprontar(c, { que: 'cerca', onde: { area: 'caixa', lote: 0 } }); expect(f).toMatchObject({ espantada: true, quebrou: null }); if (f.acertou) { sobrou++; expect(f.acertou).toBe(v.id); expect(v.humor).toBe(h - SNOW.mira.tira); v.humor = 65; } c.snow.visitas++; }
    expect(sobrou).toBeGreaterThan(5); expect(sobrou).toBeLessThan(25);
  });
  it('quem tem alarme de galinha se esconde e nunca vai na boca', () => { const c = rica(), { p } = casa(c, 'caixa', 0, 'urso'); p.utensilios[0] = 'alarme'; for (let i = 0; i < 30; i++) { expect(planejar(c).some((a) => a.que === 'leva')).toBe(false); c.snow.visitas++; } });
});

describe('cartas sobre ela', () => {
  it('cada um tem as suas, com até 95 letras', () => { for (const t of TIPOS) { expect(CARTAS[t].snow.length).toBeGreaterThanOrEqual(3); expect(CARTAS[t].atraiu).toContain('{vizinho}'); for (const f of [...CARTAS[t].snow, CARTAS[t].atraiu]) expect(f.length).toBeLessThanOrEqual(95); } });
  it('no máximo uma por partida, sem ocupar as três que interrompem nem esconder uma briga', () => {
    const c = caixaPronta(); c.marcos.push('primeiraCarta'); let n = 0;
    for (let i = 0; i < 30; i++) if (irEmbora(c)) n++;
    expect(n).toBe(1); const k = c.cartas[0]; expect(k).toMatchObject({ snow: true, chamou: false }); expect(c.partida.cartas).toBe(0);
    // o mesmo morador fica bravo de verdade: a carta dele vem mesmo assim
    c.moradores.find((m) => m.id === k.de)!.humor = 30; conferir(c, true); expect(c.cartas.filter((x) => x.de === k.de)).toHaveLength(2); expect(c.cartas.find((x) => !x.snow)!.chamou).toBe(true);
    c.relogio += SNOW.carta + MINUTO; conferir(c, true); expect(c.cartas.some((x) => x.snow)).toBe(false);
  });
  it('antes da primeira briga entre vizinhos, ninguém fala dela', () => { const c = caixaPronta(); for (let i = 0; i < 20; i++) expect(irEmbora(c)).toBeNull(); });
});

it('a visita, a cerca caída por ela e a carta voltam iguais do arquivo', () => {
  const c = caixaPronta(); c.marcos.push('primeiraCarta'); while (!moradias(c).some((x) => x.predio.comodos.cerca.snow)) { for (const a of planejar(c)) aprontar(c, a); irEmbora(c); }
  const s = novoSalvo(); s.cidade = c; const l = lerSalvo(JSON.stringify(s)); expect(l?.ok).toBe(true); if (l?.ok) { expect(l.salvo.cidade!.snow).toEqual(c.snow); expect(l.salvo.cidade!.cartas).toEqual(c.cartas); expect(moradias(l.salvo.cidade!).map((x) => x.predio.comodos)).toEqual(moradias(c).map((x) => x.predio.comodos)); }
});

describe('mais de um robô', () => {
  it('o segundo rende 60% do primeiro, e os seguintes, 40%', () => {
    const rende = (n: number) => { const c = rica(); for (let i = 0; i < n; i++) { const { m } = casa(c, 'caixa', i, 'robo'); m.humor = 65; } const antes = sucata(c); for (let i = 0; i < 12 * 5; i++) { for (const m of c.moradores) m.humor = 65; for (const x of moradias(c)) if (moradorDe(c, x.predio)) for (const k of quebradosDaCasa(x.predio)) x.predio.comodos[k].quebrou = null; anda(c, 5 * MINUTO, false); } return (sucata(c) - antes) / 5; };
    expect(rende(1)).toBeCloseTo(FUNCAO.robo, 0); expect(rende(2)).toBeCloseTo(FUNCAO.robo * 1.6, 0); expect(rende(4)).toBeCloseTo(FUNCAO.robo * 2.4, 0); void HORA; void gente;
  });
});
