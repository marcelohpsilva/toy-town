// O guia: o que sugerir agora, qual é a próxima meta, o que o jogador pode fazer neste instante e por que um botão não funciona. Sugere, nunca obriga.
import { AREAS, CASA, MODELOS, OFICINA, PREFEITURA, REFORMA, type AreaId, type DeSucata, type Moeda } from './precos.ts';
import { achar, caixasAbertas, guardado, lotesLivres, moradias, podePagar, precoDeConstruir, precoDoRemendo, predios, quantos, quantosDe, saldo, terraDeSucata, type Cidade, type Endereco, type Erguido, type Morador, type Preco } from './cidade.ts';
import { noLimite, podeAbrirCaixa, precoDaCaixa, precoDaMelhoria, precoDoModelo, naoVira, proximaCaixa, quebrados, temMecanico } from './obras.ts';
import { filaCheia } from './oficina.ts';
import { snowPronta } from './snow.ts';
import { catalogo, impedimento, noBanco } from './fabrica.ts';
import { abertasAGente, naPorta } from './chegadas.ts';
import { cabeSoldado, precoDaRecarga, protegida } from './quartel.ts';
import { subida } from './prefeitura.ts';
import { contas, precoDoComodo, topoDoComodo } from './casa.ts';
import { cabePet } from './pets.ts';
import { LISTA_DE_COMODOS, type ComodoId, type ModeloDeCasa, type Tipo } from './conteudo/index.ts';

/** A ordem que ensina uma construção de cada vez e enche a caixa. Quem preferir outra constrói outra. */
const ROTEIRO: readonly DeSucata[] = ['barraco', 'mineradora', 'barraco', 'barraco', 'quartel', 'torre'];
/** Casas sem dono, descontando quem já espera uma. */
export const vagas = (c: Cidade): number => moradias(c).filter((x) => x.predio.morador === null).length - noBanco(c) - naPorta(c).length;
/** O próximo trabalhador que faz falta: o robô primeiro, depois um de cada, e o soldado quando há quartel. Null quando não há casa vazia para ele. */
export function brinquedoSugerido(c: Cidade): Tipo | null {
  if (!c.temOficina) return null;
  if (achar(c, 'quartel') && !c.tropa.length && cabeSoldado(c)) return 'soldado';
  // quem chega sozinho ocupa toda casa vaga em menos de um minuto. Por isso o trabalhador se faz antes: ele espera no banco e fica com a próxima casa
  if (!quantosDe(c, 'urso') || (vagas(c) <= 0 && noBanco(c) > 0)) return null;
  const falta = catalogo(c).filter((x) => x.chegou && x.tipo !== 'soldado' && !quantosDe(c, x.tipo)).map((x) => x.tipo);
  return falta.find((t) => !impedimento(c, t)) ?? falta[0] ?? null;
}
/** A construção que mais ajuda agora. Null quando não há lote de sucata livre. */
export function sugestao(c: Cidade): DeSucata | null {
  if (!lotesLivres(c).some((x) => terraDeSucata(x.area))) return null;
  return ROTEIRO.find((t, i) => quantos(c, t) < ROTEIRO.slice(0, i + 1).filter((x) => x === t).length && !noLimite(c, t)) ?? 'barraco';
}

/** A meta que fica no alto da tela. O jogo sem fim precisa sempre de uma. */
export interface Meta { que: 'caixa' | 'abrir' | 'prefeitura'; tem: number; falta: number; preco: number; moeda: Moeda | 'lotes'; abre: AreaId | null; pronta: boolean }
export function meta(c: Cidade): Meta {
  const caixa = c.areas.encomenda!, cheios = caixa.filter(Boolean).length, com = (que: Meta['que'], p: Preco, abre: AreaId | null, pronta: boolean): Meta => ({ que, tem: Math.floor(saldo(c, p.moeda)), falta: Math.max(0, p.quanto - Math.floor(saldo(c, p.moeda))), preco: p.quanto, moeda: p.moeda, abre, pronta });
  if (cheios < caixa.length && c.prefeitura === 1) return { que: 'caixa', tem: cheios, falta: caixa.length - cheios, preco: caixa.length, moeda: 'lotes', abre: 'encomenda', pronta: true };
  const nova = proximaCaixa(c), s = subida(c);
  if (nova && c.prefeitura === 1 && (nova === 'sapato' || !lotesLivres(c).length)) return com('abrir', precoDaCaixa(c, nova)!, nova, true);
  return com('prefeitura', s?.preco ?? { quanto: 0, moeda: 'bolinhas' }, null, !!s?.pronta);
}

export type Passo = 'oficina' | 'morar' | 'terminar' | 'receber' | 'fabricar' | 'carta' | 'comodo' | 'construir' | 'abrir' | 'prefeitura' | 'escudo' | 'corda' | 'consertar' | 'remendar' | 'esvaziar' | 'recolher' | 'catar' | 'cavar' | 'snow' | 'reformar' | 'melhorar' | 'voltar';
/** Tudo o que dá para fazer agora, do mais importante para o menos. Antes da varanda, esta lista nunca pode ficar vazia por mais que uns segundos. */
export function acoes(c: Cidade): Passo[] {
  const l: Passo[] = [], novo = brinquedoSugerido(c);
  if (!c.temOficina) { if (podePagar(c, { quanto: OFICINA.preco, moeda: 'sucata' })) l.push('oficina'); }
  if (c.esperando.length && moradias(c).some((x) => x.predio.morador === null)) l.push('morar');
  if (c.oficina.some((x) => x.origem === 'fabrica')) l.push('terminar');
  if (naPorta(c).length) l.push('receber');
  if (c.cartas.some((k) => k.chamou && !k.lida)) l.push('carta');
  if (novo && !impedimento(c, novo)) l.push('fabricar');
  if (podePagar(c, { quanto: CASA.conserto, moeda: 'sucata' }) && moradias(c).some((x) => LISTA_DE_COMODOS.some((k) => x.predio.comodos[k].quebrou !== null))) l.push('comodo');
  const livres = lotesLivres(c), s = sugestao(c), nova = proximaCaixa(c), custa = nova && precoDaCaixa(c, nova), m = c.maquina, tiro = precoDaRecarga(c);
  if ((s && podePagar(c, precoDeConstruir(c, s, 'encomenda'))) || livres.some((x) => !terraDeSucata(x.area) && podePagar(c, precoDeConstruir(c, 'casa', x.area)))) l.push('construir');
  if (nova && custa && podePagar(c, custa) && podeAbrirCaixa(c, nova)) l.push('abrir');
  if (subida(c)?.pronta) l.push('prefeitura');
  if (tiro && !protegida(c) && podePagar(c, tiro)) l.push('escudo');
  if (m?.pronta && m.corda <= 0) l.push('corda');
  if (c.oficina.some((x) => x.origem !== 'fabrica' && x.origem !== 'chegada')) l.push('consertar');
  if (quebrados(c).some((x) => podePagar(c, precoDoRemendo(x.predio)))) l.push('remendar');
  if (guardado(c, 'sucata') >= 5) l.push('esvaziar');
  if (guardado(c, 'bolinhas') >= 4) l.push('recolher');
  if (c.quintal.montinhos.length) l.push('catar');
  if (c.monte.punhados > 0 && !filaCheia(c)) l.push('cavar');
  if (snowPronta(c)) l.push('snow');
  if (c.bolinhas >= REFORMA && predios(c).some((x) => x.predio.tipo === 'barraco')) l.push('reformar');
  if (temMecanico(c) && predios(c).some(({ area, predio }) => { const p = predio.quebrado ? null : precoDaMelhoria(c, area, predio); return !!p && podePagar(c, p); })) l.push('melhorar');
  return l;
}
/** A melhoria que vale apontar. Com lote vazio ou caixa por abrir, a sucata serve melhor em outro lugar; depois, a mais barata, que é a que mais aproxima a prefeitura. */
export function melhoriaBoa(c: Cidade): Erguido | null {
  if (!temMecanico(c) || (c.prefeitura === 1 && lotesLivres(c).length)) return null;
  const quanto = ({ area, predio }: Erguido) => { const p = predio.quebrado ? null : precoDaMelhoria(c, area, predio); return p && podePagar(c, p) ? p.quanto : Infinity; };
  return predios(c).filter((x) => quanto(x) < Infinity).sort((a, b) => quanto(a) - quanto(b))[0] ?? null;
}
/** O próximo passo que vale uma dica. */
export function proximoPasso(c: Cidade): Passo {
  const l = acoes(c).filter((p) => p !== 'melhorar' || melhoriaBoa(c)), ha = (...p: Passo[]) => p.find((x) => l.includes(x));
  // há casa vazia e falta pouco para o próximo morador: catar vem antes de construir mais uma
  const novo = brinquedoSugerido(c), poupa = !!novo && !l.includes('fabricar') && c.moradores.length < 3;
  return ha('oficina', 'morar', 'terminar', 'receber', 'carta', 'fabricar', ...(poupa ? (['esvaziar', 'catar', 'cavar'] as const) : []), 'construir', 'abrir', 'prefeitura', 'escudo', 'corda', 'comodo', 'consertar', 'remendar', 'esvaziar', 'recolher', 'melhorar', 'catar', 'cavar', 'reformar') ?? 'voltar';
}

// ---------- por que não dá ----------
/** Um botão que não funciona diz o motivo, e um toque leva ao que falta. */
export type Leva = { a: 'imposto'; onde: Endereco } | { a: 'sucata' } | { a: 'bolinhas' } | { a: 'prefeitura' } | { a: 'oficina'; tipo: Tipo } | { a: 'comodo'; onde: Endereco; comodo: ComodoId } | { a: 'predio'; onde: Endereco } | { a: 'classe'; id: number } | { a: 'pets'; area: AreaId } | { a: 'quartel' } | { a: 'construir' };
export interface Porque { texto: string; leva: Leva | null }
const onde = (x: Erguido): Endereco => ({ area: x.area, lote: x.lote });
export function faltaPagar(c: Cidade, ...l: Preco[]): Porque | null {
  for (const p of l) {
    const n = Math.ceil(p.quanto - saldo(c, p.moeda));
    if (n <= 0) continue;
    if (p.moeda === 'sucata') return { texto: n === 1 ? 'Falta 1 de sucata' : `Faltam ${n.toLocaleString('pt-BR')} de sucata`, leva: { a: 'sucata' } };
    const rica = moradias(c).filter((x) => x.predio.guardado >= 1).sort((a, b) => b.predio.guardado - a.predio.guardado)[0];
    return { texto: n === 1 ? 'Falta 1 bolinha' : `Faltam ${n.toLocaleString('pt-BR')} bolinhas`, leva: rica ? { a: 'imposto', onde: onde(rica) } : { a: 'bolinhas' } };
  }
  return null;
}
const pedePrefeitura = (n: number): Porque => ({ texto: `Precisa da prefeitura ${n}`, leva: { a: 'prefeitura' } });
/** Subir a construção de nível. Null: pode. */
export function naoMelhora(c: Cidade, x: Erguido): Porque | null {
  const p = x.predio, preco = precoDaMelhoria(c, x.area, p);
  if (p.quebrado) return { texto: 'Conserte a construção primeiro', leva: { a: 'predio', onde: onde(x) } };
  if (p.desligada) return { texto: 'Desligada: só dá para vender', leva: null };
  if (!preco) {
    if (p.tipo !== 'casa' && p.tipo !== 'quartel' && p.nivel >= 3) return { texto: p.tipo === 'barraco' ? 'Barraco para no nível 3. Reforme para continuar' : 'Já está no nível máximo', leva: null };
    const prox = p.tipo === 'quartel' ? p.nivel + 1 : 1 + PREFEITURA.findIndex((q) => q.maximo > p.nivel);
    return prox > 0 && prox <= PREFEITURA.length && !(p.tipo === 'quartel' && prox > 6) ? pedePrefeitura(prox) : { texto: 'Já está no nível máximo', leva: null };
  }
  if (!temMecanico(c)) return { texto: 'Precisa de um mecânico de blocos', leva: { a: 'oficina', tipo: 'mecanico' } };
  return faltaPagar(c, preco);
}
/** Reformar um cômodo. */
export function naoReforma(c: Cidade, x: Erguido, k: ComodoId): Porque | null {
  const q = x.predio.comodos[k], p = precoDoComodo(c, x, k);
  if (q.quebrou !== null) return { texto: 'Conserte o cômodo primeiro', leva: { a: 'comodo', onde: onde(x), comodo: k } };
  if (!p) return q.nivel >= 3 ? { texto: 'Já está no nível máximo', leva: null } : { texto: `Barraco vai até o nível ${topoDoComodo(x.predio)}. Reforme a casa`, leva: { a: 'predio', onde: onde(x) } };
  return faltaPagar(c, ...contas(p));
}
/** O aviso do quintal quando a caixa já tem os seus dois pets: a reforma continua valendo, mas o jogador sabe antes de pagar. */
export const caixaComPets = (c: Cidade, o: Endereco): Porque | null => (cabePet(c, o) ? null : { texto: 'Esta caixa já tem 2 pets', leva: { a: 'pets', area: o.area } });
/** Virar outro modelo de casa. */
export function naoTroca(c: Cidade, x: Erguido, modelo: ModeloDeCasa, m: Morador | null): Porque | null {
  const n = naoVira(c, x.predio, modelo);
  if (n === 'mesmo') return { texto: 'É a casa de agora', leva: null };
  if (n === 'prefeitura') return pedePrefeitura(MODELOS[modelo].desde);
  if (n === 'classe') return { texto: modelo === 'console' ? 'Só classe alta' : 'Só classe média ou alta', leva: m ? { a: 'classe', id: m.id } : null };
  return faltaPagar(c, precoDoModelo(x.area, x.predio, modelo));
}
/** Fabricar um trabalhador ou um soldado. */
export function naoFabrica(c: Cidade, t: Tipo): string | null { const i = impedimento(c, t); return i === 'quartel' ? (achar(c, 'quartel') ? 'Dois por caixa: abra outra caixa para mais soldados' : 'Precisa do quartel') : i === 'banco' ? 'O banco está cheio: dê uma casa a quem espera' : null; }
/** Quantas pessoas ainda faltam para as casas vazias, e em quantas alguém pode aparecer sozinho. */
export const casasEsperando = (c: Cidade): number => abertasAGente(c).length;
export const bairroAberto = (c: Cidade, a: AreaId): boolean => caixasAbertas(c).some((x) => AREAS[x].bairro === AREAS[a].bairro);
