// A cidade: o que ela guarda e as contas que saem disso. Nada aqui muda a cidade nem sabe desenhar.
// Quem muda: `tempo.ts` (o relógio), `obras.ts` (construir, melhorar, quebrar), `quintal.ts` (sucata, torre e soldados) e `oficina.ts` (brinquedos).
import { ABAS, AREAS, BARRACO, DE_SUCATA, FAIXAS, MINERADORA, NIVEL, PREFEITURA, QUEBRA, RENDA, type AreaId, type DeSucata, type Moeda, type PredioId } from './precos.ts';
import type { Enfeite, Estrago, FerramentaId, ModeloDeCasa, Raridade, Tipo } from './conteudo.ts';

/** Um brinquedo com nome próprio. `cores` guarda só os pedaços pintados. */
export interface Boneco { id: number; tipo: Tipo; nome: string; mania: number; tom: number; cores: Partial<Record<string, string>>; enfeite: Enfeite; raridade: Raridade }
/** `consertado` é a hora da cidade em que ele passou pela oficina. */
export interface Morador extends Boneco { consertado: number }
/** Uma construção. `guardado` espera um toque: bolinhas na porta da moradia, sucata na caçamba da mineradora. `uso` é o tempo desde a obra ou o último conserto. */
export interface Predio { tipo: PredioId; modelo: ModeloDeCasa; nivel: number; morador: number | null; guardado: number; uso: number; quebrado: boolean }
/** Um conserto esperando na oficina. `feitos` lembra o que já ficou pronto, para dar para parar no meio. */
export interface Servico { id: number; origem: 'monte' | 'morador' | 'maquina'; quem: Boneco; estragos: Estrago[]; feitos: Estrago[] }
/** `corda` é o tempo de mola que falta; `rumo`, quanto do próximo punhado ele já juntou, de 0 a 1; `gasto`, a corda usada desde o último reparo. */
export interface Maquina { quem: Boneco; pronta: boolean; corda: number; rumo: number; gasto: number }
/** Sucata no chão do quintal. Os ocultos só aparecem para quem tem torre. `lugar` é um ponto da planta. */
export interface Montinho { id: number; lugar: number; vale: number; oculto: boolean }

export interface Cidade {
  id: string; nome: string;
  /** Hora do aparelho em que a cidade foi vista pela última vez. É a única data de verdade: o resto são durações, por isso guardar na prateleira para o tempo. */
  visto: number;
  /** Milissegundos que a cidade já viveu. */
  relogio: number;
  /** O que o jogador tem na mão e tudo o que já juntou. Sucata e bolinhas nunca se trocam. */
  sucata: number; catada: number; bolinhas: number; ganhas: number;
  sorte: number; proximo: number;
  areas: Partial<Record<AreaId, (Predio | null)[]>>;
  moradores: Morador[];
  /** Consertados que esperam uma casa. */
  esperando: Boneco[];
  oficina: Servico[];
  monte: { punhados: number; cavados: number; seco: number };
  maquina: Maquina | null;
  /** `peca` é o tempo até a próxima peça cair no quintal; `avista`, até a torre achar outro monte escondido. */
  quintal: { montinhos: Montinho[]; peca: number; avista: number };
  /** Relógio dos soldados. Só anda com o jogo aberto. */
  ronda: number;
  /** Tempo que falta para outra construção poder quebrar. */
  respiro: number;
  ferramentas: FerramentaId[];
  /** Estragos que o jogador já consertou alguma vez, e quantos consertos fez. */
  sabe: Estrago[]; consertos: number;
  enguico: number;
  snow: { espera: number; restam: number };
  /** O que já foi mostrado: primeiras vezes, avisos e metas batidas. */
  marcos: string[];
  foto: string;
  prefeitura: number;
  // Lugares reservados para as próximas etapas. Ficam vazios até lá.
  recursos: { plastico: number; metal: number; pano: number; pilha: number };
  energia: { paineis: number; baterias: number };
  profissoes: unknown[]; vizinhos: unknown[]; amigos: unknown[]; exercito: unknown[]; investimentos: unknown[]; emprestimos: unknown[]; catastrofes: unknown[];
}

/** Sorteio que mora na cidade: fechar e abrir o jogo não muda o que ia sair do monte. */
export function sortear(c: Cidade): number { c.sorte = (c.sorte * 16807) % 2147483647; return (c.sorte - 1) / 2147483646; }
export const escolher = <T,>(c: Cidade, l: readonly T[]): T => l[Math.floor(sortear(c) * l.length)];

// ---------- o que está de pé ----------
export interface Endereco { area: AreaId; lote: number }
export interface Erguido extends Endereco { predio: Predio }
/** Todas as construções, com a área e o lote de cada uma. */
export function predios(c: Cidade): Erguido[] {
  return (Object.keys(c.areas) as AreaId[]).flatMap((area) => c.areas[area]!.flatMap((predio, lote) => (predio ? [{ area, lote, predio }] : [])));
}
export const abriga = (p: Predio): boolean => p.tipo === 'barraco' || p.tipo === 'casa';
export const moradias = (c: Cidade): Erguido[] => predios(c).filter((x) => abriga(x.predio));
export const achar = (c: Cidade, tipo: PredioId): Erguido | undefined => predios(c).find((x) => x.predio.tipo === tipo);
export const quantos = (c: Cidade, tipo: PredioId): number => predios(c).filter((x) => x.predio.tipo === tipo).length;
/** Lotes sem nada em cima, na ordem em que as áreas abriram. */
export const lotesLivres = (c: Cidade): Endereco[] => (Object.keys(c.areas) as AreaId[]).flatMap((area) => c.areas[area]!.flatMap((p, lote) => (p ? [] : [{ area, lote }])));
/** Casa de verdade só nasce da varanda em diante; antes dela, tudo é de sucata. */
export const terraDeSucata = (area: AreaId): boolean => area === 'caixa' || (ABAS as readonly AreaId[]).includes(area);
export const abasAbertas = (c: Cidade): number => ABAS.filter((a) => c.areas[a]).length;
export const moradorDe = (c: Cidade, p: Predio | null | undefined): Morador | undefined => (p?.morador == null ? undefined : c.moradores.find((m) => m.id === p.morador));

// ---------- preços ----------
export interface Preco { quanto: number; moeda: Moeda }
export const podePagar = (c: Cidade, p: Preco): boolean => c[p.moeda] >= p.quanto;
const base = (tipo: PredioId, area: AreaId): number => (tipo === 'casa' ? AREAS[area].preco : DE_SUCATA[tipo].preco);
export const precoDeConstruir = (tipo: PredioId, area: AreaId): Preco => ({ quanto: base(tipo, area), moeda: tipo === 'casa' ? 'bolinhas' : 'sucata' });
/** Preço para chegar a este nível, vindo do anterior. */
export const precoDoNivel = (tipo: PredioId, area: AreaId, nivel: number): Preco => ({ quanto: Math.round(base(tipo, area) * NIVEL.encarece ** (nivel - 1)), moeda: nivel <= NIVEL.sucata ? 'sucata' : 'bolinhas' });
/** O que é de sucata para no nível 3. O resto segue a prefeitura. */
export const nivelMaximo = (c: Cidade, tipo: PredioId): number => Math.min(tipo === 'casa' ? Infinity : NIVEL.sucata, PREFEITURA[Math.min(c.prefeitura, PREFEITURA.length) - 1].maximo);
/** Quanto custa a próxima aba do papelão, ou null quando as três já abriram. */
export const precoDaAba = (c: Cidade): Preco | null => { const n = abasAbertas(c); return n < FAIXAS.length ? { quanto: FAIXAS[n], moeda: 'sucata' } : null; };
export const precoDaPrefeitura = (nivel: number): Preco | null => { const p = PREFEITURA[nivel - 1]; return p ? { quanto: p.preco, moeda: p.moeda } : null; };
export const precoDoRemendo = (p: Predio): Preco => ({ quanto: QUEBRA.preco * p.nivel * (p.tipo === 'casa' ? QUEBRA.forte : 1), moeda: 'sucata' });
export const marteladas = (p: Predio): number => QUEBRA.marteladas * (p.tipo === 'casa' ? QUEBRA.forte : 1);

// ---------- o que cada coisa rende ----------
const porNivel = (nivel: number): number => nivel * NIVEL.rende ** (nivel - 1);
/** Valor de uma tabela que tem um número por nível. Passou do fim, vale o último. */
export const doNivel = (tabela: readonly number[], nivel: number): number => tabela[Math.min(nivel, tabela.length) - 1];
/** Quebrada, a construção trabalha pela metade. */
export const forca = (p: Predio): number => (p.quebrado ? QUEBRA.rende : 1);
export const rendaDoNivel = (area: AreaId, nivel: number, tipo: PredioId = 'casa'): number => (tipo === 'barraco' ? BARRACO.renda : AREAS[area].renda) * porNivel(nivel);
/** Parte da renda que sobra depois da manutenção. */
const liquido = (c: Cidade, n: number): number => (c.prefeitura >= RENDA.manutencaoDesde ? Math.max(0, 1 - RENDA.manutencao * n) : 1);
export function rendaDoPredio(c: Cidade, area: AreaId, p: Predio, n = predios(c).length): number { return !abriga(p) || p.morador === null ? 0 : rendaDoNivel(area, p.nivel, p.tipo) * forca(p) * liquido(c, n); }
/** Bolinhas por hora com o jogo aberto. */
export function rendaPorHora(c: Cidade): number { const l = predios(c); return l.reduce((s, { area, predio }) => s + rendaDoPredio(c, area, predio, l.length), 0); }
/** Sucata por hora de uma mineradora, e quanto cabe na caçamba dela. */
export const escavaPorHora = (nivel: number, aberto: boolean): number => (aberto ? MINERADORA.aberto : MINERADORA.fechado) * porNivel(nivel);
export const cacamba = (nivel: number): number => Math.round(escavaPorHora(nivel, false) * MINERADORA.horas);
/** O que espera um toque: bolinhas nas portas ou sucata nas caçambas. */
export const guardado = (c: Cidade, moeda: Moeda): number => predios(c).reduce((s, { predio }) => s + ((moeda === 'bolinhas') === abriga(predio) ? Math.floor(predio.guardado + 1e-6) : 0), 0);

export const receber = (c: Cidade, moeda: Moeda, n: number): number => { c[moeda] += n; c[moeda === 'sucata' ? 'catada' : 'ganhas'] += n; return n; };
export const pagar = (c: Cidade, p: Preco): boolean => { if (!podePagar(c, p)) return false; c[p.moeda] -= p.quanto; return true; };

export function marcar(c: Cidade, m: string): boolean { if (c.marcos.includes(m)) return false; c.marcos.push(m); return true; }
/** Cidade que ganhou nome e mais nada. É quando o tutorial aparece sozinho: quem já mexeu só vê se pedir. */
export const semComeco = (c: Cidade): boolean => !c.marcos.includes('tutorial') && !c.monte.cavados && !c.catada;
export type { DeSucata };
