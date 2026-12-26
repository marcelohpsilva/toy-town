// O que cada brinquedo novo faz na porta de casa quando acha que ninguém está olhando. Cada volta é uma piada curta: prepara, espera e cai.
import * as G from '../../bonecos/gesto';
import type { TipoNovo } from '../../bonecos/novos/partes';
import { TAU, janela, limitar, misturar, pulso, suave, trilha } from '../../nucleo/matematica';

/** Quanto dura a volta de cada um, em segundos. */
export const VOLTA: Record<TipoNovo, number> = { soldado: 11, mecanico: 10, boneca: 9.6, carrinho: 9, articulado: 12, massinha: 10, dinossauro: 11 };

export function jeito(t: TipoNovo, g: G.Gesto, tempo: number): void {
  const c = tempo % VOLTA[t], { p } = g, resp = 0.5 + 0.5 * Math.sin(tempo * 2.3);
  switch (t) {
    // sentido, patrulha com a mão na viseira, continência para ninguém. A base balança e ele finge que não foi nada
    case 'soldado': {
      p.amassa = 1 + 0.008 * resp; const vigia = janela(c, 1.4, 4.6, 0.2), presta = janela(c, 5.4, 6.7, 0.1), bamba = janela(c, 7.2, 8.6, 0.25);
      G.mao(g, 0, 0.3, 0.52, -0.1, vigia); G.mao(g, 0, 0.2, 0.62, 0.14, presta);
      p.cabY = 0.75 * trilha(c, 1.6, 0, 2.1, 1, 3, 1, 3.5, -1, 4.4, -1, 4.7, 0); p.frente = 0.1 * vigia; G.cara(g, 'desconfiado', vigia); G.cara(g, 'orgulho', presta);
      p.tombaZ = 0.16 * bamba * Math.sin((c - 7.2) * 9); G.cara(g, 'susto', bamba); for (const i of [0, 1] as const) G.mao(g, i, 0, 0.2 + 0.2 * Math.sin(c * 20 + i * 3), 0.7, bamba);
      G.cara(g, 'sonso', janela(c, 8.9, 10.4, 0.15)); break;
    }
    // coça o boné, mede o vazio com a mão e aprova o próprio trabalho
    case 'mecanico': {
      const coca = janela(c, 0.8, 2.6, 0.2), mede = janela(c, 3.4, 6, 0.25), aprova = janela(c, 6.8, 9, 0.2);
      G.mao(g, 1, 0.1, 0.95 + 0.04 * Math.sin(c * 24), -0.1, coca); p.cabT = 0.16 * coca; G.cara(g, 'desconfiado', Math.max(coca, mede));
      G.mao(g, 0, 0.85, 0.05 + 0.3 * trilha(c, 3.7, 0, 4.2, 1, 4.6, 0, 5.1, 1, 5.5, 0.4), -0.1, mede); p.frente = 0.08 * mede; p.cabY = 0.2 * mede * Math.sin(c * 3);
      G.naCintura(g, aprova); p.cabP = 0.16 * aprova * Math.abs(Math.sin((c - 6.8) * 3.4)); G.cara(g, 'orgulho', aprova); break;
    }
    // três poses para fotógrafos que não existem. Na última, segura mais do que devia
    case 'boneca': {
      const q = c < 2.6 ? 0 : c < 5 ? 1 : 2, u = c - [0, 2.6, 5][q], k = suave(u / 0.22) * (1 - suave((c - 8.7) / 0.6)), estala = pulso(u, 0.24, 0.07);
      p.gira = [0.5, -0.55, 0.1][q] * k; p.rola = [0.14, -0.16, 0.08][q] * k; p.cabY = [-0.45, 0.5, 0][q] * k; p.cabP = [0.1, 0.16, 0.24][q] * k; p.cabT = [0.12, -0.14, 0.2][q] * k; p.p1r = q === 0 ? 0.3 * k : 0; p.amassa = 1 + 0.03 * estala;
      if (q === 0) { G.mao(g, 0, 0.1, -0.45, 0.35, k); G.mao(g, 1, 0, 0.75, 0.35, k); } else if (q === 1) { G.mao(g, 1, 0.1, -0.45, 0.35, k); G.mao(g, 0, 0.25, 0.42, -0.1, k); } else { G.maos(g, -0.05, 0.62, 0.35, k); }
      G.cara(g, q === 2 && c > 7.2 ? 'desconfiado' : q === 1 ? 'sonso' : 'orgulho', k); break;
    }
    // acelera parado, avança um palmo, freia e olha em volta para ver se alguém viu
    case 'carrinho': {
      const gira = janela(c, 0.6, 2.4, 0.15), sai = suave((c - 2.4) / 0.22) * (1 - suave((c - 6.2) / 1.6)), freia = c > 2.62 ? Math.exp(-(c - 2.62) * 5) * Math.cos((c - 2.62) * 20) : 0;
      p.treme = gira * 1.2; p.roda = 26 * Math.min(c, 2.4) * gira + 3 * sai; p.x = 0.55 * sai; p.frente = 0.07 * gira - 0.18 * freia; p.palpE = p.palpD = 1; G.cara(g, 'bravo', gira * 0.8);
      const olha = janela(c, 3.6, 5.8, 0.15); p.olhoX = trilha(c, 3.6, 0, 3.8, 1, 4.5, 1, 4.7, -1, 5.5, -1, 5.8, 0) * olha; G.cara(g, 'sonso', olha); p.olhoX = trilha(c, 3.6, 0, 3.8, 1, 4.5, 1, 4.7, -1, 5.5, -1, 5.8, 0); G.maos(g, 0.1, 0.65, 0.4, janela(c, 6.6, 8.2, 0.15)); G.cara(g, 'feliz', janela(c, 6.6, 8.4, 0.15)); break;
    }
    // acha a pose perfeita, trava nela e só os olhos pedem ajuda
    case 'articulado': {
      const pose = suave((c - 0.6) / 0.3) * (1 - suave((c - 9.6) / 0.12)), preso = janela(c, 3, 9.5, 0.1), forca = janela(c, 6.4, 9.5, 0.2);
      p.gira = 0.35 * pose; G.mao(g, 0, 0.45, 0.88, 0.1, pose); G.mao(g, 1, 0.08, -0.52, 0.34, pose); p.p1x = 0.22 * pose; p.p1y = 0.0; p.frente = 0.06 * pose; p.cabP = 0.14 * pose; p.cabY = 0.3 * pose;
      G.cara(g, 'orgulho', pose * (1 - preso)); if (preso > 0.1) { G.cara(g, c > 6.4 ? 'esforco' : 'susto', c > 6.4 ? 0.0 : 0.7); p.olhoX = Math.sin((c - 3) * 2.4); p.palpE = p.palpD = 1.1; p.riso = -0.2; } p.treme = 0.8 * forca;
      const solta = c > 9.6 ? Math.exp(-(c - 9.6) * 3.4) : 0; p.gira += 0.5 * solta * Math.sin((c - 9.6) * 17); for (const i of [0, 1] as const) G.mao(g, i, 0.5 * Math.sin(c * 21 + i * 3), 0.2, 0.8, solta); G.cara(g, 'susto', solta); break;
    }
    // tenta ser alta. Consegue por um segundo
    case 'massinha': {
      const w = 0.03 * Math.sin(tempo * 3.4); p.amassa = 1 + w; p.rola = 0.04 * Math.sin(tempo * 1.7);
      const sobe = suave((c - 1.5) / 2.2) * (c < 5.2 ? 1 : 0), cai = c > 5.2 ? Math.exp(-(c - 5.2) * 2.6) * Math.cos((c - 5.2) * 13) : 0;
      p.alto = 1 + 0.62 * sobe - 0.42 * cai; p.largo = 1 - 0.24 * sobe + 0.34 * cai; p.treme = 0.7 * janela(c, 3.9, 5.2, 0.2); G.maos(g, 0.05, 0.9, 0.12, sobe); G.cara(g, 'esforco', sobe * (c < 3.8 ? 1 : 0)); G.cara(g, 'orgulho', janela(c, 3.9, 5.2, 0.15)); G.cara(g, 'susto', janela(c, 5.2, 6.2, 0.1)); G.cara(g, 'sonso', janela(c, 6.6, 8.6, 0.2)); break;
    }
    // vira, o rabo bate em alguma coisa, pede desculpa para a coisa
    case 'dinossauro': {
      const vira = suave((c - 1.2) / 0.5) * (1 - suave((c - 3.4) / 0.8)), desculpa = janela(c, 4.6, 7.6, 0.25), nota = janela(c, 2.2, 4.2, 0.12);
      p.amassa = 1 + 0.012 * resp; p.gira = 0.55 * vira; p.rabo = -1.1 * vira + 0.2 * Math.sin(tempo * 1.4); p.cabY = -0.9 * nota; G.cara(g, 'susto', nota); G.cara(g, 'triste', desculpa); p.frente = 0.22 * desculpa * Math.abs(Math.sin((c - 4.6) * 2.1)); p.cabP = -0.25 * desculpa * Math.abs(Math.sin((c - 4.6) * 2.1)); G.maos(g, 0.7, 0.1 + 0.12 * Math.sin(c * 9), -0.35, desculpa); G.cara(g, 'feliz', janela(c, 8, 10, 0.3)); break;
    }
  }
}
/** Mistura usada por quem conversa: um fala com as mãos, o outro concorda com a cabeça. */
export function proseia(g: G.Gesto, fala: boolean, c: number): void {
  G.encara(g, 1, true);
  if (fala) { G.cara(g, 'feliz', 0.8); G.mao(g, 0, 0.6, 0.1 + 0.25 * Math.sin(c * 8), 0.2); g.p.frente += 0.06; g.p.amassa *= 1 + 0.02 * Math.sin(c * 11); } else { g.p.cabP += 0.12 * Math.abs(Math.sin(c * 2.6)); g.p.cabT += 0.08 * Math.sin(c * 1.9); }
}
export { TAU, limitar, misturar };
