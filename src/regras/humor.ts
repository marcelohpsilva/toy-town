// O humor: cinco indicadores somam o alvo, e o humor anda devagar até ele. Aqui só se faz conta; quem passa o tempo é vida.ts.
import { CASA, CONFORTO, DESEJO, DE_UTENSILIO, FUNCAO, HUMOR, IMPOSTO, VIZINHOS } from './precos.ts';
import { COMODOS, PERSONAGENS, UTENSILIOS, comArtigo, relacao, type Tipo, type UtensilioId } from './conteudo/index.ts';
import { incomoda, melhorias, moradias, moradorDe, quebradosDaCasa, rendimento, type Cidade, type Erguido, type IndicadorId, type Morador, type Predio } from './cidade.ts';
import { casasPerto, vizinhas } from './mapa.ts';

/** Quanto um indicador soma ou tira, e o motivo em uma linha. */
export interface Indicador { pontos: number; frase: string }
export type Indicadores = Record<IndicadorId, Indicador>;
export const LISTA_DE_INDICADORES: readonly IndicadorId[] = ['imposto', 'vizinhos', 'casa', 'conforto', 'rua'];
export const NOME_DO_INDICADOR: Record<IndicadorId, string> = { imposto: 'Imposto', vizinhos: 'Vizinhos', casa: 'Casa', conforto: 'Conforto', rua: 'Rua' };
export type Farol = 'verde' | 'amarelo' | 'vermelho';
export const farol = (pontos: number): Farol => (pontos <= -13 ? 'vermelho' : pontos < 0 ? 'amarelo' : 'verde');

const maiuscula = (s: string): string => s[0].toUpperCase() + s.slice(1);
const e = (l: string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
export const tem = (p: Predio, u: UtensilioId): boolean => p.utensilios.includes(u);

/** Os pontos do imposto: de graça anima, cada 10% acima do recomendado desanima. */
export function pontosDoImposto(t: Tipo, x: number): number {
  const conta = x <= 1 ? IMPOSTO.gratis * (1 - x) : (IMPOSTO.acima * (x - 1)) / IMPOSTO.passo;
  if (PERSONAGENS[t].imposto !== 'zero') return conta;
  // cobrar pouco de quem não devia pagar nada nunca pode deixar mais feliz do que não cobrar
  return x <= 0 ? 0 : Math.min(0, conta) + IMPOSTO.cobrarDeZero;
}
/** Quem mora em cada casa. Serve para não procurar a mesma pessoa várias vezes. */
export interface Rua { casas: Erguido[]; quem: Map<Predio, Morador> }
export function rua(c: Cidade): Rua { const casas = moradias(c); return { casas, quem: new Map(casas.flatMap((x) => { const m = moradorDe(c, x.predio); return m ? [[x.predio, m]] : []; })) }; }

export function indicadores(c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): Indicadores {
  const p = x.predio, viz = vizinhas(c, x, r.casas).flatMap((v) => { const q = r.quem.get(v.predio); return q ? [{ casa: v.predio, quem: q }] : []; });
  return { imposto: doImposto(m), vizinhos: dosVizinhos(p, m, viz), casa: daCasa(c, p), conforto: doConforto(c, p, m), rua: daRua(c, x, m, viz, r) };
}
type Viz = { casa: Predio; quem: Morador }[];
function doImposto(m: Morador): Indicador {
  const pontos = pontosDoImposto(m.tipo, m.imposto), x = Math.round((m.imposto - 1) * 100), zero = PERSONAGENS[m.tipo].imposto === 'zero';
  return { pontos, frase: zero ? (m.imposto > 0 ? 'Soldado não paga imposto. Este está pagando.' : 'Não paga imposto, e o certo é esse.') : m.imposto === 0 ? 'Não paga nada. Está desconfiado, mas feliz.' : x === 0 ? 'O imposto está no valor recomendado.' : x > 0 ? `O imposto está ${x}% acima do recomendado.` : `O imposto está ${-x}% abaixo do recomendado.` };
}
function dosVizinhos(p: Predio, m: Morador, viz: Viz): Indicador {
  const abafa = tem(p, 'tapaOuvidos') || tem(p, 'muro') ? VIZINHOS.abafado : 1, ruins: string[] = [], bons: string[] = [];
  let soma = 0;
  for (const { quem } of viz) {
    const k = relacao(m.tipo, quem.tipo);
    if (k > 0) { soma += (k === 2 ? VIZINHOS.desafeto : VIZINHOS.implica) * abafa; ruins.push(quem.nome); } else if (k < 0) { soma += VIZINHOS.amigo; bons.push(quem.nome); }
  }
  const pontos = Math.min(VIZINHOS.maximo, Math.max(VIZINHOS.minimo, soma)), n = ruins.length;
  return { pontos, frase: n ? `${e(ruins)} ${n > 1 ? 'moram' : 'mora'} ao lado, e eles não se bicam.${abafa < 1 ? ' Pelo menos não se escuta.' : ''}` : bons.length ? `${e(bons)} ${bons.length > 1 ? 'moram' : 'mora'} ao lado. São amigos.` : 'Nenhum vizinho incomoda.' };
}
function daCasa(c: Cidade, p: Predio): Indicador {
  const l = quebradosDaCasa(p), doem = l.filter((k) => incomoda(c, p, k));
  return { pontos: CASA.quebrado * doem.length || 0, frase: !l.length ? 'Nada quebrado.' : !doem.length ? 'A goteira caiu no balde. Por hoje, tudo bem.' : doem.length === 1 ? `${COMODOS[doem[0]].quebrado}.` : `${doem.length} cômodos quebrados: ${e(doem.map((k) => COMODOS[k].nome))}.` };
}
const coisa = (q: NonNullable<Morador['desejo']>['quer']): string => ('utensilio' in q ? UTENSILIOS[q.utensilio].pedido : COMODOS[q.comodo].pedido);
export const pedidoDe = coisa;
function doConforto(c: Cidade, p: Predio, m: Morador): Indicador {
  const niveis = Math.min(CONFORTO.maximo, CONFORTO.porNivel * melhorias(p)), d = m.desejo, espera = !!d && c.relogio - d.desde >= DESEJO.espera, feliz = m.contente > c.relogio;
  return { pontos: niveis + (espera ? DESEJO.pesa : 0) + (feliz ? DESEJO.atendido : 0), frase: d ? `Quer ${coisa(d.quer)}${espera ? ' e já esperou demais' : ''}.` : feliz ? 'Ganhou o que queria. Ainda está mostrando para todo mundo.' : niveis >= 6 ? 'A casa está um luxo.' : niveis > 0 ? 'A casa está melhorando.' : 'Dá para viver. Dava para viver melhor.' };
}
function daRua(c: Cidade, x: Erguido, m: Morador, viz: Viz, r: Rua): Indicador {
  const p = x.predio, bons: [number, string][] = [], ruins: [number, string][] = [], poe = (n: number, frase: string) => { if (n > 0) bons.push([n, frase]); else if (n < 0) ruins.push([n, frase]); };
  if (relacao(m.tipo, 'palhaco') <= 0 && m.tipo !== 'palhaco') { const n = palhacoPerto(c, x, r); if (n) poe(FUNCAO.palhaco.humor * n, 'Tem palhaço por perto, e ele acha graça.'); }
  for (const u of p.utensilios) if (u) poe(DE_UTENSILIO[u].dono, `Adora ${COM_ARTIGO[u] ?? UTENSILIOS[u].pedido}.`);
  for (const { casa, quem } of viz) {
    // barulho não passa pelo tapa-ouvidos
    for (const u of casa.utensilios) if (u && !(u === 'karaoke' && tem(p, 'tapaOuvidos'))) poe(DE_UTENSILIO[u].vizinho, `${PORQUE[u] ?? 'O vizinho incomoda.'}`);
    if (quem.tipo === 'massinha' && m.tipo !== 'massinha') poe(FUNCAO.massinha.suja, `${quem.nome} deixou um rastro na calçada.`);
  }
  const pontos = [...bons, ...ruins].reduce((s, [n]) => s + n, 0), pior = ruins.sort((a, b) => a[0] - b[0])[0], melhor = bons.sort((a, b) => b[0] - a[0])[0];
  return { pontos: Math.min(20, Math.max(-20, pontos)), frase: (pontos < 0 ? pior : melhor ?? pior)?.[1] ?? 'A rua está calma. Até demais.' };
}
const COM_ARTIGO: Partial<Record<UtensilioId, string>> = { gnomo: 'o gnomo', sugestoes: 'a caixa de sugestões. Não abra', karaoke: 'o karaokê' };
const PORQUE: Partial<Record<UtensilioId, string>> = { gnomo: 'O vizinho tem um gnomo, e ele não.', karaoke: 'O vizinho canta no karaokê. Sempre a mesma.', holofote: 'O holofote do vizinho não deixa dormir.' };
/** Quanto do efeito do palhaço chega aqui: vale o mais animado, sem somar. */
function palhacoPerto(c: Cidade, x: Erguido, r: Rua): number {
  let n = 0;
  for (const y of r.casas) { const q = r.quem.get(y.predio); if (q?.tipo === 'palhaco' && y.predio !== x.predio && casasPerto(c, y, FUNCAO.palhaco.casas, r.casas).some((z) => z.predio === x.predio)) n = Math.max(n, rendimento(q)); }
  return n;
}
export const somar = (i: Indicadores): number => Math.min(100, Math.max(0, HUMOR.base + LISTA_DE_INDICADORES.reduce((s, k) => s + i[k].pontos, 0)));
/** Para onde o humor dele vai, se nada mudar. */
export const alvo = (c: Cidade, x: Erguido, m: Morador, r?: Rua): number => somar(indicadores(c, x, m, r));
/** A causa de verdade: o indicador que mais tira pontos. */
export const causa = (i: Indicadores): IndicadorId => LISTA_DE_INDICADORES.reduce((a, b) => (i[b].pontos < i[a].pontos ? b : a));
/** Para onde a seta aponta. */
export const rumo = (humor: number, alvo: number): -1 | 0 | 1 => (Math.abs(alvo - humor) < 1 ? 0 : alvo > humor ? 1 : -1);

/** Os vizinhos de quem ele não gosta, o pior primeiro. */
export const adversarios = (c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): Morador[] => vizinhas(c, x, r.casas).flatMap((v) => r.quem.get(v.predio) ?? []).filter((q) => relacao(m.tipo, q.tipo) > 0).sort((a, b) => relacao(m.tipo, b.tipo) - relacao(m.tipo, a.tipo));
/** Pares de vizinhos em que o primeiro implica com o segundo. */
export function pares(c: Cidade, r: Rua = rua(c)): { de: Morador; em: Morador; casaDe: Erguido; casaEm: Erguido }[] {
  return r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m ? vizinhas(c, x, r.casas).flatMap((v) => { const q = r.quem.get(v.predio); return q && relacao(m.tipo, q.tipo) > 0 ? [{ de: m, em: q, casaDe: x, casaEm: v }] : []; }) : []; });
}
/** A carinha que aparece na hora de escolher a casa: feliz perto do amigo, brava perto de quem dá briga, para um lado ou para o outro. */
export function carinha(c: Cidade, t: Tipo, onde: Erguido, menos: number | null = null): { cara: 'brava' | 'feliz' | 'neutra'; porque: string } {
  const viz = vizinhas(c, onde).flatMap((v) => moradorDe(c, v.predio) ?? []).filter((q) => q.id !== menos), briga = viz.find((q) => relacao(t, q.tipo) === 2) ?? viz.find((q) => relacao(q.tipo, t) === 2) ?? viz.find((q) => relacao(t, q.tipo) === 1 || relacao(q.tipo, t) === 1), amigo = viz.find((q) => relacao(t, q.tipo) < 0);
  return briga ? { cara: 'brava', porque: `Vai dar briga com ${briga.nome}, ${comArtigo(briga.tipo)}.` } : amigo ? { cara: 'feliz', porque: `Amigo de ${amigo.nome}, ${comArtigo(amigo.tipo)}.` } : { cara: 'neutra', porque: viz.length ? `${maiuscula(viz[0].nome)} mora ao lado. Tudo em paz.` : 'Ninguém ao lado, por enquanto.' };
}
