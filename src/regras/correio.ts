// O correio: quem reclama, com que palavras, e quando a carta some. Ler não resolve nada: a queixa só acaba quando o motivo acaba.
import { CARTAS_NUMEROS as N, DESEJO, SNOW } from './precos.ts';
import { CARTAS, comArtigo, GREVES, type Tipo } from './conteudo/index.ts';
import { dado, incomoda, quebradosDaCasa, receber, type Carta, type Cidade, type Erguido, type Morador, type Motivo } from './cidade.ts';
import { adversarios, causa, indicadores, pedidoDe, rua, tem, type Rua } from './humor.ts';

/** As queixas que valem agora. `aberta` diz se ele já estava reclamando: a de humor só some bem acima de onde começou. */
function motivos(c: Cidade, x: Erguido, m: Morador, antes: readonly Motivo[]): Motivo[] {
  const l: Motivo[] = [];
  // a greve vem antes de tudo: é a carta que diz que ele não paga mais nada
  if (m.greve) l.push('greve');
  if (quebradosDaCasa(x.predio).some((k) => incomoda(c, x.predio, k))) l.push('comodo');
  if (m.humor < N.reclama || (antes.includes('humor') && m.humor <= N.passa)) l.push('humor');
  if (m.sofreu && c.relogio - m.sofreu.quando < N.pirraca) l.push('pirraca');
  if (m.desejo) l.push('desejo');
  return l;
}
/** Todas as queixas que ele poderia fazer sem mentir sobre o assunto: servem quando as do assunto certo já saíram. */
const outras = (t: Tipo): string[] => { const k = CARTAS[t]; return [...Object.values(k.contra).flatMap((l) => l ?? []), ...k.imposto, ...k.casa]; };
/** A mesma frase só volta depois que as outras daquele brinquedo tiverem saído. */
export function frase(c: Cidade, t: Tipo, lista: readonly string[], sorte: number, reserva: readonly string[] = []): string {
  const ditas = (c.ditas[t] ??= []), novas = lista.filter((f) => !ditas.includes(f)), livres = novas.length ? novas : reserva.filter((f) => !ditas.includes(f));
  if (!livres.length) { c.ditas[t] = []; return frase(c, t, lista, sorte); }
  const f = livres[Math.floor(sorte * livres.length)];
  c.ditas[t]!.push(f);
  return f;
}
export function frasesDoDesejo(m: Morador): string[] {
  const d = m.desejo, k = CARTAS[m.tipo];
  if (!d) return [...k.casa];
  const coisa = pedidoDe(d.quer);
  if (d.inveja) return k.inveja.map((f) => f.replace('{coisa}', coisa).replace('{vizinho}', d.inveja!)).filter((f) => f.length <= 95).concat(k.pede.map((f) => f.replace('{coisa}', coisa))).slice(0, 1);
  const suas = k.desejos.filter((x) => JSON.stringify(x.quer) === JSON.stringify(d.quer)).map((x) => x.frase);
  return suas.length ? suas : k.pede.map((f) => f.replace('{coisa}', coisa));
}

/** De quem a frase fala mal, se fala de alguém. */
const acusado = (t: Tipo, texto: string): Tipo | null => (Object.entries(CARTAS[t].contra) as [Tipo, readonly string[]][]).find(([, l]) => l.includes(texto))?.[0] ?? null;

/** A carta da greve cita um vizinho da caixa; se o preferido dele não mora ali, entra outro. */
function cartaDaGreve(x: Erguido, m: Morador, r: Rua): { texto: string; culpa: Tipo | null } | null {
  const g = GREVES[m.tipo], viz = r.casas.filter((y) => y.area === x.area && y.predio !== x.predio).flatMap((y) => r.quem.get(y.predio)?.tipo ?? []);
  if (!g) return null;
  if (viz.includes(g.cita)) return { texto: g.carta, culpa: g.cita };
  const outro = viz.find((t) => t !== m.tipo) ?? viz[0];
  return outro ? { texto: g.outro.replace('{vizinho}', comArtigo(outro)), culpa: outro } : { texto: g.sozinho, culpa: null };
}
/** Escreve a carta: quase sempre a culpa é do vizinho. A casa é que conta a verdade. */
function escrever(c: Cidade, x: Erguido, m: Morador, l: Motivo[], r: Rua): Carta {
  const k = CARTAS[m.tipo], i = indicadores(c, x, m, r), real = causa(i), viz = adversarios(c, x, m, r)[0], n = c.ditas[m.tipo]?.length ?? 0, sorte = dado(c, c.relogio, 'frase', m.id, n), acusa = !!viz && dado(c, c.relogio, 'culpa', m.id, n) < N.culpa;
  const greve = l[0] === 'greve' ? cartaDaGreve(x, m, r) : null;
  if (greve) return { id: c.proximo++, de: m.id, elogio: false, motivos: l, ...greve, causa: 'imposto', desde: c.relogio, lida: false, chamou: false, injusta: !!greve.culpa, presente: 0 };
  let lista: readonly string[];
  if (!acusa && tem(x.predio, 'tapaOuvidos') && dado(c, c.relogio, 'surdo', m.id) < 0.5) lista = k.surdo;
  else if (acusa) lista = k.contra[viz.tipo] ?? k.rua;
  else if (l[0] === 'pirraca' && m.sofreu) lista = k.contra[m.sofreu.de] ?? k.rua;
  else if (l[0] === 'desejo') lista = frasesDoDesejo(m);
  else if (l[0] === 'comodo' || real === 'casa') { const q = quebradosDaCasa(x.predio).flatMap((y) => k.comodo[y] ?? []); lista = q.length ? q : k.casa; }
  else if (real === 'vizinhos' && viz) lista = k.contra[viz.tipo] ?? k.rua;
  else lista = real === 'imposto' ? k.imposto : real === 'conforto' ? frasesDoDesejo(m) : k.rua;
  const texto = frase(c, m.tipo, lista, sorte, outras(m.tipo)), culpa = acusado(m.tipo, texto);
  return { id: c.proximo++, de: m.id, elogio: false, motivos: l, texto, culpa, causa: real, desde: c.relogio, lida: false, chamou: false, injusta: !!culpa && real !== 'vizinhos' && l[0] !== 'pirraca', presente: 0 };
}
/** Confere todas as queixas: some com as resolvidas e escreve as novas, começando por quem está mais bravo. Devolve as que chegaram agora. */
export function conferir(c: Cidade, aberto: boolean, r: Rua = rua(c)): Carta[] {
  const novas: Carta[] = [], gente = r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m ? [{ x, m }] : []; }).sort((a, b) => a.m.humor - b.m.humor);
  for (const { x, m } of gente) {
    const velha = c.cartas.find((k) => !k.elogio && !k.snow && k.de === m.id), l = m.levado === null ? motivos(c, x, m, velha?.motivos ?? []) : [];
    if (velha) {
      // a placa da greve troca a carta, na entrada e na saída; no resto, a queixa dura enquanto houver motivo
      const virou = m.greve !== velha.motivos.includes('greve');
      if (l.length && !virou) { velha.motivos = l; continue; }
      c.cartas.splice(c.cartas.indexOf(velha), 1);
      if (velha.injusta && velha.lida) c.missoes.injustas++;
      if (!m.greve) continue;
    }
    if (!l.length) continue;
    const k = escrever(c, x, m, l, r);
    c.cartas.push(k); novas.push(k);
    if (aberto) chamar(c, k);
  }
  c.cartas = c.cartas.filter((k) => c.moradores.some((m) => m.id === k.de) && !(k.snow && c.relogio - k.desde > SNOW.carta));
  return novas;
}
/** Só as primeiras de cada partida põem o morador na rua. As outras esperam num envelope em cima da casa. */
export function chamar(c: Cidade, k: Carta): boolean { if (k.elogio || k.snow || k.chamou || c.partida.cartas >= N.porPartida) return false; c.partida.cartas++; return (k.chamou = true); }
/** Começo de uma visita: os mais bravos entre os que escreveram na ausência saem à rua. */
export function chamarOsBravos(c: Cidade): void {
  const humor = (k: Carta) => c.moradores.find((m) => m.id === k.de)?.humor ?? 100;
  for (const k of c.cartas) k.chamou = false;
  for (const k of c.cartas.filter((x) => !x.elogio && !x.snow && !x.lida).sort((a, b) => humor(a) - humor(b))) if (!chamar(c, k)) break;
}
/** A carta que vem com um presente pequeno. No máximo uma por partida, fora da conta das queixas. */
export function elogiar(c: Cidade, m: Morador): Carta {
  c.partida.elogios++;
  const k: Carta = { id: c.proximo++, de: m.id, elogio: true, motivos: [], texto: frase(c, m.tipo, CARTAS[m.tipo].elogio, dado(c, c.relogio, 'elogio', m.id)), culpa: null, causa: 'rua', desde: c.relogio, lida: false, chamou: false, injusta: false, presente: N.presente };
  c.cartas.push(k);
  // as antigas já lidas saem da caixa
  const l = c.cartas.filter((x) => x.elogio); for (const v of l.slice(0, Math.max(0, l.length - 5))) c.cartas.splice(c.cartas.indexOf(v), 1);
  return k;
}
/** Alguém escreve sobre a Snow, ou culpa o vizinho por ela ter vindo. Fica no envelope em cima da casa: não disputa a vez com quem está bravo de verdade. */
export function reclamarDaSnow(c: Cidade, m: Morador, vizinho: Morador | null): Carta {
  const t = CARTAS[m.tipo], sorte = dado(c, c.relogio, 'snow', m.id, c.snow.visitas), culpado = vizinho && dado(c, c.relogio, 'atraiu', m.id, c.snow.visitas) < SNOW.culpaVizinho ? vizinho : null;
  const texto = culpado ? t.atraiu.replace('{vizinho}', culpado.nome) : frase(c, m.tipo, t.snow, sorte);
  const k: Carta = { id: c.proximo++, de: m.id, elogio: false, motivos: [], texto, culpa: culpado?.tipo ?? null, causa: 'rua', desde: c.relogio, lida: false, chamou: false, injusta: false, presente: 0, snow: true };
  c.cartas = [...c.cartas.filter((x) => !x.snow), k]; c.snow.cartas++;
  return k;
}
/** Ler não resolve. Só o elogio lido entrega o presente. */
export function ler(c: Cidade, id: number): Carta | null {
  const k = c.cartas.find((x) => x.id === id);
  if (!k) return null;
  k.lida = true;
  if (k.presente) { receber(c, 'sucata', k.presente); k.presente = 0; }
  return k;
}
export const jogarFora = (c: Cidade, id: number): void => { c.cartas = c.cartas.filter((k) => k.id !== id || !(k.elogio || k.snow)); };
/** Há quanto tempo o desejo passou do ponto. */
export const cansouDeEsperar = (c: Cidade, m: Morador): boolean => !!m.desejo && c.relogio - m.desejo.desde >= DESEJO.dura;
export const porLer = (c: Cidade): number => c.cartas.filter((k) => !k.lida).length;
