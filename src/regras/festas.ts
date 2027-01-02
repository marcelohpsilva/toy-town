// A festa dos quatro: quatro moradores da mesma caixa que se aturam. É o melhor motivo para organizar um quarteirão.
// Quem festejou descansa dois dias, esteja onde estiver: por isso mudar gente de caixa, que é de graça, não vira fábrica de festas.
import { ajuda } from './trabalho.ts';
import { FESTA, RELACAO, RUMO, type AreaId } from './precos.ts';
import { FESTA_COMUM, FESTA_DOS_IGUAIS, QUARTETOS, comArtigo } from './conteudo/index.ts';
import { marcar, nivelInteiro, type Cidade, type Erguido, type Morador } from './cidade.ts';
import { daCaixa, rua, type Rua } from './humor.ts';
import { mexer, peso, seDao } from './relacoes.ts';

export interface Festa { area: AreaId; quem: number[]; churrasco: boolean; /** Churrasquinho: só o dono chama, e a festa é dos vizinhos. */ pequena: boolean; casa: { area: AreaId; lote: number } | null; cena: string; impossivel: boolean }
type Gente = { x: Erguido; m: Morador }[];
function* deQuatro<T>(l: readonly T[]): Generator<T[]> { const n = l.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) yield [l[a], l[b], l[c], l[d]]; }
const emPaz = (c: Cidade, g: Gente): boolean => g.every((a, i) => g.slice(i + 1).every((b) => seDao(c, a.m, b.m)));
const descansou = (c: Cidade, m: Morador): boolean => m.festejou === null || c.relogio - m.festejou >= FESTA.descanso;
export function cenaDaFesta(tipos: readonly Morador['tipo'][]): string {
  if (tipos.every((t) => t === tipos[0])) return FESTA_DOS_IGUAIS[tipos[0]] ?? FESTA_COMUM;
  return QUARTETOS.find((q) => q.quem.every((t) => tipos.includes(t)))?.cena ?? FESTA_COMUM;
}
const alegrar = (c: Cidade, m: Morador, pontos: number, dura: number): void => {
  const antes = m.festa && m.festa.ate > c.relogio ? m.festa.pontos : 0;
  if (pontos < antes) return;
  // festa é das poucas coisas boas que sobem na hora
  m.humor = Math.min(100, m.humor + pontos - antes); m.festa = { pontos, ate: c.relogio + dura };
};
/** Confere todas as caixas e faz as festas que já podem acontecer. */
export function festejar(c: Cidade, r: Rua = rua(c)): Festa[] {
  const feitas: Festa[] = [];
  for (const area of Object.keys(c.areas) as AreaId[]) {
    const todos = daCaixa(c, area, r).filter(({ m }) => m.levado === null), bons = todos.filter(({ m }) => m.humor >= FESTA.humor && !m.greve && descansou(c, m));
    let quatro: Gente | null = null;
    for (const g of bons.length >= FESTA.quantos ? deQuatro(bons) : []) if (emPaz(c, g)) { quatro = g; break; }
    if (quatro) {
      const casa = quatro.find(({ x }) => nivelInteiro(x.predio, 'quintal') === 3)?.x ?? null, { pontos, dura } = casa ? FESTA.churrasco : FESTA.rua, anima = ajuda(c, area, 'palhaco') ? RUMO.animador : 0, tipos = quatro.map(({ m }) => m.tipo);
      for (const { m } of quatro) { alegrar(c, m, pontos + anima, dura); m.festejou = c.relogio; }
      quatro.forEach((a, i) => quatro.slice(i + 1).forEach((b) => mexer(c, a.m, b.m, RELACAO.festa)));
      if (casa) for (const { m } of todos) if (!quatro.some((q) => q.m === m)) alegrar(c, m, FESTA.churrasco.vizinhos, dura);
      const impossivel = (['robo', 'urso', 'palhaco'] as const).every((t) => tipos.includes(t)) && marcar(c, 'impossivel');
      feitas.push({ area, quem: quatro.map(({ m }) => m.id), churrasco: !!casa, pequena: false, casa: casa && { area: casa.area, lote: casa.lote }, cena: cenaDaFesta(tipos), impossivel });
      continue;
    }
    // sem quatro amigos, a churrasqueira ainda serve: os vizinhos que se dão com o dono comem
    for (const { x, m } of todos) {
      if (nivelInteiro(x.predio, 'quintal') < 3 || !descansou(c, m) || (m.grelha !== null && c.relogio - m.grelha < FESTA.descanso)) continue;
      const vem = todos.filter((y) => y.m !== m && peso(c, y.m, m) <= 0);
      if (!vem.length) continue;
      m.grelha = c.relogio;
      for (const y of vem) alegrar(c, y.m, FESTA.churrasquinho.pontos, FESTA.churrasquinho.dura);
      feitas.push({ area, quem: [m.id, ...vem.map((y) => y.m.id)], churrasco: true, pequena: true, casa: { area: x.area, lote: x.lote }, cena: `${m.nome} acendeu a churrasqueira. Os vizinhos vieram pelo cheiro.`, impossivel: false });
    }
  }
  return feitas;
}
/** Os quatro rostos no alto da caixa: o maior grupo que se dá bem, e o que falta para a festa. */
export interface Quarteto { quem: Morador[]; falta: string; /** Milissegundos até a próxima festa, quando só falta o descanso. */ espera: number | null }
export function quarteto(c: Cidade, area: AreaId, r: Rua = rua(c)): Quarteto {
  const l = daCaixa(c, area, r).filter(({ m }) => m.levado === null);
  let melhor: Gente = [];
  const nota = (g: Gente) => g.length * 10 + g.filter(({ m }) => m.humor >= FESTA.humor).length;
  for (let k = 0; k < 1 << l.length; k++) { const g = l.filter((_, i) => k & (1 << i)); if (g.length <= FESTA.quantos && nota(g) > nota(melhor) && emPaz(c, g)) melhor = g; }
  const quem = melhor.map(({ m }) => m);
  if (quem.length < FESTA.quantos) {
    const n = FESTA.quantos - quem.length, um = quem[0];
    return { quem, espera: null, falta: um ? `${n === 1 ? 'Falta alguém' : `Faltam ${n}`} que se ${n === 1 ? 'dê' : 'deem'} bem com ${quem.length > 1 ? 'eles' : comArtigo(um.tipo)}.` : 'Quatro vizinhos que se dão bem fazem uma festa.' };
  }
  const triste = quem.find((m) => m.humor < FESTA.humor);
  if (triste) return { quem, espera: null, falta: `${triste.nome} precisa de ${FESTA.humor} de felicidade para ir à festa.` };
  const espera = Math.max(0, ...quem.map((m) => (m.festejou === null ? 0 : FESTA.descanso - (c.relogio - m.festejou))));
  return { quem, espera, falta: espera > 0 ? 'Os quatro se dão bem. Estão descansando da última festa.' : 'Os quatro se dão bem. A festa já vai começar.' };
}
