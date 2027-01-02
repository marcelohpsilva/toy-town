// O progresso salvo: formato com número de versão, a cidade aberta, até três cópias guardadas, álbum único e arquivo de segurança.
// Regra de ouro: uma atualização nunca apaga uma cidade. O que não der para ler fica guardado como estava.
import type { Rumo } from './cidade.ts';
import { acertar, pessoaDe } from './conteudo/pessoas.ts';
import { AREAS, CARTAS_NUMEROS, CONSERTO, CORDA, DE_SUCATA, FERRAMENTAS, HORA, HUMOR, IMPOSTO, LOTES_POR_CAIXA, MINUTO, MONTE, QUARTEL, QUEBRA, QUINTAL, SNOW, TORRE, VAGAS_DE_UTENSILIO, type AreaId, type PredioId } from './precos.ts';
import { ARMAS, BRINQUEDOS, CASAS, COMODOS, ENFEITES, ESTRAGOS, LISTA_DE_COMODOS, LISTA_DE_PROBLEMAS, MATERIAIS, MISSOES, PETS, PREFEITOS, RARIDADES, TAREFAS, UTENSILIOS, type ArmaId, type Classe, type ComodoId, type Enfeite, type Estrago, type FerramentaId, type Material, type MissaoId, type ModeloDeCasa, type PetId, type Problema, type Quer, type Raridade, type TarefaId, type Tipo, type UtensilioId } from './conteudo/index.ts';
import type { Boneco, Carta, Cidade, Comodo, Comodos, Endereco, Filhote, Exposto, Montinho, Morador, Pet, Predio, Relacao, Servico, Soldado } from './cidade.ts';
import { classeInicial } from './classes.ts';
import { acomodar, emCaixas } from './mudanca.ts';
import { assentar, comPrazo } from './mudanca-5.ts';
import { novaCidade } from './nova.ts';

export const VERSAO = 5, VAGAS_DE_COPIA = 3;
export interface Album { moradores: string[]; animacoes: string[]; raros: string[]; vizinhos: string[]; facanhas: string[] }
/** Uma cidade guardada como estava naquele instante. Nada anda dentro dela. */
export interface Copia { id: string; feita: number; cidade: Cidade }
/** `anterior` é a rede de segurança: a última cidade que saiu da mesa sem ganhar cópia. `apagadas` lembra as cópias que o jogador trocou ou apagou de propósito, para nenhum arquivo antigo trazer de volta sozinho. */
export interface Salvo { versao: number; quando: number; cidade: Cidade | null; copias: (Copia | null)[]; anterior: Copia | null; apagadas: string[]; album: Album }

export const novoSalvo = (): Salvo => ({ versao: VERSAO, quando: 0, cidade: null, copias: Array.from({ length: VAGAS_DE_COPIA }, () => null), anterior: null, apagadas: [], album: { moradores: [], animacoes: [], raros: [], vizinhos: [], facanhas: [] } });

/** Cada mudança de formato ganha aqui um passo: da versão N para a N + 1. Nenhum passo antigo é apagado. */
export const PASSOS: Record<number, (antigo: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 para 2: chegou a sucata. As casas compradas com bolinhas continuam casas, e a cidade ganha um punhado de sucata para começar.
  1: (s) => ({ ...s, cidades: lista(s.cidades).map((x) => {
    if (!ehObjeto(x)) return x;
    const areas = ehObjeto(x.areas) ? Object.fromEntries(Object.entries(x.areas).map(([a, l]) => [a, Array.isArray(l) ? l.map((p: unknown) => (ehObjeto(p) ? { ...p, tipo: 'casa' } : p)) : l])) : x.areas;
    const maquina = ehObjeto(x.maquina) ? { ...x.maquina, rumo: numero(x.maquina.rumo, 0) / (20 * MINUTO) } : x.maquina;
    return { ...x, areas, maquina, sucata: HERANCA, catada: HERANCA };
  }) }),
  // 2 para 3: a prateleira virou cópias, a sucata ganhou três tipos e os moradores ganharam humor. A cidade da mesa continua na mesa; as outras viram cópias, sem perder nenhuma.
  2: (s) => {
    const l = lista(s.cidades).map((x) => (ehObjeto(x) ? modernizar(x) : x)), naMesa = (x: unknown) => ehObjeto(x) && x.id === s.emJogo;
    return { versao: 3, quando: s.quando, cidade: l.find(naMesa) ?? null, copias: l.filter((x) => !naMesa(x)).map((x) => ({ id: ehObjeto(x) ? `c-${String(x.id)}` : '', feita: ehObjeto(x) ? x.visto : 0, cidade: x })), anterior: null, apagadas: textos(s.apagadas).map((id) => `c-${id}`), album: s.album };
  },
  // 3 para 4: cada caixa virou um quarteirão, o soldado foi para o quartel e a cidade ganhou prefeito, pets, classes e relações. Vale para a mesa, as cópias e a rede de segurança.
  3: (s) => emTodas(s, emCaixas),
  // 4 para 5: os bairros se juntaram, as cartas ganharam prazo e cada tipo ficou com um desafeto só.
  4: (s) => emTodas(s, comPrazo),
};
/** Aplica a mudança na mesa, nas cópias e na rede de segurança. */
function emTodas(s: Record<string, unknown>, muda: (x: Record<string, unknown>) => Record<string, unknown>): Record<string, unknown> { const cidade = (x: unknown) => (ehObjeto(x) ? muda(x) : x), copia = (k: unknown) => (ehObjeto(k) ? { ...k, cidade: cidade(k.cidade) } : k); return { ...s, cidade: cidade(s.cidade), copias: lista(s.copias).map(copia), anterior: copia(s.anterior) }; }
/** Uma cidade da versão 2: oficina pronta, sucata dividida por igual, todos com humor 65 e casa no nível 1. A moradia que estava quebrada passa a ter só um cômodo quebrado. */
function modernizar(x: Record<string, unknown>): Record<string, unknown> {
  const n = inteiro(x.sucata, 0), parte = Math.floor(n / 3), sobra = n - parte * 3, relogio = numero(x.relogio, 0);
  const areas = ehObjeto(x.areas) ? Object.fromEntries(Object.entries(x.areas).map(([a, l]) => [a, Array.isArray(l) ? l.map((p: unknown, i) => {
    if (!ehObjeto(p) || !p.quebrado || (p.tipo !== 'casa' && p.tipo !== 'barraco')) return p;
    return { ...p, quebrado: false, uso: 0, comodos: { [LISTA_DE_COMODOS[i % LISTA_DE_COMODOS.length]]: { nivel: 1, quebrou: relogio, remendo: 0 } }, abalo: relogio };
  }) : l])) : x.areas;
  return { ...x, areas, temOficina: true, recursos: { ...(ehObjeto(x.recursos) ? x.recursos : {}), metal: parte + (sobra > 0 ? 1 : 0), pano: parte + (sobra > 1 ? 1 : 0), plastico: parte } };
}
/** Sucata que uma cidade da versão 1 recebe: paga uma aba e as primeiras construções nela. */
export const HERANCA = 60;

export type Leitura = { ok: true; salvo: Salvo; atualizado: boolean } | { ok: false; motivo: 'ilegivel' | 'do futuro' };
/** Lê o que veio do aparelho ou de um arquivo. Nunca inventa uma cidade vazia no lugar de uma que não entendeu. */
export function lerSalvo(bruto: unknown): Leitura {
  let s: unknown = bruto;
  if (typeof s === 'string') { try { s = JSON.parse(s); } catch { return { ok: false, motivo: 'ilegivel' }; } }
  if (!ehObjeto(s) || !Number.isInteger(s.versao)) return { ok: false, motivo: 'ilegivel' };
  let o: Record<string, unknown> = s, v = s.versao as number;
  if (v <= 2 && !Array.isArray(s.cidades)) return { ok: false, motivo: 'ilegivel' };
  if (v > VERSAO || v < 1) return { ok: false, motivo: v > VERSAO ? 'do futuro' : 'ilegivel' };
  const atualizado = v < VERSAO;
  for (; v < VERSAO; v++) { const passo = PASSOS[v]; if (!passo) return { ok: false, motivo: 'ilegivel' }; o = passo(o); }
  if (!('cidade' in o) || !Array.isArray(o.copias)) return { ok: false, motivo: 'ilegivel' };
  const cidade = o.cidade === null ? null : lerCidade(o.cidade), copias = (o.copias as unknown[]).slice(0, VAGAS_DE_COPIA).map((x) => (x === null ? null : lerCopia(x))), a = ehObjeto(o.album) ? o.album : {};
  // uma cidade estragada não pode sumir em silêncio
  if ((o.cidade !== null && !cidade) || copias.some((k, i) => !k && (o.copias as unknown[])[i] !== null)) return { ok: false, motivo: 'ilegivel' };
  while (copias.length < VAGAS_DE_COPIA) copias.push(null);
  return { ok: true, atualizado, salvo: { versao: VERSAO, quando: numero(o.quando, 0), cidade, copias, anterior: lerCopia(o.anterior), apagadas: textos(o.apagadas), album: { moradores: textos(a.moradores), animacoes: textos(a.animacoes), raros: textos(a.raros), vizinhos: textos(a.vizinhos), facanhas: textos(a.facanhas) } } };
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
  const nome = texto(x.nome, B.nomes[0], 20), id = inteiro(x.id, 0), pelo = pessoaDe(tipo, nome), quem = { menina: typeof x.menina === 'boolean' ? x.menina : pelo.menina, crianca: typeof x.crianca === 'boolean' ? x.crianca : pelo.crianca };
  // acessório que não combina troca por outro, esteja onde estiver
  return { id, tipo, nome, ...quem, mania: inteiro(x.mania, 0) % B.manias.length, tom: numero(x.tom, 0, -12, 12), cores, enfeite: acertar(um<Enfeite>(x.enfeite, ENFEITES, 'nenhum'), { ...quem, nome }, id), raridade: um<Raridade>(x.raridade, RARIDADES, 'feira') };
}
function lerServico(x: unknown): Servico | null {
  if (!ehObjeto(x)) return null;
  const quem = lerBoneco(x.quem);
  if (!quem) return null;
  // cada brinquedo só quebra do jeito dele. Um defeito que ele não pode ter vira o primeiro da lista, para o brinquedo não se perder
  const pode = BRINQUEDOS[quem.tipo].estragos, bons = varios<Estrago>(x.estragos, ESTRAGOS).filter((e) => pode.includes(e));
  return { id: inteiro(x.id, 0), origem: um(x.origem, ['monte', 'morador', 'maquina', 'fabrica', 'chegada'] as const, 'monte'), quem, estragos: bons.length ? bons : [pode[0]], feitos: varios<Estrago>(x.feitos, ESTRAGOS) };
}
function lerQuer(x: unknown): Quer | null {
  if (!ehObjeto(x)) return null;
  if (typeof x.utensilio === 'string' && Object.hasOwn(UTENSILIOS, x.utensilio)) return { utensilio: x.utensilio as UtensilioId };
  return typeof x.comodo === 'string' && Object.hasOwn(COMODOS, x.comodo) ? { comodo: x.comodo as ComodoId, nivel: x.nivel === 3 ? 3 : 2 } : null;
}
const talvez = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : null);
const lerEndereco = (x: unknown): Endereco | null => (ehObjeto(x) && typeof x.area === 'string' && Object.hasOwn(AREAS, x.area) ? { area: x.area as AreaId, lote: inteiro(x.lote, 0, 0, LOTES_POR_CAIXA - 1) } : null);
const lerPet = (x: unknown): Pet | null => (ehObjeto(x) && typeof x.tipo === 'string' && Object.hasOwn(PETS, x.tipo) ? { tipo: x.tipo as PetId, nome: texto(x.nome, PETS[x.tipo as PetId].nomes[0], 20), desde: numero(x.desde, 0), aprontou: talvez(x.aprontou), junta: numero(x.junta, 0, 0, 99), ...(x.portao === true ? { portao: true as const } : {}) } : null);
const lerFilhote = (x: unknown): Filhote | null => (ehObjeto(x) ? { nome: texto(x.nome, 'Pequeno', 20), nasceu: numero(x.nasceu, 0), nobre: typeof x.nobre === 'boolean' ? x.nobre : null } : null);
function lerSoldado(x: unknown): Soldado | null { const b = lerBoneco(x); return b && ehObjeto(x) ? { ...b, arma: um<ArmaId>(x.arma, ARMAS, 'tenis'), junta: numero(x.junta, 0, 0, 99), ...(typeof x.posto === 'string' && Object.hasOwn(AREAS, x.posto) ? { posto: x.posto as AreaId } : {}) } : null; }
function lerMorador(x: unknown): Morador | null {
  const b = lerBoneco(x);
  if (!b || !ehObjeto(x)) return null;
  const quer = ehObjeto(x.desejo) ? lerQuer(x.desejo.quer) : null, s = x.sofreu, o = x.obra;
  return {
    ...b, consertado: numero(x.consertado, 0), humor: numero(x.humor, HUMOR.base, 0, 100), greve: x.greve === true, pazes: x.pazes === true, imposto: numero(x.imposto, 1, 0, IMPOSTO.teto), classe: inteiro(x.classe, classeInicial(b.tipo), 1, 3) as Classe, alegre: numero(x.alegre, 0),
    desejo: quer && ehObjeto(x.desejo) ? { quer, desde: numero(x.desejo.desde, 0), inveja: typeof x.desejo.inveja === 'string' ? x.desejo.inveja.slice(0, 24) : null } : null,
    contente: numero(x.contente, 0), sofreu: ehObjeto(s) && typeof s.de === 'string' && Object.hasOwn(BRINQUEDOS, s.de) ? { de: s.de as Tipo, quando: numero(s.quando, 0) } : null, junta: numero(x.junta, 0, 0, 1e6),
    obra: ehObjeto(o) && typeof o.area === 'string' && Object.hasOwn(AREAS, o.area) ? { area: o.area as AreaId, lote: inteiro(o.lote, 0), comodo: um<ComodoId>(o.comodo, COMODOS, 'sala'), feito: numero(o.feito, 0, 0, 1) } : null,
    pet: lerPet(x.pet), filhote: lerFilhote(x.filhote), berco: numero(x.berco, 0), crias: inteiro(x.crias, 0),
    festa: ehObjeto(x.festa) ? { pontos: numero(x.festa.pontos, 0, 0, 30), ate: numero(x.festa.ate, 0) } : null, festejou: talvez(x.festejou), grelha: talvez(x.grelha), levado: talvez(x.levado), ...(x.rumo === 'morador' || x.rumo === 'trabalhador' ? { rumo: x.rumo as Rumo } : {}), ...(typeof x.trocou === 'number' ? { trocou: numero(x.trocou, 0) } : {}), ...(x.porCarta === true && x.greve === true ? { porCarta: true as const } : {}), ...(typeof x.tregua === 'number' ? { tregua: numero(x.tregua, 0) } : {}), ...(ehObjeto(x.queixou) ? { queixou: horas<Problema>(x.queixou, PROBLEMAS) } : {}), ...(x.guardado === true ? { guardado: true as const } : {}),
  };
}
const lerComodos = (x: unknown): Comodos => Object.fromEntries(LISTA_DE_COMODOS.map((k): [ComodoId, Comodo] => { const q = ehObjeto(x) && ehObjeto(x[k]) ? x[k] : {}; return [k, { nivel: inteiro(q.nivel, 1, 1, 3) as 1 | 2 | 3, quebrou: typeof q.quebrou === 'number' ? numero(q.quebrou, 0) : null, remendo: inteiro(q.remendo, 0, 0, 2) as 0 | 1 | 2, ...(q.agua === true ? { agua: true as const } : {}) }]; })) as unknown as Comodos;
function lerCarta(x: unknown): Carta | null {
  if (!ehObjeto(x) || typeof x.texto !== 'string') return null;
  const problema = LISTA_DE_PROBLEMAS.find((p) => p === x.problema) ?? null;
  return {
    id: inteiro(x.id, 0), de: inteiro(x.de, 0), desde: numero(x.desde, 0), texto: x.texto.slice(0, 160), lida: x.lida === true, problema, alvo: talvez(x.alvo), comodo: typeof x.comodo === 'string' && Object.hasOwn(COMODOS, x.comodo) ? (x.comodo as ComodoId) : null,
    resta: problema && problema !== 'desejo' ? numero(x.resta, CARTAS_NUMEROS.prazo, 0, HORA) : null, culpa: typeof x.culpa === 'string' && Object.hasOwn(BRINQUEDOS, x.culpa) ? (x.culpa as Tipo) : null, injusta: x.injusta === true, chamou: x.chamou === true, elogio: x.elogio === true, presente: inteiro(x.presente, 0, 0, 99),
    ...(x.treino === true ? { treino: true as const } : {}), ...(x.snow === true ? { snow: true as const } : {}),
  };
}
const PROBLEMAS = Object.fromEntries(LISTA_DE_PROBLEMAS.map((p) => [p, 0])) as Record<Problema, number>;
const horas = <T extends string>(x: unknown, de: Record<T, unknown>): Partial<Record<T, number>> => (ehObjeto(x) ? (Object.fromEntries(Object.entries(x).filter(([k, n]) => Object.hasOwn(de, k) && typeof n === 'number' && Number.isFinite(n))) as Partial<Record<T, number>>) : {});
const lerRelacao = (x: unknown): Relacao | null => (ehObjeto(x) ? { valor: numero(x.valor, 0, -100, 100), juntos: numero(x.juntos, 0), ...(x.aparelho === true ? { aparelho: true as const } : {}), ...(ehObjeto(x.mudou) ? { mudou: { quanto: numero(x.mudou.quanto, 0, -200, 200), porque: texto(x.mudou.porque, '', 160), quando: numero(x.mudou.quando, 0) } } : {}), ...Object.fromEntries((['presente', 'briga', 'snow', 'pirraca', 'tarefa', 'agrado'] as const).flatMap((k) => (typeof x[k] === 'number' ? [[k, numero(x[k], 0)]] : []))) } : null);
const quemPodeMandar = (x: unknown): Tipo | null => PREFEITOS.find((p) => p.tipo === x)?.tipo ?? null;
function lerCopia(x: unknown): Copia | null { const cidade = ehObjeto(x) ? lerCidade(x.cidade) : null; return cidade && ehObjeto(x) ? { id: texto(x.id, `c-${cidade.id}`, 60), feita: numero(x.feita, 0), cidade } : null; }

export function lerCidade(x: unknown): Cidade | null {
  if (!ehObjeto(x) || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || !ehObjeto(x.areas) || !Array.isArray(x.moradores)) return null;
  const c = novaCidade(x.id, texto(x.nome, 'Cidade', 24), numero(x.visto, 0)), v = <T,>(l: unknown, f: (y: unknown) => T | null): T[] => lista(l).map(f).filter((y): y is T => y !== null);
  c.relogio = numero(x.relogio, 0); c.bolinhas = inteiro(x.bolinhas, 0); c.ganhas = inteiro(x.ganhas, c.bolinhas); c.sorte = inteiro(x.sorte, c.sorte, 1, 2147483646); c.proximo = inteiro(x.proximo, 1, 1);
  c.moradores = v(x.moradores, lerMorador); c.temOficina = x.temOficina === true;
  const r = ehObjeto(x.recursos) ? x.recursos : {}; for (const m of [...MATERIAIS, 'pilha'] as const) c.recursos[m] = inteiro(r[m], 0);
  c.catada = inteiro(x.catada, 0);
  const predio = (y: unknown): Predio | null => {
    if (!ehObjeto(y)) return null;
    const tipo = um<PredioId>(y.tipo, { ...DE_SUCATA, casa: 0 }, 'casa'), m = (tipo === 'casa' || tipo === 'barraco') && typeof y.morador === 'number' && c.moradores.some((b) => b.id === y.morador) ? y.morador : null;
    return { tipo, modelo: um<ModeloDeCasa>(y.modelo, CASAS, 'papelao'), nivel: inteiro(y.nivel, 1, 1, 99), morador: m, guardado: numero(y.guardado, 0), uso: numero(y.uso, 0), quebrado: y.quebrado === true && tipo !== 'casa' && tipo !== 'barraco', comodos: lerComodos(y.comodos), utensilios: Array.from({ length: VAGAS_DE_UTENSILIO }, (_, i) => { const u = lista(y.utensilios)[i]; return typeof u === 'string' && Object.hasOwn(UTENSILIOS, u) ? (u as UtensilioId) : null; }), abalo: typeof y.abalo === 'number' ? numero(y.abalo, 0) : null,
      gasto: { sucata: numero(ehObjeto(y.gasto) ? y.gasto.sucata : 0, 0), bolinhas: numero(ehObjeto(y.gasto) ? y.gasto.bolinhas : 0, 0) }, ...(typeof y.vago === 'number' ? { vago: numero(y.vago, 0) } : {}), ...(typeof y.caido === 'number' ? { caido: inteiro(y.caido, 0, 0, VAGAS_DE_UTENSILIO - 1) } : {}), ...(lerEndereco(y.sofa) ? { sofa: lerEndereco(y.sofa)! } : {}), ...(typeof y.coco === 'number' ? { coco: numero(y.coco, 0) } : {}), ...(varios<UtensilioId>(y.desligados, UTENSILIOS).length ? { desligados: varios<UtensilioId>(y.desligados, UTENSILIOS) } : {}), ...(ehObjeto(y.enfeite) ? { enfeite: { qual: inteiro(y.enfeite.qual, 0, 0, 9), ate: numero(y.enfeite.ate, 0) } } : {}),
      ...(tipo === 'mineradora' && y.desligada === true ? { desligada: true as const } : {}), ...(tipo === 'mineradora' && y.forno === true ? { forno: true as const } : {}) };
  };
  for (const a of Object.keys(AREAS) as AreaId[]) { const l = x.areas[a]; if (Array.isArray(l)) c.areas[a] = Array.from({ length: LOTES_POR_CAIXA }, (_, i) => predio(l[i])); }
  c.areas.encomenda ??= Array.from({ length: LOTES_POR_CAIXA }, () => null);
  c.pausada = x.pausada === true; c.aberta = um<AreaId>(x.aberta, Object.keys(c.areas) as AreaId[], 'encomenda');
  if (ehObjeto(x.vista) && (['x', 'z', 'd', 'az'] as const).every((k) => typeof (x.vista as Record<string, unknown>)[k] === 'number')) c.vista = { x: numero(x.vista.x, 0, -60, 60), z: numero(x.vista.z, 0, -60, 60), d: numero(x.vista.d, 20, 1, 300), az: numero(x.vista.az, 0, -7, 7) };
  c.tropa = v(x.tropa, lerSoldado); c.postos = [...new Set(lista(x.postos))].filter((a): a is AreaId => typeof a === 'string' && Object.hasOwn(AREAS, a)); for (const s of c.tropa) if (s.posto && !c.postos.includes(s.posto)) delete s.posto; c.escudo = numero(x.escudo, 0, 0, c.relogio + QUARTEL.niveis.at(-1)!.escudo);
  if (ehObjeto(x.estoque)) for (const u of Object.keys(UTENSILIOS) as UtensilioId[]) { const n = inteiro(x.estoque[u], 0, 0, 999); if (n) c.estoque[u] = n; }
  if (ehObjeto(x.relacoes)) for (const [k, y] of Object.entries(x.relacoes)) { const r = /^\d+-\d+$/.test(k) ? lerRelacao(y) : null; if (r) c.relacoes[k] = r; }
  if (ehObjeto(x.cenas)) for (const [k, y] of Object.entries(x.cenas)) c.cenas[k.slice(0, 60)] = textos(y).slice(-20);
  if (ehObjeto(x.chegada)) c.chegada = { em: talvez(x.chegada.em), evita: typeof x.chegada.evita === 'string' && Object.hasOwn(BRINQUEDOS, x.chegada.evita) ? (x.chegada.evita as Tipo) : null };
  c.prefeito = quemPodeMandar(x.prefeito); c.eleicao = Array.isArray(x.eleicao) ? v(x.eleicao, quemPodeMandar) : null; c.falou = lista(x.falou).filter((f): f is string => typeof f === 'string').slice(-60); c.notas = lista(x.notas).filter((f): f is string => typeof f === 'string').slice(0, 9).map((f) => f.slice(0, 240));
  c.esperando = v(x.esperando, lerMorador); c.oficina = v(x.oficina, lerServico).slice(0, CONSERTO.fila + 3);
  if (ehObjeto(x.monte)) c.monte = { punhados: inteiro(x.monte.punhados, 0, 0, MONTE.cabe), cavados: inteiro(x.monte.cavados, 0), seco: inteiro(x.monte.seco, 0) };
  if (ehObjeto(x.maquina)) { const quem = lerBoneco(x.maquina.quem); if (quem) c.maquina = { quem, pronta: x.maquina.pronta === true, corda: numero(x.maquina.corda, 0, 0, CORDA.cheia), rumo: numero(x.maquina.rumo, 0, 0, 1), gasto: numero(x.maquina.gasto, 0) }; }
  if (ehObjeto(x.quintal)) {
    const l = v(x.quintal.montinhos, (y): Montinho | null => (ehObjeto(y) ? { id: inteiro(y.id, 0), lugar: inteiro(y.lugar, 0, 0, (y.oculto === true ? TORRE : QUINTAL).lugares - 1), vale: inteiro(y.vale, 1, 1, 99), oculto: y.oculto === true, feito: um<Material>(y.feito, MATERIAIS, MATERIAIS[inteiro(y.id, 0) % 3]), ...(typeof y.area === 'string' && Object.hasOwn(AREAS, y.area) ? { area: y.area as AreaId, lugar: inteiro(y.lugar, 0, 0, QUINTAL.cantos - 1) } : {}), ...(y.avistado === true ? { avistado: true as const } : {}) } : null));
    const soltos = l.filter((m) => !m.area).slice(0, QUINTAL.montinhos + TORRE.cabem), cantos = l.filter((m, i) => m.area && l.findIndex((n) => n.area === m.area && n.lugar === m.lugar) === i);
    c.quintal = { montinhos: [...soltos, ...cantos], cantos: ehObjeto(x.quintal.cantos) ? Object.fromEntries(Object.entries(x.quintal.cantos).filter(([a]) => Object.hasOwn(AREAS, a)).map(([a, t]) => [a, numero(t, QUINTAL.volta, 0, QUINTAL.volta)])) : {}, cata: numero(x.quintal.cata, 0, 0, 1), peca: numero(x.quintal.peca, QUINTAL.peca, 0, QUINTAL.peca), avista: numero(x.quintal.avista, TORRE.acada[0], 0, TORRE.acada[0]) };
  }
  c.ronda = numero(x.ronda, 0); c.respiro = numero(x.respiro, QUEBRA.respiro, 0, QUEBRA.respiro);
  c.ferramentas = [...new Set([...c.ferramentas, ...varios<FerramentaId>(x.ferramentas, FERRAMENTAS)])];
  c.sabe = varios<Estrago>(x.sabe, ESTRAGOS); c.consertos = inteiro(x.consertos, 0); c.enguico = numero(x.enguico, CONSERTO.enguico);
  if (ehObjeto(x.snow)) c.snow = { espera: numero(x.snow.espera, SNOW.primeira, 0, SNOW.primeira), visitas: inteiro(x.snow.visitas, 0), ultimas: Array.isArray(x.snow.ultimas) ? x.snow.ultimas.filter((s): s is string => typeof s === 'string').slice(0, 2) : [], cartas: inteiro(x.snow.cartas, 0), vez: inteiro(x.snow.vez, 0, 0, 2) };
  c.marcos = textos(x.marcos); c.foto = typeof x.foto === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.foto) && x.foto.length < 120000 ? x.foto : '';
  c.prefeitura = inteiro(x.prefeitura, 1, 1, 99);
  c.cartas = v(x.cartas, lerCarta).filter((k) => c.moradores.some((m) => m.id === k.de));
  if (ehObjeto(x.ditas)) for (const t of Object.keys(BRINQUEDOS) as Tipo[]) if (Array.isArray(x.ditas[t])) c.ditas[t] = lista(x.ditas[t]).filter((f): f is string => typeof f === 'string').slice(-80);
  if (ehObjeto(x.partida)) c.partida = { carta: numero(x.partida.carta, CARTAS_NUMEROS.primeira), cartas: inteiro(x.partida.cartas, 0), elogios: inteiro(x.partida.elogios, 0), pares: textos(x.partida.pares), aberta: numero(x.partida.aberta, 0), proxima: numero(x.partida.proxima, c.partida.proxima, -HUMOR.passo), roubos: inteiro(x.partida.roubos, 0), passeata: horas<AreaId>(x.partida.passeata, AREAS), pets: inteiro(x.partida.pets, 0) };
  if (ehObjeto(x.fora)) c.fora = { tempo: numero(x.fora.tempo, 0), quebras: inteiro(x.fora.quebras, 0), aberto: numero(x.fora.aberto, 0), roubo: x.fora.roubo === true };
  if (ehObjeto(x.missoes)) c.missoes = { desde: horas<MissaoId>(x.missoes.desde, MISSOES), feitas: horas<MissaoId>(x.missoes.feitas, MISSOES), injustas: inteiro(x.missoes.injustas, 0) };
  if (ehObjeto(x.energia)) c.energia = { paineis: inteiro(x.energia.paineis, 0), baterias: inteiro(x.energia.baterias, 0) };
  for (const r of ['profissoes', 'vizinhos', 'amigos', 'exercito', 'investimentos', 'emprestimos', 'catastrofes'] as const) c[r] = lista(x[r]);
  c.expostos = v(x.expostos, (y): Exposto | null => { const q = ehObjeto(y) ? lista(y.quem).map((n) => inteiro(n, 0)) : []; return ehObjeto(y) && typeof y.area === 'string' && Object.hasOwn(c.areas, y.area) && q.length === 2 ? { area: y.area as AreaId, que: um<TarefaId>(y.que, TAREFAS, 'plantar'), quem: [q[0], q[1]], frase: texto(y.frase, '', 160), ate: numero(y.ate, 0) } : null; }).slice(0, 60);
  if (x.acomodar === true) acomodar(c);
  if (x.assentar === true) assentar(c);
  return c;
}

// ---------- a mesa e as cópias ----------
export const copiasDe = (s: Salvo): Copia[] => s.copias.filter((k): k is Copia => !!k);
/** Todas as cidades que existem, a da mesa primeiro. */
export const todas = (s: Salvo): Cidade[] => [...(s.cidade ? [s.cidade] : []), ...copiasDe(s).map((k) => k.cidade), ...(s.anterior ? [s.anterior.cidade] : [])];
export const vagaLivre = (s: Salvo): number => s.copias.indexOf(null);
/** A cidade viveu mais que uns minutos desde a última cópia dela? */
export const mudou = (s: Salvo): boolean => { const c = s.cidade; return !!c && !copiasDe(s).some((k) => k.cidade.id === c.id && Math.abs(k.cidade.relogio - c.relogio) < 2 * MINUTO && k.cidade.nome === c.nome); };
const idNovo = (s: Salvo, agora: number): string => { let id = agora.toString(36); while ([...todas(s).map((c) => c.id), ...copiasDe(s).map((k) => k.id), ...s.apagadas].includes(id)) id += 'x'; return id; };
const limpo = (nome: string): string => nome.replace(/\s+/g, ' ').trim().slice(0, 24) || 'Toy Town';
/** Guarda uma cópia da cidade aberta. Sem lugar livre, `vaga` diz qual das três sai; sem escolha, não faz nada. */
export function copiar(s: Salvo, agora: number, vaga = vagaLivre(s)): Copia | null {
  if (!s.cidade || vaga < 0 || vaga >= VAGAS_DE_COPIA) return null;
  const sai = s.copias[vaga], k: Copia = { id: idNovo(s, agora), feita: agora, cidade: structuredClone(s.cidade) };
  if (sai) s.apagadas = [...s.apagadas.filter((x) => x !== sai.id), sai.id].slice(-50);
  return (s.copias[vaga] = k);
}
/** O que está na mesa e não tem cópia igual fica na rede de segurança. */
const segurar = (s: Salvo, agora: number): void => { if (s.cidade && mudou(s)) s.anterior = { id: idNovo(s, agora), feita: agora, cidade: s.cidade }; };
/** Põe uma cópia na mesa. A cópia continua guardada, do jeito que estava. */
export function abrirCopia(s: Salvo, id: string, agora: number): Cidade | null {
  const k = copiasDe(s).find((x) => x.id === id);
  if (!k) return null;
  segurar(s, agora);
  return (s.cidade = { ...structuredClone(k.cidade), visto: agora });
}
/** Volta a cidade que saiu da mesa sem cópia. As duas trocam de lugar, então dá para voltar atrás de novo. */
export function desfazerTroca(s: Salvo, agora: number): Cidade | null {
  const k = s.anterior;
  if (!k) return null;
  s.anterior = null; segurar(s, agora);
  return (s.cidade = { ...k.cidade, visto: agora });
}
/** Cidade nova na mesa. Quem chama já guardou a atual; se não guardou, ela fica na rede de segurança. */
export function comecar(s: Salvo, nome: string, agora: number): Cidade {
  segurar(s, agora);
  return (s.cidade = novaCidade(idNovo(s, agora), limpo(nome), agora));
}
export function renomear(s: Salvo, nome: string): boolean { if (!s.cidade || !nome.trim()) return false; s.cidade.nome = limpo(nome); return true; }

/** Acha lugar para uma cidade que veio de fora: na mesa vazia, numa vaga ou na rede de segurança. */
function acolher(s: Salvo, k: Copia): boolean {
  const v = vagaLivre(s);
  if (v >= 0) s.copias[v] = k; else if (!s.anterior) s.anterior = k; else return false;
  return true;
}
/** Cópia se reconhece pelo número dela; cidade da mesa, por já haver aqui uma igual que viveu tanto quanto ou mais. */
const tenho = (s: Salvo, k: Copia, daMesa: boolean): boolean => s.copias.some((x) => x?.id === k.id) || (daMesa && todas(s).some((c) => c.id === k.cidade.id && c.relogio >= k.cidade.relogio));
const comoCopias = (s: Salvo): [Copia, boolean][] => [...(s.cidade ? [[{ id: `c-${s.cidade.id}`, feita: s.cidade.visto, cidade: s.cidade }, true] as [Copia, boolean]] : []), ...copiasDe(s).map((k): [Copia, boolean] => [k, false]), ...(s.anterior ? [[s.anterior, true] as [Copia, boolean]] : [])];
const somarAlbum = (a: Album, b: Album): void => { for (const k of Object.keys(a) as (keyof Album)[]) a[k] = [...new Set([...a[k], ...b[k]])]; };
/** O aparelho pode ter guardado o progresso em dois lugares que se desencontraram. Vale o mais novo, e as cidades que só existem no outro ganham uma vaga. Devolve as que não couberam. */
export function unir(novo: Salvo, velho: Salvo): Cidade[] {
  const sobram: Cidade[] = [];
  if (!novo.cidade && velho.cidade && !novo.copias.some(Boolean)) novo.cidade = velho.cidade;
  for (const [k, daMesa] of comoCopias(velho)) if (!novo.apagadas.includes(k.id) && !tenho(novo, k, daMesa) && !(daMesa && novo.cidade?.id === k.cidade.id) && !acolher(novo, k)) sobram.push(k.cidade);
  somarAlbum(novo.album, velho.album);
  return sobram;
}

// ---------- arquivo de backup ----------
const MARCA = 'toy-town-backup';
export const escreverBackup = (s: Salvo, agora: number): string => JSON.stringify({ tipo: MARCA, feito: new Date(agora).toISOString(), salvo: s }, null, 1);
export function lerBackup(t: string): Leitura {
  let x: unknown;
  try { x = JSON.parse(t); } catch { return { ok: false, motivo: 'ilegivel' }; }
  return ehObjeto(x) && x.tipo === MARCA ? lerSalvo(x.salvo) : { ok: false, motivo: 'ilegivel' };
}
/** Traz as cidades de um arquivo sem mexer em nenhuma das atuais: elas entram como cópias. As que não couberem ficam de fora e voltam na lista. */
export function juntarBackup(s: Salvo, b: Salvo, agora: number): { entraram: string[]; iguais: string[]; sobraram: string[] } {
  const saida = { entraram: [] as string[], iguais: [] as string[], sobraram: [] as string[] };
  for (const [k, daMesa] of comoCopias(b)) {
    if (tenho(s, k, daMesa)) { saida.iguais.push(k.cidade.nome); continue; }
    if (!s.cidade) s.cidade = { ...structuredClone(k.cidade), visto: agora };
    else { const v = vagaLivre(s); if (v < 0) { saida.sobraram.push(k.cidade.nome); continue; } s.copias[v] = structuredClone(k); }
    s.apagadas = s.apagadas.filter((x) => x !== k.id); saida.entraram.push(k.cidade.nome);
  }
  somarAlbum(s.album, b.album);
  return saida;
}
