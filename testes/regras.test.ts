import { describe, expect, it } from 'vitest';
import { BRINQUEDOS, CIDADES, COISAS, ESTRAGOS, FERRAMENTA, TIPOS, type Estrago } from '../src/regras/conteudo';
import { AREAS, CONSERTO, CORDA, DIA, FERRAMENTAS, HORA, MINUTO, MONTE, PREFEITURA, RENDA, SNOW } from '../src/regras/precos';
import { guardado, lotesLivres, moradias, moradorDe, precoDoNivel, rendaDoNivel, rendaPorHora, type Cidade } from '../src/regras/cidade';
import { construir, recolher } from '../src/regras/obras';
import { batizar, cavar, comprar, consertar, darCorda, derrubar, entregar, estragosPossiveis, faltaConsertar, filaCheia, snowPronta, vagas, valorDoConserto, type Achado } from '../src/regras/oficina';
import { abrir } from '../src/regras/tempo';
import { proximoPasso } from '../src/regras/guia';
import { anda, caixaPronta, consertarTudo, em, erguer, nova, papelaoCheio, povoar, rica } from './ajuda';

/** Esvazia o monte e conserta quem sair dele. */
const garimpar = (c: Cidade): void => { while (!filaCheia(c) && cavar(c)) { /* até acabar ou encher a fila */ } consertarTudo(c); };
/** A cidade depois da primeira partida: o monte vazio, três moradores e o Trambolho com corda. */
function primeiraPartida(semente = 5): Cidade { const c = nova(semente); c.sucata = 30; for (let i = 0; i < 3; i++) erguer(c, 'barraco'); for (let k = 0; k < 6; k++) garimpar(c); darCorda(c, 4); return c; }

describe('primeira partida', () => {
  it('o monte ensina uma coisa de cada vez: sucata, o urso e um teto para ele', () => {
    const c = nova();
    expect(proximoPasso(c)).toBe('catar');
    c.sucata = 10; expect(proximoPasso(c)).toBe('construir');
    const casa = construir(c, 'caixa', 2, 'barraco')!;
    expect(c.sucata).toBe(0); expect(proximoPasso(c)).toBe('cavar');
    const saiu: string[] = [];
    for (let i = 0; i < 3; i++) saiu.push((cavar(c) as Achado).que);
    expect(saiu).toEqual(['sucata', 'sucata', 'brinquedo']);
    expect(c.oficina[0]).toMatchObject({ quem: { tipo: 'urso', cores: {} }, estragos: ['sujo', 'descosturado'] });
    expect(proximoPasso(c)).toBe('consertar');
    expect(entregar(c, c.oficina[0].id)).toBeNull(); // ainda falta consertar
    expect(consertar(c, c.oficina[0].id, 'sujo')).toBe('descosturado');
    expect(consertar(c, c.oficina[0].id, 'descosturado')).toBeNull();
    expect(entregar(c, c.oficina[0].id)).toMatchObject({ que: 'mora', area: 'caixa', lote: 2, bolinhas: 0, sucata: 2 * CONSERTO.sobra });
    expect(moradorDe(c, casa)?.tipo).toBe('urso');
    // o primeiro aluguel vem na hora
    expect(guardado(c, 'bolinhas')).toBe(4);
    expect(recolher(c, 'caixa', 2)).toEqual({ quanto: 4, moeda: 'bolinhas' });
    expect(recolher(c, 'caixa', 2)).toBeNull();
  });
  it('sem teto, o brinquedo consertado espera e se muda para o primeiro barraco', () => {
    const c = nova(); for (let i = 0; i < 3; i++) cavar(c);
    for (const e of faltaConsertar(c.oficina[0])) consertar(c, c.oficina[0].id, e);
    expect(entregar(c, c.oficina[0].id)).toMatchObject({ que: 'espera' }); expect(c.esperando).toHaveLength(1);
    c.sucata = 25; erguer(c, 'mineradora'); expect(c.esperando).toHaveLength(1); // mineradora não abriga ninguém
    expect(moradorDe(c, erguer(c, 'barraco'))?.tipo).toBe('urso'); expect(c.esperando).toHaveLength(0);
  });
  it('termina com três moradores e a máquina trabalhando, seja qual for a sorte', () => {
    for (let s = 1; s < 60; s++) {
      const c = primeiraPartida(s * 131);
      expect(c.moradores.length).toBe(3);
      expect(c.maquina).toMatchObject({ pronta: true, corda: CORDA.cheia });
      expect(c.monte.punhados).toBe(0);
      expect(c.moradores.every((m) => BRINQUEDOS[m.tipo].moraDesde <= 1)).toBe(true);
    }
  });
});

describe('bolinhas', () => {
  it('moradia vazia não rende, e a ocupada rende o combinado', () => {
    const c = rica(); erguer(c, 'barraco');
    expect(rendaPorHora(c)).toBe(0);
    expect(rendaPorHora(povoar(c))).toBeCloseTo(4);
    expect(rendaDoNivel('caixa', 1)).toBe(6); expect(rendaDoNivel('varanda', 1)).toBe(25);
    expect(rendaDoNivel('caixa', 3)).toBeCloseTo(6 * 3 * 1.05 ** 2);
    expect(rendaDoNivel('caixa', 3, 'barraco')).toBeCloseTo(4 * 3 * 1.05 ** 2);
    expect(precoDoNivel('casa', 'caixa', 3).quanto).toBe(Math.round(20 * 1.45 ** 2));
  });
  it('a manutenção só aparece quando a cidade tem prefeitura maior, e é porcentagem', () => {
    const c = caixaPronta(); expect(rendaPorHora(c)).toBeCloseTo(12); c.prefeitura = 2;
    expect(rendaPorHora(c)).toBeCloseTo(12 * (1 - 6 * RENDA.manutencao));
  });
  it('ferramenta é comprada uma vez só e abre estragos novos', () => {
    const c = nova(); c.bolinhas = FERRAMENTAS.martelo - 1;
    expect(estragosPossiveis(c, 'robo')).toEqual(['sujo', 'desmontado']);
    expect(comprar(c, 'martelo')).toBe(false);
    c.bolinhas = 1000;
    expect(comprar(c, 'martelo')).toBe(true);
    expect(comprar(c, 'martelo')).toBe(false);
    expect(comprar(c, 'esponja')).toBe(false);
    expect(c.bolinhas).toBe(1000 - FERRAMENTAS.martelo);
    expect(estragosPossiveis(c, 'robo')).toEqual(['sujo', 'desmontado', 'amassado']);
  });
  it('recolher não cria nem some com nada', () => {
    const c = caixaPronta(), antes = c.bolinhas, sucata = c.sucata;
    anda(c, 3 * HORA);
    const porta = guardado(c, 'bolinhas'), cacamba = guardado(c, 'sucata'), trouxeram = c.sucata - sucata;
    let b = 0, s = 0; for (let i = 0; i < 6; i++) { const v = recolher(c, 'caixa', i); if (v?.moeda === 'bolinhas') b += v.quanto; else if (v) s += v.quanto; }
    expect([b, s]).toEqual([porta, cacamba]);
    expect(c.bolinhas).toBe(antes + b); expect(c.sucata).toBe(sucata + trouxeram + s);
    expect(Number.isInteger(c.bolinhas) && Number.isInteger(c.sucata)).toBe(true);
  });
});

describe('tempo', () => {
  it('fechado o aluguel rende metade, e passar de uma vez é igual a passar aos pedaços', () => {
    const a = caixaPronta(), b = structuredClone(a), z = structuredClone(a);
    const [ra, rz] = [anda(a, 8 * HORA, false).aluguel, anda(z, 8 * HORA, true).aluguel];
    expect(ra).toBeCloseTo(12 * 8 * RENDA.fechado); expect(rz).toBeCloseTo(12 * 8);
    let rb = 0;
    for (let i = 0; i < 480; i++) rb += anda(b, MINUTO, false).aluguel;
    expect(rb).toBeCloseTo(ra, 4);
    expect(b.monte.punhados).toBe(a.monte.punhados);
    expect(em(b, { area: 'caixa', lote: 1 }).guardado).toBeCloseTo(em(a, { area: 'caixa', lote: 1 }).guardado, 4);
    expect(b.quintal.montinhos.reduce((s, m) => s + m.vale, 0)).toBe(a.quintal.montinhos.reduce((s, m) => s + m.vale, 0));
  });
  it('com quebras no caminho também dá no mesmo', () => {
    const a = papelaoCheio(), b = structuredClone(a);
    const pa = anda(a, 30 * HORA, false); let rb = 0; for (let i = 0; i < 1800; i++) rb += anda(b, MINUTO, false).aluguel;
    expect(pa.quebraram).toHaveLength(3); expect(rb).toBeCloseTo(pa.aluguel, 3);
    const quem = (c: Cidade) => Object.entries(c.areas).flatMap(([a, l]) => l.flatMap((p, i) => (p?.quebrado ? [`${a}${i}`] : [])));
    expect(quem(b)).toEqual(quem(a));
  });
  it('relógio atrasado não tira nada nem trava a cidade', () => {
    const c = caixaPronta(), b = c.bolinhas, p = guardado(c, 'bolinhas');
    expect(anda(c, -5 * DIA, false)).toMatchObject({ tempo: 0, aluguel: 0 });
    expect([c.bolinhas, guardado(c, 'bolinhas')]).toEqual([b, p]);
    expect(anda(c, HORA, false).aluguel).toBeGreaterThan(0);
  });
  it('a corda dura oito horas; sem ela a máquina para, mas o aluguel continua', () => {
    const c = primeiraPartida(), m = c.maquina!;
    expect(darCorda(c, 4)).toBe(0); // já está cheia
    const p = anda(c, 10 * HORA, false);
    expect(p.parou).toBe(true); expect(m.corda).toBe(0); expect(c.monte.punhados).toBe(MONTE.cabe);
    expect(p.aluguel).toBeCloseTo(12 * 10 * RENDA.fechado);
    expect(darCorda(c, 1)).toBe(CORDA.cheia / CORDA.voltas);
    expect(darCorda(c, 9)).toBe(CORDA.cheia - CORDA.cheia / CORDA.voltas);
  });
  it('o Trambolho é mais rápido com o jogo aberto, e para quando o monte enche', () => {
    const c = primeiraPartida(), d = structuredClone(c);
    anda(c, 61 * MINUTO, false); expect(c.monte.punhados).toBe(3);
    anda(d, 2 * CORDA.punhadoAberto + 1000, true); expect(d.monte.punhados).toBe(2);
    anda(c, 6 * HORA, false); expect(c.monte.punhados).toBe(MONTE.cabe);
  });
  it('ausência de 1 hora, 2 dias e 10 dias: ninguém some, nada fica negativo e nada estoura', () => {
    for (const falta of [HORA, 2 * DIA, 10 * DIA]) {
      const c = papelaoCheio(), nomes = c.moradores.map((m) => m.nome), b = c.bolinhas, s = c.sucata, n = moradias(c).length;
      anda(c, falta, false);
      expect(c.moradores.map((m) => m.nome)).toEqual(nomes);
      expect([c.bolinhas, c.sucata]).toEqual([b, s]);
      expect(c.oficina.length).toBeLessThanOrEqual(CONSERTO.fila + 1);
      expect(c.monte.punhados).toBeLessThanOrEqual(MONTE.cabe);
      expect(moradias(c)).toHaveLength(n);
    }
  });
  it('de vez em quando um morador enguiça, um por vez, e nunca quem acabou de sair da oficina', () => {
    const c = caixaPronta();
    c.enguico = CONSERTO.enguico; for (const m of c.moradores) m.consertado = c.relogio;
    expect(anda(c, CONSERTO.enguico + 1).enguicou).toBeNull();
    const p = anda(c, CONSERTO.enguico + 1);
    expect(p.enguicou).not.toBeNull();
    expect(c.oficina.filter((s) => s.origem === 'morador')).toHaveLength(1);
    anda(c, 3 * CONSERTO.enguico);
    expect(c.oficina.filter((s) => s.origem === 'morador')).toHaveLength(1);
    const s = c.oficina.find((x) => x.origem === 'morador')!, antes = c.bolinhas, valor = valorDoConserto(c, s.estragos), n = c.moradores.length;
    expect(s.estragos).toHaveLength(1); // brinquedo de feira volta com um defeito só
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toMatchObject({ que: 'paga', bolinhas: valor });
    expect(c.bolinhas).toBe(antes + valor);
    expect(c.moradores).toHaveLength(n);
  });
  it('brinquedo de feira cansa antes dos outros, que voltam com o dobro de defeitos', () => {
    const c = caixaPronta(); for (const m of c.moradores) { m.raridade = 'loja'; m.tipo = 'palhaco'; m.consertado = 0; }
    c.relogio = CONSERTO.descanso * 1.5; c.enguico = 1; expect(anda(c, 10).enguicou).toBeNull();
    c.moradores[0].raridade = 'feira'; c.enguico = 1; expect(anda(c, 10).enguicou?.id).toBe(c.moradores[0].id);
    c.oficina = []; c.moradores[0].raridade = 'loja'; c.relogio = CONSERTO.descanso * 2.5; c.enguico = 1; anda(c, 10); expect(c.oficina[0].estragos).toHaveLength(2);
  });
  it('depois de três cordas inteiras a máquina pede conserto e volta a trabalhar', () => {
    const c = primeiraPartida();
    for (let i = 0; i < CONSERTO.maquinaACada; i++) { darCorda(c, 4); anda(c, 9 * HORA, false); }
    expect(c.maquina!.pronta).toBe(false);
    expect(darCorda(c, 4)).toBe(0);
    const s = c.oficina.find((x) => x.origem === 'maquina')!;
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toMatchObject({ que: 'maquina', bolinhas: 0 });
    expect(darCorda(c, 4)).toBe(CORDA.cheia);
  });
});

describe('oficina e monte', () => {
  const cheia = (): Cidade => { const c = primeiraPartida(); Object.assign(c, { sucata: 1e5, bolinhas: 1e5 }); for (const t of ['mineradora', 'torre', 'quartel'] as const) erguer(c, t); for (const a of ['esquerda', 'direita', 'fundos'] as const) c.areas[a] = Array.from({ length: 4 }, () => null); for (const { area, lote } of lotesLivres(c)) construir(c, area, lote, 'barraco'); return povoar(c); };
  const outroDia = (c: Cidade): void => { darCorda(c, 4); anda(c, 8 * HORA, false); };
  it('com a cidade cheia, o brinquedo consertado paga e vai embora', () => {
    const c = cheia(), n = c.moradores.length;
    expect(vagas(c)).toBe(0);
    outroDia(c); while (!c.oficina.some((s) => s.origem === 'monte') && cavar(c)) { /* procura */ }
    const s = c.oficina.find((x) => x.origem === 'monte')!, valor = valorDoConserto(c, s.estragos), sucata = c.sucata;
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toEqual({ que: 'paga', bolinhas: valor, sucata: s.estragos.length * CONSERTO.sobra });
    expect(c.sucata).toBe(sucata + s.estragos.length * CONSERTO.sobra); expect(c.moradores).toHaveLength(n);
  });
  it('com a caixa cheia e abas por abrir, três ainda esperam casa; o quarto paga e segue viagem', () => {
    const c = nova(); c.sucata = 100; for (const t of ['mineradora', 'mineradora', 'mineradora', 'torre', 'quartel'] as const) erguer(c, t); c.sucata = 10; povoar((erguer(c, 'barraco'), c));
    expect(vagas(c)).toBe(CONSERTO.espera);
    for (let k = 0; k < 12 && c.esperando.length < 3; k++) { garimpar(c); darCorda(c, 4); anda(c, 4 * HORA, false); }
    expect(c.esperando).toHaveLength(3); expect(vagas(c)).toBe(0);
  });
  it('robô ainda não mora: falta pilha na cidade', () => {
    for (let s = 1; s < 40; s++) { const c = primeiraPartida(s * 77); for (let k = 0; k < 6; k++) { outroDia(c); garimpar(c); } expect([...c.moradores, ...c.esperando].some((m) => m.tipo === 'robo')).toBe(false); }
  });
  it('a fila nunca passa de três e o brinquedo que não coube fica no monte', () => {
    const c = cheia();
    for (let k = 0; k < 5; k++) { outroDia(c); while (cavar(c)) { /* tudo de uma vez */ } expect(c.oficina.filter((s) => s.origem !== 'maquina').length).toBeLessThanOrEqual(CONSERTO.fila); }
    expect(c.monte.seco).toBeGreaterThan(MONTE.brinquedoACada);
    consertarTudo(c); darCorda(c, 4); anda(c, HORA, false);
    expect(cavar(c)!.que).toBe('brinquedo');
  });
  it('ferramenta nova estreia logo no primeiro brinquedo que serve', () => {
    const c = cheia(); comprar(c, 'tintas');
    for (const e of ['sujo', 'desmontado', 'descosturado', 'frouxo', 'emperrado'] as Estrago[]) if (!c.sabe.includes(e)) c.sabe.push(e);
    outroDia(c); while (!c.oficina.some((s) => s.origem === 'monte') && cavar(c)) { /* */ }
    expect(c.oficina.find((s) => s.origem === 'monte')!.estragos).toContain('desbotado');
  });
  it('dois brinquedos da cidade nunca têm o mesmo nome', () => {
    for (let s = 1; s < 30; s++) { const c = primeiraPartida(s * 311); for (let k = 0; k < 4; k++) { outroDia(c); garimpar(c); } const n = [...c.moradores, ...c.esperando, ...c.oficina.filter((x) => x.origem === 'monte').map((x) => x.quem)].map((b) => b.nome); expect(new Set(n).size).toBe(n.length); }
  });
  it('fechar e abrir o jogo não muda o que ia sair do monte', () => {
    const a = primeiraPartida(9); outroDia(a);
    const b = JSON.parse(JSON.stringify(a)) as Cidade, sai = (c: Cidade) => Array.from({ length: 12 }, () => cavar(c));
    expect(sai(b)).toEqual(sai(a));
  });
  it('a Snow derruba o que carrega, um número contado de vezes por visita', () => {
    const c = caixaPronta(); abrir(c); c.snow.espera = 0;
    let n = 0;
    while (snowPronta(c)) { expect(derrubar(c)).toBe(SNOW.sucata); n++; expect(snowPronta(c)).toBe(false); anda(c, SNOW.espera); }
    expect(n).toBe(SNOW.porVisita);
    expect(derrubar(c)).toBe(0);
  });
  it('nome novo é aparado e nunca fica vazio', () => {
    const c = caixaPronta(), m = c.moradores[0]; batizar(m, '   '); expect(m.nome).not.toBe(''); batizar(m, '  Dona   Cotinha de Souza e Silva '); expect(m.nome).toBe('Dona Cotinha de ');
  });
});

describe('conteúdo', () => {
  it('todo estrago tem ferramenta, todo brinquedo tem nome e mania de sobra', () => {
    for (const e of Object.values(ESTRAGOS)) expect(FERRAMENTA[e.ferramenta]).toBeDefined();
    for (const t of TIPOS) { const B = BRINQUEDOS[t]; expect(B.estragos.length).toBeGreaterThanOrEqual(3); expect(new Set(B.nomes).size).toBe(B.nomes.length); expect(B.nomes.length).toBeGreaterThanOrEqual(16); expect(new Set(B.manias).size).toBe(B.manias.length); for (const n of B.nomes) expect(n.length).toBeLessThanOrEqual(12); }
    expect(COISAS.length).toBeGreaterThanOrEqual(12);
    for (const n of CIDADES) expect(n.length).toBeLessThanOrEqual(24);
  });
  it('a tabela da prefeitura é a combinada: 200 de sucata na segunda, 20.000 bolinhas na terceira', () => {
    expect(PREFEITURA.map((p) => p.preco)).toEqual([0, 200, 20000, 250000, 1800000, 9000000, 30000000, 90000000]);
    expect(PREFEITURA.map((p) => p.moeda)).toEqual(['sucata', 'sucata', ...Array(6).fill('bolinhas')]);
    expect(Object.entries(AREAS).filter(([a]) => !['esquerda', 'direita', 'fundos'].includes(a)).map(([, a]) => [a.lotes, a.preco, a.renda])).toEqual([[6, 20, 6], [8, 150, 25], [10, 900, 90], [10, 5000, 300], [12, 25000, 900], [12, 110000, 2600]]);
  });
});
