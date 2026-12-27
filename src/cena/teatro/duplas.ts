// As histórias das duplas do trio principal, e as quatro cenas que servem para quaisquer dois amigos. Os textos estão em regras/conteudo/duplas.ts.
// Quem começa (0) entra pela direita do palco, e o outro (1) está à esquerda. Em todas há uma pausa: é nela que a graça acontece.
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, misturar, suave } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';
import { dancar, gargalhar, passos, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { CenaDeCasa } from './index';
import { MARCA, ca, dorme, em, estala, hunf, la, naMao, vai } from './rua';

const tremelica = (e: Ensaio, g: G.Gesto, k: number): void => { g.p.treme = k; if (k > 0.1) G.cara(g, 'susto', k); void e; };
/** Um balão de desenho em cima da cabeça. */
const pensa = (e: Ensaio, g: G.Gesto, i: number, figura: Parameters<Ensaio['mostra']>[1], k: number, tam = 0.7): void => { if (k <= 0.03) return; const [x, y, z] = e.cabeca(g, i); e.mostra('balao', figura, x + 0.1 * (i ? -1 : 1) * e.lado, y + 0.75, z, { tam: tam * k }); };
/** Deitado de sono, em pé: o urso faz tudo assim. */
const roncando = (e: Ensaio, g: G.Gesto, i: number, de = 0.3, ate = 99, vol = 0.45): void => { dorme(e, g, i); if (e.cada(de, ate, 1.6) >= 0) e.toca('ronco', vol); };

export const CENAS_DA_DUPLA: Readonly<Record<string, CenaDeCasa>> = {
  // ---------- PALHAÇO E URSO ----------
  despertador: { // o despertador toca dentro do travesseiro. O urso arremessa sem abrir os olhos. Longe, alguém perde uma janela
    dura: 11.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, toca = t > 4.6 && t < 6.9, joga = t - 6.9;
      if (i) { em(e, g, 1, MARCA.em, 0, 0.35); roncando(e, g, 1, 0.3, 4.2); const abraca = 1 - suave(entre(t, 6.5, 6.7)); G.maos(g, 0.5, -0.25, -0.2, abraca); if (t < 6.9) { const [x, y, z] = e.ponto(g, 1, 0.5, 0.62); e.poe('travesseiro', x, y, z, { tam: 0.52 + (toca ? 0.05 * Math.sin(t * 60) : 0), rz: toca ? 0.16 * Math.sin(t * 47) : 0.1 }); }
        if (toca) { p.treme = 0.6; p.cabT += 0.05 * Math.sin(t * 40); } const arma = j(t, 6.4, 6.95, 0.12), solta = j(t, 6.9, 7.5, 0.08); G.mao(g, ca(e, 1), -0.4, 0.9, 0.2, arma); G.mao(g, ca(e, 1), 0.9, 0.2, 0, solta); p.frente = -0.2 * arma + 0.35 * solta; if (t > 7.6) { roncando(e, g, 1, 8.2, 11); p.riso = 0.5; } return; }
      const some = entre(t, 2.6, 3.6); if (t < 2.6) vai(e, g, 0, MARCA.de, -0.1, 0.3, 1.6, 0.2); else vai(e, g, 0, -0.1, 1.05, 2.6, 3.6, 0.2, 1);
      const poe = j(t, 1.6, 2.6, 0.15); G.cara(g, 'sonso'); G.mao(g, la(e, 0), 0.8, 0.1, 0, poe + j(t, 0.2, 1.7, 0.2)); if (t < 2.2) naMao(e, g, 0, la(e, 0), 'despertador', 0, 0, 0.05, { tam: 0.9 });
      if (some >= 1) { const espera = j(t, 3.6, 4.7, 0.15); G.maos(g, 0.5, 0.5, -0.5, espera); G.encara(g, espera); if (toca) { gargalhar(g, t); G.mao(g, la(e, 0), 0.7, 0.4, 0); } const u = entre(joga, 0, 1); if (u > 0 && u < 1) { e.voa('despertador', u, [-0.4 * L, 1.1, 0.2], [2.6 * L, 1.8, -0.6], 1.5, { tam: 1 }, 5); p.cabY = 0.8 * Math.sin(u * 3); G.cara(g, 'susto'); } if (joga > 1) { G.cara(g, joga < 2.4 ? 'susto' : 'sonso'); em(e, g, 0, 1.05, 0.2, joga < 2.4 ? -0.8 : 0.2); p.amassa = 1 - 0.1 * j(joga, 1, 2.4, 0.1); G.encara(g, j(joga, 2.4, 4.6, 0.15)); } }
      if (e.cada(4.6, 6.8, 0.12) >= 0) e.toca('tique', 0.7, Math.floor(t * 8) % 2 ? 7 : 10); e.som(1.6, 'risadinha', 0.4); e.voz(4.8, 'palhaco', 'feliz', 0.7); e.som(6.95, 'vento', 0.6, 6); e.som(7.9, 'quebrou', 0.9); e.voz(8.5, 'robo', 'bravo', 0.7); e.som(9.4, 'aperto', 0.4, -4);
    },
  },
  fita: { // o urso fecha a caixa com fita. O palhaço tenta pular, e a caixa vai embora quicando
    dura: 12, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, preso = t > 2.8, foge = entre(t, 6.2, 9.4), volta = entre(t, 10, 11.6);
      if (i) { // o palhaço está dentro da caixa, dormindo ou ensaiando a surpresa
        const x = MARCA.em - 3.1 * foge * foge + 3.1 * volta, pula = foge > 0 && foge < 1 ? 0.55 * Math.abs(Math.sin(foge * 9.4)) : 0; em(e, g, 1, t < 10 ? x : misturar(MARCA.em - 3.1, MARCA.em, suave(volta)), 0, 0.2, pula); p.fecha = t < 10.1 ? 1 : 0; p.amassa = 1 - (foge > 0 && foge < 1 ? 0.2 * Math.max(0, Math.cos(foge * 18.8)) : 0);
        const forca = j(t, 3.6, 6.2, 0.15) * Math.max(0, Math.sin(t * 7)); p.mola = 0; p.treme = 0.8 * j(t, 3.6, 6.2, 0.1); p.amassa *= 1 + 0.09 * forca; if (foge > 0 && foge < 1) p.rola = -0.3 * Math.sin(foge * 18) * L; const [x1, y1, z1] = e.ponto(g, 1, 0.55, 0.85); if (preso && t < 10) e.poe('tiras', x1, y1 - 0.42, z1 + 0.05, { tam: 0.95 * suave(entre(t, 2.6, 2.9)), giro: g.p.giro });
        if (t > 10.1) { G.cara(g, 'furioso'); p.mola = 0.3 * Math.abs(Math.sin(t * 8)); hunf(g, j(t, 11.1, 12, 0.2)); passos(g, 'palhaco', volta * 3); } if (e.cada(3.7, 6.1, 0.42) >= 0) { e.toca('tampaFecha', 0.5, Math.round(e.acaso(Math.floor(t * 3)) * 6)); e.toca('boingFundo', 0.35, 4); } if (e.cada(6.3, 9.2, 0.34) >= 0) { e.toca('boing', 0.6, Math.round((t - 6.2) * -3)); e.toca('papelao', 0.4); } return; }
      vai(e, g, 0, MARCA.de, -0.05, 0.3, 2, 0.15); G.cara(g, 'sono'); const cola = j(t, 2, 3, 0.15); G.maos(g, 0.8, 0.0 + 0.3 * Math.sin(t * 5), -0.1, cola); if (t < 3.1) naMao(e, g, 0, la(e, 0), 'rolo', 0, 0, 0.08, { tam: 1 });
      if (t > 3) { // fecha os olhos, satisfeito. A caixa começa a se mexer
        const paz = j(t, 3.2, 6.3, 0.25), olha = j(t, 6.4, 9.6, 0.15), nana = suave(entre(t, 9.7, 10.2)); em(e, g, 0, -0.05 + 0.6 * suave(entre(t, 3, 3.8)), 0.15, misturar(0.2, 1, olha)); G.cara(g, 'feliz', paz); p.palpE *= 1 - 0.8 * paz; p.palpD *= 1 - 0.8 * paz; G.mao(g, 0, 0.3, -0.2, -0.3, paz); G.mao(g, 1, 0.3, -0.2, -0.3, paz); G.mao(g, la(e, 0), 0.4, 0.85 + 0.1 * Math.sin(t * 6), 0.2, olha); G.cara(g, 'orgulho', olha); if (nana) roncando(e, g, 0, 10.3, 12); }
      e.som(0.4, 'urBocejo', 0.5); e.som(2.1, 'rasga', 0.9, -3); e.som(2.6, 'esticaPano', 0.6); e.voz(3.7, 'palhaco', 'susto', 0.5); e.som(6.2, 'boingGrande', 0.9, -4); e.som(7.2, 'urOi', 0.6); e.voz(10.4, 'palhaco', 'bravo', 0.8);
    },
  },
  karaoke3h: { // canta mal, o urso canta junto dormindo, e muito melhor. O microfone é devolvido
    dura: 13, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, dele = t > 5.2 && t < 9.2;
      if (i) { em(e, g, 1, MARCA.em, 0, 0.4); roncando(e, g, 1, 0.3, 4.6, 0.35); if (dele) { const u = t - 5.2; p.boca = 0.35 + 0.45 * Math.abs(Math.sin(u * 3.4)); p.cabP = 0.2 + 0.15 * Math.sin(u * 1.7); p.rola = 0.14 * Math.sin(u * 1.7); G.mao(g, 0, 0.35, 0.3 + 0.3 * Math.sin(u * 1.7), 0.4); G.mao(g, 1, 0.3, 0.1, -0.2); if (e.cada(5.4, 9, 0.45) >= 0) estala(e, g, 1, 'nota', 0.5); } if (t > 10.4) { G.mao(g, la(e, 1), 0.65, 0, -0.1, j(t, 10.4, 13, 0.2)); naMao(e, g, 1, la(e, 1), 'microfone', 0, 0, 0.05, { tam: 0.9 }); roncando(e, g, 1, 11, 13, 0.4); } return; }
      vai(e, g, 0, MARCA.de, 0.45, 0.2, 1, 0.15); const canta = j(t, 1.2, 5, 0.15), ouve = j(t, 5.4, 9.1, 0.15), devolve = j(t, 9.5, 10.8, 0.2);
      if (canta > 0) { em(e, g, 0, 0.45, 0.15, 0.2 + 0.3 * Math.sin(t * 3)); G.cara(g, 'feliz'); p.boca = 0.7 * Math.abs(Math.sin(t * 9)); p.cabP = 0.3; p.mola = 0.18 * Math.abs(Math.sin(t * 6)); if (e.cada(1.4, 4.9, 0.4) >= 0) { estala(e, g, 0, 'nota', 0.4); } } G.mao(g, la(e, 0), 0.45, 0.35, -0.25, 1 - devolve); G.mao(g, ca(e, 0), 0.2, 0.8, 0.5, canta);
      // o silêncio de quem perdeu
      if (ouve) { em(e, g, 0, 0.45, 0.15, 1); p.boca = 0; G.cara(g, t < 6.6 ? 'desconfiado' : 'susto', ouve); G.encara(g, j(t, 7.2, 8.8, 0.15)); p.amassa = 1 - 0.1 * ouve; } if (devolve) { em(e, g, 0, 0.45 - 0.3 * devolve, 0.15, 1); G.cara(g, 'bravo'); G.mao(g, la(e, 0), 0.9, 0, 0, devolve); } if (t < 10.4) naMao(e, g, 0, la(e, 0), 'microfone', 0, 0, 0.05, { tam: 0.9 }); if (t > 10.8) { vai(e, g, 0, 0.3, 1.15, 10.8, 11.8, 0.15, -1); hunf(g, j(t, 11.8, 13, 0.2)); }
      e.som(0.6, 'chiadoDeRadio', 0.4); if (e.cada(1.3, 4.9, 0.6) >= 0) e.toca('cantarola', 0.6, [0, 5, -3, 8, 1, -6][Math.floor((t - 1.3) / 0.6) % 6]); if (e.cada(5.3, 8.9, 0.9) >= 0) e.toca('urSonho', 0.7, [0, 4, 7, 5][Math.floor((t - 5.3) / 0.9) % 4]); e.som(9.1, 'palmas', 0.5); e.voz(9.6, 'palhaco', 'triste', 0.7); e.som(11.9, 'hunf', 0.7); void L;
    },
  },
  riDormindo: { // conta a piada baixinho. O urso ri sem acordar. O palhaço descobriu a melhor plateia da vida dele
    dura: 12, faz(e, g, i) {
      const { t } = e, { p } = g, riso = [j(t, 4, 5.6, 0.2), j(t, 8.4, 10.8, 0.2)], ri = Math.max(...riso);
      if (i) { em(e, g, 1, MARCA.em, 0, 0.45); roncando(e, g, 1, 0.3, 3.4, 0.35); if (ri) { p.riso = 0.9; p.boca = 0.4 * ri; p.amassa = 1 + 0.06 * ri * Math.sin(t * 22); p.cabP = 0.15 * ri; if (e.cada(4, 11, 0.7) >= 0) estala(e, g, 1, 'nota', 0.4); } e.som(4.1, 'urRisada', 0.7); e.som(8.5, 'urRisada', 0.8, 2); e.som(9.7, 'urRisada', 0.6, 4); return; }
      vai(e, g, 0, MARCA.de, 0.05, 0.3, 1.7, 0.2); const conta = j(t, 1.8, 3.8, 0.2) + j(t, 6.6, 8.3, 0.2), pasmo = j(t, 4.1, 6.4, 0.15); if (t > 1.7) em(e, g, 0, 0.05, 0.2, 1); p.frente = 0.2 * conta; p.abaixa = 0.2 * conta; G.cara(g, 'feliz'); G.mao(g, la(e, 0), 0.6, 0.55, -0.1, conta); p.boca = 0.25 * conta * Math.abs(Math.sin(t * 11));
      G.cara(g, 'susto', pasmo * (t < 5 ? 1 : 0)); G.encara(g, j(t, 4.9, 6.3, 0.15)); if (pasmo && t > 5) { G.cara(g, 'feliz'); G.maos(g, 0.35, 0.3, -0.4, pasmo); } const festa = j(t, 8.8, 12, 0.2); if (festa) { G.maos(g, 0, 0.8, 0.5, festa); p.mola = 0.2 * Math.abs(Math.sin(t * 6)); G.cara(g, 'gargalha'); p.boca = 0.2; G.mao(g, la(e, 0), 0.4, 0.5, -0.45, j(t, 10.6, 12, 0.2)); }
      e.voz(2, 'palhaco', 'fala', 0.22); e.voz(2.9, 'palhaco', 'fala', 0.22); e.voz(6.8, 'palhaco', 'fala', 0.22); e.voz(7.6, 'palhaco', 'fala', 0.22); if (e.em(5.1)) estala(e, g, 0, 'estrela');
    },
  },
  showDeNinar: { // plateia de um, na primeira fila, de olhos fechados desde a abertura. O artista agradece assim mesmo
    dura: 12.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, fim = t > 8.4;
      if (i) { e.poe('cadeira', MARCA.em * L, 0, 0.5, { giro: 2.4 * L, tam: 1.05 }); em(e, g, 1, MARCA.em, 0.5, 1.5, 0.12); p.abaixa = 0.4; roncando(e, g, 1, 1.4, 8, 0.3); if (t < 1.2) { G.cara(g, 'sono'); p.bolha = 0; } p.riso = 0.5; const palma = j(t, 9, 11.4, 0.2); G.maos(g, 0.55, -0.05 + 0.1 * Math.sin(t * 9), -0.35 + 0.12 * Math.sin(t * 18), palma); if (e.cada(9, 11.3, 0.5) >= 0) e.toca('palmas', 0.35, -4); return; }
      e.poe('podio', 0.65 * L, 0, 0, { tam: 0.8 }); em(e, g, 0, 0.65, 0, 0.35, 0.3); G.cara(g, 'feliz'); const ab = j(t, 0.3, 1.6, 0.2); G.maos(g, 0, 0.85, 0.7, ab); if (t > 1.6 && !fim) { p.rola = 0.16 * Math.sin(t * 1.9); p.boca = 0.3 * Math.abs(Math.sin(t * 3)); G.mao(g, 0, 0.5, 0.1 + 0.3 * Math.sin(t * 1.9), 0.3); G.mao(g, 1, 0.5, 0.1 - 0.3 * Math.sin(t * 1.9), 0.3); if (e.cada(1.8, 8, 0.7) >= 0) estala(e, g, 0, 'nota', 0.4); }
      if (fim) { const curva = j(t, 8.5, 10.6, 0.25); p.frente = 0.6 * curva; p.cabP = -0.3 * curva; G.mao(g, 0, 0.3, -0.3, -0.3, curva); G.mao(g, 1, 0, 0.6, 0.6, curva); const chora = j(t, 10.8, 12.5, 0.15); G.encara(g, chora); G.cara(g, 'orgulho', chora); if (e.cada(10.8, 12.4, 0.4) >= 0) estala(e, g, 0, 'gota', 0.1); }
      e.som(0.4, 'tada', 0.4); if (e.cada(1.7, 8, 1.6) >= 0) e.toca('bercinho', 0.6); e.voz(10.9, 'palhaco', 'feliz', 0.6);
    },
  },
  // ---------- ROBÔ E URSO ----------
  movelUsado: { // etiqueta, põe à venda e espera. Aparece um comprador. Ele não imaginou que apareceria
    dura: 13.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, chega = entre(t, 4.6, 6.6), leva = entre(t, 8.8, 11);
      if (i) { em(e, g, 1, MARCA.em - 1.3 * leva, 0, 0.35); roncando(e, g, 1, 0.3, 13); if (t > 2.1) { const [x, y, z] = e.ponto(g, 1, 0.52, 0.7); e.mostra('placa', 'gude', x, y, z + 0.08, { tam: 0.55, rz: 0.1 * Math.sin(t * 2) }); } p.rola += L * 0.12 * j(t, 8.8, 11, 0.2) * Math.sin(t * 9);
        // o comprador é um gnomo de jardim. Examina, bate no urso com o nó dos dedos, e quer levar
        const gx = (MARCA.em - 2.1 + 1.25 * chega) - 1.3 * leva, pula = (chega > 0 && chega < 1) || (leva > 0 && leva < 1) ? 0.16 * Math.abs(Math.sin(t * 9)) : 0; if (chega > 0) e.poe('gnomo', gx * L, pula, 0.35, { tam: 1.15, giro: (leva > 0 ? -1.2 : 1.1) * L, rz: 0.12 * Math.sin(t * 5) * (t > 6.6 && t < 8.6 ? 1 : 0) }); if (t > 6.9 && t < 8.7) e.mostra('balao', 'certo', gx * L, 1.75, 0.5, { tam: 0.7 * suave(entre(t, 6.9, 7.1)) }); return; }
      vai(e, g, 0, MARCA.de, 0, 0.3, 1.5, 0.12); const cola = j(t, 1.5, 2.6, 0.15); G.mao(g, la(e, 0), 0.85, 0.1, 0, cola); if (t < 2.1) { const [x, y, z] = e.mao(g, 0, la(e, 0)); e.mostra('placa', 'gude', x, y + 0.15, z + 0.08, { tam: 0.5 }); }
      if (t > 2.6 && leva <= 0) { em(e, g, 0, 0.5 * suave(entre(t, 2.6, 3.4)), 0.12, t < 6.5 ? 0.1 : 0.9); G.cara(g, 'orgulho'); G.naCintura(g, 1); } const pasmo = j(t, 6.9, 8.8, 0.12); G.cara(g, 'susto', pasmo); G.maos(g, 0.2, 0.5, 0.4, pasmo); G.encara(g, j(t, 7.9, 8.7, 0.12)); p.antena = pasmo;
      if (leva > 0) { const pega = suave(entre(t, 9.2, 10)); vai(e, g, 0, 0.5, MARCA.em + 0.85 - 1.3 * 0.6, 9.2, 10.2, 0.12, 1); G.maos(g, 0.85, 0.05, 0, pega); G.cara(g, 'esforco', pega); p.frente = -0.2 * pega; if (t > 11.4) { em(e, g, 0, MARCA.em + 0.1, 0.12, 0); G.cruza(g); G.cara(g, 'sonso'); G.encara(g, j(t, 11.8, 13.5, 0.15)); } }
      e.som(2.1, 'carimbada', 0.8); e.voz(3.2, 'robo', 'feliz', 0.6); if (e.cada(4.7, 6.5, 0.35) >= 0) e.toca('toco', 0.35, 8); e.som(7, 'moeda', 0.8); e.voz(7.4, 'robo', 'susto', 0.8); e.voz(9.3, 'robo', 'bravo', 0.8); if (e.cada(8.9, 10.9, 0.35) >= 0) e.toca('arrasta', 0.4);
    },
  },
  cargaPesada: { // a ronda inteira com ele em cima, porque está no caminho e consta do formulário
    dura: 13, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, sai = entre(t, 4.2, 6.6), volta = entre(t, 7.4, 9.6), cx = t < 7 ? 0.1 + 3 * sai * sai : misturar(-3.4, 0.1, suave(volta)), some = sai >= 1 && volta <= 0;
      // aqui quem começa é o urso (0); o robô é a vítima (1), e puxa
      if (!i) { if (!some) e.poe('carroca', cx * L, 0, 0.15, { giro: 0, tam: 0.95, tx: L }); const sobe = suave(entre(t, 1.6, 2.4)); if (t < 1.6) vai(e, g, 0, MARCA.de, 0.55, 0.2, 1.4, 0.15); else { e.anda(g, 0, (misturar(0.55, 0, sobe) + cx - (t < 4.2 ? 0.1 : 0.1) + 0.1) * L, 0.15, 0, some ? -9 : 0.36 * sobe + 0.4 * Math.sin(sobe * Math.PI)); p.tombaZ = -1.3 * sobe * L * -1; } G.cara(g, 'sono'); if (t > 2.4) { roncando(e, g, 0, 2.8, 13); p.treme = sai > 0 && !some && t < 9.6 ? 0.25 : 0; } e.som(0.6, 'urBocejo', 0.6); e.som(2.4, 'fumf', 0.7); return; }
      const rx = t < 7 ? cx + 1.15 : cx + 1.15, puxa = t > 4 && t < 9.7; if (t < 3.6) { em(e, g, 1, MARCA.em, -0.15, 0.8); const olha = j(t, 2.4, 3.6, 0.15); G.cara(g, 'desconfiado', olha); G.encara(g, j(t, 3, 3.6, 0.1)); } else if (puxa) { e.anda(g, 1, rx * L, 0.15, 1.35 * L, some ? -9 : 0); G.maos(g, -0.5, -0.5, 0.05); p.frente = 0.32; G.cara(g, 'esforco'); passos(g, 'robo', cx * 1.4); p.calor = 0.7; if (e.cada(4.4, 9.4, 0.5) >= 0 && !some) { estala(e, g, 1, 'vapor', 0.5); e.toca('servo', 0.4, -4); } }
      else if (t < 4) em(e, g, 1, misturar(MARCA.em, 1.25, suave(entre(t, 3.6, 4))), 0.35, 1); else { em(e, g, 1, 1.25, 0.15, 0.1); const anota = j(t, 10, 13, 0.2); G.mao(g, 0, 0.6, 0, -0.3, anota); G.mao(g, 1, 0.6, 0.06 + 0.05 * Math.sin(t * 22), -0.3, anota); G.cara(g, 'orgulho'); const [x, y, z] = e.mao(g, 1, 0); e.mostra('papel', 'sucata', x, y + 0.08, z + 0.08, { tam: 0.45 }); G.encara(g, j(t, 11.6, 13, 0.15)); }
      if (e.cada(4.3, 9.5, 0.6) >= 0 && !some) e.toca('rangido', 0.4); e.som(10.4, 'carimbada', 0.7); e.voz(10.8, 'robo', 'feliz', 0.6);
    },
  },
  multaDoRonco: { // mede o ronco, multa. O urso puxa a multa até o queixo e vira para o lado
    dura: 11.5, faz(e, g, i) {
      const { t } = e, { p } = g, cobre = suave(entre(t, 6, 6.8));
      if (i) { em(e, g, 1, MARCA.em, 0, 0.4); roncando(e, g, 1, 0.5, 5.6, 0.7); const puxa = j(t, 5.8, 11.5, 0.2); G.maos(g, 0.5, 0.1, -0.3, puxa); if (t > 5) { const [x, y, z] = e.ponto(g, 1, 0.5, misturar(0.85, 0.72, cobre)); e.mostra('papel', 'multa', x, y, z + 0.08, { tam: misturar(0.55, 1.15, cobre), rz: 0.04 * Math.sin(t * 1.9) }); } if (cobre) { p.riso = 0.6; p.cabT += 0.2 * cobre; if (e.cada(7.4, 11, 1.7) >= 0) e.toca('ronco', 0.4, -3); } e.som(6.1, 'cocaPano', 0.6); e.som(6.9, 'urContente', 0.6); return; }
      vai(e, g, 0, MARCA.de, 0.15, 0.3, 1.4, 0.15); const mede = j(t, 1.5, 3.4, 0.15), escreve = j(t, 3.5, 4.6, 0.12), cola = j(t, 4.6, 5.4, 0.12); G.mao(g, la(e, 0), 0.8, 0.45, 0, mede); G.cara(g, 'desconfiado', mede); if (mede > 0.2) { const [x, y, z] = e.mao(g, 0, la(e, 0)); e.mostra('placa', 'grafico', x, y + 0.15, z + 0.08, { tam: 0.42 + 0.05 * Math.sin(t * 20) }); }
      G.mao(g, 0, 0.6, 0, -0.3, escreve); G.mao(g, 1, 0.6, 0.06 * Math.sin(t * 24), -0.3, escreve); G.cara(g, 'bravo', escreve); G.mao(g, la(e, 0), 0.9, 0.15, 0, cola); if (t > 5.4) { const pasmo = j(t, 6.4, 8.2, 0.12); em(e, g, 0, 0.35, 0.15, 0.9); G.cara(g, 'orgulho'); G.naCintura(g, 1 - pasmo); G.cara(g, 'susto', pasmo); G.encara(g, j(t, 7.4, 8.4, 0.12)); const desiste = j(t, 8.6, 11.5, 0.2); G.cara(g, 'triste', desiste); p.cabP = -0.3 * desiste; p.abaixa = 0.2 * desiste; G.maos(g, 0.05, -0.9, 0.1, desiste); if (e.em(9)) estala(e, g, 0, 'vapor', 0.5); }
      if (e.cada(1.6, 3.3, 0.3) >= 0) e.toca('bipMomento', 0.4, Math.floor((t - 1.6) / 0.3) * 2); e.som(3.6, 'impressora', 0.7); e.som(5, 'tapinha', 0.7); e.voz(5.5, 'robo', 'bravo', 0.6); e.voz(8.8, 'robo', 'triste', 0.7);
    },
  },
  compasso: { // martela no ritmo do ronco. Quando o ronco muda, ele acompanha
    dura: 12, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, P = t < 7 ? 1 : 0.5, u = (t % P) / P, bate = Math.exp(-u * 6);
      if (i) { em(e, g, 1, MARCA.em, 0, 0.35); dorme(e, g, 1); p.amassa = 1 + 0.08 * Math.sin((t / P) * TAU); p.bolha = 0.5 + 0.5 * Math.sin((t / P) * TAU); if (e.cada(0, 12, t < 7 ? 1 : 0.5) >= 0) e.toca('ronco', 0.45, t < 7 ? 0 : 5); return; }
      em(e, g, 0, 0.62, 0.05, 0.6); e.poe('caixote', 0.1 * L, 0, 0.45, { tam: 0.75 }); const trab = t > 1.6; if (!trab) { G.cara(g, 'desconfiado'); G.mao(g, la(e, 0), 0.5, 0.35, -0.3); p.cabT = 0.15; } else { G.cara(g, t > 6.6 && t < 7.4 ? 'susto' : 'feliz'); G.mao(g, la(e, 0), 0.75, -0.35 + 0.8 * (1 - bate), 0.05); G.mao(g, ca(e, 0), 0.6, -0.4, -0.1); p.cabY = 0.3 * Math.sin((t / P) * Math.PI); p.amassa = 1 - 0.05 * bate; p.y = t > 7 ? 0.12 * Math.abs(Math.sin((t / P) * Math.PI)) : 0; if (e.cada(1.6, 11.8, t < 7 ? 1 : 0.5) >= 0) { e.toca('martelada', 0.5, t < 7 ? 0 : 3); e.sopro('faisca', 0.1 * L, 0.5, 0.5); } } G.encara(g, j(t, 10.4, 12, 0.15)); e.voz(1.2, 'robo', 'fala', 0.6); e.voz(7.2, 'robo', 'feliz', 0.6);
    },
  },
  carneirinhos: { // tenta dormir. Conta carneirinhos. Depois confere a contagem, porque um deles passou duas vezes
    dura: 13.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, n = Math.floor((t - 2.2) / 0.9), u = ((t - 2.2) / 0.9) % 1, conta = t > 2.2 && t < 8.4;
      if (i) { em(e, g, 1, MARCA.em, 0, 0.2); roncando(e, g, 1, 0.5, 13, 0.35); p.riso = 0.5; return; }
      if (conta && n < 7) e.poe('ovelha', misturar(-0.15, 1.6, u) * L, 1.95 + 0.4 * Math.sin(u * Math.PI), 0.1, { tam: 0.9 * Math.min(1, 4 * Math.min(u, 1 - u)), tx: L });
      em(e, g, 0, 0.55, 0, 0.1); const deita = j(t, 0.5, 9, 0.4); G.maos(g, 0.3, 0.1, -0.35, deita); p.cabT = 0.24 * deita; if (t < 9) { G.cara(g, 'sono'); p.palpE *= 1 - deita; p.palpD *= conta ? 0.35 + 0.2 * Math.sin(t * 3) : 1 - deita; } if (conta && e.cada(2.2, 8.3, 0.9) >= 0) { e.toca('bipFraco', 0.4, n * 2); }
      // olhos abertos no escuro. A conta não fecha
      if (t >= 9) { G.cara(g, 'susto', j(t, 9, 10, 0.05)); p.cabT = 0; G.encara(g, j(t, 9.2, 10.2, 0.1)); const confere = j(t, 10.3, 13.5, 0.15); G.cara(g, 'desconfiado', confere); G.mao(g, 0, 0.6, 0, -0.3, confere); G.mao(g, 1, 0.6, 0.07 * Math.sin(t * 24), -0.3, confere); const [x, y, z] = e.mao(g, 0, 0); if (confere > 0.2) e.mostra('papel', 'grafico', x, y + 0.08, z + 0.08, { tam: 0.48 }); if (e.cada(10.6, 13.2, 0.35) >= 0) e.toca('bipRapido', 0.3, Math.round(e.acaso(Math.floor(t * 3)) * 5)); }
      e.som(0.7, 'apaga', 0.6); e.som(9, 'liga', 0.7); e.voz(9.3, 'robo', 'susto', 0.7);
    },
  },
  // ---------- PALHAÇO E ROBÔ ----------
  torta: { // creme, oitenta por cento. Intenção desconhecida. A resposta vem calculada
    dura: 12.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, vai1 = entre(t, 1.9, 2.4), bateu = t > 2.4, resp = entre(t, 8.4, 9), levou = t > 9;
      const creme = (quem: number, k: number): void => { const [x, y, z] = e.cabeca(g, quem); e.poe('creme', x, y - 0.03, z + 0.03, { tam: 1.5 * k, giro: p.giro }); };
      if (i) { em(e, g, 1, MARCA.em, 0, bateu && t < 7.6 ? 0.15 : 0.9); if (bateu) { creme(1, t < 6.6 ? 1 : 0.7); const parado = j(t, 2.4, 3.9, 0.05); p.amassa = 1 - 0.12 * Math.max(0, quica(t - 2.4, 6, 18)); G.cara(g, 'normal'); G.encara(g, j(t, 2.8, 3.9, 0.1)); const prova = j(t, 4, 5, 0.15), analisa = j(t, 5, 7, 0.15); void parado; G.mao(g, 0, 0.45, 0.42, -0.2, prova); pensa(e, g, 1, 'grafico', analisa); G.cara(g, 'desconfiado', analisa); const mira = j(t, 7.4, 8.5, 0.15), lanca = j(t, 8.4, 9.1, 0.08); G.mao(g, la(e, 1), -0.3, 0.8, 0.1, mira); G.mao(g, la(e, 1), 0.95, 0.3, 0, lanca); if (t > 7.4 && t < 8.4) naMao(e, g, 1, la(e, 1), 'torta', 0, 0, 0.05, { tam: 1 }); G.cara(g, 'esforco', mira); if (levou) { G.cara(g, 'orgulho'); G.cruza(g, j(t, 9.4, 12.5, 0.2)); } }
        e.voa('torta', resp, [(MARCA.em + 0.5) * L, 1.6, 0.2], [0.75 * L, 1.85, 0.2], 0.6, { tam: 1 }, 1); if (e.cada(5, 6.9, 0.28) >= 0) e.toca('bipRapido', 0.35, Math.floor(t * 4) % 6); e.voz(7.5, 'robo', 'fala', 0.7); return; }
      em(e, g, 0, 0.85, 0, 0.9); const arma = j(t, 0.7, 1.95, 0.2), joga = j(t, 1.85, 2.5, 0.08); G.cara(g, 'sonso'); G.mao(g, la(e, 0), -0.3, 0.8, 0.1, arma); G.mao(g, la(e, 0), 0.95, 0.3, 0, joga); if (t < 1.9 && t > 0.5) naMao(e, g, 0, la(e, 0), 'torta', 0, 0, 0.05, { tam: 1 }); e.voa('torta', vai1, [0.4 * L, 1.8, 0.2], [MARCA.em * L, 1.7, 0.3], 0.5, { tam: 1 }, 1);
      if (bateu && !levou) { const k = t < 4.8 ? 1 : 0; gargalhar(g, t, k); G.maos(g, 0.4, -0.1, -0.3, k); const medo = j(t, 7.4, 9, 0.15); if (!k && !medo) { G.cara(g, 'desconfiado'); p.cabT = 0.15; } G.cara(g, 'susto', medo); p.frente = -0.2 * medo; } if (levou) { creme(0, 1); G.cara(g, 'susto', j(t, 9, 10.2, 0.05)); G.encara(g, j(t, 9.5, 10.6, 0.1)); p.mola = -0.05 + 0.4 * quica(t - 9, 3, 12); if (t > 10.7) { G.mao(g, 0, 0.45, 0.42, -0.2, j(t, 10.7, 11.6, 0.15)); G.cara(g, 'feliz'); } }
      e.som(1.9, 'vento', 0.4, 8); e.som(2.4, 'splotch', 0.9); if (e.em(2.4)) e.poeira(MARCA.em * L, 1.6, 0.3, 0.3, 6, 'poeira', '#fffaf0'); e.voz(2.7, 'palhaco', 'feliz'); e.som(8.4, 'vento', 0.4, 8); e.som(9, 'splotch', 1, -2); if (e.em(9)) e.poeira(0.8 * L, 1.8, 0.3, 0.3, 6, 'poeira', '#fffaf0'); e.voz(9.3, 'robo', 'feliz', 0.7); e.som(11.1, 'nhac', 0.5);
    },
  },
  tocToc: { // doze vezes. A porta abre, ninguém. Ele fecha e anota
    dura: 13, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, V = t < 7.5 ? 2.2 : 0.72, base = t < 7.5 ? 0.3 : 7.5, n = Math.floor((t - base) / V), u = ((t - base) / V) % 1, fim = t > 11.2, px = -0.2;
      const abre = fim ? 1 : j(u, 0.42, 0.88, 0.1); if (!i) e.poe('porta', (px - 0.36) * L, 0, 0.1, { giro: -1.5 * abre * L, tam: 1.65, tx: L, ty: 1.15 });
      if (i) { em(e, g, 1, MARCA.em - 0.15, -0.25, 0.9); if (!fim) { G.mao(g, la(e, 1), 0.75, 0, 0, j(u, 0.35, 0.95, 0.1)); G.cara(g, 'desconfiado', abre); p.cabY = 0.6 * Math.sin(u * 9) * abre; p.frente = 0.2 * abre; p.calor = Math.min(1, t / 11); p.treme = t > 7.5 ? 0.5 : 0; if (t > 7.5) G.cara(g, 'bravo'); } else { G.cara(g, 'furioso'); G.encara(g, j(t, 11.4, 13, 0.1)); G.naCintura(g); pensa(e, g, 1, 'aviso', suave(entre(t, 11.5, 11.8)), 0.8); if (e.em(11.5)) estala(e, g, 1, 'vapor', 0.6); } if (e.cada(base + V * 0.45, 11.1, V) >= 0) e.toca('bipMomento', 0.3, Math.min(9, n)); return; }
      const bate = fim ? 0 : j(u, 0.02, 0.28, 0.06), esconde = fim ? 0 : suave((u - 0.28) / 0.1) * (1 - suave((u - 0.92) / 0.08)); em(e, g, 0, 0.35 + 0.75 * esconde, 0.25, 0.9); p.fecha = esconde; G.cara(g, 'sonso'); G.mao(g, la(e, 0), 0.85, 0.2 + 0.12 * Math.sin(u * 60), 0, bate); if (fim) { em(e, g, 0, 1.05, 0.2, 0.8); gargalhar(g, t); G.mao(g, la(e, 0), 0.6, 0.2, 0); G.mao(g, ca(e, 0), 0.4, -0.2, -0.3); }
      if (e.cada(base + 0.03 * V, 11, V) >= 0) e.toca('tocToc', 0.8); if (e.cada(base + 0.9 * V, 11, V) >= 0) e.toca('portinha', 0.4); e.voz(11.3, 'palhaco', 'feliz'); e.voz(11.6, 'robo', 'bravo', 0.7);
    },
  },
  doisParafusos: { // quatrocentos e doze, quatrocentos e treze. Dois parafusos trocados. Do zero
    dura: 12.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, x0 = -0.15; if (!i) { e.poe('caixote', x0 * L, 0, 0.35, { tam: 0.7 }); e.poe('potinho', x0 * L, 0.36, 0.3, { tam: 1.1 }); }
      if (i) { em(e, g, 1, MARCA.em - 0.05, 0.05, 0.85); const conta = j(t, 0, 5.4, 0.15), acha = j(t, 5.5, 7.4, 0.1), zero = t > 8.2; G.mao(g, la(e, 1), 0.75, -0.3 + 0.12 * Math.sin(t * 9), 0, conta); p.cabP = -0.3; G.cara(g, 'feliz'); if (e.cada(0.2, 5.2, 0.4) >= 0) e.toca('bipMomento', 0.3, Math.floor(t / 0.4) % 12); if (acha) { p.cabP = 0; tremelica(e, g, acha); G.encara(g, j(t, 6.2, 7.3, 0.1)); G.maos(g, 0.2, 0.75, 0.2, acha); p.antena = 1; } if (zero) { G.mao(g, la(e, 1), 0.75, -0.3 + 0.12 * Math.sin(t * 5), 0); p.treme = 1; G.cara(g, 'esforco'); p.calor = 0.6; if (e.cada(8.3, 12.2, 0.6) >= 0) { e.toca('bipFraco', 0.4, Math.floor((t - 8.3) / 0.6)); e.toca('chocalho', 0.2); } } e.voz(5.6, 'robo', 'susto', 0.9); e.voz(7.6, 'robo', 'triste', 0.7); return; }
      if (t < 2.8) vai(e, g, 0, MARCA.de, 0.45, 0.4, 1.8, 0.35); else vai(e, g, 0, 0.45, 1.15, 3.4, 4.6, 0.35, 1); const troca = j(t, 1.8, 3.3, 0.12); G.mao(g, 0, 0.75, -0.35 + 0.15 * Math.sin(t * 13), 0, troca); G.mao(g, 1, 0.75, -0.35 - 0.15 * Math.sin(t * 13), 0, troca); G.cara(g, 'sonso'); if (troca > 0.3) for (const h of [0, 1] as const) naMao(e, g, 0, h, 'parafuso', 0, 0.03, 0.05, { tam: 1.4 }); if (t > 4.6) { G.maos(g, 0.05, -0.6, -0.4); p.boca = 0; if (t < 5.5) p.cabY = 0.7; const k = j(t, 5.8, 8.2, 0.1) + j(t, 10, 12.5, 0.15); gargalhar(g, t, k); } if (e.cada(1.9, 3.2, 0.25) >= 0) e.toca('clique', 0.4, Math.round(Math.sin(t * 9) * 5)); if (e.em(4.7)) estala(e, g, 0, 'nota'); e.voz(5.9, 'palhaco', 'feliz', 0.8); e.voz(10.1, 'palhaco', 'feliz', 0.6);
    },
  },
  risoAtrasado: { // três dias depois, no meio da rua, sozinho, ele entendeu
    dura: 12.5, faz(e, g, i) {
      const { t } = e, { p } = g, ri = t > 4.8;
      if (!i) { // o robô é quem começa
        if (t < 3) vai(e, g, 0, MARCA.de, 0.1, 0.2, 2.8, 0.2); else em(e, g, 0, 0.1, 0.2, 0.1); if (t < 3) G.cara(g, 'normal'); const trava = j(t, 3, 4.8, 0.08); p.antena = trava; G.cara(g, 'desconfiado', trava); p.cabT = 0.2 * trava; if (t > 3.2 && t < 4.7) { const [x, y, z] = e.cabeca(g, 0); e.mostra('balao', 'relogio', x + 0.1, y + 0.75, z, { tam: 0.65 }); }
        if (ri) { gargalhar(g, t, 1); p.abaixa = 0.25 * Math.abs(Math.sin(t * 4)); p.treme = 0.5; G.maos(g, 0.35, -0.2, -0.3); p.rola = 0.14 * Math.sin(t * 7); if (e.cada(4.9, 11, 0.32) >= 0) { e.toca((['bipContente', 'bipRapido', 'chocalho', 'lata'] as const)[Math.floor(t * 3) % 4], 0.5, Math.round(6 * e.acaso(Math.floor(t * 4)))); } if (e.cada(5, 11, 0.8) >= 0) estala(e, g, 0, 'vapor', 0.5); if (e.cada(6, 10, 1.3) >= 0) { const [x, y, z] = e.cabeca(g, 0); e.sopro('parafuso' as 'nota', x, y, z); } } if (t > 11.2) { p.treme = 0; G.cara(g, 'normal'); p.abaixa = p.rola = 0; } e.voz(4.85, 'robo', 'feliz'); e.voz(7.4, 'robo', 'feliz'); return; }
      em(e, g, 1, MARCA.em - 0.2, 0, 0.8); G.cara(g, 'normal'); if (ri) { const olha = j(t, 5.2, 8, 0.12); G.cara(g, 'susto', olha); G.encara(g, j(t, 6.4, 8, 0.12)); const chora = j(t, 8.2, 12.5, 0.2); G.cara(g, 'feliz', chora); G.maos(g, 0.35, 0.3, -0.35, chora); p.mola = 0.15 * chora * Math.abs(Math.sin(t * 5)); if (e.cada(8.4, 12, 0.6) >= 0) estala(e, g, 1, 'gota', 0.1); } e.voz(8.4, 'palhaco', 'feliz', 0.6);
    },
  },
  duplaDePalco: { // um conta, o outro explica com gráfico. A plateia ri da explicação
    dura: 13, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, explica = j(t, 5.2, 9.4, 0.15), risada = t > 8.6;
      if (i) { em(e, g, 1, -0.6, 0, 0.3, 0.02); G.cara(g, 'normal'); p.cabT = 0.1 * Math.sin(t); if (explica) { em(e, g, 1, -0.45, 0.2, 0.1); G.mao(g, la(e, 1), 0.45, 0.8, 0.35, explica); const [x, y, z] = e.mao(g, 1, la(e, 1)); e.mostra('placa', t < 7 ? 'grafico' : 'certo', x, y + 0.2, z + 0.06, { tam: 0.62 }); p.boca = 0.3 * Math.abs(Math.sin(t * 8)); G.cara(g, 'orgulho'); } if (risada) { G.cara(g, 'susto', j(t, 8.7, 9.7, 0.08)); G.encara(g, j(t, 8.9, 9.9, 0.1)); } const curva = j(t, 10.8, 12.4, 0.2); p.frente = 0.5 * curva; if (e.cada(5.3, 8.4, 0.5) >= 0) e.toca('bipMomento', 0.4, Math.floor(t * 2) % 5); return; }
      e.poe('tripe', 0.05 * L, 0, 0.55, { tam: 0.8 }); em(e, g, 0, 0.6, 0, 0.3); const conta = j(t, 0.4, 3.4, 0.2), tada = j(t, 3.4, 4.3, 0.1), espera = j(t, 4.3, 5.4, 0.15); G.cara(g, 'feliz'); G.maos(g, 0.4, 0.3 + 0.3 * Math.sin(t * 6), 0.3, conta); p.boca = 0.5 * conta * Math.abs(Math.sin(t * 11)); G.maos(g, 0, 0.85, 0.7, tada); p.mola = 0.4 * tada; G.cara(g, 'sonso', espera); p.cabY = 0.7 * espera * Math.sin(t * 5); if (explica) { em(e, g, 0, 0.6, 0, 0.9); G.cara(g, 'desconfiado'); G.cruza(g, explica); } if (risada) { G.cara(g, 'susto', j(t, 8.7, 9.6, 0.1)); G.encara(g, j(t, 9, 9.8, 0.1)); if (t > 9.8) { gargalhar(g, t, 0.7); G.mao(g, la(e, 0), 0.8, 0.2, 0); } } const curva = j(t, 10.8, 12.4, 0.2); p.frente += 0.5 * curva; if (t > 12.3) G.maos(g, 0, 0.8, 0.5);
      e.voz(0.6, 'palhaco', 'fala', 0.7); e.voz(1.9, 'palhaco', 'fala', 0.7); e.som(3.4, 'tada', 0.6); e.som(4.7, 'aperto', 0.3, -5); e.som(8.6, 'plateia', 0.9); e.som(9.7, 'palmas', 0.7); if (e.cada(8.7, 12, 0.35) >= 0) e.sopro('folha', (2 * e.acaso(Math.floor(t * 5)) - 1), 2.4, 0.4, [0, -0.6, 0.3], 0.6, ['#ffc629', '#e3202c', '#2f7de1'][Math.floor(t * 3) % 3]);
    },
  },
  // ---------- SERVEM PARA QUAISQUER AMIGOS ----------
  cafe: { // o café acaba no primeiro gole. A conversa, não
    dura: 11, faz(e, g, i) {
      const { t } = e, { p } = g, s = i ? -1 : 1, fala = Math.floor(t / 1.15) % 2 === i, gole = j(t, 1.2, 2.4, 0.15), vazio = j(t, 2.6, 4, 0.12), { tipo } = e.elenco[i];
      if (!i) for (let k = -2; k <= 2; k++) e.poe('regua', 0.02 + 0.0 * k, 0.0, 0.1 + 0.26 * k, { tam: 0.9, tz: 1.3 }); em(e, g, i, s * 0.72, 0.1, 0.85); G.mao(g, ca(e, i), 0.55, misturar(-0.1, 0.4, gole), -0.25); naMao(e, g, i, ca(e, i), 'xicara', 0, 0, 0.05, { tam: 0.9, rz: 0.9 * gole * s }); p.cabP = 0.25 * gole; if (t < 2.6 && e.cada(0.3, 1.2, 0.3) >= 0) { const [x, y, z] = e.mao(g, i, ca(e, i)); e.sopro('vapor', x, y + 0.2, z); }
      G.cara(g, 'susto', vazio); p.cabP -= 0.4 * vazio; G.encara(g, j(t, 3.4, 4.1, 0.12), true); if (t > 4.2) { G.cara(g, fala ? 'feliz' : 'normal'); p.boca = fala ? 0.4 * Math.abs(Math.sin(t * 11)) : 0; G.mao(g, la(e, i), 0.7, 0.2 + 0.25 * Math.sin(t * 6), 0.1, fala ? 1 : 0); p.cabP = fala ? 0.05 : 0.12 * Math.sin(t * 6); if (t > 8.6) gargalhar(g, t + i, j(t, 8.6, 11, 0.2)); } for (let q = i; q < 5; q += 2) e.voz(4.3 + 0.9 * q, tipo, 'fala', 0.55); e.voz(8.7 + 0.15 * i, tipo, 'feliz', 0.7); if (!i) e.som(1.5, 'glup', 0.6);
    },
  },
  karaokeADois: { // a mesma música em dois tons. Os dois acham que acertaram
    dura: 11, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, s = i ? -1 : 1, canta = j(t, 0.8, 7.6, 0.15), { tipo } = e.elenco[i]; if (!i) { e.poe('tripe', 0, 0, 0.6, { tam: 0.9 }); e.poe('microfone', 0, 0.7, 0.6, { tam: 1 }); }
      em(e, g, i, s * 0.6, 0.05, 0.45); G.cara(g, 'feliz'); if (canta) { p.boca = 0.6 * Math.abs(Math.sin(t * (i ? 5 : 6.4))) * canta; p.cabP = 0.25 * canta; p.rola = 0.13 * Math.sin(t * 2.4 + i) * canta; G.mao(g, ca(e, i), 0.2, 0.5 + 0.3 * Math.sin(t * 2.4), 0.6, canta); G.mao(g, la(e, i), 0.35, 0, -0.3, canta); if (e.cada(1 + 0.2 * i, 7.4, 0.5) >= 0) estala(e, g, i, 'nota', 0.4); if (e.cada(1 + 0.03 * i, 7.3, 0.62) >= 0) e.toca('meFala', 0.4, [0, 2, 4, 5, 7, 5, 4, 2][Math.floor(t / 0.62) % 8] + (i ? 6 : 0)); }
      const orgulho = j(t, 7.9, 11, 0.15); if (orgulho) { G.encara(g, j(t, 7.9, 9, 0.12), true); G.cara(g, 'orgulho', orgulho); G.mao(g, la(e, i), 0.8, 0.3, 0, orgulho); p.y = pulinho(t, 9.2 + 0.1 * i) + pulinho(t, 9.7 + 0.1 * i); } e.voz(8.2 + 0.3 * i, tipo, 'feliz', 0.7); if (!i) { e.som(7.8, 'plateia', 0.3, -6); void L; }
    },
  },
  praia: { // duas cadeiras, um balde de torradas e a melhor vista da caixa: a Snow levando bolha de sabão
    dura: 12, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, s = i ? -1 : 1, passa = entre(t, 3, 8.6), aponta = j(t, 3.4, 5, 0.15), ri = j(t, 5.4, 9, 0.2), { tipo } = e.elenco[i]; e.poe('praia', s * 0.62 * L, 0, 0.1, { giro: 0.25 * s * L, tam: 1.3 }); e.anda(g, i, s * 0.62 * L, 0.2, 0.2 * s * L, 0.12); p.abaixa = 0.5; p.frente = -0.2; p.p1x = p.p2x = 0.3; G.cara(g, 'feliz'); G.maos(g, 0.2, -0.3, 0.3, 1 - aponta); G.mao(g, i ? 1 : 0, 0.7, 0.5, 0.1, aponta); p.cabP = 0.25; p.cabY = misturar(-0.6, 0.6, passa) * L;
      if (!i && passa > 0 && passa < 1) for (let k = 0; k < 4; k++) e.poe('bolhaDeSabao', (misturar(-1.8, 1.8, passa) + 0.24 * k - 0.4) * L, 2.35 + 0.18 * Math.sin(t * 2 + k * 2), 0.2 - 0.2 * (k % 2), { tam: 0.7 + 0.35 * ((k * 0.6) % 1) + (k === 1 ? 0.9 : 0) }); if (ri) gargalhar(g, t + i, ri); const sossego = j(t, 9.4, 12, 0.25); if (sossego) { G.maos(g, -0.1, 0.55, 0.05, sossego); p.palpE *= 1 - sossego; p.palpD *= 1 - sossego; } if (!i) { e.som(3.2, 'latido', 0.35, 5); e.som(5.2, 'plop', 0.5); e.som(7.4, 'bolhaEstoura', 0.6); e.som(7.6, 'ganido', 0.3, 4); } e.voz(5.5 + 0.3 * i, tipo, 'feliz', 0.7);
    },
  },
  prato: { // manda um prato cheio. Volta vazio, com um bilhete: faltou sal
    dura: 12, faz(e, g, i) {
      const { t } = e, { p } = g, tem = t < 3.2 ? 0 : t < 7.4 ? 1 : 0, L = e.lado, { tipo } = e.elenco[i];
      const leva = (h: 0 | 1, cheio: boolean): void => { const [x, y, z] = e.mao(g, i, h); e.poe('prato', x, y + 0.03, z + 0.1, { tam: 1 }); if (cheio) e.poe('comida', x, y + 0.07, z + 0.1, { tam: 1 }); };
      if (!i) { vai(e, g, 0, MARCA.de, 0.1, 0.3, 2.2, 0.1); if (t > 3.6) em(e, g, 0, 0.1 + 0.4 * suave(entre(t, 3.6, 4.2)), 0.1, 1); G.cara(g, 'orgulho'); G.mao(g, la(e, 0), 0.7, 0.05, -0.05, tem ? 0 : 1); if (!tem) leva(la(e, 0), t < 3.2); const espera = j(t, 3.6, 7.2, 0.2); G.maos(g, 0.35, 0.3, -0.4, espera); if (t > 7.6) { const le = j(t, 7.7, 12, 0.15); const [x, y, z] = e.mao(g, 0, ca(e, 0)); G.mao(g, ca(e, 0), 0.5, 0.35, -0.1, le); e.mostra('papel', 'sugestoes', x, y + 0.12, z + 0.08, { tam: 0.5 }); G.cara(g, t < 9 ? 'desconfiado' : 'susto', le); G.encara(g, j(t, 9.4, 10.8, 0.12)); if (t > 10.8) { em(e, g, 0, 0.5, 0.1, 1); G.cara(g, 'bravo'); } } e.voz(2.4, tipo, 'oi', 0.7); e.voz(9.5, tipo, 'susto', 0.6); return; }
      em(e, g, 1, -0.6, 0.05, 0.9); G.cara(g, 'feliz'); if (tem) { G.mao(g, la(e, 1), 0.6, 0.15, -0.15); leva(la(e, 1), t < 5.6); const come = j(t, 3.8, 5.8, 0.12); p.boca = 0.7 * come * Math.abs(Math.sin(t * 9)); p.frente = 0.25 * come; if (e.cada(3.9, 5.7, 0.3) >= 0) e.toca('nhac', 0.5, Math.floor(t * 3) % 5); const escreve = j(t, 5.9, 7, 0.15); G.mao(g, ca(e, 1), 0.55, 0.05 * Math.sin(t * 22), -0.25, escreve); if (escreve) p.cabP = -0.3; } if (t > 7.4) { G.cara(g, 'feliz'); G.mao(g, ca(e, 1), 0.3, -0.15, -0.35); p.cabP = 0.1; if (t > 9.8) G.encara(g, 0.6); } if (!i) return; e.som(6, 'giz', 0.4); e.voz(7.6, tipo, 'feliz', 0.6); void L;
    },
  },
};

// ---------- a festa dos quatro ----------
/** Onde cada convidado fica, em palmos, em volta do meio da festa. */
export const RODA: readonly (readonly [x: number, z: number])[] = [[-1.15, 0.1], [-0.4, 0.45], [0.45, 0.45], [1.2, 0.1], [-1.5, -0.5], [1.55, -0.5]];
export const FESTA = { dura: 20 } as const;
/** `quem` são os tipos presentes. A piada de cada grupo é a mesma que o cartão da festa conta. */
export function naFesta(e: Ensaio, g: G.Gesto, i: number, quem: readonly Tipo[], churrasco: boolean): void {
  const { t } = e, { p } = g, L = e.lado, [x, z] = RODA[i % RODA.length], eu = quem[i], tem = (x: Tipo): boolean => quem.slice(0, 4).includes(x), iguais = quem.length >= 4 && quem.slice(0, 4).every((q) => q === quem[0]), dorminhoco = tem('urso') && !iguais, chega = entre(t, 0, 1);
  if (!i) { // os enfeites, uma vez só
    e.poe('bandeirolas', 0, 2.75, -0.5, { tam: 1.35 }); if (churrasco) e.poe('churrasqueira', 0, 0, -0.15, { tam: 1.25 }); else if (!(tem('massinha') && dorminhoco)) e.poe('mesa', 0, 0, -0.25, { tam: 0.85 });
    if (churrasco && !dorminhoco) for (let k = 0; k < 3; k++) e.poe('espeto', 0.1 * (k - 1), 0.86 + 0.02 * Math.sin(t * 5 + k), -0.25 + 0.14 * k, { tam: 0.8, giro: 0.2 * k });
    if (churrasco && !dorminhoco && e.cada(0.5, 19, 0.5) >= 0) e.sopro('vapor', 0, 1, -0.1); if (e.cada(0.6, 19.4, 2) >= 0) e.toca('festinha', 0.5); if (churrasco && e.cada(1.2, 19, 2.6) >= 0) e.toca('chiaDeGrelha', 0.4); if (e.cada(0.4, 19, 0.3) >= 0) e.sopro('folha', 3 * e.acaso(Math.floor(t * 7)) - 1.5, 2.7, 0.2, [0, -0.7, 0.2], 0.7, ['#ffc629', '#e3202c', '#2f7de1', '#43b649'][Math.floor(t * 4) % 4]);
  }
  e.anda(g, i, x * L, z, -0.35 * x * L); G.cara(g, 'feliz');
  if (iguais && eu === 'urso') { roncando(e, g, i, 0.5 + 0.3 * i, 19, 0.2); return; } // quatro ursos: ninguém percebeu
  if (iguais && eu === 'boneca') { G.cara(g, 'orgulho'); p.y = -9 * (1 - chega); G.mao(g, 0, 0.1, -0.5, 0.4); G.mao(g, 1, 0.3, 0.6, 0.2); p.cabY = 0.6 * Math.sin(t * 0.8 + i * 2); return; }
  if (iguais && eu === 'articulado') { G.mao(g, i % 2 ? 0 : 1, 0.6, 0.7, 0); naMao(e, g, i, i % 2 ? 0 : 1, 'xicara', 0, 0.05, 0.05); G.cara(g, 'orgulho'); return; }
  if (eu === 'urso') { if (churrasco) { e.anda(g, i, 0, 0.1, 0.1, 0.68); p.tombaZ = 1.35; } roncando(e, g, i, 1, 19, 0.35); return; } // dorme na grelha desligada
  if (eu === 'robo' && tem('boneca') && !iguais) { const k = Math.floor(t / 2.4) % 3, u = (t % 2.4) / 2.4; e.anda(g, i, misturar(-0.8, 0.9, k / 2) * L, 0.95, 2.9); p.abaixa = 0.3 * j(u, 0.2, 0.8, 0.15); G.maos(g, 0.8, -0.2, 0.3, j(u, 0.15, 0.85, 0.1)); G.cara(g, 'desconfiado'); e.poe('regua', misturar(-0.8, 0.9, k / 2) * L, 0.05, 0.6, { giro: Math.PI / 2, tam: 1.2 }); if (e.cada(0.4, 19, 2.4) >= 0) e.toca('bipMomento', 0.3, k * 3); return; }
  if (eu === 'massinha' && dorminhoco) { e.anda(g, i, 0, 0.35, 0); p.alto = 0.62; p.largo = 1.45; const [a, b, c] = e.ponto(g, i, 0, 1.12); e.poe('prato', a, 0.82, c, { tam: 1 }); if (e.elenco.length) e.poe('comida', a, 0.86, c); void b; G.cara(g, 'gargalha', j(t % 5, 2, 3.4, 0.15)); if (e.cada(2, 19, 5) >= 0) e.b.voz('massinha', 'feliz', 0.5); return; }
  if (eu === 'dinossauro' && churrasco && t > 8) { const u = (t - 8) % 12, sopra = j(u, 1, 2.2, 0.12), vexame = j(u, 2.4, 5, 0.2); e.anda(g, i, x * 0.7 * L, z, -1.2 * Math.sign(x) * L); p.boca = sopra; p.frente = -0.2 * j(u, 0.2, 1, 0.2) + 0.4 * sopra; G.cara(g, 'esforco', sopra); G.cara(g, 'susto', vexame); G.encara(g, vexame); if (e.em(9.1)) { e.toca('vento', 0.8); e.toca('apaga', 0.6); e.poeira(0, 0.9, -0.1, 0.4, 10, 'vapor'); } if (e.em(10.6)) e.b.voz('dinossauro', 'triste', 0.6); if (u < 5) return; }
  if ((eu === 'boneca' || eu === 'articulado') && tem('robo')) { const q = Math.floor(t / 1.6 + i) % 4; G.cara(g, 'orgulho'); G.mao(g, 0, 0.2, [0.9, -0.5, 0.4, 0.8][q], 0.35); G.mao(g, 1, 0.3, [-0.5, 0.7, 0.9, -0.3][q], 0.4); p.rola = [0.12, -0.14, 0.05, 0.1][q]; if (e.cada(1 + i, 19, 3.2) >= 0) e.toca('flash', 0.3); return; }
  dancar(e, g, i, x * L, z, t + 0.13 * i); if (e.cada(2 + i, 19, 4.5) >= 0) e.b.voz(eu, 'feliz', 0.45); if (e.cada(1.5 + 0.4 * i, 19, 2.2) >= 0) estala(e, g, i, 'nota', 0.4);
}

// ---------- a passeata ----------
/** Como cada um protesta, andando. `d` é a distância percorrida, em palmos; `parado`, quando a fila trombou no articulado. */
export function protesta(e: Ensaio, g: G.Gesto, tipo: Tipo, d: number, t: number, parado: number): void {
  const { p } = g, s = Math.sin(t * 6); G.cara(g, 'bravo'); passos(g, tipo, d);
  const placa = (figura: 'imposto' | 'greve' | 'proibido', rz = 0): void => { const [x, y, z] = e.mao(g, 0, 1); e.mostra('placa', figura, x, y + 0.34, z, { tam: 0.62, giro: p.giro, rz: rz + 0.12 * s }); };
  if (tipo === 'carrinho') { G.mao(g, 0, 0.6, 0.5, 0); const [x, y, z] = e.mao(g, 0, 0); e.poe('megafone', x, y, z, { giro: p.giro - Math.PI / 2, tam: 1.2 }); G.cara(g, 'furioso'); p.boca = 0.5 * Math.abs(Math.sin(t * 8)); p.roda = d * 4; if (e.cada(0.5, 1e6, 1.6) >= 0) e.toca('buzina', 0.45, Math.round(t) % 3 ? 0 : 4); }
  else if (tipo === 'urso') { const [x, , z] = e.ponto(g, 0, 0, 0); p.y += 0.62 + 0.05 * Math.sin(t * 7); p.tombaZ = -1.4; e.poe('tabua', x, 0.62 + 0.05 * Math.sin(t * 7), z, { giro: p.giro + Math.PI / 2, tam: 1 }); dorme(e, g, 0); placa('greve'); if (e.cada(1, 1e6, 2) >= 0) e.toca('ronco', 0.3); }
  else if (tipo === 'mecanico') { G.mao(g, 1, 0.5, 0.35, -0.2); G.mao(g, 0, 0.55, 0.45 + 0.15 * Math.abs(s), -0.2); G.cara(g, 'feliz'); const [x, y, z] = e.mao(g, 0, 1); e.mostra('placa', 'imposto', x, y + 0.34, z, { tam: 0.62, giro: p.giro, rz: 0.7 * Math.sin(t * 0.8) }); if (e.cada(0.4, 1e6, 0.5) >= 0) e.toca('clique', 0.4, Math.round(t * 2) % 5); }
  else if (tipo === 'articulado' && parado) { G.mao(g, 0, 0.4, 0.95, 0.2); G.mao(g, 1, 0.1, -0.5, 0.45); G.cara(g, 'orgulho'); p.p1x = p.p2x = 0; p.p1y = 0.1; }
  else { G.mao(g, 1, 0.2, 0.75 + 0.12 * s, 0.1); G.mao(g, 0, 0.3, 0.3 + 0.3 * s, 0.2); p.boca = 0.4 * Math.abs(Math.sin(t * 7 + d)); placa(tipo === 'robo' || tipo === 'boneca' ? 'imposto' : tipo === 'dinossauro' ? 'proibido' : 'greve'); if (parado) { p.frente = 0.35 * Math.exp(-parado * 3); G.cara(g, 'susto', Math.max(0, 1 - parado * 0.5)); } }
}

// ---------- mandado embora ----------
export const ADEUS = { discurso: 6.2, volta: 2.6, busca: 2.4 } as const;
/** O que cada um esqueceu e volta para buscar. */
export const ESQUECEU: Record<Tipo, Parameters<Ensaio['poe']>[0]> = { robo: 'potinho', urso: 'travesseiro', palhaco: 'nariz', soldado: 'pato', mecanico: 'parede', boneca: 'salto', carrinho: 'trofeu', articulado: 'espelho', massinha: 'vaso', dinossauro: 'xicara' };
/** De trouxinha no ombro: discursa, anda e discursa outra vez. */
export function despede(e: Ensaio, g: G.Gesto, tipo: Tipo, fase: 'discurso' | 'anda' | 'volta', t: number, d: number): void {
  const { p } = g; if (fase === 'discurso') { const a = j(t, 0.4, 2.6, 0.2), b = j(t, 2.8, 4.6, 0.2), c = j(t, 4.8, 6.2, 0.15); G.cara(g, 'triste'); G.mao(g, 0, 0.5, 0.75, 0.3, a); p.boca = 0.5 * (a + b) * Math.abs(Math.sin(t * 8)); G.mao(g, 0, 0.35, 0.15, -0.4, b); p.cabP = 0.25 * a - 0.15 * b; G.encara(g, a); G.mao(g, 0, 0.1, 0.55, -0.3, c); p.cabY = -0.5 * c; G.cara(g, 'orgulho', c); if (tipo === 'urso') { G.cara(g, 'sono'); p.rola = 0.1 * Math.sin(t * 2); } if (e.cada(2.8, 4.6, 0.5) >= 0) estala(e, g, 0, 'gota', 0.1); }
  else { passos(g, tipo, d); if (fase === 'anda') { p.cabP = 0.25; G.cara(g, 'orgulho'); } else { G.cara(g, 'sonso'); p.abaixa = 0.15; } if (tipo === 'urso') { G.cara(g, 'dorme'); p.bolha = 0.7; } }
  G.mao(g, 1, -0.1, 0.35, 0.05); const [x, y, z] = e.mao(g, 0, 1); e.poe('trouxa', x, y + 0.05, z, { giro: p.giro, rz: 0.08 * Math.sin(t * 5), tam: 1.1 });
}
/** O desafeto na janela: comemora sem barulho, e disfarça quando olham. */
export function comemoraNaJanela(e: Ensaio, g: G.Gesto, t: number): void { const { p } = g, disfarca = j(t % 5, 3.4, 4.8, 0.12); G.cara(g, 'gargalha'); p.y = 0.2 * Math.abs(Math.sin(t * 7)) * (1 - disfarca); G.maos(g, 0, 0.9, 0.3, 1 - disfarca); if (disfarca) { G.cara(g, 'sonso', disfarca); p.cabY = 0.6; G.maos(g, 0.05, -0.6, -0.4, disfarca); } if (e.cada(0.4, 1e6, 0.6) >= 0 && !disfarca) e.sopro('folha', 0, 1.8, 0.2, [0, 0.8, 0.4], 0.8, ['#ffc629', '#e3202c', '#43b649'][Math.floor(t * 2) % 3]); }
