// Os brinquedos: o que sai do monte, quem quebra, como se conserta e onde cada um vai morar.
import { ABAS, CONSERTO, CORDA, FERRAMENTAS, MONTE, QUEBRA, SNOW } from './precos.ts';
import { BRINQUEDOS, COISAS, ENFEITES, ORDEM_DOS_ESTRAGOS, TIPOS, type Estrago, type FerramentaId, type Forma, type Tipo } from './conteudo.ts';
import { abasAbertas, escolher, lotesLivres, moradias, receber, rendaPorHora, sortear, type Boneco, type Cidade, type Maquina, type Servico } from './cidade.ts';
import type { AreaId } from './precos.ts';
import { mudar } from './obras.ts';

export const podeMorar = (c: Cidade, t: Tipo): boolean => c.prefeitura >= BRINQUEDOS[t].moraDesde;
/** Quantos brinquedos ainda podem ficar: as moradias vazias e, enquanto a cidade tiver para onde crescer, uma fila curta esperando casa. */
export const vagas = (c: Cidade): number => moradias(c).filter((x) => x.predio.morador === null).length + Math.min(CONSERTO.espera, lotesLivres(c).length + (ABAS.length - abasAbertas(c)) * 4) - c.esperando.length;
/** Quanto a oficina recebe por este serviço. */
export const valorDoConserto = (c: Cidade, estragos: readonly Estrago[]): number => estragos.reduce((s, e) => s + Math.max(CONSERTO.minimo, Math.round(rendaPorHora(c) * CONSERTO.horas[e])), 0);

/** O que sai dos primeiros punhados, para a primeira partida ensinar uma coisa de cada vez. */
const PRIMEIRO_DIA: (Tipo | 'maquina' | 'qualquer' | null)[] = [null, null, 'urso', null, 'palhaco', null, null, 'maquina', null, 'qualquer', null];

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
/** Um morador apronta e precisa de reparo. No máximo um de cada vez, e sempre deixa lugar para brinquedo novo na fila.
 *  Brinquedo de feira é de sucata: cansa antes dos outros, mas aparece com metade dos defeitos. */
export function enguicar(c: Cidade): Boneco | null {
  c.enguico = CONSERTO.enguico;
  const fragil = (b: Boneco) => b.raridade === 'feira', l = c.moradores.filter((m) => c.relogio - m.consertado > CONSERTO.descanso * (fragil(m) ? 1 : QUEBRA.forte));
  if (!l.length || c.oficina.length >= CONSERTO.fila || c.oficina.some((s) => s.origem === 'morador')) return null;
  const m = escolher(c, l), possiveis = estragosPossiveis(c, m.tipo).filter((e) => e !== 'desbotado'), sai: Estrago[] = [];
  while (sai.length < Math.min(possiveis.length, fragil(m) ? 1 : QUEBRA.forte)) sai.push(escolher(c, possiveis.filter((e) => !sai.includes(e))));
  novoServico(c, 'morador', m, emOrdem(sai));
  return m;
}
export function quebrarMaquina(c: Cidade, m: Maquina): void {
  m.gasto = 0; m.pronta = false;
  // conserto da máquina não disputa vaga com os outros
  novoServico(c, 'maquina', m.quem, emOrdem(c.ferramentas.includes('martelo') && sortear(c) < 0.6 ? ['amassado'] : ['desmontado']));
}

// ---------- o monte grande ----------
export type Achado = { que: 'sucata'; quantas: number; coisa: string; forma: Forma } | { que: 'brinquedo' | 'maquina'; servico: Servico; coisa: string; forma: Forma };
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
  const [de, ate] = MONTE.sucata;
  return { que: 'sucata', quantas: receber(c, 'sucata', roteiro === null ? ate : de + Math.floor(sortear(c) * (ate - de + 1))), coisa, forma };
}
/** Enquanto há onde morar, vêm mais brinquedos que podem ficar; depois, vem de tudo. */
function tipoDaVez(c: Cidade): Tipo {
  const moram = TIPOS.filter((t) => podeMorar(c, t)), visita = TIPOS.filter((t) => !podeMorar(c, t)), gente = [...c.moradores, ...c.esperando, ...c.oficina.map((s) => s.quem)];
  if (visita.length && sortear(c) < (vagas(c) > 0 ? 0.15 : 0.4)) return escolher(c, visita);
  const conta = (t: Tipo) => gente.filter((b) => b.tipo === t).length, menor = Math.min(...moram.map(conta));
  return sortear(c) < 0.7 ? escolher(c, moram.filter((t) => conta(t) === menor)) : escolher(c, moram);
}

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

/** `sucata` são as peças que sobraram na bancada. */
export type Entrega = ({ que: 'mora'; area: AreaId; lote: number } | { que: 'espera' | 'paga' | 'maquina' }) & { bolinhas: number; sucata: number };
/** O serviço acabou: o brinquedo vai morar, espera uma casa ou paga e vai embora. */
export function entregar(c: Cidade, id: number): Entrega | null {
  const i = c.oficina.findIndex((s) => s.id === id), s = c.oficina[i];
  if (!s || faltaConsertar(s).length) return null;
  c.oficina.splice(i, 1);
  c.consertos++;
  const sucata = receber(c, 'sucata', s.estragos.length * CONSERTO.sobra);
  if (s.origem === 'maquina') { if (c.maquina) c.maquina.pronta = true; return { que: 'maquina', bolinhas: 0, sucata }; }
  const valor = valorDoConserto(c, s.estragos);
  if (s.origem === 'morador') { const m = c.moradores.find((x) => x.id === s.quem.id); if (m) { m.consertado = c.relogio; m.cores = { ...s.quem.cores }; } return { que: 'paga', bolinhas: receber(c, 'bolinhas', valor), sucata }; }
  if (podeMorar(c, s.quem.tipo) && vagas(c) > 0) {
    const vazia = moradias(c).find((x) => x.predio.morador === null);
    if (!vazia) { c.esperando.push(s.quem); return { que: 'espera', bolinhas: 0, sucata }; }
    mudar(c, s.quem, vazia.predio, vazia.area);
    return { que: 'mora', area: vazia.area, lote: vazia.lote, bolinhas: 0, sucata };
  }
  return { que: 'paga', bolinhas: receber(c, 'bolinhas', valor), sucata };
}
export function pintar(b: Boneco, pedaco: string, cor: string | null): void { if (cor) b.cores[pedaco] = cor; else delete b.cores[pedaco]; }
export function batizar(b: Boneco, nome: string): void { const n = nome.replace(/\s+/g, ' ').trim().slice(0, 16); if (n) b.nome = n; }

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
  return receber(c, 'sucata', SNOW.sucata);
}
