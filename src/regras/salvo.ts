// O progresso salvo: formato com número de versão, até três cidades, álbum único e cópia de segurança.
// Regra de ouro: uma atualização nunca apaga uma cidade. O que não der para ler fica guardado como estava.
import { AREAS, CONSERTO, CORDA, DE_SUCATA, FERRAMENTAS, MINUTO, MONTE, QUEBRA, QUINTAL, SNOW, TORRE, type AreaId, type PredioId } from './precos.ts';
import { BRINQUEDOS, CASAS, ENFEITES, ESTRAGOS, RARIDADES, type Enfeite, type Estrago, type FerramentaId, type ModeloDeCasa, type Raridade, type Tipo } from './conteudo.ts';
import type { Boneco, Cidade, Montinho, Predio, Servico } from './cidade.ts';
import { novaCidade } from './nova.ts';

export const VERSAO = 2, CIDADES_AO_TODO = 3;
export interface Album { moradores: string[]; animacoes: string[]; raros: string[]; vizinhos: string[]; facanhas: string[] }
/** `apagadas` lembra as cidades que o jogador apagou de propósito, para nenhuma cópia antiga trazer de volta sozinha. */
export interface Salvo { versao: number; quando: number; emJogo: string | null; cidades: Cidade[]; apagadas: string[]; album: Album }

export const novoSalvo = (): Salvo => ({ versao: VERSAO, quando: 0, emJogo: null, cidades: [], apagadas: [], album: { moradores: [], animacoes: [], raros: [], vizinhos: [], facanhas: [] } });

/** Cada mudança de formato ganha aqui um passo: da versão N para a N + 1. Nenhum passo antigo é apagado. */
export const PASSOS: Record<number, (antigo: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 para 2: chegou a sucata. As casas compradas com bolinhas continuam casas, e a cidade ganha um punhado de sucata para começar.
  1: (s) => ({ ...s, cidades: lista(s.cidades).map((x) => {
    if (!ehObjeto(x)) return x;
    const areas = ehObjeto(x.areas) ? Object.fromEntries(Object.entries(x.areas).map(([a, l]) => [a, Array.isArray(l) ? l.map((p: unknown) => (ehObjeto(p) ? { ...p, tipo: 'casa' } : p)) : l])) : x.areas;
    const maquina = ehObjeto(x.maquina) ? { ...x.maquina, rumo: numero(x.maquina.rumo, 0) / (20 * MINUTO) } : x.maquina;
    return { ...x, areas, maquina, sucata: HERANCA, catada: HERANCA };
  }) }),
};
/** Sucata que uma cidade da versão 1 recebe: paga uma aba e as primeiras construções nela. */
export const HERANCA = 60;

export type Leitura = { ok: true; salvo: Salvo; atualizado: boolean } | { ok: false; motivo: 'ilegivel' | 'do futuro' };
/** Lê o que veio do aparelho ou de um arquivo. Nunca inventa uma cidade vazia no lugar de uma que não entendeu. */
export function lerSalvo(bruto: unknown): Leitura {
  let s: unknown = bruto;
  if (typeof s === 'string') { try { s = JSON.parse(s); } catch { return { ok: false, motivo: 'ilegivel' }; } }
  if (!ehObjeto(s) || !Number.isInteger(s.versao) || !Array.isArray(s.cidades)) return { ok: false, motivo: 'ilegivel' };
  let o: Record<string, unknown> = s, v = s.versao as number;
  if (v > VERSAO || v < 1) return { ok: false, motivo: v > VERSAO ? 'do futuro' : 'ilegivel' };
  const atualizado = v < VERSAO;
  for (; v < VERSAO; v++) { const passo = PASSOS[v]; if (!passo) return { ok: false, motivo: 'ilegivel' }; o = passo(o); }
  const cidades = (o.cidades as unknown[]).slice(0, CIDADES_AO_TODO).map(lerCidade);
  // uma cidade estragada não pode sumir em silêncio
  if (cidades.some((c) => !c)) return { ok: false, motivo: 'ilegivel' };
  const boas = cidades as Cidade[], emJogo = typeof o.emJogo === 'string' && boas.some((c) => c.id === o.emJogo) ? o.emJogo : null, a = ehObjeto(o.album) ? o.album : {};
  return { ok: true, atualizado, salvo: { versao: VERSAO, quando: numero(o.quando, 0), emJogo, cidades: boas, apagadas: textos(o.apagadas), album: { moradores: textos(a.moradores), animacoes: textos(a.animacoes), raros: textos(a.raros), vizinhos: textos(a.vizinhos), facanhas: textos(a.facanhas) } } };
}

// ---------- conferência campo a campo ----------
const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const numero = (x: unknown, padrao: number, min = 0, max = 1e15): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : padrao);
const inteiro = (x: unknown, padrao: number, min = 0, max = 1e15): number => Math.floor(numero(x, padrao, min, max));
const texto = (x: unknown, padrao: string, max = 40): string => (typeof x === 'string' ? x.slice(0, max) : padrao);
const textos = (x: unknown): string[] => (Array.isArray(x) ? x.filter((t): t is string => typeof t === 'string').slice(0, 500).map((t) => t.slice(0, 60)) : []);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const um = <T extends string>(x: unknown, de: Record<T, unknown> | readonly T[], padrao: T): T => (typeof x === 'string' && (Array.isArray(de) ? de.includes(x as T) : Object.hasOwn(de, x)) ? (x as T) : padrao);
const varios = <T extends string>(x: unknown, de: Record<T, unknown>): T[] => [...new Set(lista(x).filter((t): t is T => typeof t === 'string' && Object.hasOwn(de, t)))];

function lerBoneco(x: unknown): Boneco | null {
  if (!ehObjeto(x) || typeof x.tipo !== 'string' || !Object.hasOwn(BRINQUEDOS, x.tipo)) return null;
  const tipo = x.tipo as Tipo, B = BRINQUEDOS[tipo], cores: Boneco['cores'] = {};
  if (ehObjeto(x.cores)) for (const p of B.pedacos) { const c = x.cores[p]; if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) cores[p] = c; }
  return { id: inteiro(x.id, 0), tipo, nome: texto(x.nome, B.nomes[0], 16), mania: inteiro(x.mania, 0) % B.manias.length, tom: numero(x.tom, 0, -12, 12), cores, enfeite: um<Enfeite>(x.enfeite, ENFEITES, 'nenhum'), raridade: um<Raridade>(x.raridade, RARIDADES, 'feira') };
}
function lerServico(x: unknown): Servico | null {
  if (!ehObjeto(x)) return null;
  const quem = lerBoneco(x.quem);
  if (!quem) return null;
  // cada brinquedo só quebra do jeito dele. Um defeito que ele não pode ter vira o primeiro da lista, para o brinquedo não se perder
  const pode = BRINQUEDOS[quem.tipo].estragos, bons = varios<Estrago>(x.estragos, ESTRAGOS).filter((e) => pode.includes(e));
  return { id: inteiro(x.id, 0), origem: um(x.origem, ['monte', 'morador', 'maquina'] as const, 'monte'), quem, estragos: bons.length ? bons : [pode[0]], feitos: varios<Estrago>(x.feitos, ESTRAGOS) };
}
export function lerCidade(x: unknown): Cidade | null {
  if (!ehObjeto(x) || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || !ehObjeto(x.areas) || !Array.isArray(x.moradores)) return null;
  const c = novaCidade(x.id, texto(x.nome, 'Cidade', 24), numero(x.visto, 0)), v = <T,>(l: unknown, f: (y: unknown) => T | null): T[] => lista(l).map(f).filter((y): y is T => y !== null);
  c.relogio = numero(x.relogio, 0); c.bolinhas = inteiro(x.bolinhas, 0); c.ganhas = inteiro(x.ganhas, c.bolinhas); c.sorte = inteiro(x.sorte, c.sorte, 1, 2147483646); c.proximo = inteiro(x.proximo, 1, 1);
  c.moradores = v(x.moradores, (y) => { const b = lerBoneco(y); return b ? { ...b, consertado: numero((y as Record<string, unknown>).consertado, 0) } : null; });
  c.sucata = inteiro(x.sucata, 0); c.catada = inteiro(x.catada, c.sucata);
  const predio = (y: unknown): Predio | null => {
    if (!ehObjeto(y)) return null;
    const tipo = um<PredioId>(y.tipo, { ...DE_SUCATA, casa: 0 }, 'casa'), m = (tipo === 'casa' || tipo === 'barraco') && typeof y.morador === 'number' && c.moradores.some((b) => b.id === y.morador) ? y.morador : null;
    return { tipo, modelo: um<ModeloDeCasa>(y.modelo, CASAS, 'papelao'), nivel: inteiro(y.nivel, 1, 1, 99), morador: m, guardado: numero(y.guardado, 0), uso: numero(y.uso, 0), quebrado: y.quebrado === true };
  };
  for (const a of Object.keys(AREAS) as AreaId[]) { const l = x.areas[a]; if (Array.isArray(l)) c.areas[a] = Array.from({ length: AREAS[a].lotes }, (_, i) => predio(l[i])); }
  c.esperando = v(x.esperando, lerBoneco); c.oficina = v(x.oficina, lerServico).slice(0, CONSERTO.fila + 3);
  if (ehObjeto(x.monte)) c.monte = { punhados: inteiro(x.monte.punhados, 0, 0, MONTE.cabe), cavados: inteiro(x.monte.cavados, 0), seco: inteiro(x.monte.seco, 0) };
  if (ehObjeto(x.maquina)) { const quem = lerBoneco(x.maquina.quem); if (quem) c.maquina = { quem, pronta: x.maquina.pronta === true, corda: numero(x.maquina.corda, 0, 0, CORDA.cheia), rumo: numero(x.maquina.rumo, 0, 0, 1), gasto: numero(x.maquina.gasto, 0) }; }
  if (ehObjeto(x.quintal)) {
    const l = v(x.quintal.montinhos, (y): Montinho | null => (ehObjeto(y) ? { id: inteiro(y.id, 0), lugar: inteiro(y.lugar, 0, 0, (y.oculto === true ? TORRE : QUINTAL).lugares - 1), vale: inteiro(y.vale, 1, 1, 99), oculto: y.oculto === true } : null));
    c.quintal = { montinhos: l.slice(0, QUINTAL.montinhos + TORRE.cabem), peca: numero(x.quintal.peca, QUINTAL.peca, 0, QUINTAL.peca), avista: numero(x.quintal.avista, TORRE.acada[0], 0, TORRE.acada[0]) };
  }
  c.ronda = numero(x.ronda, 0); c.respiro = numero(x.respiro, QUEBRA.respiro, 0, QUEBRA.respiro);
  c.ferramentas = [...new Set([...c.ferramentas, ...varios<FerramentaId>(x.ferramentas, FERRAMENTAS)])];
  c.sabe = varios<Estrago>(x.sabe, ESTRAGOS); c.consertos = inteiro(x.consertos, 0); c.enguico = numero(x.enguico, CONSERTO.enguico);
  if (ehObjeto(x.snow)) c.snow = { espera: numero(x.snow.espera, 0, 0, SNOW.espera), restam: inteiro(x.snow.restam, 0, 0, SNOW.porVisita) };
  c.marcos = textos(x.marcos); c.foto = typeof x.foto === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.foto) && x.foto.length < 120000 ? x.foto : '';
  c.prefeitura = inteiro(x.prefeitura, 1, 1, 99);
  if (ehObjeto(x.recursos)) for (const r of ['plastico', 'metal', 'pano', 'pilha'] as const) c.recursos[r] = numero(x.recursos[r], 0);
  if (ehObjeto(x.energia)) c.energia = { paineis: inteiro(x.energia.paineis, 0), baterias: inteiro(x.energia.baterias, 0) };
  for (const r of ['profissoes', 'vizinhos', 'amigos', 'exercito', 'investimentos', 'emprestimos', 'catastrofes'] as const) c[r] = lista(x[r]);
  return c;
}

// ---------- prateleira ----------
export const emJogo = (s: Salvo): Cidade | null => s.cidades.find((c) => c.id === s.emJogo) ?? null;
export const naPrateleira = (s: Salvo): Cidade[] => s.cidades.filter((c) => c.id !== s.emJogo);
/** Cidade nova na mesa. A que estava em jogo vai para a prateleira como está. */
export function comecar(s: Salvo, nome: string, agora: number): Cidade | null {
  if (s.cidades.length >= CIDADES_AO_TODO) return null;
  let id = agora.toString(36); while (s.cidades.some((c) => c.id === id)) id += 'x';
  const c = novaCidade(id, nome.replace(/\s+/g, ' ').trim().slice(0, 24) || 'Toy Town', agora);
  s.cidades.push(c);
  s.emJogo = c.id;
  return c;
}
/** Tira uma cidade da prateleira. Ela continua do instante em que foi guardada: o relógio volta a contar agora. */
export function trocar(s: Salvo, id: string, agora: number): Cidade | null {
  const c = s.cidades.find((x) => x.id === id);
  if (!c || c.id === s.emJogo) return null;
  c.visto = agora;
  s.emJogo = c.id;
  return c;
}
/** Única forma de uma cidade deixar de existir. A interface pergunta duas vezes antes de chamar. */
export function apagar(s: Salvo, id: string): boolean {
  const i = s.cidades.findIndex((c) => c.id === id);
  if (i < 0) return false;
  s.cidades.splice(i, 1);
  s.apagadas = [...s.apagadas.filter((x) => x !== id), id].slice(-50);
  if (s.emJogo === id) s.emJogo = null;
  return true;
}

/** O aparelho pode ter guardado o progresso em dois lugares que se desencontraram. Vale o mais novo, e as cidades que só existem no outro vão para a prateleira. Devolve as que não couberam. */
export function unir(novo: Salvo, velho: Salvo): Cidade[] {
  const faltam = velho.cidades.filter((c) => !novo.cidades.some((x) => x.id === c.id) && !novo.apagadas.includes(c.id)), livres = CIDADES_AO_TODO - novo.cidades.length;
  novo.cidades.push(...faltam.slice(0, livres));
  novo.emJogo ??= velho.emJogo && novo.cidades.some((c) => c.id === velho.emJogo) ? velho.emJogo : null;
  for (const k of Object.keys(novo.album) as (keyof Album)[]) novo.album[k] = [...new Set([...novo.album[k], ...velho.album[k]])];
  return faltam.slice(livres);
}

// ---------- arquivo de backup ----------
const MARCA = 'toy-town-backup';
export const escreverBackup = (s: Salvo, agora: number): string => JSON.stringify({ tipo: MARCA, feito: new Date(agora).toISOString(), salvo: s }, null, 1);
export function lerBackup(t: string): Leitura {
  let x: unknown;
  try { x = JSON.parse(t); } catch { return { ok: false, motivo: 'ilegivel' }; }
  return ehObjeto(x) && x.tipo === MARCA ? lerSalvo(x.salvo) : { ok: false, motivo: 'ilegivel' };
}
/** Traz as cidades de um backup sem perder nenhuma das atuais. As que não couberem ficam de fora e voltam na lista. */
export function juntarBackup(s: Salvo, b: Salvo, agora: number): { entraram: string[]; iguais: string[]; sobraram: string[] } {
  const saida = { entraram: [] as string[], iguais: [] as string[], sobraram: [] as string[] };
  for (const c of b.cidades) {
    const minha = s.cidades.find((x) => x.id === c.id);
    // mesma cidade nos dois lugares: fica a que viveu mais
    if (minha && minha.relogio >= c.relogio) { saida.iguais.push(c.nome); continue; }
    const nova = { ...structuredClone(c), visto: agora };
    if (minha) { s.cidades[s.cidades.indexOf(minha)] = nova; saida.entraram.push(c.nome); continue; }
    if (s.cidades.length >= CIDADES_AO_TODO) { saida.sobraram.push(c.nome); continue; }
    s.cidades.push(nova); s.apagadas = s.apagadas.filter((x) => x !== c.id); saida.entraram.push(c.nome);
  }
  for (const k of Object.keys(s.album) as (keyof Album)[]) s.album[k] = [...new Set([...s.album[k], ...b.album[k]])];
  s.emJogo ??= s.cidades[0]?.id ?? null;
  return saida;
}
