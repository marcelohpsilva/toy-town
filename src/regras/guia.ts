// O guia: o que sugerir agora, qual é a próxima meta e o que o jogador pode fazer neste instante. Sugere, nunca obriga.
import { ABAS, CASA, OFICINA, PREFEITURA, REFORMA, type AreaId, type DeSucata, type Moeda } from './precos.ts';
import { guardado, lotesLivres, moradias, podePagar, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, predios, quantos, saldo, terraDeSucata, type Cidade, type Erguido, type Preco } from './cidade.ts';
import { noLimite, podeAbrirAba, precoDaMelhoria, prefeituraPronta, quebrados } from './obras.ts';
import { filaCheia } from './oficina.ts';
import { snowPronta } from './snow.ts';
import { chegou, impedimento, noBanco } from './fabrica.ts';
import { LISTA_DE_COMODOS, TIPOS, type Tipo } from './conteudo/index.ts';

/** A ordem que ensina uma construção de cada vez e enche a caixa. Quem preferir outra constrói outra. */
const ROTEIRO: readonly DeSucata[] = ['barraco', 'mineradora', 'barraco', 'barraco', 'torre', 'quartel'];
/** Casas sem dono, descontando quem já espera uma. */
export const vagas = (c: Cidade): number => moradias(c).filter((x) => x.predio.morador === null).length - noBanco(c);
/** O próximo brinquedo que faz falta: primeiro robô, urso e palhaço, depois um de cada, depois o que houver sucata para fazer. Null quando não há casa vazia para ele. */
export function brinquedoSugerido(c: Cidade): Tipo | null {
  if (!c.temOficina || vagas(c) <= 0) return null;
  const tem = (t: Tipo) => c.moradores.some((m) => m.tipo === t) || c.esperando.some((b) => b.tipo === t) || c.oficina.some((s) => s.origem === 'fabrica' && s.quem.tipo === t);
  const falta = TIPOS.filter((t) => chegou(c, t) && !tem(t));
  if (falta.length) return falta.find((t) => !impedimento(c, t)) ?? falta[0];
  return TIPOS.filter((t) => !impedimento(c, t)).sort((a, b) => c.moradores.filter((m) => m.tipo === a).length - c.moradores.filter((m) => m.tipo === b).length)[0] ?? null;
}
/** A construção que mais ajuda agora. Null quando não há lote de sucata livre. */
export function sugestao(c: Cidade): DeSucata | null {
  if (!lotesLivres(c).some((x) => terraDeSucata(x.area))) return null;
  const falta = ROTEIRO.find((t, i) => quantos(c, t) < ROTEIRO.slice(0, i + 1).filter((x) => x === t).length && !noLimite(c, t));
  if (falta) return falta;
  const tetos = moradias(c).filter((x) => terraDeSucata(x.area)).length;
  return !noLimite(c, 'mineradora') && !c.esperando.length && tetos >= quantos(c, 'mineradora') * 3 ? 'mineradora' : 'barraco';
}

/** A meta que fica no alto da tela. O jogo sem fim precisa sempre de uma. */
export interface Meta { que: 'caixa' | 'aba' | 'prefeitura'; tem: number; falta: number; preco: number; moeda: Moeda | 'lotes'; abre: AreaId | null; pronta: boolean }
export function meta(c: Cidade): Meta {
  const caixa = c.areas.caixa!, cheios = caixa.filter(Boolean).length, com = (que: Meta['que'], p: Preco, abre: AreaId | null, pronta: boolean): Meta => ({ que, tem: Math.floor(saldo(c, p.moeda)), falta: Math.max(0, p.quanto - Math.floor(saldo(c, p.moeda))), preco: p.quanto, moeda: p.moeda, abre, pronta });
  if (cheios < caixa.length && c.prefeitura === 1) return { que: 'caixa', tem: cheios, falta: caixa.length - cheios, preco: caixa.length, moeda: 'lotes', abre: 'caixa', pronta: true };
  const aba = precoDaAba(c);
  if (aba && c.prefeitura === 1) return com('aba', aba, ABAS.find((a) => !c.areas[a]) ?? null, true);
  return com('prefeitura', precoDaPrefeitura(c.prefeitura + 1) ?? { quanto: 0, moeda: 'bolinhas' }, PREFEITURA[c.prefeitura]?.abre ?? null, prefeituraPronta(c));
}

export type Passo = 'oficina' | 'morar' | 'terminar' | 'fabricar' | 'carta' | 'comodo' | 'construir' | 'aba' | 'prefeitura' | 'corda' | 'consertar' | 'remendar' | 'esvaziar' | 'recolher' | 'catar' | 'cavar' | 'snow' | 'reformar' | 'melhorar' | 'voltar';
/** Tudo o que dá para fazer agora, do mais importante para o menos. Antes da varanda, esta lista nunca pode ficar vazia por mais que uns segundos. */
export function acoes(c: Cidade): Passo[] {
  const l: Passo[] = [], novo = brinquedoSugerido(c);
  if (!c.temOficina) { if (podePagar(c, { quanto: OFICINA.preco, moeda: 'sucata' })) l.push('oficina'); }
  if (c.esperando.length && moradias(c).some((x) => x.predio.morador === null)) l.push('morar');
  if (c.oficina.some((x) => x.origem === 'fabrica')) l.push('terminar');
  if (c.cartas.some((k) => k.chamou && !k.lida)) l.push('carta');
  if (novo && !impedimento(c, novo)) l.push('fabricar');
  if (podePagar(c, { quanto: CASA.conserto, moeda: 'sucata' }) && moradias(c).some((x) => LISTA_DE_COMODOS.some((k) => x.predio.comodos[k].quebrou !== null))) l.push('comodo');
  const livres = lotesLivres(c), s = sugestao(c), aba = precoDaAba(c), alvo = precoDaPrefeitura(c.prefeitura + 1), m = c.maquina;
  if ((s && podePagar(c, precoDeConstruir(s, 'caixa'))) || livres.some((x) => !terraDeSucata(x.area) && podePagar(c, precoDeConstruir('casa', x.area)))) l.push('construir');
  if (aba && podePagar(c, aba) && ABAS.some((a) => podeAbrirAba(c, a))) l.push('aba');
  if (alvo && prefeituraPronta(c) && podePagar(c, alvo)) l.push('prefeitura');
  if (m?.pronta && m.corda <= 0) l.push('corda');
  if (c.oficina.some((x) => x.origem !== 'fabrica')) l.push('consertar');
  if (quebrados(c).some((x) => podePagar(c, precoDoRemendo(x.predio)))) l.push('remendar');
  if (guardado(c, 'sucata') >= 5) l.push('esvaziar');
  if (guardado(c, 'bolinhas') >= 4) l.push('recolher');
  if (c.quintal.montinhos.length) l.push('catar');
  if (c.monte.punhados > 0 && !filaCheia(c)) l.push('cavar');
  if (snowPronta(c)) l.push('snow');
  if (c.bolinhas >= REFORMA && predios(c).some((x) => x.predio.tipo === 'barraco')) l.push('reformar');
  if (predios(c).some(({ area, predio }) => { const p = predio.quebrado ? null : precoDaMelhoria(c, area, predio); return !!p && podePagar(c, p); })) l.push('melhorar');
  return l;
}
/** A melhoria que vale apontar. Antes da varanda, só com o papelão todo ocupado, e só a que traz mais sucata sem passar de um quarto da meta: feita mais cedo, ela come o que faltava para a próxima construção e a cidade para de crescer. O jogador continua livre para melhorar quando quiser. */
export function melhoriaBoa(c: Cidade): Erguido | null {
  const cedo = c.prefeitura === 1;
  if (cedo && (lotesLivres(c).length || precoDaAba(c))) return null;
  const quanto = ({ area, predio }: Erguido) => { const p = predio.quebrado ? null : precoDaMelhoria(c, area, predio); return p && podePagar(c, p) && (!cedo || ((predio.tipo === 'torre' || predio.tipo === 'quartel') && p.quanto <= PREFEITURA[1].preco / 4)) ? p.quanto : Infinity; };
  return predios(c).filter((x) => quanto(x) < Infinity).sort((a, b) => quanto(a) - quanto(b))[0] ?? null;
}
/** O próximo passo que vale uma dica. */
export function proximoPasso(c: Cidade): Passo {
  const l = acoes(c).filter((p) => p !== 'melhorar' || melhoriaBoa(c)), ha = (...p: Passo[]) => p.find((x) => l.includes(x));
  // há casa vazia e falta pouco para o próximo morador: catar vem antes de construir mais uma
  const novo = brinquedoSugerido(c), poupa = !!novo && !l.includes('fabricar') && c.moradores.length < 3;
  return ha('oficina', 'morar', 'terminar', 'carta', 'fabricar', ...(poupa ? (['esvaziar', 'catar', 'cavar'] as const) : []), 'construir', 'aba', 'prefeitura', 'corda', 'comodo', 'consertar', 'remendar', 'esvaziar', 'recolher', 'catar', 'cavar', 'reformar', 'melhorar') ?? 'voltar';
}
