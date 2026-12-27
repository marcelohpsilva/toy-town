// A história de cada dupla: começa mal, faz trégua e pode virar amizade. O valor vai de -100 a 100 e é um só para os dois; quem implica é que perde felicidade.
import { DIA, HUMOR, RELACAO as R } from './precos.ts';
import { AMIZADES, DUPLAS, relacao as deNascenca, type FaseDaDupla, type Tipo } from './conteudo/index.ts';
import { pagar, receber, type Boneco, type Cidade, type Morador, type Relacao } from './cidade.ts';

export type NivelDaRelacao = 'desafeto' | 'implica' | 'neutro' | 'amigo';
export const NOME_DA_RELACAO: Record<NivelDaRelacao, string> = { desafeto: 'Desafetos', implica: 'Implicância', neutro: 'Vizinhos', amigo: 'Amigos' };
const chave = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
/** Com quanto a dupla nasce: vale o lado que mais implica. Dois do mesmo tipo começam do zero. */
export function inicio(a: Tipo, b: Tipo): number { const x = Math.max(deNascenca(a, b), deNascenca(b, a)), amigos = deNascenca(a, b) < 0 || deNascenca(b, a) < 0; return x === 2 ? R.inicio.desafeto : x === 1 ? R.inicio.implica : amigos ? R.inicio.amigo : R.inicio.neutro; }
export const nivelDe = (v: number): NivelDaRelacao => (v <= R.desafeto ? 'desafeto' : v <= R.implica ? 'implica' : v >= R.amigo ? 'amigo' : 'neutro');
export const valor = (c: Cidade, a: Boneco, b: Boneco): number => c.relacoes[chave(a.id, b.id)]?.valor ?? inicio(a.tipo, b.tipo);
export const nivel = (c: Cidade, a: Boneco, b: Boneco): NivelDaRelacao => nivelDe(valor(c, a, b));
export const dupla = (c: Cidade, a: Boneco, b: Boneco): Relacao => (c.relacoes[chave(a.id, b.id)] ??= { valor: inicio(a.tipo, b.tipo), juntos: 0 });
export function mexer(c: Cidade, a: Boneco, b: Boneco, quanto: number): number { const d = dupla(c, a, b); return (d.valor = Math.max(-100, Math.min(100, d.valor + quanto))); }
/** Quem saiu da cidade leva as histórias com ele. */
export const esquecer = (c: Cidade, id: number): void => { for (const k of Object.keys(c.relacoes)) if (k.split('-').includes(String(id))) delete c.relacoes[k]; };

/** É ele quem implica? Quando nenhum dos dois nasceu implicando, os dois implicam. */
const implicante = (a: Tipo, b: Tipo): boolean => deNascenca(a, b) > 0 || deNascenca(b, a) <= 0;
/** Quanto `q` incomoda `m` agora: 2 desafeto, 1 implicância, -1 amigo, 0 nada. */
export function peso(c: Cidade, m: Boneco, q: Boneco): 2 | 1 | 0 | -1 { const n = nivel(c, m, q); return n === 'amigo' ? -1 : n === 'neutro' || !implicante(m.tipo, q.tipo) ? 0 : n === 'desafeto' ? 2 : 1; }
export const seDao = (c: Cidade, a: Boneco, b: Boneco): boolean => valor(c, a, b) > R.implica;

// ---------- o que muda a relação ----------
const hoje = (c: Cidade, t: number | undefined): boolean => t !== undefined && c.relogio - t < DIA;
export const podePresentear = (c: Cidade, a: Boneco, b: Boneco): boolean => !hoje(c, c.relacoes[chave(a.id, b.id)]?.presente);
/** Um presente em nome do outro: dez de sucata, uma vez por dia por dupla. */
export function presentear(c: Cidade, a: Boneco, b: Boneco): boolean {
  if (a.id === b.id || !podePresentear(c, a, b) || !pagar(c, { quanto: R.precoDoPresente, moeda: 'sucata' })) return false;
  dupla(c, a, b).presente = c.relogio; mexer(c, a, b, R.presente); return true;
}
/** A briga acabou: o jogador apartou ou deixou rolar. Só conta uma por dia de cada dupla. Devolve a sucata que caiu. */
export function acabarBriga(c: Cidade, a: Boneco, b: Boneco, apartou: boolean): number | null {
  const d = dupla(c, a, b);
  if (hoje(c, d.briga)) return null;
  d.briga = c.relogio; mexer(c, a, b, apartou ? R.apartar : R.brigar);
  return apartou ? 0 : receber(c, 'sucata', R.cai);
}
/** Uma pirraça esfria a dupla, no máximo uma vez por dia: senão, jogar mais vezes por dia seria pior do que jogar menos. */
export function pirracou(c: Cidade, a: Boneco, b: Boneco): void { const d = dupla(c, a, b); if (!hoje(c, d.pirraca)) { d.pirraca = c.relogio; mexer(c, a, b, R.pirraca); } }
/** Viram a Snow fugir juntos. */
export function fugiuNaFrente(c: Cidade, gente: readonly Morador[]): void { gente.forEach((a, i) => gente.slice(i + 1).forEach((b) => { const d = dupla(c, a, b); if (!hoje(c, d.snow)) { d.snow = c.relogio; mexer(c, a, b, R.snow); } })); }
/** Um passo do relógio na mesma caixa. Um dia inteiro com os dois bem aproxima. */
export function conviver(c: Cidade, gente: readonly Morador[]): void {
  gente.forEach((a, i) => gente.slice(i + 1).forEach((b) => {
    if (a.humor < HUMOR.normal || b.humor < HUMOR.normal || a.levado !== null || b.levado !== null) return;
    const d = dupla(c, a, b); d.juntos += HUMOR.passo;
    if (d.juntos >= DIA) { d.juntos -= DIA; mexer(c, a, b, R.dia); }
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
