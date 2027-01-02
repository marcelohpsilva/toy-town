// Rodada 4, oficina: a vaga única, morador ou trabalhador, e quem pode usar o quê.
import { describe, expect, it } from 'vitest';
import { precoDoComodo } from '../src/regras/casa';
import { casaDe, impostoCobrado, type Cidade, type Endereco } from '../src/regras/cidade';
import { BRINQUEDOS, TIPOS } from '../src/regras/conteudo';
import { combina, FUNCOES, nomeDeFilhote, pessoaDe } from '../src/regras/conteudo/pessoas';
import { prazo } from '../src/regras/correio';
import { indicadores } from '../src/regras/humor';
import { criarBoneco } from '../src/regras/oficina';
import { CARTAS_NUMEROS, DIA, MINUTO, RUMO } from '../src/regras/precos';
import { lerCidade } from '../src/regras/salvo';
import { ajuda, escolherRumo, esperaDoRumo } from '../src/regras/trabalho';
import { em, moram, nova, rica } from './ajuda';

const L = (lote: number): Endereco => ({ area: 'encomenda', lote });
describe('menina, menino, adulto e criança', () => {
  it('o nome diz quem é quem', () => {
    const de = (t: Parameters<typeof pessoaDe>[0], n: string) => pessoaDe(t, n);
    expect(de('boneca', 'Qualquer')).toMatchObject({ menina: true }); expect(de('mecanico', 'Dona Rosca')).toEqual({ menina: true, crianca: false }); expect(de('palhaco', 'Seu Pipoca')).toEqual({ menina: false, crianca: false }); expect(de('urso', 'Fofinho')).toEqual({ menina: false, crianca: true });
  });
  it('ninguém nasce com acessório que não combina, em nenhum tipo e com nenhum nome', () => {
    for (let s = 1; s < 60; s++) for (const t of TIPOS) { const b = criarBoneco(nova(s * 97), t); expect(combina(b.enfeite, b), `${b.nome} com ${b.enfeite}`).toBe(true); }
  });
  it('filhote de menina é zinha, e o nome cabe', () => { expect(nomeDeFilhote('boneca', 'Filó')).toMatch(/zinha$/); for (const t of TIPOS) for (const n of BRINQUEDOS[t].nomes) { const f = nomeDeFilhote(t, n); expect(f.length).toBeLessThanOrEqual(16); } });
  it('cidade salva com bigode em menina troca por outro acessório, e o resto fica', () => {
    const c = rica(), [b, u] = moram(c, 'boneca', 'urso'); b.enfeite = 'bigode'; u.enfeite = 'flor'; const cru = JSON.parse(JSON.stringify(c)); for (const m of cru.moradores) { delete m.menina; delete m.crianca; }
    const l = lerCidade(cru)!.moradores; for (const m of l) { expect(combina(m.enfeite, m)).toBe(true); expect(m.enfeite).not.toBe('nenhum'); } expect(l.map((m) => m.nome)).toEqual([b.nome, u.nome]);
  });
});
describe('morador ou trabalhador', () => {
  it('trabalhador paga metade, e a troca vale uma vez por dia', () => {
    const c = rica(), [u] = moram(c, 'urso', 'boneca'), p = c.areas.encomenda![0]!, cheio = impostoCobrado('encomenda', p, u);
    expect(escolherRumo(c, u.id, 'trabalhador')).toBe(true); expect(impostoCobrado('encomenda', p, u)).toBeCloseTo(cheio * RUMO.imposto); expect(escolherRumo(c, u.id, 'morador')).toBe(false); expect(esperaDoRumo(c, u)).toBe(DIA); c.relogio += DIA; expect(escolherRumo(c, u.id, 'morador')).toBe(true); expect(impostoCobrado('encomenda', p, u)).toBe(cheio);
  });
  it('quem acabou de chegar escolhe sem gastar a troca do dia', () => { const c = rica(), [u] = moram(c, 'urso'); c.moradores = []; c.areas.encomenda![0]!.morador = null; c.esperando = [u]; expect(escolherRumo(c, u.id, 'trabalhador')).toBe(true); expect(u.trocou).toBeUndefined(); });
  it('robô e companhia não escolhem: o imposto deles continua', () => { const c = rica(), [r] = moram(c, 'robo'); expect(escolherRumo(c, r.id, 'trabalhador')).toBe(false); expect(Object.keys(FUNCOES).sort()).toEqual(['articulado', 'boneca', 'palhaco', 'urso']); });
  it('urso vigia dá dois minutos a mais às cartas da caixa, e dois ursos não dão quatro', () => {
    const c = rica(), [u, v, b] = moram(c, 'urso', 'urso', 'boneca'); expect(prazo(c, b)).toBe(CARTAS_NUMEROS.prazo); escolherRumo(c, u.id, 'trabalhador'); escolherRumo(c, v.id, 'trabalhador'); expect(prazo(c, b)).toBe(CARTAS_NUMEROS.prazo + 2 * MINUTO); u.greve = v.greve = true; expect(ajuda(c, 'encomenda', 'urso')).toBe(false); expect(prazo(c, b)).toBe(CARTAS_NUMEROS.prazo);
  });
  it('boneca decoradora tira 10% da reforma', () => { const c = rica(), [b] = moram(c, 'boneca', 'urso'), antes = precoDoComodo(c, { ...L(1), predio: em(c, L(1)) }, 'sala')!; escolherRumo(c, b.id, 'trabalhador'); const d = precoDoComodo(c, { ...L(1), predio: em(c, L(1)) }, 'sala')!; expect(d.sucata).toBe(Math.round(antes.sucata * RUMO.decoradora)); expect(d.bolinhas).toBeLessThanOrEqual(antes.bolinhas); });
  it('palhaço morador alegra os vizinhos; palhaço animador deixa a alegria para as festas', () => {
    const acha = (c: Cidade, id: number) => JSON.stringify(indicadores(c, casaDe(c, id)!, c.moradores.find((m) => m.id === id)!)).includes('Tem palhaço na caixa');
    const c = rica(), [p, u] = moram(c, 'palhaco', 'boneca'); expect(acha(c, u.id)).toBe(true); escolherRumo(c, p.id, 'trabalhador'); expect(acha(c, u.id)).toBe(false);
  });
});
