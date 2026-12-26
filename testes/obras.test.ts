import { describe, expect, it } from 'vitest';
import { cacamba, escavaPorHora, forca, guardado, marteladas, nivelMaximo, precoDaAba, precoDeConstruir, precoDoNivel, precoDoRemendo, rendaPorHora } from '../src/regras/cidade';
import { PREDIOS } from '../src/regras/conteudo';
import { abrirAba, caixaCheia, construir, melhorar, podeAbrirAba, precoDaMelhoria, prefeituraPronta, quebrados, recolher, reformar, remendar, separar, subirPrefeitura } from '../src/regras/obras';
import { ABAS, AREAS, DE_SUCATA, HORA, MINUTO, PREFEITURA, QUEBRA, REFORMA, SEPARA, type DeSucata } from '../src/regras/precos';
import { anda, caixaPronta, em, erguer, nova, papelaoCheio, povoar, rica } from './ajuda';

describe('construções de sucata', () => {
  it('custam o combinado, em sucata, e nunca bolinhas', () => {
    expect(Object.entries(DE_SUCATA).map(([t, d]) => [t, d.preco])).toEqual([['barraco', 10], ['mineradora', 15], ['torre', 25], ['quartel', 30]]);
    for (const t of Object.keys(DE_SUCATA) as DeSucata[]) {
      const c = nova(), { preco } = DE_SUCATA[t]; c.sucata = preco - 1; c.bolinhas = 0;
      expect(construir(c, 'caixa', 0, t)).toBeNull(); c.sucata++;
      expect(construir(c, 'caixa', 0, t)).toMatchObject({ tipo: t, nivel: 1, quebrado: false }); expect([c.sucata, c.bolinhas]).toEqual([0, 0]);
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
    const c = rica(), p = erguer(c, 'mineradora'), s = c.sucata;
    expect(anda(c, HORA, true).escavada).toBeCloseTo(40); expect(recolher(c, 'caixa', 0)).toEqual({ quanto: 40, moeda: 'sucata' }); expect(c.sucata).toBe(s + 40);
    expect(anda(c, 3 * HORA, false).escavada).toBeCloseTo(60);
    anda(c, 10 * HORA, false); expect(p.guardado).toBe(160); expect(cacamba(1)).toBe(160);
    expect(anda(c, HORA, true).escavada).toBe(0); expect(escavaPorHora(2, true)).toBeCloseTo(84);
  });
});

describe('separar plástico e metal', () => {
  it('hoje sai tudo em sucata, em qualquer prefeitura', () => { const c = rica(); for (c.prefeitura = 1; c.prefeitura < 4; c.prefeitura++) expect(separar(c, 80)).toBe(80); expect(c.recursos).toMatchObject({ plastico: 0, metal: 0 }); });
  it('quando os dois existirem, começa na varanda e não perde nem inventa peça', () => {
    const c = rica(), parte = { ...SEPARA, plastico: 0.25, metal: 0.1 };
    expect(separar(c, 80, parte)).toBe(80); c.prefeitura = 2; expect(separar(c, 77, parte)).toBe(77 - 19 - 7); expect(c.recursos).toMatchObject({ plastico: 19, metal: 7 });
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
  it('quebrada não melhora: primeiro o conserto', () => { const c = caixaPronta(); em(c, { area: 'caixa', lote: 0 }).quebrado = true; expect(melhorar(c, 'caixa', 0)).toBe(false); });
});

describe('reforma', () => {
  it('por 60 bolinhas o barraco vira casa, com o mesmo morador, o mesmo nível e o que estava na porta', () => {
    const c = caixaPronta(), p = em(c, { area: 'caixa', lote: 0 }); melhorar(c, 'caixa', 0); p.guardado = 5.5; p.quebrado = true; const { morador } = p, renda = rendaPorHora(c); c.bolinhas = REFORMA - 1;
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(false); c.bolinhas = REFORMA; const { sucata } = c;
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(true); expect([c.bolinhas, c.sucata]).toEqual([0, sucata]);
    expect(p).toMatchObject({ tipo: 'casa', modelo: 'papelao', nivel: 2, morador, guardado: 5.5, quebrado: false }); expect(rendaPorHora(c)).toBeGreaterThan(renda);
    expect(reformar(c, 'caixa', 0, 'papelao')).toBe(false); expect(reformar(c, 'caixa', 1, 'papelao')).toBe(false); // mineradora não vira casa
  });
});

describe('terreno novo', () => {
  it('as abas só abrem com a caixa cheia, na ordem que o jogador quiser, por 20, 60 e 150', () => {
    const c = rica(); for (let i = 0; i < 5; i++) erguer(c, 'barraco');
    expect(ABAS.some((a) => podeAbrirAba(c, a))).toBe(false); expect(abrirAba(c, 'direita')).toBe(false);
    erguer(c, 'mineradora'); expect(caixaCheia(c)).toBe(true); expect(c.prefeitura).toBe(1);
    const gastou = (['direita', 'fundos', 'esquerda'] as const).map((a) => { const s = c.sucata; expect(abrirAba(c, a)).toBe(true); expect(abrirAba(c, a)).toBe(false); return s - c.sucata; });
    expect(gastou).toEqual([20, 60, 150]); expect(precoDaAba(c)).toBeNull();
    for (const a of ABAS) { expect(c.areas[a]).toHaveLength(4); erguer(c, 'barraco', a); }
  });
  it('a prefeitura 2 custa 200 de sucata e abre a varanda; a 3 custa 20.000 bolinhas e ainda está em obras', () => {
    const c = nova(); c.sucata = 199; expect(subirPrefeitura(c)).toBeNull(); c.sucata = 200; c.bolinhas = 0;
    expect(subirPrefeitura(c)).toBe('varanda'); expect(c).toMatchObject({ sucata: 0, prefeitura: 2 }); expect(c.areas.varanda).toHaveLength(AREAS.varanda.lotes);
    expect(precoDeConstruir('casa', 'varanda')).toEqual({ quanto: 150, moeda: 'bolinhas' });
    c.bolinhas = 1e6; expect(prefeituraPronta(c)).toBe(false); expect(subirPrefeitura(c)).toBeNull(); expect(c.bolinhas).toBe(1e6);
    expect(PREFEITURA[2]).toMatchObject({ preco: 20000, moeda: 'bolinhas' });
  });
});

describe('quebras', () => {
  it('sucata quebra na metade do tempo da casa, e o conserto dela custa e demora metade', () => {
    const c = rica(); erguer(c, 'barraco'); erguer(c, 'barraco'); povoar(c); reformar(c, 'caixa', 1, 'papelao'); const [barraco, casa] = [em(c, { area: 'caixa', lote: 0 }), em(c, { area: 'caixa', lote: 1 })];
    expect(anda(c, QUEBRA.dura - MINUTO).quebraram).toEqual([]); expect(anda(c, 2 * MINUTO).quebraram).toEqual([{ area: 'caixa', lote: 0 }]);
    expect([barraco.quebrado, casa.quebrado]).toEqual([true, false]);
    expect(precoDoRemendo(casa).quanto).toBe(2 * precoDoRemendo(barraco).quanto); expect(marteladas(casa)).toBe(2 * marteladas(barraco));
    anda(c, QUEBRA.dura); expect(casa.quebrado).toBe(true);
  });
  it('quebrada rende metade, não perde nada e volta ao normal com o conserto', () => {
    const c = caixaPronta(), p = em(c, { area: 'caixa', lote: 0 }), renda = rendaPorHora(c); p.guardado = 7; p.quebrado = true;
    expect(forca(p)).toBe(QUEBRA.rende); expect(rendaPorHora(c)).toBeCloseTo(renda - 2); expect(guardado(c, 'bolinhas')).toBeGreaterThanOrEqual(7);
    const custo = precoDoRemendo(p); c.sucata = custo.quanto - 1; expect(remendar(c, 'caixa', 0)).toBe(false); c.sucata = custo.quanto; expect(remendar(c, 'caixa', 0)).toBe(true);
    expect(c.sucata).toBe(0); expect(rendaPorHora(c)).toBeCloseTo(renda); expect(remendar(c, 'caixa', 0)).toBe(false);
  });
  it('nunca mais que três ao mesmo tempo, com um respiro depois de cada uma', () => {
    const c = papelaoCheio(); anda(c, 100 * HORA, false); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
    const { area, lote } = quebrados(c)[0]; remendar(c, area, lote); expect(anda(c, QUEBRA.respiro - MINUTO).quebraram).toEqual([]); anda(c, 2 * MINUTO); expect(quebrados(c)).toHaveLength(QUEBRA.juntas);
  });
  it('na primeira partida nada quebra', () => { const c = papelaoCheio(); expect(anda(c, 90 * MINUTO).quebraram).toEqual([]); });
});
