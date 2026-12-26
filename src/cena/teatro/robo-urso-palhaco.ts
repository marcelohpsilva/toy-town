// Robô, urso e palhaço em casa: os três que deram o tom para todos os outros. Cada cena prepara, espera e cai.
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, misturar, pulso, suave, trilha } from '../../nucleo/matematica';
import { dancar, gargalhar, passos, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { NomeDaCoisa } from './coisas';
import type { Atuacao } from './index';

const PISTA = [[-1.75, -0.35], [1.8, -0.35], [-2.3, -1.1]] as const;
/** Convidado comum: dança no canto dele. */
export const convidado = (e: Ensaio, g: G.Gesto, i: number): void => dancar(e, g, i, PISTA[i - 1][0], PISTA[i - 1][1]);
export const musica = (e: Ensaio, ate = 1e6): void => { if (e.cada(0.02, ate, 4) >= 0) e.toca('festinha', 0.42); };

// ---------- ROBÔ ----------
/** As cinco coisas que ele joga fora, do menor para o maior. */
const FAXINA: readonly [NomeDaCoisa, number, number][] = [['xicara', -0.9, 0.12], ['pato', 0.8, 0.36], ['vaso', -1.35, 0.6], ['caixote', 1.45, 0.52], ['cadeira', 2, 1]];
const JANELA = [-2.05, 2.5, -2.4] as const;

export const ROBO: Atuacao = {
  festa: {
    dura: 14, faz(e, g, i) {
      if (i) { convidado(e, g, i); return; }
      const { t } = e, { p } = g; musica(e);
      // quatro passos exatos, duas vezes; no fim ele tomba a geladeira como num tango, e o gelo cai
      const q = Math.floor(t) % 4, u = t % 1, danca = 1 - j(t, 8, 13.4, 0.3), P4 = [0, -0.45, -0.45, 0, 0], x = misturar(P4[q], P4[q + 1], suave(u / 0.22)) * danca, vira = q === 3 ? suave(u / 0.7) * TAU * danca : 0;
      const cai = j(t, 8.6, 12.4, 0.45), rz = -1.02 * cai + 0.03 * Math.sin(t * 9) * cai;
      e.anda(g, 0, x - 0.55 + 0.25 * cai, 0.1, 0.5);
      e.poe('geladeira', x + 0.52 + 0.1 * cai, 0.03 * danca * pulso(u, 0.1, 0.06), 0, { giro: -0.35 + vira, rz });
      if (danca > 0.5 && e.cada(0.1, 7.9, 1) >= 0) e.toca('bipOi', 0.35, [0, 4, 7, 12][q]);
      G.mao(g, 0, 0.75, 0.05 + 0.3 * cai, -0.35); G.mao(g, 1, 0.85, 0.3 - 0.75 * cai, 0.3); p.frente = 0.5 * cai; p.cabY = [0.2, -0.5, 0.4, 0][q] * danca; p.cabP = -0.2 * cai; p.p1x = 0.24 * cai; p.amassa = 1 - 0.05 * Math.exp(-u * 8) * danca;
      G.cara(g, 'orgulho', Math.max(0.6 * danca, cai)); e.som(8.6, 'servo', 0.7); e.voz(8.9, 'robo', 'feliz');
      // a porta abre sozinha: silêncio, e uma pedra de gelo por vez
      const abre = j(t, 10.1, 13, 0.25);
      if (abre > 0.02) for (let k = 0; k < 4; k++) { const f = entre(t, 10.6 + k * 0.42, 11 + k * 0.42), b = e.elenco[0] && f > 0; if (b) e.poe('tijolo2', 1.5 + k * 0.17, Math.max(0, 1.05 * (1 - f * f)) + 0.1 * Math.max(0, quica(t - 11 - k * 0.42, 7, 16)), 0.25 + 0.12 * (k % 2), { tam: 0.55, giro: k, rz: 3 * (1 - f) }); e.som(11 + k * 0.42, 'gude', 0.7, 6 - k * 2); }
      const viu = j(t, 12.1, 13.6, 0.12); G.cara(g, 'susto', viu); if (viu > 0.5) { G.encara(g, 1); p.cabP = -0.1; } e.voz(12.2, 'robo', 'susto');
      if (e.cada(9, 10.2, 0.5) >= 0) { const [hx, hy, hz] = e.cabeca(g, 0); e.sopro('nota', hx, hy + 0.5, hz); }
    },
  },
  normal: [
    { // passa pano no pano de chão. Levanta o pano, passa embaixo, põe de volta e recomeça, porque agora o pano sujou
      dura: 13, faz(e, g) {
        const { t } = e, { p } = g, esfrega = j(t, 0.2, 5, 0.3) + j(t, 9.2, 13, 0.3), v = Math.sin(t * 5.2) * esfrega, olha = j(t, 5.3, 6.7, 0.2), ergue = j(t, 7, 9.1, 0.3);
        e.anda(g, 0, -0.35, 0, 0.35); e.poe('panoDeChao', 0.5, 0.5 * ergue, 0.35, { giro: 0.1, rx: -0.5 * ergue });
        const mx = 0.45 + 0.26 * v, my = 0.28 * olha; e.poe('esfregao', mx, my, 0.4, { rz: 0.32 + 0.14 * v, rx: -0.12 });
        G.mao(g, 0, 0.72, 0.18 + 0.1 * v + 0.3 * ergue, -0.25); G.mao(g, 1, 0.62 + 0.18 * v, -0.2, -0.1); p.frente = 0.2 * esfrega + 0.28 * olha + 0.18 * ergue; p.gira = -0.12 * v; p.cabP = -0.35; G.cara(g, 'orgulho', 0.7 * esfrega);
        G.cara(g, 'desconfiado', olha); G.cara(g, 'susto', j(t, 6.2, 6.9, 0.1)); p.cabP = -0.45 * Math.max(olha, 0.5);
        if (e.cada(0.3, 5, 0.6) >= 0 || e.cada(9.4, 13, 0.6) >= 0) e.toca('esfrega', 0.4); e.voz(6.25, 'robo', 'susto', 0.8); e.som(7, 'servo', 0.5); e.som(9.1, 'fumf', 0.3); e.voz(12.4, 'robo', 'triste', 0.7);
        if (e.cada(9.6, 12.6, 0.9) >= 0) e.sopro('gota', 0.5, 0.1, 0.4);
      },
    },
    { // conta os parafusos. O número bate. Desconfia, e conta de novo
      dura: 13, faz(e, g) {
        const { t } = e, { p } = g; e.anda(g, 0, -0.2, 0, 0.15); e.poe('mesa', 0.55, 0, 0.5, { tam: 0.8, ty: 0.85 });
        const conta = t < 5 ? t - 0.5 : t - 8.7, n = conta > 0 && conta < 4.2 ? Math.min(5, Math.floor(conta / 0.7)) : -1, u = (conta % 0.7) / 0.7;
        for (let k = 0; k < 6; k++) e.poe('parafuso', 0.22 + k * 0.14, 0.47 + (k === n ? 0.14 * Math.sin(Math.min(1, u * 2) * Math.PI) : 0), 0.6 + 0.05 * (k % 2), { tam: 0.9 });
        if (n >= 0) { G.mao(g, 1, 0.62 + n * 0.02, -0.24 + 0.2 * Math.sin(u * Math.PI), -0.55 + n * 0.17); p.cabP = -0.5; p.cabY = -0.3 - n * 0.06; p.olhoX = -0.5; }
        for (let k = 0; k < 6; k++) { e.som(0.55 + k * 0.7, 'bipMomento', 0.4, k * 2); e.som(8.75 + k * 0.7, 'bipMomento', 0.4, k * 2); }
        const ok = j(t, 5, 6.5, 0.15), duvida = j(t, 6.7, 8.5, 0.2); G.cara(g, 'orgulho', ok); G.naCintura(g, ok); e.voz(5, 'robo', 'feliz', 0.8);
        // a pausa: o olho corre para o lado, volta, e ele confere se alguém mexeu
        G.cara(g, 'desconfiado', duvida); if (duvida > 0.1) { p.olhoX = trilha(t, 6.7, 0, 7, 1, 7.5, 1, 7.7, -1, 8.2, -1, 8.4, 0); p.cabY = 0.35 * p.olhoX; p.cabT = 0.1 * duvida; } e.voz(7.6, 'robo', 'fala', 0.6);
      },
    },
  ],
  quebra: {
    dura: 17, faz(e, g) {
      const { t } = e, { p } = g; p.antena = 0.6; p.calor = 0.8 * j(t, 13, 17, 0.6); G.cara(g, 'bravo');
      if (e.cada(0.2, 16.8, t > 13 ? 0.22 : 0.7) >= 0) { const [hx, hy, hz] = e.cabeca(g, 0); e.sopro('vapor', hx, hy + 0.55, hz - 0.2, [0.2, 1, 0], t > 13 ? 1.5 : 1); }
      // joga tudo, do menor para o maior. A janela agradece
      FAXINA.forEach(([n, x, alto], k) => {
        const a = 0.7 + k * 0.95, sai = entre(t, a, a + 0.55), volta = t > 9.6;
        if (!volta && sai <= 0) e.poe(n, x, 0, 0.35 - 0.5 * (k % 2)); else if (!volta) e.voa(n, sai, [0, 1.5, 0.3], [...JANELA], 0.9, {}, 3);
        e.som(a - 0.05, 'servo', 0.4, k); e.som(a + 0.5, k === 2 ? 'quebrou' : 'poeirada', 0.4, -k);
        // busca de volta: entra com a pilha na ordem certa
        const pilha = FAXINA.slice(k + 1).reduce((s, [, , h]) => s + h, 0), fora = entre(t, 14.6 + k * 0.07, 15.1 + k * 0.07), chega = trilha(t, 9.6, 3.4, 11.4, 0.75);
        if (volta && fora <= 0) e.poe(n, chega + 0.03 * Math.sin(t * 8 + k), pilha + 0.05 + (t < 11.4 ? 0.05 * Math.abs(Math.sin(t * 9)) : 0), 0.2, { rz: 0.03 * Math.sin(t * 7 + k * 2) }); else if (volta) e.voa(n, fora, [0.75, pilha, 0.2], [...JANELA], 0.7, {}, 3);
        void alto;
      });
      const k = Math.floor((t - 0.35) / 0.95), u = ((t - 0.35) % 0.95) / 0.95, lanca = t < 5.2 && k >= 0;
      e.anda(g, 0, t < 9.6 ? 0 : trilha(t, 9.6, 2.55, 11.4, -0.1), 0, lanca ? -0.9 * suave(u / 0.4) : 0); if (t > 9.6 && t < 11.4) { passos(g, 'robo', (t - 9.6) * 1.6); G.maos(g, 0.8, 0.2, 0.1); }
      if (lanca) { G.maos(g, u < 0.4 ? 0.7 : -0.1, u < 0.4 ? -0.2 : 1, 0.2); p.frente = u < 0.35 ? 0.35 : -0.15; }
      if (t > 7.6 && t < 9.6) { e.anda(g, 0, trilha(t, 7.6, 0, 9.4, 3.6), 0, 1.2); passos(g, 'robo', (t - 7.6) * 2); }
      // a pausa: a sala vazia. Limpo. Satisfeito. Vazio demais
      const limpa = j(t, 5.6, 7.2, 0.15); G.cara(g, 'orgulho', limpa); if (limpa > 0.2) for (const m of [0, 1] as const) G.mao(g, m, 0.5, -0.05 + 0.18 * Math.sin(t * 15 + m * Math.PI), -0.3); e.som(5.8, 'palmas', 0.3); G.cara(g, 'susto', j(t, 6.9, 7.7, 0.1)); e.voz(7, 'robo', 'susto', 0.8);
      const mede = j(t, 11.8, 14.3, 0.2); G.cara(g, 'desconfiado', mede); p.cabY = -0.5 * mede; p.cabT = 0.3 * mede * suave((t - 12.4) / 0.4); e.voz(12.4, 'robo', 'fala'); G.cara(g, 'furioso', j(t, 14.2, 17, 0.1)); e.voz(14.2, 'robo', 'bravo'); if (t > 14.4 && t < 15.6) { G.maos(g, -0.1, 1, 0.25); e.anda(g, 0, -0.1, 0, -0.9); } p.treme = 1.4 * j(t, 13.4, 17, 0.4);
    },
  },
  greve: { dura: 9, faz(e, g) { const { t } = e, { p } = g; e.anda(g, 0, 0); G.cruza(g); G.cara(g, 'bravo'); p.cabY = 0.5 * j(t, 1, 3.4, 0.2) - 0.5 * j(t, 5, 7.4, 0.2); p.p1r = 0.5 * Math.max(0, Math.sin(t * 9)); if (e.cada(0.2, 8.8, 0.7) >= 0) e.toca('lata', 0.18, 3); // os braços pararam. O pé não consegue
    G.cara(g, 'susto', j(t, 7.8, 8.8, 0.1)); p.cabP = -0.6 * j(t, 7.8, 8.8, 0.1); } },
  segredo: { dura: 7, faz(e, g) {
    // abre o peito, tira o coração de plástico, olha em volta e guarda depressa
    const { t } = e, { p } = g, mostra = j(t, 1, 5, 0.35); e.anda(g, 0, 0); G.cara(g, 'desconfiado', j(t, 0, 1, 0.1)); p.cabY = trilha(t, 0, 0, 0.2, 0.7, 0.6, -0.7, 1, 0); G.mao(g, 0, 0.7, -0.1, -0.5, mostra); G.mao(g, 1, 0.7, -0.15, -0.5, mostra); if (mostra > 0.1) { const b = 1 + 0.12 * Math.abs(Math.sin(t * 4)); e.poe('coracao', 0, 0.95, 0.42 + 0.35 * mostra, { tam: 0.9 * mostra * b }); if (e.cada(1.4, 4.6, 0.78) >= 0) e.toca('tapinha', 0.3, -3); } G.cara(g, 'feliz', mostra); p.cabP = -0.4 * mostra; G.cara(g, 'susto', j(t, 4.8, 6.2, 0.1)); if (t > 4.8) G.encara(g, 1); p.calor = 0.7 * j(t, 4.9, 7, 0.3); e.voz(5, 'robo', 'susto'); G.cruza(g, j(t, 5.6, 7, 0.2));
  } },
};

// ---------- URSO ----------
const ronca = (e: Ensaio, g: G.Gesto, x: number, y: number, z: number, passo = 3.2, forte = 1): number => { const u = (e.t % passo) / passo, enche = suave(u / 0.45) * (1 - suave((u - 0.5) / 0.4)); g.p.barriga = 0.8 * enche * forte; g.p.bolha = enche; if (e.cada(0.05, 1e6, passo) >= 0) e.toca('ronco', 0.5 * forte); if (e.cada(passo * 0.55, 1e6, passo) >= 0) { e.toca('assobio', 0.22, 4); e.sopro('ze', x, y, z); } return enche; };
/** Deitado na rede, com a cabeça para a esquerda. */
function naRede(e: Ensaio, g: G.Gesto, vira = 0): void { const b = 0.06 * Math.sin(e.t * 1.3); e.poe('rede', 0.05, 0, -0.2, { rz: b * 0.4 }); e.anda(g, 0, 0.98, -0.12, Math.PI / 2, 0.72); g.p.tomba = -1.42; g.p.tombaZ = -0.5 + b + vira; g.p.giro = Math.PI / 2; }
export const URSO: Atuacao = {
  festa: {
    dura: 17, faz(e, g, i) {
      const { t } = e, { p } = g;
      if (i) { // os convidados adormecem um a um e se encostam
        const [x, z] = PISTA[i - 1], cai = suave((t - 3 - i * 1.6) / 0.8), l = i === 2 ? 1 : -1; if (cai < 0.05) { convidado(e, g, i); return; }
        const tipo = e.elenco[i].tipo; dancar(e, g, i, x, z, 0.1); G.cara(g, 'dorme', cai); e.anda(g, i, x - l * 0.25 * cai, z - 0.2, 0); p.y = 0; p.giro = 0; p.rola = 0.35 * cai * -l * -1; p.frente = 0.12 * cai; p.cabT = 0.45 * cai * l; p.cabP = -0.3 * cai; if (tipo === 'carrinho') p.rola *= 0.3; if (e.cada(5 + i, 16.5, 2.4) >= 0) { const [hx, hy, hz] = e.cabeca(g, i); e.sopro('ze', hx, hy + 0.3, hz); } return;
      }
      if (e.cada(0.05, 16, 4) >= 0) e.toca('festinha', 0.22, -7);
      // valsa lenta com o travesseiro. Ele escorrega. A dança continua. Aí ele abraça o abajur
      const gira = trilha(t, 0, 0, 8, TAU, 12, TAU + 0.9, 17, TAU + 0.4), v = Math.sin((t * TAU) / 3), cai = entre(t, 8.4, 8.8), anda = trilha(t, 9.6, 0, 12.2, 0.72, 16, 0.72, 17, 0);
      e.anda(g, 0, 0.2 * v * (1 - suave((t - 12) / 0.5)) + anda, 0.15 * Math.cos((t * TAU) / 6), gira); G.cara(g, 'dorme'); p.rola = 0.14 * v; p.cabT = 0.24 * v; p.cabP = 0.1;
      passos(g, 'urso', t * 0.32, 0.6); G.mao(g, 0, 0.72, 0.02, -0.62); G.mao(g, 1, 0.72, -0.2, -0.62);
      const [hx, hy, hz] = e.ponto(g, 0, 0.5, 0.82); if (cai <= 0) e.poe('travesseiro', hx, hy - 0.1, hz, { giro: gira - p.rola, rx: 1.35, tam: 1.05 }); else e.poe('travesseiro', -0.1, 0.75 * (1 - cai * cai), 0.75, { giro: 0.4, rx: 1.35 * (1 - cai), tam: 1.05 });
      e.som(8.8, 'fumf', 0.6);
      const luz = t > 12.6 && t < 16.4; e.poe('abajur', 1.5 - 0.22 * suave((t - 12.3) / 0.4) * (1 - suave((t - 16.2) / 0.5)), 0, 0.15, { rz: 0.05 * v * (luz ? 1 : 0), tam: 1.05 }); if (e.em(12.6)) { e.toca('clique', 0.7); e.luz(1.35, '#ffe6b0'); } if (e.em(16.4)) { e.toca('clique', 0.5); e.luz(1); }
      if (t > 12.3 && t < 16.5) { G.maos(g, 0.9, 0.3, -0.5); G.cara(g, 'orgulho'); } e.voz(12.9, 'urso', 'feliz', 0.7); if (e.cada(1, 16, 2.7) >= 0) { const [a, b, c] = e.cabeca(g, 0); e.sopro(t > 12.6 ? 'nota' : 'ze', a, b + 0.4, c); }
    },
  },
  normal: [
    { // ronca na rede: a torrada sobe com o ronco. Na terceira vez, sobe demais
      dura: 14, faz(e, g) {
        const { t } = e, { p } = g; naRede(e, g); G.cara(g, 'dorme'); const q = ronca(e, g, -1, 1.7, 0.1, 3.5), forte = t > 7 && t < 10.5, alto = forte ? 1.7 : 0.7;
        G.mao(g, 0, 0.25, -0.15, -0.1); G.mao(g, 1, 0.1, 0.9, -0.1); const some = j(t, 9.2, 11.6, 0.05);
        if (some < 0.5) e.poe('torrada', -0.18, 1.32 + alto * q, 0.02, { rx: 1.35 + 0.5 * Math.sin(t * 3) * q, giro: t * 0.8 * q, tam: 0.95 });
        // ela não voltou. Pausa. Volta com manteiga para baixo, na cara
        if (t > 11 && t < 11.6) { const u = entre(t, 11, 11.45); e.poe('torrada', -0.7, 3.4 - 1.75 * u * u, 0.05, { rx: 1.5, rz: u * 5 }); } if (t > 11.45 && t < 13.4) e.poe('torrada', -0.86, 1.62, 0.2, { rx: 1.2, rz: 0.2 });
        e.som(9.25, 'assobio', 0.4, 9); e.som(11.45, 'torta', 0.6); const abre = j(t, 11.8, 13, 0.1); p.palpE = misturar(p.palpE, 0.8, abre); if (abre > 0.2) { G.cara(g, 'sono', 1); p.boca = 0.3 * Math.abs(Math.sin(t * 12)); } e.som(12, 'plop', 0.4); e.som(13, 'urNhom', 0.6);
      },
    },
    { // ajeita o travesseiro com muito cuidado. Dá um tapinha. Outro. E dorme em pé antes de deitar
      dura: 13, faz(e, g) {
        const { t } = e, { p } = g; e.poe('rede', 0.75, 0, -0.75); const cai = suave((t - 6.4) / 0.5), pend = j(t, 4.6, 6.4, 0.5); e.anda(g, 0, -0.5, 0.35, 0.5 - 0.5 * cai); e.poe('travesseiro', 0.45, 0.86, 0.38, { giro: 0.3, ty: 1 - 0.3 * Math.max(pulso(t, 1.5, 0.12), pulso(t, 2.5, 0.12), pulso(t, 3.1, 0.12)) });
        e.poe('caixote', 0.45, 0, 0.35, { ty: 1.7, tx: 0.9 });
        G.cara(g, 'sono'); for (const q of [1.5, 2.5, 3.1]) { e.som(q, 'travesseiro', 0.3); } G.mao(g, 0, 0.8, 0.0 - 0.18 * (pulso(t, 1.5, 0.12) + pulso(t, 2.5, 0.12) + pulso(t, 3.1, 0.12)), -0.3, j(t, 0.8, 3.8, 0.2)); p.cabP = -0.3 * j(t, 0.8, 4, 0.2); p.boca = 0.9 * j(t, 4, 5.2, 0.3); G.maos(g, 0.1, 0.9, 0.5, j(t, 4, 5.2, 0.3)); e.som(4.1, 'urBocejo', 0.7);
        // o corpo todo tomba para trás e quica: dormiu de pé
        G.cara(g, 'dorme', Math.max(pend, cai)); p.frente = 0.35 * pend * (1 - cai); p.cabP -= 0.5 * pend * (1 - cai); p.tomba = -1.5 * cai + 0.12 * cai * quica(t - 6.8, 6, 22) * (t > 6.8 ? 1 : 0); e.som(6.86, 'fumf', 0.9); if (e.em(6.86)) { e.tremer(0.4); e.poeira(-0.5, 0.05, -0.6, 0.5, 7, 'algodao'); } if (t > 7.4) { ronca(e, g, -0.5, 0.6, -0.9, 2.8); }
      },
    },
  ],
  quebra: {
    dura: 17, faz(e, g) {
      const { t } = e, { p } = g, X = trilha(t, 0, -1.6, 2.2, -0.75, 3, -0.75, 5, 0.55, 5.8, 0.55, 7.4, 0.2, 17, 0.2), anda = (t < 2.2 || (t > 3 && t < 5) || (t > 5.8 && t < 7.4)) ? 1 : 0, dorme = t < 10;
      e.anda(g, 0, X, 0.4, dorme ? trilha(t, 0, 1.1, 2.2, 0.5, 3, 1.1, 5, 0.4, 5.8, -0.6, 7.4, 0) : 0); passos(g, 'urso', Math.abs(X) * 1.2 + t * 0.3, anda);
      // sonâmbulo: braços para a frente, olhos fechados, travesseiro na mão, e a mira perfeita
      const G1 = [2.55, 5.4, 8], bate = Math.max(...G1.map((q) => j(t, q - 0.42, q + 0.12, 0.1))), desce = Math.max(...G1.map((q) => pulso(t, q, 0.09)));
      if (dorme) { G.cara(g, 'dorme'); p.raiva = -1; G.mao(g, 1, 0.92, 0.1, 0.05); G.mao(g, 0, 0.75 - 0.6 * bate * (1 - desce), 0.05 + 1 * bate * (1 - desce) - 0.5 * desce, 0.55 - 0.4 * desce); p.frente = 0.4 * desce; p.raiva = 0.8; const [mx, my, mz] = e.mao(g, 0, 0); e.poe('travesseiro', mx, my + 0.05, mz + 0.05, { rx: 1.2 - 1.5 * bate + 2 * desce, giro: 0.4 }); }
      for (const q of G1) if (e.em(q)) { e.toca('travesseiro', 1, -2); e.tremer(0.8); e.poeira(X + 0.4, 0.9, 0.6, 0.3, 8, 'algodao'); }
      const cai = (q: number) => { const u = entre(t, q, q + 0.4); return u * u; };
      e.poe('abajur', -0.05, 0, 0.55, { rz: -1.52 * cai(2.55) }); e.som(2.95, 'quebrou', 0.7); if (e.em(2.95)) e.luz(0.55, '#b9c6ff');
      e.poe('cadeira', 1.35, 0, 0.55, { rz: -1.57 * cai(5.4), giro: 0.5 }); e.som(5.8, 'toco', 0.9, -4);
      e.poe('vaso', 0.2, 0, 1.15, { ty: 1 - 0.85 * cai(8), tx: 1 + 0.9 * cai(8), tz: 1 + 0.9 * cai(8) }); e.som(8.1, 'quebrou', 0.8, 4);
      if (e.cada(0.4, 9.8, 1.7) >= 0) { e.toca('ronco', 0.4); const [a, b, c] = e.cabeca(g, 0); e.sopro('ze', a, b + 0.4, c); }
      // acorda. Olha o estrago. A pausa. E aponta para a casa do palhaço
      if (!dorme) {
        e.poe('travesseiro', X - 0.5, 0, 0.75, { giro: 0.4 }); e.som(10.02, 'urAcordou', 0.9); G.cara(g, 'susto', j(t, 10, 12.6, 0.08)); p.cabY = trilha(t, 10.4, 0, 10.8, 0.8, 11.4, 0.8, 11.8, -0.8, 12.4, -0.8, 12.8, 0); p.cabP = -0.3 * j(t, 10.4, 12.6, 0.2); p.olhoX = p.cabY;
        const aponta = j(t, 13.4, 15.8, 0.12); G.mao(g, 1, 0.3, 0.25, 0.95, aponta); G.cara(g, 'sonso', j(t, 12.9, 16, 0.1)); p.olhoX = 0; if (aponta > 0.1) { G.encara(g, 0.9); p.rola = -0.08; } e.voz(13.45, 'urso', 'fala'); if (aponta > 0.6) e.mostra('balao', 'palhaco', X + 1.35, 1.95, 0.4, { tam: 1.1, rz: 0.04 * Math.sin(t * 5) }); G.cara(g, 'dorme', j(t, 16, 17, 0.4)); p.frente += 0.3 * j(t, 16, 17, 0.4);
      }
    },
  },
  greve: { dura: 10, faz(e, g) { const { t } = e, { p } = g; e.anda(g, 0, 0); G.cruza(g); G.cara(g, 'bravo'); const s = j(t, 3, 7.6, 1.2); G.cara(g, 'sono', s * (t < 5 ? 1 : 0)); G.cara(g, 'dorme', j(t, 5, 7.6, 0.3)); p.frente = 0.5 * s; p.cabP = -0.5 * s; if (t > 5 && t < 7.6 && e.cada(5, 7.6, 1.3) >= 0) e.toca('ronco', 0.4); p.y = pulinho(t, 7.6, 0.2); G.cara(g, 'susto', j(t, 7.6, 8.2, 0.05)); G.cara(g, 'furioso', j(t, 8.2, 10, 0.15)); e.som(7.6, 'urQueixa', 0.7); } },
  segredo: { dura: 8.5, faz(e, g) {
    // dez cutucões: abre um olho, encara, vira para o outro lado e ronca mais alto
    const { t } = e, { p } = g; naRede(e, g, 1.15 * suave((t - 4.2) / 0.6)); G.cara(g, 'dorme'); const abre = j(t, 0.8, 4, 0.25); p.palpE = 0.85 * abre; p.palpD = 0; p.olhoX = 1.0 * abre; if (abre > 0.3) p.palpD = 0.02; e.som(4.3, 'fumf', 0.5); e.som(4.4, 'urHum', 0.6); if (t > 5) { ronca(e, g, -1, 1.8, 0.1, 1.7, 1.6); p.treme = 0.6 * Math.max(0, Math.sin(t * 3.7)); if (e.cada(5, 8.4, 1.7) >= 0) e.tremer(0.5); }
  } },
};

// ---------- PALHAÇO ----------
const NA_MESA = 0.68;
export const PALHACO: Atuacao = {
  festa: {
    dura: 16, faz(e, g, i) {
      const { t } = e, { p } = g;
      if (i) { // plateia: espera a piada, ri atrasada, e olha para cima com o resto
        const [x, z] = PISTA[i - 1], l = i === 2 ? -1 : 1; e.anda(g, i, x, z + 0.3, 0.75 * l); G.encara(g, 0.8, true); G.cara(g, 'normal'); if (t > 4.6 && t < 7) p.cabP += 0.5; gargalhar(g, t, j(t, 2.6, 4, 0.2) + j(t, 12, 15, 0.2)); p.y = pulinho(t, 12.1 + i * 0.1) + pulinho(t, 12.6 + i * 0.1); G.cara(g, 'susto', j(t, 4.5, 6, 0.1)); G.maos(g, 0.6, 0.1 + 0.2 * Math.sin(t * 20), -0.3, j(t, 13, 15.4, 0.1)); return;
      }
      if (e.cada(0.02, 4, 4) >= 0) e.toca('festinha', 0.35); e.poe('mesa', 0, 0, 0, { tam: 1.05 });
      // lá vai ele. O chapéu gruda no teto, e o show continua pendurado
      const TETO = 4.3 - 2.18 * 1.02, sobe = entre(t, 4.4, 4.7), solta = entre(t, 11.6, 11.95), pende = t > 4.7 && t < 11.6, y = t < 4.4 ? NA_MESA : t < 4.7 ? misturar(NA_MESA, TETO, sobe) : pende ? TETO : misturar(TETO, NA_MESA, solta * solta);
      const arma = j(t, 3.7, 4.38, 0.2), b = pende ? 0.4 * quica(t - 4.7, 0.5, 5) + 0.06 * Math.sin(t * 3) : 0;
      e.anda(g, 0, pende ? -0.8 * b : 0, 0, 0, y); p.rola = b * 0.9; p.tombaZ = 0; p.abaixa = 0.7 * arma + 0.6 * Math.max(0, quica(t - 11.95, 4, 15)) * (t > 11.95 ? 1 : 0); p.mola = 0.25 * Math.sin(sobe * Math.PI) + (pende ? 0.12 * quica(t - 4.7, 2, 14) : 0);
      e.som(4.4, 'boing', 1); e.som(4.72, 'plop', 0.9, 5); e.som(11.95, 'boing', 0.8, -5); e.som(12.1, 'plateia', 0.8); e.som(13, 'palmas', 0.6); if (e.em(11.95)) e.tremer(1); if (e.em(4.7)) e.tremer(0.6);
      G.cara(g, 'feliz'); const conta = j(t, 0.4, 2.4, 0.2), conta2 = j(t, 7.4, 10.6, 0.2); e.som(0.5, 'dica', 0.7); e.som(1.5, 'tada', 0.6); e.som(2.6, 'plateia', 0.5); e.som(7.5, 'dica', 0.7); e.som(8.9, 'risadinha', 0.7);
      G.mao(g, 0, 0.42, 0.22, -0.1); const [mx, my, mz] = e.mao(g, 0, 0); e.poe('microfone', mx, my - 0.1, mz, { rz: 0.4, tam: 1.15 }); G.mao(g, 1, 0.5, 0.35 + 0.35 * Math.sin(t * 4), 0.4, Math.max(conta, conta2)); p.p1r = 0;
      // a pausa: olha para cima, olha para baixo, olha para nós
      G.cara(g, 'susto', j(t, 4.42, 5.4, 0.06)); G.cara(g, 'desconfiado', j(t, 5.5, 7.2, 0.1)); p.cabP += trilha(t, 5.4, 0, 5.6, 0.5, 6.1, 0.5, 6.3, -0.5, 6.8, -0.5, 7, 0); G.cara(g, 'susto', j(t, 11.2, 11.9, 0.08)); e.som(11.2, 'rasga', 0.5); if (t > 12.2) { G.cara(g, 'orgulho'); G.maos(g, 0.2, 0.7, 0.6, j(t, 12.3, 15.2, 0.15)); p.frente = 0.5 * j(t, 13.6, 14.6, 0.2); }
      if (e.cada(12.1, 14, 0.35) >= 0) e.sopro('estrela', 0, 2.8, 0.2);
    },
  },
  normal: [
    { // ensaia caretas no espelho, dá nota para cada uma e aplaude a si mesmo
      dura: 14, faz(e, g) {
        const { t } = e, { p } = g; e.poe('espelho', 1.35, 0, 0.1, { giro: -0.75, tam: 1.02 }); e.anda(g, 0, -0.25, 0, 0.62); const L: G.Cara[] = ['feliz', 'furioso', 'susto', 'triste', 'sonso', 'gargalha'], q = Math.floor(t / 1.35), u = t % 1.35;
        if (q < 6) { const k = suave(u / 0.08) * (1 - suave((u - 1.05) / 0.2)); G.cara(g, L[q], k); p.frente = 0.34 * k; p.cabP = 0.1 * k; p.amassa = 1 + 0.1 * pulso(u, 0.1, 0.05); if (q === 1) G.maos(g, 0.45, 0.75, 0.3, k); if (q === 2) { G.maos(g, 0.35, 0.62, 0.35, k); p.chapeu = 0.5 * k; } if (q === 3) p.cabT = 0.35 * k; if (q === 4) { G.mao(g, 0, 0.35, 0.72, 0.1, k); p.cabT = -0.25 * k; } if (q === 5) { p.mola = 0.28 * Math.abs(Math.sin(u * 14)) * k; } }
        for (let k = 0; k < 6; k++) e.som(0.04 + k * 1.35, k === 5 ? 'risada' : 'boing', k === 5 ? 0.6 : 0.3, k * 2);
        // aplaude, agradece ao aplauso, e agradece por ter agradecido
        const bate = j(t, 8.4, 10.6, 0.15), curva = Math.max(j(t, 10.9, 11.7, 0.2), j(t, 12.2, 13.2, 0.2)); G.cara(g, 'feliz', bate); if (bate > 0.1) for (const m of [0, 1] as const) G.mao(g, m, 0.62, 0.2, -0.1 + 0.2 * Math.abs(Math.sin(t * 11)), bate); e.som(8.5, 'palmas', 0.6); e.som(9.5, 'palmas', 0.5); G.cara(g, 'orgulho', curva); p.frente += 0.8 * curva; p.cabP -= 0.3 * curva; G.mao(g, 0, 0.5, -0.3, -0.5, curva); G.mao(g, 1, -0.3, 0.2, 0.7, curva); e.voz(11, 'palhaco', 'oi', 0.6); e.voz(12.3, 'palhaco', 'feliz', 0.6);
      },
    },
    { // conta a piada para a geladeira? Não: para a cadeira. A cadeira não ri. Ele explica
      dura: 13, faz(e, g) {
        const { t } = e, { p } = g; e.anda(g, 0, -0.6, 0.1, 0.8); e.poe('cadeira', 0.95, 0.0, 0.35, { giro: -0.9, rz: -0.12 * j(t, 11.2, 12.2, 0.2) }); G.cara(g, 'feliz'); const fala = j(t, 0.3, 3, 0.2), espera = j(t, 3.2, 5.6, 0.1), explica = j(t, 5.8, 9.4, 0.2);
        G.mao(g, 0, 0.6, 0.3 + 0.3 * Math.sin(t * 6), 0.25, fala); G.mao(g, 1, 0.6, 0.3 + 0.3 * Math.cos(t * 5), 0.25, fala); e.som(0.4, 'dica', 0.7); e.som(1.8, 'risadinha', 0.6); G.maos(g, 0.35, 0.35, 0.75, espera); p.riso = 1; G.cara(g, 'gargalha', j(t, 3.1, 3.7, 0.1)); p.boca = 0.4 * espera; p.olhoX = -0.3 + 0.6 * Math.round(Math.sin(t * 2.4)) * espera;
        G.cara(g, 'desconfiado', j(t, 4.6, 5.8, 0.15)); G.cara(g, 'esforco', 0.4 * explica); for (const m of [0, 1] as const) G.mao(g, m, 0.55, 0.05 + 0.25 * Math.sin(t * 9 + m * 2), -0.1 + 0.25 * Math.sin(t * 4), explica); e.som(6, 'ue', 0.6); e.som(7.2, 'dica', 0.6, 2); e.som(8.4, 'ue', 0.6, 2);
        // a cadeira range: foi um riso. Ele nunca esteve tão feliz
        e.som(11.2, 'junta', 0.6); G.cara(g, 'susto', j(t, 11.3, 11.9, 0.05)); gargalhar(g, t, j(t, 11.9, 13, 0.1)); p.mola = 0.5 * Math.abs(Math.sin(t * 8)) * j(t, 11.9, 13, 0.1); e.som(11.95, 'risada', 0.7);
      },
    },
  ],
  quebra: {
    dura: 19, faz(e, g) {
      const { t } = e, { p } = g, sai = suave((t - 7) / 0.14), volta = suave((t - 17.2) / 1.5), dentro = 1 - sai * (1 - volta); e.anda(g, 0, 0); p.fecha = dentro; p.manivela = trilha(t, 0.2, 0, 6.6, 16) + trilha(t, 17.5, 0, 19, 3); e.som(0.3, 'valsaTriste', 0.8); if (t < 5) e.luz(0.75, '#c9cdf5');
      if (e.cada(0.6, 6, 1.7) >= 0) e.sopro('gota', -0.2 + 0.4 * e.acaso(Math.floor(t)), 0.95, 0.3, [0, 1, 0.4], 0.8);
      // silêncio. A tampa treme. E sai atirando
      p.treme = 2 * j(t, 5.6, 6.95, 0.1); p.y = 0.12 * pulso(t, 6.2, 0.06) + 0.16 * pulso(t, 6.6, 0.06); if (e.em(7)) { e.toca('boing', 1); e.tremer(1); e.luz(1.1); e.poeira(0, 0.9, 0, 0.3, 6, 'estrela'); } p.mola = 0.8 * Math.max(0, quica(t - 7, 3.4, 13)) * sai; G.cara(g, 'furioso', sai * (1 - volta)); e.voz(7.1, 'palhaco', 'bravo');
      const ALVOS = [[-2.2, 2.6, -2.35], [2.1, 1.9, -2.35], [-0.9, 3.5, -2.35], [0, 6, 0.5]] as const;
      ALVOS.forEach((a, k) => {
        const s = 8 + k * 0.8, u = entre(t, s, s + 0.42), m = (k % 2) as 0 | 1; if (t > s - 0.45 && t < s + 0.2) { G.mao(g, m, t < s ? -0.4 : 0.8, 0.7, 0.3); p.frente = t < s ? -0.2 : 0.35; if (t < s) { const [x, y, z] = e.mao(g, 0, m); e.poe('torta', x, y, z); } } e.som(s, 'vento', 0.5, 3);
        if (k < 3) { e.voa('torta', u, [m ? 0.5 : -0.5, 1.9, 0.4], [a[0], a[1], a[2]], 0.4, {}, 2); if (u >= 1) e.poe('creme', a[0], a[1] - 0.05 * (t - s), a[2] + 0.06, { tam: 1.7, rz: k, ty: 1 + 0.06 * (t - s) }); e.som(s + 0.42, 'torta', 0.7, k * 2); } else e.voa('torta', u, [0.5, 1.9, 0.4], [0, 6, 0.5], 0, {}, 1);
      });
      // a última subiu. Ele espera. Olha para nós, contente. Ela volta
      const espera = j(t, 10.9, 13.1, 0.15); G.cara(g, 'orgulho', j(t, 10.9, 12, 0.15)); G.naCintura(g, espera); G.cara(g, 'desconfiado', j(t, 12.1, 13.1, 0.1)); p.cabP += 0.6 * j(t, 12.4, 13.15, 0.1); const cai = entre(t, 12.9, 13.2), [hx, hy, hz] = e.cabeca(g, 0); if (cai > 0 && cai < 1) e.poe('torta', hx, misturar(5, hy, cai * cai), hz, { rx: 3.1 }); e.som(13.2, 'splotch', 1); if (e.em(13.2)) { e.tremer(0.7); e.poeira(hx, hy, hz, 0.1, 6, 'algodao'); }
      if (t > 13.2) { const lambe = suave((t - 14.8) / 0.6); if (dentro < 0.5) e.poe('creme', hx, hy - 0.02, hz + 0.06, { tam: 1.55 * (1 - 0.55 * lambe), ty: 1.1 }); p.abaixa = 0.5 * j(t, 13.2, 14, 0.06); G.cara(g, 'normal'); p.boca = 0.4 * j(t, 14.6, 15.6, 0.1); e.som(14.7, 'plop', 0.4); G.cara(g, 'sonso', j(t, 15.5, 17.2, 0.15)); e.voz(15.6, 'palhaco', 'fala', 0.7); }
    },
  },
  greve: { dura: 9, faz(e, g) { const { t } = e, { p } = g; e.anda(g, 0, 0); G.cruza(g); G.cara(g, 'bravo'); p.cabP = 0.2; p.cabY = 0.6; const c = j(t, 3.4, 5.4, 0.3); p.cabY -= 1.2 * c; // tenta segurar a risada. Ninguém pediu para rir
    p.treme = 1.2 * j(t, 5.6, 7, 0.4); G.cara(g, 'esforco', j(t, 5.6, 7, 0.2)); gargalhar(g, t, j(t, 7, 7.7, 0.06)); e.som(7, 'risadinha', 0.6); G.cara(g, 'susto', j(t, 7.7, 8.1, 0.05)); } },
  segredo: { dura: 9, faz(e, g) {
    // conta a piada para uma pedra. A pedra ri
    const { t } = e, { p } = g, ri = j(t, 5.2, 7.6, 0.1); e.anda(g, 0, -0.55, 0, 0.7); e.poe('pedra', 0.95, 0.12 * ri * Math.abs(Math.sin(t * 13)), 0.4, { giro: -0.7, ty: 1 + 0.16 * ri * Math.sin(t * 26), rz: 0.1 * ri * Math.sin(t * 17) }); G.cara(g, 'feliz'); G.mao(g, 0, 0.6, 0.3 + 0.3 * Math.sin(t * 6), 0.2, j(t, 0.4, 2.8, 0.2)); e.som(0.5, 'dica', 0.7); e.som(1.8, 'tada', 0.5); G.maos(g, 0.3, 0.3, 0.7, j(t, 3, 5, 0.1)); G.cara(g, 'desconfiado', j(t, 4.2, 5.2, 0.1)); e.som(5.2, 'soluco', 0.5, -9); e.som(6, 'soluco', 0.5, -8); G.cara(g, 'susto', j(t, 5.3, 7, 0.05)); p.mola = 0.6 * Math.max(0, quica(t - 5.3, 3, 14)) * (t > 5.3 ? 1 : 0); if (t > 7) G.encara(g, 1); e.voz(7.3, 'palhaco', 'susto', 0.8);
  } },
};
