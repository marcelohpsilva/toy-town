import { describe, expect, it } from 'vitest';
import { cacamba, escavaPorHora, forca, marteladas, nivelMaximo, precoDaAba, precoDeConstruir, precoDoNivel, precoDoRemendo, rendaPorHora, sucata } from '../src/regras/cidade';
import { PREDIOS } from '../src/regras/conteudo';
import { chegou } from '../src/regras/fabrica';
import { abrirAba, caixaCheia, construir, melhorar, podeAbrirAba, precoDaMelhoria, prefeituraPronta, quebrados, recolher, reformar, remendar, subirPrefeitura } from '../src/regras/obras';
import { ABAS, AREAS, DE_SUCATA, HORA, MINUTO, PREFEITURA, QUEBRA, REFORMA, type DeSucata } from '../src/regras/precos';
import { anda, caixaPronta, em, erguer, nova, papelaoCheio, poe, rica } from './ajuda';

describe('construções de sucata', () => {
  it('custam o combinado, em sucata, e nunca bolinhas', () => {
    expect(Object.entries(DE_SUCATA).map(([t, d]) => [t, d.preco])).toEqual([['barraco', 10], ['mineradora', 15], ['torre', 25], ['quartel', 30]]);
    for (const t of Object.keys(DE_SUCATA) as DeSucata[]) {
      const c = nova(), { preco } = DE_SUCATA[t]; poe(c, preco - 1); c.bolinhas = 0;
      expect(construir(c, 'caixa', 0, t)).toBeNull(); poe(c, sucata(c) + 1);
      expect(construir(c, 'caixa', 0, t)).toMatchObject({ tipo: t, nivel: 1, quebrado: false }); expect([sucata(c), c.bolinhas]).toEqual([0, 0]);
      expect(PREDIOS[t].nome).toBeTruthy();
    }
  });
  it('não sobem em cima de outra, fora do papelão nem além do limite', () => {
    const c = rica(); erguer(c, 'torre', 'caixa', 0);
    for (const l of [0, 6, -1, 0.5]) expect(construir(c, 'caixa', l, 'barraco')).toBeNull();
    expect(construir(c, 'caixa', 1, 'torre')).toBeNull(); expect(construir(c, 'esquerda', 0, 'barraco')).toBeNull();
    expect(construir(c, 'caixa', 1, 'casa')).toBeNull(); // casa pronta, só na varanda
    for (let i = 0; i < DE_SUCATA.mineradora.limite; i++) erguer(c, 'mineradora'); expect(construir(c, 'caixa', 5, 'mineradora')).toBeNull();
    c.prefeitura = 1; subirPrefeitura(c); expect(construir(c, 'varanda', 0, 'barraco')).toBeNull(); expect(construir(c, 'varanda', 0, 'casa')).not.toBeNull();
  });
  it('a mineradora cava 40 por hora aberta e 20 fechada, por até 8 horas, e não perde nada ao encher', () => {
    const c = rica(), p = erguer(c, 'mineradora'), s = sucata(c);
    expect(anda(c, HORA, true).escavada).toBeCloseTo(40); expect(recolher(c, 'caixa', 0)).toEqual({ quanto: 40, moeda: 'sucata' }); expect(sucata(c)).toBe(s + 40);
    expect(anda(c, 3 * HORA, false).escavada).toBeCloseTo(60);
    anda(c, 10 * HORA, false); expect(p.guardado).toBe(160); expect(cacamba(1)).toBe(160);
    expect(anda(c, HORA, true).escavada).toBe(0); expect(escavaPorHora(2, true)).toBeCloseTo(84);
  });
});

describe('melhorias', () => {
  it('até o nível 3 custam sucata; daí em diante, bolinhas', () => {
    const c = caixaPronta(), p = em(c, { area: 'caixa', lote: 0 }), antes = c.bolinhas;
    expect(precoDaMelhoria(c, 'caixa', p)).toEqual({ quanto: 15, moeda: 'sucata' }); // 14,5 arredonda para cima
    expect(melhorar(c, 'caixa', 0)).toBe(true); expect(precoDaMelhoria(c, 'caixa', p)).toEqual({ quanto: 21, moeda: 'sucata' }); melhorar(c, 'caixa', 0);
    expect(p.nivel).toBe(3); expect(c.bolinhas).toBe(antes);
    expect(precoDaMelhoria(c, 'caixa', p)).toBeNull(); expect(melhorar(c, 'caixa', 0)).toBe(false);
    expect(['mineradora', 'torre', 'quartel'].map((t) => [2, 3].map((n) => precoDoNivel(t as DeSucata, 'caixa', n).quanto))).toEqual([[22, 32], [36, 53], [44, 63]]);
    expect(precoDoNivel('casa', 'caixa', 4)).toEqual({ quanto: 61, moeda: 'bolinhas' });
  });
  it('barraco para no 3 mesmo com prefeitura maior; a casa segue até o máximo dela', () => {
    const c = caixaPronta(); c.prefeitura = 2; expect(nivelMaximo(c, 'barraco')).toBe(3); expect(nivelMaximo(c, 'casa')).toBe(6);
    for (let i = 0; i < 9; i++) melhorar(c, 'caixa', 0); expect(em(c, { area: 'caixa', lote: 0 }).nivel).toBe(3);
    expect(reformar(c, 'caixa', 0, 'carretel')).toBe(true); for (let i = 0; i < 9; i++) melhorar(c, 'caixa', 0); expect(em(c, { area: 'caixa', lote: 0 }).nivel).toBe(6);
  });
  it('quebrada não melhora: primeiro o conserto', () => { const c = caixaPronta(); em(c, { area: 'caixa', lote: 1 }).quebrado = true; expect(melhorar(c, 'caixa', 1)).toBe(false); });
  it('sem mecânico na cidade, nada sobe de nível', () => { const c = caixaPronta(); c.moradores = c.moradores.filter((m) => m.tipo !== 'mecanico'); expect(precoDaMelhoria(c, 'caixa', em(c, { area: 'caixa', lote: 0 }))).not.toBeNull(); expect(melhorar(c, 'caixa', 0)).toBe(false); });
});

describe('reforma', () => {
  it('por 60 bolinhas o barraco vira casa, com o mesmo morador, o mesmo nível e o que estava na porta', () => {
    const c = caixaPronta(), p = em(c, { area: 'caixa', lote: 0 }); melhorar(c, 'caixa', 0); p.guardado = 5.5; p.quebrado = true; const { morador } = p, renda = rendaPorHora(c); c.bolinhas = REFORMA - 1;
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(false); c.bolinhas = REFORMA; const antes = sucata(c);
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(true); expect([c.bolinhas, sucata(c)]).toEqual([0, antes]);
    expect(p).toMatchObject({ tipo: 'casa', modelo: 'papelao', nivel: 2, morador, guardado: 5.5, quebrado: false }); expect(rendaPorHora(c)).toBeGreaterThan(renda);
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(false); expect(reformar(c, 'caixa', 1, 'papelao')).toBe(false); // mineradora não vira casa
  });
});

describe('terreno novo', () => {
  it('as abas só abrem com a caixa cheia, na ordem que o jogador quiser, por 20, 60 e 150', () => {
    const c = rica(); for (let i = 0; i < 5; i++) erguer(c, 'barraco');
    expect(ABAS.some((a) => podeAbrirAba(c, a))).toBe(false); expect(abrirAba(c, 'direita')).toBe(false);
    erguer(c, 'mineradora'); expect(caixaCheia(c)).toBe(true); expect(c.prefeitura).toBe(1);
    const gastou = (['direita', 'fundos', 'esquerda'] as const).map((a) => { const s = sucata(c); expect(abrirAba(c, a)).toBe(true); expect(abrirAba(c, a)).toBe(false); return s - sucata(c); });
    expect(gastou).toEqual([20, 60, 150]); expect(precoDaAba(c)).toBeNull();
    for (const a of ABAS) { expect(c.areas[a]).toHaveLength(4); erguer(c, 'barraco', a); }
  });
  it('a prefeitura 2 custa 200 de sucata e abre a varanda; a 3 custa 20.000 bolinhas, traz dois brinquedos e deixa o canteiro para depois', () => {
    const c = nova(); poe(c, 199); expect(subirPrefeitura(c)).toBeNull(); poe(c, 200); c.bolinhas = 0;
    expect(subirPrefeitura(c)).toBe('varanda'); expect([sucata(c), c.prefeitura]).toEqual([0, 2]); expect(c.areas.varanda).toHaveLength(AREAS.varanda.lotes);
    expect(precoDeConstruir('casa', 'varanda')).toEqual({ quanto: 150, moeda: 'bolinhas' });
    c.bolinhas = 20001; expect(chegou(c, 'massinha')).toBe(false); expect(subirPrefeitura(c)).toBe('canteiro'); expect(c.areas.canteiro).toBeUndefined(); expect([c.bolinhas, c.prefeitura, chegou(c, 'massinha'), chegou(c, 'dinossauro')]).toEqual([1, 3, true, true]);
    c.bolinhas = 1e6; expect(prefeituraPronta(c)).toBe(false); expect(subirPrefeitura(c)).toBeNull(); expect(c.bolinhas).toBe(1e6);
    expect(PREFEITURA[2]).toMatchObject({ preco: 20000, moeda: 'bolinhas' });
  });
});

describe('quebras', () => {
  it('mineradora, torre e quartel quebram inteiros; moradia, nunca', () => {
    const c = caixaPronta(), renda = rendaPorHora(c), lote = c.areas.caixa!.findIndex((p) => p?.tipo === 'mineradora'), p = em(c, { area: 'caixa', lote });
    expect(anda(c, QUEBRA.dura - MINUTO).quebraram).toEqual([]); expect(anda(c, 2 * MINUTO).quebraram).toEqual([{ area: 'caixa', lote }]); anda(c, 60 * HORA, false);
    for (const x of c.areas.caixa!) if (x!.tipo === 'barraco') expect(x!.quebrado).toBe(false); expect(renda).toBeGreaterThan(0);
    expect(forca(p)).toBe(QUEBRA.rende); const custo = precoDoRemendo(p); expect(marteladas(p)).toBe(3); poe(c, custo.quanto - 1); expect(remendar(c, 'caixa', lote)).toBe(false); poe(c, custo.quanto); expect(remendar(c, 'caixa', lote)).toBe(true); expect(sucata(c)).toBe(0); expect(remendar(c, 'caixa', lote)).toBe(false);
  });
  it('nunca mais que três ao mesmo tempo, com um respiro depois de cada uma', () => {
    const c = rica(); for (const t of ['mineradora', 'mineradora', 'mineradora', 'torre', 'quartel'] as const) erguer(c, t); anda(c, 100 * HORA, false); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
    const { area, lote } = quebrados(c)[0]; remendar(c, area, lote); expect(anda(c, QUEBRA.respiro - MINUTO).quebraram).toEqual([]); anda(c, 2 * MINUTO); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
  });
  it('na primeira partida nada quebra', () => { const c = papelaoCheio(); expect(anda(c, 90 * MINUTO).quebraram).toEqual([]); });
});
