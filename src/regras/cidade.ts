// As regras da cidade: o que cada ação faz com as bolinhas, os moradores e o tempo. Nada aqui sabe desenhar.
import { AREAS, CONSERTO, CORDA, FERRAMENTAS, HORA, MINUTO, MONTE, NIVEL, RENDA, SNOW, type AreaId } from './precos.ts';
import { BRINQUEDOS, COISAS, ENFEITES, ORDEM_DOS_ESTRAGOS, TIPOS, type Enfeite, type Estrago, type FerramentaId, type Forma, type ModeloDeCasa, type Raridade, type Tipo } from './conteudo.ts';

/** Um brinquedo com nome próprio. `cores` guarda só os pedaços pintados. */
export interface Boneco { id: number; tipo: Tipo; nome: string; mania: number; tom: number; cores: Partial<Record<string, string>>; enfeite: Enfeite; raridade: Raridade }
/** `consertado` é a hora da cidade em que ele passou pela oficina. */
export interface Morador extends Boneco { consertado: number }
/** `guardado` são as bolinhas esperando na porta. */
export interface Casa { modelo: ModeloDeCasa; nivel: number; morador: number | null; guardado: number }
/** Um conserto esperando na oficina. `feitos` lembra o que já ficou pronto, para dar para parar no meio. */
export interface Servico { id: number; origem: 'monte' | 'morador' | 'maquina'; quem: Boneco; estragos: Estrago[]; feitos: Estrago[] }
/** `corda` é o tempo de mola que falta; `rumo`, quanto do próximo punhado ele já juntou; `voltas`, cordas inteiras desde o último reparo. */
export interface Maquina { quem: Boneco; pronta: boolean; corda: number; rumo: number; gasto: number }

export interface Cidade {
  id: string; nome: string;
  /** Hora do aparelho em que a cidade foi vista pela última vez. É a única data de verdade: o resto são durações, por isso guardar na prateleira para o tempo. */
  visto: number;
  /** Milissegundos que a cidade já viveu. */
  relogio: number;
  bolinhas: number; ganhas: number;
  sorte: number; proximo: number;
  areas: Partial<Record<AreaId, (Casa | null)[]>>;
  moradores: Morador[];
  /** Consertados que esperam uma casa. */
  esperando: Boneco[];
  oficina: Servico[];
  monte: { punhados: number; cavados: number; seco: number };
  maquina: Maquina | null;
  ferramentas: FerramentaId[];
  /** Estragos que o jogador já consertou alguma vez, e quantos consertos fez. */
  sabe: Estrago[]; consertos: number;
  enguico: number;
  snow: { espera: number; restam: number };
  /** O que já foi mostrado: primeiras vezes, avisos e metas batidas. */
  marcos: string[];
  foto: string;
  // Lugares reservados para as próximas etapas. Ficam vazios até lá.
  prefeitura: number;
  recursos: { plastico: number; metal: number; pano: number; pilha: number };
  energia: { paineis: number; baterias: number };
  profissoes: unknown[]; vizinhos: unknown[]; amigos: unknown[]; exercito: unknown[]; investimentos: unknown[]; emprestimos: unknown[]; catastrofes: unknown[];
}

/** O que sai dos primeiros punhados, para a primeira partida ensinar uma coisa de cada vez. */
const PRIMEIRO_DIA: (Tipo | 'maquina' | 'qualquer' | null)[] = [null, null, 'urso', null, 'palhaco', null, null, 'maquina', null, 'qualquer', null];

/** Sorteio que mora na cidade: fechar e abrir o jogo não muda o que ia sair do monte. */
export function sortear(c: Cidade): number { c.sorte = (c.sorte * 16807) % 2147483647; return (c.sorte - 1) / 2147483646; }
const escolher = <T,>(c: Cidade, l: readonly T[]): T => l[Math.floor(sortear(c) * l.length)];

export function novaCidade(id: string, nome: string, agora: number, semente = agora): Cidade {
  return {
    id, nome, visto: agora, relogio: 0, bolinhas: 0, ganhas: 0, sorte: (Math.floor(Math.abs(semente)) % 2147483645) + 1, proximo: 1,
    areas: { caixa: Array.from({ length: AREAS.caixa.lotes }, () => null) }, moradores: [], esperando: [], oficina: [], monte: { punhados: MONTE.comeco, cavados: 0, seco: 0 }, maquina: null,
    ferramentas: (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !FERRAMENTAS[f]), sabe: [], consertos: 0, enguico: CONSERTO.enguico, snow: { espera: SNOW.espera * 0.6, restam: SNOW.porVisita }, marcos: [], foto: '',
    prefeitura: 1, recursos: { plastico: 0, metal: 0, pano: 0, pilha: 0 }, energia: { paineis: 0, baterias: 0 }, profissoes: [], vizinhos: [], amigos: [], exercito: [], investimentos: [], emprestimos: [], catastrofes: [],
  };
}

// ---------- contas ----------
export const precoDaCasa = (area: AreaId, nivel = 1): number => Math.round(AREAS[area].preco * NIVEL.encarece ** (nivel - 1));
export const rendaDoNivel = (area: AreaId, nivel: number): number => AREAS[area].renda * nivel * NIVEL.rende ** (nivel - 1);
/** Todas as casas, com a área e o lote de cada uma. */
export function casas(c: Cidade): { area: AreaId; lote: number; casa: Casa }[] {
  return (Object.keys(c.areas) as AreaId[]).flatMap((area) => c.areas[area]!.flatMap((casa, lote) => (casa ? [{ area, lote, casa }] : [])));
}
/** Parte da renda que sobra depois da manutenção. */
const liquido = (c: Cidade, n: number): number => (c.prefeitura >= RENDA.manutencaoDesde ? Math.max(0, 1 - RENDA.manutencao * n) : 1);
export function rendaDaCasa(c: Cidade, area: AreaId, casa: Casa, n = casas(c).length): number { return casa.morador === null ? 0 : rendaDoNivel(area, casa.nivel) * liquido(c, n); }
/** Bolinhas por hora com o jogo aberto. */
export function rendaPorHora(c: Cidade): number { const l = casas(c); return l.reduce((s, { area, casa }) => s + rendaDaCasa(c, area, casa, l.length), 0); }
export const moradorDe = (c: Cidade, casa: Casa | null | undefined): Morador | undefined => (casa?.morador == null ? undefined : c.moradores.find((m) => m.id === casa.morador));
export const lotesVagos = (c: Cidade): number => Object.values(c.areas).reduce((s, l) => s + l.filter((x) => !x || x.morador === null).length, 0);
/** Quantos brinquedos ainda cabem morando aqui, descontando quem já está na fila da casa própria. */
export const vagas = (c: Cidade): number => lotesVagos(c) - c.esperando.length;
export const podeMorar = (c: Cidade, t: Tipo): boolean => c.prefeitura >= BRINQUEDOS[t].moraDesde;
/** Quanto a oficina recebe por este serviço. */
export const valorDoConserto = (c: Cidade, estragos: readonly Estrago[]): number => estragos.reduce((s, e) => s + Math.max(CONSERTO.minimo, Math.round(rendaPorHora(c) * CONSERTO.horas[e])), 0);
const receber = (c: Cidade, n: number): number => { c.bolinhas += n; c.ganhas += n; return n; };

// ---------- tempo ----------
export interface Passagem {
  /** Tempo que passou, aluguel que entrou, punhados que chegaram e se a corda acabou no caminho. */
  tempo: number; aluguel: number; punhados: number; parou: boolean; enguicou: Boneco | null;
}
/** Leva a cidade até `agora`. Com o jogo fechado, o aluguel rende menos; a máquina só depende da corda. */
export function passar(c: Cidade, agora: number, aberto: boolean): Passagem {
  const tempo = Math.max(0, agora - c.visto), saida: Passagem = { tempo, aluguel: 0, punhados: 0, parou: false, enguicou: null };
  c.visto = agora;
  if (!tempo) return saida;
  c.relogio += tempo;
  const l = casas(c), k = (tempo / HORA) * (aberto ? 1 : RENDA.fechado);
  for (const { area, casa } of l) { const n = rendaDaCasa(c, area, casa, l.length) * k; casa.guardado += n; saida.aluguel += n; }
  const m = c.maquina;
  if (m?.pronta && m.corda > 0) {
    const anda = Math.min(tempo, m.corda);
    m.corda -= anda; m.gasto += anda; m.rumo += anda;
    const n = Math.floor(m.rumo / CORDA.punhado);
    m.rumo -= n * CORDA.punhado;
    saida.punhados = Math.min(n, Math.max(0, MONTE.cabe - c.monte.punhados));
    c.monte.punhados += saida.punhados;
    saida.parou = m.corda <= 0;
    if (saida.parou && m.gasto >= CONSERTO.maquinaACada * CORDA.cheia) quebrarMaquina(c, m);
  }
  c.enguico -= tempo;
  if (c.enguico <= 0) saida.enguicou = enguicar(c);
  c.snow.espera = Math.max(0, c.snow.espera - tempo);
  return saida;
}

// ---------- quem quebra o quê ----------
/** Estragos que o jogador consegue consertar neste brinquedo, com as ferramentas que tem. */
export function estragosPossiveis(c: Cidade, t: Tipo): Estrago[] { const tem = (e: Estrago) => FERRAMENTA_DE[e].every((f) => c.ferramentas.includes(f)); return BRINQUEDOS[t].estragos.filter(tem); }
const FERRAMENTA_DE: Record<Estrago, FerramentaId[]> = { sujo: ['esponja'], desmontado: ['maos'], amassado: ['martelo'], descosturado: ['agulha'], frouxo: ['chave'], emperrado: ['maos'], desbotado: ['tintas'] };
const emOrdem = (l: Estrago[]): Estrago[] => ORDEM_DOS_ESTRAGOS.filter((e) => l.includes(e));
function sortearEstragos(c: Cidade, t: Tipo): Estrago[] {
  const l = estragosPossiveis(c, t), novos = l.filter((e) => !c.sabe.includes(e)), quantos = Math.min(l.length, c.consertos < 3 ? 1 + Math.floor(sortear(c) * 1.4) : sortear(c) < 0.3 ? 1 : sortear(c) < 0.65 ? 2 : 3), sai: Estrago[] = [];
  // o que o jogador nunca consertou aparece primeiro: ferramenta nova estreia logo
  while (sai.length < quantos) { const falta = (sai.length ? l : novos.length ? novos : l).filter((e) => !sai.includes(e)); sai.push(escolher(c, falta)); }
  return emOrdem(sai);
}
function criarBoneco(c: Cidade, tipo: Tipo): Boneco {
  const B = BRINQUEDOS[tipo], usados = new Set([...c.moradores, ...c.esperando, ...c.oficina.map((s) => s.quem), ...(c.maquina ? [c.maquina.quem] : [])].map((b) => b.nome)), livres = B.nomes.filter((n) => !usados.has(n));
  // nada de dois iguais lado a lado: cor e enfeite saem dos menos usados
  const daCasa = [...c.moradores, ...c.esperando].filter((b) => b.tipo === tipo), menos = <T,>(l: readonly T[], conta: (x: T) => number): T => { const m = Math.min(...l.map(conta)); return escolher(c, l.filter((x) => conta(x) === m)); };
  const esquema = menos(B.cores, (e) => daCasa.filter((b) => JSON.stringify(b.cores) === JSON.stringify(e)).length);
  return { id: c.proximo++, tipo, nome: escolher(c, livres.length ? livres : B.nomes), mania: Math.floor(sortear(c) * B.manias.length), tom: Math.round((sortear(c) - 0.5) * 7), cores: { ...esquema }, enfeite: menos(ENFEITES, (e) => daCasa.filter((b) => b.enfeite === e).length), raridade: 'feira' };
}
const novoServico = (c: Cidade, origem: Servico['origem'], quem: Boneco, estragos: Estrago[]): Servico => { const s: Servico = { id: c.proximo++, origem, quem, estragos, feitos: [] }; c.oficina.push(s); return s; };
/** Um morador apronta e precisa de reparo. No máximo um de cada vez, e sempre deixa lugar para brinquedo novo na fila. */
function enguicar(c: Cidade): Boneco | null {
  c.enguico = CONSERTO.enguico;
  const l = c.moradores.filter((m) => c.relogio - m.consertado > CONSERTO.descanso);
  if (!l.length || c.oficina.length >= CONSERTO.fila || c.oficina.some((s) => s.origem === 'morador')) return null;
  const m = escolher(c, l);
  novoServico(c, 'morador', m, emOrdem([escolher(c, estragosPossiveis(c, m.tipo).filter((e) => e !== 'desbotado'))]));
  return m;
}
function quebrarMaquina(c: Cidade, m: Maquina): void {
  m.gasto = 0; m.pronta = false;
  // conserto da máquina não disputa vaga com os outros
  novoServico(c, 'maquina', m.quem, emOrdem(c.ferramentas.includes('martelo') && sortear(c) < 0.6 ? ['amassado'] : ['desmontado']));
}

// ---------- ações do jogador ----------
export type Achado = { que: 'bolinhas'; quantas: number; coisa: string; forma: Forma } | { que: 'brinquedo' | 'maquina'; servico: Servico; coisa: string; forma: Forma };
export const filaCheia = (c: Cidade): boolean => c.oficina.filter((s) => s.origem !== 'maquina').length >= CONSERTO.fila;
/** Tira um punhado do monte. Sem punhado, não acontece nada. */
export function cavar(c: Cidade): Achado | null {
  const m = c.monte;
  if (m.punhados <= 0) return null;
  const vez = m.cavados, roteiro = vez < PRIMEIRO_DIA.length ? PRIMEIRO_DIA[vez] : undefined, [coisa, forma] = COISAS[(vez * 7 + 3) % COISAS.length];
  m.punhados--; m.cavados++;
  if (roteiro === 'maquina') {
    const quem: Boneco = { ...criarBoneco(c, 'robo'), nome: 'Trambolho', cores: {}, enfeite: 'nenhum', tom: 0 };
    c.maquina = { quem, pronta: false, corda: 0, rumo: 0, gasto: 0 };
    return { que: 'maquina', servico: novoServico(c, 'maquina', quem, ['desmontado']), coisa, forma };
  }
  m.seco++;
  if (roteiro || (roteiro === undefined && m.seco >= MONTE.brinquedoACada && !filaCheia(c))) {
    m.seco = 0;
    // os dois primeiros moradores são os de sempre, com um estrago fácil cada; o terceiro já é sorteado entre os que podem morar
    const classico = roteiro === 'urso' || roteiro === 'palhaco', tipo = classico ? roteiro : roteiro === 'qualquer' ? escolher(c, TIPOS.filter((t) => podeMorar(c, t))) : tipoDaVez(c), quem = criarBoneco(c, tipo);
    if (classico) Object.assign(quem, { cores: {}, enfeite: 'nenhum', tom: 0 });
    return { que: 'brinquedo', servico: novoServico(c, 'monte', quem, roteiro === 'urso' ? ['sujo', 'descosturado'] : roteiro === 'palhaco' ? ['frouxo'] : sortearEstragos(c, tipo)), coisa, forma };
  }
  const primeira = MONTE.primeiras[PRIMEIRO_DIA.slice(0, vez).filter((x) => !x).length], n = roteiro === null ? primeira : Math.max(MONTE.minimo, (rendaPorHora(c) * MONTE.minutos * MINUTO) / HORA);
  return { que: 'bolinhas', quantas: receber(c, roteiro === null ? n : Math.max(1, Math.round(n * (0.6 + 0.8 * sortear(c))))), coisa, forma };
}
/** Enquanto há lote vazio, vêm mais brinquedos que podem morar; depois, vem de tudo. */
function tipoDaVez(c: Cidade): Tipo {
  const moram = TIPOS.filter((t) => podeMorar(c, t)), visita = TIPOS.filter((t) => !podeMorar(c, t)), gente = [...c.moradores, ...c.esperando, ...c.oficina.map((s) => s.quem)];
  if (visita.length && sortear(c) < (vagas(c) > 0 ? 0.25 : 0.4)) return escolher(c, visita);
  const conta = (t: Tipo) => gente.filter((b) => b.tipo === t).length, menor = Math.min(...moram.map(conta));
  return sortear(c) < 0.7 ? escolher(c, moram.filter((t) => conta(t) === menor)) : escolher(c, moram);
}

export function construir(c: Cidade, area: AreaId, lote: number, modelo: ModeloDeCasa): Casa | null {
  const l = c.areas[area], preco = precoDaCasa(area);
  if (!l || lote < 0 || lote >= l.length || l[lote] || c.bolinhas < preco) return null;
  c.bolinhas -= preco;
  const casa: Casa = (l[lote] = { modelo, nivel: 1, morador: null, guardado: 0 });
  const b = c.esperando.shift();
  if (b) mudar(c, b, casa, area);
  return casa;
}
/** Muda para a casa nova e paga o primeiro aluguel na hora. */
function mudar(c: Cidade, b: Boneco, casa: Casa, area: AreaId): void {
  c.moradores.push({ ...b, consertado: c.relogio });
  casa.morador = b.id;
  casa.guardado += rendaDoNivel(area, casa.nivel);
}
/** Esvazia a porta da casa. O pedaço de bolinha que sobra continua lá. */
export function recolher(c: Cidade, area: AreaId, lote: number): number {
  const casa = c.areas[area]?.[lote], n = casa ? Math.floor(casa.guardado + 1e-6) : 0;
  if (!casa || n < 1) return 0;
  casa.guardado = Math.max(0, casa.guardado - n);
  return receber(c, n);
}
export const naPorta = (c: Cidade): number => casas(c).reduce((s, { casa }) => s + Math.floor(casa.guardado + 1e-6), 0);

export function comprar(c: Cidade, f: FerramentaId): boolean {
  const p = FERRAMENTAS[f];
  if (c.ferramentas.includes(f) || c.bolinhas < p) return false;
  c.bolinhas -= p;
  c.ferramentas.push(f);
  return true;
}

/** Marca um estrago como resolvido. Devolve o próximo, ou null quando acabou. */
export function consertar(c: Cidade, id: number, e: Estrago): Estrago | null {
  const s = c.oficina.find((x) => x.id === id);
  if (!s) return null;
  if (s.estragos.includes(e) && !s.feitos.includes(e)) s.feitos.push(e);
  if (!c.sabe.includes(e)) c.sabe.push(e);
  return faltaConsertar(s)[0] ?? null;
}
export const faltaConsertar = (s: Servico): Estrago[] => s.estragos.filter((e) => !s.feitos.includes(e));

export type Entrega = { que: 'mora'; area: AreaId; lote: number; bolinhas: number } | { que: 'espera'; bolinhas: number } | { que: 'paga'; bolinhas: number } | { que: 'maquina'; bolinhas: 0 };
/** O serviço acabou: o brinquedo vai morar, espera uma casa ou paga e vai embora. */
export function entregar(c: Cidade, id: number): Entrega | null {
  const i = c.oficina.findIndex((s) => s.id === id), s = c.oficina[i];
  if (!s || faltaConsertar(s).length) return null;
  c.oficina.splice(i, 1);
  c.consertos++;
  if (s.origem === 'maquina') { if (c.maquina) c.maquina.pronta = true; return { que: 'maquina', bolinhas: 0 }; }
  const valor = valorDoConserto(c, s.estragos);
  if (s.origem === 'morador') { const m = c.moradores.find((x) => x.id === s.quem.id); if (m) { m.consertado = c.relogio; m.cores = { ...s.quem.cores }; } return { que: 'paga', bolinhas: receber(c, valor) }; }
  if (podeMorar(c, s.quem.tipo) && vagas(c) > 0) {
    const vazia = casas(c).find((x) => x.casa.morador === null);
    if (!vazia) { c.esperando.push(s.quem); return { que: 'espera', bolinhas: 0 }; }
    mudar(c, s.quem, vazia.casa, vazia.area);
    return { que: 'mora', area: vazia.area, lote: vazia.lote, bolinhas: 0 };
  }
  return { que: 'paga', bolinhas: receber(c, valor) };
}
export function pintar(b: Boneco, pedaco: string, cor: string | null): void { if (cor) b.cores[pedaco] = cor; else delete b.cores[pedaco]; }

/** Dá voltas na chave. Devolve quanto tempo de corda entrou; zero quando a mola já está cheia. */
export function darCorda(c: Cidade, voltas: number): number {
  const m = c.maquina;
  if (!m?.pronta) return 0;
  const antes = m.corda;
  m.corda = Math.min(CORDA.cheia, m.corda + (voltas * CORDA.cheia) / CORDA.voltas);
  return m.corda - antes;
}

/** A Snow só aparece com lixo na boca de tempos em tempos, e um número contado de vezes por visita. */
export const snowPronta = (c: Cidade): boolean => c.snow.restam > 0 && c.snow.espera <= 0;
export function derrubar(c: Cidade): number {
  if (c.snow.restam <= 0) return 0;
  c.snow.restam--; c.snow.espera = SNOW.espera;
  return receber(c, Math.max(SNOW.minimo, Math.round((rendaPorHora(c) * SNOW.minutos * MINUTO) / HORA)));
}
/** Começo de uma visita: a Snow volta a ter o que carregar. */
export function abrir(c: Cidade): void { c.snow.restam = SNOW.porVisita; c.snow.espera = Math.min(c.snow.espera, SNOW.espera * 0.4); }

export function batizar(b: Boneco, nome: string): void { const n = nome.replace(/\s+/g, ' ').trim().slice(0, 16); if (n) b.nome = n; }
/** Primeira vez que algo acontece nesta cidade. */
/** Cidade que ganhou nome e mais nada. É quando o tutorial aparece sozinho: quem já cavou só vê se pedir. */
export const semComeco = (c: Cidade): boolean => !c.marcos.includes('tutorial') && !c.monte.cavados && !c.moradores.length;
export function marcar(c: Cidade, m: string): boolean { if (c.marcos.includes(m)) return false; c.marcos.push(m); return true; }

/** O próximo passo à vista. O jogo sem fim precisa sempre de um. */
export type Passo = 'cavar' | 'consertar' | 'construir' | 'recolher' | 'corda' | 'juntar' | 'voltar';
export function proximoPasso(c: Cidade): Passo {
  const m = c.maquina, vazio = c.areas.caixa!.some((x) => !x);
  if (m?.pronta && m.corda <= 0) return 'corda';
  if (c.esperando.length && vazio) return c.bolinhas >= precoDaCasa('caixa') ? 'construir' : naPorta(c) > 0 ? 'recolher' : c.monte.punhados > 0 ? 'cavar' : 'juntar';
  if (c.oficina.length) return 'consertar';
  if (naPorta(c) >= Math.max(5, rendaPorHora(c) * 0.25)) return 'recolher';
  if (c.monte.punhados > 0) return 'cavar';
  return m?.pronta ? 'voltar' : 'juntar';
}
