// Quem chega à porta: com casa vaga, um brinquedo estragado aparece em menos de um minuto. Nada depende de sorte.
import { CHEGADA } from './precos.ts';
import { BRINQUEDOS, QUE_CHEGAM, type Tipo } from './conteudo/index.ts';
import { moradias, quantosDe, type Cidade, type Erguido, type Servico } from './cidade.ts';
import { classeInicial, podeMorar } from './classes.ts';
import { chegou, daVaga, noBanco } from './fabrica.ts';
import { criarBoneco, estragosDaChegada, novoServico } from './oficina.ts';

/** Casas em que alguém pode aparecer sozinho agora: vazias e sem a fama do despejo. */
export const abertasAGente = (c: Cidade): Erguido[] => moradias(c).filter((x) => x.predio.morador === null && (x.predio.vago ?? 0) <= c.relogio);
export const naPorta = (c: Cidade): Servico[] => c.oficina.filter((s) => s.origem === 'chegada');
/** A vaga de quem chega é uma só. Enquanto houver alguém nela, quebrado ou à espera de casa, ninguém mais aparece. */
export const vagaOcupada = (c: Cidade): boolean => naPorta(c).length > 0 || c.esperando.some(daVaga);
/** Sobra casa para quem chegar, tirando as de quem já espera no banco? */
const sobraCasa = (c: Cidade): boolean => abertasAGente(c).length > noBanco(c);
/** O próximo: primeiro o urso, depois o palhaço, e daí em diante o tipo com menos gente na cidade. Quem acabou de ser mandado embora deixa a vez para outro. */
export function proximoAChegar(c: Cidade): Tipo | null {
  const casas = abertasAGente(c), l = QUE_CHEGAM.filter((t) => chegou(c, t) && (!casas.length || casas.some((x) => podeMorar({ classe: classeInicial(t) }, x.predio)))), outros = l.filter((t) => t !== c.chegada.evita), quem = outros.length ? outros : l;
  return quem.find((t) => (t === 'urso' || t === 'palhaco') && !quantosDe(c, t)) ?? quem.reduce<Tipo | null>((a, b) => (a === null || quantosDe(c, b) < quantosDe(c, a) ? b : a), null);
}
/** Casa vaga por despejo segura a porta por uma hora: a fama se espalhou, e a oficina também sabe. */
const fama = (c: Cidade): number => { const l = moradias(c).filter((x) => x.predio.morador === null).map((x) => (x.predio.vago ?? 0) - c.relogio); return l.length && Math.min(...l) > 0 ? Math.min(...l) : 0; };
const demora = (c: Cidade): number => (sobraCasa(c) ? CHEGADA.demora : fama(c) ? fama(c) + CHEGADA.demora : CHEGADA.semCasa);
/** Quanto falta para alguém aparecer. Infinito com a vaga ocupada ou antes de a oficina existir. */
export function faltaParaChegar(c: Cidade): number { return !c.temOficina || vagaOcupada(c) ? Infinity : c.chegada.em === null ? demora(c) : Math.max(0, Math.min(c.chegada.em - c.relogio, demora(c))); }
/** Alguém entra na vaga, quebrado. Serve a quem bate à porta e a quem sai do monte. */
export function entrarNaVaga(c: Cidade, t: Tipo): Servico {
  const quem = criarBoneco(c, t);
  // o primeiro de cada tipo vem com a cor de fábrica
  if (!quantosDe(c, t)) Object.assign(quem, { cores: {}, enfeite: 'nenhum', tom: 0 });
  c.chegada.evita = null; c.chegada.em = null;
  return novoServico(c, 'chegada', quem, estragosDaChegada(c, t));
}
/** Confere a porta. Devolve quem chegou agora. */
export function conferirPorta(c: Cidade): Servico | null {
  if (!c.temOficina || vagaOcupada(c)) { c.chegada.em = null; return null; }
  // abriu uma casa no meio da espera longa: a pressa volta
  c.chegada.em = Math.min(c.chegada.em ?? Infinity, c.relogio + demora(c));
  if (c.chegada.em > c.relogio) return null;
  const t = proximoAChegar(c);
  c.chegada.em = null;
  return t && entrarNaVaga(c, t);
}
export const nomeDe = (t: Tipo): string => BRINQUEDOS[t].nome;
