import { reclamar } from '../src/regras/correio';
import { describe, expect, it } from 'vitest';
import { Partida, type Acontecimento } from '../src/partida';
import { faltaConsertar } from '../src/regras/oficina';
import { LISTA_DE_COMODOS } from '../src/regras/conteudo';
import { gente, poe } from './ajuda';
import { HORA, MINUTO } from '../src/regras/precos';

const T0 = 1_800_000_000_000;
function comeco(nome = 'Vila') {
  const p = new Partida(), houve: Acontecimento[] = []; let hora = T0, gravou = 0;
  p.agora = () => hora; p.aoMudar = () => { gravou++; }; p.comecar(nome); p.ouvir((a) => houve.push(a));
  return { p, houve, c: p.cidade!, anda: (ms: number) => { hora += ms; }, gravacoes: () => gravou };
}
/** Cava até aparecer alguém quebrado. */
const acharAlguem = (p: Partida) => { for (let i = 0; i < 11; i++) p.cavar(); p.cidade!.oficina = []; p.cidade!.temOficina = true; p.cidade!.monte = { punhados: 9, cavados: 12, seco: 9 }; p.cavar(); const s = p.cidade!.oficina[0]; s.quem.tipo = 'urso'; s.quem.cores = {}; s.estragos = ['sujo', 'descosturado']; return s; };

describe('partida', () => {
  it('sem cidade na mesa, nada acontece e nada quebra', () => {
    const p = new Partida();
    const aqui = { area: 'encomenda', lote: 0 } as const;
    expect([p.cavar(), p.catar(1), p.recolher(aqui), p.construir(aqui, 'barraco'), p.melhorar(aqui), p.reformar(aqui, 'papelao'), p.remendar(aqui), p.abrirCaixa('sapato'), p.subirPrefeitura(), p.comprar('martelo'), p.entregar(1), p.darCorda(1), p.passar(), p.voltar(), p.faltar(HORA), p.achar(1), p.marcar('x')]).toEqual([null, 0, null, false, false, false, false, false, null, false, null, 0, null, null, null, null, false]);
  });
  it('cada ação avisa o que houve, e o que importa vai para o disco', () => {
    const { p, houve, c, gravacoes } = comeco(), s = acharAlguem(p), g = gravacoes();
    expect(houve.every((a) => a.que === 'cavou')).toBe(true); expect(g).toBeGreaterThan(1);
    poe(c, 10); p.construir({ area: 'encomenda', lote: 3 }, 'barraco'); for (const e of faltaConsertar(s)) p.consertar(s.id, e);
    const r = p.entregar(s.id)!;
    expect(houve.slice(-4).map((a) => a.que).filter((q) => q !== 'cavou')).toEqual(['construiu', ...s.estragos.map(() => 'consertou'), 'entregou'].slice(-4));
    expect(r.entrega).toMatchObject({ que: 'espera' }); expect(c.esperando).toHaveLength(1); expect(gravacoes()).toBeGreaterThan(g);
  });
  it('cada obra diz onde foi e quanto custou, e a que não deu certo não avisa nada', () => {
    const { p, houve, c } = comeco(), onde = { area: 'encomenda', lote: 0 } as const, custos = () => houve.splice(0).flatMap((a) => ('custou' in a && a.custou && typeof a.custou === 'object' && 'moeda' in a.custou ? [`${a.que} ${a.custou.quanto} ${a.custou.moeda}`] : [])); poe(c, 1000); c.bolinhas = 60; gente(c, 'mecanico'); houve.length = 0;
    p.construir(onde, 'barraco'); p.construir(onde, 'barraco'); p.melhorar(onde); p.reformar(onde, 'papelao'); p.reformar(onde, 'papelao'); p.remendar(onde); p.construir({ area: 'encomenda', lote: 1 }, 'mineradora'); c.areas.encomenda![1]!.quebrado = true; p.remendar({ area: 'encomenda', lote: 1 }); p.abrirCaixa('pizza');
    expect(custos()).toEqual(['construiu 10 sucata', 'melhorou 15 sucata', 'reformou 60 bolinhas', 'construiu 15 sucata', 'remendou 3 sucata']);
    for (let i = 2; i < 6; i++) p.construir({ area: 'encomenda', lote: i }, 'barraco'); houve.length = 0; expect(p.subirPrefeitura()).toBeNull(); expect(p.abrirCaixa('sapato')).toBe(true); expect(p.abrirCaixa('cereal')).toBe(true); for (const l of Object.values(c.areas)) for (const x of l) if (x) x.nivel = 3; expect(p.subirPrefeitura()).toBe(2); expect(p.subirPrefeitura()).toBeNull();
    expect(custos()).toEqual(['caixa 30 sucata', 'caixa 150 sucata', 'prefeitura 200 sucata']);
  });
  it('catar e recolher avisam o que veio', () => {
    const { p, houve, c, anda } = comeco(), m = c.quintal.montinhos[0]; expect(p.catar(m.id)).toBe(m.vale); expect(p.catar(m.id)).toBe(0); expect(houve.filter((a) => a.que === 'catou')).toHaveLength(1);
    poe(c, 15); p.construir({ area: 'encomenda', lote: 2 }, 'mineradora'); anda(HORA); p.passar(); expect(p.recolher({ area: 'encomenda', lote: 2 })).toEqual({ quanto: 120, moeda: 'sucata' }); expect(houve.at(-1)).toMatchObject({ que: 'recolheu', onde: { area: 'encomenda', lote: 2 }, veio: { quanto: 120, moeda: 'sucata' } });
  });
  it('conserto parado no meio continua de onde estava, e só entrega quando acaba', () => {
    const { p, c } = comeco(), s = acharAlguem(p);
    expect(p.consertar(s.id, s.estragos[0])).toBe(s.estragos[1]); expect(p.entregar(s.id)).toBeNull(); expect(c.oficina).toHaveLength(1);
    const outra = new Partida(); outra.agora = () => T0; outra.carregar(JSON.parse(JSON.stringify(p.salvo)));
    expect(faltaConsertar(outra.cidade!.oficina[0])).toEqual(s.estragos.slice(1));
  });
  it('pintar muda só o pedaço pedido, e a cor de fábrica apaga a tinta', () => {
    const { p } = comeco(), b = acharAlguem(p).quem;
    p.pintar(b, 'corpo', '#2f7de1'); p.pintar(b, 'touca', '#ffc629'); p.pintar(b, 'corpo', null);
    expect(p.achar(b.id)!.cores).toEqual({ touca: '#ffc629' });
  });
  it('o relógio que anda a cada quarto de segundo não grava à toa', () => { const { p, anda, gravacoes } = comeco(), g = gravacoes(); for (let i = 0; i < 40; i++) { anda(250); p.passar(); } expect(gravacoes()).toBe(g); });
  it('voltar depois de um tempo conta como visita; piscar a tela, não', () => {
    const { p, c, anda } = comeco(); c.snow.cartas = 1;
    anda(2 * MINUTO); p.voltar(); expect(c.snow.cartas).toBe(1);
    anda(20 * MINUTO); p.voltar(); expect(c.snow.cartas).toBe(0);
  });
  it('relógio do aparelho para trás não congela a cidade nem tira nada', () => {
    const { p, c, anda } = comeco(); p.cavar(); const b = c.bolinhas;
    anda(-30 * HORA); expect(p.passar()!.tempo).toBe(0); expect(c.bolinhas).toBe(b);
    anda(HORA); expect(p.passar()!.tempo).toBe(HORA);
  });
  it('faltar anda o tempo da cidade sem mexer no relógio do aparelho', () => { const { p, c } = comeco(), r = c.relogio; expect(p.faltar(48 * HORA)!.tempo).toBe(48 * HORA); expect(c.relogio - r).toBe(48 * HORA); expect(c.visto).toBe(T0); });
  it('morador: do banco para a casa, imposto, cômodo e carta, cada um com o seu aviso', () => {
    const { p, houve, c } = comeco(), onde = { area: 'encomenda', lote: 0 } as const; poe(c, 200); houve.length = 0; expect(p.construirOficina()).toBe(true); p.construir(onde, 'barraco'); const s = p.fabricar('robo')!; p.consertar(s.id, 'desmontado'); p.entregar(s.id);
    expect(p.morar(s.quem.id, onde)).toBe(true); expect(p.morar(s.quem.id, onde)).toBe(false); expect(p.cobrar(s.quem.id, 0.5)).toBe(0.5); expect(p.reformarComodo(onde, 'sala')).toBe(true); p.forcar('quebrar'); const k = LISTA_DE_COMODOS.find((x) => c.areas.encomenda![0]!.comodos[x].quebrou !== null)!; const carta = reclamar(c)!; expect(carta.comodo).toBe(k); expect(p.ler(carta.id)?.lida).toBe(true); expect(p.resolver(carta.id, 'consertar')).not.toBeNull(); expect(c.cartas).toHaveLength(0); expect(c.areas.encomenda![0]!.comodos[k].quebrou).toBeNull();
    expect(houve.map((a) => a.que).filter((q) => q !== 'passou')).toEqual(['oficina', 'construiu', 'fabricou', 'consertou', 'entregou', 'mudouDeCasa', 'imposto', 'comodo', 'mudou', 'leu', 'mudou', 'resolveu']);
  });
  it('subir o imposto na hora de recolher fecha a conta antiga antes', () => { const { p, c, anda } = comeco(), onde = { area: 'encomenda', lote: 0 } as const; poe(c, 100); p.construirOficina(); p.construir(onde, 'barraco'); const s = p.fabricar('robo')!; p.consertar(s.id, 'desmontado'); p.entregar(s.id); p.morar(s.quem.id, onde); p.recolher(onde); anda(10 * HORA); p.cobrar(s.quem.id, 2); const n = c.areas.encomenda![0]!.guardado; expect(n).toBeCloseTo(20, 0); p.passar(); expect(c.areas.encomenda![0]!.guardado).toBeCloseTo(n, 5); });
});
