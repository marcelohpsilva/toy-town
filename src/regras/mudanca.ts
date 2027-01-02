// A mudança da versão 3 para a 4: a caixa com abas virou quarteirões de seis lotes. Ninguém perde nada no caminho.
// `emCaixas` mexe no texto gravado, antes da conferência; `acomodar` termina o serviço com as regras de verdade na mão.
import { CASA, CLASSES, DE_SUCATA, HUMOR, LOTES_POR_CAIXA, REFORMA, SNOW } from './precos.ts';
import { LISTA_DE_COMODOS, NOVIDADES } from './conteudo/index.ts';
import { achar, moradias, moradorDe, precoDeConstruir, precoDoNivel, predios, terraDeSucata, valorDaCasa, type Cidade, type Erguido } from './cidade.ts';
import { classeInicial } from './classes.ts';
import { alvo } from './humor.ts';
import { criarBoneco } from './oficina.ts';
import { abrirDeGraca } from './prefeitura.ts';
import { alistar, escudoInteiro } from './quartel.ts';

type Bruto = Record<string, unknown>;
const ehObjeto = (x: unknown): x is Bruto => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
/** Quantos soldados cabiam no quartel da versão 4. */
const lugares = (nivel: number): number => (nivel ? nivel + 1 : 0);
const ehSoldado = (x: unknown): boolean => ehObjeto(x) && x.tipo === 'soldado';

/** Uma cidade da versão 3. A caixa vira a Encomenda, com cada um no mesmo lote; as abas viram Sapato e Cereal, na ordem; a varanda vira Pizza e Videogame. */
export function emCaixas(x: Bruto): Bruto {
  // cidade estragada continua estragada: quem confere depois recusa, e o texto original fica guardado
  if (!ehObjeto(x.areas)) return x;
  const antigas = x.areas, areas: Record<string, unknown[]> = {}, fatia = (l: unknown[], i: number) => Array.from({ length: LOTES_POR_CAIXA }, (_, k) => l[i * LOTES_POR_CAIXA + k] ?? null);
  const predio = (p: unknown): unknown => (ehObjeto(p) ? arrumar(p, x) : null), cheios = (a: string) => lista(antigas[a]).map(predio).filter(Boolean);
  // quem morava encostado continua junto: a ordem dos lotes não muda, só somem os buracos entre as abas
  const caixa = lista(antigas.caixa).map(predio), sobra = caixa.slice(LOTES_POR_CAIXA).filter(Boolean), abas = ['esquerda', 'direita', 'fundos'].filter((a) => Array.isArray(antigas[a])), doPapelao = [...sobra, ...abas.flatMap(cheios)];
  areas.encomenda = fatia(caixa, 0);
  const abertas = Math.max(Math.ceil((4 * abas.length) / LOTES_POR_CAIXA), Math.ceil(doPapelao.length / LOTES_POR_CAIXA));
  // caixa que não existir no começo não deixa ninguém na rua: o que passar das duas segue para a varanda
  (['sapato', 'cereal'] as const).slice(0, abertas).forEach((a, i) => { areas[a] = fatia(doPapelao, i); });
  const varanda = [...doPapelao.slice(2 * LOTES_POR_CAIXA), ...cheios('varanda'), ...['canteiro', 'gramado', 'arvore', 'galpao'].flatMap(cheios)];
  if (Array.isArray(antigas.varanda) || varanda.length) (['pizza', 'videogame', 'ovos', 'cha', 'tenis', 'ferramentas', 'chapeu', 'natal', 'geladeira', 'televisao'] as const).forEach((a, i) => { if (i === 0 || varanda.length > i * LOTES_POR_CAIXA || (i === 1 && varanda.length === LOTES_POR_CAIXA)) areas[a] = fatia(varanda, i); });
  const gente = lista(x.moradores), bancos = lista(x.esperando), daOficina = lista(x.oficina), soldado = (s: unknown) => ehObjeto(s) && s.origem === 'fabrica' && ehSoldado(s.quem);
  return {
    ...x, areas, aberta: 'encomenda', acomodar: true,
    moradores: gente.filter((m) => !ehSoldado(m)).map((m) => (ehObjeto(m) ? { ...m, greve: false, obra: null, desejo: semVentilador(m.desejo) } : m)),
    esperando: bancos.filter((m) => !ehSoldado(m)), oficina: daOficina.filter((s) => !soldado(s)),
    tropa: [...gente.filter(ehSoldado), ...bancos.filter(ehSoldado), ...daOficina.filter(soldado).map((s) => (s as Bruto).quem)],
    // ela não rouba na primeira visita depois da mudança
    snow: { espera: SNOW.primeira, visitas: 0, ultimas: [], cartas: 0, vez: 0 },
    cartas: lista(x.cartas).filter((k) => ehObjeto(k) && k.snow !== true),
  };
}
const semVentilador = (d: unknown): unknown => (ehObjeto(d) && ehObjeto(d.quer) && d.quer.utensilio === 'ventilador' ? null : d);
/** O soldado sai da casa, o ventilador vira lança-bolinhas, e o que a Snow tinha derrubado volta para o lugar. */
function arrumar(p: Bruto, x: Bruto): Bruto {
  const soldado = lista(x.moradores).some((m) => ehSoldado(m) && ehObjeto(m) && m.id === p.morador), u = lista(p.utensilios), comodos = ehObjeto(p.comodos) ? Object.fromEntries(Object.entries(p.comodos).map(([k, q]) => [k, ehObjeto(q) && q.snow === true ? { ...q, quebrou: null } : q])) : p.comodos;
  return { ...p, comodos, morador: soldado ? null : p.morador ?? null, utensilios: u.map((y, i) => (y === 'ventilador' ? (u.includes('lancaBolinhas') || u.indexOf(y) < i ? null : 'lancaBolinhas') : y)) };
}

/** O que já se gastou em cada construção, refeito pelo que está de pé. É daqui que sai o valor de venda. */
function refazerGasto(c: Cidade, x: Erguido): void {
  const { area, predio: p } = x, g = { sucata: 0, bolinhas: 0 }, comeco = { prefeitura: 1 }, soma = ({ quanto, moeda }: { quanto: number; moeda: 'sucata' | 'bolinhas' }) => { g[moeda] += quanto; };
  if (p.tipo === 'casa' && terraDeSucata(area)) { g.sucata += DE_SUCATA.barraco.preco; g.bolinhas += REFORMA; } else soma(precoDeConstruir(comeco, p.tipo, area, 'papelao'));
  for (let n = 2; n <= p.nivel; n++) if (p.tipo !== 'quartel') soma(precoDoNivel(comeco, area, { tipo: p.tipo, modelo: 'papelao' }, n));
  if (p.tipo === 'quartel') g.sucata += [0, 44, 107][Math.min(2, p.nivel - 1)];
  const hora = valorDaCasa(area, p) * CLASSES.imposto[moradorDe(c, p)?.classe ?? 2];
  for (const k of LISTA_DE_COMODOS) { const n = p.comodos[k].nivel; if (n > 1) g.sucata += CASA.nivel2.sucata; if (n > 2) { g.sucata += CASA.nivel3.sucata; g.bolinhas += Math.round(CASA.nivel3.horas * hora); } }
  p.gasto = g;
}
/** Termina a mudança: prefeitura no nível que explica a cidade, uma mineradora ligada, tropa no quartel com o escudo cheio, e a felicidade de cada um refeita sem greve nenhuma. */
export function acomodar(c: Cidade): void {
  for (const m of [...c.moradores, ...c.esperando]) { m.classe = classeInicial(m.tipo); m.greve = false; m.pazes = false; if (m.tipo === 'mecanico' && m.imposto === 0) m.imposto = 1; }
  const l = predios(c), alto = Math.max(1, ...l.filter((x) => x.predio.tipo === 'casa' || x.predio.tipo === 'barraco').map((x) => x.predio.nivel));
  c.prefeitura = Math.max(c.prefeitura, c.areas.pizza ? 2 : 1, alto > 6 ? 3 : alto > 3 ? 2 : 1);
  abrirDeGraca(c);
  for (const x of l) refazerGasto(c, x);
  const minas = l.filter((x) => x.predio.tipo === 'mineradora').sort((a, b) => b.predio.nivel - a.predio.nivel);
  for (const x of minas.slice(1)) x.predio.desligada = true;
  const quartel = achar(c, 'quartel')?.predio, avisos: string[] = [];
  if (quartel) {
    // os soldados que já faziam ronda ganham nome e ficam
    while (c.tropa.length < lugares(quartel.nivel)) alistar(c, criarBoneco(c, 'soldado'));
    c.escudo = c.relogio + escudoInteiro(c);
  }
  if (minas.length > 1) avisos.push(minas.length > 2 ? `Uma mineradora agora vale por três. As outras ${minas.length - 1} foram desligadas: venda pelo preço inteiro.` : 'Uma mineradora agora vale por três. A outra foi desligada: venda pelo preço inteiro.');
  const baixou: string[] = [];
  for (const x of moradias(c)) {
    const m = moradorDe(c, x.predio);
    if (!m) continue;
    if (m.imposto > 1 && alvo(c, x, m) < HUMOR.normal) { m.imposto = 1; baixou.push(m.nome); }
    m.humor = alvo(c, x, m);
  }
  // o palhaço feliz alegra a caixa inteira: a segunda conta já enxerga todo mundo como ficou
  for (const x of moradias(c)) { const m = moradorDe(c, x.predio); if (m) m.humor = alvo(c, x, m); }
  if (baixou.length) avisos.push(`O imposto de ${baixou.length > 3 ? `${baixou.length} moradores` : baixou.join(', ').replace(/, ([^,]*)$/, ' e $1')} voltou ao recomendado, para ninguém entrar em greve com a mudança.`);
  c.notas = [...NOVIDADES, ...avisos];
}
