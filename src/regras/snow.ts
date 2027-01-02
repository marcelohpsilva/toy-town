// A Snow: quando vem, o que apronta de passagem, o que leva e quem reclama depois. Só ataca a caixa que está na tela.
// Com escudo, os soldados atiram e ela foge sem nada. Sem ele, leva uma coisa por visita, em rodízio.
import { HORA, QUINTAL, SNOW } from './precos.ts';
import type { ArmaId } from './conteudo/index.ts';
import { casaDe, dado, moradias, moradorDe, nivelInteiro, rendaDoPredio, sucata, type Carta, type Cidade, type Endereco, type Erguido, type Montinho, type Morador, type Soldado } from './cidade.ts';
import { reclamarDaSnow } from './correio.ts';
import { adversarios, daCaixa, tem } from './humor.ts';
import { avisaDaSnow } from './pets.ts';
import { daGuarda, maisPerto, protegida } from './quartel.ts';
import { cidadeGrande, novoCanto, novoMontinho } from './quintal.ts';
import { fugiuNaFrente } from './relacoes.ts';

export type QueRouba = 'sucata' | 'imposto' | 'morador';
const RODIZIO: readonly QueRouba[] = ['sucata', 'imposto', 'morador'];
/** Uma arte de passagem: revira o lixo, derruba a cerca, rola no quintal ou late na janela. É bagunça de cena: nada quebra. */
export type Arte = { que: 'lixo' } | { que: 'cerca' | 'rola' | 'late'; onde: Endereco };
/** Um tiro do quartel. `errado`: desta vez, deu errado para quem atirou. */
export interface Tiro { soldado: number; arma: ArmaId; errado: boolean }
/** O roteiro de uma visita, decidido antes de ela entrar. */
export interface Visita { primeira: boolean; protegida: boolean; artes: Arte[]; alvo: { que: QueRouba; onde: Endereco | null; quem: number | null; portao: boolean } | null; tiros: Tiro[]; /** Os soldados vêm de outra caixa. */ correndo: boolean; /** Há guarda, mas o escudo caiu: mostram as mãos vazias. */ maosVazias: number[]; /** Quem ouviu primeiro: o cachorro de alguém ou o alarme de galinha. */ aviso: { que: 'cachorro' | 'alarme'; onde: Endereco } | null }
export interface Roubo { que: QueRouba; quanto: number; onde: Endereco | null; quem: number | null; /** A massinha grudou no caminho, e metade ficou. */ metade: boolean }

export const snowPronta = (c: Cidade): boolean => c.snow.espera <= 0;
/** Os dados dela contam as visitas, e não as horas: duas visitas seguidas nunca saem iguais por acaso do relógio. */
const sorte = (c: Cidade, ...assunto: (string | number)[]): number => dado(c, 0, 'snow', c.snow.visitas, ...assunto);
const um = <T,>(l: readonly T[], x: number): T => l[Math.min(l.length - 1, Math.floor(x * l.length))];
const endereco = (x: Erguido): Endereco => ({ area: x.area, lote: x.lote });

/** De que casa ela leva: primeiro a do portão aberto; depois, a de pior cerca. Lança-bolinhas tira a casa da lista. */
export function vitima(c: Cidade, casas: readonly Erguido[]): { x: Erguido; portao: boolean } | null {
  const portao = casas.find((x) => moradorDe(c, x.predio)?.pet?.portao);
  if (portao) return { x: portao, portao: true };
  const l = casas.filter((x) => !tem(x.predio, 'lancaBolinhas')).sort((a, b) => nivelInteiro(a.predio, 'cerca') - nivelInteiro(b.predio, 'cerca') || sorte(c, 'casa', a.lote) - sorte(c, 'casa', b.lote));
  return l[0] ? { x: l[0], portao: false } : null;
}
/** O que ela vai levar desta vez: segue o rodízio, e pula o que não houver. */
function escolherRoubo(c: Cidade, casas: readonly Erguido[], quais: readonly QueRouba[] = RODIZIO): Visita['alvo'] {
  for (let i = 0; i < RODIZIO.length; i++) {
    const que = RODIZIO[(c.snow.vez + i) % RODIZIO.length];
    if (!quais.includes(que)) continue;
    if (que === 'sucata') { if (sucata(c) >= 2) return { que, onde: null, quem: null, portao: false }; continue; }
    const v = vitima(c, que === 'imposto' ? casas.filter((x) => x.predio.guardado >= 1) : casas);
    if (v) return { que, onde: endereco(v.x), quem: v.x.predio.morador, portao: v.portao };
  }
  return null;
}
const casasDaqui = (c: Cidade): Erguido[] => daCaixa(c, c.aberta).filter(({ m }) => m.levado === null).map(({ x }) => x);
/** Escolhe o que ela vai fazer. Nunca repete as artes da última visita se houver outra coisa para aprontar. */
export function planejar(c: Cidade): Visita {
  const casas = casasDaqui(c), primeira = c.snow.visitas === 0, guarda = protegida(c), posto = daGuarda(c, c.aberta), artes: Arte[] = [];
  // com guarda na caixa, a brincadeira começa na hora. Sem guarda, ela apronta uma enquanto os soldados mais próximos vêm correndo
  const quer = guarda ? (posto.length ? 0 : 1) : 1 + (sorte(c, 'duas') < SNOW.duas ? 1 : 0);
  // quem espera socorro não atravessa a caixa: a arte é numa casa da frente, e dura uns 5 segundos
  const daFrente = guarda ? casas.filter((x) => x.lote < 2) : [];
  const nomes: Arte['que'][] = casas.length ? ['lixo', 'cerca', 'rola', 'late'] : ['lixo'], novas = nomes.filter((n) => !c.snow.ultimas.includes(n));
  for (const que of (novas.length ? novas : nomes).sort((a, b) => sorte(c, a) - sorte(c, b)).slice(0, quer)) artes.push(que === 'lixo' ? { que } : { que, onde: endereco(um(daFrente.length ? daFrente : casas, sorte(c, que, 'onde'))) });
  if (quer) c.snow.ultimas = artes.map((a) => a.que);
  const cachorro = avisaDaSnow(c), galinha = casas.find((x) => tem(x.predio, 'alarme')), casa = cachorro ? casaDe(c, cachorro.id) : undefined;
  return {
    primeira, protegida: guarda, artes, aviso: casa ? { que: 'cachorro', onde: endereco(casa) } : galinha ? { que: 'alarme', onde: endereco(galinha) } : null,
    alvo: primeira || guarda || c.partida.roubos >= SNOW.roubos ? null : escolherRoubo(c, casas),
    tiros: guarda ? tiros(c, posto.length ? posto : maisPerto(c, c.aberta)) : [], correndo: guarda && !posto.length, maosVazias: guarda ? [] : posto.map((s) => s.id),
  };
}
/** Os dois da guarda atiram. O primeiro acerta sempre; com o segundo, um em cada três tiros dá errado, para a graça de quem olha. */
const tiros = (c: Cidade, l: readonly Soldado[]): Tiro[] => [...l].sort((a, b) => sorte(c, 'ordem', a.id) - sorte(c, 'ordem', b.id)).map((s, i) => ({ soldado: s.id, arma: s.arma, errado: i > 0 && sorte(c, 'errado', s.id) < 0.34 }));

/** Ela leva mesmo. Quem chama já mostrou a cena. */
export function roubar(c: Cidade, a: NonNullable<Visita['alvo']>): Roubo | null {
  const area = a.onde?.area ?? c.aberta, metade = daCaixa(c, area).some(({ m }) => m.tipo === 'massinha' && m.id !== a.quem && m.levado === null && !m.greve), parte = metade ? SNOW.massinha : 1, r: Roubo = { que: a.que, quanto: 0, onde: a.onde, quem: a.quem, metade };
  if (a.que === 'sucata') { r.quanto = Math.floor(Math.min(SNOW.rouba.sucata, sucata(c) * SNOW.rouba.parte) * parte); tirarSucata(c, r.quanto); }
  const p = a.onde && c.areas[a.onde.area]?.[a.onde.lote];
  if (a.que === 'imposto') { if (!p || !a.onde) return null; r.quanto = Math.floor(Math.min(p.guardado, Math.max(1, (rendaDoPredio(c, a.onde.area, p) * SNOW.rouba.imposto) / HORA)) * parte); p.guardado -= r.quanto; }
  if (a.que === 'morador') { const m = c.moradores.find((x) => x.id === a.quem); if (!m || m.levado !== null) return null; m.levado = c.relogio + SNOW.rouba.morador * parte; m.obra = null; r.quanto = SNOW.rouba.morador * parte; }
  const dono = c.moradores.find((x) => x.id === a.quem); if (a.portao && dono?.pet) delete dono.pet.portao;
  c.partida.roubos++; c.snow.vez = (RODIZIO.indexOf(a.que) + 1) % RODIZIO.length;
  return r;
}
function tirarSucata(c: Cidade, n: number): void { const r = c.recursos; for (let i = 0; i < n; i++) { const m = (['metal', 'pano', 'plastico'] as const).reduce((a, b) => (r[b] > r[a] ? b : a)); r[m]--; } }
/** Quem ela levou volta sozinho: enlameado, menos feliz e com uma história. Devolve quem voltou agora. */
export function devolver(c: Cidade): number[] {
  return c.moradores.flatMap((m) => { if (m.levado === null || m.levado > c.relogio) return []; m.levado = null; m.humor = Math.max(0, m.humor + SNOW.rouba.humor); return [m.id]; });
}
/** Com o jogo fechado: no máximo um roubo por ausência, depois de duas horas sem escudo, e nunca antes da primeira visita. Leva sucata ou imposto. */
export function roubarNaAusencia(c: Cidade): Roubo | null {
  if (c.fora.roubo || c.fora.aberto < SNOW.fechado || !c.snow.visitas || protegida(c)) return null;
  c.fora.roubo = true;
  const casas = moradias(c).filter((x) => { const m = moradorDe(c, x.predio); return m && m.levado === null; }), a = escolherRoubo(c, casas, ['sucata', 'imposto']);
  return a && roubar(c, a);
}
/** O lixo revirado que ela deixa para catar. */
export function revirar(c: Cidade): Montinho[] { return Array.from({ length: SNOW.lixo.montinhos }, () => (cidadeGrande(c) ? novoCanto(c, c.aberta, SNOW.lixo.vale * QUINTAL.vezes) : novoMontinho(c, false, SNOW.lixo.vale))).filter((m): m is Montinho => !!m); }

/** Ela foi embora. Marca a próxima visita e, às vezes, alguém escreve reclamando. Fugiu dos soldados, a caixa inteira assistiu junta. */
export function irEmbora(c: Cidade, v: Pick<Visita, 'protegida'>, quem: number | null = null): Carta | null {
  if (v.protegida) fugiuNaFrente(c, daCaixa(c, c.aberta).map(({ m }) => m).filter((m) => m.levado === null));
  c.snow.espera = c.snow.visitas === 0 ? SNOW.segunda : SNOW.de + sorte(c, 'volta') * (SNOW.ate - SNOW.de);
  c.snow.visitas++;
  // as brigas entre vizinhos vêm antes: enquanto a primeira carta não chegou, ninguém fala da Snow
  if (!c.marcos.includes('primeiraCarta') || c.snow.cartas >= SNOW.cartas || sorte(c, 'carta') >= SNOW.chance) return null;
  const livres = daCaixa(c, c.aberta).map(({ m }) => m).filter((m) => m.levado === null && !c.cartas.some((k) => k.de === m.id && !k.elogio)), m: Morador | undefined = livres.find((x) => x.id === quem) ?? (livres.length ? um(livres, sorte(c, 'quem')) : undefined), casa = m && casaDe(c, m.id);
  return m && casa ? reclamarDaSnow(c, m, adversarios(c, casa, m)[0] ?? null) : null;
}
