// As saídas: toda queixa tem pelo menos uma grátis ou quase, e pelo menos uma que dura. Qualquer uma fecha a carta na hora, sem esperar a felicidade subir.
// Saída que `faz` acontece aqui. A que `leva` abre a tela certa, e a carta some quando o jogador terminar lá.
import { CASA, COMODO, DE_UTENSILIO, ENFEITE, RELACAO, VAGAS_DE_UTENSILIO, type Moeda } from './precos.ts';
import { aparelhoDe, COMODOS, ENFEITES_DE_TRALHA, type ComodoId, type UtensilioId } from './conteudo/index.ts';
import { casaDe, dado, pagar, podePagar, recomendado, type Carta, type Cidade, type Endereco, type Erguido, type Morador, type Predio, type Preco } from './cidade.ts';
import { casaEm, consertado, contas, daParaReformar, naOficina, porUtensilio, precoDoComodo, precoDoUtensilio, reagir, reformarComodo, cobrar } from './casa.ts';
import { emImposto, fechar, saoFormigas } from './correio.ts';
import { chegou } from './fabrica.ts';
import { darAparelho, fazerJuntos, mediar, podePresentear, presentear } from './relacoes.ts';
import type { AreaId } from './precos.ts';
import type { TarefaId } from './conteudo/index.ts';

export type SaidaId = 'baixar' | 'cozinha' | 'mediar' | 'presente' | 'aparelho' | 'cerca' | 'mudar' | 'consertar' | 'mecanico' | 'enfeite' | 'reformar' | 'desligar' | 'tapaOuvidos' | 'limpar' | 'varal' | 'atender';
export interface Saida {
  id: SaidaId; nome: string; efeito: string;
  /** Vazio: grátis. */ preco: Preco[];
  /** Resolve por muito tempo, e não só agora. */ dura: boolean;
  como: 'faz' | 'leva';
  /** Por que não dá agora, sem contar dinheiro. */ trava: string | null;
}
const sucata = (quanto: number): Preco[] => (quanto ? [{ quanto, moeda: 'sucata' as Moeda }] : []);
/** O que falta para pagar, de cada moeda. */
export const faltaPara = (c: Cidade, s: Saida): Preco[] => s.preco.filter((p) => !podePagar(c, p));
const onde = (x: Erguido): Endereco => ({ area: x.area, lote: x.lote });

/** As saídas de uma carta, a mais barata primeiro. */
export function saidas(c: Cidade, k: Carta): Saida[] {
  const m = c.moradores.find((y) => y.id === k.de), x = m && casaDe(c, m.id), alvo = c.moradores.find((y) => y.id === k.alvo);
  if (!m || !x || !k.problema) return [];
  const l: Saida[] = [], poe = (id: SaidaId, nome: string, efeito: string, preco: Preco[], dura: boolean, como: Saida['como'], trava: string | null = null) => l.push({ id, nome, efeito, preco, dura, como, trava });
  const reforma = (id: SaidaId, q: ComodoId, efeito: string) => { const p = precoDoComodo(c, x, q); if (p && p.nivel > x.predio.comodos[q].nivel) poe(id, `Melhorar a ${COMODOS[q].nome}`, efeito, contas(p), true, 'faz'); };
  const utensilio = (id: 'tapaOuvidos' | 'varal', nome: string, efeito: string) => { if (!x.predio.utensilios.includes(id)) poe(id, nome, efeito, sucata(precoDoUtensilio(c, id)), true, 'faz', naOficina(c, id) || c.estoque[id] ? null : `Chega com a prefeitura ${DE_UTENSILIO[id].desde}`); };
  const mudar = () => poe('mudar', 'Mudar de casa', 'Troca ou ocupa outro lote, sem custo', [], true, 'leva');
  switch (k.problema) {
    case 'imposto':
      poe('baixar', `Baixar para ${emImposto(recomendado(x.area, x.predio, m))}`, 'O imposto volta ao recomendado', [], false, 'faz');
      reforma('cozinha', 'cozinha', `O recomendado sobe ${Math.round(COMODO.cozinha[Math.min(2, x.predio.comodos.cozinha.nivel)] * 100)}%, e ele paga o mesmo`); break;
    case 'vizinho': if (!alvo) break;
      poe('mediar', 'Mediação do prefeito', `+${RELACAO.mediacao} na relação. Você escolhe quem tem razão`, [], false, 'leva');
      poe('presente', `Presente para ${alvo.nome}`, `+${RELACAO.presente} na relação. Vai ser o presente errado`, sucata(RELACAO.precoDoPresente), false, 'faz', podePresentear(c, m, alvo) ? null : 'Um por dia. Amanhã tem mais');
      poe('aparelho', aparelhoDe(m.tipo, alvo.tipo).nome, `${aparelhoDe(m.tipo, alvo.tipo).efeito}. +${RELACAO.aparelho.dia} por dia`, sucata(RELACAO.aparelho.preco), true, 'faz');
      reforma('cerca', 'cerca', 'Vizinho chato pesa menos daqui em diante'); mudar(); break;
    case 'comodo': { const q = k.comodo ?? 'sala';
      poe('consertar', `Consertar: ${COMODOS[q].nome}`, 'Fica inteiro na hora', sucata(CASA.conserto), false, 'faz');
      poe('mecanico', 'Trazer um mecânico', 'Ele conserta sozinho tudo o que quebrar nesta caixa', [], true, 'leva', chegou(c, 'mecanico') ? null : 'Chega com a Caixa de Sapato'); break; }
    case 'casa':
      poe('enfeite', 'Enfeite de tralha', 'Ele se contenta por 3 dias', sucata(ENFEITE.preco), false, 'faz');
      poe('reformar', 'Reformar um cômodo', 'Resolve de vez, e cada cômodo serve para uma coisa', [], true, 'leva'); mudar(); break;
    case 'barulho': if (!alvo) break;
      poe('desligar', `Desligar o karaokê de ${alvo.nome}`, 'Silêncio na hora. Dá para ligar de novo na casa dele', [], false, 'faz');
      utensilio('tapaOuvidos', 'Tapa-ouvidos gigante', 'Ele nunca mais ouve o karaokê'); break;
    case 'coco': poe('limpar', 'Limpar a porta', 'Um toque e acabou', [], false, 'faz'); break;
    case 'formigas': poe('limpar', 'Espantar as formigas', 'Um toque e acabou', [], false, 'faz'); utensilio('varal', 'Varal de meias', 'Nem formiga aguenta: elas não voltam'); break;
    case 'desejo': poe('atender', 'Ver o que dá para fazer', 'Atendido, ele ganha +10 de felicidade por 2 dias', [], true, 'leva'); break;
  }
  return l;
}
/** A principal da carta: a primeira que não está travada. */
export const principal = (c: Cidade, k: Carta): Saida | undefined => { const l = saidas(c, k); return l.find((s) => !s.trava) ?? l[0]; };

/** O que a saída fez, para a cena e para a tela contarem. */
export interface Resolvido { carta: Carta; saida: SaidaId; quem: Morador; custou: Preco[]; comodo?: ComodoId; utensilio?: UtensilioId }
/** Paga, faz e fecha a carta. Null quando não deu. */
export function resolver(c: Cidade, id: number, saida: SaidaId): Resolvido | null {
  const k = c.cartas.find((y) => y.id === id), s = k && saidas(c, k).find((y) => y.id === saida), m = k && c.moradores.find((y) => y.id === k.de), x = m && casaDe(c, m.id);
  if (!k || !s || !m || !x || s.trava || s.como !== 'faz' || faltaPara(c, s).length) return null;
  const alvo = c.moradores.find((y) => y.id === k.alvo), r: Resolvido = { carta: k, saida, quem: m, custou: s.preco };
  // fecha antes de agir: assim ninguém confere a carta no meio do caminho
  const pronto = (foi: unknown): Resolvido | null => { if (!foi) return null; fechar(c, k); reagir(c); return r; };
  switch (saida) {
    case 'baixar': fechar(c, k); cobrar(c, m.id, 1); return r;
    case 'cozinha': { const antes = recomendado(x.area, x.predio, m); r.comodo = 'cozinha'; fechar(c, k); if (!reformarComodo(c, x, 'cozinha')) return null; m.imposto = Math.max(1, Math.round((m.imposto * antes * 10) / recomendado(x.area, x.predio, m)) / 10); reagir(c); return r; }
    case 'presente': return pronto(alvo && presentear(c, m, alvo));
    case 'aparelho': return pronto(alvo && darAparelho(c, m, alvo));
    case 'cerca': r.comodo = 'cerca'; return pronto(daParaReformar(c, precoDoComodo(c, x, 'cerca')!) && reformarComodo(c, x, 'cerca'));
    case 'consertar': r.comodo = k.comodo!; if (!pagar(c, s.preco[0])) return null; consertado(x.predio, k.comodo!, 0); return pronto(true);
    case 'enfeite': return pronto(pendurar(c, x.predio));
    case 'desligar': { const y = alvo && casaDe(c, alvo.id); return pronto(y && (desligar(y.predio, 'karaoke', true), true)); }
    case 'tapaOuvidos': case 'varal': { r.utensilio = saida; if (saida === 'varal') espantar(x.predio); const p = x.predio.utensilios, vaga = p.indexOf(null); return pronto(porUtensilio(c, onde(x), saida, vaga >= 0 ? vaga : VAGAS_DE_UTENSILIO - 1)); }
    case 'limpar': limpar(x.predio); return pronto(true);
    default: return null;
  }
}
/** Um enfeite de tralha na parede da sala. Um novo troca o velho. */
export function pendurar(c: Cidade, p: Predio): boolean { if (!pagar(c, { quanto: ENFEITE.preco, moeda: 'sucata' })) return false; p.enfeite = { qual: Math.floor(dado(c, c.relogio, 'enfeite', p.morador ?? 0) * ENFEITES_DE_TRALHA.length), ate: c.relogio + ENFEITE.dura }; return true; }
/** Liga ou desliga um utensílio sem tirá-lo da casa. */
export function desligar(p: Predio, u: UtensilioId, sim: boolean): void { const l = (p.desligados ?? []).filter((y) => y !== u); if (sim) l.push(u); if (l.length) p.desligados = l; else delete p.desligados; }
function espantar(p: Predio): void { if (p.comodos.quintal.quebrou !== null && !p.comodos.quintal.agua) consertado(p, 'quintal', p.comodos.quintal.remendo); }
/** O toque que tira o cocô da porta e as formigas do quintal. Sempre grátis, com carta ou sem. */
export function limpar(p: Predio): boolean { const tinha = p.coco !== undefined || (p.comodos.quintal.quebrou !== null && !p.comodos.quintal.agua); delete p.coco; espantar(p); return tinha; }
export function limparCasa(c: Cidade, o: Endereco): boolean { const x = casaEm(c, o); if (!x || !(x.predio.coco !== undefined || saoFormigas(x)) || !limpar(x.predio)) return false; reagir(c); return true; }

// ---------- o que aproxima dois vizinhos ----------
/** As cartas de briga entre estes dois, de um lado e do outro. */
export const cartasDaBriga = (c: Cidade, a: number, b: number): Carta[] => c.cartas.filter((k) => k.problema === 'vizinho' && ((k.de === a && k.alvo === b) || (k.de === b && k.alvo === a)));
const fazerAsPazes = (c: Cidade, a: Morador, b: Morador): Carta[] => { const l = cartasDaBriga(c, a.id, b.id); for (const k of l) fechar(c, k); reagir(c); return l; };
const dois = (c: Cidade, a: number, b: number): [Morador, Morador] | null => { const x = c.moradores.find((m) => m.id === a), y = c.moradores.find((m) => m.id === b); return x && y && x !== y ? [x, y] : null; };
/** A mediação só existe com uma carta de briga aberta. Qualquer resposta fecha a carta. */
export function julgarBriga(c: Cidade, certo: number, outro: number): Carta[] | null { const d = dois(c, certo, outro); if (!d || !cartasDaBriga(c, certo, outro).length) return null; mediar(c, ...d); return fazerAsPazes(c, ...d); }
export function presentearVizinho(c: Cidade, de: number, em: number): Carta[] | null { const d = dois(c, de, em); return d && presentear(c, ...d) ? fazerAsPazes(c, ...d) : null; }
export function aparelhar(c: Cidade, a: number, b: number): Carta[] | null { const d = dois(c, a, b); return d && darAparelho(c, ...d) ? fazerAsPazes(c, ...d) : null; }
export function tarefaJuntos(c: Cidade, a: number, b: number, que: TarefaId): { cartas: Carta[]; exposto: NonNullable<ReturnType<typeof fazerJuntos>> } | null {
  const d = dois(c, a, b), x = d && casaDe(c, d[0].id), exposto = d && x && fazerJuntos(c, ...d, x.area as AreaId, que);
  return d && exposto ? { cartas: fazerAsPazes(c, ...d), exposto } : null;
}
