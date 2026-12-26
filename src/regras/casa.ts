// O que o jogador faz dentro da casa: mexer no imposto, reformar e consertar cômodos, pôr utensílios e mudar quem mora onde.
import { CASA, DESEJO, DE_UTENSILIO, IMPOSTO, VAGAS_DE_UTENSILIO } from './precos.ts';
import { LISTA_DE_COMODOS, PERSONAGENS, UTENSILIOS, type ComodoId, type Quer, type UtensilioId } from './conteudo/index.ts';
import { abriga, casaDe, dado, moradorDe, pagar, podePagar, rendaDoNivel, valorDaCasa, type Boneco, type Cidade, type Endereco, type Erguido, type Morador, type Predio, type Preco } from './cidade.ts';
import { vizinhas } from './mapa.ts';
import { conferir } from './correio.ts';

export const casaEm = (c: Cidade, o: Endereco): Erguido | null => { const p = c.areas[o.area]?.[o.lote]; return p && abriga(p) ? { ...o, predio: p } : null; };

// ---------- imposto ----------
/** Muda o imposto, de zero até o dobro do recomendado. Quem chama fecha a conta antes: o que já rendeu fica com o valor antigo. */
export function cobrar(c: Cidade, id: number, quanto: number): number | null {
  const m = c.moradores.find((x) => x.id === id);
  if (!m) return null;
  return (m.imposto = Math.round(Math.min(IMPOSTO.teto, Math.max(0, quanto)) / IMPOSTO.passo) * IMPOSTO.passo);
}

// ---------- cômodos ----------
/** O preço de reformar: sucata sempre; da casa em diante, também algumas horas do imposto recomendado. */
export interface PrecoDaReforma { sucata: number; bolinhas: number; nivel: 1 | 2 | 3 }
const fator = (c: Cidade, p: Predio): number => { const m = moradorDe(c, p); return m ? IMPOSTO.faixa[PERSONAGENS[m.tipo].imposto] || IMPOSTO.faixa.baixo : IMPOSTO.faixa.medio; };
/** Preço do próximo nível do cômodo, ou null quando não há. No barraco, só até o 2. Com remendo e no último nível, a reforma só troca os blocos pelo original. */
export function precoDoComodo(c: Cidade, x: Erguido, k: ComodoId): PrecoDaReforma | null {
  const q = x.predio.comodos[k], prox = q.nivel + 1;
  if (q.quebrou !== null) return null;
  if (prox > (x.predio.tipo === 'casa' ? 3 : 2)) return q.remendo ? { sucata: CASA.conserto, bolinhas: 0, nivel: q.nivel } : null;
  const n = prox === 2 ? CASA.nivel2 : CASA.nivel3;
  return { sucata: n.sucata, bolinhas: x.predio.tipo === 'casa' ? Math.round(n.horas * valorDaCasa(x.area, x.predio) * fator(c, x.predio)) : 0, nivel: prox as 2 | 3 };
}
const contas = (p: PrecoDaReforma): Preco[] => [{ quanto: p.sucata, moeda: 'sucata' }, { quanto: p.bolinhas, moeda: 'bolinhas' }];
export const daParaReformar = (c: Cidade, p: PrecoDaReforma): boolean => contas(p).every((x) => podePagar(c, x));
export function reformarComodo(c: Cidade, o: Endereco, k: ComodoId): PrecoDaReforma | null {
  const x = casaEm(c, o), preco = x && precoDoComodo(c, x, k);
  if (!x || !preco || !daParaReformar(c, preco)) return null;
  for (const p of contas(preco)) pagar(c, p);
  Object.assign(x.predio.comodos[k], { nivel: preco.nivel, remendo: 0 });
  const m = moradorDe(c, x.predio);
  if (m) atender(c, m, { comodo: k, nivel: preco.nivel as 2 | 3 });
  if (preco.nivel === 3) invejar(c, x, { comodo: k, nivel: 3 });
  conferir(c, true);
  return preco;
}
/** Conserto com um toque: na hora, em qualquer sucata, e nunca pede bolinhas. */
export function consertarComodo(c: Cidade, o: Endereco, k: ComodoId): boolean {
  const x = casaEm(c, o);
  if (!x || x.predio.comodos[k].quebrou === null || !pagar(c, { quanto: CASA.conserto, moeda: 'sucata' })) return false;
  Object.assign(x.predio.comodos[k], { quebrou: null, remendo: 0 });
  conferir(c, true);
  return true;
}

// ---------- desejos ----------
export const serve = (q: Quer, ganhou: Quer): boolean => ('utensilio' in q ? 'utensilio' in ganhou && ganhou.utensilio === q.utensilio : 'comodo' in ganhou && ganhou.comodo === q.comodo && ganhou.nivel >= q.nivel);
function atender(c: Cidade, m: Morador, ganhou: Quer): boolean {
  if (!m.desejo || !serve(m.desejo.quer, ganhou)) return false;
  m.desejo = null; m.contente = c.relogio + DESEJO.alegra;
  return true;
}
/** Este desejo cabe nesta casa, com o que existe na oficina? */
export function cabeODesejo(c: Cidade, p: Predio, q: Quer): boolean {
  if ('utensilio' in q) return !UTENSILIOS[q.utensilio].falta && c.prefeitura >= DE_UTENSILIO[q.utensilio].desde && !p.utensilios.includes(q.utensilio);
  return p.comodos[q.comodo].nivel === q.nivel - 1 && (q.nivel === 2 || p.tipo === 'casa');
}
/** O vizinho viu e quer igual, só que maior. */
export function invejar(c: Cidade, x: Erguido, q: Quer): void {
  const dono = moradorDe(c, x.predio);
  if (!dono) return;
  for (const v of vizinhas(c, x)) { const m = moradorDe(c, v.predio); if (m && !m.desejo && cabeODesejo(c, v.predio, q) && dado(c, c.relogio, 'inveja', m.id, JSON.stringify(q)) < DESEJO.inveja) m.desejo = { quer: q, desde: c.relogio, inveja: dono.nome }; }
}
/** O próximo desejo dele: primeiro os preferidos, depois qualquer cômodo que ainda possa melhorar. */
export function sortearDesejo(c: Cidade, x: Erguido, preferidos: readonly Quer[], sorte: number): Quer | null {
  const bons = preferidos.filter((q) => cabeODesejo(c, x.predio, q)), l = bons.length ? bons : LISTA_DE_COMODOS.map((comodo): Quer => ({ comodo, nivel: Math.min(3, x.predio.comodos[comodo].nivel + 1) as 2 | 3 })).filter((q) => cabeODesejo(c, x.predio, q));
  return l.length ? l[Math.floor(sorte * l.length)] : null;
}

// ---------- utensílios ----------
export const naOficina = (c: Cidade, u: UtensilioId): boolean => !UTENSILIOS[u].falta && c.prefeitura >= DE_UTENSILIO[u].desde;
/** Faz o utensílio e põe na casa. Com os dois lugares ocupados, `vaga` diz qual sai. */
export function porUtensilio(c: Cidade, o: Endereco, u: UtensilioId, vaga = casaEm(c, o)?.predio.utensilios.indexOf(null) ?? -1): boolean {
  const x = casaEm(c, o);
  if (!x || !naOficina(c, u) || x.predio.utensilios.includes(u) || vaga < 0 || vaga >= VAGAS_DE_UTENSILIO || !pagar(c, { quanto: DE_UTENSILIO[u].preco, moeda: 'sucata' })) return false;
  x.predio.utensilios[vaga] = u;
  const m = moradorDe(c, x.predio);
  if (m) atender(c, m, { utensilio: u });
  if (u === 'gnomo') invejar(c, x, { utensilio: u });
  conferir(c, true);
  return true;
}
export function tirarUtensilio(c: Cidade, o: Endereco, vaga: number): boolean { const x = casaEm(c, o); if (!x?.predio.utensilios[vaga]) return false; x.predio.utensilios[vaga] = null; conferir(c, true); return true; }

// ---------- quem mora onde ----------
export const nasceMorador = (c: Cidade, b: Boneco, humor: number): Morador => ({ ...b, consertado: c.relogio, humor, greve: false, imposto: PERSONAGENS[b.tipo].imposto === 'zero' ? 0 : 1, desejo: null, contente: 0, sofreu: null, junta: 0, obra: null });
/** Sai do banco e entra na casa vazia. A primeira hora de imposto vem na chegada. */
export function instalar(c: Cidade, id: number, o: Endereco, humor = 65): Morador | null {
  const i = c.esperando.findIndex((b) => b.id === id), x = casaEm(c, o);
  if (i < 0 || !x || x.predio.morador !== null) return null;
  const m = nasceMorador(c, c.esperando.splice(i, 1)[0], humor);
  c.moradores.push(m);
  x.predio.morador = m.id;
  x.predio.guardado += rendaDoNivel(o.area, x.predio.nivel, x.predio.tipo) * IMPOSTO.faixa[PERSONAGENS[m.tipo].imposto];
  c.partida.proxima = Math.min(c.partida.proxima, 25_000);
  return m;
}
/** Muda de casa, de graça. Se lá já mora alguém, os dois trocam. Devolve com quem trocou, ou null se não deu. */
export function mudarDeCasa(c: Cidade, id: number, o: Endereco): { trocou: number | null } | null {
  const de = casaDe(c, id), para = casaEm(c, o);
  if (!de || !para || de.predio === para.predio) return null;
  const outro = para.predio.morador;
  para.predio.morador = id; de.predio.morador = outro;
  for (const m of c.moradores) if (m.id === id || m.id === outro) m.obra = null;
  conferir(c, true);
  return { trocou: outro };
}
