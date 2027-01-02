// Os brinquedos: o que sai do monte, quem quebra, como se conserta e onde cada um vai morar.
import { CONSERTO, CORDA, FERRAMENTAS, MONTE, QUEBRA } from './precos.ts';
import { BRINQUEDOS, COISAS, ENFEITES, FEITO_DE, ORDEM_DOS_ESTRAGOS, type Estrago, type FerramentaId, type Forma, type Material, type Tipo } from './conteudo/index.ts';
import { escolher, receber, rendaPorHora, sortear, todos, type Boneco, type Cidade, type Maquina, type Servico } from './cidade.ts';
import { entrarNaVaga, proximoAChegar, vagaOcupada } from './chegadas.ts';
import { permitidos, pessoaDe } from './conteudo/pessoas.ts';
import { nasceMorador } from './casa.ts';
import { alistar } from './quartel.ts';

/** Quanto a oficina recebe por este serviço. */
export const valorDoConserto = (c: Cidade, estragos: readonly Estrago[]): number => estragos.reduce((s, e) => s + Math.max(CONSERTO.minimo, Math.round(rendaPorHora(c) * CONSERTO.horas[e])), 0);

/** O que sai dos primeiros punhados: só sucata, que é o que falta no começo. O último traz o Trambolho, que enche o monte outra vez. */
const PRIMEIRO_DIA: ('maquina' | null)[] = [null, null, null, null, null, null, null, null, null, null, 'maquina'];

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
/** Um brinquedo novo, com nome, mania e cor que ninguém perto tem. */
export function criarBoneco(c: Cidade, tipo: Tipo): Boneco {
  const B = BRINQUEDOS[tipo], usados = new Set([...todos(c), ...c.oficina.map((s) => s.quem), ...(c.maquina ? [c.maquina.quem] : [])].map((b) => b.nome)), livres = B.nomes.filter((n) => !usados.has(n)), preferidos = livres.filter((n) => B.nomes.indexOf(n) < 4);
  // nada de dois iguais lado a lado: cor e enfeite saem dos menos usados
  const daCasa = todos(c).filter((b) => b.tipo === tipo), menos = <T,>(l: readonly T[], conta: (x: T) => number): T => { const m = Math.min(...l.map(conta)); return escolher(c, l.filter((x) => conta(x) === m)); };
  const esquema = menos(B.cores, (e) => daCasa.filter((b) => JSON.stringify(b.cores) === JSON.stringify(e)).length);
  const id = c.proximo++, nome = escolher(c, preferidos.length ? preferidos : livres.length ? livres : B.nomes), quem = pessoaDe(tipo, nome);
  return { id, tipo, nome, ...quem, mania: Math.floor(sortear(c) * B.manias.length), tom: Math.round((sortear(c) - 0.5) * 7), cores: { ...esquema }, enfeite: menos(permitidos(ENFEITES, { ...quem, nome }), (e) => daCasa.filter((b) => b.enfeite === e).length), raridade: 'feira' };
}
/** Quem bate à porta traz um defeito só no começo: a primeira vez é para dar gosto. */
export const estragosDaChegada = (c: Cidade, t: Tipo): Estrago[] => { const l = sortearEstragos(c, t); return c.moradores.length < 3 ? l.slice(0, 1) : l.slice(0, 2); };
export const novoServico = (c: Cidade, origem: Servico['origem'], quem: Boneco, estragos: Estrago[]): Servico => { const s: Servico = { id: c.proximo++, origem, quem, estragos, feitos: [] }; c.oficina.push(s); return s; };
/** Um morador apronta e precisa de reparo. No máximo um de cada vez, e sempre deixa lugar para brinquedo novo na fila.
 *  Brinquedo de feira é de sucata: cansa antes dos outros, mas aparece com metade dos defeitos. */
export function enguicar(c: Cidade): Boneco | null {
  c.enguico = CONSERTO.enguico;
  const fragil = (b: Boneco) => b.raridade === 'feira', l = c.moradores.filter((m) => m.levado === null && c.relogio - m.consertado > CONSERTO.descanso * (fragil(m) ? 1 : QUEBRA.forte));
  if (!l.length || filaCheia(c) || c.oficina.some((s) => s.origem === 'morador')) return null;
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
export type Achado = { que: 'sucata'; quantas: number; coisa: string; forma: Forma; feito: Material } | { que: 'brinquedo' | 'maquina'; servico: Servico; coisa: string; forma: Forma };
export const filaCheia = (c: Cidade): boolean => c.oficina.filter((s) => s.origem === 'monte' || s.origem === 'morador').length >= CONSERTO.fila;
/** O que vai sair no próximo punhado: o tipo aparece em cima do monte antes do toque. */
const coisaDaVez = (vez: number) => COISAS[(vez * 7 + 3) % COISAS.length];
export const feitoDoMonte = (c: Cidade): Material | null => (c.monte.punhados > 0 ? FEITO_DE[coisaDaVez(c.monte.cavados)[1]] : null);
/** Tira um punhado do monte. Sem punhado, não acontece nada. */
export function cavar(c: Cidade): Achado | null {
  const m = c.monte;
  if (m.punhados <= 0) return null;
  const vez = m.cavados, roteiro = vez < PRIMEIRO_DIA.length ? PRIMEIRO_DIA[vez] : undefined, [coisa, forma] = coisaDaVez(vez);
  m.punhados--; m.cavados++;
  if (roteiro === 'maquina') {
    const quem: Boneco = { ...criarBoneco(c, 'robo'), nome: 'Trambolho', cores: {}, enfeite: 'nenhum', tom: 0 };
    c.maquina = { quem, pronta: false, corda: 0, rumo: 0, gasto: 0 };
    return { que: 'maquina', servico: novoServico(c, 'maquina', quem, ['desmontado']), coisa, forma };
  }
  m.seco++;
  const vem = roteiro === undefined && m.seco >= MONTE.brinquedoACada && c.temOficina && !vagaOcupada(c) ? proximoAChegar(c) : null;
  // quem sai do monte não vai mais embora: ocupa a vaga da oficina e fica
  if (vem) { m.seco = 0; return { que: 'brinquedo', servico: entrarNaVaga(c, vem), coisa, forma }; }
  const [de, ate] = MONTE.sucata, feito = FEITO_DE[forma];
  return { que: 'sucata', quantas: receber(c, 'sucata', roteiro === null ? ate : de + Math.floor(sortear(c) * (ate - de + 1)), feito), coisa, forma, feito };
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
export type Entrega = { que: 'espera' | 'paga' | 'maquina' | 'quartel' } & { bolinhas: number; sucata: number };
/** O serviço acabou. Quem chegou ou foi fabricado senta no banco até o jogador escolher a casa; soldado vai para o quartel; morador volta para casa; ninguém vai embora. */
export function entregar(c: Cidade, id: number): Entrega | null {
  const i = c.oficina.findIndex((s) => s.id === id), s = c.oficina[i];
  if (!s || faltaConsertar(s).length) return null;
  c.oficina.splice(i, 1);
  c.consertos++;
  if (s.origem === 'fabrica' && s.quem.tipo === 'soldado') { alistar(c, s.quem); return { que: 'quartel', bolinhas: 0, sucata: 0 }; }
  if (s.origem === 'fabrica' || s.origem === 'chegada' || s.origem === 'monte') { c.esperando.push(nasceMorador(c, s.quem)); return { que: 'espera', bolinhas: 0, sucata: 0 }; }
  const sucata = receber(c, 'sucata', s.estragos.length * CONSERTO.sobra);
  if (s.origem === 'maquina') { if (c.maquina) c.maquina.pronta = true; return { que: 'maquina', bolinhas: 0, sucata }; }
  const valor = valorDoConserto(c, s.estragos);
  if (s.origem === 'morador') { const m = c.moradores.find((x) => x.id === s.quem.id); if (m) { m.consertado = c.relogio; m.cores = { ...s.quem.cores }; } return { que: 'paga', bolinhas: receber(c, 'bolinhas', valor), sucata }; }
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
