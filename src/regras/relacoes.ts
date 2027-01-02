// A história de cada dupla: começa mal, faz trégua e pode virar amizade. O valor vai de -100 a 100 e é um só para os dois; quem implica é que perde felicidade.
import { DIA, HUMOR, RELACAO as R, type AreaId } from './precos.ts';
import { AMIZADES, aparelhoDe, DUPLAS, MEDIACOES, MEDIACOES_COMUNS, PRESENTES, relacao as deNascenca, TAREFAS, type FaseDaDupla, type TarefaId, type Tipo } from './conteudo/index.ts';
import { dado, pagar, receber, type Boneco, type Cidade, type Exposto, type Morador, type Relacao } from './cidade.ts';

export type NivelDaRelacao = 'desafeto' | 'neutro' | 'amigo';
export const NOME_DA_RELACAO: Record<NivelDaRelacao | 'melhor', string> = { desafeto: 'Desafetos', neutro: 'Vizinhos', amigo: 'Amigos', melhor: 'Melhores amigos' };
const maiuscula = (s: string): string => s[0].toUpperCase() + s.slice(1);
const chave = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
/** Com quanto a dupla nasce: basta um implicar com o outro. Dois do mesmo tipo começam do zero. */
export function inicio(a: Tipo, b: Tipo): number { const x = Math.max(deNascenca(a, b), deNascenca(b, a)), amigos = deNascenca(a, b) < 0 || deNascenca(b, a) < 0; return x === 2 ? R.inicio.desafeto : amigos ? R.inicio.amigo : R.inicio.neutro; }
export const nivelDe = (v: number): NivelDaRelacao => (v <= R.desafeto ? 'desafeto' : v >= R.amigo ? 'amigo' : 'neutro');
export const valor = (c: Cidade, a: Boneco, b: Boneco): number => c.relacoes[chave(a.id, b.id)]?.valor ?? inicio(a.tipo, b.tipo);
export const nivel = (c: Cidade, a: Boneco, b: Boneco): NivelDaRelacao => nivelDe(valor(c, a, b));
export const melhores = (c: Cidade, a: Boneco, b: Boneco): boolean => valor(c, a, b) >= R.melhor;
/** O nome da relação para o painel. */
export const nomeDaRelacao = (v: number): string => NOME_DA_RELACAO[v >= R.melhor ? 'melhor' : nivelDe(v)];
/** Quanto falta para o degrau de cima, e qual é ele. */
export const proximoDegrau = (v: number): { falta: number; vira: string } | null => (v >= R.melhor ? null : v >= R.amigo ? { falta: R.melhor - v, vira: 'melhores amigos' } : v > R.desafeto ? { falta: R.amigo - v, vira: 'amigos' } : { falta: R.desafeto + 1 - v, vira: 'vizinhos' });
export const dupla = (c: Cidade, a: Boneco, b: Boneco): Relacao => (c.relacoes[chave(a.id, b.id)] ??= { valor: inicio(a.tipo, b.tipo), juntos: 0 });
/** Muda a relação e lembra por quê. Amigo não volta a ser inimigo: depois de 30, ela nunca desce de 30. */
export function mexer(c: Cidade, a: Boneco, b: Boneco, quanto: number, porque?: string): number {
  const d = dupla(c, a, b), antes = d.valor, piso = antes >= R.amigo ? R.amigo : -100;
  d.valor = Math.max(piso, Math.min(100, antes + quanto));
  if (porque && d.valor !== antes) d.mudou = { quanto: d.valor - antes, porque, quando: c.relogio };
  return d.valor;
}
/** Quem saiu da cidade leva as histórias com ele. */
export const esquecer = (c: Cidade, id: number): void => { for (const k of Object.keys(c.relacoes)) if (k.split('-').includes(String(id))) delete c.relacoes[k]; };

/** É ele quem implica? Quando nenhum dos dois nasceu implicando, os dois implicam. */
const implicante = (a: Tipo, b: Tipo): boolean => deNascenca(a, b) > 0 || deNascenca(b, a) <= 0;
/** Quanto `q` incomoda `m` agora: 1 desafeto, 0 nada, -1 amigo, -2 melhor amigo. */
export function peso(c: Cidade, m: Boneco, q: Boneco): 1 | 0 | -1 | -2 { const v = valor(c, m, q); return v >= R.melhor ? -2 : v >= R.amigo ? -1 : v <= R.desafeto && implicante(m.tipo, q.tipo) ? 1 : 0; }
export const seDao = (c: Cidade, a: Boneco, b: Boneco): boolean => valor(c, a, b) > R.paz;
/** Os dois têm o aparelho que acaba com a pirraça. */
export const temAparelho = (c: Cidade, a: Boneco, b: Boneco): boolean => !!c.relacoes[chave(a.id, b.id)]?.aparelho;

// ---------- o que muda a relação ----------
const hoje = (c: Cidade, t: number | undefined): boolean => t !== undefined && c.relogio - t < DIA;
export const podePresentear = (c: Cidade, a: Boneco, b: Boneco): boolean => !hoje(c, c.relacoes[chave(a.id, b.id)]?.presente);
/** O presente de hoje: sempre errado para quem recebe, e ele adora. */
export const presenteDe = (c: Cidade, para: Boneco): { o: string; reage: string } => { const l = PRESENTES[para.tipo]; return l[Math.floor(dado(c, c.relogio, 'presente', para.id) * l.length)]; };
/** Um presente em nome do outro: dez de sucata, uma vez por dia por dupla. */
export function presentear(c: Cidade, a: Boneco, b: Boneco): boolean {
  if (a.id === b.id || !podePresentear(c, a, b) || !pagar(c, { quanto: R.precoDoPresente, moeda: 'sucata' })) return false;
  const p = presenteDe(c, b);
  dupla(c, a, b).presente = c.relogio; mexer(c, a, b, R.presente, `${b.nome} ganhou ${p.o}. ${p.reage}`); return true;
}
export const podeTarefa = (c: Cidade, a: Boneco, b: Boneco): boolean => !hoje(c, c.relacoes[chave(a.id, b.id)]?.tarefa);
/** Uma tarefa a dois, de graça, uma vez por dia por dupla. O resultado sai torto e fica exposto no quintal. */
export function fazerJuntos(c: Cidade, a: Boneco, b: Boneco, area: AreaId, que: TarefaId): Exposto | null {
  if (a.id === b.id || !podeTarefa(c, a, b)) return null;
  const l = TAREFAS[que].fim, frase = l[Math.floor(dado(c, c.relogio, 'tarefa', a.id, b.id) * l.length)], e: Exposto = { area, que, quem: [a.id, b.id], frase, ate: c.relogio + R.exposta };
  dupla(c, a, b).tarefa = c.relogio; mexer(c, a, b, R.tarefa, maiuscula(frase));
  // uma obra de cada tipo por caixa: a nova ocupa o lugar da velha
  c.expostos = [...c.expostos.filter((x) => x.area !== area || x.que !== que), e];
  return e;
}
/** O aparelho da dupla, feito na oficina: acaba com a pirraça e aproxima um pouco por dia. */
export function darAparelho(c: Cidade, a: Boneco, b: Boneco): boolean {
  if (a.id === b.id || temAparelho(c, a, b) || !pagar(c, { quanto: R.aparelho.preco, moeda: 'sucata' })) return false;
  Object.assign(dupla(c, a, b), { aparelho: true, agrado: c.relogio }); mexer(c, a, b, R.aparelho.dia, `Estrearam: ${aparelhoDe(a.tipo, b.tipo).nome.toLowerCase()}.`); return true;
}
const caso = (a: Boneco, b: Boneco): string => `mediou|${chave(a.id, b.id)}`;
/** As duas versões da briga, e o que este prefeito decide nela. Muda a cada mediação da dupla. */
export function versoes(c: Cidade, a: Boneco, b: Boneco): { de: Boneco; em: Boneco; falas: readonly [string, string]; decide: string | null } {
  const n = c.cenas[caso(a, b)]?.length ?? 0, l = MEDIACOES.filter((x) => (x.de === a.tipo && x.em === b.tipo) || (x.de === b.tipo && x.em === a.tipo));
  if (!l.length) return { de: a, em: b, falas: MEDIACOES_COMUNS[n % MEDIACOES_COMUNS.length], decide: null };
  const x = l[n % l.length], [de, em] = x.de === a.tipo ? [a, b] : [b, a];
  return { de, em, falas: x.versoes, decide: (c.prefeito && x.decide?.[c.prefeito]) ?? null };
}
/** O prefeito decidiu, e os dois vão embora: um contente, o outro resmungando. */
export function mediar(c: Cidade, certo: Boneco, outro: Boneco): number { const k = (c.cenas[caso(certo, outro)] ??= []); k.push(String(k.length)); if (k.length > 8) k.splice(0, 2); return mexer(c, certo, outro, R.mediacao, `O prefeito deu razão a ${certo.nome}. Ninguém entendeu por quê.`); }
/** A briga acabou: o jogador apartou ou deixou rolar. Só conta uma por dia de cada dupla. Devolve a sucata que caiu. */
export function acabarBriga(c: Cidade, a: Boneco, b: Boneco, apartou: boolean): number | null {
  const d = dupla(c, a, b);
  if (hoje(c, d.briga)) return null;
  d.briga = c.relogio; mexer(c, a, b, apartou ? R.apartar : R.brigar, apartou ? 'Você apartou a briga.' : 'Brigaram até cair sucata do bolso.');
  return apartou ? 0 : receber(c, 'sucata', R.cai);
}
/** Uma pirraça esfria a dupla, no máximo uma vez por dia: senão, jogar mais vezes por dia seria pior do que jogar menos. */
export function pirracou(c: Cidade, a: Boneco, b: Boneco): void { const d = dupla(c, a, b); if (!hoje(c, d.pirraca)) { d.pirraca = c.relogio; mexer(c, a, b, R.pirraca, `${a.nome} aprontou com ${b.nome}.`); } }
/** Viram a Snow fugir juntos. */
export function fugiuNaFrente(c: Cidade, gente: readonly Morador[]): void { gente.forEach((a, i) => gente.slice(i + 1).forEach((b) => { const d = dupla(c, a, b); if (!hoje(c, d.snow)) { d.snow = c.relogio; mexer(c, a, b, R.snow, 'Viram a Snow ir embora, lado a lado.'); } })); }
/** Um passo do relógio na mesma caixa. Um dia inteiro com os dois bem aproxima quem não se detesta; desafeto precisa de ajuda. O aparelho da dupla também conta um pouco por dia. */
export function conviver(c: Cidade, gente: readonly Morador[]): void {
  gente.forEach((a, i) => gente.slice(i + 1).forEach((b) => {
    const k = c.relacoes[chave(a.id, b.id)];
    if (k?.aparelho && c.relogio - (k.agrado ?? 0) >= DIA) { k.agrado = c.relogio; mexer(c, a, b, R.aparelho.dia, 'Um dia inteiro de paz com o aparelho.'); }
    if (a.humor < HUMOR.normal || b.humor < HUMOR.normal || a.levado !== null || b.levado !== null) return;
    const d = dupla(c, a, b); if (d.valor < 0) return;
    d.juntos += HUMOR.passo;
    if (d.juntos >= DIA) { d.juntos -= DIA; mexer(c, a, b, R.dia, 'Um dia inteiro sem ninguém gritar.'); }
  }));
}

// ---------- que cena cada dupla faz ----------
export interface CenaEscolhida { id: string; titulo: string; texto: string; /** Quem começa. */ de: number; em: number }
const fase = (n: NivelDaRelacao): FaseDaDupla => (n === 'amigo' ? 'amizade' : n === 'neutro' ? 'tregua' : 'briga');
/** A próxima cena própria da dupla. Uma só volta depois que as outras tiverem passado. Null: a dupla usa as pirraças da rua. */
export function proximaCena(c: Cidade, a: Boneco, b: Boneco): CenaEscolhida | null {
  const f = fase(nivel(c, a, b)), suas = DUPLAS.filter((d) => d.fase === f && ((d.de === a.tipo && d.em === b.tipo) || (d.de === b.tipo && d.em === a.tipo)));
  const l = f === 'amizade' ? [...suas.map((d) => ({ ...d, vira: d.de !== a.tipo })), ...AMIZADES.map((x) => ({ ...x, vira: false }))] : suas.map((d) => ({ ...d, vira: d.de !== a.tipo }));
  if (!l.length) return null;
  const k = [a.tipo, b.tipo].sort().join('-') + `-${f}`, ja = (c.cenas[k] ??= []);
  let novas = l.filter((x) => !ja.includes(x.id));
  if (!novas.length) { const ultima = ja.at(-1); ja.length = 0; novas = l.length > 1 ? l.filter((x) => x.id !== ultima) : l; }
  const x = novas[0]; ja.push(x.id);
  const [p, q] = x.vira ? [b, a] : [a, b];
  return { id: x.id, titulo: x.titulo, texto: x.texto.replace('{a}', p.nome).replace('{b}', q.nome), de: p.id, em: q.id };
}
