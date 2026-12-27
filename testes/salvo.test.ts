import { describe, expect, it } from 'vitest';
import { instalar } from '../src/regras/casa';
import { sucata, type Cidade } from '../src/regras/cidade';
import { LISTA_DE_COMODOS } from '../src/regras/conteudo';
import { abrirCaixa, construir } from '../src/regras/obras';
import { cavar, criarBoneco, darCorda, novoServico } from '../src/regras/oficina';
import { DIA, HORA, QUINTAL } from '../src/regras/precos';
import { passar } from '../src/regras/tempo';
import { alvo } from '../src/regras/humor';
import { moradias, moradorDe, predios } from '../src/regras/cidade';
import { AREAS, CAIXAS } from '../src/regras/precos';
import { escudoResta, lugares } from '../src/regras/quartel';
import v3 from './cidades/v3.json';
import { caixaPronta, poe } from './ajuda';
import { HERANCA, VERSAO, abrirCopia, comecar, copiar, desfazerTroca, escreverBackup, juntarBackup, lerBackup, lerSalvo, mudou, novoSalvo, renomear, todas, unir, type Salvo } from '../src/regras/salvo';

const T0 = 1_800_000_000_000, ler = (x: unknown): Salvo => { const r = lerSalvo(x); if (!r.ok) throw new Error(r.motivo); return r.salvo; };
function comCidade(nome = 'Vila'): [Salvo, Cidade] { const s = novoSalvo(), c = comecar(s, nome, T0); for (let i = 0; i < 11; i++) cavar(c); c.oficina.push(novoServico(c, 'monte', criarBoneco(c, 'palhaco'), ['sujo'])); c.bolinhas = 300; poe(c, 90); construir(c, 'encomenda', 1, 'barraco'); construir(c, 'encomenda', 4, 'mineradora'); c.maquina!.pronta = true; darCorda(c, 3); passar(c, T0 + HORA, true); return [s, c]; }

describe('formato', () => {
  it('ida e volta não muda nada', () => { const [s] = comCidade(); expect(ler(JSON.stringify(s))).toEqual(JSON.parse(JSON.stringify(s))); expect(ler(s)).toEqual(JSON.parse(JSON.stringify(s))); });
  it('já tem lugar para tudo o que vem depois', () => {
    const [, c] = comCidade();
    for (const k of ['prefeitura', 'recursos', 'energia', 'profissoes', 'vizinhos', 'amigos', 'exercito', 'investimentos', 'emprestimos', 'catastrofes'] as const) expect(c[k]).toBeDefined();
    expect(Object.keys(novoSalvo().album)).toEqual(['moradores', 'animacoes', 'raros', 'vizinhos', 'facanhas']);
    // o que uma etapa futura guardar nesses lugares sobrevive a esta versão
    c.vizinhos = [{ nome: 'x', amizade: 12 }]; expect(ler(JSON.stringify({ ...novoSalvo(), cidade: c })).cidade!.vizinhos).toEqual([{ nome: 'x', amizade: 12 }]);
  });
  it('o que não dá para ler é recusado, nunca trocado por uma cidade vazia', () => {
    const [s] = comCidade();
    for (const ruim of ['', 'oi', '{}', 'null', '[]', '{"versao":1}', { versao: 1, cidades: [{}] }, { versao: 1, cidades: [{ ...s.cidade, areas: 3 }] }, { ...s, versao: 0 }, { ...s, cidade: { ...s.cidade, areas: 3 } }, { ...s, copias: [{ id: 'x', feita: 1, cidade: {} }] }, { ...s, copias: 3 }]) expect(lerSalvo(ruim).ok).toBe(false);
    expect(lerSalvo({ ...s, versao: VERSAO + 1 })).toEqual({ ok: false, motivo: 'do futuro' });
  });
  it('valores absurdos são aparados e os bons ficam', () => {
    const [s] = comCidade(), c = JSON.parse(JSON.stringify(s.cidade));
    Object.assign(c, { bolinhas: -50, foto: 'javascript:alert(1)', nome: 'x'.repeat(200) }); c.monte.punhados = 9999; c.recursos.metal = 'muita'; c.quintal.montinhos.push({ id: 1, lugar: 900, vale: -3 }, 'lixo', null); c.quintal.peca = 1e12; c.areas.encomenda[1].tipo = 'castelo'; c.maquina.corda = 1e30; c.areas.encomenda.push({}, {}, {}); c.areas.lua = [{}]; c.moradores.push({ tipo: 'dragao' }); c.oficina[0].quem.cores = { corpo: 'url(x)', cabeca: '#ff0000' };
    const l = ler({ ...s, cidade: c }).cidade!;
    expect(l).toMatchObject({ bolinhas: 0, recursos: { metal: 0 }, foto: '' }); expect(l.quintal.peca).toBe(QUINTAL.peca); for (const m of l.quintal.montinhos) { expect(m.vale).toBeGreaterThan(0); expect(m.lugar).toBeLessThan(QUINTAL.lugares); } expect(l.areas.encomenda![1]!.tipo).toBe('casa');
    expect(l.nome).toHaveLength(24); expect(l.monte.punhados).toBe(12); expect(l.maquina!.corda).toBe(8 * HORA); expect(l.areas.encomenda).toHaveLength(6); expect(Object.keys(l.areas)).toEqual(['encomenda']); expect(l.moradores.every((m) => m.tipo !== ('dragao' as string))).toBe(true); expect(l.oficina[0].quem.cores).toEqual({ cabeca: '#ff0000' });
  });
  it('defeito que o brinquedo não pode ter é trocado por um dos dele, e ninguém se perde', () => {
    const [s] = comCidade(), c = JSON.parse(JSON.stringify(s.cidade)), urso = { id: 70, tipo: 'urso', nome: 'Bento', mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' };
    c.oficina = [{ id: 1, origem: 'monte', quem: urso, estragos: ['emperrado'], feitos: [] }, { id: 2, origem: 'monte', quem: { ...urso, id: 71 }, estragos: ['defeito de amanhã'], feitos: [] }, { id: 3, origem: 'monte', quem: { ...urso, id: 72 }, estragos: ['frouxo', 'descosturado'], feitos: [] }];
    expect(ler({ ...s, cidade: c }).cidade!.oficina.map((x) => [x.quem.id, x.estragos])).toEqual([[70, ['sujo']], [71, ['sujo']], [72, ['descosturado']]]);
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
    const l = lerSalvo(JSON.stringify(velho)); if (!l.ok) throw new Error(l.motivo); const c = l.salvo.cidade!;
    expect(l.atualizado).toBe(true); expect(l.salvo.versao).toBe(VERSAO); expect(c).toMatchObject({ nome: 'Vila Velha', bolinhas: 731, relogio: 2 * DIA, prefeitura: 1, marcos: ['tutorial', 'corda'] }); expect(sucata(c)).toBe(HERANCA);
    expect(c.areas.encomenda!.map((p) => p?.tipo ?? null)).toEqual(['casa', null, 'casa', null, null, null]); expect(c.areas.encomenda![0]).toMatchObject({ modelo: 'papelao', morador: 3, guardado: 8.25, quebrado: false });
    expect(c.moradores.map((m) => m.nome)).toEqual(['Paçoca']); expect(c.maquina).toMatchObject({ pronta: true, corda: 3 * HORA, rumo: 0.5 }); expect(c.ferramentas).toContain('martelo'); expect(c.quintal.montinhos.length).toBeGreaterThan(2);
  });
  it('a cidade que veio joga pelas regras novas', () => {
    const c = ler(velho).cidade!; for (let i = 0; i < 6; i++) if (!c.areas.encomenda![i]) construir(c, 'encomenda', i, i === 1 ? 'mineradora' : 'barraco'); expect(sucata(c)).toBe(HERANCA - 15 - 30); poe(c, 30); expect(abrirCaixa(c, 'sapato')).toBe(true);
    expect(passar(c, c.visto + HORA, true).escavada).toBeCloseTo(120);
  });
  it('uma cópia guardada antes também abre', () => { const l = lerBackup(JSON.stringify({ tipo: 'toy-town-backup', feito: '', salvo: velho })); expect(l.ok && l.salvo.cidade!.areas.encomenda![0]!.tipo).toBe('casa'); });
  it('o que a versão nova grava, ela mesma lê igual', () => { const c = caixaPronta(); poe(c, 500); abrirCaixa(c, 'sapato'); construir(c, 'sapato', 2, 'barraco'); c.areas.encomenda![1]!.quebrado = true; const s = { ...novoSalvo(), cidade: c }; expect(ler(JSON.stringify(s)).cidade).toEqual(JSON.parse(JSON.stringify(c))); });
});

describe('da versão 2 para a 3: tipos de sucata, humor e cópias', () => {
  const urso = { id: 3, tipo: 'urso', nome: 'Paçoca', mania: 0, tom: 0, cores: { touca: '#ffc629' }, enfeite: 'flor', raridade: 'feira', consertado: 5 }, casa = (o: object) => ({ tipo: 'barraco', modelo: 'papelao', nivel: 2, morador: null, guardado: 3, uso: 9, quebrado: false, ...o });
  /** Como a 0.3.1 gravava. */
  const cidade = (id: string, o: object = {}) => ({ id, nome: `Vila ${id}`, visto: T0, relogio: 3 * DIA, sucata: 1001, catada: 5000, bolinhas: 731, ganhas: 900, sorte: 77, proximo: 40, areas: { caixa: [casa({ morador: 3 }), casa({ quebrado: true }), casa({ tipo: 'mineradora', quebrado: true, guardado: 80 }), casa({ tipo: 'casa', nivel: 5 }), null, null], esquerda: [null, null, null, null] }, moradores: [urso], esperando: [{ ...urso, id: 8, nome: 'Bento' }], oficina: [{ id: 20, origem: 'monte', quem: { ...urso, id: 9, tipo: 'palhaco' }, estragos: ['sujo', 'frouxo'], feitos: ['sujo'] }], monte: { punhados: 4, cavados: 30, seco: 1 }, maquina: null, quintal: { montinhos: [{ id: 30, lugar: 2, vale: 2, oculto: false }], peca: 10, avista: 10 }, ronda: 5, respiro: 7, ferramentas: ['esponja', 'martelo'], sabe: ['sujo'], consertos: 4, enguico: 100, snow: { espera: 0, restam: 2 }, marcos: ['tutorial'], foto: 'data:image/jpeg;base64,AAAA', prefeitura: 1, recursos: { plastico: 0, metal: 0, pano: 0, pilha: 0 }, ...o });
  const velho = { versao: 2, quando: 9, emJogo: 'b', apagadas: ['x9'], album: { animacoes: ['espirro'] }, cidades: [cidade('a'), cidade('b'), cidade('c')] };
  it('nenhuma das três cidades some: a da mesa continua na mesa e as outras viram cópias', () => { const s = ler(JSON.stringify(velho)); expect(s.cidade!.nome).toBe('Vila b'); expect(s.copias.map((k) => k?.cidade.nome ?? null)).toEqual(['Vila a', 'Vila c', null]); expect(s.album.animacoes).toEqual(['espirro']); for (const c of todas(s)) expect(c).toMatchObject({ bolinhas: 731, prefeitura: 2, foto: 'data:image/jpeg;base64,AAAA' }); });
  it('sem cidade na mesa, as três viram cópias', () => { const s = ler({ ...velho, emJogo: null }); expect(s.cidade).toBeNull(); expect(s.copias.map((k) => k?.cidade.nome)).toEqual(['Vila a', 'Vila b', 'Vila c']); });
  it('sucata em três partes iguais, oficina pronta, humor 65 e tudo no nível 1', () => {
    const c = ler(velho).cidade!; expect(sucata(c)).toBe(1001); expect(Math.max(...['metal', 'pano', 'plastico'].map((m) => c.recursos[m as 'metal'])) - Math.min(c.recursos.metal, c.recursos.pano, c.recursos.plastico)).toBeLessThanOrEqual(1);
    expect(c.temOficina).toBe(true); expect(c.moradores[0]).toMatchObject({ nome: 'Paçoca', cores: { touca: '#ffc629' }, enfeite: 'flor', humor: 65, greve: false, imposto: 1 }); expect(c.areas.encomenda![0]).toMatchObject({ tipo: 'barraco', nivel: 2, morador: 3, guardado: 3 }); for (const k of LISTA_DE_COMODOS) expect(c.areas.encomenda![0]!.comodos[k]).toEqual({ nivel: 1, quebrou: null, remendo: 0 });
    expect(c.esperando.map((b) => b.nome)).toEqual(['Bento']); expect(c.oficina[0].feitos).toEqual(['sujo']); expect(c.areas.encomenda![3]).toMatchObject({ tipo: 'casa', nivel: 5 });
  });
  it('moradia que estava quebrada passa a ter um cômodo quebrado; mineradora continua para martelar', () => { const l = ler(velho).cidade!.areas.encomenda!; expect(l[1]!.quebrado).toBe(false); expect(LISTA_DE_COMODOS.filter((k) => l[1]!.comodos[k].quebrou !== null)).toHaveLength(1); expect(l[2]).toMatchObject({ quebrado: true, guardado: 80 }); });
  it('a cidade que veio vive pelas regras novas', () => { const c = ler(velho).cidade!; passar(c, c.visto + 5000, false); expect(c.moradores[0].humor).toBeGreaterThan(25); expect(c.esperando).toHaveLength(1); expect(instalar(c, 8, { area: 'encomenda', lote: 1 })).not.toBeNull(); c.oficina = []; expect(ler(JSON.stringify({ ...novoSalvo(), cidade: c })).cidade).toEqual(JSON.parse(JSON.stringify(c))); });
});

describe('da versão 3 para a 4: a caixa com abas virou quarteirões', () => {
  // três cidades gravadas pela 0.4.0 de verdade: na mesa, numa cópia e na rede de segurança
  type Velho = { id: string; nome: string; bolinhas: number; prefeitura: number; relogio: number; album?: unknown; recursos: Record<string, number>; areas: Record<string, ({ tipo: string; nivel: number; modelo: string; morador: number | null; guardado: number; comodos: Record<string, { nivel: number; quebrou: number | null }>; utensilios: (string | null)[] } | null)[]>; moradores: { id: number; nome: string; tipo: string; imposto: number; greve: boolean }[]; esperando: { nome: string }[]; ferramentas: string[]; sabe: string[]; marcos: string[] };
  const novo = ler(JSON.stringify(v3)), pares: [string, Velho, Cidade][] = [['mesa', v3.cidade as unknown as Velho, novo.cidade!], ['cópia', v3.copias[0]!.cidade as unknown as Velho, novo.copias[0]!.cidade], ['rede', v3.anterior.cidade as unknown as Velho, novo.anterior!.cidade]];
  it.each(pares)('ninguém perde nada: %s', (_, a, c) => {
    expect(c).toMatchObject({ id: a.id, nome: a.nome, bolinhas: a.bolinhas, relogio: a.relogio, recursos: a.recursos, ferramentas: a.ferramentas, sabe: a.sabe }); expect(c.prefeitura).toBeGreaterThanOrEqual(a.prefeitura); for (const m of a.marcos) expect(c.marcos).toContain(m);
    // todas as construções, com o nível, o modelo, o que havia na porta e as melhorias
    const chave = (p: { tipo: string; nivel: number; modelo: string; guardado: number; comodos: object }) => JSON.stringify([p.tipo, p.nivel, p.modelo, p.guardado, Object.values(p.comodos as Record<string, { nivel: number }>).map((k) => k.nivel)]), velhas = Object.values(a.areas).flat().filter((p) => !!p);
    expect(predios(c).map((x) => chave(x.predio)).sort()).toEqual(velhas.map(chave).sort());
    // todos os brinquedos, cada um na mesma construção; o soldado, no quartel
    const civis = a.moradores.filter((m) => m.tipo !== 'soldado'), soldados = a.moradores.filter((m) => m.tipo === 'soldado');
    expect(c.moradores.map((m) => m.nome).sort()).toEqual(civis.map((m) => m.nome).sort()); for (const s of soldados) expect(c.tropa.map((x) => x.nome)).toContain(s.nome);
    for (const x of moradias(c)) if (x.predio.morador !== null) { const antes = velhas.find((p) => p.morador === x.predio.morador)!; expect(chave(antes)).toBe(chave(x.predio)); }
    expect(new Set(moradias(c).flatMap((x) => x.predio.morador ?? [])).size).toBe(civis.filter((m) => velhas.some((p) => p.morador === m.id)).length);
    for (const l of Object.values(c.areas)) expect(l).toHaveLength(6);
  });
  it('quem morava na caixa continua no mesmo lote, e as caixas abrem na ordem', () => { const [, a, c] = pares[0]; a.areas.caixa.forEach((p, i) => expect(c.areas.encomenda![i]?.tipo ?? null).toBe(p?.tipo ?? null)); const abertas = CAIXAS.filter((k) => c.areas[k]); expect(abertas.slice(0, 4)).toEqual(['encomenda', 'sapato', 'cereal', 'pizza']); expect(AREAS[abertas.at(-1)!].bairro).toBe('varanda'); });
  it('ninguém em greve nem bravo por causa da mudança, e a felicidade já é a das regras novas', () => { for (const [, , c] of pares) for (const x of moradias(c)) { const m = moradorDe(c, x.predio); if (!m) continue; expect(m.greve).toBe(false); expect(m.humor).toBe(alvo(c, x, m)); expect(m.imposto === 1 || m.humor >= 40).toBe(true); } });
  it('uma mineradora ligada, a outra espera a venda pelo valor inteiro; o quartel tem tropa e escudo cheio', () => { const [, , c] = pares[0], minas = predios(c).filter((x) => x.predio.tipo === 'mineradora'); expect(minas).toHaveLength(2); expect(minas.filter((x) => !x.predio.desligada)).toHaveLength(1); expect(c.tropa.length).toBeGreaterThanOrEqual(lugares(1)); expect(escudoResta(c)).toBeGreaterThan(0); expect(c.notas.length).toBeGreaterThan(1); });
  it('a mudança acontece uma vez só: gravada, a cidade volta igual', () => { const s = JSON.parse(JSON.stringify(novo)); expect(ler(s)).toEqual(s); });
  it('a Snow não rouba na primeira visita depois da mudança, e a cidade vive dez dias sem se perder', () => { const c = ler(JSON.stringify(v3)).cidade!; expect(c.snow.visitas).toBe(0); const n = predios(c).length, g = c.moradores.length; passar(c, c.visto + 10 * DIA, false); expect(predios(c)).toHaveLength(n); expect(c.moradores).toHaveLength(g); });
});

describe('minhas cidades', () => {
  it('uma cópia é uma foto: a cidade continua andando e a cópia, não', () => { const [s, c] = comCidade(), k = copiar(s, T0)!, antes = JSON.stringify(k.cidade); passar(c, c.visto + DIA, true); expect(JSON.stringify(s.copias[0]!.cidade)).toBe(antes); expect(mudou(s)).toBe(true); });
  it('três vagas; com todas ocupadas, só troca a que o jogador escolher', () => { const [s] = comCidade(); for (let i = 0; i < 3; i++) expect(copiar(s, T0 + i)).not.toBeNull(); expect(copiar(s, T0 + 9)).toBeNull(); const { id } = s.copias[1]!; expect(copiar(s, T0 + 9, 1)).not.toBeNull(); expect(s.copias[1]!.id).not.toBe(id); expect(s.apagadas).toEqual([id]); expect(new Set(s.copias.map((k) => k!.id)).size).toBe(3); });
  it('abrir uma cópia volta àquele instante, com o relógio contando de agora, e a cópia continua lá', () => { const [s, c] = comCidade(), k = copiar(s, T0)!, b = c.bolinhas; c.bolinhas = 5; passar(c, c.visto + DIA, true); const a = abrirCopia(s, k.id, T0 + 30 * DIA)!; expect(a.bolinhas).toBe(b); expect(a.visto).toBe(T0 + 30 * DIA); expect(s.copias[0]!.id).toBe(k.id); expect(passar(a, T0 + 30 * DIA, false)).toMatchObject({ tempo: 0, aluguel: 0 }); a.bolinhas = 77; expect(s.copias[0]!.cidade.bolinhas).toBe(b); expect(abrirCopia(s, 'nada', T0)).toBeNull(); });
  it('o que saiu da mesa sem cópia fica na rede de segurança, e dá para voltar', () => { const [s] = comCidade('Primeira'); comecar(s, 'Segunda', T0 + DIA); expect(s.anterior!.cidade.nome).toBe('Primeira'); expect(ler(JSON.stringify(s)).anterior!.cidade.nome).toBe('Primeira'); expect(desfazerTroca(s, T0 + DIA)!.nome).toBe('Primeira'); expect(s.anterior!.cidade.nome).toBe('Segunda'); expect(desfazerTroca(novoSalvo(), T0)).toBeNull(); });
  it('começar outra com a atual guardada não usa a rede', () => { const [s, c] = comCidade('Primeira'); copiar(s, T0); comecar(s, 'Segunda', T0); expect(s.anterior).toBeNull(); expect(s.cidade!.nome).toBe('Segunda'); expect(s.cidade!.id).not.toBe(c.id); expect(s.copias[0]!.cidade.nome).toBe('Primeira'); });
  it('renomear só muda o nome', () => { const [s, c] = comCidade(); expect(renomear(s, '  Vila   Nova ')).toBe(true); expect(c.nome).toBe('Vila Nova'); expect(renomear(s, '   ')).toBe(false); expect(renomear(novoSalvo(), 'x')).toBe(false); });
});

describe('dois lugares que se desencontraram', () => {
  it('a cidade que só existe no mais velho ganha uma vaga', () => { const [velho, c] = comCidade('Antiga'), novo = novoSalvo(); velho.album.animacoes.push('espirro'); comecar(novo, 'Nova', T0 + 9); expect(unir(novo, velho)).toEqual([]); expect(novo.cidade!.nome).toBe('Nova'); expect(novo.copias[0]!.cidade.id).toBe(c.id); expect(novo.album.animacoes).toEqual(['espirro']); });
  it('cópia trocada de propósito não volta sozinha', () => { const [s] = comCidade(); copiar(s, T0); const velho = ler(JSON.stringify(s)); copiar(s, T0 + 5, 0); expect(unir(s, velho)).toEqual([]); expect(s.copias.filter(Boolean)).toHaveLength(1); });
  it('mesma cidade nos dois: vale a do mais novo. A que não couber em vaga nem na rede é devolvida', () => { const [velho, c] = comCidade('Uma'), novo = ler(JSON.stringify(velho)); novo.cidade!.bolinhas = 7; expect(unir(novo, velho)).toEqual([]); expect(novo.cidade!.bolinhas).toBe(7); expect(novo.copias).toEqual([null, null, null]); for (let i = 0; i < 3; i++) copiar(novo, T0 + i); c.id = 'outra'; expect(unir(novo, velho)).toEqual([]); expect(novo.anterior!.cidade.id).toBe('outra'); const mais = structuredClone(velho); mais.cidade!.id = 'mais'; expect(unir(novo, mais).map((x) => x.id)).toEqual(['mais']); });
});

describe('arquivo de segurança', () => {
  it('traz tudo de volta num aparelho vazio', () => { const [s] = comCidade(); copiar(s, T0); s.album.animacoes.push('espirro'); const l = lerBackup(escreverBackup(s, T0)), novo = novoSalvo(); if (!l.ok) throw new Error(); expect(juntarBackup(novo, l.salvo, T0 + DIA)).toEqual({ entraram: ['Vila', 'Vila'], iguais: [], sobraram: [] }); expect({ ...novo.cidade!, visto: 0 }).toEqual({ ...JSON.parse(JSON.stringify(s.cidade)), visto: 0 }); expect(novo.cidade!.visto).toBe(T0 + DIA); expect(novo.copias[0]!.id).toBe(s.copias[0]!.id); });
  it('importar nunca apaga nem troca a cidade da mesa, e a que não cabe é avisada', () => { const [s, c] = comCidade('Velha'), l = lerBackup(escreverBackup(s, T0)); if (!l.ok) throw new Error(); passar(c, c.visto + DIA, true); expect(juntarBackup(s, l.salvo, T0).iguais).toEqual(['Velha']); for (let i = 0; i < 3; i++) copiar(s, T0 + i); const [fora] = comCidade('De fora'); fora.cidade!.id = 'fora1'; expect(juntarBackup(s, fora, T0)).toEqual({ entraram: [], iguais: [], sobraram: ['De fora'] }); expect(s.cidade).toBe(c); });
  it('arquivo de outra coisa é recusado', () => { for (const t of ['', '{}', '{"tipo":"outro","salvo":{}}', '<html>']) expect(lerBackup(t).ok).toBe(false); });
});
