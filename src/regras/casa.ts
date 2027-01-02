// O que o jogador faz dentro da casa: mexer no imposto, reformar e consertar cômodos, pôr utensílios, mudar quem mora onde e mandar embora.
import { CASA, CHEGADA, CLASSES, DESEJO, DE_UTENSILIO, HUMOR, IMPOSTO, RUMO, SO_BOLINHAS, VAGAS_DE_UTENSILIO } from './precos.ts';
import { ehTrabalhador, LISTA_DE_COMODOS, UTENSILIOS, type ComodoId, type Quer, type UtensilioId } from './conteudo/index.ts';
import { abriga, casaDe, dado, impostoCobrado, moradorDe, pagar, podePagar, valorDaCasa, type Boneco, type Carta, type Cidade, type Endereco, type Erguido, type Morador, type Predio, type Preco } from './cidade.ts';
import { classeInicial, podeMorar, soClasse } from './classes.ts';
import { conferir, fechar, queixaDe, saoFormigas } from './correio.ts';
import { daCaixa, sentir } from './humor.ts';
import { ajuda } from './trabalho.ts';
import { vizinhas } from './mapa.ts';
import { esquecer, nivel } from './relacoes.ts';

export const casaEm = (c: Cidade, o: Endereco): Erguido | null => { const p = c.areas[o.area]?.[o.lote]; return p && abriga(p) ? { area: o.area, lote: o.lote, predio: p } : null; };
/** Depois de qualquer ação do jogador: quem piorou sente na hora, as greves começam ou acabam, e as cartas se ajustam. */
export function reagir(c: Cidade): Carta[] { sentir(c, true); return conferir(c, true).resolvidas; }

// ---------- imposto ----------
/** Muda o imposto, de zero até o dobro do recomendado. Quem chama fecha a conta antes: o que já rendeu fica com o valor antigo. A felicidade cai na hora; a subida vem com o tempo. */
export function cobrar(c: Cidade, id: number, quanto: number): number | null {
  const m = c.moradores.find((x) => x.id === id);
  if (!m) return null;
  m.imposto = Math.round((Math.round(Math.min(IMPOSTO.teto, Math.max(0, quanto)) / IMPOSTO.passo) * IMPOSTO.passo) * 10) / 10;
  reagir(c);
  return m.imposto;
}

// ---------- cômodos ----------
/** O preço de reformar: sucata sempre; da casa em diante, também algumas horas do imposto recomendado. Da prefeitura 3 em diante, só as horas. */
export interface PrecoDaReforma { sucata: number; bolinhas: number; nivel: 1 | 2 | 3 }
const classeDaCasa = (c: Cidade, p: Predio): number => { const m = moradorDe(c, p); return m ? CLASSES.imposto[m.classe] : 1; };
export const topoDoComodo = (p: Predio): 2 | 3 => (p.tipo === 'casa' ? 3 : 2);
/** Preço do próximo nível do cômodo, ou null quando não há. No barraco, só até o 2. Com remendo e no último nível, a reforma só troca os blocos pelo original. */
export function precoDoComodo(c: Cidade, x: Erguido, k: ComodoId): PrecoDaReforma | null {
  const q = x.predio.comodos[k], prox = q.nivel + 1;
  if (q.quebrou !== null) return null;
  if (prox > topoDoComodo(x.predio)) return q.remendo ? { sucata: CASA.conserto, bolinhas: 0, nivel: q.nivel } : null;
  const n = prox === 2 ? CASA.nivel2 : CASA.nivel3, menos = ajuda(c, x.area, 'boneca') ? RUMO.decoradora : 1, so = c.prefeitura >= SO_BOLINHAS, hora = valorDaCasa(x.area, x.predio) * classeDaCasa(c, x.predio);
  return { sucata: so ? 0 : Math.round(n.sucata * menos), bolinhas: so ? Math.max(1, Math.round(n.depois * hora * menos)) : Math.round(n.horas * hora * menos), nivel: prox as 2 | 3 };
}
export const contas = (p: PrecoDaReforma): Preco[] => ([{ quanto: p.sucata, moeda: 'sucata' }, { quanto: p.bolinhas, moeda: 'bolinhas' }] as Preco[]).filter((x) => x.quanto > 0);
export const daParaReformar = (c: Cidade, p: PrecoDaReforma): boolean => contas(p).every((x) => podePagar(c, x));
export function reformarComodo(c: Cidade, o: Endereco, k: ComodoId): PrecoDaReforma | null {
  const x = casaEm(c, o), preco = x && precoDoComodo(c, x, k);
  if (!x || !preco || !daParaReformar(c, preco)) return null;
  const subiu = preco.nivel > x.predio.comodos[k].nivel;
  for (const p of contas(preco)) { pagar(c, p); if (subiu) x.predio.gasto[p.moeda] += p.quanto; }
  Object.assign(x.predio.comodos[k], { nivel: preco.nivel, remendo: 0 });
  const m = moradorDe(c, x.predio);
  if (m && subiu) atender(c, m, { comodo: k, nivel: preco.nivel as 2 | 3 });
  if (preco.nivel === 3) invejar(c, x, { comodo: k, nivel: 3 });
  // a saída que dura: qualquer reforma atende quem achava a casa simples; a cerca, quem brigava; a cozinha, quem achava o imposto alto
  const carta = m && subiu ? queixaDe(c, m.id) : undefined;
  if (carta && (carta.problema === 'casa' || (carta.problema === 'vizinho' && k === 'cerca') || (carta.problema === 'imposto' && k === 'cozinha'))) fechar(c, carta);
  reagir(c);
  return preco;
}
/** Conserto com um toque: na hora, em qualquer sucata, e nunca pede bolinhas. */
export function consertarComodo(c: Cidade, o: Endereco, k: ComodoId): boolean {
  const x = casaEm(c, o);
  // formiga não é defeito: sai com um toque, de graça
  const formiga = k === 'quintal' && !!x && saoFormigas(x);
  if (!x || x.predio.comodos[k].quebrou === null || (!formiga && !pagar(c, { quanto: CASA.conserto, moeda: 'sucata' }))) return false;
  consertado(x.predio, k, 0);
  reagir(c);
  return true;
}
export function consertado(p: Predio, k: ComodoId, remendo: 0 | 1 | 2): void { Object.assign(p.comodos[k], { quebrou: null, remendo }); delete p.comodos[k].agua; }

// ---------- desejos ----------
export const serve = (q: Quer, ganhou: Quer): boolean => ('utensilio' in q ? 'utensilio' in ganhou && ganhou.utensilio === q.utensilio : 'comodo' in ganhou && ganhou.comodo === q.comodo && ganhou.nivel >= q.nivel);
function atender(c: Cidade, m: Morador, ganhou: Quer): boolean {
  if (!m.desejo || !serve(m.desejo.quer, ganhou)) return false;
  m.desejo = null; m.contente = c.relogio + DESEJO.alegra;
  // presente é das poucas coisas boas que sobem na hora
  m.humor = Math.min(100, m.humor + DESEJO.atendido);
  return true;
}
/** Este desejo cabe nesta casa, com o que existe na oficina? */
export function cabeODesejo(c: Cidade, p: Predio, q: Quer): boolean {
  if ('utensilio' in q) return naOficina(c, q.utensilio) && !p.utensilios.includes(q.utensilio);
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
export const naOficina = (c: Cidade, u: UtensilioId): boolean => c.prefeitura >= DE_UTENSILIO[u].desde;
/** O que veio de uma casa vendida sai do estoque, de graça. */
export const precoDoUtensilio = (c: Cidade, u: UtensilioId): number => (c.estoque[u] ? 0 : DE_UTENSILIO[u].preco);
/** Faz o utensílio e põe na casa. Com os dois lugares ocupados, `vaga` diz qual sai. */
export function porUtensilio(c: Cidade, o: Endereco, u: UtensilioId, vaga = casaEm(c, o)?.predio.utensilios.indexOf(null) ?? -1): boolean {
  const x = casaEm(c, o), preco = precoDoUtensilio(c, u);
  if (!x || !(naOficina(c, u) || !preco) || x.predio.utensilios.includes(u) || vaga < 0 || vaga >= VAGAS_DE_UTENSILIO || !pagar(c, { quanto: preco, moeda: 'sucata' })) return false;
  if (!preco && !--c.estoque[u]!) delete c.estoque[u];
  if (x.predio.caido === vaga) delete x.predio.caido;
  const saiu = x.predio.utensilios[vaga]; if (saiu && x.predio.desligados?.includes(saiu)) { const l = x.predio.desligados.filter((y) => y !== saiu); if (l.length) x.predio.desligados = l; else delete x.predio.desligados; }
  x.predio.utensilios[vaga] = u;
  const m = moradorDe(c, x.predio);
  if (m) atender(c, m, { utensilio: u });
  if (u === 'gnomo') invejar(c, x, { utensilio: u });
  reagir(c);
  return true;
}
export function tirarUtensilio(c: Cidade, o: Endereco, vaga: number): boolean { const x = casaEm(c, o); if (!x?.predio.utensilios[vaga]) return false; x.predio.utensilios[vaga] = null; if (x.predio.caido === vaga) delete x.predio.caido; reagir(c); return true; }
export const guardarNoEstoque = (c: Cidade, u: UtensilioId): void => { c.estoque[u] = (c.estoque[u] ?? 0) + 1; };
export const doEstoque = (c: Cidade): UtensilioId[] => (Object.keys(UTENSILIOS) as UtensilioId[]).filter((u) => c.estoque[u]);

// ---------- quem mora onde ----------
export const nasceMorador = (c: Cidade, b: Boneco, humor: number = HUMOR.base): Morador => ({
  ...b, consertado: c.relogio, humor, greve: false, pazes: false, imposto: 1, classe: classeInicial(b.tipo), alegre: 0, desejo: null, contente: 0, sofreu: null, junta: 0, obra: null, pet: null, filhote: null, berco: 0, crias: 0, festa: null, festejou: null, grelha: null, levado: null,
});
/** Por que ele não pode morar aqui, ou null quando pode. */
export const trava = (m: Morador, p: Predio): string | null => (podeMorar(m, p) ? null : soClasse(p));
/** Sai do banco e entra na casa vazia. A primeira hora de imposto vem na chegada, menos para quem já morou aqui: senão, mandar embora e trazer de volta fabricava bolinhas. */
export function instalar(c: Cidade, id: number, o: Endereco): Morador | null {
  const i = c.esperando.findIndex((b) => b.id === id), x = casaEm(c, o), m = c.esperando[i];
  if (!m || !x || x.predio.morador !== null || trava(m, x.predio)) return null;
  c.esperando.splice(i, 1); c.moradores.push(m);
  x.predio.morador = m.id; delete x.predio.vago;
  if (m.guardado) delete m.guardado; else x.predio.guardado += impostoCobrado(o.area, x.predio, m);
  if (m.pet) m.pet.desde = c.relogio;
  c.partida.proxima = Math.min(c.partida.proxima, 25_000);
  reagir(c);
  return m;
}
export type PorqueNaoMuda = { que: 'mesma' } | { que: 'classe'; motivo: string } | { que: 'troca'; motivo: string };
/** Por que esta mudança não dá, ou null. A classe vale para os dois lados da troca. */
export function naoMuda(c: Cidade, id: number, o: Endereco): PorqueNaoMuda | null {
  const de = casaDe(c, id), para = casaEm(c, o), m = c.moradores.find((x) => x.id === id);
  if (!de || !para || !m || de.predio === para.predio) return { que: 'mesma' };
  const la = trava(m, para.predio), outro = moradorDe(c, para.predio), ca = outro && trava(outro, de.predio);
  return la ? { que: 'classe', motivo: la } : ca ? { que: 'troca', motivo: `${outro!.nome} não pode vir para cá. ${ca}.` } : null;
}
/** Muda de casa, de graça. Se lá já mora alguém, os dois trocam. Felicidade, greve, classe, pet e filhote vão junto. Devolve com quem trocou, ou null se não deu. */
export function mudarDeCasa(c: Cidade, id: number, o: Endereco): { trocou: number | null } | null {
  if (naoMuda(c, id, o)) return null;
  const de = casaDe(c, id)!, para = casaEm(c, o)!, outro = para.predio.morador;
  para.predio.morador = id; de.predio.morador = outro;
  // a fama do despejo muda de porta: ir para a casa vaga não apressa quem vai chegar na outra
  if (para.predio.vago !== undefined) { if (outro === null) de.predio.vago = para.predio.vago; delete para.predio.vago; }
  for (const m of c.moradores) if (m.id === id || m.id === outro) { m.obra = null; if (m.pet && de.area !== para.area) m.pet.desde = c.relogio; }
  reagir(c);
  return { trocou: outro };
}

// ---------- mandar embora ----------
export interface Despejo { quem: Morador; trabalhador: boolean; /** Os amigos da caixa, que ficam tristes, e os desafetos, que comemoram na janela. */ amigos: Morador[]; festejam: Morador[]; pet: string | null; filhote: string | null; pontos: number }
/** Por que não dá para mandar embora, ou null. */
export function naoSai(c: Cidade, id: number): string | null {
  const m = c.moradores.find((x) => x.id === id);
  return !m ? 'Ele já não mora aqui.' : c.moradores.length <= 1 ? 'É o último morador da cidade. Sem ele, você seria prefeito de ninguém.' : m.levado !== null ? 'A Snow está com ele. Espere ele voltar para poder mandá-lo embora.' : null;
}
/** O que vai acontecer, para mostrar antes de confirmar. */
export function seSair(c: Cidade, id: number): Despejo | null {
  const x = casaDe(c, id), m = c.moradores.find((y) => y.id === id);
  if (!x || !m) return null;
  const viz = daCaixa(c, x.area).map((y) => y.m).filter((q) => q !== m);
  return { quem: m, trabalhador: ehTrabalhador(m.tipo), amigos: viz.filter((q) => nivel(c, m, q) === 'amigo'), festejam: viz.filter((q) => nivel(c, m, q) === 'desafeto'), pet: m.pet?.nome ?? null, filhote: m.filhote?.nome ?? null, pontos: CHEGADA.saudade };
}
/** Morador comum deixa a cidade; trabalhador volta para a oficina, guardado, do jeito que estava. A casa espera uma hora antes de alguém aparecer sozinho. */
export function mandarEmbora(c: Cidade, id: number): Despejo | null {
  const d = naoSai(c, id) ? null : seSair(c, id), x = d && casaDe(c, id);
  if (!d || !x) return null;
  sairDeCasa(c, x);
  x.predio.vago = c.relogio + CHEGADA.fama; c.chegada.evita = d.quem.tipo;
  if (d.trabalhador) { d.quem.guardado = true; c.esperando.push(d.quem); } else esquecer(c, id);
  for (const q of d.amigos) q.humor = Math.max(0, q.humor + CHEGADA.saudade);
  reagir(c);
  return d;
}
/** Esvazia a casa e tira o morador da cidade, sem decidir para onde ele vai. */
export function sairDeCasa(c: Cidade, x: Erguido): Morador | null {
  const m = moradorDe(c, x.predio);
  if (!m) return null;
  x.predio.morador = null; m.obra = null; m.greve = m.greve && m.imposto > 1; delete m.porCarta;
  c.moradores = c.moradores.filter((q) => q !== m); c.cartas = c.cartas.filter((k) => k.de !== m.id); c.oficina = c.oficina.filter((s) => !(s.origem === 'morador' && s.quem.id === m.id));
  return m;
}
