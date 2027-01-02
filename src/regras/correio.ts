// O correio: quem reclama, de que, com que palavras, e até quando. Ler não resolve; qualquer saída resolve na hora (ver saidas.ts).
// A carta pode culpar o vizinho. Por baixo dela há sempre um `problema` de verdade, e é ele que o P.S. conta e que faz a carta sumir.
import { ajuda } from './trabalho.ts';
import { CARTAS_NUMEROS as N, CASA, DE_UTENSILIO, DIA, ENFEITE, RELACAO, RUMO, SNOW, type AreaId } from './precos.ts';
import { CARTAS, COMODOS, comArtigo, GREVES, QUEIXAS, type ComodoId, type Problema, type Tipo } from './conteudo/index.ts';
import { casaDe, dado, incomoda, marcar, melhorias, moradorDe, quebradosDaCasa, receber, recomendado, type Carta, type Cidade, type Erguido, type Morador } from './cidade.ts';
import { adversarios, daCaixa, faltaReforma, pedidoDe, rua, tem, type Rua } from './humor.ts';
import { temAparelho } from './relacoes.ts';

// ---------- do que ele pode reclamar ----------
export interface Queixa { problema: Problema; alvo: number | null; comodo: ComodoId | null; /** As mais pesadas saem primeiro. */ peso: number }
/** Um mecânico na caixa conserta sozinho: cômodo quebrado deixa de ser assunto para o prefeito. */
const temMecanico = (c: Cidade, x: Erguido, r: Rua): boolean => daCaixa(c, x.area, r).some(({ x: y, m }) => y.predio !== x.predio && m.tipo === 'mecanico' && !m.greve);
/** Formiga não é defeito: é visita. Sai com um toque. A exceção é o quintal que o pato alagou. */
export const saoFormigas = (x: Erguido): boolean => x.predio.comodos.quintal.quebrou !== null && !x.predio.comodos.quintal.agua;
const cantores = (c: Cidade, x: Erguido, r: Rua): Morador[] => daCaixa(c, x.area, r).filter(({ x: y }) => y.predio !== x.predio && tem(y.predio, 'karaoke')).map(({ m }) => m);
/** Tudo o que incomoda este morador agora, sem contar se ele já reclamou. */
export function incomodos(c: Cidade, x: Erguido, m: Morador, r: Rua): Queixa[] {
  const l: Queixa[] = [], p = x.predio, poe = (problema: Problema, peso: number, alvo: number | null = null, comodo: ComodoId | null = null) => l.push({ problema, peso, alvo, comodo });
  if (m.imposto > 1 + 1e-9) poe('imposto', m.humor < N.reclama ? 95 : m.imposto >= N.caro ? 45 : 0);
  const quebrou = quebradosDaCasa(p).find((k) => !(k === 'quintal' && saoFormigas(x)) && incomoda(c, p, k));
  if (quebrou && !temMecanico(c, x, r)) poe('comodo', 90, null, quebrou);
  if (p.coco !== undefined) poe('coco', 85);
  if (saoFormigas(x)) poe('formigas', 80, null, 'quintal');
  for (const q of adversarios(c, x, m, r)) if (!temAparelho(c, m, q)) poe('vizinho', m.sofreu?.de === q.tipo && c.relogio - m.sofreu.quando < DIA ? 100 : 35, q.id);
  if (!tem(p, 'tapaOuvidos')) for (const q of cantores(c, x, r)) poe('barulho', 50, q.id);
  if (faltaReforma(c, p) || (!melhorias(p) && (p.enfeite?.ate ?? 0) <= c.relogio && c.relogio - m.consertado > N.simples)) poe('casa', 20);
  if (m.desejo) poe('desejo', 0);
  return l;
}
const esperou = (c: Cidade, m: Morador, p: Problema): boolean => m.queixou?.[p] === undefined || c.relogio - m.queixou[p]! >= N.repete;

// ---------- com que palavras ----------
/** Todas as queixas que ele poderia fazer sem mentir sobre o assunto: servem quando as do assunto certo já saíram. */
const outras = (t: Tipo): string[] => { const k = CARTAS[t]; return [...Object.values(k.contra).flatMap((l) => l ?? []), ...(QUEIXAS[t]?.casa ?? k.casa)]; };
/** A mesma frase só volta depois que as outras daquele brinquedo tiverem saído. */
export function frase(c: Cidade, t: Tipo, lista: readonly string[], sorte: number, reserva: readonly string[] = []): string {
  const ditas = (c.ditas[t] ??= []), novas = lista.filter((f) => !ditas.includes(f)), livres = novas.length ? novas : reserva.filter((f) => !ditas.includes(f));
  if (!livres.length) { c.ditas[t] = []; return frase(c, t, lista, sorte); }
  const f = livres[Math.floor(sorte * livres.length)];
  c.ditas[t]!.push(f);
  return f;
}
export function frasesDoDesejo(m: Morador): string[] {
  const d = m.desejo, k = CARTAS[m.tipo];
  if (!d) return [...k.casa];
  const coisa = pedidoDe(d.quer);
  if (d.inveja) return k.inveja.map((f) => f.replace('{coisa}', coisa).replace('{vizinho}', d.inveja!)).filter((f) => f.length <= 95).concat(k.pede.map((f) => f.replace('{coisa}', coisa))).slice(0, 1);
  const suas = k.desejos.filter((x) => JSON.stringify(x.quer) === JSON.stringify(d.quer)).map((x) => x.frase);
  return suas.length ? suas : k.pede.map((f) => f.replace('{coisa}', coisa));
}
/** De quem a frase fala mal, se fala de alguém. */
const acusado = (t: Tipo, texto: string): Tipo | null => (Object.entries(CARTAS[t].contra) as [Tipo, readonly string[]][]).find(([, l]) => l.includes(texto))?.[0] ?? null;
/** A carta da greve cita um vizinho da caixa; se o preferido dele não mora ali, entra outro. */
function cartaDaGreve(x: Erguido, m: Morador, r: Rua): { texto: string; culpa: Tipo | null } | null {
  const g = GREVES[m.tipo], viz = r.casas.filter((y) => y.area === x.area && y.predio !== x.predio).flatMap((y) => r.quem.get(y.predio)?.tipo ?? []);
  if (!g) return null;
  if (viz.includes(g.cita)) return { texto: g.carta, culpa: g.cita };
  const outro = viz.find((t) => t !== m.tipo) ?? viz[0];
  return outro ? { texto: g.outro.replace('{vizinho}', comArtigo(outro)), culpa: outro } : { texto: g.sozinho, culpa: null };
}
/** O que ele escreve sobre o problema de verdade. */
function sobre(c: Cidade, m: Morador, q: Queixa): readonly string[] {
  const k = CARTAS[m.tipo], f = QUEIXAS[m.tipo], alvo = c.moradores.find((y) => y.id === q.alvo);
  switch (q.problema) {
    case 'imposto': return k.imposto;
    case 'vizinho': return (alvo && k.contra[alvo.tipo]) ?? k.rua;
    case 'comodo': return (q.comodo && k.comodo[q.comodo]) ?? k.casa;
    case 'desejo': return frasesDoDesejo(m);
    default: return f?.[q.problema] ?? k.rua;
  }
}
/** Escreve a carta: muitas vezes a culpa é do vizinho. A dica do P.S. é que conta a verdade. */
function escrever(c: Cidade, x: Erguido, m: Morador, q: Queixa, r: Rua): Carta {
  const k = CARTAS[m.tipo], n = c.ditas[m.tipo]?.length ?? 0, viz = daCaixa(c, x.area, r).filter((y) => y.m !== m && k.contra[y.m.tipo]).map((y) => y.m), sorte = dado(c, c.relogio, 'frase', m.id, n);
  const acusa = q.problema !== 'vizinho' && q.problema !== 'desejo' && viz.length > 0 && dado(c, c.relogio, 'culpa', m.id, n) < N.culpa, surdo = !acusa && q.problema !== 'vizinho' && tem(x.predio, 'tapaOuvidos') && dado(c, c.relogio, 'surdo', m.id) < 0.5;
  const texto = frase(c, m.tipo, acusa ? k.contra[viz[0].tipo]! : surdo ? k.surdo : sobre(c, m, q), sorte, acusa || q.problema === 'vizinho' ? outras(m.tipo) : []), culpa = acusado(m.tipo, texto);
  (m.queixou ??= {})[q.problema] = c.relogio;
  return { id: c.proximo++, de: m.id, desde: c.relogio, texto, lida: false, problema: q.problema, alvo: q.alvo, comodo: q.comodo, resta: q.problema === 'desejo' ? null : prazo(c, m), culpa, injusta: !!culpa && q.problema !== 'vizinho', chamou: false, elogio: false, presente: 0 };
}
/** Quanto tempo o jogador tem para resolver. */
/** O tempo para responder. Com um urso vigia na caixa, há dois minutos a mais. */
export const prazo = (c: Cidade, m?: Pick<Morador, 'id'>): number => { const x = m && casaDe(c, m.id); return N.prazo + (x && ajuda(c, x.area as AreaId, 'urso') ? RUMO.vigia : 0); };

// ---------- quando escreve ----------
/** As queixas com relógio, inclusive as vencidas: nunca mais de duas na cidade. */
export const queixas = (c: Cidade): Carta[] => c.cartas.filter((k) => k.resta !== null);
/** O relógio da carta como o jogador lê: 7:42. */
export const emRelogio = (ms: number): string => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Calma, pressa ou aperto: a cor do relógio. */
export const pressa = (k: Carta): 'calmo' | 'corre' | 'aperta' => (k.treino || (k.resta ?? N.prazo) > 0.4 * N.prazo ? 'calmo' : k.resta! > 0.2 * N.prazo ? 'corre' : 'aperta');
export const vencida = (k: Carta): boolean => k.resta === 0 && !k.treino;
/** Abre lugar na caixa de correio. Queixa passa na frente de pedido, de comentário e de elogio. O presente de um elogio que sai fica com o jogador. */
function vaga(c: Cidade, queixa: boolean): boolean {
  if (c.cartas.length < N.abertas) return true;
  const sai = queixa && c.cartas.filter((k) => k.resta === null).sort((a, b) => Number(b.lida) - Number(a.lida) || a.presente - b.presente)[0];
  if (sai) { if (sai.presente) receber(c, 'sucata', sai.presente); c.cartas.splice(c.cartas.indexOf(sai), 1); }
  return !!sai;
}
/** A primeira carta da cidade só ensina. */
function entregar(c: Cidade, k: Carta): Carta {
  if (k.resta !== null) { c.partida.cartas++; if (marcar(c, 'treino')) k.treino = true; }
  c.cartas.push(k);
  return k;
}
/** Chegou a hora de alguém reclamar. Escolhe o problema mais pesado da cidade, de quem ainda não tem carta; na falta de problema, um pedido. */
export function reclamar(c: Cidade, r: Rua = rua(c)): Carta | null {
  const livres = r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m && m.levado === null && !m.greve && !c.cartas.some((k) => k.de === m.id) ? [{ x, m }] : []; });
  const l = livres.flatMap(({ x, m }) => incomodos(c, x, m, r).filter((q) => (q.peso > 0 || q.problema === 'desejo') && esperou(c, m, q.problema)).map((q) => ({ x, m, q, nota: q.peso + 15 * dado(c, c.relogio, 'vez', m.id, q.problema) })));
  const queixa = c.partida.cartas < N.porPartida && queixas(c).length < N.abertas ? l.filter(({ q }) => q.problema !== 'desejo').sort((a, b) => b.nota - a.nota)[0] : undefined, um = queixa ?? l.find(({ q }) => q.problema === 'desejo');
  return um && vaga(c, !!queixa) ? entregar(c, escrever(c, um.x, um.m, um.q, r)) : null;
}
/** O imposto derrubou a felicidade e a greve já começou: a carta nasce vencida, e diz como acabar com ela. */
function escreverGreve(c: Cidade, x: Erguido, m: Morador, r: Rua): Carta | null {
  const g = cartaDaGreve(x, m, r);
  if (!g || c.partida.cartas >= N.porPartida || queixas(c).length >= N.abertas || !vaga(c, true)) return null;
  (m.queixou ??= {}).imposto = c.relogio; c.partida.cartas++;
  const k: Carta = { id: c.proximo++, de: m.id, desde: c.relogio, ...g, lida: false, problema: 'imposto', alvo: null, comodo: null, resta: 0, injusta: !!g.culpa, chamou: false, elogio: false, presente: 0 };
  c.cartas.push(k);
  return k;
}
/** O motivo de verdade ainda existe? */
function aindaDoi(c: Cidade, k: Carta, x: Erguido, m: Morador, r: Rua): boolean {
  if (k.problema === 'desejo') return !!m.desejo;
  if (k.problema === 'imposto') return m.imposto > 1 + 1e-9;
  if (k.problema === 'casa') return !!faltaReforma(c, x.predio) || (!melhorias(x.predio) && (x.predio.enfeite?.ate ?? 0) <= c.relogio);
  return incomodos(c, x, m, r).some((q) => q.problema === k.problema && q.alvo === k.alvo && (q.problema !== 'comodo' || x.predio.comodos[k.comodo!].quebrou !== null));
}
/** Confere as cartas: some com as que perderam o motivo, com o jogo aberto ou fechado, e escreve as das greves de imposto. */
export function conferir(c: Cidade, aberto: boolean, r: Rua = rua(c)): { novas: Carta[]; resolvidas: Carta[] } {
  const novas: Carta[] = [], resolvidas: Carta[] = [], casas = new Map(r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m ? [[m.id, { x, m }] as const] : []; }));
  for (const k of [...c.cartas]) {
    const o = casas.get(k.de);
    if (!o || (k.snow && c.relogio - k.desde > SNOW.carta)) { c.cartas.splice(c.cartas.indexOf(k), 1); continue; }
    if (k.problema && !aindaDoi(c, k, o.x, o.m, r)) { fechar(c, k); resolvidas.push(k); }
  }
  if (aberto) for (const { x, m } of casas.values()) {
    // greve de carta sem carta não existe
    if (m.porCarta && !queixaDe(c, m.id)) { delete m.porCarta; m.greve = false; m.pazes = true; }
    if (!m.greve || m.porCarta) continue;
    const sua = c.cartas.find((k) => k.de === m.id);
    if (sua && sua.problema === 'imposto') { sua.resta = 0; delete sua.treino; continue; }
    if (sua?.resta != null) { c.cartas.splice(c.cartas.indexOf(sua), 1); c.partida.cartas = Math.max(0, c.partida.cartas - 1); }
    const k = escreverGreve(c, x, m, r); if (k) { novas.push(k); chamar(c, k); }
  }
  return { novas, resolvidas };
}
/** Resolvida: a carta some e a greve termina na hora. A felicidade é que volta aos poucos. */
export function fechar(c: Cidade, k: Carta): void {
  const i = c.cartas.indexOf(k), m = c.moradores.find((x) => x.id === k.de);
  if (i < 0) return;
  c.cartas.splice(i, 1);
  if (k.injusta && k.lida) c.missoes.injustas++;
  if (m && k.resta !== null) { if (m.greve) { m.greve = false; m.pazes = true; } delete m.porCarta; if (k.problema === 'imposto') m.tregua = c.relogio + N.tregua; }
}
/** O relógio anda em todas as cartas. Devolve quem entrou em greve agora. Quem chama só chama com o jogo aberto e nenhuma carta sendo lida. */
export function correr(c: Cidade, tempo: number): number[] {
  const pararam: number[] = [];
  for (const k of c.cartas) {
    if (!k.resta) continue;
    k.resta = Math.max(0, k.resta - tempo);
    const m = !k.resta && !k.treino ? c.moradores.find((x) => x.id === k.de) : undefined;
    if (m && !m.greve) { m.greve = true; m.porCarta = true; m.pazes = false; pararam.push(m.id); }
  }
  return pararam;
}

// ---------- quem sai à rua ----------
/** Quem reclama na caixa da tela sai com a carta na mão. Nas outras, o envelope espera em cima da casa. */
export function chamar(_c: Cidade, k: Carta): boolean { return k.resta === null || k.chamou ? false : (k.chamou = true); }
/** Começo de uma visita: quem ainda não foi lido volta à rua. */
export function chamarOsBravos(c: Cidade): void { for (const k of c.cartas) { k.chamou = false; if (!k.lida) chamar(c, k); } }

// ---------- a dica ----------
/** A verdade, na voz dele, com a ação e o número de agora. */
export function dica(c: Cidade, k: Carta): string | null {
  const m = c.moradores.find((x) => x.id === k.de), ps = m && k.problema && QUEIXAS[m.tipo]?.ps[k.problema];
  if (!m || !ps) return null;
  const x = rua(c).casas.find((y) => moradorDe(c, y.predio) === m), alvo = c.moradores.find((y) => y.id === k.alvo), v: Record<string, string> = {
    valor: x ? emImposto(recomendado(x.area, x.predio, m)) : '', vizinho: alvo?.nome ?? 'o vizinho', comodo: k.comodo ? COMODOS[k.comodo].nome : 'a casa', coisa: m.desejo ? pedidoDe(m.desejo.quer) : 'um abraço', conserto: String(CASA.conserto), enfeite: String(ENFEITE.preco), presente: String(RELACAO.precoDoPresente), tapa: String(DE_UTENSILIO.tapaOuvidos.preco),
  };
  return ps.replace(/\{(\w+)\}/g, (_, n: string) => v[n] ?? '');
}
/** O imposto como o jogador lê: 2,0, 12,5 ou 340. */
export const emImposto = (n: number): string => (n >= 100 ? String(Math.round(n)) : n.toFixed(1).replace('.', ','));

// ---------- elogios e a Snow ----------
/** A carta que vem com um presente pequeno. No máximo uma por partida, e só quando há lugar na caixa de correio. */
export function elogiar(c: Cidade, m: Morador): Carta | null {
  if (!vaga(c, false)) return null;
  c.partida.elogios++;
  return entregar(c, { id: c.proximo++, de: m.id, desde: c.relogio, texto: frase(c, m.tipo, CARTAS[m.tipo].elogio, dado(c, c.relogio, 'elogio', m.id)), lida: false, problema: null, alvo: null, comodo: null, resta: null, culpa: null, injusta: false, chamou: false, elogio: true, presente: N.presente });
}
/** Alguém comenta a Snow, ou culpa o vizinho por ela ter vindo. Não pede nada: não tem relógio nem ocupa o lugar de uma queixa. */
export function reclamarDaSnow(c: Cidade, m: Morador, vizinho: Morador | null): Carta | null {
  c.cartas = c.cartas.filter((x) => !x.snow);
  if (!vaga(c, false)) return null;
  const t = CARTAS[m.tipo], sorte = dado(c, c.relogio, 'snow', m.id, c.snow.visitas), culpado = vizinho && dado(c, c.relogio, 'atraiu', m.id, c.snow.visitas) < SNOW.culpaVizinho ? vizinho : null;
  const texto = culpado ? t.atraiu.replace('{vizinho}', culpado.nome) : frase(c, m.tipo, t.snow, sorte);
  c.snow.cartas++;
  return entregar(c, { id: c.proximo++, de: m.id, desde: c.relogio, texto, lida: false, problema: null, alvo: null, comodo: null, resta: null, culpa: culpado?.tipo ?? null, injusta: false, chamou: false, elogio: false, presente: 0, snow: true });
}
/** Ler não resolve. Só o elogio lido entrega o presente. */
export function ler(c: Cidade, id: number): Carta | null {
  const k = c.cartas.find((x) => x.id === id);
  if (!k) return null;
  k.lida = true;
  if (k.presente) { receber(c, 'sucata', k.presente); k.presente = 0; }
  return k;
}
export const jogarFora = (c: Cidade, id: number): void => { c.cartas = c.cartas.filter((k) => k.id !== id || k.problema !== null); };
/** O número no botão: o que ainda não foi lido e o que ainda não foi resolvido. */
export const porResolver = (c: Cidade): number => c.cartas.filter((k) => !k.lida || k.resta !== null).length;
export const porLer = (c: Cidade): number => c.cartas.filter((k) => !k.lida).length;
/** A queixa aberta deste morador: é ela que põe o botão dentro da casa. */
export const queixaDe = (c: Cidade, id: number): Carta | undefined => c.cartas.find((k) => k.de === id && k.resta !== null);
