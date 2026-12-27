// Quem chega à porta: com casa vaga, um brinquedo estragado aparece em menos de um minuto. Nada depende de sorte.
import { CHEGADA } from './precos.ts';
import { BRINQUEDOS, QUE_CHEGAM, type Tipo } from './conteudo/index.ts';
import { moradias, quantosDe, receber, type Cidade, type Erguido, type Servico } from './cidade.ts';
import { classeInicial, podeMorar } from './classes.ts';
import { chegou, noBanco } from './fabrica.ts';
import { criarBoneco, estragosDaChegada, novoServico } from './oficina.ts';

/** Casas em que alguém pode aparecer sozinho agora: vazias e sem a fama do despejo. */
export const abertasAGente = (c: Cidade): Erguido[] => moradias(c).filter((x) => x.predio.morador === null && (x.predio.vago ?? 0) <= c.relogio);
export const naPorta = (c: Cidade): Servico[] => c.oficina.filter((s) => s.origem === 'chegada');
/** Quantos ainda podem vir: as casas abertas menos quem já espera uma. */
const cabem = (c: Cidade): number => Math.min(CHEGADA.fila - naPorta(c).length, abertasAGente(c).length - noBanco(c) - naPorta(c).length);
/** O próximo: primeiro o urso, depois o palhaço, e daí em diante o tipo com menos gente na cidade. Quem acabou de ser mandado embora ou recusado deixa a vez para outro. */
export function proximoAChegar(c: Cidade): Tipo | null {
  const casas = abertasAGente(c), l = QUE_CHEGAM.filter((t) => chegou(c, t) && casas.some((x) => podeMorar({ classe: classeInicial(t) }, x.predio))), outros = l.filter((t) => t !== c.chegada.evita), quem = outros.length ? outros : l;
  return quem.find((t) => (t === 'urso' || t === 'palhaco') && !quantosDe(c, t)) ?? quem.reduce<Tipo | null>((a, b) => (a === null || quantosDe(c, b) < quantosDe(c, a) ? b : a), null);
}
/** Quanto falta para alguém aparecer. Infinito quando não há casa vaga ou a oficina ainda não existe. */
export function faltaParaChegar(c: Cidade): number { return !c.temOficina || cabem(c) <= 0 ? Infinity : c.chegada.em === null ? CHEGADA.demora : Math.max(0, c.chegada.em - c.relogio); }
/** Confere a porta. Devolve quem chegou agora. */
export function conferirPorta(c: Cidade): Servico | null {
  if (!c.temOficina || cabem(c) <= 0) { c.chegada.em = null; return null; }
  c.chegada.em ??= c.relogio + CHEGADA.demora;
  if (c.chegada.em > c.relogio) return null;
  const t = proximoAChegar(c);
  c.chegada.em = null;
  if (!t) return null;
  const quem = criarBoneco(c, t), primeiro = !quantosDe(c, t);
  // o primeiro de cada tipo vem com a cor de fábrica
  if (primeiro) Object.assign(quem, { cores: {}, enfeite: 'nenhum', tom: 0 });
  c.chegada.evita = null;
  if (cabem(c) > 1) c.chegada.em = c.relogio + CHEGADA.demora;
  return novoServico(c, 'chegada', quem, estragosDaChegada(c, t));
}
export const pagaARecusa = (c: Cidade): boolean => c.chegada.recusou === null || c.relogio - c.chegada.recusou >= CHEGADA.descanso;
/** Já consertado, ele pediu casa e ouviu não. Paga o conserto e vai embora; só a primeira recusa de cada hora paga. */
export function recusar(c: Cidade, id: number): number | null {
  const m = c.esperando.find((x) => x.id === id);
  if (!m || m.guardado || !QUE_CHEGAM.includes(m.tipo)) return null;
  c.esperando = c.esperando.filter((x) => x !== m); c.chegada.evita = m.tipo;
  if (!pagaARecusa(c)) return 0;
  c.chegada.recusou = c.relogio; return receber(c, 'sucata', CHEGADA.recusa);
}
export const nomeDe = (t: Tipo): string => BRINQUEDOS[t].nome;
