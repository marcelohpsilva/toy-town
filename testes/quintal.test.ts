import { describe, expect, it } from 'vitest';
import { sucata, type Cidade } from '../src/regras/cidade';
import { melhorar } from '../src/regras/obras';
import { HORA, MINUTO, QUARTEL, QUINTAL, SEGUNDO, TORRE } from '../src/regras/precos';
import { catar, perigosAVista, rondas } from '../src/regras/quintal';
import { alistar } from '../src/regras/quartel';
import { criarBoneco } from '../src/regras/oficina';
import { anda, erguer, gente, nova, rica } from './ajuda';

const aVista = (c: Cidade) => c.quintal.montinhos.filter((m) => !m.oculto), ocultos = (c: Cidade) => c.quintal.montinhos.filter((m) => m.oculto), pecas = (c: Cidade) => aVista(c).reduce((s, m) => s + m.vale, 0);

describe('montinhos', () => {
  it('o tipo aparece antes do toque, e a sucata que entra é dele', () => { const c = nova(), m = c.quintal.montinhos[0], antes = c.recursos[m.feito]; catar(c, m.id); expect(c.recursos[m.feito]).toBe(antes + m.vale); expect(new Set(c.quintal.montinhos.map((x) => x.feito)).size).toBeGreaterThan(1); });
  it('a cidade nasce com sucata para o primeiro barraco', () => { for (let s = 1; s < 40; s++) { const c = nova(s * 97); expect(pecas(c)).toBe(QUINTAL.comeco); for (const m of aVista(c)) catar(c, m.id); expect(sucata(c)).toBe(50); } });
  it('um toque leva o montinho inteiro, uma vez só', () => {
    const c = nova(), m = c.quintal.montinhos[0]; expect(catar(c, m.id)).toEqual(m); expect(sucata(c)).toBe(40 + m.vale); expect(catar(c, m.id)).toBeNull(); expect(sucata(c)).toBe(40 + m.vale); expect(c.bolinhas).toBe(0);
  });
  it('cada montinho fica num lugar só dele, e o quintal tem um limite', () => {
    const c = nova(); anda(c, 5 * HORA, false); expect(pecas(c)).toBe(QUINTAL.montinhos * QUINTAL.porMontinho);
    expect(new Set(aVista(c).map((m) => m.lugar)).size).toBe(QUINTAL.montinhos); for (const m of aVista(c)) expect(m.lugar).toBeLessThan(QUINTAL.lugares);
  });
  it('sempre há o que catar: quem limpa o quintal espera só um instante', () => {
    const c = nova(); let vazio = 0, pior = 0, catou = 0;
    for (let s = 0; s < 20 * 60; s++) { anda(c, SEGUNDO); const m = aVista(c)[0]; vazio = m ? 0 : vazio + 1; pior = Math.max(pior, vazio); if (m) { catou += m.vale; catar(c, m.id); } }
    expect(pior).toBeLessThanOrEqual(QUINTAL.socorro / SEGUNDO); expect(catou / 20).toBeLessThan(16); // por minuto, tocando sem parar
  });
});

describe('torre', () => {
  it('sem torre não há monte escondido; com ela, o primeiro aparece logo', () => {
    const c = rica(); anda(c, HORA); expect(ocultos(c)).toHaveLength(0);
    erguer(c, 'torre'); anda(c, 4 * SEGUNDO); expect(ocultos(c)).toHaveLength(1); expect(ocultos(c)[0].vale).toBe(TORRE.vale[0]);
    anda(c, HORA); expect(ocultos(c)).toHaveLength(TORRE.cabem); const s = sucata(c); catar(c, ocultos(c)[0].id); expect(sucata(c)).toBe(s + TORRE.vale[0]);
    anda(c, TORRE.acada[0] - SEGUNDO); expect(ocultos(c)).toHaveLength(TORRE.cabem - 1); anda(c, 2 * SEGUNDO); expect(ocultos(c)).toHaveLength(TORRE.cabem);
  });
  it('nível maior acha montes maiores e mais depressa', () => { const c = rica(); gente(c, 'mecanico'); erguer(c, 'torre'); melhorar(c, 'encomenda', 0); melhorar(c, 'encomenda', 0); anda(c, 4 * SEGUNDO); expect(ocultos(c)[0].vale).toBe(TORRE.vale[2]); expect(TORRE.acada[2]).toBeLessThan(TORRE.acada[0]); });
  it('quebrada, enxerga pela metade', () => { const c = rica(), t = erguer(c, 'torre'); anda(c, 4 * SEGUNDO); catar(c, ocultos(c)[0].id); t.quebrado = true; anda(c, TORRE.acada[0] * 1.5); expect(ocultos(c)).toHaveLength(0); anda(c, TORRE.acada[0]); expect(ocultos(c)).toHaveLength(1); });
  it('o lugar dos perigos está pronto e vazio', () => { const c = rica(); erguer(c, 'torre'); expect(perigosAVista(c)).toEqual([]); });
});

describe('quartel', () => {
  const quartel = (n: number) => { const c = rica(), p = erguer(c, 'quartel'); p.nivel = n; for (let i = 0; i <= n; i++) alistar(c, criarBoneco(c, 'soldado')); return { c, p }; };
  it('sem soldado ninguém sai em ronda; com eles, cada um traz a sua parte, só com o jogo aberto', () => {
    const v = rica(); erguer(v, 'quartel'); expect(rondas(v)).toEqual([]); expect(anda(v, QUARTEL.volta * 3).trouxeram).toBe(0);
    const { c } = quartel(1); expect(rondas(c)).toHaveLength(2); expect(anda(c, QUARTEL.volta * 4).trouxeram).toBe(4 * 2 * QUARTEL.traz); expect(anda(c, 5 * HORA, false).trouxeram).toBe(0);
  });
  it('chegam um de cada vez', () => { const { c } = quartel(1); let vezes = 0; for (let i = 0; i < 100; i++) { const t = anda(c, QUARTEL.volta / 100).trouxeram; expect(t).toBeLessThanOrEqual(QUARTEL.traz); if (t) vezes++; } expect(vezes).toBe(2); });
  it('quebrado, andam na metade da pressa', () => { const { c, p } = quartel(3); expect(c.tropa).toHaveLength(4); expect(rondas(c)).toHaveLength(QUARTEL.rondam); p.quebrado = true; expect(anda(c, QUARTEL.volta * 2).trouxeram).toBe(QUARTEL.rondam * QUARTEL.traz); for (const r of rondas(c)) { expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(1); } });
});

it('sucata e bolinhas nunca se trocam: o que é de um não mexe no outro', () => {
  const c = rica(); erguer(c, 'mineradora'); erguer(c, 'quartel'); erguer(c, 'torre'); const b = c.bolinhas; anda(c, 30 * MINUTO); for (const m of [...c.quintal.montinhos]) catar(c, m.id); expect(c.bolinhas).toBe(b);
});
