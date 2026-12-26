import { describe, expect, it } from 'vitest';
import { BRINQUEDOS, CIDADES, COISAS, ESTRAGOS, FERRAMENTA, TIPOS, type Estrago } from '../src/regras/conteudo';
import { AREAS, CONSERTO, CORDA, DIA, FERRAMENTAS, HORA, MINUTO, MONTE, PREFEITURA, RENDA, SNOW } from '../src/regras/precos';
import { abrir, batizar, casas, cavar, comprar, consertar, construir, darCorda, derrubar, entregar, estragosPossiveis, faltaConsertar, filaCheia, moradorDe, naPorta, novaCidade, passar, precoDaCasa, proximoPasso, recolher, rendaDoNivel, rendaPorHora, snowPronta, valorDoConserto, vagas, type Achado, type Cidade } from '../src/regras/cidade';
import { simularComeco, simularJogo } from '../src/regras/simulacao';

const T0 = 1_800_000_000_000;
const nova = (semente = 5) => novaCidade('c1', 'Teste', T0, semente);
const consertarTudo = (c: Cidade) => { while (c.oficina.length) { const s = c.oficina[0]; for (const e of faltaConsertar(s)) consertar(c, s.id, e); expect(entregar(c, s.id)).not.toBeNull(); } };
/** Primeira partida feita do jeito que o jogo ensina. */
function primeiraPartida(semente = 5): Cidade {
  const c = nova(semente);
  for (let k = 0; k < 80; k++) {
    for (const { area, lote } of casas(c)) recolher(c, area, lote);
    const vazio = c.areas.caixa!.findIndex((x) => !x);
    if (c.esperando.length && c.bolinhas >= 20 && vazio >= 0) construir(c, 'caixa', vazio, 'papelao');
    consertarTudo(c);
    if (!cavar(c)) break;
  }
  consertarTudo(c); darCorda(c, 4);
  return c;
}
/** Cidade com os seis lotes ocupados. */
function cheia(): Cidade {
  const c = primeiraPartida(); c.bolinhas = 5000;
  for (let d = 0; d < 40 && c.moradores.length < 6; d++) { c.areas.caixa!.forEach((x, i) => { if (!x) construir(c, 'caixa', i, 'carretel'); }); darCorda(c, 4); passar(c, c.visto + 8 * HORA, false); while (!filaCheia(c) && cavar(c)) { /* esvazia o monte */ } consertarTudo(c); }
  expect(c.moradores).toHaveLength(6);
  return c;
}

describe('primeira partida', () => {
  it('ensina uma coisa de cada vez e sempre dá para pagar a próxima casa', () => {
    const c = nova();
    expect(proximoPasso(c)).toBe('cavar');
    const saiu: string[] = [];
    for (let i = 0; i < 3; i++) saiu.push((cavar(c) as Achado).que);
    expect(saiu).toEqual(['bolinhas', 'bolinhas', 'brinquedo']);
    expect(c.bolinhas).toBe(precoDaCasa('caixa'));
    expect(c.oficina[0]).toMatchObject({ quem: { tipo: 'urso', cores: {} }, estragos: ['sujo', 'descosturado'] });
    expect(proximoPasso(c)).toBe('consertar');
    expect(entregar(c, c.oficina[0].id)).toBeNull(); // ainda falta consertar
    expect(consertar(c, c.oficina[0].id, 'sujo')).toBe('descosturado');
    expect(consertar(c, c.oficina[0].id, 'descosturado')).toBeNull();
    expect(entregar(c, c.oficina[0].id)).toEqual({ que: 'espera', bolinhas: 0 });
    expect(proximoPasso(c)).toBe('construir');
    const casa = construir(c, 'caixa', 2, 'papelao')!;
    expect(moradorDe(c, casa)?.tipo).toBe('urso');
    expect(c.bolinhas).toBe(0);
    // o primeiro aluguel vem na hora
    expect(naPorta(c)).toBe(AREAS.caixa.renda);
    expect(recolher(c, 'caixa', 2)).toBe(6);
    expect(recolher(c, 'caixa', 2)).toBe(0);
  });
  it('termina com três moradores e a máquina trabalhando, seja qual for a sorte', () => {
    for (let s = 1; s < 60; s++) {
      const c = primeiraPartida(s * 131);
      expect(c.moradores.length).toBe(3);
      expect(c.maquina).toMatchObject({ pronta: true, corda: CORDA.cheia });
      expect(c.monte.punhados).toBe(0);
      for (const { area, lote } of casas(c)) recolher(c, area, lote);
      expect(proximoPasso(c)).toBe('voltar');
      expect(c.moradores.every((m) => BRINQUEDOS[m.tipo].moraDesde <= 1)).toBe(true);
    }
  });
});

describe('dinheiro', () => {
  it('não deixa construir sem bolinhas, em cima de outra casa nem fora do papelão', () => {
    const c = nova();
    expect(construir(c, 'caixa', 0, 'papelao')).toBeNull();
    c.bolinhas = 100;
    expect(construir(c, 'caixa', 0, 'papelao')).not.toBeNull();
    expect(construir(c, 'caixa', 0, 'carretel')).toBeNull();
    expect(construir(c, 'caixa', 6, 'papelao')).toBeNull();
    expect(construir(c, 'caixa', -1, 'papelao')).toBeNull();
    expect(construir(c, 'varanda', 0, 'papelao')).toBeNull();
    expect(c.bolinhas).toBe(80);
  });
  it('casa vazia não rende e casa ocupada rende o do escopo', () => {
    const c = nova(); c.bolinhas = 100;
    construir(c, 'caixa', 0, 'papelao');
    expect(rendaPorHora(c)).toBe(0);
    const cc = cheia();
    expect(rendaPorHora(cc)).toBeCloseTo(36);
    expect(rendaDoNivel('caixa', 3)).toBeCloseTo(6 * 3 * 1.05 ** 2);
    expect(precoDaCasa('caixa', 3)).toBe(Math.round(20 * 1.45 ** 2));
  });
  it('a manutenção só aparece quando a cidade tem prefeitura maior, e é porcentagem', () => {
    const c = cheia(); c.prefeitura = 2;
    expect(rendaPorHora(c)).toBeCloseTo(36 * (1 - 6 * RENDA.manutencao));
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
  it('nenhuma ação cria nem some com bolinhas', () => {
    const c = cheia(), antes = c.bolinhas;
    passar(c, c.visto + 3 * HORA, true);
    const porta = naPorta(c), veio = casas(c).reduce((s, { area, lote }) => s + recolher(c, area, lote), 0);
    expect(veio).toBe(porta);
    expect(c.bolinhas).toBe(antes + veio);
    expect(Number.isInteger(c.bolinhas)).toBe(true);
  });
});

describe('tempo', () => {
  it('fechado rende metade, e passar de uma vez é igual a passar aos pedaços', () => {
    const a = cheia(), b = structuredClone(a), z = structuredClone(a);
    const [ra, rz] = [passar(a, a.visto + 8 * HORA, false).aluguel, passar(z, z.visto + 8 * HORA, true).aluguel];
    expect(ra).toBeCloseTo(36 * 8 * RENDA.fechado);
    expect(rz).toBeCloseTo(36 * 8);
    let rb = 0;
    for (let i = 0; i < 480; i++) rb += passar(b, b.visto + MINUTO, false).aluguel;
    expect(rb).toBeCloseTo(ra, 4);
    expect(b.monte.punhados).toBe(a.monte.punhados);
    expect(b.maquina!.corda).toBeCloseTo(a.maquina!.corda);
  });
  it('relógio atrasado não tira nada nem trava a cidade', () => {
    const c = cheia(), b = c.bolinhas, p = naPorta(c);
    expect(passar(c, c.visto - 5 * DIA, false)).toMatchObject({ tempo: 0, aluguel: 0 });
    expect([c.bolinhas, naPorta(c)]).toEqual([b, p]);
    expect(passar(c, c.visto + HORA, false).aluguel).toBeGreaterThan(0);
  });
  it('a corda dura oito horas; sem ela a máquina para, mas o aluguel continua', () => {
    const c = primeiraPartida(), m = c.maquina!;
    expect(darCorda(c, 4)).toBe(0); // já está cheia
    const p = passar(c, c.visto + 10 * DIA, false);
    expect(p.parou).toBe(true);
    expect(m.corda).toBe(0);
    expect(c.monte.punhados).toBe(MONTE.cabe);
    expect(p.aluguel).toBeCloseTo(18 * 240 * RENDA.fechado);
    expect(proximoPasso(c)).toBe('corda');
    expect(darCorda(c, 1)).toBe(CORDA.cheia / CORDA.voltas);
    expect(darCorda(c, 9)).toBe(CORDA.cheia - CORDA.cheia / CORDA.voltas);
  });
  it('a máquina traz um punhado a cada vinte minutos e para quando o monte enche', () => {
    const c = primeiraPartida();
    passar(c, c.visto + 61 * MINUTO, false);
    expect(c.monte.punhados).toBe(3);
    passar(c, c.visto + 7 * HORA, false);
    expect(c.monte.punhados).toBe(MONTE.cabe);
  });
  it('ausência de 1 hora, 2 dias e 10 dias: ninguém some, nada fica negativo e a fila não estoura', () => {
    for (const falta of [HORA, 2 * DIA, 10 * DIA]) {
      const c = cheia(), nomes = c.moradores.map((m) => m.nome), b = c.bolinhas;
      passar(c, c.visto + falta, false);
      expect(c.moradores.map((m) => m.nome)).toEqual(nomes);
      expect(c.bolinhas).toBe(b);
      expect(c.oficina.length).toBeLessThanOrEqual(CONSERTO.fila + 1);
      expect(c.monte.punhados).toBeLessThanOrEqual(MONTE.cabe);
      expect(casas(c)).toHaveLength(6);
    }
  });
  it('de vez em quando um morador enguiça, um por vez, e nunca quem acabou de sair da oficina', () => {
    const c = cheia();
    c.oficina.length = 0; c.enguico = CONSERTO.enguico; for (const m of c.moradores) m.consertado = c.relogio;
    expect(passar(c, c.visto + CONSERTO.enguico + 1, true).enguicou).toBeNull();
    const p = passar(c, c.visto + CONSERTO.enguico + 1, true);
    expect(p.enguicou).not.toBeNull();
    expect(c.oficina.filter((s) => s.origem === 'morador')).toHaveLength(1);
    passar(c, c.visto + 3 * CONSERTO.enguico, true);
    expect(c.oficina.filter((s) => s.origem === 'morador')).toHaveLength(1);
    const s = c.oficina.find((x) => x.origem === 'morador')!, antes = c.bolinhas, valor = valorDoConserto(c, s.estragos), n = c.moradores.length;
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toEqual({ que: 'paga', bolinhas: valor });
    expect(c.bolinhas).toBe(antes + valor);
    expect(c.moradores).toHaveLength(n);
  });
  it('depois de três cordas inteiras a máquina pede conserto e volta a trabalhar', () => {
    const c = primeiraPartida();
    for (let i = 0; i < CONSERTO.maquinaACada; i++) { darCorda(c, 4); passar(c, c.visto + 9 * HORA, false); }
    expect(c.maquina!.pronta).toBe(false);
    expect(darCorda(c, 4)).toBe(0);
    const s = c.oficina.find((x) => x.origem === 'maquina')!;
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toEqual({ que: 'maquina', bolinhas: 0 });
    expect(darCorda(c, 4)).toBe(CORDA.cheia);
  });
});

describe('oficina e monte', () => {
  it('com a cidade cheia, o brinquedo consertado paga e vai embora', () => {
    const c = cheia();
    expect(vagas(c)).toBe(0);
    darCorda(c, 4); passar(c, c.visto + 8 * HORA, false);
    while (!c.oficina.some((s) => s.origem === 'monte') && cavar(c)) { /* procura */ }
    const s = c.oficina.find((x) => x.origem === 'monte')!, valor = valorDoConserto(c, s.estragos);
    for (const e of faltaConsertar(s)) consertar(c, s.id, e);
    expect(entregar(c, s.id)).toEqual({ que: 'paga', bolinhas: valor });
    expect(c.moradores).toHaveLength(6);
  });
  it('robô ainda não mora: falta pilha na cidade', () => {
    for (let s = 1; s < 40; s++) { const c = primeiraPartida(s * 77); for (let k = 0; k < 6; k++) { darCorda(c, 4); passar(c, c.visto + 8 * HORA, false); while (!filaCheia(c) && cavar(c)) { /* */ } consertarTudo(c); } expect([...c.moradores, ...c.esperando].some((m) => m.tipo === 'robo')).toBe(false); }
  });
  it('a fila nunca passa de três e o brinquedo que não coube fica no monte', () => {
    const c = cheia();
    for (let k = 0; k < 5; k++) { darCorda(c, 4); passar(c, c.visto + 8 * HORA, false); while (cavar(c)) { /* tudo de uma vez */ } expect(c.oficina.filter((s) => s.origem !== 'maquina').length).toBeLessThanOrEqual(CONSERTO.fila); }
    expect(c.monte.seco).toBeGreaterThan(MONTE.brinquedoACada);
    consertarTudo(c);
    darCorda(c, 4); passar(c, c.visto + HORA, false);
    expect(cavar(c)!.que).toBe('brinquedo');
  });
  it('ferramenta nova estreia logo no primeiro brinquedo que serve', () => {
    const c = cheia(); c.bolinhas = 5000; comprar(c, 'tintas');
    for (const e of ['sujo', 'desmontado', 'descosturado', 'frouxo', 'emperrado'] as Estrago[]) if (!c.sabe.includes(e)) c.sabe.push(e);
    darCorda(c, 4); passar(c, c.visto + 8 * HORA, false);
    while (!c.oficina.some((s) => s.origem === 'monte') && cavar(c)) { /* */ }
    expect(c.oficina.find((s) => s.origem === 'monte')!.estragos).toContain('desbotado');
  });
  it('dois brinquedos da cidade nunca têm o mesmo nome', () => {
    for (let s = 1; s < 30; s++) { const c = primeiraPartida(s * 311); for (let k = 0; k < 4; k++) { darCorda(c, 4); passar(c, c.visto + 8 * HORA, false); while (!filaCheia(c) && cavar(c)) { /* */ } } const n = [...c.moradores, ...c.esperando, ...c.oficina.filter((x) => x.origem === 'monte').map((x) => x.quem)].map((b) => b.nome); expect(new Set(n).size).toBe(n.length); }
  });
  it('fechar e abrir o jogo não muda o que ia sair do monte', () => {
    const a = primeiraPartida(9); darCorda(a, 4); passar(a, a.visto + 8 * HORA, false);
    const b = JSON.parse(JSON.stringify(a)) as Cidade, sai = (c: Cidade) => Array.from({ length: 12 }, () => cavar(c));
    expect(sai(b)).toEqual(sai(a));
  });
  it('a Snow derruba o que carrega, um número contado de vezes por visita', () => {
    const c = cheia(); abrir(c); c.snow.espera = 0;
    let n = 0;
    while (snowPronta(c)) { expect(derrubar(c)).toBeGreaterThanOrEqual(SNOW.minimo); n++; expect(snowPronta(c)).toBe(false); passar(c, c.visto + SNOW.espera, true); }
    expect(n).toBe(SNOW.porVisita);
    expect(derrubar(c)).toBe(0);
  });
  it('nome novo é aparado e nunca fica vazio', () => {
    const c = cheia(), m = c.moradores[0]; batizar(m, '   '); expect(m.nome).not.toBe(''); batizar(m, '  Dona   Cotinha de Souza e Silva '); expect(m.nome).toBe('Dona Cotinha de ');
  });
});

describe('conteúdo', () => {
  it('todo estrago tem ferramenta, todo brinquedo tem nome e mania de sobra', () => {
    for (const e of Object.values(ESTRAGOS)) expect(FERRAMENTA[e.ferramenta]).toBeDefined();
    for (const t of TIPOS) { const B = BRINQUEDOS[t]; expect(B.estragos.length).toBeGreaterThanOrEqual(3); expect(new Set(B.nomes).size).toBe(B.nomes.length); expect(B.nomes.length).toBeGreaterThanOrEqual(16); expect(new Set(B.manias).size).toBe(B.manias.length); for (const n of B.nomes) expect(n.length).toBeLessThanOrEqual(12); for (const m of B.manias) expect(m.length).toBeLessThanOrEqual(48); for (const e of B.cores) for (const p of Object.keys(e)) expect(B.pedacos).toContain(p); }
    expect(COISAS.length).toBeGreaterThanOrEqual(12);
    for (const n of CIDADES) expect(n.length).toBeLessThanOrEqual(24);
  });
  it('a tabela da prefeitura é a do escopo', () => {
    expect(PREFEITURA.map((p) => p.preco)).toEqual([0, 1500, 20000, 250000, 1800000, 9000000, 30000000, 90000000]);
    expect(Object.values(AREAS).map((a) => [a.lotes, a.preco, a.renda])).toEqual([[6, 20, 6], [8, 150, 25], [10, 900, 90], [10, 5000, 300], [12, 25000, 900], [12, 110000, 2600]]);
  });
});

describe('ritmo', () => {
  it('com duas partidas por dia, dá para abrir a varanda no fim do terceiro dia', () => {
    const dias = Array.from({ length: 40 }, (_, i) => (simularComeco({ semente: 3 + i * 101, dias: 6 }).varandaEm ?? 9) + 1).sort((a, b) => a - b);
    expect(dias[20]).toBeGreaterThan(3);
    expect(dias[20]).toBeLessThan(4.4);
    expect(dias[36]).toBeLessThan(5);
  });
  it('dar corda e consertar valem a pena', () => {
    const normal = simularComeco({ dias: 3 }).cidade.ganhas, parada = simularComeco({ dias: 3, corda: false }).cidade.ganhas;
    expect(normal).toBeGreaterThan(parada * 2);
  });
  it('os 180 dias seguem a tabela do escopo, com folga de conta grossa', () => {
    const { marcos } = simularJogo();
    expect(marcos).toHaveLength(PREFEITURA.length);
    for (const m of marcos) { expect(m.dia).toBeGreaterThan(m.esperado * 0.6); expect(m.dia).toBeLessThan(m.esperado * 1.5 + 1); }
  });
});
