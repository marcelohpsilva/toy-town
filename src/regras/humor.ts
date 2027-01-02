// O humor: cinco indicadores somam o alvo. O que é ruim derruba na hora; o que é bom sobe aos poucos. Aqui só se faz conta; quem passa o tempo é vida.ts.
import { trabalha } from './trabalho.ts';
import { AREAS, CASA, COMODO, DESEJO, DE_UTENSILIO, EXIGENTE, FUNCAO, HUMOR, IMPOSTO, MODELOS, PET, VIZINHOS, type AreaId } from './precos.ts';
import { CASAS, COMODOS, PERSONAGENS, PETS, PREFERIDO, UTENSILIOS, comArtigo, type UtensilioId } from './conteudo/index.ts';
import { incomoda, melhorias, moradias, moradorDe, nivelInteiro, quebradosDaCasa, rendimento, temUtensilio, type Boneco, type Cidade, type Erguido, type IndicadorId, type Morador, type Predio } from './cidade.ts';
import { vizinhas } from './mapa.ts';
import { nivel, peso } from './relacoes.ts';

/** Quanto um indicador soma ou tira, e o motivo em uma linha. */
export interface Indicador { pontos: number; frase: string }
export type Indicadores = Record<IndicadorId, Indicador>;
export const LISTA_DE_INDICADORES: readonly IndicadorId[] = ['imposto', 'vizinhos', 'casa', 'conforto', 'rua'];
export const NOME_DO_INDICADOR: Record<IndicadorId, string> = { imposto: 'Imposto', vizinhos: 'Vizinhos', casa: 'Casa', conforto: 'Conforto', rua: 'Rua' };
export type Farol = 'verde' | 'amarelo' | 'vermelho';
export const farol = (pontos: number): Farol => (pontos <= -13 ? 'vermelho' : pontos < 0 ? 'amarelo' : 'verde');

const maiuscula = (s: string): string => s[0].toUpperCase() + s.slice(1);
const e = (l: string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
/** "+8", "−15": o número sempre aparece junto do motivo. */
export const comSinal = (n: number): string => (n < 0 ? `−${Math.abs(Math.round(n))}` : `+${Math.round(n)}`);
export const tem = temUtensilio;

/** Os pontos do imposto: de graça anima, cada 10% acima do recomendado desanima. */
export const pontosDoImposto = (x: number): number => (x <= 1 ? IMPOSTO.gratis * (1 - x) : (IMPOSTO.acima * (x - 1)) / IMPOSTO.passo);
/** Quem mora em cada casa. Serve para não procurar a mesma pessoa várias vezes. */
export interface Rua { casas: Erguido[]; quem: Map<Predio, Morador> }
export function rua(c: Cidade): Rua { const casas = moradias(c); return { casas, quem: new Map(casas.flatMap((x) => { const m = moradorDe(c, x.predio); return m ? [[x.predio, m]] : []; })) }; }
/** Todos os que moram nesta caixa. */
export const daCaixa = (c: Cidade, a: AreaId, r: Rua = rua(c)): { x: Erguido; m: Morador }[] => r.casas.flatMap((x) => { const m = x.area === a ? r.quem.get(x.predio) : undefined; return m ? [{ x, m }] : []; });

/** Os pets que fazem efeito nesta caixa: com quintal reformado, e só os dois que chegaram antes. */
export function petsAtivos(c: Cidade, a: AreaId, r: Rua = rua(c)): { x: Erguido; m: Morador }[] {
  return daCaixa(c, a, r).filter(({ x, m }) => m.pet && nivelInteiro(x.predio, 'quintal') >= 2).sort((p, q) => p.m.pet!.desde - q.m.pet!.desde || p.m.id - q.m.id).slice(0, PET.porCaixa);
}
export const petAtivo = (c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): boolean => !!m.pet && petsAtivos(c, x.area, r).some((y) => y.m === m);
export const agradoDoPet = (m: Morador): number => (m.pet ? (PREFERIDO[m.tipo]?.pet === m.pet.tipo ? PET.preferido : PET.agrado) : 0);

export function indicadores(c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): Indicadores {
  const p = x.predio, viz = vizinhas(c, x, r.casas).flatMap((v) => { const q = r.quem.get(v.predio); return q ? [{ casa: v.predio, quem: q }] : []; }), pet = petAtivo(c, x, m, r);
  return { imposto: doImposto(m), vizinhos: dosVizinhos(c, p, m, viz), casa: daCasa(c, p, pet && m.pet!.tipo === 'pato'), conforto: doConforto(c, p, m, pet), rua: daRua(c, p, m, viz) };
}
type Viz = { casa: Predio; quem: Morador }[];
function doImposto(m: Morador): Indicador {
  const pontos = pontosDoImposto(m.imposto), x = Math.round((m.imposto - 1) * 100), s = pontos ? ` (${comSinal(pontos)})` : '';
  return { pontos, frase: m.imposto === 0 ? `Não paga nada. Está desconfiado, mas feliz${s}.` : x === 0 ? 'O imposto está no valor recomendado.' : x > 0 ? `O imposto está ${x}% acima do recomendado${s}.` : `O imposto está ${-x}% abaixo do recomendado${s}.` };
}
/** A melhor defesa contra vizinho chato: cerca, tapa-ouvidos ou muro. Elas não somam. */
export const abafa = (p: Predio): number => Math.min(VIZINHOS.cerca[nivelInteiro(p, 'cerca') - 1], tem(p, 'tapaOuvidos') || tem(p, 'muro') ? VIZINHOS.abafado : 1);
function dosVizinhos(c: Cidade, p: Predio, m: Morador, viz: Viz): Indicador {
  const ruins: string[] = [], bons: string[] = [], corta = abafa(p);
  let soma = 0;
  for (const { quem } of viz) {
    const k = peso(c, m, quem);
    if (k > 0) { soma += VIZINHOS.desafeto; ruins.push(quem.nome); } else if (k < 0) { soma += k === -2 ? VIZINHOS.melhor : VIZINHOS.amigo; bons.push(quem.nome); }
  }
  const bruto = Math.min(VIZINHOS.maximo, Math.max(VIZINHOS.minimo, soma)), pontos = bruto < 0 ? bruto * corta : bruto, n = ruins.length, s = pontos ? ` (${comSinal(pontos)})` : '';
  return { pontos, frase: n ? `${e(ruins)} ${n > 1 ? 'moram' : 'mora'} na mesma caixa, e eles não se bicam${s}.${corta < 1 ? ' A defesa da casa ajuda.' : ''}` : bons.length ? `${e(bons)} ${bons.length > 1 ? 'moram' : 'mora'} na mesma caixa. São amigos${s}.` : 'Nenhum vizinho incomoda.' };
}
/** Quantas melhorias faltam para o que o modelo da casa promete. O enfeite de tralha disfarça por uns dias. */
export const faltaReforma = (c: Cidade, p: Predio): number => (p.tipo !== 'casa' || (p.enfeite?.ate ?? 0) > c.relogio ? 0 : Math.max(0, MODELOS[p.modelo].espera - melhorias(p)));
function daCasa(c: Cidade, p: Predio, pato: boolean): Indicador {
  const l = quebradosDaCasa(p), doem = l.filter((k) => incomoda(c, p, k, pato)), falta = faltaReforma(c, p);
  const quebra = Math.max(CASA.piorQuebrado, CASA.quebrado * doem.length) || 0, exige = EXIGENTE * falta || 0;
  const q = !doem.length ? '' : doem.length === 1 ? `${COMODOS[doem[0]].quebrado} (${comSinal(quebra)}).` : `${doem.length} cômodos quebrados: ${e(doem.map((k) => COMODOS[k].nome))} (${comSinal(quebra)}).`;
  const x = falta ? `Para morar ${p.modelo === 'console' ? 'num videogame antigo' : p.modelo === 'blocos' ? 'numa casa de blocos' : `numa ${CASAS[p.modelo].nome.toLowerCase()}`}, ele esperava mais ${falta} ${falta > 1 ? 'melhorias' : 'melhoria'} de cômodo (${comSinal(exige)}).` : '';
  return { pontos: quebra + exige, frase: [q, x].filter(Boolean).join(' ') || (l.length ? (pato && p.comodos.telhado.quebrou !== null ? 'A goteira virou banheira do pato. Tudo bem.' : 'A goteira caiu no balde. Por hoje, tudo bem.') : 'Nada quebrado.') };
}
const coisa = (q: NonNullable<Morador['desejo']>['quer']): string => ('utensilio' in q ? UTENSILIOS[q.utensilio].pedido : COMODOS[q.comodo].pedido);
export const pedidoDe = coisa;
function doConforto(c: Cidade, p: Predio, m: Morador, pet: boolean): Indicador {
  const sala = COMODO.sala[nivelInteiro(p, 'sala') - 1], bicho = pet ? agradoDoPet(m) : 0, d = m.desejo, espera = !!d && c.relogio - d.desde >= DESEJO.espera, feliz = m.contente > c.relogio;
  const l = [d ? `Quer ${coisa(d.quer)}${espera ? ` e já esperou demais (${comSinal(DESEJO.pesa)})` : ''}.` : feliz ? `Ganhou o que queria (${comSinal(DESEJO.atendido)}).` : '', sala ? `Tem uma sala boa (${comSinal(sala)}).` : '', bicho ? `${m.pet!.nome} faz companhia (${comSinal(bicho)}).` : m.pet ? `${m.pet.nome} dorme na porta, sem efeito.` : ''].filter(Boolean);
  return { pontos: sala + bicho + (espera ? DESEJO.pesa : 0) + (feliz ? DESEJO.atendido : 0), frase: l.join(' ') || 'Dá para viver. Uma sala melhor dava para viver sentado.' };
}
function daRua(c: Cidade, p: Predio, m: Morador, viz: Viz): Indicador {
  const l: [number, string][] = [], poe = (n: number, frase: string) => { if (n) l.push([n, `${frase} (${comSinal(n)}).`]); };
  if (m.festa && m.festa.ate > c.relogio) poe(m.festa.pontos, 'Ainda está falando da festa');
  if (m.tipo !== 'palhaco') { const n = Math.max(0, ...viz.filter((v) => v.quem.tipo === 'palhaco' && !trabalha(v.quem) && peso(c, m, v.quem) <= 0).map((v) => rendimento(v.quem))); poe(FUNCAO.palhaco.humor * n, 'Tem palhaço na caixa, e ele acha graça'); }
  p.utensilios.forEach((u, i) => { if (u && p.caido !== i && !p.desligados?.includes(u)) poe(DE_UTENSILIO[u].dono, `Adora ${COM_ARTIGO[u] ?? UTENSILIOS[u].pedido}`); });
  // barulho não passa pelo tapa-ouvidos
  for (const { casa } of viz) casa.utensilios.forEach((u, i) => { if (u && casa.caido !== i && !casa.desligados?.includes(u) && !(u === 'karaoke' && tem(p, 'tapaOuvidos'))) poe(DE_UTENSILIO[u].vizinho, PORQUE[u] ?? 'O vizinho incomoda'); });
  const pontos = Math.min(25, Math.max(-20, l.reduce((s, [n]) => s + n, 0))), pior = l.filter((x) => x[0] < 0).sort((a, b) => a[0] - b[0])[0], melhor = l.filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0])[0];
  return { pontos, frase: (pontos < 0 ? pior : melhor ?? pior)?.[1] ?? 'A rua está calma. Até demais.' };
}
const COM_ARTIGO: Partial<Record<UtensilioId, string>> = { gnomo: 'o gnomo', sugestoes: 'a caixa de sugestões', karaoke: 'o karaokê' };
const PORQUE: Partial<Record<UtensilioId, string>> = { gnomo: 'O vizinho tem um gnomo, e ele não', karaoke: 'O vizinho canta no karaokê, sempre a mesma', holofote: 'O holofote do vizinho não deixa dormir' };
export const somar = (i: Indicadores): number => Math.min(100, Math.max(0, HUMOR.base + LISTA_DE_INDICADORES.reduce((s, k) => s + i[k].pontos, 0)));
/** Para onde o humor dele vai, se nada mudar. */
export const alvo = (c: Cidade, x: Erguido, m: Morador, r?: Rua): number => somar(indicadores(c, x, m, r));
/** A causa de verdade: o indicador que mais tira pontos. */
export const causa = (i: Indicadores): IndicadorId => LISTA_DE_INDICADORES.reduce((a, b) => (i[b].pontos < i[a].pontos ? b : a));
/** Para onde a seta aponta. */
export const rumo = (humor: number, alvo: number): -1 | 0 | 1 => (Math.abs(alvo - humor) < 1 ? 0 : alvo > humor ? 1 : -1);
/** Milissegundos até a felicidade chegar aonde vai. */
export const demora = (humor: number, alvo: number): number => (alvo > humor ? ((alvo - humor) / HUMOR.sobe) * 3_600_000 : 0);

// ---------- o susto e a greve ----------
/** O que é ruim derruba na hora: confere todo mundo depois de qualquer mudança. Também começa e termina as greves. Devolve quem parou e quem voltou a pagar. */
export function sentir(c: Cidade, aberto: boolean, r: Rua = rua(c)): { pararam: number[]; voltaram: number[] } {
  const pararam: number[] = [], voltaram: number[] = [];
  for (const x of r.casas) {
    const m = r.quem.get(x.predio);
    if (!m) continue;
    const a = alvo(c, x, m, r); if (a < m.humor) m.humor = a;
    if (julgar(c, m, aberto)) (m.greve ? pararam : voltaram).push(m.id);
    if (m.pazes && (m.humor >= HUMOR.normal || m.humor >= a - 1e-6)) m.pazes = false;
  }
  return { pararam, voltaram };
}
/** A greve do imposto: não espera o relógio da carta. A que vem de carta vencida só acaba quando a carta se resolve. Com o jogo fechado nenhuma começa, e a que já existia continua. Verdadeiro quando algo mudou. */
export function julgar(c: Cidade, m: Morador, aberto: boolean): boolean {
  if (m.porCarta) return false;
  if (m.greve && m.imposto <= 1 + 1e-9) { m.greve = false; m.pazes = true; return true; }
  if (!m.greve && aberto && m.humor < HUMOR.greve && m.imposto > 1 + 1e-9 && (m.tregua ?? 0) <= c.relogio) { m.greve = true; m.pazes = false; return true; }
  return false;
}

/** Os vizinhos de quem ele não gosta, o pior primeiro. */
export const adversarios = (c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): Morador[] => vizinhas(c, x, r.casas).flatMap((v) => r.quem.get(v.predio) ?? []).filter((q) => peso(c, m, q) > 0).sort((a, b) => peso(c, m, b) - peso(c, m, a));
/** Pares de vizinhos em que o primeiro implica com o segundo. */
export function pares(c: Cidade, r: Rua = rua(c)): { de: Morador; em: Morador; casaDe: Erguido; casaEm: Erguido }[] {
  return r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m ? vizinhas(c, x, r.casas).flatMap((v) => { const q = r.quem.get(v.predio); return q && peso(c, m, q) > 0 ? [{ de: m, em: q, casaDe: x, casaEm: v }] : []; }) : []; });
}
/** A carinha que aparece na hora de escolher a casa: feliz perto do amigo, brava perto de quem dá briga, para um lado ou para o outro. */
export function carinha(c: Cidade, m: Boneco, onde: Erguido, menos: number | null = null): { cara: 'brava' | 'feliz' | 'neutra'; porque: string } {
  const viz = vizinhas(c, onde).flatMap((v) => moradorDe(c, v.predio) ?? []).filter((q) => q.id !== menos && q.id !== m.id), briga = viz.find((q) => nivel(c, m, q) === 'desafeto'), amigo = viz.find((q) => nivel(c, m, q) === 'amigo');
  return briga ? { cara: 'brava', porque: `Vai dar briga com ${briga.nome}, ${comArtigo(briga.tipo)}.` } : amigo ? { cara: 'feliz', porque: `Amigo de ${amigo.nome}, ${comArtigo(amigo.tipo)}.` } : { cara: 'neutra', porque: viz.length ? `${maiuscula(viz[0].nome)} mora na mesma caixa. Tudo em paz.` : 'Ninguém na caixa, por enquanto.' };
}
export const artigoDoPet = (m: Morador): string => (m.pet ? PETS[m.pet.tipo].artigo : 'o');
export const pronome = (m: Boneco): 'ele' | 'ela' => (m.menina || PERSONAGENS[m.tipo].artigo === 'a' ? 'ela' : 'ele');
export const bairroDe = (a: AreaId) => AREAS[a].bairro;
