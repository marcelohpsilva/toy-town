import { describe, expect, it } from 'vitest';
import { cacamba, escavaPorHora, forca, marteladas, nivelMaximo, precoDeConstruir, precoDoNivel, precoDoRemendo, rendaPorHora, sucata } from '../src/regras/cidade';
import { PREDIOS } from '../src/regras/conteudo';
import { chegou } from '../src/regras/fabrica';
import { abrirCaixa, caixaCheia, construir, melhorar, podeAbrirCaixa, precoDaMelhoria, quebrados, recolher, reformar, remendar } from '../src/regras/obras';
import { subida, subirPrefeitura } from '../src/regras/prefeitura';
import { DE_SUCATA, HORA, MINUTO, QUEBRA, REFORMA, type DeSucata } from '../src/regras/precos';
import { anda, caixaPronta, em, erguer, nova, papelaoCheio, poe, rica } from './ajuda';

describe('construções de sucata', () => {
  it('custam o combinado, em sucata, e nunca bolinhas', () => {
    expect(Object.entries(DE_SUCATA).map(([t, d]) => [t, d.preco])).toEqual([['barraco', 10], ['mineradora', 15], ['torre', 25], ['quartel', 30]]);
    for (const t of Object.keys(DE_SUCATA) as DeSucata[]) {
      const c = nova(), { preco } = DE_SUCATA[t]; poe(c, preco - 1); c.bolinhas = 0;
      expect(construir(c, 'encomenda', 0, t)).toBeNull(); poe(c, sucata(c) + 1);
      expect(construir(c, 'encomenda', 0, t)).toMatchObject({ tipo: t, nivel: 1, quebrado: false }); expect([sucata(c), c.bolinhas]).toEqual([0, 0]);
      expect(PREDIOS[t].nome).toBeTruthy();
    }
  });
  it('não sobem em cima de outra, fora do papelão nem além do limite', () => {
    const c = rica(); erguer(c, 'torre', 'encomenda', 0);
    for (const l of [0, 6, -1, 0.5]) expect(construir(c, 'encomenda', l, 'barraco')).toBeNull();
    expect(construir(c, 'encomenda', 1, 'torre')).toBeNull(); expect(construir(c, 'sapato', 0, 'barraco')).toBeNull();
    expect(construir(c, 'encomenda', 1, 'casa')).toBeNull(); // casa pronta, só na varanda
    for (let i = 0; i < DE_SUCATA.mineradora.limite; i++) erguer(c, 'mineradora'); expect(construir(c, 'encomenda', 5, 'mineradora')).toBeNull();
    c.areas.pizza = [null, null, null, null, null, null]; expect(construir(c, 'pizza', 0, 'barraco')).toBeNull(); expect(construir(c, 'pizza', 0, 'casa')).not.toBeNull();
  });
  it('a mineradora cava 120 por hora aberta e 60 fechada, por até 8 horas, e não perde nada ao encher', () => {
    const c = rica(), p = erguer(c, 'mineradora'), s = sucata(c);
    expect(anda(c, HORA, true).escavada).toBeCloseTo(120); expect(recolher(c, 'encomenda', 0)).toEqual({ quanto: 120, moeda: 'sucata' }); expect(sucata(c)).toBe(s + 120);
    expect(anda(c, 3 * HORA, false).escavada).toBeCloseTo(180);
    anda(c, 10 * HORA, false); expect(p.guardado).toBe(480); expect(cacamba(1)).toBe(480);
    expect(anda(c, HORA, true).escavada).toBe(0); expect(escavaPorHora(2, true)).toBeCloseTo(252);
  });
});

describe('melhorias', () => {
  it('até o nível 3 custam sucata; daí em diante, bolinhas', () => {
    const c = caixaPronta(), p = em(c, { area: 'encomenda', lote: 0 }), antes = c.bolinhas;
    expect(precoDaMelhoria(c, 'encomenda', p)).toEqual({ quanto: 15, moeda: 'sucata' }); // 14,5 arredonda para cima
    expect(melhorar(c, 'encomenda', 0)).toBe(true); expect(precoDaMelhoria(c, 'encomenda', p)).toEqual({ quanto: 21, moeda: 'sucata' }); melhorar(c, 'encomenda', 0);
    expect(p.nivel).toBe(3); expect(c.bolinhas).toBe(antes);
    expect(precoDaMelhoria(c, 'encomenda', p)).toBeNull(); expect(melhorar(c, 'encomenda', 0)).toBe(false);
    expect(['mineradora', 'torre'].map((t) => [2, 3].map((n) => precoDoNivel(c, 'encomenda', { tipo: t as DeSucata, modelo: 'papelao' }, n).quanto))).toEqual([[22, 32], [36, 53]]);
    expect(precoDoNivel(c, 'encomenda', { tipo: 'casa', modelo: 'papelao' }, 4)).toEqual({ quanto: 61, moeda: 'bolinhas' });
  });
  it('barraco para no 3 mesmo com prefeitura maior; a casa segue até o máximo dela', () => {
    const c = caixaPronta(); c.prefeitura = 2; expect(nivelMaximo(c, 'barraco')).toBe(3); expect(nivelMaximo(c, 'casa')).toBe(6);
    for (let i = 0; i < 9; i++) melhorar(c, 'encomenda', 0); expect(em(c, { area: 'encomenda', lote: 0 }).nivel).toBe(3);
    expect(reformar(c, 'encomenda', 0, 'carretel')).toBe(true); for (let i = 0; i < 9; i++) melhorar(c, 'encomenda', 0); expect(em(c, { area: 'encomenda', lote: 0 }).nivel).toBe(6);
  });
  it('quebrada não melhora: primeiro o conserto', () => { const c = caixaPronta(); em(c, { area: 'encomenda', lote: 1 }).quebrado = true; expect(melhorar(c, 'encomenda', 1)).toBe(false); });
  it('sem mecânico na cidade, nada sobe de nível', () => { const c = caixaPronta(); c.moradores = c.moradores.filter((m) => m.tipo !== 'mecanico'); expect(precoDaMelhoria(c, 'encomenda', em(c, { area: 'encomenda', lote: 0 }))).not.toBeNull(); expect(melhorar(c, 'encomenda', 0)).toBe(false); });
});

describe('reforma', () => {
  it('por 60 bolinhas o barraco vira casa, com o mesmo morador, o mesmo nível e o que estava na porta', () => {
    const c = caixaPronta(), p = em(c, { area: 'encomenda', lote: 0 }); melhorar(c, 'encomenda', 0); p.guardado = 5.5; p.quebrado = true; const { morador } = p, renda = rendaPorHora(c); c.bolinhas = REFORMA - 1;
    expect(reformar(c, 'encomenda', 0, 'papelao')).toBe(false); c.bolinhas = REFORMA; const antes = sucata(c);
    expect(reformar(c, 'encomenda', 0, 'papelao')).toBe(true); expect([c.bolinhas, sucata(c)]).toEqual([0, antes]);
    expect(p).toMatchObject({ tipo: 'casa', modelo: 'papelao', nivel: 2, morador, guardado: 5.5, quebrado: false }); expect(rendaPorHora(c)).toBeGreaterThan(renda);
    expect(reformar(c, 'encomenda', 0, 'papelao')).toBe(false); expect(reformar(c, 'encomenda', 1, 'papelao')).toBe(false); // mineradora não vira casa
  });
});

describe('terreno novo', () => {
  it('a Caixa de Sapato pede a Encomenda cheia e custa 30; a de Cereal vem depois dela, por 150', () => {
    const c = rica(); for (let i = 0; i < 5; i++) erguer(c, 'barraco');
    expect(podeAbrirCaixa(c, 'sapato')).toBe(false); expect(abrirCaixa(c, 'cereal')).toBe(false);
    erguer(c, 'mineradora'); expect(caixaCheia(c)).toBe(true); expect(podeAbrirCaixa(c, 'cereal')).toBe(false);
    const gastou = (['sapato', 'cereal'] as const).map((a) => { const s = sucata(c); expect(abrirCaixa(c, a)).toBe(true); expect(abrirCaixa(c, a)).toBe(false); return s - sucata(c); });
    expect(gastou).toEqual([30, 150]); for (const a of ['sapato', 'cereal'] as const) { expect(c.areas[a]).toHaveLength(6); erguer(c, 'barraco', a); }
    expect(abrirCaixa(c, 'pizza')).toBe(false); // a varanda não se compra
  });
  it('a prefeitura pede o preço e 60% das construções no teto, e diz os dois', () => {
    const c = caixaPronta(); poe(c, 199); expect(subida(c)).toMatchObject({ nivel: 2, preco: { quanto: 200, moeda: 'sucata' }, podePagar: false, tem: 1, precisa: 4, total: 6, teto: 3, pronta: false });
    poe(c, 200); expect(subirPrefeitura(c)).toBeNull(); for (const l of [0, 2, 3]) c.areas.encomenda![l]!.nivel = 3; expect(subida(c)).toMatchObject({ tem: 4, pronta: true });
    expect(subirPrefeitura(c)).toEqual({ nivel: 2, abriu: ['pizza'] }); expect([sucata(c), c.prefeitura]).toEqual([0, 2]);
    expect(precoDeConstruir(c, 'casa', 'pizza')).toEqual({ quanto: 150, moeda: 'bolinhas' });
  });
  it('a segunda caixa do bairro abre de graça quando a primeira enche', () => {
    const c = rica(); c.prefeitura = 2; c.areas.pizza = [null, null, null, null, null, null];
    for (let i = 0; i < 5; i++) { erguer(c, 'casa', 'pizza', i); expect(c.areas.videogame).toBeUndefined(); } erguer(c, 'casa', 'pizza', 5); expect(c.areas.videogame).toHaveLength(6);
  });
  it('a prefeitura 3 traz massinha, dinossauro e obras só em bolinhas', () => {
    const c = caixaPronta(); c.prefeitura = 2; for (const p of c.areas.encomenda!) p!.nivel = p!.tipo === 'quartel' ? 2 : 3; c.bolinhas = 20001; expect(chegou(c, 'massinha')).toBe(false); expect(subirPrefeitura(c)?.abriu).toContain('ovos');
    expect([c.bolinhas, c.prefeitura, chegou(c, 'massinha'), chegou(c, 'dinossauro')]).toEqual([1, 3, true, true]); expect(precoDeConstruir(c, 'barraco', 'encomenda').moeda).toBe('bolinhas');
  });
});

describe('quebras', () => {
  it('mineradora, torre e quartel quebram inteiros; moradia, nunca', () => {
    const c = caixaPronta(), renda = rendaPorHora(c), lote = c.areas.encomenda!.findIndex((p) => p?.tipo === 'mineradora'), p = em(c, { area: 'encomenda', lote });
    expect(anda(c, QUEBRA.dura - MINUTO).quebraram).toEqual([]); expect(anda(c, 2 * MINUTO).quebraram).toEqual([{ area: 'encomenda', lote }]); anda(c, 60 * HORA, false);
    for (const x of c.areas.encomenda!) if (x!.tipo === 'barraco') expect(x!.quebrado).toBe(false); expect(renda).toBeGreaterThan(0);
    expect(forca(p)).toBe(QUEBRA.rende); const custo = precoDoRemendo(p); expect(marteladas(p)).toBe(3); poe(c, custo.quanto - 1); expect(remendar(c, 'encomenda', lote)).toBe(false); poe(c, custo.quanto); expect(remendar(c, 'encomenda', lote)).toBe(true); expect(sucata(c)).toBe(0); expect(remendar(c, 'encomenda', lote)).toBe(false);
  });
  it('nunca mais que três ao mesmo tempo, com um respiro depois de cada uma', () => {
    const c = rica(); for (const t of ['mineradora', 'torre', 'quartel'] as const) erguer(c, t); c.areas.encomenda![4] = structuredClone(c.areas.encomenda![1]); c.areas.encomenda![5] = structuredClone(c.areas.encomenda![1]); anda(c, 100 * HORA, false); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
    const { area, lote } = quebrados(c)[0]; remendar(c, area, lote); expect(anda(c, QUEBRA.respiro - MINUTO).quebraram).toEqual([]); anda(c, 2 * MINUTO); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
  });
  it('na primeira partida nada quebra', () => { const c = papelaoCheio(); expect(anda(c, 90 * MINUTO).quebraram).toEqual([]); });
});
