import { describe, expect, it } from 'vitest';
import { Partida, type Acontecimento } from '../src/partida';
import { faltaConsertar } from '../src/regras/cidade';
import { HORA, MINUTO } from '../src/regras/precos';

const T0 = 1_800_000_000_000;
function comeco(nome = 'Vila') {
  const p = new Partida(), houve: Acontecimento[] = []; let hora = T0, gravou = 0;
  p.agora = () => hora; p.aoMudar = () => { gravou++; }; p.comecar(nome); p.ouvir((a) => houve.push(a));
  return { p, houve, c: p.cidade!, anda: (ms: number) => { hora += ms; }, gravacoes: () => gravou };
}
/** Cava até aparecer alguém quebrado. */
const acharAlguem = (p: Partida) => { for (let i = 0; i < 11 && !p.cidade!.oficina.length; i++) p.cavar(); return p.cidade!.oficina[0]; };

describe('partida', () => {
  it('sem cidade na mesa, nada acontece e nada quebra', () => {
    const p = new Partida();
    expect([p.cavar(), p.recolher(0), p.construir(0, 'papelao'), p.comprar('martelo'), p.entregar(1), p.darCorda(1), p.derrubar(), p.passar(), p.voltar(), p.faltar(HORA), p.achar(1), p.marcar('x')]).toEqual([null, 0, false, false, null, 0, 0, null, null, null, null, false]);
  });
  it('cada ação avisa o que houve, e o que importa vai para o disco', () => {
    const { p, houve, c, gravacoes } = comeco(), s = acharAlguem(p), g = gravacoes();
    expect(houve.every((a) => a.que === 'cavou')).toBe(true); expect(g).toBeGreaterThan(1);
    p.construir(3, 'carretel'); for (const e of faltaConsertar(s)) p.consertar(s.id, e);
    const r = p.entregar(s.id)!;
    expect(houve.slice(-4).map((a) => a.que).filter((q) => q !== 'cavou')).toEqual(['construiu', ...s.estragos.map(() => 'consertou'), 'entregou'].slice(-4));
    expect(r.entrega).toEqual({ que: 'mora', area: 'caixa', lote: 3, bolinhas: 0 }); expect(c.moradores[0].nome).toBe(s.quem.nome); expect(gravacoes()).toBeGreaterThan(g);
  });
  it('conserto parado no meio continua de onde estava, e só entrega quando acaba', () => {
    const { p, c } = comeco(), s = acharAlguem(p); expect(s.estragos.length).toBeGreaterThan(1);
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
    const { p, c, anda } = comeco(); c.snow.restam = 0;
    anda(2 * MINUTO); p.voltar(); expect(c.snow.restam).toBe(0);
    anda(20 * MINUTO); p.voltar(); expect(c.snow.restam).toBeGreaterThan(0);
  });
  it('relógio do aparelho para trás não congela a cidade nem tira nada', () => {
    const { p, c, anda } = comeco(); p.cavar(); const b = c.bolinhas;
    anda(-30 * HORA); expect(p.passar()!.tempo).toBe(0); expect(c.bolinhas).toBe(b);
    anda(HORA); expect(p.passar()!.tempo).toBe(HORA);
  });
  it('faltar anda o tempo da cidade sem mexer no relógio do aparelho', () => { const { p, c } = comeco(), r = c.relogio; expect(p.faltar(48 * HORA)!.tempo).toBe(48 * HORA); expect(c.relogio - r).toBe(48 * HORA); expect(c.visto).toBe(T0); });
});
