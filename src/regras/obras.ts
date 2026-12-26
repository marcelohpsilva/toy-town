// Obras: levantar, melhorar, reformar, abrir as abas do papelão e a varanda, e o que cansa e quebra.
import { ABAS, AREAS, DE_SUCATA, PREFEITURA, PREFEITURA_PRONTA, QUEBRA, REFORMA, SEGUNDO, SEPARA, type AreaId, type PredioId } from './precos.ts';
import type { ModeloDeCasa } from './conteudo.ts';
import { abasAbertas, abriga, nivelMaximo, pagar, podePagar, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoNivel, precoDoRemendo, predios, quantos, receber, rendaDoNivel, terraDeSucata, type Boneco, type Cidade, type Erguido, type Preco, type Predio } from './cidade.ts';

const lotes = (area: AreaId): null[] => Array.from({ length: AREAS[area].lotes }, () => null);
/** Barraco, mineradora, torre e quartel ficam no papelão. Casa pronta, só na varanda. */
export const cabeAqui = (tipo: PredioId, area: AreaId): boolean => (tipo === 'casa') !== terraDeSucata(area);
export const noLimite = (c: Cidade, tipo: PredioId): boolean => tipo !== 'casa' && quantos(c, tipo) >= DE_SUCATA[tipo].limite;

export function construir(c: Cidade, area: AreaId, lote: number, tipo: PredioId, modelo: ModeloDeCasa = 'papelao'): Predio | null {
  const l = c.areas[area];
  if (!l || !(lote in l) || l[lote] || !cabeAqui(tipo, area) || noLimite(c, tipo) || !pagar(c, precoDeConstruir(tipo, area))) return null;
  const p: Predio = (l[lote] = { tipo, modelo, nivel: 1, morador: null, guardado: 0, uso: 0, quebrado: false });
  if (tipo === 'barraco' || tipo === 'casa') { const b = c.esperando.shift(); if (b) mudar(c, b, p, area); }
  // a torre já nasce com um monte na mira, para mostrar logo a que veio
  if (tipo === 'torre') c.quintal.avista = 3 * SEGUNDO;
  if (tipo === 'quartel') c.ronda = 0;
  return p;
}
/** Muda o brinquedo para a moradia e paga a primeira hora de aluguel na chegada. */
export function mudar(c: Cidade, b: Boneco, p: Predio, area: AreaId): void {
  c.moradores.push({ ...b, consertado: c.relogio });
  p.morador = b.id;
  p.guardado += rendaDoNivel(area, p.nivel, p.tipo);
}

/** Preço do próximo nível, ou null quando a construção já chegou no máximo. */
export const precoDaMelhoria = (c: Cidade, area: AreaId, p: Predio): Preco | null => (p.nivel >= nivelMaximo(c, p.tipo) ? null : precoDoNivel(p.tipo, area, p.nivel + 1));
export function melhorar(c: Cidade, area: AreaId, lote: number): boolean {
  const p = c.areas[area]?.[lote], preco = p && !p.quebrado ? precoDaMelhoria(c, area, p) : null;
  if (!p || !preco || !pagar(c, preco)) return false;
  p.nivel++;
  return true;
}
/** Reforma: o barraco vira casa, no mesmo lote e com o mesmo morador. Deixa de ser de sucata e pode passar do nível 3. */
export function reformar(c: Cidade, area: AreaId, lote: number, modelo: ModeloDeCasa): boolean {
  const p = c.areas[area]?.[lote];
  if (p?.tipo !== 'barraco' || !pagar(c, { quanto: REFORMA, moeda: 'bolinhas' })) return false;
  Object.assign(p, { tipo: 'casa', modelo, uso: 0, quebrado: false } satisfies Partial<Predio>);
  return true;
}

/** Tira da sucata da mineradora a parte que vira plástico e metal e devolve o que continua sucata. */
export function separar(c: Cidade, quanto: number, parte = SEPARA): number {
  if (c.prefeitura < parte.desde) return quanto;
  const plastico = Math.floor(quanto * parte.plastico), metal = Math.floor(quanto * parte.metal);
  c.recursos.plastico += plastico; c.recursos.metal += metal;
  return quanto - plastico - metal;
}
/** Leva o que espera na construção: bolinhas da porta ou sucata da caçamba. O pedaço que sobra continua lá. */
export function recolher(c: Cidade, area: AreaId, lote: number): Preco | null {
  const p = c.areas[area]?.[lote], n = p ? Math.floor(p.guardado + 1e-6) : 0;
  if (!p || n < 1) return null;
  p.guardado = Math.max(0, p.guardado - n);
  return abriga(p) ? { quanto: receber(c, 'bolinhas', n), moeda: 'bolinhas' } : { quanto: receber(c, 'sucata', separar(c, n)), moeda: 'sucata' };
}

// ---------- terreno novo ----------
export const caixaCheia = (c: Cidade): boolean => c.areas.caixa!.every(Boolean);
/** As abas só se abrem depois que a caixa enche. Dali em diante, a ordem é do jogador. */
export const podeAbrirAba = (c: Cidade, area: AreaId): boolean => (ABAS as readonly AreaId[]).includes(area) && !c.areas[area] && (abasAbertas(c) > 0 || caixaCheia(c));
export function abrirAba(c: Cidade, area: AreaId): boolean {
  const preco = precoDaAba(c);
  if (!preco || !podeAbrirAba(c, area) || !pagar(c, preco)) return false;
  c.areas[area] = lotes(area);
  return true;
}
/** O próximo nível da prefeitura já tem onde morar, ou ainda está em obras? */
export const prefeituraPronta = (c: Cidade): boolean => c.prefeitura < PREFEITURA_PRONTA;
export function subirPrefeitura(c: Cidade): AreaId | null {
  const alvo = PREFEITURA[c.prefeitura], preco = precoDaPrefeitura(c.prefeitura + 1);
  if (!alvo?.abre || !preco || !prefeituraPronta(c) || !podePagar(c, preco)) return null;
  pagar(c, preco);
  c.prefeitura++;
  c.areas[alvo.abre] = lotes(alvo.abre);
  return alvo.abre;
}

// ---------- cansar e quebrar ----------
const durabilidade = (p: Predio): number => QUEBRA.dura * (p.tipo === 'casa' ? QUEBRA.forte : 1);
/** Quem quebra em seguida, e daqui a quanto tempo. O mais cansado vai primeiro, um de cada vez, com um respiro no meio. */
export function proximaQuebra(c: Cidade): { quando: number; quem: Erguido | null } {
  const todos = predios(c), inteiros = todos.filter((x) => !x.predio.quebrado), falta = (x: Erguido) => durabilidade(x.predio) - x.predio.uso;
  if (!inteiros.length || todos.length - inteiros.length >= QUEBRA.juntas) return { quando: Infinity, quem: null };
  const quem = inteiros.reduce((a, b) => (falta(b) < falta(a) ? b : a));
  return { quando: Math.max(0, c.respiro, falta(quem)), quem };
}
export function cansar(c: Cidade, tempo: number): void {
  for (const { predio } of predios(c)) if (!predio.quebrado) predio.uso += tempo;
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
