// O que dois vizinhos fazem juntos: a tarefa, que começa em briga e termina torta, e a cena que só os melhores amigos têm.
// O resultado da tarefa fica exposto no quintal da caixa por um dia, com uma placa, como se fosse obra de museu.
import * as G from '../../bonecos/gesto';
import { janela as j, misturar, pulso, suave } from '../../nucleo/matematica';
import type { NomeDaFigura } from '../../nucleo/figuras';
import type { Tipo } from '../../regras/conteudo';
import type { TarefaId } from '../../regras/conteudo/pazes';
import type { NomeDaCoisa } from './coisas';
import { dancar, gargalhar, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { CenaDeCasa } from './index';
import { MARCA, ca, em, estala, hunf, la, naMao, vai } from './rua';

const MEIO = (MARCA.de + MARCA.em) / 2;
/** A obra pronta, de 0 a 1. Serve à cena e ao quintal, onde ela passa o dia seguinte. */
export function obraTorta(e: Ensaio, que: TarefaId, x: number, z: number, k: number, t: number): void {
  if (k <= 0) return; const L = e.lado;
  if (que === 'plantar') { e.poe('montinhoDeTerra', x, 0, z, { tam: 1.1 }); e.poe('florDePontaCabeca', x, 0.1, z, { tam: suave(k), rz: 0.16 * Math.sin(t * 2.1) }); e.poe('regador', x + 0.5 * L, 0, z + 0.1, { rz: -1.4, giro: 0.5 }); }
  else if (que === 'consertar') { e.poe('cercaTorta', x, 0, z, { tam: 0.6 + 0.4 * suave(k), rz: 0.05 * Math.sin(t * 1.7) * (k >= 1 ? 1 : 0), giro: 0.15 * L }); }
  else e.poe('muroDosDois', x, 0, z, { tam: 1, tz: 1, giro: 0.12 * L });
}
const FIGURA: Record<TarefaId, NomeDaFigura> = { plantar: 'quintal', consertar: 'cerca', pintar: 'tintas' };
/** A obra exposta, com a placa do lado. */
export function exposta(e: Ensaio, que: TarefaId, x: number, z: number, t: number): void { obraTorta(e, que, x, z, 1, t); e.mostra('placa', FIGURA[que], x - 0.78, 0.5, z + 0.25, { tam: 0.8, rz: 0.1 }); }

/** O que os dois disputam nos primeiros segundos, e a ferramenta de cada um depois. */
const COISAS: Record<TarefaId, { puxam: NomeDaCoisa; de: NomeDaCoisa; em: NomeDaCoisa; som: 'cavar' | 'martelada' | 'pincel' }> = {
  plantar: { puxam: 'plantinha', de: 'regador', em: 'colher', som: 'cavar' }, consertar: { puxam: 'tabua', de: 'vassoura', em: 'tijolo4', som: 'martelada' }, pintar: { puxam: 'rolo', de: 'rolo', em: 'rolo', som: 'pincel' },
};
const tarefa = (que: TarefaId): CenaDeCasa => ({ dura: 13.5, faz(e, g, i) {
  const { t } = e, { p } = g, L = e.lado, q = COISAS[que], puxa = j(t, 1, 3.7, 0.15), vence = 0.16 * Math.sin(t * 5.5) * puxa, trabalha = j(t, 4.9, 9.1, 0.2), olha = j(t, 9.4, 11.4, 0.15), fim = t > 11.4, meu = i ? -0.5 : 0.95, s = i ? -1 : 1;
  if (t < 1) vai(e, g, i, i ? MARCA.em : MARCA.de, meu, 0.1, 0.9, 0.2); else em(e, g, i, meu + vence, 0.2, 1 - 0.35 * trabalha - 0.9 * olha);
  // primeiro, a briga: os dois puxam a mesma coisa
  G.maos(g, 0.8, 0.05, -0.1, puxa); p.frente = (i ? 1 : -1) * vence * 1.4 - 0.12 * puxa; G.cara(g, i ? 'bravo' : 'furioso', puxa); p.treme = 0.7 * puxa; if (t < 3.7) hunf(g, j(t, 3.5, 3.7, 0.05));
  const solto = entre(t, 3.7, 4.3);
  if (!i) { if (t > 0.9 && t < 3.7) e.poe(q.puxam, (MEIO + vence) * L, 0.72, 0.45, { rz: vence * 2, tam: que === 'consertar' ? 0.8 : 1 }); e.voa(q.puxam, solto, [MEIO * L, 0.75, 0.4], [MEIO * L, 0.05, 0.25], 1.3, { tam: que === 'consertar' ? 0.8 : 1 }, 3); for (const x of [1.1, 2, 2.9]) e.som(x, 'rangido', 0.5, x * 2); e.som(3.7, 'plop', 0.8, 3); e.som(4.3, 'toco', 0.7); if (e.em(4.3)) e.poeira(MEIO * L, 0.1, 0.3, 0.3, 7); }
  G.cara(g, 'susto', j(t, 3.7, 4.7, 0.06)); p.cabP = 0.5 * j(t, 3.7, 4.05, 0.08) - 0.35 * j(t, 4.1, 4.7, 0.08);
  // depois, o trabalho: cada um desfaz um pouco do que o outro fez
  const bate = Math.abs(Math.sin(t * 5 + (i ? 1.5 : 0))) * trabalha; G.mao(g, la(e, i), 0.75, -0.35 + 0.6 * bate, 0, trabalha); p.frente += 0.25 * trabalha * (1 - bate); p.abaixa = 0.25 * trabalha; if (trabalha > 0.3) { naMao(e, g, i, la(e, i), i ? q.em : q.de, -0.1 * s, 0, 0.1, { tam: 0.6, rz: 0.8 * s * L }); G.cara(g, i ? 'esforco' : 'desconfiado', trabalha); }
  if (!i && e.cada(5.1, 9, 0.42) >= 0) { const n = Math.floor(t * 2.4); e.toca(q.som, 0.6, (n % 4) * 2); e.sopro(que === 'pintar' ? 'gota' : 'poeira', MEIO * L + 0.3 * Math.sin(n * 3), 0.5, 0.5, [0.4 * Math.sin(n), 1, 0.5], 0.8, que === 'pintar' ? ['#e3202c', '#2f7de1'][n % 2] : undefined); }
  if (!i && t > 4.6) obraTorta(e, que, MEIO * L, 0.5, entre(t, 5, 9), t);
  // a pausa: olham a obra, olham um para o outro. Está horrível. Os dois adoram
  p.cabT = 0.25 * s * L * olha; G.cara(g, 'desconfiado', olha); if (fim) { G.cara(g, 'orgulho'); p.y = pulinho(t, 11.5 + 0.12 * i, 0.3); G.maos(g, 0.2, 0.9, 0.4, j(t, 11.4, 12.4, 0.1)); if (t > 12.3) gargalhar(g, t, 0.8); if (!i && e.em(11.5)) { e.toca('tcharam', 0.7); for (const x of [-0.5, 0, 0.5]) e.sopro('estrela', (MEIO + x) * L, 1.2, 0.3); } }
  const eu = e.elenco[i].tipo; e.voz(1.1 + 0.5 * i, eu, 'bravo', 0.8); e.voz(9.9 + 0.5 * i, eu, 'fala', 0.6); e.voz(11.7 + 0.3 * i, eu, 'feliz', 0.8); if (e.em(4.75 + 0.1 * i)) estala(e, g, i, 'nota');
} });

/** O que cada um guarda para o melhor amigo. */
const TESOURO: Record<Tipo, NomeDaCoisa> = { robo: 'parafuso', urso: 'travesseiro', palhaco: 'nariz', soldado: 'marmita', mecanico: 'tijolo7', boneca: 'pantufa', carrinho: 'trofeu', articulado: 'espelho', massinha: 'pena', dinossauro: 'chazinho' };
/** O aperto de mão secreto, com onze passos. Eles erram no décimo, e recomeçam. Ninguém mais na cidade sabe fazer. */
const APERTO: CenaDeCasa = { dura: 14, faz(e, g, i) {
  const { t } = e, { p } = g, L = e.lado, s = i ? -1 : 1, x = i ? -0.3 : 0.62, eu = e.elenco[i].tipo, outro = e.elenco[1 - i].tipo, ritmo = 0.42, n = Math.floor((t - 1.3) / ritmo), u = ((t - 1.3) % ritmo) / ritmo, dança = t > 1.3 && t < 5.9, erra = j(t, 5.5, 6.6, 0.06), troca = j(t, 7, 10.6, 0.2);
  if (t < 1.2) { vai(e, g, i, i ? MARCA.em : MARCA.de, x, 0.1, 1, 0.2); G.cara(g, 'feliz'); } else em(e, g, i, x, 0.2, t < 10.8 ? 0.9 : 0.2); G.cara(g, 'feliz');
  if (dança) { const k = Math.sin(Math.PI * u), alto = [0.1, 0.8, 0.1, -0.4, 0.8, 0.5, -0.3, 0.9, 0.1, 0.6, 0.9][n % 11]; G.mao(g, n % 2 ? ca(e, i) : la(e, i), 0.85, alto, -0.05, k); p.y = [0, 0, 0.2, 0, 0, 0.25, 0, 0, 0.2, 0, 0.3][n % 11] * k; p.gira = n === 6 ? 6.28 * suave(u) * s : 0; p.frente = 0.15 * k; if (!i && e.cada(1.3, 5.8, ritmo) >= 0) { e.toca('tapinha', 0.7, [0, 4, 7, 0, 4, 9, 2, 7, 4, 11, 12][n % 11]); e.sopro('estrela', 0.16 * L, 1 + alto * 0.5, 0.4, [0, 1, 0.3], 0.5); } }
  // no décimo passo, um acerta a testa do outro. Silêncio. E os dois caem na risada
  if (!i) e.som(5.55, 'testada', 0.7); G.cara(g, 'susto', erra); p.cabP += 0.4 * pulso(t, 5.6, 0.1); if (t > 6.5 && t < 7.2) gargalhar(g, t);
  // a troca: o tesouro de um pelo tesouro do outro
  const passa = suave(entre(t, 8.2, 9)); G.maos(g, 0.75, 0.1, -0.15, troca); if (troca > 0.3) { const [a, b, c] = e.mao(g, i, la(e, i)), o = [(i ? 0.62 : -0.3) * L + 0.35 * L * (i ? -1 : 1), b, c] as const, arco = 0.5 * Math.sin(Math.PI * passa) * (i ? 1 : 0.5); const grande = eu === 'articulado' ? 0.3 : eu === 'carrinho' || eu === 'soldado' ? 0.8 : 0.9; e.poe(TESOURO[eu], misturar(a, o[0], passa), b + arco, misturar(c, o[2] + 0.1, passa), { tam: grande, rz: 0.2 * Math.sin(t * 3) }); }
  G.cara(g, 'orgulho', j(t, 7.2, 8.4, 0.1)); G.cara(g, 'susto', j(t, 9, 9.8, 0.06)); if (t > 9.8) G.cara(g, 'feliz'); e.voz(7.3 + 0.4 * i, eu, 'fala', 0.7); e.voz(9.2 + 0.4 * i, eu, 'feliz', 0.9); if (!i) { e.som(8.2, 'vento', 0.4, 5); e.som(9, 'plop', 0.6, 4); if (e.em(9.1)) { e.toca('tcharam', 0.5); e.poeira(0.16 * L, 1.2, 0.3, 0.3, 6, 'estrela'); } }
  if (t > 10.8) { dancar(e, g, i, x * L, 0.2); p.amassa *= 1 + 0.04 * quica(t - 10.8); } void outro; if (e.em(1.2)) e.b.voz(eu, 'oi', 0.7);
} };
/** Entram no mesmo caderno das outras cenas de dupla. */
export const CENAS_JUNTOS: Readonly<Record<string, CenaDeCasa>> = { plantar: tarefa('plantar'), consertar: tarefa('consertar'), pintar: tarefa('pintar'), aperto: APERTO };
