// As cartas da rodada 4: prazo de dez minutos, greve, saídas para tudo e a mudança de quem já tinha cartas.
import { describe, expect, it } from 'vitest';
import { cobrar } from '../src/regras/casa';
import { casaDe, sucata, type Carta, type Cidade, type Morador } from '../src/regras/cidade';
import { LISTA_DE_COMODOS, LISTA_DE_PROBLEMAS, MEDIACOES, PERSONAGENS, QUEIXAS, TIPOS, type Problema, type Tipo } from '../src/regras/conteudo';
import { conferir, dica, emRelogio, incomodos, ler, queixaDe, queixas, reclamar } from '../src/regras/correio';
import { rua } from '../src/regras/humor';
import { CARTAS_NUMEROS as N, CASA, DIA, MINUTO, SEGUNDO } from '../src/regras/precos';
import { julgarBriga, principal, resolver, saidas } from '../src/regras/saidas';
import { darAparelho, valor } from '../src/regras/relacoes';
import { abrir, passar } from '../src/regras/tempo';
import { quebrarComodo } from '../src/regras/vida';
import { anda, casa, nova, papelaoCheio, poe, rica } from './ajuda';

const OS_NOVE = TIPOS.filter((t) => t !== 'soldado');
const contra = (t: Tipo): Tipo => PERSONAGENS[t].desafeto;
/** Uma cidade em que só este problema existe, com o morador que reclama. Já passou da carta de treino. */
function com(t: Tipo, q: Problema): { c: Cidade; m: Morador } {
  const c = rica(); c.marcos.push('treino', 'primeiraCarta'); c.partida.carta = 1e12; c.snow.espera = 1e12; const { p, m } = casa(c, 'encomenda', 0, t); m.humor = 70;
  const outro = q === 'vizinho' ? contra(t) : 'urso'; if (q === 'vizinho' || q === 'barulho') { const v = casa(c, 'encomenda', 1, outro === 'soldado' ? 'urso' : outro); if (q === 'barulho') v.p.utensilios[0] = 'karaoke'; }
  if (q !== 'casa') p.comodos.sala.nivel = 2; else m.consertado = -10 * DIA;
  if (q === 'imposto') { m.imposto = 1.3; } if (q === 'comodo') quebrarComodo(c, { area: 'encomenda', lote: 0, predio: p }, 'telhado'); if (q === 'coco') p.coco = 0; if (q === 'formigas') p.comodos.quintal.quebrou = 0;
  if (q === 'desejo') m.desejo = { quer: { utensilio: 'gnomo' }, desde: 0, inveja: null };
  return { c, m };
}
/** A carta deste problema, escrita agora. */
function carta(t: Tipo, q: Problema): { c: Cidade; m: Morador; k: Carta } {
  const { c, m } = com(t, q); for (const x of c.moradores) if (x !== m) x.queixou = Object.fromEntries(LISTA_DE_PROBLEMAS.map((p) => [p, 0])); m.queixou = Object.fromEntries(LISTA_DE_PROBLEMAS.filter((p) => p !== q).map((p) => [p, 0]));
  const k = reclamar(c); if (!k) throw new Error(`${t} não escreveu sobre ${q}`); return { c, m, k };
}

describe('toda reclamação tem solução', () => {
  const casos = OS_NOVE.flatMap((t) => LISTA_DE_PROBLEMAS.filter((q) => q !== 'vizinho' || contra(t) !== 'soldado').map((q) => [t, q] as const));
  it.each(casos)('%s, %s: texto, P.S. e botão', (t, q) => {
    const { c, m, k } = carta(t, q); expect(k).toMatchObject({ de: m.id, problema: q, resta: q === 'desejo' ? null : N.prazo }); expect(k.texto.length).toBeGreaterThan(8); expect(k.texto).not.toMatch(/\{/);
    const ps = dica(c, k)!; expect(ps.length).toBeGreaterThan(8); expect(ps).not.toMatch(/[{}]/); const s = principal(c, k)!; expect(s.trava).toBeNull(); expect(s.preco.reduce((n, p) => n + p.quanto, 0)).toBeLessThanOrEqual(10);
    expect(new Set(saidas(c, k).map((x) => x.id)).size).toBe(saidas(c, k).length);
  });
  it('qualquer saída que se faz na hora fecha a carta e acaba com a greve, mesmo vencida', () => {
    let quantas = 0;
    for (const [t, q] of casos) for (const { id, como } of (() => { const { c, k } = carta(t, q); return saidas(c, k).filter((s) => !s.trava); })()) {
      if (como !== 'faz') continue; const { c, m, k } = carta(t, q); anda(c, N.prazo + SEGUNDO); expect(m.greve, `${t} ${q}`).toBe(true); expect(resolver(c, k.id, id), `${t} ${q} ${id}`).not.toBeNull(); expect(c.cartas).not.toContain(k); expect(m.greve, `${t} ${q} ${id}`).toBe(false); expect(m.porCarta).toBeUndefined();
      // e não volta: a greve acabou de verdade, e o assunto descansa um dia
      anda(c, 30 * MINUTO); expect(m.greve, `${t} ${q} ${id} voltou`).toBe(false); expect(c.cartas.some((x) => x.de === m.id && x.problema === q)).toBe(false); quantas++;
    }
    expect(quantas).toBeGreaterThan(80);
  }, 30_000);
  it('todo tipo tem P.S. para cada problema, e cada dupla de desafetos tem duas mediações', () => {
    for (const t of OS_NOVE) for (const q of LISTA_DE_PROBLEMAS) expect(QUEIXAS[t]!.ps[q], `${t} ${q}`).toBeTruthy();
    for (const t of OS_NOVE) { const d = contra(t); expect(MEDIACOES.filter((x) => (x.de === t && x.em === d) || (x.de === d && x.em === t)).length, `${t} e ${d}`).toBeGreaterThanOrEqual(2); }
  });
  it('a mediação só existe com briga aberta, vale 10 e fecha a carta qualquer que seja a resposta', () => {
    const { c, m, k } = carta('urso', 'vizinho'), outro = c.moradores.find((x) => x.id === k.alvo)!, v = valor(c, m, outro); expect(julgarBriga(c, outro.id, m.id)).toEqual([k]); expect(valor(c, m, outro)).toBe(v + 10); expect(c.cartas).toEqual([]); expect(julgarBriga(c, m.id, outro.id)).toBeNull();
  });
  it('o aparelho da dupla acaba com a pirraça: não há mais do que reclamar', () => { const { c, m } = com('urso', 'vizinho'), p = c.moradores.find((x) => x !== m)!; expect(incomodos(c, { ...casaDe(c, m.id)! }, m, rua(c)).some((q) => q.problema === 'vizinho')).toBe(true); darAparelho(c, m, p); expect(incomodos(c, casaDe(c, m.id)!, m, rua(c)).some((q) => q.problema === 'vizinho')).toBe(false); });
});

describe('o relógio', () => {
  it('dez minutos de jogo aberto, e greve', () => { const { c, m, k } = carta('robo', 'comodo'); anda(c, 9 * MINUTO); expect(emRelogio(k.resta!)).toBe('1:00'); expect(m.greve).toBe(false); const p = anda(c, MINUTO); expect(p.venceram).toEqual([m.id]); expect(m).toMatchObject({ greve: true, porCarta: true }); });
  it('com o jogo fechado ou com a carta aberta na tela, não anda', () => { const { c, k } = carta('robo', 'comodo'); anda(c, DIA, false); expect(k.resta).toBe(N.prazo); passar(c, c.visto + 5 * MINUTO, true, true); expect(k.resta).toBe(N.prazo); });
  it('consertar por fora também fecha a carta', () => { const { c, m, k } = carta('boneca', 'comodo'); ler(c, k.id); expect(c.cartas).toContain(k); casaDe(c, m.id)!.predio.comodos.telhado.quebrou = null; expect(conferir(c, true).resolvidas).toEqual([k]); });
  it('a primeira carta da cidade ensina: vence e não vira greve', () => { const { c, m } = com('urso', 'comodo'); c.marcos = []; const k = reclamar(c)!; expect(k.treino).toBe(true); anda(c, 2 * N.prazo); expect(m.greve).toBe(false); });
  it('no máximo duas abertas e uma por casa, três por partida, mesmo contando as vencidas', () => {
    const c = papelaoCheio(); c.marcos.push('treino', 'primeiraCarta'); for (const m of c.moradores) { const x = casaDe(c, m.id)!; quebrarComodo(c, x, 'telhado'); quebrarComodo(c, x, 'sala'); }
    let chegaram = 0; for (let i = 0; i < 60 * 20; i++) { const p = anda(c, 3 * SEGUNDO); chegaram += p.cartas.filter((k) => k.resta !== null).length; expect(queixas(c).length).toBeLessThanOrEqual(N.abertas); expect(new Set(c.cartas.map((k) => k.de)).size).toBe(c.cartas.length); }
    expect(chegaram).toBe(2); expect(c.moradores.filter((m) => m.porCarta)).toHaveLength(2);
    // resolvidas as duas, cabe só mais uma nesta partida
    for (const k of [...queixas(c)]) resolver(c, k.id, 'consertar'); for (let i = 0; i < 400; i++) chegaram += anda(c, 3 * SEGUNDO).cartas.filter((k) => k.resta !== null).length; expect(chegaram).toBe(3);
    abrir(c); expect(c.partida.cartas).toBe(queixas(c).length);
  });
  it('a mesma casa não repete o mesmo motivo em 24 horas', () => { const { c, m, k } = carta('urso', 'comodo'); resolver(c, k.id, 'consertar'); quebrarComodo(c, casaDe(c, m.id)!, 'telhado'); m.queixou = { ...m.queixou, casa: 0 }; expect(reclamar(c)).toBeNull(); c.relogio += DIA; expect(reclamar(c)?.problema).toBe('comodo'); });
  it('imposto que derruba a felicidade abaixo de 20 ainda vira greve na hora, com a carta já vencida', () => { const { c, m } = com('urso', 'desejo'); cobrar(c, m.id, 2); expect(m.greve).toBe(true); const k = queixaDe(c, m.id)!; expect(k).toMatchObject({ problema: 'imposto', resta: 0 }); expect(resolver(c, k.id, 'baixar')).not.toBeNull(); expect(m.greve).toBe(false); });
  it('sem sucata, a saída não acontece e a carta fica', () => { const { c, k } = carta('urso', 'comodo'); poe(c, CASA.conserto - 1); expect(resolver(c, k.id, 'consertar')).toBeNull(); expect(c.cartas).toContain(k); expect(sucata(c)).toBe(CASA.conserto - 1); });
  it('uma partida de dez minutos numa cidade comum tem de uma a três cartas', () => {
    const conta: number[] = []; for (let s = 1; s <= 12; s++) { const c = papelaoCheio(); c.id = `c${s}`; c.marcos.push('treino', 'primeiraCarta'); for (const [i, m] of c.moradores.entries()) { m.tipo = OS_NOVE[(i + s) % 9]; m.humor = 60; } anda(c, 8 * 3_600_000, false); abrir(c); let n = 0; for (let i = 0; i < 200; i++) n += anda(c, 3 * SEGUNDO).cartas.filter((k) => k.resta !== null).length; conta.push(n); }
    expect(Math.min(...conta), conta.join()).toBeGreaterThanOrEqual(1); expect(Math.max(...conta), conta.join()).toBeLessThanOrEqual(3);
  });
  it('cômodos: nenhum conserto deixa a casa pior', () => { const { c, m, k } = carta('dinossauro', 'comodo'); resolver(c, k.id, 'consertar'); expect(LISTA_DE_COMODOS.every((q) => casaDe(c, m.id)!.predio.comodos[q].quebrou === null)).toBe(true); });
});
describe('a cidade nova aprende', () => { it('nenhuma greve de carta antes da primeira resolvida ou vencida', () => { const c = nova(); expect(c.marcos).not.toContain('treino'); }); });
