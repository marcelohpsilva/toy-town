import { describe, expect, it } from 'vitest';
import type { Cidade } from '../src/regras/cidade';
import { abrirAba, construir } from '../src/regras/obras';
import { cavar, darCorda } from '../src/regras/oficina';
import { DIA, HORA, QUINTAL } from '../src/regras/precos';
import { passar } from '../src/regras/tempo';
import { caixaPronta } from './ajuda';
import { HERANCA, VERSAO, apagar, comecar, emJogo, escreverBackup, juntarBackup, lerBackup, lerSalvo, naPrateleira, novoSalvo, trocar, unir, type Salvo } from '../src/regras/salvo';

const T0 = 1_800_000_000_000, ler = (x: unknown): Salvo => { const r = lerSalvo(x); if (!r.ok) throw new Error(r.motivo); return r.salvo; };
function comCidade(nome = 'Vila'): [Salvo, Cidade] { const s = novoSalvo(), c = comecar(s, nome, T0)!; for (let i = 0; i < 9; i++) cavar(c); Object.assign(c, { bolinhas: 300, sucata: 90 }); construir(c, 'caixa', 1, 'barraco'); construir(c, 'caixa', 4, 'mineradora'); c.maquina!.pronta = true; darCorda(c, 3); passar(c, T0 + HORA, true); return [s, c]; }

describe('formato', () => {
  it('ida e volta não muda nada', () => { const [s] = comCidade(); expect(ler(JSON.stringify(s))).toEqual(JSON.parse(JSON.stringify(s))); expect(ler(s)).toEqual(JSON.parse(JSON.stringify(s))); });
  it('já tem lugar para tudo o que vem depois', () => {
    const [, c] = comCidade();
    for (const k of ['prefeitura', 'recursos', 'energia', 'profissoes', 'vizinhos', 'amigos', 'exercito', 'investimentos', 'emprestimos', 'catastrofes'] as const) expect(c[k]).toBeDefined();
    expect(Object.keys(novoSalvo().album)).toEqual(['moradores', 'animacoes', 'raros', 'vizinhos', 'facanhas']);
    // o que uma etapa futura guardar nesses lugares sobrevive a esta versão
    c.vizinhos = [{ nome: 'x', amizade: 12 }]; expect(ler(JSON.stringify({ ...novoSalvo(), cidades: [c] })).cidades[0].vizinhos).toEqual([{ nome: 'x', amizade: 12 }]);
  });
  it('o que não dá para ler é recusado, nunca trocado por uma cidade vazia', () => {
    const [s] = comCidade();
    for (const ruim of ['', 'oi', '{}', 'null', '[]', '{"versao":1}', { versao: 1, cidades: [{}] }, { versao: 1, cidades: [{ ...s.cidades[0], areas: 3 }] }, { ...s, versao: 0 }]) expect(lerSalvo(ruim).ok).toBe(false);
    expect(lerSalvo({ ...s, versao: VERSAO + 1 })).toEqual({ ok: false, motivo: 'do futuro' });
  });
  it('valores absurdos são aparados e os bons ficam', () => {
    const [s] = comCidade(), c = JSON.parse(JSON.stringify(s.cidades[0]));
    Object.assign(c, { bolinhas: -50, foto: 'javascript:alert(1)', nome: 'x'.repeat(200) }); c.monte.punhados = 9999; c.sucata = 'muita'; c.quintal.montinhos.push({ id: 1, lugar: 900, vale: -3 }, 'lixo', null); c.quintal.peca = 1e12; c.areas.caixa[1].tipo = 'castelo'; c.maquina.corda = 1e30; c.areas.caixa.push({}, {}, {}); c.areas.lua = [{}]; c.moradores.push({ tipo: 'dragao' }); c.oficina[0].quem.cores = { corpo: 'url(x)', cabeca: '#ff0000' };
    const l = ler({ ...s, cidades: [c] }).cidades[0];
    expect(l).toMatchObject({ bolinhas: 0, sucata: 0, foto: '' }); expect(l.quintal.peca).toBe(QUINTAL.peca); for (const m of l.quintal.montinhos) { expect(m.vale).toBeGreaterThan(0); expect(m.lugar).toBeLessThan(QUINTAL.lugares); } expect(l.areas.caixa![1]!.tipo).toBe('casa');
    expect(l.nome).toHaveLength(24); expect(l.monte.punhados).toBe(12); expect(l.maquina!.corda).toBe(8 * HORA); expect(l.areas.caixa).toHaveLength(6); expect(Object.keys(l.areas)).toEqual(['caixa']); expect(l.moradores.every((m) => m.tipo !== ('dragao' as string))).toBe(true); expect(l.oficina[0].quem.cores).toEqual({ cabeca: '#ff0000' });
  });
  it('defeito que o brinquedo não pode ter é trocado por um dos dele, e ninguém se perde', () => {
    const [s] = comCidade(), c = JSON.parse(JSON.stringify(s.cidades[0])), urso = { id: 70, tipo: 'urso', nome: 'Bento', mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' };
    c.oficina = [{ id: 1, origem: 'monte', quem: urso, estragos: ['emperrado'], feitos: [] }, { id: 2, origem: 'monte', quem: { ...urso, id: 71 }, estragos: ['defeito de amanhã'], feitos: [] }, { id: 3, origem: 'monte', quem: { ...urso, id: 72 }, estragos: ['frouxo', 'descosturado'], feitos: [] }];
    expect(ler({ ...s, cidades: [c] }).cidades[0].oficina.map((x) => [x.quem.id, x.estragos])).toEqual([[70, ['sujo']], [71, ['sujo']], [72, ['descosturado']]]);
  });
});

describe('da versão 1 para a 2: chegou a sucata', () => {
  const urso = { id: 3, tipo: 'urso', nome: 'Paçoca', mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira', consertado: 5 };
  /** Como a versão 0.2 gravava. */
  const velho = { versao: 1, quando: 9, emJogo: 'a', apagadas: [], album: {}, cidades: [{
    id: 'a', nome: 'Vila Velha', visto: T0, relogio: 2 * DIA, bolinhas: 731, ganhas: 900, sorte: 77, proximo: 12, areas: { caixa: [{ modelo: 'papelao', nivel: 1, morador: 3, guardado: 8.25 }, null, { modelo: 'carretel', nivel: 1, morador: null, guardado: 0 }, null, null, null] },
    moradores: [urso], esperando: [], oficina: [], monte: { punhados: 4, cavados: 30, seco: 1 }, maquina: { quem: { ...urso, id: 5, tipo: 'robo', nome: 'Trambolho' }, pronta: true, corda: 3 * HORA, rumo: 10 * 60_000, gasto: 9 }, ferramentas: ['esponja', 'martelo'], sabe: ['sujo'], consertos: 4, enguico: 100, snow: { espera: 0, restam: 2 }, marcos: ['tutorial', 'corda'], foto: '', prefeitura: 1,
  }] };
  it('nada se perde: bolinhas, moradores e as casas, que continuam casas', () => {
    const l = lerSalvo(JSON.stringify(velho)); if (!l.ok) throw new Error(l.motivo); const c = l.salvo.cidades[0];
    expect(l.atualizado).toBe(true); expect(l.salvo.versao).toBe(VERSAO); expect(c).toMatchObject({ nome: 'Vila Velha', bolinhas: 731, sucata: HERANCA, relogio: 2 * DIA, prefeitura: 1, marcos: ['tutorial', 'corda'] });
    expect(c.areas.caixa!.map((p) => p?.tipo ?? null)).toEqual(['casa', null, 'casa', null, null, null]); expect(c.areas.caixa![0]).toMatchObject({ modelo: 'papelao', morador: 3, guardado: 8.25, quebrado: false });
    expect(c.moradores.map((m) => m.nome)).toEqual(['Paçoca']); expect(c.maquina).toMatchObject({ pronta: true, corda: 3 * HORA, rumo: 0.5 }); expect(c.ferramentas).toContain('martelo'); expect(c.quintal.montinhos.length).toBeGreaterThan(2);
  });
  it('a cidade que veio joga pelas regras novas', () => {
    const c = ler(velho).cidades[0]; for (let i = 0; i < 6; i++) if (!c.areas.caixa![i]) construir(c, 'caixa', i, i === 1 ? 'mineradora' : 'barraco'); expect(c.sucata).toBe(HERANCA - 15 - 30); c.sucata = 20; expect(abrirAba(c, 'esquerda')).toBe(true);
    expect(passar(c, c.visto + HORA, true).escavada).toBeCloseTo(40);
  });
  it('uma cópia guardada antes também abre', () => { const l = lerBackup(JSON.stringify({ tipo: 'toy-town-backup', feito: '', salvo: velho })); expect(l.ok && l.salvo.cidades[0].areas.caixa![0]!.tipo).toBe('casa'); });
  it('o que a versão nova grava, ela mesma lê igual', () => { const c = caixaPronta(); c.sucata = 500; abrirAba(c, 'fundos'); construir(c, 'fundos', 2, 'barraco'); c.areas.caixa![4]!.quebrado = true; const s = { ...novoSalvo(), cidades: [c], emJogo: c.id }; expect(ler(JSON.stringify(s)).cidades[0]).toEqual(JSON.parse(JSON.stringify(c))); });
});

describe('prateleira', () => {
  it('recomeçar guarda a cidade atual e cabem três ao todo', () => {
    const [s, c] = comCidade('Primeira'), b = c.bolinhas;
    expect(comecar(s, 'Segunda', T0 + DIA)).not.toBeNull(); expect(comecar(s, 'Terceira', T0 + DIA)).not.toBeNull(); expect(comecar(s, 'Quarta', T0 + DIA)).toBeNull();
    expect(new Set(s.cidades.map((x) => x.id)).size).toBe(3);
    expect(emJogo(s)!.nome).toBe('Terceira'); expect(naPrateleira(s).map((x) => x.nome)).toEqual(['Primeira', 'Segunda']); expect(s.cidades[0].bolinhas).toBe(b);
  });
  it('cidade guardada fica parada no tempo', () => {
    const [s, c] = comCidade(), antes = JSON.parse(JSON.stringify(c)) as Cidade;
    comecar(s, 'Outra', T0 + HORA);
    expect(trocar(s, c.id, T0 + 30 * DIA)!.id).toBe(c.id);
    expect(passar(c, T0 + 30 * DIA, false)).toMatchObject({ tempo: 0, aluguel: 0, punhados: 0 });
    expect({ ...c, visto: 0 }).toEqual({ ...antes, visto: 0 });
    expect(trocar(s, c.id, T0)).toBeNull(); expect(trocar(s, 'nada', T0)).toBeNull();
  });
  it('apagar só mexe na cidade pedida', () => { const [s, c] = comCidade(); comecar(s, 'Outra', T0 + 5); expect(apagar(s, 'nada')).toBe(false); expect(apagar(s, c.id)).toBe(true); expect(s.cidades.map((x) => x.nome)).toEqual(['Outra']); expect(emJogo(s)!.nome).toBe('Outra'); });
});

describe('dois lugares que se desencontraram', () => {
  it('a cidade que só existe no mais velho vai para a prateleira', () => {
    const [velho, c] = comCidade('Antiga'), novo = novoSalvo(); velho.album.animacoes.push('espirro'); comecar(novo, 'Nova', T0 + 9);
    expect(unir(novo, velho)).toEqual([]); expect(emJogo(novo)!.nome).toBe('Nova'); expect(naPrateleira(novo).map((x) => x.id)).toEqual([c.id]); expect(novo.album.animacoes).toEqual(['espirro']);
  });
  it('cidade apagada de propósito não volta sozinha, só por um arquivo de cópia', () => {
    const [s, c] = comCidade('Apagada'), velho = ler(JSON.stringify(s)); apagar(s, c.id);
    expect(unir(s, velho)).toEqual([]); expect(s.cidades).toEqual([]); expect(ler(JSON.stringify(s)).apagadas).toEqual([c.id]);
    expect(juntarBackup(s, velho, T0).entraram).toEqual(['Apagada']); expect(s.apagadas).toEqual([]);
  });
  it('mesma cidade nos dois: vale a do mais novo. A que não couber é devolvida', () => {
    const [velho, c] = comCidade('Uma'), novo = ler(JSON.stringify(velho)); novo.cidades[0].bolinhas = 7; comecar(novo, 'B', T0 + 1); comecar(novo, 'C', T0 + 2);
    c.id = 'outra'; expect(unir(novo, velho).map((x) => x.id)).toEqual(['outra']); expect(novo.cidades).toHaveLength(3); expect(novo.cidades[0].bolinhas).toBe(7);
  });
});

describe('backup', () => {
  it('o arquivo traz tudo de volta num aparelho vazio', () => { const [s] = comCidade(); s.album.animacoes.push('espirro'); const l = lerBackup(escreverBackup(s, T0)), novo = novoSalvo(); if (!l.ok) throw new Error(); expect(juntarBackup(novo, l.salvo, T0 + DIA)).toEqual({ entraram: ['Vila'], iguais: [], sobraram: [] }); expect({ ...novo.cidades[0], visto: 0 }).toEqual({ ...JSON.parse(JSON.stringify(s.cidades[0])), visto: 0 }); expect(novo.cidades[0].visto).toBe(T0 + DIA); expect(novo.emJogo).toBe(s.cidades[0].id); expect(novo.album.animacoes).toEqual(['espirro']); });
  it('importar nunca apaga: a mais vivida fica e a que não cabe é avisada', () => {
    const [s, c] = comCidade('Velha'), copia = lerBackup(escreverBackup(s, T0)); if (!copia.ok) throw new Error();
    passar(c, c.visto + DIA, true); const vivida = c.relogio;
    expect(juntarBackup(s, copia.salvo, T0).iguais).toEqual(['Velha']); expect(s.cidades[0].relogio).toBe(vivida);
    comecar(s, 'B', T0 + 1); comecar(s, 'C', T0 + 2);
    const [outro] = comCidade('De fora'); outro.cidades[0].id = 'fora1';
    expect(juntarBackup(s, outro, T0)).toEqual({ entraram: [], iguais: [], sobraram: ['De fora'] }); expect(s.cidades).toHaveLength(3);
  });
  it('arquivo de outra coisa é recusado', () => { for (const t of ['', '{}', '{"tipo":"outro","salvo":{}}', '<html>']) expect(lerBackup(t).ok).toBe(false); });
});
