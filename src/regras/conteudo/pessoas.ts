// Quem é menina ou menino, quem é adulto ou criança, e que acessório combina com cada um.
// Menina e criança nunca têm bigode nem barba; menino nunca tem florzinha. Todo sorteio de acessório passa por `permitidos`.
import type { Enfeite, Tipo } from './index.ts';

export interface Pessoa { menina: boolean; crianca: boolean }
const TITULO_DELA = /^(Dona|Madame|Mestra|Capitã|Lili|Jéssica|Duquesa|Marquesa|Condessa)(\s|$)/, TITULO_DELE = /^(Seu|Sr\.?|Zé|Mestre|Major|Sargento|Cabo|Tenente|Recruta|Soldado|Coronel|Alferes|Capitão|Jonas|Chefe)(\s|$)/;
/** O nome diz quase tudo. A boneca é sempre menina; os outros são meninos, como o resto dos textos os trata, a não ser que o nome seja de dona. */
export function pessoaDe(tipo: Tipo, nome: string): Pessoa {
  const ela = tipo === 'boneca' || TITULO_DELA.test(nome);
  return { menina: ela, crianca: !TITULO_DELE.test(nome) && !TITULO_DELA.test(nome) && /inh[oa]$/i.test(nome) };
}
/** Apelido que soa de menina (Farofa, Canjica) não leva bigode nem florzinha: nos dois casos alguém estranharia. */
const soaDela = (nome: string): boolean => !TITULO_DELE.test(nome) && /a$/i.test(nome);
export const combina = (e: Enfeite, p: Pessoa & { nome: string }): boolean => (e === 'bigode' ? !p.menina && !p.crianca && !soaDela(p.nome) : e === 'flor' ? p.menina : true);
export const permitidos = (l: readonly Enfeite[], p: Pessoa & { nome: string }): Enfeite[] => l.filter((e) => combina(e, p));
/** Quem está com o acessório errado troca por outro que pode usar. Ninguém sai de mãos vazias. */
export function acertar(e: Enfeite, p: Pessoa & { nome: string }, id: number): Enfeite { return combina(e, p) ? e : (['oculos', 'gravata', 'curativo'] as const)[Math.abs(id) % 3]; }
/** Filhote de menina é "zinha". */
export const nomeDeFilhote = (tipo: Tipo, base: string): string => { const fim = pessoaDe(tipo, base).menina ? 'zinha' : 'zinho'; return `${base.slice(0, 16 - fim.length).trim()}${fim}`; };

/** O rumo de quem chega pela porta, quando vira trabalhador. O efeito de verdade está em precos.ts, RUMO. */
export const FUNCOES: Partial<Record<Tipo, { nome: string; efeito: string; jeito: string }>> = {
  urso: { nome: 'Vigia noturno', efeito: 'As cartas da caixa ganham 2 minutos de prazo', jeito: 'Cochila em pé, com a lanterna acesa na boca. Ninguém passa. Ninguém tentou.' },
  palhaco: { nome: 'Animador', efeito: 'Cada festa da caixa dá +5 a mais', jeito: 'Ensaia a mesma piada para a mesma cerca. A cerca já ri.' },
  boneca: { nome: 'Decoradora', efeito: 'Reformas na caixa custam 10% menos', jeito: 'Aprova tudo com um aceno. Menos o que é dela.' },
  articulado: { nome: 'Carregador', efeito: 'Consertos na caixa terminam 20% antes', jeito: 'Leva um tijolo por vez. O esforço pesa mais que o tijolo.' },
};
/** O que quem chegou faz enquanto espera. Ninguém vai embora, por mais que reclame. */
export const NA_ESPERA: Partial<Record<Tipo, string>> = {
  urso: 'Dorme na bancada. Roncou no seu martelo.', palhaco: 'Está contando piada para a caixa de pregos.', boneca: 'Reclama da iluminação. A lâmpada pediu desculpa.', articulado: 'Faz pose de quem já foi consertado.',
};
