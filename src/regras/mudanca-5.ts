// A mudança da versão 4 para a 5, a rodada 4: bairros colados, cartas com prazo, um desafeto por tipo. Ninguém perde nada no caminho.
// `comPrazo` mexe no texto gravado, antes da conferência; `assentar` termina o serviço com as regras de verdade na mão.
import { CARTAS_NUMEROS, RELACAO } from './precos.ts';
import { NOVIDADES, relacao } from './conteudo/index.ts';
import { casaDe, caixasAbertas, receber, type Carta, type Cidade } from './cidade.ts';
import { incomodos } from './correio.ts';
import { rua } from './humor.ts';

type Bruto = Record<string, unknown>;
const ehObjeto = (x: unknown): x is Bruto => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const DE_ANTES: Record<string, string> = { greve: 'imposto', comodo: 'comodo', pirraca: 'vizinho', humor: 'imposto', desejo: 'desejo' }, CAUSAS: Record<string, string> = { imposto: 'imposto', vizinhos: 'vizinho', casa: 'casa', rua: 'barulho', conforto: 'desejo' };

/** Uma cidade da versão 4. As cartas ganham um problema de verdade; o resto fica como está, e quem termina é `assentar`. */
export function comPrazo(x: Bruto): Bruto {
  const carta = (k: unknown): unknown => { if (!ehObjeto(k) || k.elogio === true || k.snow === true) return k; const m = lista(k.motivos).map(String)[0] ?? 'humor'; return { ...k, problema: m === 'humor' ? CAUSAS[String(k.causa)] ?? 'casa' : DE_ANTES[m] ?? 'casa', resta: m === 'desejo' ? null : CARTAS_NUMEROS.prazo }; };
  return { ...x, cartas: lista(x.cartas).map(carta), assentar: true };
}
/** Termina a mudança. */
export function assentar(c: Cidade): void {
  // relações: nenhuma piora. O que estava abaixo do novo fundo sobe até ele; a segunda implicância acabou e vira zero.
  const quem = new Map([...c.moradores, ...c.esperando].map((m) => [m.id, m]));
  for (const [k, r] of Object.entries(c.relacoes)) { const [a, b] = k.split('-').map((n) => quem.get(Number(n))?.tipo), rixa = !a || !b || relacao(a, b) > 0 || relacao(b, a) > 0; r.valor = Math.max(r.valor, rixa ? RELACAO.desafeto : 0); }
  // oficina: quem saiu do monte ia embora depois do conserto. Agora espera a vez na vaga, como todo mundo, e fica
  for (const s of c.oficina) if (s.origem === 'monte') s.origem = 'chegada';
  // soldados: um para cada caixa aberta, com o treino que já tinham. Os primeiros postos são de graça, e quem sobra fica no quartel
  if (!c.postos.length) { const l = caixasAbertas(c); c.tropa.forEach((s, i) => { if (!l[i]) return; c.postos.push(l[i]); s.posto = l[i]; }); }
  // cartas: ficam as duas mais urgentes, com dez minutos novos. As outras somem, e presente fechado entra no estoque.
  const r = rua(c), velhas = c.cartas; c.cartas = [];
  for (const k of velhas) if (k.presente) receber(c, 'sucata', k.presente);
  const urgentes = velhas.flatMap((k): { k: Carta; nota: number }[] => {
    const m = c.moradores.find((y) => y.id === k.de), x = m && casaDe(c, m.id);
    if (!k.problema || k.problema === 'desejo' || !m || !x) return [];
    const l = incomodos(c, x, m, r).filter((q) => q.problema !== 'desejo'), q = l.find((y) => y.problema === k.problema) ?? l.sort((a, b) => b.peso - a.peso)[0];
    return q ? [{ k: { ...k, problema: q.problema, alvo: q.alvo, comodo: q.comodo, resta: m.greve ? 0 : CARTAS_NUMEROS.prazo, lida: false, chamou: false, injusta: !!k.culpa && q.problema !== 'vizinho' }, nota: q.peso + (m.greve ? 200 : 0) }] : [];
  }).sort((a, b) => b.nota - a.nota).slice(0, CARTAS_NUMEROS.abertas);
  for (const { k } of urgentes) { c.cartas.push(k); const m = c.moradores.find((y) => y.id === k.de)!; (m.queixou ??= {})[k.problema!] = c.relogio; }
  // quem já jogou sabe resolver carta: a primeira depois da mudança vale de verdade
  if (c.marcos.includes('primeiraCarta') && !c.marcos.includes('treino')) c.marcos.push('treino');
  const avisos = c.notas.filter((n) => !NOVIDADES.includes(n));
  c.notas = c.prefeito || avisos.length ? [...NOVIDADES, ...avisos] : avisos;
}
