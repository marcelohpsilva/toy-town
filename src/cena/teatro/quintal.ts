// A vida no quintal, sem ninguém tocar em nada: cada morador planta, rega e canta do seu jeito, e tem uma mania só dele. Não rende nem custa nada.
// Cada cena cabe num lote: um palmo e meio para cada lado. O humor entra por cima, nos gestos de todos: bravo rega com força demais, feliz rega dançando.
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, limitar, misturar, pulso, suave, trilha } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';
import type { NomeSom } from '../../som/receitas';
import { passos, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { NomeDaCoisa } from './coisas';
import { estala } from './rua';

export type Humor = 'bravo' | 'feliz' | 'normal';
export type Atividade = 'planta' | 'rega' | 'canta' | 'propria' | 'servico';
export interface CenaDeQuintal { dura: number; faz(e: Ensaio, g: G.Gesto, h: Humor): void }
type Cenas = Record<Exclude<Atividade, 'servico'>, CenaDeQuintal>;
const dia = (dura: number, faz: CenaDeQuintal['faz']): CenaDeQuintal => ({ dura, faz });

// ---------- o que se repete ----------
const em = (e: Ensaio, g: G.Gesto, x = 0, z = 0, giro = 0, y = 0): void => e.anda(g, 0, x, z, giro, y);
/** Anda de `a` até `b` entre dois instantes, batendo o pé. Devolve onde está. */
function anda(e: Ensaio, g: G.Gesto, a: number, b: number, t0: number, t1: number, z = 0, olha = 0.15, t = e.t): number { const k = entre(t, t0, t1), x = misturar(a, b, k), vai = k > 0 && k < 1; em(e, g, x, z, vai ? (b > a ? 1.1 : -1.1) : olha); if (vai) passos(g, e.elenco[0].tipo, Math.abs(x - a)); return x; }
const nota = (e: Ensaio, g: G.Gesto, a: number, b: number, passo: number): boolean => { if (e.cada(a, b, passo) < 0) return false; estala(e, g, 0, 'nota'); return true; };
const voz = (e: Ensaio, t: number, tom: Parameters<Ensaio['voz']>[2], vol = 0.6): void => e.voz(t, e.elenco[0].tipo, tom, vol);
const segura = (e: Ensaio, g: G.Gesto, i: 0 | 1, n: NomeDaCoisa, l: Parameters<Ensaio['poe']>[4] = {}, dy = 0): void => { const [x, y, z] = e.mao(g, 0, i); e.poe(n, x, y + dy, z + 0.05, l); };
/** Cava com a colher: terra para os lados, e o montinho cresce. */
function cava(e: Ensaio, g: G.Gesto, a: number, b: number, x: number, z: number, som: NomeSom = 'cavar'): void {
  const k = j(e.t, a, b, 0.2), v = Math.abs(Math.sin((e.t - a) * 5)); if (e.t > a) e.poe('montinhoDeTerra', x, 0, z, { tam: 0.9 * suave(entre(e.t, a, b)) }); if (k <= 0) return;
  g.p.abaixa = misturar(g.p.abaixa, 0.5, k); g.p.frente += 0.4 * k * (1 - 0.5 * v); G.mao(g, 0, 0.75, -0.75 + 0.6 * v, 0, k); segura(e, g, 0, 'colher', { giro: -0.6, rz: -0.7 + v, tam: 0.9 }); if (e.cada(a, b, 0.63) >= 0) { e.toca(som, 0.45, e.acaso(Math.floor(e.t * 3)) * 3); e.poeira(x, 0.1, z, 0.15, 3, 'poeira', '#8a5a2b'); }
}
/** Água do bico até o chão. Com raiva, jorra; contente, cai em gotinhas. */
function molha(e: Ensaio, g: G.Gesto, a: number, b: number, h: Humor, para: readonly [number, number, number], i: 0 | 1 = 0): number {
  const k = j(e.t, a, b, 0.25), muito = h === 'bravo'; G.mao(g, i, 0.85, muito ? 0.35 : 0.05, 0, Math.max(k, 0.5)); const [x, y, z] = e.mao(g, 0, i), l = para[0] >= x ? 1 : -1; e.poe('regador', x + 0.08 * l, y - 0.1, z + 0.08, { giro: l > 0 ? 0 : Math.PI, rz: -0.75 * k * (l > 0 ? 1 : 1), tam: muito ? 1.15 : 1 }); if (k < 0.6) return k;
  const n = muito ? 9 : 5; for (let q = 0; q < n; q++) { const u = (e.t * (muito ? 2.6 : 1.7) + q / n) % 1, de = x + 0.38 * l; e.poe('gota', misturar(de, para[0], u) + 0.05 * Math.sin(q * 3), misturar(y - 0.05, para[1], u * u), misturar(z + 0.08, para[2], u), { tam: muito ? 1.3 : 0.9 }); }
  if (e.cada(a, b, muito ? 0.35 : 0.7) >= 0) { e.toca('pinga', muito ? 0.5 : 0.3, 2 + Math.floor(e.t * 2) % 5); if (muito) e.sopro('gota', para[0], 0.1, para[2], [0.3 * Math.sin(e.t * 9), 1, 0.3], 1); } return k;
}
/** O que o humor faz com qualquer cena: o feliz não para quieto, e o bravo treme. */
function comHumor(e: Ensaio, g: G.Gesto, h: Humor): void {
  if (h === 'feliz') { g.p.y += 0.07 * Math.abs(Math.sin(e.t * 6.3)); g.p.rola += 0.1 * Math.sin(e.t * 6.3); if (g.cara === 'normal') G.cara(g, 'feliz'); }
  else if (h === 'bravo') { if (g.cara === 'normal' || g.cara === 'feliz' || g.cara === 'orgulho') G.cara(g, 'bravo'); g.p.treme += 0.35; if (e.cada(1, 99, 3.1) >= 0) estala(e, g, 0, 'vapor', 0.4); }
}
const olhaDosLados = (g: G.Gesto, t: number, a: number, b: number): void => { const k = j(t, a, b, 0.15); g.p.cabY = misturar(g.p.cabY, 1 * Math.sin(((t - a) / (b - a)) * TAU), k); G.cara(g, 'desconfiado', k); };
const X = 0.75;

// ---------- os três primeiros ----------
const ROBO: Cenas = {
  planta: dia(13, (e, g) => {
    const { t } = e, { p } = g; em(e, g, -0.1, 0, 0.5); cava(e, g, 0.3, 2.4, X, 0.3);
    // mede duas vezes, e só então planta um parafuso
    const mede = j(t, 2.6, 5.4, 0.2); p.abaixa = Math.max(p.abaixa, 0.7 * mede); p.frente += 0.3 * mede; G.maos(g, 0.8, -0.5, 0, mede); if (mede > 0.3) e.poe('regua', X, 0.3 + 0.03 * Math.sin(t * 3), 0.42, { tam: 0.34, rz: t > 4 ? Math.PI / 2 : 0, rx: 1.2 }); G.cara(g, 'desconfiado', mede); for (const x of [3, 4.1]) e.som(x, 'tique', 0.5, 4); voz(e, 4.9, 'fala', 0.5);
    const poe = entre(t, 5.7, 6.5); if (t > 5.7) e.poe('parafuso', X, misturar(1, 0.16, suave(poe)), 0.32, { tam: 2.2, giro: t < 8 ? t * 5 * (1 - poe) : 0 }); G.mao(g, 0, 0.85, misturar(0.2, -0.5, suave(poe)), 0, j(t, 5.6, 6.9, 0.15)); e.som(6.5, 'encaixa', 0.6, 3); p.frente += 0.2 * j(t, 5.6, 6.9, 0.2);
    // e espera. Ele tem todo o tempo do mundo, e um relógio
    if (t > 7) { const q = j(t, 7, 12.6, 0.3); p.abaixa = 0.25 * q; p.frente = 0.15 * q; p.cabP = 0.25 * q; G.maos(g, -0.1, -0.5, -0.2, q); G.cara(g, 'feliz', q); p.antena = 0.25 + 0.2 * Math.sin(t * 2); if (e.cada(7.4, 11, 0.8) >= 0) e.toca('tique', 0.25, 7); const d = j(t, 10.4, 12.4, 0.2); G.cara(g, 'sonso', d); G.mao(g, 1, 0.5, 0.25, -0.1, d); p.cabY = -0.5 * d; e.som(10.6, 'bipDuvida', 0.4); }
  }),
  rega: dia(12, (e, g, h) => {
    // corta fio por fio, com régua
    const { t } = e, { p } = g, n = Math.min(4, Math.floor(Math.max(0, t - 1) / 1.9)), u = (t - 1 - n * 1.9) / 1.9, x0 = -0.15 + 0.3 * n; em(e, g, misturar(x0 - 0.5, x0 - 0.2, 0), -0.05, 0.45); p.abaixa = 0.75; p.frente = 0.35;
    for (let i = 0; i < 5; i++) { const corte = i < n || (i === n && u > 0.72); e.poe('capim', x0 + 0.3 * (i - n) + 0.42, 0, 0.35, { ty: corte ? 0.45 : 1, tx: 0.55, tz: 0.6 }); }
    if (t > 1 && t < 10.5) { e.poe('regua', x0 + 0.42, 0.36, 0.42, { tam: 0.17, rz: Math.PI / 2, rx: 0 }); G.mao(g, 1, 0.9, -0.5, 0); G.mao(g, 0, 0.85, -0.35 - 0.2 * pulso(u, 0.72, 0.1), 0); G.cara(g, 'esforco', j(u, 0.5, 0.85, 0.1)); if (e.cada(1 + 1.9 * 0.72, 10.5, 1.9) >= 0) { e.toca('tique', 0.5, 6); e.toca('linha', 0.4, 3); e.sopro('folha', x0 + 0.42, 0.4, 0.4, [0.3, 1, 0.4], h === 'bravo' ? 1.4 : 0.5, '#7cc648'); } }
    if (t > 10.3) { p.abaixa = 0.2; p.frente = 0; G.cara(g, 'orgulho'); voz(e, 10.5, 'feliz'); } if (e.cada(1.5, 9, 1.9) >= 0) e.toca('bipMomento', 0.2, 3);
  }),
  canta: dia(10, (e, g, h) => {
    // só as vogais, no mesmo tom
    const { t } = e, { p } = g, n = Math.floor((t - 0.9) / 1.5), u = (t - 0.9 - n * 1.5) / 1.5, k = t > 0.9 && t < 8.4 ? j(u, 0.05, 0.75, 0.08) : 0; em(e, g, 0, 0.2, 0.1); G.maos(g, 0.1, -0.9, 0.05); p.boca = (h === 'bravo' ? 1 : 0.7) * k; p.larga = [1.3, 1.1, 1.4, 0.7, 0.5][((n % 5) + 5) % 5]; p.cabP = -0.1 * k; p.amassa = 1 + 0.04 * k; p.antena = 0.3 * k; G.cara(g, 'feliz', 0.4);
    if (nota(e, g, 0.95, 8.3, 1.5)) e.toca('bipOi', h === 'bravo' ? 0.7 : 0.45, 0); if (t > 8.6) { p.frente = 0.5 * j(t, 8.6, 9.7, 0.2); G.cara(g, 'orgulho'); } e.som(8.7, 'servo', 0.3);
  }),
  propria: dia(23, (e, g) => {
    // banho de sol para carregar: vira de lado a cada tantos segundos, como um bife
    const { t } = e, { p } = g, lado = Math.min(2, Math.floor(t / 7.2)), v = entre(t, 7.2 * lado, 7.2 * lado + 0.7), deita = suave(entre(t, 0.6, 1.3)) * (1 - suave(entre(t, 21.4, 22.1))), vira = lado === 0 ? 0 : Math.PI * (lado - 1 + suave(v)); e.poe('tapete', 0, 0, 0.1, { tam: 2.3, tx: 1.15 });
    em(e, g, misturar(0, 0.95, deita), 0.1, misturar(0, Math.PI / 2, deita), 0.38 * deita + (lado ? 0.5 * Math.sin(Math.PI * v) * deita : 0)); p.tomba = -1.5 * deita; p.tombaZ = 0; p.gira = vira * deita; G.maos(g, -0.1, -0.5, 0.35, deita); G.cara(g, lado === 1 && v >= 1 ? 'sono' : 'feliz', 0.8); if (v >= 1 || !lado) G.cara(g, 'orgulho');
    if (lado && e.em(7.2 * lado + 0.05)) e.toca('servo', 0.5); if (lado && e.em(7.2 * lado + 0.7)) { e.toca('lata', 0.35, 4); e.poeira(0, 0.05, 0.1, 0.6, 5); } if (e.cada(1.6, 20.5, 1.1) >= 0) { e.sopro('vapor', 0.2 * Math.sin(t * 5), 0.5, 0.1, [0, 1, 0], 0.4); } for (const x of [6.7, 13.9]) e.som(x, 'liga', 0.35, 5); if (e.cada(2, 20, 3.6) >= 0) e.toca('chiadoDeRadio', 0.1, 6); voz(e, 21.8, 'feliz');
  }),
};
const ronco = (e: Ensaio, g: G.Gesto, a: number, b: number, passo = 2.4): void => { if (e.cada(a, b, passo) < 0) return; const [x, y, z] = e.cabeca(g, 0); e.toca('ronco', 0.4); e.sopro('ze', x, y + 0.35, z); };
const URSO: Cenas = {
  planta: dia(14, (e, g) => {
    const { t } = e, { p } = g, cai = suave(entre(t, 5.2, 5.9)), sai = suave(entre(t, 12.6, 13.4)), d = cai * (1 - sai); em(e, g, misturar(-0.15, X - 0.05, d), misturar(0, 0.25, d), misturar(0.5, 0.1, d), 0); cava(e, g, 0.3, 3.2, X, 0.3);
    // senta para testar. É o buraco mais confortável da cidade
    const senta = j(t, 3.5, 5.3, 0.25); p.abaixa = Math.max(p.abaixa, 0.6 * senta); G.cara(g, 'sonso', senta); p.cabP += 0.3 * senta; G.mao(g, 0, 0.75, -0.7 + 0.2 * Math.abs(Math.sin(t * 7)), 0, senta); voz(e, 3.9, 'fala'); if (e.cada(3.7, 5, 0.45) >= 0) e.toca('tapinha', 0.35);
    if (d > 0) { p.abaixa = Math.max(p.abaixa, 0.95 * d); p.frente = -0.1 * d; p.p1x = p.p2x = 0.28 * d; p.p1y = p.p2y = 0.06 * d; } if (cai >= 1 && !sai) { G.cara(g, 'dorme'); p.bolha = 0.5 + 0.5 * Math.sin(t * 1.9); p.cabT = 0.28; p.amassa = 1 + 0.03 * Math.sin(t * 1.9); } e.som(5.9, 'fumf', 0.7); if (e.em(5.9)) e.poeira(X, 0.1, 0.3, 0.4, 7, 'poeira', '#8a5a2b'); ronco(e, g, 6.4, 12.2);
    if (t > 12.6) { G.cara(g, 'sono'); } voz(e, 12.8, 'triste', 0.5);
  }),
  rega: dia(12.5, (e, g, h) => {
    const { t } = e, { p } = g, pe = suave(entre(t, 4.2, 5.2)), acorda = t > 9.6; em(e, g, -0.25, 0.05, 0.45); e.poe('florzinha', X, 0, 0.35, { tam: 1.1, rz: 0.1 * Math.sin(t * 2) }); molha(e, g, 1.4, 9.5, h, [misturar(X, 0.02, pe), 0.02, misturar(0.35, 0.45, pe)]);
    // dormindo em pé. O regador escorrega até o pé dele
    if (!acorda) { G.cara(g, t > 1.2 ? 'dorme' : 'sono'); p.cabT = 0.2; p.cabP = 0.25; p.rola = 0.1 * Math.sin(t * 1.2); p.bolha = t > 2 ? 0.5 + 0.5 * Math.sin(t * 1.9) : 0; ronco(e, g, 2.2, 9, 2.6); } if (pe > 0.4 && t < 12) e.poe('agua', 0, 0.012, 0.42, { tam: 0.95 * suave(entre(t, 4.8, 9)) });
    if (acorda) { G.cara(g, 'susto', j(t, 9.6, 10.7, 0.06)); p.y = pulinho(t, 9.62, 0.3); if (t > 10.7) { G.cara(g, 'sono'); p.p1y = 0.16 * Math.abs(Math.sin(t * 9)); p.cabP = 0.4; if (e.cada(10.7, 12, 0.35) >= 0) e.sopro('gota', -0.1, 0.15, 0.4, [0.5, 1, 0.4], 0.7); } } voz(e, 9.65, 'susto'); voz(e, 11, 'bravo', 0.5);
  }),
  canta: dia(13, (e, g) => {
    // canção de ninar. No refrão, funciona
    const { t } = e, { p } = g, dorme = t > 6.4; em(e, g, 0, 0.15, 0.1); p.rola = 0.14 * Math.sin(t * 1.9) * (dorme ? 0.3 : 1); G.mao(g, 0, 0.45, -0.1, -0.35); G.mao(g, 1, 0.5, -0.3, -0.35); e.poe('travesseiro', 0.05, 0.95 - 0.35 * suave(entre(t, 6.4, 7.2)), 0.55, { tam: 0.62, rz: 0.2 * Math.sin(t * 1.9) });
    if (!dorme) { G.cara(g, 'sono', 0.7); p.boca = 0.45 * Math.abs(Math.sin(t * 2.1)); if (nota(e, g, 0.6, 6, 0.95)) e.toca('bercinho', 0.35, [0, 3, 5, 3, 0, -2][Math.floor(t) % 6]); const b = j(t, 5.2, 6.4, 0.3); p.boca = Math.max(p.boca, b); p.cabP -= 0.35 * b; } else { G.cara(g, 'dorme'); p.cabP = 0.5; p.cabT = 0.2; p.bolha = 0.5 + 0.5 * Math.sin(t * 1.9); p.abaixa = 0.35; ronco(e, g, 6.7, 12.4, 1.9); } e.som(5.3, 'urBocejo', 0.5);
  }),
  propria: dia(15.5, (e, g) => {
    // arma a rede entre duas árvores. A rede ganha
    const { t } = e, { p } = g, pula = entre(t, 4, 4.7), preso = t > 4.7 && t < 12.4, gira = preso ? (t < 8 ? TAU * 2 * suave(entre(t, 4.7, 7.6)) : 0) : 0, cospe = entre(t, 12.4, 13.1); for (const x of [-1.15, 1.25]) e.poe('arvore', x, 0, -0.35, { tam: 1, rz: preso ? 0.06 * Math.sin(t * 8) * (x < 0 ? 1 : -1) * (t < 8 ? 1 : 0.2) : 0 });
    if (t < 4) { e.poe('rede', 0.05, 0.1, -0.15, { rz: 0.04 * Math.sin(t * 2), ty: 0.9 }); anda(e, g, -0.6, 0, 0.4, 1.6, 0.35, 0); G.maos(g, 0.5, 0.6, 0.2, j(t, 1.6, 3, 0.2)); G.cara(g, 'feliz', j(t, 2.6, 4, 0.1)); p.abaixa = 0.4 * j(t, 3.5, 4.1, 0.1); } voz(e, 1.9, 'feliz'); if (e.cada(1.7, 2.9, 0.5) >= 0) e.toca('rangido', 0.35, 4);
    if (pula > 0 && pula < 1) { em(e, g, 0, misturar(0.35, -0.1, pula), 0, 0.9 * Math.sin(Math.PI * pula) + 0.5 * pula); e.poe('rede', 0.05, 0.1, -0.15, { ty: 0.9 }); G.maos(g, 0.2, 0.9, 0.3); G.cara(g, 'feliz'); } e.som(4.05, 'boing', 0.6); e.som(4.7, 'estica', 0.7);
    // enrolado feito bala: sobram a cabeça e dois pés
    if (preso) { em(e, g, 0, -0.05, 0, 0.55 + 0.08 * Math.sin(t * 3)); p.tombaZ = gira; G.maos(g, 0.05, -0.8, -0.1); e.poe('rede', 0.05, 0.12, -0.02, { ty: 0.9, rx: gira + (t > 8 ? 0.1 * Math.sin(t * 2) : 0), tz: 0.55 }); e.poe('rede', 0.05, 0.12, 0.06, { ty: 0.75, rx: gira + 2.4, tz: 0.5, tam: 0.9 }); G.cara(g, t < 8 ? 'susto' : t < 11.6 ? 'dorme' : 'sono'); if (e.cada(4.9, 7.4, 0.5) >= 0) e.toca('vento', 0.3, 5); if (t > 8) ronco(e, g, 8.3, 11.6, 1.6); } voz(e, 4.9, 'susto', 0.7);
    if (t >= 12.4) { const q = suave(cospe); em(e, g, 0.1, misturar(0, 0.5, q), 0, 0.9 * Math.sin(Math.PI * cospe) + 0.5 * (1 - q)); p.tomba = TAU * q; e.poe('rede', 0.05, 0.1, -0.15, { ty: 0.9, rz: 0.12 * quica(t - 13, 3, 12) }); if (t > 13.1) { p.abaixa = 0.7; p.p1x = p.p2x = 0.25; G.cara(g, 'desconfiado'); G.encara(g, 0.6); } } e.som(12.45, 'boingGrande', 0.5); e.som(13.1, 'ploft', 0.6); if (e.em(13.1)) e.poeira(0.1, 0.05, 0.5, 0.4, 7); voz(e, 13.8, 'bravo', 0.5);
  }),
};
const PALHACO: Cenas = {
  planta: dia(12.5, (e, g) => {
    const { t } = e, { p } = g, espera = j(t, 3.9, 6.2, 0.2), n = [6.6, 8, 9.1].filter((x) => t >= x).length; em(e, g, -0.2, 0, 0.45); cava(e, g, 0.3, 2.5, X, 0.3); const k = entre(t, 2.9, 3.8), ri = pulso(t, 6.55, 0.15) + pulso(t, 7.95, 0.15) + pulso(t, 9.05, 0.15); if (t > 2.9) e.poe('florzinha', X, 0.1, 0.3, { tam: 1.3 * suave(k) * (1 + 0.25 * ri), rz: -0.25 * ri + 0.06 * Math.sin(t * 3) }); e.som(3, 'surge', 0.5, 5); voz(e, 3.4, 'feliz', 0.5);
    // cheira a flor. A flor tem senso de humor
    p.frente = 0.75 * espera; p.cabP = 0.3 * espera; G.cara(g, 'feliz', espera); for (const [q, x] of [6.6, 8, 9.1].entries()) { const u = (t - x) / 0.28; if (u > 0 && u < 1) { const [a, b, c] = e.cabeca(g, 0); for (let i = 0; i < 5; i++) { const w = limitar(u * 1.3 - i * 0.06, 0, 1); e.poe('gota', misturar(X, a, w), misturar(0.7, b, w) + 0.2 * Math.sin(Math.PI * w), misturar(0.35, c, w), { tam: 1.5 }); } } e.som(x, 'splotch', 0.5, 4 + q * 2); if (e.em(x + 0.25)) { const [a, b, c] = e.cabeca(g, 0); for (let i = 0; i < 4; i++) e.sopro('gota', a, b, c, [Math.sin(i * 2), 0.8, 1], 1.2); } const s = j(t, x + 0.2, x + 1, 0.08); G.cara(g, 'susto', s); p.frente -= 0.45 * s; p.cabP -= 0.3 * s; p.mola += 0.2 * pulso(t, x + 0.25, 0.14); }
    if (n === 1 && t > 7.5) { p.frente = 0.6 * j(t, 7.5, 8.1, 0.12); G.cara(g, 'desconfiado'); } if (t > 10.1) { G.cara(g, 'gargalha'); p.rola = 0.15 * Math.sin(t * 12); G.mao(g, 0, 0.7, -0.1, 0); } voz(e, 6.9, 'susto', 0.5); voz(e, 10.2, 'feliz', 0.7);
  }),
  rega: dia(11.5, (e, g, h) => {
    // o cortador puxa, e ele vai atrás quicando
    const { t } = e, { p } = g, v = h === 'bravo' ? 1.25 : 1, liga = j(t, 0.6, 2.2, 0.15), f = (t - 2.4) * v, corre = t > 2.4 && t < 9.4, x = corre ? 0.85 * Math.sin(f * 1.5) : t < 2.4 ? 0 : 0.85 * Math.sin(7 * v * 1.5), vx = Math.cos(f * 1.5), l = vx >= 0 ? 1 : -1, z = 0.15 + (corre ? 0.2 * Math.sin(f * 0.9) : 0), q = Math.abs(Math.sin(t * 9));
    for (let i = 0; i < 7; i++) { const gx = -0.95 + 0.33 * i, feito = t > 3 + 0.5 * Math.abs(i - 3); e.poe('capim', gx, 0, 0.62, { ty: feito ? 0.35 : 0.9, tam: 0.85 }); }
    em(e, g, x - 0.45 * l * (corre ? 1 : 0) - (corre ? 0 : 0.5), z, corre ? 1.1 * l : 0.9, corre ? 0.35 * q : 0); e.poe('cortador', x + (corre ? 0.5 * l : 0.3), 0.02 + 0.03 * Math.abs(Math.sin(t * 40)) * (t > 1.9 ? 1 : 0), z + 0.12, { giro: l > 0 || !corre ? 0 : Math.PI, rz: corre ? 0.15 : 0 });
    G.maos(g, 0.95, -0.1, -0.1, Math.max(liga, corre ? 1 : 0)); p.frente = corre ? 0.5 : 0.1; if (liga > 0) p.frente -= 0.4 * Math.abs(Math.sin(t * 5)) * liga; G.cara(g, corre ? 'susto' : 'esforco', corre ? 1 : liga); p.chapeu = corre ? 0.3 * q : 0; if (e.cada(0.7, 2, 0.5) >= 0) e.toca('catraca', 0.5, 3); e.som(2.2, 'vrum', 0.6, 4);
    if (e.cada(2.5, 9.2, 0.35) >= 0) { e.toca('boing', 0.35, Math.floor(t * 3) % 7); e.sopro('folha', x + 0.5 * l, 0.25, z + 0.2, [-l, 1.2, 0.4], 1, '#7cc648'); } voz(e, 3, 'susto', 0.6); voz(e, 6, 'susto', 0.5); if (t > 9.4) { G.cara(g, 'orgulho'); p.cabT = 0.25 * Math.sin(t * 8); } e.som(9.4, 'ploft', 0.5); voz(e, 9.9, 'feliz', 0.6);
  }),
  canta: dia(12, (e, g, h) => {
    const { t } = e, { p } = g, can = j(t, 0.8, 6.6, 0.15), ag = t > 7.2; em(e, g, 0, 0.25, 0.1); e.poe('microfone', 0.55, 0.9, 0.55, { tam: 1.5, rz: -0.25 }); p.boca = can * (0.45 + 0.5 * Math.abs(Math.sin(t * (h === 'bravo' ? 9 : 5)))); p.mola = 0.25 * can * Math.abs(Math.sin(t * 3)); G.mao(g, 0, 0.5, 0.9, 0.3, can * (0.5 + 0.5 * Math.sin(t * 3))); G.mao(g, 1, 0.7, 0.2, 0.35, can); G.cara(g, 'feliz', can); p.rola = 0.15 * Math.sin(t * 3) * can;
    if (nota(e, g, 0.9, 6.4, 0.45)) { e.toca('cantarola', 0.12, 0); e.toca('caixinha', 0.4, [0, 4, 7, 12, 9, 5, 2, 11][Math.floor(t * 2.2) % 8]); } e.som(6.5, 'tada', 0.5, 2);
    // espera o aplauso. Não veio. Agradece assim mesmo, três vezes
    G.cara(g, 'sonso', j(t, 6.7, 7.4, 0.08)); if (ag) { const u = ((t - 7.2) % 1.4) / 1.4; p.frente = 0.85 * Math.sin(Math.PI * u); G.mao(g, 0, 0.3, -0.1, -0.45); G.mao(g, 1, 0.2, 0.5, 0.7); G.cara(g, 'orgulho'); p.chapeu = 0.25 * Math.sin(Math.PI * u); p.giro = [0, 0.7, -0.7, 0][Math.min(3, Math.floor((t - 7.2) / 1.4))]; } for (const x of [7.3, 8.7, 10.1]) e.som(x, 'boingFundo', 0.3, 5); voz(e, 11.3, 'triste', 0.4);
  }),
  propria: dia(13, (e, g) => {
    // malabarismo com três bolas. Ele tem duas
    const { t } = e, { p } = g, joga = t > 1 && t < 5.6, per = 1.1, bola = (n: number, c: NomeDaCoisa, q = 0) => { const u = ((t / per + n) % 1), va = Math.floor(t / per + n) % 2 ? 1 : -1; e.poe(c, 0.42 * va * Math.cos(Math.PI * u), 1.15 + 1.5 * 4 * u * (1 - u) * 0.62 + q, 0.55, { tam: 1.25 }); }; em(e, g, 0, 0.1, 0.05);
    if (joga) { bola(0, 'bolaDeTenis'); bola(1 / 2, 'bexiga'); G.mao(g, 0, 0.8, 0.1 + 0.3 * Math.max(0, Math.sin(t * 5.7)), 0.1); G.mao(g, 1, 0.8, 0.1 + 0.3 * Math.max(0, -Math.sin(t * 5.7)), 0.1); p.cabP = -0.45; p.cabY = 0.3 * Math.sin(t * 5.7); G.cara(g, 'feliz'); if (e.cada(1.1, 5.5, per / 2) >= 0) e.toca('plop', 0.4, 3 + (Math.floor(t * 2) % 3) * 2); }
    // a terceira: ele espera, olha para cima, olha embaixo do chapéu
    if (t >= 5.6) { const a = limitar((t - 5.6) / 0.5, 0, 1); e.poe('bolaDeTenis', -0.5, misturar(1.2, 0.1, a * a), 0.55, { tam: 1.25 }); e.poe('bexiga', 0.5, misturar(1.2, 0.16, a * a), 0.55, { tam: 1.25 }); } e.som(6.1, 'plop', 0.4); G.maos(g, 0.75, 0.2, 0.1, j(t, 5.6, 8, 0.15)); p.cabP -= 0.55 * j(t, 5.6, 7.7, 0.15); G.cara(g, 'desconfiado', j(t, 6.2, 7.8, 0.1)); voz(e, 6.4, 'fala', 0.5);
    const ch = j(t, 8, 9.6, 0.15); p.chapeu = Math.max(p.chapeu, 0.8 * ch); G.mao(g, 0, 0.1, 1, 0.1, ch); if (ch > 0.5) G.cara(g, 'susto'); e.som(8.1, 'ploc', 0.5, 4); const conta = j(t, 9.9, 11.4, 0.1); G.mao(g, 1, 0.7, 0.35, -0.1, conta); G.cara(g, 'sonso', conta); for (const [q, x] of [10, 10.5].entries()) e.som(x, 'tique', 0.5, 3 + q * 2); if (t > 11.5) { G.cara(g, 'gargalha'); G.maos(g, 0.2, 0.9, 0.5); p.y = pulinho(t, 11.6, 0.3); } voz(e, 11.5, 'feliz', 0.7);
  }),
};

// ---------- os outros ----------
const MECANICO: Cenas = {
  planta: dia(11.5, (e, g) => {
    // uma flor de blocos. Confere o prumo
    const { t } = e, { p } = g, B: NomeDaCoisa[] = ['tijolo3', 'tijolo3', 'tijolo1', 'tijolo0', 'tijolo0', 'tijolo1']; em(e, g, -0.2, 0, 0.45); const L: [number, number][] = [[0, 0.02], [0, 0.2], [0, 0.38], [-0.24, 0.56], [0.24, 0.56], [0, 0.72]], torta = suave(entre(t, 7.4, 8)) * 0.16 * (1 - suave(entre(t, 9.2, 9.6)));
    L.forEach(([x, y], i) => { const a = 0.7 + i * 0.9, u = entre(t, a, a + 0.4); if (u > 0) e.poe(B[i], X + x + torta * y, misturar(y + 0.7, y, u * u), 0.3, { tam: 0.7, rz: -torta * (i > 2 ? 1 : 0.3) }); e.som(a + 0.4, 'bloco', 0.5, i * 2); }); const k = t < 6 ? Math.abs(Math.sin(((t - 0.7) / 0.9) * Math.PI)) : 0; G.mao(g, 0, 0.85, -0.3 + 0.7 * k, 0, t < 6.2 ? 1 : 0); p.frente = 0.2 * k;
    const pr = j(t, 6.4, 9, 0.2); G.mao(g, 1, 0.95, 0.5, -0.05, pr); G.cara(g, 'desconfiado', pr); p.cabT = 0.35 * pr; if (pr > 0.4) segura(e, g, 1, 'parafuso', { tam: 1.4, rz: 3.14 }, -0.3 + 0.03 * Math.sin(t * 4)); e.som(7.5, 'rangido', 0.3, 5); G.mao(g, 0, 0.9, 0.1, 0, j(t, 9.1, 9.9, 0.1)); e.som(9.5, 'bloco', 0.7, -3); if (t > 9.9) G.cara(g, 'orgulho'); voz(e, 6.7, 'fala', 0.5); voz(e, 10, 'feliz');
  }),
  rega: dia(11, (e, g, h) => {
    // tudo em quadrados perfeitos
    const { t } = e, { p } = g, n = Math.floor((t - 0.8) / 2.2), q = limitar(n, 0, 3), cx = [0.25, 0.85, 0.85, 0.25][q], cz = [0.25, 0.25, 0.75, 0.75][q], u = entre(t, 0.8 + 2.2 * q, 2.6 + 2.2 * q); em(e, g, -0.35, 0.05, 0.55); p.abaixa = 0.4; p.frente = 0.3;
    for (let i = 0; i < 4; i++) { const ok = i < n || t > 9.6, x = [0.25, 0.85, 0.85, 0.25][i], z = [0.25, 0.25, 0.75, 0.75][i]; if (ok) e.poe('placaDeGrama', x, 0, z); else for (const [a, b] of [[-0.13, -0.1], [0.14, 0.1]]) e.poe('capim', x + a, 0, z + b, { tam: 0.8, ty: i === q ? 1 - 0.5 * u : 1 }); if (ok) for (const [a, b] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.12], [0.12, 0.12]]) e.poe('capim', x + a, 0.1, z + b, { tam: 0.55, ty: 0.5, tx: 0.9 }); }
    if (t < 9.6) { G.maos(g, 0.9, -0.3, 0); segura(e, g, 0, 'regua', { tam: 0.22, giro: u < 0.5 ? 0 : Math.PI / 2 }); if (e.cada(0.9, 9.4, 0.44) >= 0) { e.toca('linha', 0.35, 2); e.sopro('folha', cx, 0.2, cz, [Math.sin(t * 7), 1, 0.3], h === 'bravo' ? 1.5 : 0.7, '#7cc648'); } } for (const i of [1, 2, 3, 4]) e.som(0.8 + 2.2 * i, 'bloco', 0.5, i * 2); if (t > 9.6) { p.abaixa = 0; G.naCintura(g); G.cara(g, 'orgulho'); } voz(e, 9.8, 'feliz');
  }),
  canta: dia(10.5, (e, g) => {
    const { t } = e, { p } = g, u = (t * 2) % 1, b = Math.abs(Math.sin(t * TAU)); em(e, g, -0.15, 0.05, 0.4); e.poe('tabua', X, 0.3, 0.35, { tam: 0.6 }); e.poe('caixote', X, -0.02, 0.35, { tam: 0.62 }); const on = t > 0.6 && t < 9; G.mao(g, 0, 0.85, -0.25 + 0.75 * b, 0, on ? 1 : 0); if (on) segura(e, g, 0, 'maleta', { tam: 0.38, rz: 0.5 - b }); G.cara(g, 'sonso'); p.boca = 0.25; p.larga = 0.5; p.cabT = 0.18 * Math.sin(t * TAU / 2); p.y = 0.04 * b; void u;
    if (e.cada(0.75, 9, 0.5) >= 0) { const n = Math.floor(t * 2); e.toca('martelo', 0.35, n % 4 ? 0 : 5); if (n % 2 === 0) { e.toca('assobio', 0.28, [0, 3, 5, 7, 5, 3][(n / 2) % 6]); estala(e, g, 0, 'nota'); } } if (t > 9) { G.cara(g, 'susto', j(t, 9, 9.8, 0.06)); p.y = pulinho(t, 9.05, 0.3); } e.som(9.02, 'testada', 0.4); voz(e, 9.1, 'bravo', 0.5);
  }),
  propria: dia(13, (e, g) => {
    // conserta o que não estava quebrado. Agora está
    const { t } = e, { p } = g, mexe = j(t, 2.6, 6.4, 0.15), cai = entre(t, 7.2, 7.7); em(e, g, -0.25, 0.05, 0.45); G.cara(g, 'desconfiado', j(t, 0.5, 2.6, 0.15)); p.frente = 0.4 * j(t, 0.5, 2.6, 0.2); voz(e, 0.9, 'fala', 0.5); if (t < 7.2) e.poe('poste', X, 0, 0.2, { tam: 0.85, rz: 0.05 * Math.sin(t * 22) * mexe }); else { e.poe('poste', X, 0.04 * (1 - cai), 0.2, { tam: 0.85, rz: -1.5 * cai * cai + 0.08 * quica(t - 7.7) * (t > 7.7 ? 1 : 0) }); }
    G.mao(g, 0, 0.9, -0.4 + 0.25 * Math.sin(t * 14), 0, mexe); G.mao(g, 1, 0.9, 0.3, 0, mexe); G.cara(g, 'esforco', mexe); if (e.cada(2.7, 6.2, 0.4) >= 0) { e.toca('rosca', 0.45, Math.floor(t * 2) % 4); e.sopro('faisca', X, 0.4, 0.3, [Math.sin(t * 5), 1, 0.5], 0.8); } G.cara(g, 'orgulho', j(t, 6.5, 7.2, 0.06)); G.naCintura(g, j(t, 6.5, 7.2, 0.1)); voz(e, 6.55, 'feliz', 0.5);
    e.som(7.7, 'lata', 0.7, -3); if (e.em(7.7)) { e.tremer(0.3); e.poeira(X + 0.8, 0.05, 0.2, 0.5, 8); } G.cara(g, 'susto', j(t, 7.6, 8.8, 0.06)); p.y = pulinho(t, 7.7, 0.25); if (t > 8.9) { const s = j(t, 8.9, 12.7, 0.2); G.mao(g, 0, -0.1, 0.95, -0.2, s * j(t, 9, 10.8, 0.2)); G.cara(g, t < 10.8 ? 'sonso' : 'feliz'); olhaDosLados(g, t, 9.2, 10.8); } if (t > 11) { G.mao(g, 1, 0.5, 0.45, 0.1, j(t, 11, 12.6, 0.15)); } e.som(11.1, 'assobio', 0.4);
  }),
};
const BONECA: Cenas = {
  planta: dia(11, (e, g) => {
    // aponta onde a planta deve nascer. A planta que se vire
    const { t } = e, { p } = g, P = [[1.0, 0.45], [0.55, 0.65], [0.85, 0.1]] as const, n = t < 2.6 ? 0 : t < 4.9 ? 1 : 2, k = entre(t, [0.9, 3.1, 5.4][n], [1.6, 3.8, 6.1][n]); em(e, g, -0.25, 0, 0.35); G.mao(g, 0, 0.9, -0.1 - 0.2 * k, 0.2 * (n - 1), j(t, 0.5, 7.3, 0.2)); G.mao(g, 1, 0.08, -0.5, 0.35); p.cabP = 0.2; p.cabY = 0.2 * (n - 1); const [x, z] = P[n], [a, b] = n ? P[n - 1] : [x, z]; e.poe('florzinha', misturar(a, x, n ? suave(k) : 1), n ? 0.25 * Math.sin(Math.PI * k) : 0, misturar(b, z, n ? suave(k) : 1), { tam: 1.15 * (n ? 1 : suave(k)), rz: 0.12 * Math.sin(t * 9) * (k > 0 && k < 1 ? 1 : 0.2) });
    for (const [i, q] of [1, 3.2, 5.5].entries()) { e.som(q, 'surge', 0.4, 4 + i); voz(e, q - 0.4, i === 1 ? 'bravo' : 'fala', 0.5); } G.cara(g, 'bravo', j(t, 2.2, 3.4, 0.1)); G.cara(g, 'desconfiado', j(t, 4.5, 5.7, 0.1)); if (t > 7) { G.cara(g, 'orgulho'); p.giro += -0.3; p.cabT = 0.2; G.mao(g, 0, 0.3, 0.9, -0.15, j(t, 7.2, 10, 0.2)); if (e.em(7.3)) e.poeira(X, 0.7, 0.3, 0.3, 5, 'estrela'); } voz(e, 7.4, 'feliz');
  }),
  rega: dia(11, (e, g, h) => {
    // rega de longe, para não molhar o sapato
    const { t } = e, { p } = g, x = t < 2.4 ? anda(e, g, 0.25, -0.8, 1, 2.2, 0, 0.5) : -0.8; if (t >= 2.4) em(e, g, -0.8, 0, 0.6); e.poe('florzinha', 1.15, 0, 0.4, { tam: 1.1, rz: 0.08 * Math.sin(t * 2) }); void x; p.frente = -0.15; p.p1y = 0.12 * j(t, 2.6, 8, 0.2); const k = j(t, 2.8, 8, 0.25); G.mao(g, 1, 0.1, 0.35, 0.5); G.cara(g, h === 'bravo' ? 'bravo' : 'desconfiado', 0.8);
    G.mao(g, 0, 0.98, 0.35, 0, 1); const [a, b, c] = e.mao(g, 0, 0); e.poe('regador', a + 0.05, b - 0.1, c + 0.05, { rz: -0.6 * k, tam: 0.9 }); if (k > 0.6) for (let i = 0; i < 9; i++) { const u = (t * 1.5 + i / 9) % 1; e.poe('gota', misturar(a + 0.3, 0.98 - 0.1 * Math.sin(i), u), misturar(b, 0.05, u) + 0.9 * 4 * u * (1 - u) * 0.6, misturar(c, 0.45, u), { tam: 1 }); } if (e.cada(3, 7.9, 0.6) >= 0) e.toca('pinga', 0.35, 5 + Math.floor(t) % 3);
    // uma gota perdida. No sapato
    const u = entre(t, 8.1, 8.6); if (u > 0 && u < 1) e.poe('gota', misturar(a + 0.2, -0.7, u), misturar(b, 0.1, u * u), 0.3, { tam: 1.3 }); e.som(8.6, 'pinga', 0.6, 9); if (t > 8.6) { G.cara(g, 'susto', j(t, 8.6, 9.3, 0.05)); p.p1y = 0.3; p.p1x = 0.15; p.y = pulinho(t, 8.65, 0.25); if (t > 9.3) { G.cara(g, 'furioso'); p.treme = 0.5; } } voz(e, 8.7, 'susto', 0.7); voz(e, 9.6, 'bravo', 0.5);
  }),
  canta: dia(11.5, (e, g) => {
    // ópera. Um vidro trinca
    const { t } = e, { p } = g, a = j(t, 0.8, 3.4, 0.2), b = j(t, 4, 7.6, 0.3), trinca = t > 6.6; em(e, g, -0.2, 0.15, 0.2); G.mao(g, 0, 0.55, 0.7, 0.45, Math.max(a * 0.6, b)); G.mao(g, 1, 0.3, 0, -0.3); p.boca = Math.max(0.5 * a * (0.6 + 0.4 * Math.sin(t * 8)), b * (0.9 + 0.1 * Math.sin(t * 26))); p.larga = 0.8; p.cabP = -0.3 * b; p.pesc = 0.1 * b; p.treme = 0.5 * b * entre(t, 5.5, 6.6); G.cara(g, 'orgulho', Math.max(a, b)); p.boca = Math.max(p.boca, 0.9 * b);
    if (!trinca) e.poe('taca', 1, 0, 0.45, { tam: 1.5, rz: 0.06 * Math.sin(t * 50) * j(t, 5, 6.6, 0.3) }); else for (let i = 0; i < 6; i++) { const u = limitar((t - 6.6) / 0.6, 0, 1), q = (i / 6) * TAU; e.poe('caco', 1 + 0.45 * Math.cos(q) * u, misturar(0.55, 0.02, u) + 0.9 * u * (1 - u), 0.45 + 0.3 * Math.sin(q) * u, { rx: 4 * u + i, rz: 3 * u, tam: 1.3 }); }
    if (nota(e, g, 0.9, 3.2, 0.55)) e.toca('boFala', 0.35, [0, 4, 7, 4, 9][Math.floor(t * 1.8) % 5]); for (const [q, x] of [4.1, 4.9, 5.7].entries()) e.som(x, 'boFeliz', 0.5, 5 + 3 * q); nota(e, g, 4.1, 6.5, 0.3); e.som(6.6, 'quebrou', 0.5, 9); e.som(6.62, 'caixinha', 0.5, 12); G.cara(g, 'susto', j(t, 6.9, 8.4, 0.08)); if (t > 8.4) { G.cara(g, 'orgulho'); p.frente = 0.4 * j(t, 8.6, 10.4, 0.3); G.maos(g, 0.1, -0.4, 0.7, j(t, 8.6, 10.6, 0.2)); } voz(e, 8.8, 'feliz', 0.6);
  }),
  propria: dia(14.5, (e, g, h) => {
    // desfila do portão até a porta. Volta, porque o vento não ajudou
    const { t } = e, { p } = g, desfila = (q: number) => { p.rola += 0.13 * Math.sin(q * 11); G.mao(g, 0, 0.08, -0.5, 0.38); G.mao(g, 1, 0.1, -0.5 + 0.2 * Math.sin(q * 11), 0.5); G.cara(g, h === 'bravo' ? 'bravo' : 'orgulho'); }; e.poe('tapete', -0.35, 0, 0.35, { tam: 1.35, tx: 1.5 }); e.poe('tapete', 0.75, 0, 0.35, { tam: 1.35, tx: 1.5 });
    if (t < 4.6) { const x = anda(e, g, -1, 1, 0.5, 4.2, 0.35, -0.3); desfila(x); } else if (t < 7.6) { em(e, g, 1, 0.35, misturar(-0.3, -1.1, suave(entre(t, 6.6, 7.4)))); G.cara(g, 'desconfiado'); const v = j(t, 4.7, 6.2, 0.2); G.mao(g, 0, 0.35, 0.35, 0.1, v); p.cabT = 0.3 * v; } else if (t < 9) { const x = anda(e, g, 1, -1, 7.6, 8.9, 0.35, 0.3); void x; G.cara(g, 'bravo'); } else if (t < 13) { const x = anda(e, g, -1, 1, 9.3, 12.6, 0.35, -0.3); desfila(x); if (e.cada(9.4, 12.6, 0.15) >= 0) e.sopro('folha', x + 0.9, 0.8 + 0.5 * Math.sin(t * 7), 0.4, [-1.5, 0.3, 0.2], 0.9, '#ffb3d6'); } else { em(e, g, 1, 0.35, 0); p.giro = TAU * suave(entre(t, 13, 13.7)); G.maos(g, 0.1, 0.8, 0.5); G.cara(g, 'feliz'); }
    if (e.cada(0.6, 4.1, 0.37) >= 0 || e.cada(9.4, 12.5, 0.37) >= 0) e.toca('toco', 0.25, 8); e.som(9.4, 'vento', 0.5, 2); voz(e, 5, 'bravo', 0.5); voz(e, 13.1, 'feliz', 0.6); e.som(13.1, 'flash', 0.4);
  }),
};
const CARRINHO: Cenas = {
  planta: dia(11, (e, g) => {
    // planta, buzina, e cobra que cresça logo
    const { t } = e, { p } = g, br = t > 9.4 ? suave(entre(t, 9.4, 9.9)) : 0.12 * suave(entre(t, 2.4, 2.8)); em(e, g, -0.3, 0.15, 1.1); cava(e, g, 0.3, 2, X, 0.35); if (t > 2.3) e.poe('florzinha', X, 0.06, 0.35, { tam: 1.25 * br, rz: 0.1 * Math.sin(t * 30) * j(t, 9.4, 10, 0.2) }); const B = [3.2, 3.7, 5, 5.3, 5.6, 7, 7.2, 7.4, 7.6]; for (const x of B) { e.som(x, 'caBravo', 0.5, 3); p.frente += 0.12 * pulso(t, x, 0.12); p.boca = Math.max(p.boca, j(t, x - 0.1, x + 0.22, 0.06)); } G.cara(g, 'bravo', j(t, 3, 9.2, 0.1)); if (e.cada(3.2, 9, 0.5) >= 0) { e.sopro('vapor', -0.9, 0.3, 0.1, [-1, 0.4, 0], 0.7); } p.treme = 0.5 * j(t, 6.6, 9.3, 0.2);
    e.som(9.45, 'surge', 0.6, 8); G.cara(g, 'feliz', t > 9.9 ? 1 : 0); p.y = pulinho(t, 9.9, 0.25); voz(e, 10, 'feliz'); e.som(0.4, 'vrum', 0.3, 3);
  }),
  rega: dia(7.5, (e, g, h) => {
    // a grama toda em dois segundos. Só numa faixa
    const { t } = e, { p } = g, u = entre(t, 1.8, h === 'bravo' ? 2.4 : 2.8), x = misturar(-1.1, 1.05, suave(u)); em(e, g, x, 0.35, t > 5.4 ? 0.2 : Math.PI / 2); p.roda = x * 9; for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) { const gx = -0.95 + 0.38 * i; e.poe('capim', gx, 0, [-0.1, 0.35, 0.8][l], { ty: l === 1 && x > gx - 0.3 ? 0.18 : 0.9, tam: 0.75 }); }
    const ac = j(t, 0.4, 1.8, 0.1); p.treme = 0.8 * ac; p.frente = -0.12 * ac; G.cara(g, 'esforco', ac); if (e.cada(0.5, 1.7, 0.25) >= 0) e.sopro('vapor', x - 0.6, 0.2, 0.35, [-1, 0.5, 0], 1); e.som(0.5, 'vrum', 0.6); e.som(1.8, 'patina', 0.5, 3); if (u > 0 && u < 1) { p.frente = 0.15; G.cara(g, 'gargalha'); e.sopro('folha', x + 0.3, 0.3, 0.4, [-1, 1.5, 0.3], 1.3, '#7cc648'); } e.som(2.9, 'freada', 0.5); if (t > 3.1) { G.cara(g, 'orgulho'); p.cabY = -0.4; } voz(e, 3.3, 'feliz'); if (t > 5.4) { G.encara(g); G.cara(g, 'sonso'); }
  }),
  canta: dia(7, (e, g) => {
    // canta pneu. Só isso
    const { t } = e, { p } = g, k = j(t, 1, 3.6, 0.1); em(e, g, 0, 0.3, 0.9 + (k > 0 ? 0.25 * Math.sin(t * 14) * k : 0)); p.roda = t * 40 * (k > 0 ? 1 : 0); p.treme = 0.9 * k; G.cara(g, 'esforco', k); p.boca = 0.5 * k; if (e.cada(1, 3.5, 0.14) >= 0) { e.sopro('vapor', -0.45, 0.1, 0.1, [-1, 0.7, 0.2], 1.2); e.sopro('vapor', -0.2, 0.1, 0.6, [-0.7, 0.7, 0.5], 1); } e.som(1, 'freada', 0.7, 5); e.som(1.9, 'freada', 0.7, 8); e.som(2.8, 'freada', 0.7, 12); nota(e, g, 1, 3.5, 0.5); if (t > 3.8) { G.cara(g, 'orgulho'); p.frente = 0.15 * j(t, 4.2, 5.2, 0.2); } voz(e, 4.3, 'feliz', 0.5);
  }),
  propria: dia(14.5, (e, g) => {
    // lava a si mesmo e estaciona na sombra, em três manobras
    const { t } = e, { p } = g, lava = j(t, 0.5, 5.4, 0.2); e.poe('arvore', 1.15, 0, -0.45, { tam: 1.25 }); const M: [number, number, number, number][] = [[5.8, 0, 0.3, 0.6], [6.9, 0.75, 0.55, 1.4], [7.4, 0.75, 0.55, 1.4], [8.4, 0.1, 0.1, 0.9], [8.9, 0.1, 0.1, 0.9], [9.9, 0.85, 0.3, 1.9], [10.4, 0.85, 0.3, 1.9], [11.4, 0.55, 0.15, 0.4]], n = M.findIndex((m) => t < m[0]), b = n < 0 ? M[M.length - 1] : M[n], a = n > 0 ? M[n - 1] : b, k = suave(entre(t, a[0], b[0])); em(e, g, misturar(a[1], b[1], k), misturar(a[2], b[2], k), misturar(a[3], b[3], k)); p.roda = t * 9 * (k > 0 && k < 1 ? 1 : 0);
    if (lava > 0) { G.mao(g, 0, 0.5 + 0.3 * Math.sin(t * 7), 0.3 + 0.3 * Math.cos(t * 7), -0.1, lava); G.mao(g, 1, 0.3, 0.1 + 0.3 * Math.sin(t * 7), 0.1, lava); segura(e, g, 0, 'flanela', { tam: 1.1 }); for (let i = 0; i < 5; i++) e.poe('bolhaDeSabao', -0.4 + 0.2 * i, 0.55 + 0.25 * Math.sin(t * 2 + i * 2), 0.55 + 0.1 * Math.sin(i), { tam: (0.5 + 0.3 * Math.sin(i * 5)) * lava }); G.cara(g, 'feliz', lava); if (e.cada(0.6, 5.2, 0.45) >= 0) e.toca('esponja', 0.4, Math.floor(t * 2) % 5); }
    if (t > 5.8 && t < 11.4) { G.cara(g, 'esforco'); if (e.cada(6.9, 10.5, 1.5) >= 0) { e.toca('freada', 0.35, 6); } e.som(7.4, 'bipRapido', 0.3, 4); e.som(8.9, 'vrum', 0.3, 4); e.som(10.4, 'bipRapido', 0.3, 4); } e.som(9.95, 'toco', 0.5); if (e.em(9.95)) for (let i = 0; i < 4; i++) e.sopro('folha', 1.1, 1.5, -0.3, [Math.sin(i * 2), 0.5, 0.6], 0.8, '#5aa330'); if (t > 11.5) { G.cara(g, 'orgulho'); p.abaixa = 0.3; } voz(e, 11.7, 'feliz');
  }),
};
const ARTICULADO: Cenas = {
  planta: dia(11.5, (e, g) => {
    // levanta o vaso como se pesasse uma tonelada
    const { t } = e, { p } = g, pega = suave(entre(t, 0.8, 1.6)), sobe = suave(entre(t, 2.2, 5)) + 0.04 * Math.sin(t * 17) * j(t, 2.2, 7, 0.3), larga = entre(t, 7.4, 7.9), y = larga > 0 ? misturar(1.85, 0, larga * larga) : misturar(0, 1.85, limitar(sobe, 0, 1)); em(e, g, -0.05, 0.05, 0.15); p.abaixa = 0.7 * pega * (1 - limitar(sobe * 1.4, 0, 1)); G.maos(g, misturar(0.8, 0.15, sobe), misturar(-0.7, 0.98, sobe), 0.05, pega * (1 - larga)); e.poe('plantinha', 0.05 + 0.5 * larga, y + 0.02, misturar(0.55, 0.3, sobe) + 0.1 * larga, { tam: 1.05 }); p.treme = 1 * j(t, 1.8, 7.3, 0.2); G.cara(g, 'esforco', j(t, 1.4, 7.3, 0.1)); p.rola = 0.08 * Math.sin(t * 5) * j(t, 4, 7.3, 0.2);
    voz(e, 1.9, 'bravo', 0.6); voz(e, 4, 'bravo', 0.7); if (e.cada(2, 7, 0.7) >= 0) { e.toca('rangido', 0.3, 6); estala(e, g, 0, 'gota', 0.2); } e.som(7.9, 'plop', 0.7); if (e.em(7.9)) { e.tremer(0.3); e.poeira(0.55, 0.05, 0.4, 0.4, 6); } if (t > 8) { G.maos(g, 0.05, 0.55, 0.75, j(t, 8, 11, 0.15)); G.cara(g, 'orgulho'); p.cabY = 0.7 * Math.sin((t - 8) * 1.6); } voz(e, 8.3, 'feliz');
  }),
  rega: dia(12, (e, g, h) => {
    // trava no meio, com o regador ligado
    const { t } = e, { p } = g, trava = t > 2.8 && t < 9.2; em(e, g, -0.25, 0.05, 0.45); const k = molha(e, g, 1.2, 10, h, [X, 0.03, 0.4]); void k; if (trava) { p.cabT = 0.3; p.rola = 0.2; p.frente = 0.15; p.p1y = 0.15; G.cara(g, 'susto', 0.7); p.palpE = p.palpD = 1.1; p.olhoX = Math.sin(t * 2.5); G.mao(g, 1, 0.5, 0.5, 0.35); } e.som(2.8, 'trava', 0.7); if (t > 3) { e.poe('agua', X, 0.012, 0.4, { tam: 1.7 * suave(entre(t, 3, 9)) }); } e.poe('florzinha', X, 0.02 * Math.sin(t * 3) + 0.06 * suave(entre(t, 4, 8)), 0.35, { tam: 1.1, rz: 0.5 * Math.sin(t * 1.3) * suave(entre(t, 5, 8)) });
    if (e.cada(4, 9, 1.7) >= 0) e.toca('soluco', 0.3, 5); const s = j(t, 9.2, 10, 0.05); p.treme = s; e.som(9.2, 'desgruda', 0.6); if (t > 10.1) { G.cara(g, 'sonso'); G.mao(g, 1, 0.1, 0.6, 0.6); } voz(e, 10.3, 'fala', 0.6);
  }),
  canta: dia(10, (e, g) => {
    // canta o próprio nome, e faz pose em cada sílaba
    const { t } = e, { p } = g, n = Math.floor((t - 0.7) / 1.25), u = (t - 0.7 - n * 1.25) / 1.25, on = t > 0.7 && t < 8.2; em(e, g, 0, 0.2, 0.1); const q = ((n % 4) + 4) % 4, k = on ? suave(u / 0.16) : 0; [[0.05, 0.55, 0.75, 0.05, 0.55, 0.75], [0.3, 0.95, 0.2, 0.1, -0.5, 0.4], [0.9, 0.4, -0.1, 0.4, 0.1, 0.2], [0.1, 0.95, 0.3, 0.1, 0.95, 0.3]].slice(q, q + 1).forEach((m) => { G.mao(g, 0, m[0], m[1], m[2], k); G.mao(g, 1, m[3], m[4], m[5], k); }); p.boca = on ? 0.8 * j(u, 0, 0.55, 0.06) : 0; p.giro += on ? [0, 0.6, -0.6, 0][q] * k : 0; p.p1x = q === 2 ? 0.2 * k : 0; G.cara(g, 'orgulho', on ? 1 : 0); p.boca = on ? 0.8 * j(u, 0, 0.55, 0.06) : 0;
    if (nota(e, g, 0.72, 8, 1.25)) { e.toca('arFala', 0.55, [0, 2, 4, 7][q]); e.toca('tapinha', 0.3, 4); } if (t > 8.2) { G.cara(g, 'feliz'); G.maos(g, 0.2, 0.95, 0.35); p.y = pulinho(t, 8.3, 0.3); } voz(e, 8.3, 'feliz', 0.7);
  }),
  propria: dia(12.5, (e, g) => {
    // noventa e oito, noventa e nove... e faz a primeira
    const { t } = e, { p } = g, conta = [0.8, 1.9], desce = t < 4.2 ? 0 : t < 8.2 ? suave(entre(t, 4.2, 5.4)) * (1 - 0) : 0, d = suave(entre(t, 0.1, 0.6)) * (1 - suave(entre(t, 10.2, 10.9))), sobe = suave(entre(t, 6.6, 8.2)), y = t < 8.9 ? desce * (1 - sobe) : 0; em(e, g, misturar(0, -0.85, d), 0.3, misturar(0, Math.PI / 2, d), 0.42 * d - 0.28 * y * d + (t > 8.9 ? -0.32 * suave(entre(t, 8.9, 9.05)) * d : 0)); p.tomba = 1.42 * d; G.maos(g, 0.9 - 0.5 * y - (t > 8.9 ? 0.6 : 0), 0.05, 0.2, d); p.cabP = -0.7 * d;
    for (const x of conta) { const s = j(t, x, x + 0.7, 0.1); p.boca = Math.max(p.boca, 0.6 * s); voz(e, x, 'fala', 0.6); e.som(x, 'tique', 0.4, 5); } G.cara(g, 'orgulho', t < 4 ? 1 : 0); G.cara(g, 'esforco', j(t, 4.1, 8.8, 0.1)); p.treme = 1 * j(t, 6, 8.8, 0.3); if (e.cada(6, 8.6, 0.6) >= 0) { e.toca('rangido', 0.35, 4); estala(e, g, 0, 'gota', 0.1); } voz(e, 6.2, 'bravo', 0.7); e.som(8.95, 'ploft', 0.7); if (e.em(8.95)) { e.tremer(0.3); e.poeira(0.3, 0.05, 0.3, 0.5, 8); } if (t > 11) { G.cara(g, 'orgulho'); G.maos(g, 0.05, 0.55, 0.75); } voz(e, 11.1, 'feliz', 0.7);
  }),
};
const MASSINHA: Cenas = {
  planta: dia(12.5, (e, g) => {
    // planta um pedaço de si. Nasce uma mini ela, que acena e murcha
    const { t } = e, { p } = g, tira = j(t, 0.5, 2.2, 0.2), cresce = suave(entre(t, 3.8, 4.8)), murcha = suave(entre(t, 8.2, 9.8)), k = cresce * (1 - 0.75 * murcha); em(e, g, -0.25, 0.05, 0.4); G.mao(g, 0, misturar(0.2, 0.9, entre(t, 1, 2)), 0.1, -0.2, tira); p.largo = 1 - 0.08 * entre(t, 1, 1.5); p.amassa = 1 - 0.1 * tira; G.cara(g, 'esforco', j(t, 0.5, 1.4, 0.1)); e.som(1.2, 'plop', 0.6, 5); e.voa('bexiga', entre(t, 1.9, 2.5), [0.4, 0.7, 0.4], [X, 0.05, 0.35], 0.5, { tam: 0.6 }); if (t > 2.4) e.poe('montinhoDeTerra', X, 0, 0.35, { tam: 0.7 }); e.som(2.5, 'splotch', 0.5, 3);
    G.cara(g, 'susto', j(t, 3.8, 4.6, 0.08)); G.cara(g, 'feliz', j(t, 4.7, 8.2, 0.1)); if (k > 0) e.poe('miniMassa', X, 0.12, 0.36, { tam: 1.5 * k, ty: 1 - 0.5 * murcha, tx: 1 + 0.35 * murcha, rz: 0.25 * Math.sin(t * 8) * j(t, 5, 7.6, 0.2) + 0.5 * murcha }); e.som(3.9, 'surge', 0.6, 7); G.mao(g, 0, 0.3, 0.8, 0.3 + 0.2 * Math.sin(t * 8), j(t, 5.4, 7.8, 0.15)); for (const x of [5.1, 5.9, 6.7]) e.som(x, 'maOi', 0.35, 9); voz(e, 5.6, 'oi', 0.6); G.cara(g, 'triste', t > 8.6 ? 1 : 0); p.amassa *= 1 - 0.12 * suave(entre(t, 8.6, 9.6)); e.som(8.4, 'desgruda', 0.4, 4); voz(e, 9, 'triste', 0.6);
  }),
  rega: dia(12, (e, g, h) => {
    // a água era para a flor. Ela absorve tudo e incha
    const { t } = e, { p } = g, inc = suave(entre(t, 2.6, 7.6)) * (1 - suave(entre(t, 8.8, 9.1))); em(e, g, -0.15, 0.1, 0.35); e.poe('florzinha', 1.15, 0, 0.35, { tam: 1, rz: -0.25 - 0.3 * suave(entre(t, 3, 8)) }); if (t < 8.6) { const k = j(t, 1, 8.4, 0.25); G.mao(g, 0, 0.45, 0.85, 0.1); const [x, y, z] = e.mao(g, 0, 0); e.poe('regador', x, y, z + 0.05, { rz: 0.8 * k, giro: Math.PI * 0, tx: -1 }); if (k > 0.6) { const [a, b, c] = e.cabeca(g, 0); for (let i = 0; i < 5; i++) { const u = (t * 2.2 + i / 5) % 1; e.poe('gota', misturar(x - 0.3, a, u), misturar(y, b, u), misturar(z, c, u) + 0.05, { tam: h === 'bravo' ? 1.3 : 1 }); } } if (e.cada(1.2, 8.2, 0.6) >= 0) e.toca('glup', 0.35, Math.floor(t) % 6); }
    p.largo = 1 + 0.6 * inc; p.alto = 1 + 0.18 * inc; p.barriga = inc; p.amassa *= 1 + 0.03 * Math.sin(t * 6) * inc; G.cara(g, t < 5.5 ? 'feliz' : 'susto', t > 1.4 ? 1 : 0); if (t > 8.8 && t < 9.5) { G.cara(g, 'susto'); if (e.cada(8.8, 9.4, 0.08) >= 0) { const q = t * 31; e.sopro('gota', -0.1, 0.9, 0.3, [Math.sin(q), 0.9, Math.cos(q)], 1.8); } } e.som(8.8, 'splotch', 0.8); if (t > 9) e.poe('agua', 0.2, 0.012, 0.35, { tam: 1.6 * suave(entre(t, 9, 9.5)) }); if (t > 9.6) { G.cara(g, 'sonso'); } voz(e, 6, 'susto', 0.5); voz(e, 9.8, 'feliz', 0.6);
  }),
  canta: dia(9.5, (e, g) => {
    // borbulha
    const { t } = e, { p } = g, on = j(t, 0.7, 7.6, 0.2), n = (t * 1.6) % 1; em(e, g, 0, 0.2, 0.1); p.largo = 1 + 0.1 * Math.sin(t * 10) * on; p.alto = 1 - 0.08 * Math.sin(t * 10) * on; p.boca = 0.7 * on * Math.abs(Math.sin(t * 5)); p.larga = 0.6; p.cabP = -0.2 * on; G.cara(g, 'feliz', on); G.maos(g, 0.2, 0.2 + 0.2 * Math.sin(t * 5), 0.5, on); const [x, y, z] = e.cabeca(g, 0); for (let i = 0; i < 6; i++) { const u = (t * 0.45 + i / 6) % 1; if (on > 0.5) e.poe('bolhaDeSabao', x + 0.5 * Math.sin(i * 2.4 + u * 3) * u, y - 0.1 + 1.5 * u, z + 0.15, { tam: 0.35 + 0.8 * u * (1 - u * u) }); } void n;
    if (e.cada(0.8, 7.5, 0.31) >= 0) { const q = Math.floor(t * 3.2); e.toca(q % 3 ? 'ploc' : 'glup', 0.35, [0, 4, 7, 12, 7, 4, 2, 9][q % 8]); } e.som(8, 'bolhaEstoura', 0.5); if (t > 8) { G.cara(g, 'susto', j(t, 8, 8.5, 0.05)); G.cara(g, 'feliz', t > 8.5 ? 1 : 0); } voz(e, 8.5, 'feliz', 0.5);
  }),
  propria: dia(13, (e, g) => {
    // imita quem passa na rua. Sempre erra o nariz
    const { t } = e, { p } = g, a = j(t, 1.4, 4, 0.2), b = j(t, 4.8, 7.4, 0.2), c = j(t, 8.2, 10.6, 0.2); em(e, g, 0, 0.2, 0.1); G.cara(g, 'desconfiado', j(t, 0.2, 1.4, 0.1)); p.cabY = 0.7 * j(t, 0.2, 1.3, 0.2); p.alto = 1 + 0.4 * a - 0.3 * b + 0.15 * c; p.largo = 1 - 0.28 * a + 0.4 * b; p.rola = 0.12 * Math.sin(t * 7) * (a + b); G.mao(g, 0, 0.1, -0.5, 0.35, a); G.maos(g, 0.1, -0.9, 0.15, b); G.cara(g, 'orgulho', Math.max(a, c)); G.cara(g, 'bravo', b);
    const [x, y, z] = e.cabeca(g, 0), n: [NomeDaCoisa, number, number][] = [['bico', a, 1.6], ['nariz', b, 2], ['capacete', c, 0]]; for (const [q, k, t0] of n) if (k > 0.2 && t0) e.poe(q, x + (q === 'bico' ? 0.02 : 0), y - 0.05, z + 0.16, { tam: (q === 'bico' ? 1.5 : 2.1) * k, giro: q === 'bico' ? -1.3 : 0 }); if (c > 0.2) { e.poe('bico', x - 0.3 * c, y + 0.1, z + 0.1, { tam: 1.3 * c, giro: 3.6 }); e.poe('nariz', x + 0.25, y + 0.28, z, { tam: 1.4 * c }); } for (const q of [1.4, 4.8, 8.2]) { e.som(q, 'plop', 0.6, 3); voz(e, q + 0.5, 'fala', 0.5); } if (e.em(1.45) || e.em(4.85) || e.em(8.25)) e.poeira(0, 1, 0.4, 0.3, 5, 'poeira', '#c9a8f5');
    if (t > 10.9) { G.cara(g, 'triste', j(t, 10.9, 11.8, 0.1)); G.mao(g, 0, 0.75, 0.75, -0.2, j(t, 10.9, 12, 0.15)); if (t > 11.9) G.cara(g, 'feliz'); } voz(e, 11, 'triste', 0.5);
  }),
};
const DINO: Cenas = {
  planta: dia(11.5, (e, g) => {
    // cheira a flor com delicadeza. Espirra. Não há mais flor
    const { t } = e, { p } = g, ch = j(t, 1, 4.4, 0.4), vem = j(t, 4.4, 5.6, 0.3), atchim = t > 5.6; em(e, g, -0.35, 0, 0.65); e.poe('montinhoDeTerra', X + 0.1, 0, 0.45, { tam: 0.7 }); if (!atchim) e.poe('florzinha', X + 0.1, 0.06, 0.45, { tam: 1.15 * suave(entre(t, 0.1, 0.7)), rz: 0.12 * Math.sin(t * 3) * ch }); p.abaixa = 0.45 * ch; p.frente = 0.55 * ch; p.cabP = 0.25 * ch; G.cara(g, 'feliz', ch); if (e.cada(1.5, 4, 0.7) >= 0) { e.toca('farejar', 0.4, 4); } p.cabP -= 0.7 * vem; p.frente -= 0.3 * vem; G.cara(g, 'susto', vem); voz(e, 2, 'feliz', 0.4); e.som(4.6, 'prendeAr', 0.4);
    e.som(5.6, 'espirro', 0.9); if (e.em(5.6)) { e.tremer(0.5); for (let i = 0; i < 10; i++) e.sopro('folha', X + 0.1, 0.5, 0.45, [1 + Math.sin(i), 0.6 + 0.4 * Math.cos(i * 3), 0.5 * Math.sin(i * 5)], 1.8, i % 3 ? '#ff6fb0' : '#63b53c'); } const s = j(t, 5.55, 6.1, 0.05); p.frente += 0.8 * s; p.cabP += 0.5 * s; p.boca = Math.max(p.boca, s); G.cara(g, 'susto', j(t, 6.1, 7.4, 0.08)); if (atchim) { const u = (t - 5.6) * 0.7; if (u < 1) e.poe('florzinha', X + 0.3 + 2.2 * u, 0.5 + 1.6 * u, 0.5, { tam: 1 - 0.8 * u, rz: -u * 14 }); } if (t > 7.5) { G.cara(g, 'triste'); G.maos(g, 0.5, -0.1, -0.3); p.cabP = 0.35; } voz(e, 7.7, 'triste', 0.6);
  }),
  rega: dia(11.5, (e, g, h) => {
    // come a grama, com vergonha
    const { t } = e, { p } = g, n = [1.8, 3.4, 5].filter((x) => t > x).length, morde = [1.8, 3.4, 5].reduce((s, x) => Math.max(s, j(t, x - 0.5, x + 0.25, 0.25)), 0); em(e, g, -0.4, 0.05, 0.75); for (let i = 0; i < 4; i++) e.poe('capim', 0.5 + 0.28 * i, 0, 0.45, { tam: 1.05, ty: i < n ? 0.25 : 1.1 }); p.frente = 0.85 * morde; p.abaixa = 0.55 * morde; p.cabP = 0.5 * morde; p.boca = h === 'bravo' ? morde : 0.6 * morde; for (const x of [1.8, 3.4, 5]) { e.som(x, 'nhac', 0.6, 2); if (e.em(x)) e.poeira(0.6, 0.3, 0.45, 0.2, 4, 'folha', '#7cc648'); const m = j(t, x + 0.3, x + 1, 0.1); p.larga = misturar(p.larga, 0.8 + 0.3 * Math.sin(t * 16), m); G.cara(g, 'sonso', m); olhaDosLados(g, t, x + 0.3, x + 1.1); }
    // percebe que alguém viu
    if (t > 6.6) { const v = j(t, 6.6, 10.8, 0.15); G.encara(g, v); G.cara(g, 'susto', j(t, 6.6, 7.5, 0.06)); if (t > 7.5) { G.cara(g, 'triste', 0.8); p.calor = v; G.maos(g, 0.6, 0.55, -0.35, v * 0.9); p.rabo = 0.5 * Math.sin(t * 3); p.cabP += 0.3; } if (v > 0.5) { const [x, y, z] = e.cabeca(g, 0); e.poe('capim', x + 0.12, y - 0.3, z + 0.05, { tam: 0.35, rz: -1.2 }); } } voz(e, 6.7, 'susto', 0.5); voz(e, 8, 'triste', 0.5);
  }),
  canta: dia(11, (e, g) => {
    // canta fininho, atrás da árvore. A árvore não cobre nem um terço
    const { t } = e, { p } = g, on = j(t, 1.6, 7.4, 0.2), x = t < 1.4 ? anda(e, g, -0.6, 0, 0.1, 1.3, -0.25, 0.1) : (em(e, g, 0, -0.25, 0.1), 0); void x; e.poe('arvore', 0.05, 0, 0.45, { tam: 1, rz: 0.03 * Math.sin(t * 5) * on }); p.boca = 0.35 * on * Math.abs(Math.sin(t * 6)); p.larga = 0.5; p.cabT = 0.2 * Math.sin(t * 2.4) * on; G.cara(g, 'feliz', on); G.maos(g, 0.5, 0.2, -0.3, on); p.pesc = 0.06 * on; p.rabo = 0.5 * Math.sin(t * 4.8) * on; if (nota(e, g, 1.7, 7.2, 0.6)) e.toca('diOi', 0.25, 12 + [0, 2, 4, 7, 4, 2][Math.floor(t * 1.66) % 6]); const v = j(t, 7.7, 10.6, 0.12); G.encara(g, v); G.cara(g, 'susto', j(t, 7.7, 8.6, 0.06)); p.abaixa = 0.7 * j(t, 8.5, 10.6, 0.15); if (t > 8.6) G.cara(g, 'triste'); voz(e, 7.8, 'susto', 0.5);
  }),
  propria: dia(13.5, (e, g) => {
    // estende a roupa no varal. É uma meia, e ele só tem patas
    const { t } = e, { p } = g, tenta = [1.4, 3.4, 5.4], cai = (x: number) => entre(t, x + 0.7, x + 1.2), n = tenta.filter((x) => t > x + 1.2).length, fim = t > 8.2; em(e, g, -0.15, 0, 0.3); e.poe('varal', 0.3, 0, 0.5, { tam: 1, rz: 0.02 * Math.sin(t * 9) * (t < 8 ? 1 : 0) }); let y = 0.34, x = 0.35; const u = tenta.find((q) => t > q - 0.5 && t < q + 1.2);
    if (u !== undefined) { const s = suave(entre(t, u - 0.3, u + 0.4)) * (1 - cai(u) ** 2); y = 0.34 + 0.85 * s; G.maos(g, 0.9, 0.1 + 0.6 * s, -0.1); p.pesc = 0.16 * s; G.cara(g, 'esforco'); p.treme = 0.4 * s; } for (const q of tenta) { e.som(q + 1.2, 'plop', 0.35, -2); voz(e, q + 1.25, n > 1 ? 'bravo' : 'fala', 0.45); } void n;
    // na quarta, a meia fica no focinho, e ele decide que é assim que se seca
    if (fim) { const [a, b, c] = e.cabeca(g, 0), k = suave(entre(t, 8.2, 8.7)); x = misturar(0.35, a + 0.05, k); y = misturar(0.5, b + 0.25, k); e.poe('meia', x, y, misturar(0.55, c + 0.08, k), { tam: 1.5, rz: 0.12 * Math.sin(t * 5) }); G.cara(g, t < 9.6 ? 'susto' : 'orgulho'); G.maos(g, 0.3, 0.1, 0.5, j(t, 9.6, 13, 0.2)); p.cabT = 0.15 * Math.sin(t * 2.5); } else e.poe('meia', x, y, 0.55, { tam: 1.5, rz: 0.15 * Math.sin(t * 6) }); e.som(8.3, 'boing', 0.4, 4); voz(e, 9.8, 'feliz', 0.6);
  }),
};
export const QUINTAL_DE: Partial<Record<Tipo, Cenas>> = { robo: ROBO, urso: URSO, palhaco: PALHACO, mecanico: MECANICO, boneca: BONECA, carrinho: CARRINHO, articulado: ARTICULADO, massinha: MASSINHA, dinossauro: DINO };

/** O expediente de quem trabalha. Ajuda de verdade, mas não do jeito que se espera. */
export const SERVICO: Partial<Record<Tipo, CenaDeQuintal>> = {
  urso: dia(13, (e, g) => {
    // vigia: cochila em pé, com a lanterna acesa na boca
    const { t } = e, { p } = g, ac = j(t, 7.6, 9, 0.08); em(e, g, 0, 0.2, 0.25 * Math.sin(t * 0.7)); const [x, y, z] = e.cabeca(g, 0), l = Math.sin(p.giro); G.cara(g, 'dorme'); p.cabP = 0.25 + 0.12 * Math.sin(t * 1.6); p.cabT = 0.12 * Math.sin(t * 0.8); p.rola = 0.07 * Math.sin(t * 0.9); p.boca = 0.35; e.poe('lanterna', x + 0.18 * l, y - 0.22, z + 0.12, { tam: 1.25, giro: -Math.PI / 2 + p.giro, rz: -0.3 }); ronco(e, g, 0.8, 7.2, 2.1); ronco(e, g, 9.6, 12.6, 2.1); if (ac > 0) { G.cara(g, 'susto', ac); p.cabP = 0; p.cabY = 0.8 * Math.sin((t - 7.6) * 4.5); } voz(e, 7.65, 'susto', 0.5); e.som(0.3, 'clique', 0.5);
  }),
  palhaco: dia(13, (e, g) => {
    // animador: ensaia a mesma piada para a mesma cerca
    const { t } = e, { p } = g, c = Math.min(1, Math.floor(t / 6.2)), u = t - 6.2 * c; em(e, g, -0.3, 0.1, 0.8); e.poe('cercaTorta', 0.85, 0, 0.35, { tam: 1, giro: -0.5, rz: u > 4.6 && u < 5.6 ? 0.08 * Math.sin(t * 24) : 0 }); const f = j(u, 0.4, 3.2, 0.15); p.boca = f * (0.3 + 0.4 * Math.abs(Math.sin(t * 8))); G.mao(g, 0, 0.7, 0.3 + 0.3 * Math.sin(t * 4), 0.1, f); G.mao(g, 1, 0.5, 0.1 - 0.3 * Math.sin(t * 4), 0.2, f); G.cara(g, 'sonso', f); const pa = j(u, 3.2, 4.3, 0.06); G.maos(g, 0.2, 0.3, 0.75, pa); G.cara(g, 'feliz', pa); p.cabT = 0.3 * pa; for (const q of [0, 6.2]) { e.som(q + 0.6, 'dica', 0.4); e.som(q + 1.9, 'ue', 0.4); e.som(q + 3.3, 'tada', 0.4); } const r = j(u, 4.5, 6, 0.1); if (r > 0.3) { G.cara(g, 'gargalha'); p.rola = 0.15 * Math.sin(t * 13); } e.som(4.6, 'risada', 0.5); e.som(10.8, 'risada', 0.5);
  }),
  boneca: dia(12, (e, g) => {
    // decoradora: aprova tudo com um aceno, menos o que é dela
    const { t } = e, { p } = g, C: NomeDaCoisa[] = ['vaso', 'abajur', 'plantinha', 'espelho'], n = Math.min(3, Math.floor(t / 2.5)), u = t - 2.5 * n, k = suave(u / 0.35); em(e, g, -0.35, 0, 0.55); e.poe(C[n], 0.85, n === 3 ? 0 : 0.3, 0.3, { tam: (n === 3 ? 0.95 : 1.2) * k, giro: n === 3 ? -0.5 : 0 }); if (n < 3) e.poe('caixote', 0.85, -0.2, 0.3, { tam: 1 }); G.mao(g, 1, 0.08, -0.5, 0.35); if (n < 3) { G.mao(g, 0, 0.6, 0.35, 0.1 + 0.25 * Math.sin(u * 9), j(u, 0.7, 2, 0.15)); p.cabP = 0.2 * Math.sin(u * 9) * j(u, 0.7, 2, 0.15); G.cara(g, 'orgulho', 0.9); } else { G.cara(g, u < 1 ? 'desconfiado' : 'furioso'); p.frente = 0.3 * j(u, 0.2, 1.2, 0.2); G.cruza(g, j(u, 1.2, 4.4, 0.2)); p.cabY = 0.6 * Math.sin(u * 7) * j(u, 1.1, 2.6, 0.15); } for (const q of [0, 1, 2]) { e.som(2.5 * q + 0.1, 'plop', 0.3, 5); voz(e, 2.5 * q + 0.8, 'feliz', 0.35); } voz(e, 8.7, 'bravo', 0.7);
  }),
  articulado: dia(13, (e, g) => {
    // carregador: um tijolo por vez, com esforço visível
    const { t } = e, { p } = g, c = Math.min(1, Math.floor(t / 6.4)), u = t - 6.4 * c, x = misturar(-0.95, 0.75, entre(u, 1.2, 4.6)), leva = u > 0.9 && u < 5; for (let i = 0; i < 3 - c - (u > 0.9 ? 1 : 0); i++) e.poe('tijolo0', -1.15, 0.19 * i, 0.45, { tam: 0.75 }); for (let i = 0; i < c + (u >= 5 ? 1 : 0); i++) e.poe('tijolo0', 1.15, 0.19 * i, 0.45, { tam: 0.75 }); if (u < 5) em(e, g, x, 0.25, u > 1.2 && u < 4.6 ? 1 : 0.3); else em(e, g, misturar(0.75, c ? 0.75 : -0.95, entre(u, 5.3, 6.4)), 0.25, c ? 0.2 : -1.1); if (u > 1.2 && u < 4.6) { passos(g, 'articulado', (x + 1) * 1.6, 0.6); p.abaixa = 0.35; p.treme = 1; p.frente = 0.25; if (e.cada(1.2, 4.6, 0.7) >= 0 || e.cada(7.6, 11, 0.7) >= 0) { e.toca('rangido', 0.3, 4); estala(e, g, 0, 'gota', 0.2); } } if (leva) { G.maos(g, 0.65, -0.45, -0.2); const [a, b, d] = e.mao(g, 0, 0), [a2] = e.mao(g, 0, 1); e.poe('tijolo0', (a + a2) / 2, b - 0.02, d + 0.1, { tam: 0.75 }); G.cara(g, 'esforco'); } p.abaixa = Math.max(p.abaixa, 0.7 * j(u, 0.3, 1.2, 0.2), 0.7 * j(u, 4.5, 5.2, 0.15)); for (const q of [0, 6.4]) { voz(e, q + 1, 'bravo', 0.5); e.som(q + 5, 'bloco', 0.5); } if (t > 11.5) { G.cara(g, 'orgulho'); G.maos(g, 0.05, 0.55, 0.75); } voz(e, 11.6, 'feliz', 0.5);
  }),
};
export const cenaDeQuintal = (t: Tipo, a: Atividade): CenaDeQuintal | null => (a === 'servico' ? SERVICO[t] : QUINTAL_DE[t]?.[a]) ?? null;
/** A cena deste instante, com o humor por cima. */
export function atuar(e: Ensaio, g: G.Gesto, c: CenaDeQuintal, h: Humor): void { c.faz(e, g, h); comHumor(e, g, h); }
/** Tocaram nele: olha, disfarça. Depois continua como se nada fosse. */
export function disfarca(g: G.Gesto, t: number): void { G.encara(g, suave(t / 0.15)); G.cara(g, t < 0.7 ? 'susto' : 'sonso'); g.p.cabT += t > 0.7 ? 0.25 : 0; g.p.boca *= 0.3; g.p.treme = 0; }
/** O vizinho que não engole: na ponta dos pés, por cima da cerca, com a mão na boca. */
export function espia(e: Ensaio, g: G.Gesto, t: number): void { g.p.pesc = 0.12 + 0.05 * Math.sin(t * 2); g.p.frente = 0.2; G.cara(g, 'desconfiado'); const f = j(t % 3.2, 0.8, 2.4, 0.15); G.mao(g, 1, 0.5, 0.55, -0.25, f); g.p.boca = f * (0.2 + 0.25 * Math.abs(Math.sin(t * 9))); g.p.cabT = trilha(t % 3.2, 0, 0, 1.2, 0.2, 2.6, -0.15, 3.2, 0); if (e.cada(0.9, 99, 3.2) >= 0) { e.b.voz(e.elenco[0].tipo, Math.floor(t / 3.2) % 2 ? 'bravo' : 'fala', 0.35); } if (f > 0.4) { const [x, y, z] = e.cabeca(g, 0); e.mostra('balao', 'nota', x + 0.45, y + 0.65, z, { tam: 0.55 * f }); } }
