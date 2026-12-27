// Obras: levantar, melhorar, reformar, trocar de modelo, abrir caixas, e o que cansa e quebra.
import { AREAS, DE_SUCATA, FORNO, LOTES_POR_CAIXA, MODELOS, QUEBRA, SEGUNDO, SO_BOLINHAS, VAGAS_DE_UTENSILIO, type AreaId, type PredioId } from './precos.ts';
import type { ModeloDeCasa } from './conteudo/index.ts';
import { abriga, cheia, comodosNovos, moedaDe, moradorDe, nivelMaximo, pagar, precoDaCasa, precoDeConstruir, precoDoNivel, precoDoRemendo, predios, quantos, receber, terraDeSucata, valorDoModelo, type Cidade, type Erguido, type Preco, type Predio } from './cidade.ts';
import { cabeNaClasse } from './classes.ts';
import { abrirDeGraca } from './prefeitura.ts';

export const loteNovo = (): null[] => Array.from({ length: LOTES_POR_CAIXA }, () => null);
/** Barraco, mineradora, torre e quartel ficam nas caixas do começo. Casa pronta, só da varanda em diante. */
export const cabeAqui = (tipo: PredioId, area: AreaId): boolean => (tipo === 'casa') !== terraDeSucata(area);
export const noLimite = (c: Cidade, tipo: PredioId): boolean => tipo !== 'casa' && quantos(c, tipo) >= DE_SUCATA[tipo].limite;
export const modeloLiberado = (c: Cidade, m: ModeloDeCasa): boolean => c.prefeitura >= MODELOS[m].desde;
const anotar = (p: Predio, x: Preco): void => { p.gasto[x.moeda] += x.quanto; };

export function predioNovo(tipo: PredioId, modelo: ModeloDeCasa = 'papelao'): Predio { return { tipo, modelo, nivel: 1, morador: null, guardado: 0, uso: 0, quebrado: false, comodos: comodosNovos(), utensilios: Array.from({ length: VAGAS_DE_UTENSILIO }, () => null), abalo: null, gasto: { sucata: 0, bolinhas: 0 } }; }
export function construir(c: Cidade, area: AreaId, lote: number, tipo: PredioId, modelo: ModeloDeCasa = 'papelao'): Predio | null {
  const l = c.areas[area], preco = precoDeConstruir(c, tipo, area, modelo);
  if (!l || !(lote in l) || l[lote] || !cabeAqui(tipo, area) || noLimite(c, tipo) || !modeloLiberado(c, modelo) || !pagar(c, preco)) return null;
  const p = (l[lote] = predioNovo(tipo, modelo));
  anotar(p, preco);
  // a torre já nasce com um monte na mira, para mostrar logo a que veio
  if (tipo === 'torre') c.quintal.avista = 3 * SEGUNDO;
  if (tipo === 'quartel') c.ronda = 0;
  // a caixa encheu: a irmã dela abre de graça
  abrirDeGraca(c);
  return p;
}
/** Nada sobe de nível sem um mecânico de blocos morando na cidade. */
export const temMecanico = (c: Cidade): boolean => c.moradores.some((m) => m.tipo === 'mecanico');
/** Preço do próximo nível, ou null quando a construção já chegou no máximo. */
export const precoDaMelhoria = (c: Cidade, area: AreaId, p: Predio): Preco | null => (p.desligada || p.nivel >= nivelMaximo(c, p.tipo) ? null : precoDoNivel(c, area, p, p.nivel + 1));
export function melhorar(c: Cidade, area: AreaId, lote: number): boolean {
  const p = c.areas[area]?.[lote], preco = p && !p.quebrado && temMecanico(c) ? precoDaMelhoria(c, area, p) : null;
  if (!p || !preco || !pagar(c, preco)) return false;
  p.nivel++; anotar(p, preco);
  return true;
}
/** Quanto custa virar este modelo: a reforma do barraco, ou só a diferença entre uma casa pronta e outra. Trocar por uma mais barata é de graça, e não devolve nada. */
export const precoDoModelo = (area: AreaId, p: Predio, modelo: ModeloDeCasa): Preco => ({ quanto: p.tipo === 'barraco' ? precoDaCasa(area, modelo) : Math.max(0, valorDoModelo(area, modelo, p.nivel) - valorDoModelo(area, p.modelo, p.nivel)), moeda: 'bolinhas' });
/** Por que a casa não pode virar este modelo, ou null. */
export function naoVira(c: Cidade, p: Predio, modelo: ModeloDeCasa): 'mesmo' | 'prefeitura' | 'classe' | null {
  const m = moradorDe(c, p);
  return p.tipo === 'casa' && p.modelo === modelo ? 'mesmo' : !modeloLiberado(c, modelo) ? 'prefeitura' : m && !cabeNaClasse(m.classe, modelo) && MODELOS[modelo].preco > (p.tipo === 'casa' ? MODELOS[p.modelo].preco : 0) ? 'classe' : null;
}
/** Reforma e troca de modelo: no mesmo lote, com o mesmo morador, o mesmo nível e as mesmas melhorias. O barraco deixa de ser de sucata e pode passar do nível 3. */
export function reformar(c: Cidade, area: AreaId, lote: number, modelo: ModeloDeCasa): boolean {
  const p = c.areas[area]?.[lote];
  if (!p || !abriga(p) || naoVira(c, p, modelo)) return false;
  const preco = precoDoModelo(area, p, modelo);
  if (!pagar(c, preco)) return false;
  anotar(p, preco); Object.assign(p, { tipo: 'casa', modelo, uso: 0, quebrado: false } satisfies Partial<Predio>);
  return true;
}

/** Leva o que espera na construção: bolinhas da porta e do forno, ou sucata da caçamba. O pedaço que sobra continua lá. */
export function recolher(c: Cidade, area: AreaId, lote: number): Preco | null {
  const p = c.areas[area]?.[lote], n = p ? Math.floor(p.guardado + 1e-6) : 0;
  if (!p || n < 1) return null;
  p.guardado = Math.max(0, p.guardado - n);
  const moeda = moedaDe(p);
  return { quanto: receber(c, moeda, n), moeda };
}
/** A alavanca da mineradora: guardar sucata ou derreter vidro. O que já estava na caçamba é entregue antes. */
export const temForno = (c: Cidade): boolean => c.prefeitura >= FORNO.desde;
export function virarAlavanca(c: Cidade, area: AreaId, lote: number): boolean {
  const p = c.areas[area]?.[lote];
  if (p?.tipo !== 'mineradora' || p.desligada || (!p.forno && !temForno(c))) return false;
  recolher(c, area, lote); p.guardado = 0;
  if (p.forno) delete p.forno; else p.forno = true;
  return true;
}

// ---------- terreno novo ----------
/** As caixas do começo se compram com sucata, na ordem: cada uma pede a anterior aberta, e a primeira compra pede a Encomenda cheia. */
export const caixaCheia = (c: Cidade): boolean => cheia(c, 'encomenda');
export const caixasAVenda = (c: Cidade): AreaId[] => (Object.keys(AREAS) as AreaId[]).filter((a) => AREAS[a].abre !== null && !c.areas[a]);
export const proximaCaixa = (c: Cidade): AreaId | null => caixasAVenda(c)[0] ?? null;
export const precoDaCaixa = (c: Cidade, area: AreaId): Preco | null => { const n = AREAS[area].abre; return n === null || c.areas[area] ? null : { quanto: n, moeda: c.prefeitura >= SO_BOLINHAS ? 'bolinhas' : 'sucata' }; };
export const podeAbrirCaixa = (c: Cidade, area: AreaId): boolean => proximaCaixa(c) === area && (area !== 'sapato' || caixaCheia(c) || c.prefeitura > 1);
export function abrirCaixa(c: Cidade, area: AreaId): boolean {
  const preco = precoDaCaixa(c, area);
  if (!preco || !podeAbrirCaixa(c, area) || !pagar(c, preco)) return false;
  c.areas[area] = loteNovo();
  return true;
}

// ---------- cansar e quebrar ----------
const durabilidade = (p: Predio): number => QUEBRA.dura * (p.tipo === 'casa' ? QUEBRA.forte : 1);
/** Quem quebra em seguida, e daqui a quanto tempo. O mais cansado vai primeiro, um de cada vez, com um respiro no meio. */
export function proximaQuebra(c: Cidade): { quando: number; quem: Erguido | null } {
  const todos = predios(c).filter((x) => !abriga(x.predio) && !x.predio.desligada), inteiros = todos.filter((x) => !x.predio.quebrado), falta = (x: Erguido) => durabilidade(x.predio) - x.predio.uso;
  if (!inteiros.length || todos.length - inteiros.length >= QUEBRA.juntas) return { quando: Infinity, quem: null };
  const quem = inteiros.reduce((a, b) => (falta(b) < falta(a) ? b : a));
  return { quando: Math.max(0, c.respiro, falta(quem)), quem };
}
export function cansar(c: Cidade, tempo: number): void {
  for (const { predio } of predios(c)) if (!predio.quebrado && !abriga(predio) && !predio.desligada) predio.uso += tempo;
  c.respiro = Math.max(0, c.respiro - tempo);
}
export function quebrar(c: Cidade, x: Erguido): void { x.predio.quebrado = true; c.respiro = QUEBRA.respiro; }
/** Conserta a construção. As marteladas são do jogador; aqui só entra a conta. */
export function remendar(c: Cidade, area: AreaId, lote: number): boolean {
  const p = c.areas[area]?.[lote];
  if (!p?.quebrado || !pagar(c, precoDoRemendo(p))) return false;
  p.quebrado = false; p.uso = 0;
  // consertou uma, a próxima espera: ninguém merece ver outra cair no mesmo instante
  c.respiro = QUEBRA.respiro;
  return true;
}
export const quebrados = (c: Cidade): Erguido[] => predios(c).filter((x) => x.predio.quebrado);
