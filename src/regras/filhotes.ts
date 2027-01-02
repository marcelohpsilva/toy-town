// Os filhotes: chegam pelo correio, numa caixinha com furos, quando o quarto é reformado. Aprontam por um dia, crescem e pedem um rumo.
import { COMODO, FILHOTE, HUMOR } from './precos.ts';
import { BRINQUEDOS, ehTrabalhador, type Classe, type Tipo } from './conteudo/index.ts';
import { dado, moradias, nivelInteiro, todos, type Boneco, type Cidade, type Endereco, type Erguido, type Morador } from './cidade.ts';
import { acertar, nomeDeFilhote, pessoaDe } from './conteudo/pessoas.ts';
import { nasceMorador } from './casa.ts';
import { chegou } from './fabrica.ts';
import { criarBoneco } from './oficina.ts';
import { podeMorar } from './classes.ts';

/** De quanto em quanto tempo nasce um nesta casa. Zero: não nasce. O primeiro vem logo. */
export const demoraDoFilhote = (x: Erguido, m: Morador): number => { const n = nivelInteiro(x.predio, 'quarto'); return n < 2 ? 0 : m.crias ? COMODO.quarto[n - 1] : COMODO.primeiro; };
export const cresceu = (c: Cidade, m: Morador): boolean => !!m.filhote && c.relogio - m.filhote.nasceu >= FILHOTE.cresce;
/** Um passo do relógio. Enquanto houver um em casa, pequeno ou já no sofá, não chega outro. */
export function ninar(c: Cidade, x: Erguido, m: Morador): 'nasceu' | 'cresceu' | null {
  if (m.filhote) { if (m.filhote.nobre !== null || !cresceu(c, m)) return null; m.filhote.nobre = m.humor >= HUMOR.festa; return 'cresceu'; }
  const demora = demoraDoFilhote(x, m);
  if (!demora || (m.berco += HUMOR.passo) < demora) return null;
  m.berco = 0; m.crias++;
  const nomes = BRINQUEDOS[m.tipo].nomes, usados = new Set(todos(c).map((b) => b.nome)), livres = nomes.filter((n) => !usados.has(n)), l = livres.length ? livres : nomes;
  m.filhote = { nome: nomeDeFilhote(m.tipo, l[Math.floor(dado(c, c.relogio, 'filhote', m.id) * l.length)]), nasceu: c.relogio, nobre: null };
  return 'nasceu';
}
export const classeDoFilhote = (m: Morador): Classe => Math.min(3, m.classe + (m.filhote?.nobre ? 1 : 0)) as Classe;
/** Que trabalhos ele pode aprender. */
export const oficios = (c: Cidade): Tipo[] => (Object.keys(BRINQUEDOS) as Tipo[]).filter((t) => ehTrabalhador(t) && t !== 'soldado' && chegou(c, t));
/** O nome é o que ganhou no berço, e ele continua criança: bigode, nem pensar. */
const filho = (b: Boneco, nome: string): Boneco => { const p = { menina: pessoaDe(b.tipo, nome).menina, crianca: true, nome }; return { ...b, ...p, enfeite: acertar(b.enfeite, p, b.id) }; };
/** As casas vagas onde ele caberia. */
export const casasDoFilhote = (c: Cidade, m: Morador): Erguido[] => { const classe = classeDoFilhote(m); return moradias(c).filter((x) => x.predio.morador === null && podeMorar({ classe }, x.predio)); };
/** O filhote vira trabalhador, sem gastar sucata, e espera casa no banco da oficina. */
export function virarTrabalhador(c: Cidade, id: number, tipo: Tipo): Morador | null {
  const m = c.moradores.find((x) => x.id === id);
  if (!m?.filhote || m.filhote.nobre === null || !oficios(c).includes(tipo)) return null;
  const novo = nasceMorador(c, filho(criarBoneco(c, tipo), m.filhote.nome), HUMOR.base);
  c.esperando.push(novo); m.filhote = null; return novo;
}
/** O filhote vira inquilino, do mesmo tipo dos pais e, se houve felicidade em casa, uma classe acima. */
export function virarInquilino(c: Cidade, id: number, o: Endereco): Morador | null {
  const m = c.moradores.find((x) => x.id === id), x = m?.filhote && m.filhote.nobre !== null ? casasDoFilhote(c, m).find((y) => y.area === o.area && y.lote === o.lote) : undefined;
  if (!m?.filhote || !x) return null;
  const novo = nasceMorador(c, filho(criarBoneco(c, m.tipo), m.filhote.nome), HUMOR.base);
  novo.classe = classeDoFilhote(m); c.moradores.push(novo); x.predio.morador = novo.id; delete x.predio.vago; m.filhote = null;
  return novo;
}
