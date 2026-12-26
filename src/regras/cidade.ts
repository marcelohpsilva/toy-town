// A cidade: o que ela guarda e as contas que saem disso. Nada aqui muda a cidade nem sabe desenhar.
// Quem muda: `tempo.ts` (o relógio), `obras.ts` (construir, melhorar, quebrar), `quintal.ts` (sucata, torre e soldados) e `oficina.ts` (brinquedos).
import { ABAS, AREAS, BARRACO, CASA, DE_SUCATA, FAIXAS, FUNCIONA, HUMOR, IMPOSTO, MINERADORA, NIVEL, PAGA, PREFEITURA, QUEBRA, RENDA, SNOW, type AreaId, type DeSucata, type Moeda, type PredioId } from './precos.ts';
import { LISTA_DE_COMODOS, MATERIAIS, PERSONAGENS, type ComodoId, type Enfeite, type Estrago, type FerramentaId, type Material, type MissaoId, type ModeloDeCasa, type Quer, type Raridade, type Tipo, type UtensilioId } from './conteudo/index.ts';

/** Um brinquedo com nome próprio. `cores` guarda só os pedaços pintados. */
export interface Boneco { id: number; tipo: Tipo; nome: string; mania: number; tom: number; cores: Partial<Record<string, string>>; enfeite: Enfeite; raridade: Raridade }
/** O que ele quer, desde quando, e de quem ele viu e ficou com inveja. */
export interface Desejo { quer: Quer; desde: number; inveja: string | null }
/** Todas as horas são da idade da cidade. `consertado`: quando passou pela oficina. */
export interface Morador extends Boneco {
  consertado: number;
  /** De 0 a 100. Anda devagar na direção do alvo, que sai dos cinco indicadores. */
  humor: number; greve: boolean;
  /** Quanto do recomendado ele paga: 1 é o recomendado. Para quem tem recomendado zero, conta como imposto baixo. */
  imposto: number;
  desejo: Desejo | null;
  /** Até quando dura a alegria do último desejo atendido. */
  contente: number;
  /** A última pirraça que sofreu: de quem e quando. */
  sofreu: { de: Tipo; quando: number } | null;
  /** O que falta da função para completar mais uma volta: sucata, turista ou minutos de conserto. */
  junta: number;
  /** O cômodo em que o mecânico está trabalhando. `feito` vai de 0 a 1. */
  obra: Obra | null;
}
export interface Obra extends Endereco { comodo: ComodoId; feito: number }
/** Um cômodo. `quebrou` é a hora em que quebrou, ou null; `remendo`, os blocos coloridos que o mecânico deixou: 1 é só colorido, 2 é feio de propósito. */
export interface Comodo { nivel: 1 | 2 | 3; quebrou: number | null; remendo: 0 | 1 | 2; /** Foi a Snow que fez. */ snow?: true }
export type Comodos = Record<ComodoId, Comodo>;
export type Motivo = 'humor' | 'comodo' | 'desejo' | 'pirraca';
export type IndicadorId = 'imposto' | 'vizinhos' | 'casa' | 'conforto' | 'rua';
/** Uma carta. `motivos` são as queixas que ainda valem: quando acabam, a carta some sozinha. `causa` é o indicador que mais pesava quando ela foi escrita. */
export interface Carta { id: number; de: number; elogio: boolean; motivos: Motivo[]; texto: string; culpa: Tipo | null; causa: IndicadorId; desde: number; lida: boolean; /** Uma das que interrompem: o morador vai para a rua reclamar. */ chamou: boolean; /** O vizinho acusado não tinha culpa. */ injusta: boolean; presente: number; /** Fala da Snow. Some sozinha e não segura a queixa seguinte. */ snow?: true }
/** Uma construção. `guardado` espera um toque: bolinhas na porta da moradia, sucata na caçamba da mineradora. `uso` é o tempo desde a obra ou o último conserto. */
export interface Predio { tipo: PredioId; modelo: ModeloDeCasa; nivel: number; morador: number | null; guardado: number; uso: number; quebrado: boolean;
  /** Só nas moradias. `abalo` é a hora do último cômodo quebrado: no máximo um por dia. */
  comodos: Comodos; utensilios: (UtensilioId | null)[]; abalo: number | null }
export const comodosNovos = (): Comodos => Object.fromEntries(LISTA_DE_COMODOS.map((k) => [k, { nivel: 1, quebrou: null, remendo: 0 }])) as unknown as Comodos;
/** Um conserto esperando na oficina. O que vem da `fabrica` é um brinquedo novo, à espera do último gesto. `feitos` lembra o que já ficou pronto, para dar para parar no meio. */
export interface Servico { id: number; origem: 'monte' | 'morador' | 'maquina' | 'fabrica'; quem: Boneco; estragos: Estrago[]; feitos: Estrago[] }
/** `corda` é o tempo de mola que falta; `rumo`, quanto do próximo punhado ele já juntou, de 0 a 1; `gasto`, a corda usada desde o último reparo. */
export interface Maquina { quem: Boneco; pronta: boolean; corda: number; rumo: number; gasto: number }
/** Sucata no chão do quintal, de um tipo só, que se vê antes do toque. Os ocultos só aparecem para quem tem torre. `lugar` é um ponto da planta. */
export interface Montinho { id: number; lugar: number; vale: number; oculto: boolean; feito: Material }

export interface Cidade {
  id: string; nome: string;
  /** Hora do aparelho em que a cidade foi vista pela última vez. É a única data de verdade: o resto são durações, por isso guardar na prateleira para o tempo. */
  visto: number;
  /** Milissegundos que a cidade já viveu. */
  relogio: number;
  /** Os três tipos de sucata na mão. São os mesmos recursos que as fábricas vão produzir. A pilha ainda não existe. */
  recursos: Record<Material, number> & { pilha: number };
  /** Bolinhas na mão e tudo o que já juntou. Sucata e bolinhas nunca se trocam. */
  catada: number; bolinhas: number; ganhas: number;
  sorte: number; proximo: number;
  areas: Partial<Record<AreaId, (Predio | null)[]>>;
  moradores: Morador[];
  /** Prontos, sentados no banco da oficina à espera de uma casa. Não pagam imposto. */
  esperando: Boneco[];
  /** A oficina da aba já foi construída? É a primeira coisa que o jogador levanta. */
  temOficina: boolean;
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
  /** Tempo até a próxima visita, quantas já fez na vida da cidade, o que aprontou na última e quantas cartas já falaram dela nesta partida. */
  snow: { espera: number; visitas: number; ultimas: string[]; cartas: number };
  /** O que já foi mostrado: primeiras vezes, avisos e metas batidas. */
  marcos: string[];
  foto: string;
  prefeitura: number;
  cartas: Carta[];
  /** Frases que já saíram, por brinquedo: cada uma só volta depois de todas as outras. */
  ditas: Partial<Record<Tipo, string[]>>;
  /** Zera a cada visita: quantas cartas já interromperam, quantos elogios vieram, que pares já fizeram pirraça e o tempo até a próxima cena. */
  partida: { cartas: number; elogios: number; pares: string[]; aberta: number; proxima: number };
  /** Com o jogo fechado: há quanto tempo e quantos cômodos já quebraram. */
  fora: { tempo: number; quebras: number };
  /** Quando cada missão em andamento começou a valer, quando cada uma foi cumprida e quantas cartas injustas o jogador resolveu. */
  missoes: { desde: Partial<Record<MissaoId, number>>; feitas: Partial<Record<MissaoId, number>>; injustas: number };
  // Lugares reservados para as próximas etapas. Ficam vazios até lá.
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
/** A sucata toda, dos três tipos. */
export const sucata = (c: Cidade): number => c.recursos.metal + c.recursos.pano + c.recursos.plastico;
export const saldo = (c: Cidade, m: Moeda): number => (m === 'sucata' ? sucata(c) : c.bolinhas);
export const podePagar = (c: Cidade, p: Preco): boolean => saldo(c, p.moeda) >= p.quanto;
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

// ---------- humor e imposto ----------
export type Clima = 'festa' | 'normal' | 'quebra' | 'greve';
export const clima = (m: Pick<Morador, 'humor' | 'greve'>): Clima => (m.greve || m.humor < HUMOR.greve ? 'greve' : m.humor < HUMOR.normal ? 'quebra' : m.humor < HUMOR.festa ? 'normal' : 'festa');
/** Quanto a função dele rende agora. */
export const rendimento = (m: Pick<Morador, 'humor' | 'greve'>): number => FUNCIONA[clima(m)];
/** Níveis de cômodo acima do primeiro, na casa toda. */
export const melhorias = (p: Predio): number => LISTA_DE_COMODOS.reduce((s, k) => s + p.comodos[k].nivel - 1, 0);
const comComodos = (p: Predio): number => 1 + IMPOSTO.porComodo * melhorias(p);
/** Quanto a casa vale por hora: o tamanho dela, sem contar quem mora nem como ele está. */
export const valorDaCasa = (area: AreaId, p: Predio): number => rendaDoNivel(area, p.nivel, p.tipo) * comComodos(p);
/** O imposto recomendado, em bolinhas por hora: valor da casa vezes o tipo do morador. */
export const recomendado = (area: AreaId, p: Predio, t: Tipo): number => valorDaCasa(area, p) * IMPOSTO.faixa[PERSONAGENS[t].imposto];
/** De quanto é cada 10%. Quem tem recomendado zero usa a conta do imposto baixo. */
export const baseDoImposto = (area: AreaId, p: Predio, t: Tipo): number => recomendado(area, p, t) || valorDaCasa(area, p) * IMPOSTO.faixa.baixo;
/** O que ele paga por hora, sem descontar o humor. */
export const impostoCobrado = (area: AreaId, p: Predio, m: Morador): number => baseDoImposto(area, p, m.tipo) * m.imposto;
/** O que chega de verdade à porta: o imposto, o humor e a manutenção. */
export function rendaDoPredio(c: Cidade, area: AreaId, p: Predio, n = predios(c).length): number { const m = abriga(p) ? moradorDe(c, p) : undefined; return m ? impostoCobrado(area, p, m) * PAGA[clima(m)] * liquido(c, n) : 0; }
/** Bolinhas por hora com o jogo aberto. */
export function rendaPorHora(c: Cidade): number { const l = predios(c); return l.reduce((s, { area, predio }) => s + rendaDoPredio(c, area, predio, l.length), 0); }
/** Sucata por hora de uma mineradora, e quanto cabe na caçamba dela. */
export const escavaPorHora = (nivel: number, aberto: boolean): number => (aberto ? MINERADORA.aberto : MINERADORA.fechado) * porNivel(nivel);
export const cacamba = (nivel: number): number => Math.round(escavaPorHora(nivel, false) * MINERADORA.horas);
/** O que espera um toque: bolinhas nas portas ou sucata nas caçambas. */
export const guardado = (c: Cidade, moeda: Moeda): number => predios(c).reduce((s, { predio }) => s + ((moeda === 'bolinhas') === abriga(predio) ? Math.floor(predio.guardado + 1e-6) : 0), 0);

/** Entra na conta. Sucata sem tipo dito se divide em três; o que não divide certo vai para o tipo que falta mais. */
export function receber(c: Cidade, moeda: Moeda, n: number, feito?: Material): number {
  if (moeda === 'bolinhas') { c.bolinhas += n; c.ganhas += n; return n; }
  if (feito) c.recursos[feito] += n;
  else { const parte = Math.floor(n / 3); for (const m of MATERIAIS) c.recursos[m] += parte; for (let i = parte * 3; i < n; i++) c.recursos[menos(c)]++; }
  c.catada += n;
  return n;
}
const menos = (c: Cidade): Material => MATERIAIS.reduce((a, b) => (c.recursos[b] < c.recursos[a] ? b : a));
/** Enquanto a cidade não tem robô, urso e palhaço, a construção deixa de lado o que o próximo deles vai precisar. */
const guardar = (c: Cidade): Receita => { const t = (['robo', 'urso', 'palhaco'] as const).find((x) => ![...c.moradores, ...c.esperando, ...c.oficina.map((s) => s.quem)].some((b) => b.tipo === x)); return t ? PERSONAGENS[t].receita : {}; };
/** Construção aceita qualquer sucata, e a conta sai do tipo que mais sobra: assim ela não leva o que um brinquedo ia precisar. */
export function pagar(c: Cidade, p: Preco): boolean {
  if (!podePagar(c, p)) return false;
  if (p.moeda === 'bolinhas') { c.bolinhas -= p.quanto; return true; }
  const g = guardar(c), folga = (m: Material) => (c.recursos[m] > 0 ? c.recursos[m] - (g[m] ?? 0) : -Infinity);
  for (let i = 0; i < p.quanto; i++) c.recursos[MATERIAIS.reduce((a, b) => (folga(b) > folga(a) ? b : a))]--;
  return true;
}
/** Uma receita pede cada tipo na medida certa. */
export type Receita = Partial<Record<Material, number>>;
export const temReceita = (c: Cidade, r: Receita): boolean => MATERIAIS.every((m) => c.recursos[m] >= (r[m] ?? 0));
export const faltaDaReceita = (c: Cidade, r: Receita): Receita => Object.fromEntries(MATERIAIS.flatMap((m) => { const f = Math.ceil((r[m] ?? 0) - c.recursos[m]); return f > 0 ? [[m, f]] : []; }));
export function gastar(c: Cidade, r: Receita): boolean { if (!temReceita(c, r)) return false; for (const m of MATERIAIS) c.recursos[m] -= r[m] ?? 0; return true; }

export function marcar(c: Cidade, m: string): boolean { if (c.marcos.includes(m)) return false; c.marcos.push(m); return true; }
/** Cidade que ganhou nome e mais nada. É quando o tutorial aparece sozinho: quem já mexeu só vê se pedir. */
export const semComeco = (c: Cidade): boolean => !c.marcos.includes('tutorial') && !c.monte.cavados && !c.catada && !c.temOficina;
/** Onde um morador mora. */
export const casaDe = (c: Cidade, id: number): Erguido | undefined => moradias(c).find((x) => x.predio.morador === id);
export const quebradosDaCasa = (p: Predio): ComodoId[] => LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou !== null);
/** O balde segura a goteira por um dia. */
export const incomoda = (c: Cidade, p: Predio, k: ComodoId): boolean => { const { quebrou: q, snow } = p.comodos[k]; return q !== null && !(snow && c.prefeitura < SNOW.pesaDesde) && !(k === 'telhado' && p.utensilios.includes('balde') && c.relogio - q < CASA.balde); };
/** Um número de 0 a 1 que só depende da cidade, da hora e do assunto. As regras do humor usam este dado, e não o do monte: assim, olhar a cidade aos pedaços não muda o que ia acontecer. */
export function dado(c: Cidade, quando: number, ...assunto: (number | string)[]): number {
  let h = 2166136261;
  for (const k of `${c.id}|${Math.round(quando / HUMOR.passo)}|${assunto.join('|')}`) h = Math.imul(h ^ k.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export type { DeSucata };
