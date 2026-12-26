// O guia: o que sugerir agora, qual é a próxima meta e o que o jogador pode fazer neste instante. Sugere, nunca obriga.
import { ABAS, PREFEITURA, REFORMA, type AreaId, type DeSucata, type Moeda } from './precos.ts';
import { guardado, lotesLivres, moradias, podePagar, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, predios, quantos, terraDeSucata, type Cidade, type Erguido, type Preco } from './cidade.ts';
import { noLimite, podeAbrirAba, precoDaMelhoria, prefeituraPronta, quebrados } from './obras.ts';
import { filaCheia, snowPronta } from './oficina.ts';

/** A ordem que ensina uma construção de cada vez e enche a caixa. Quem preferir outra constrói outra. */
const ROTEIRO: readonly DeSucata[] = ['barraco', 'mineradora', 'barraco', 'barraco', 'torre', 'quartel'];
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
  const caixa = c.areas.caixa!, cheios = caixa.filter(Boolean).length, com = (que: Meta['que'], p: Preco, abre: AreaId | null, pronta: boolean): Meta => ({ que, tem: Math.floor(c[p.moeda]), falta: Math.max(0, p.quanto - Math.floor(c[p.moeda])), preco: p.quanto, moeda: p.moeda, abre, pronta });
  if (cheios < caixa.length && c.prefeitura === 1) return { que: 'caixa', tem: cheios, falta: caixa.length - cheios, preco: caixa.length, moeda: 'lotes', abre: 'caixa', pronta: true };
  const aba = precoDaAba(c);
  if (aba && c.prefeitura === 1) return com('aba', aba, ABAS.find((a) => !c.areas[a]) ?? null, true);
  return com('prefeitura', precoDaPrefeitura(c.prefeitura + 1) ?? { quanto: 0, moeda: 'bolinhas' }, PREFEITURA[c.prefeitura]?.abre ?? null, prefeituraPronta(c));
}

export type Passo = 'construir' | 'aba' | 'prefeitura' | 'corda' | 'consertar' | 'remendar' | 'esvaziar' | 'recolher' | 'catar' | 'cavar' | 'snow' | 'reformar' | 'melhorar' | 'voltar';
/** Tudo o que dá para fazer agora, do mais importante para o menos. Antes da varanda, esta lista nunca pode ficar vazia por mais que uns segundos. */
export function acoes(c: Cidade): Passo[] {
  const l: Passo[] = [], livres = lotesLivres(c), s = sugestao(c), aba = precoDaAba(c), alvo = precoDaPrefeitura(c.prefeitura + 1), m = c.maquina;
  if ((s && podePagar(c, precoDeConstruir(s, 'caixa'))) || livres.some((x) => !terraDeSucata(x.area) && podePagar(c, precoDeConstruir('casa', x.area)))) l.push('construir');
  if (aba && podePagar(c, aba) && ABAS.some((a) => podeAbrirAba(c, a))) l.push('aba');
  if (alvo && prefeituraPronta(c) && podePagar(c, alvo)) l.push('prefeitura');
  if (m?.pronta && m.corda <= 0) l.push('corda');
  if (c.oficina.length) l.push('consertar');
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
  // o primeiro barraco está de pé e vazio: é hora de achar quem more nele
  if (quantos(c, 'barraco') && !c.moradores.length && !c.oficina.length && !c.esperando.length && c.monte.punhados > 0) return 'cavar';
  return ha('construir', 'aba', 'prefeitura', 'corda', 'consertar', 'remendar', 'esvaziar', 'recolher', 'catar', 'cavar', 'reformar', 'melhorar') ?? 'voltar';
}
