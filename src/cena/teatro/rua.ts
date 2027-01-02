// O que acontece na calçada: vinte pirraças, a careta de quem acabou de virar vizinho, o bate-boca, a nuvem de briga e as cenas dos amigos.
// Quem apronta (0) começa à direita do palco e a vítima (1) à esquerda. Com `e.lado` igual a -1, tudo se passa espelhado. Ninguém se machuca, e a graça mora na pausa.
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, limitar, misturar, pulso, suave, trilha } from '../../nucleo/matematica';
import type { NomeDaFigura } from '../../nucleo/figuras';
import type { Tipo } from '../../regras/conteudo';
import { dancar, gargalhar, passos, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { CenaDeCasa } from './index';

/** Onde cada um começa, em palmos. */
export const MARCA = { de: 1.25, em: -0.85 } as const;
const D = 0.95;
/** Põe o boneco num lugar, de lado para o outro. `vira` 1 encara o vizinho, 0 olha para o jogador, -1 dá as costas ao vizinho. */
export const em = (e: Ensaio, g: G.Gesto, i: number, x: number, z = 0, vira = 1, y = 0): void => e.anda(g, i, x * e.lado, z, vira * (i ? D : -D) * e.lado, y);
/** Vai de `a` a `b` entre dois instantes, com os passos dele. Fora disso fica parado na ponta em que estiver. */
export function vai(e: Ensaio, g: G.Gesto, i: number, a: number, b: number, t0: number, t1: number, z = 0, vira = 1): number {
  const u = entre(e.t, t0, t1), x = misturar(a, b, u), indo = u > 0 && u < 1;
  if (indo) { e.anda(g, i, x * e.lado, z, 1.3 * Math.sign(b - a) * e.lado); passos(g, e.elenco[i].tipo, Math.abs(b - a) * u); } else em(e, g, i, x, z, vira);
  return x;
}
/** A mão do lado do vizinho, e a outra. */
export const la = (e: Ensaio, i: number): 0 | 1 => ((e.lado > 0) === (i === 0) ? 0 : 1), ca = (e: Ensaio, i: number): 0 | 1 => (la(e, i) ? 0 : 1);
/** Um objeto na mão de alguém. */
export const naMao = (e: Ensaio, g: G.Gesto, i: number, h: 0 | 1, n: Parameters<Ensaio['poe']>[0], dx = 0, dy = 0, dz = 0.05, l: Parameters<Ensaio['poe']>[4] = {}): void => { const [x, y, z] = e.mao(g, i, h); e.poe(n, x + dx * e.lado, y + dy, z + dz, l); };
export const dorme = (e: Ensaio, g: G.Gesto, _i?: number): void => { const { p } = g; G.cara(g, 'dorme'); p.cabT = 0.24; p.cabP = -0.3; p.bolha = 0.5 + 0.5 * Math.sin(e.t * 1.9); p.amassa = 1 + 0.03 * Math.sin(e.t * 1.9); p.rola = 0.06 * Math.sin(e.t * 0.95); };
/** Hunf: queixo para cima e braços cruzados. */
export const hunf = (g: G.Gesto, k: number): void => { G.cruza(g, k); G.cara(g, 'bravo', k); g.p.cabP = misturar(g.p.cabP, 0.3, k); };
export const estala = (e: Ensaio, g: G.Gesto, i: number, tipo: 'nota' | 'gota' | 'estrela' | 'vapor' | 'poeira', dy = 0.5): void => { const [x, y, z] = e.cabeca(g, i); e.sopro(tipo, x, y + dy, z); };

export type Pirraca = CenaDeCasa;
/** As pirraças, por quem apronta e contra quem. */
export const PIRRACAS: Partial<Record<Tipo, Partial<Record<Tipo, Pirraca>>>> = {
  // ---------- ROBÔ ----------
  robo: {
    urso: { // cola o gráfico de soneca, etiqueta "sem uso" e tenta rebocar. O urso não acorda: abraça o reboque
      dura: 11.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, puxa = j(t, 5.6, 8.4, 0.3), preso = j(t, 8.5, 10.6, 0.25), forca = puxa * (0.6 + 0.4 * Math.sin(t * 13));
        if (i) { em(e, g, 1, MARCA.em + 0.16 * puxa, 0, 0.35 + 0.65 * preso); dorme(e, g, 1); p.rola = L * (-0.2 * puxa); G.mao(g, la(e, 1), 0.7, 0.2, 0.05, puxa); G.maos(g, 0.75, 0.1, -0.15, preso); if (e.cada(0.2, 11, 2.6) >= 0) e.toca('ronco', 0.5);
          if (t > 2.3) { const [x, y, z] = e.ponto(g, 1, 0.5, 0.72); e.mostra('papel', 'grafico', x, y, z + 0.06, { tam: 0.62, rz: 0.08 }); } if (t > 4.1) { const [x, y, z] = e.cabeca(g, 1); e.mostra('placa', 'lixo', x - 0.28 * L, y - 0.05, z + 0.14, { tam: 0.4, rz: -0.25 * L }); } return; }
        const perto = -0.08; vai(e, g, 0, MARCA.de, perto, 0.4, 1.7, 0.12);
        if (t < 1.7) G.cara(g, 'orgulho');
        const cola = j(t, 1.7, 2.6, 0.18) + j(t, 3.6, 4.5, 0.18); G.mao(g, la(e, 0), 0.85, 0.05 + 0.4 * j(t, 3.4, 4.6, 0.2), 0, cola); G.cara(g, 'orgulho', cola); p.cabP = -0.15 * cola;
        if (t < 2.3 && t > 0.3) { const [x, y, z] = e.mao(g, 0, la(e, 0)); e.mostra('papel', 'grafico', x, y + 0.2, z + 0.1, { tam: 0.62 }); }
        // a pausa: confere o serviço, e só então puxa
        const pensa = j(t, 4.6, 5.6, 0.15); G.mao(g, ca(e, 0), 0.45, 0.32, -0.35, pensa); G.cara(g, 'desconfiado', pensa); p.cabT = 0.12 * pensa;
        G.maos(g, 0.8, -0.05, -0.05, puxa); p.frente = -0.28 * puxa - 0.08 * forca; G.cara(g, 'esforco', puxa); p.calor = 0.9 * puxa; p.treme = 0.4 * forca; if (e.cada(5.9, 8.3, 0.35) >= 0) { estala(e, g, 0, 'vapor', 0.6); e.toca('servo', 0.4, Math.round(t * 2) - 12); }
        // agora é ele quem não sai do lugar
        if (preso > 0) { em(e, g, 0, perto - 0.24 * preso, 0.1, 0.2); G.cara(g, 'susto', preso); G.maos(g, 0.1, 0.8, 0.6 + 0.1 * Math.sin(t * 20), preso); p.amassa = 1 - 0.12 * preso; p.antena = preso; G.encara(g, preso * j(t, 9.4, 10.6, 0.1)); }
        if (t > 10.5) { vai(e, g, 0, perto - 0.24, 1.1, 10.6, 11.4, 0.12, -1); G.cara(g, 'bravo'); }
        e.som(1.75, 'rasga', 0.5); e.som(2.3, 'papelao', 0.5); e.som(4.1, 'rasga', 0.7); e.voz(4.7, 'robo', 'fala', 0.7); e.som(8.5, 'fumf', 0.8); e.voz(8.7, 'robo', 'susto'); e.voz(10.7, 'robo', 'bravo', 0.8);
      },
    },
    massinha: { // dois cones e uma placa de zona pegajosa. Ela acha que é festa e veste o cone
      dura: 9.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, veste = entre(t, 4.4, 4.9), z = 0.55;
        if (i) { em(e, g, 1, MARCA.em, 0, 0.5 - 0.5 * veste); const olha = j(t, 2.6, 4.2, 0.2); p.cabP = -0.3 * olha; G.cara(g, 'desconfiado', olha); G.mao(g, la(e, 1), 0.6, -0.2 + 1.1 * veste, 0.1, j(t, 4, 5.2, 0.2)); if (t > 4.9) { dancar(e, g, 1, MARCA.em * L, 0, t - 4.9); G.cara(g, 'gargalha'); const [x, y, q] = e.cabeca(g, 1); e.poe('cone', x, y + 0.28 * p.alto, q - 0.1, { tam: 0.8, rz: 0.14 * Math.sin(t * 6) }); } if (e.cada(5, 9, 0.7) >= 0) estala(e, g, 1, 'nota'); return; }
        vai(e, g, 0, MARCA.de, 0.6, 0.2, 1.1, 0.2); const poe = j(t, 1.1, 2.7, 0.15); G.maos(g, 0.7, -0.5, 0, poe); p.frente = 0.35 * poe * Math.abs(Math.sin((t - 1.1) * 4)); G.cara(g, 'orgulho', 1 - veste);
        if (t > 1.5) e.poe('cone', (MARCA.em + 0.7) * L, 0, z + 0.2, { tam: 0.95 }); if (t > 2 && t < 4.4) e.poe('cone', (MARCA.em - 0.72) * L, 0, z + 0.2, { tam: 0.95 }); if (t >= 4.4 && t < 4.9) e.voa('cone', veste, [(MARCA.em - 0.5) * L, 0, z], [MARCA.em * L, 1.5, 0], 0.7, { tam: 0.8 }, 1);
        if (t > 2.6) e.mostra('placa', 'gosma', (MARCA.em + 0.05) * L, 0.42 * suave(entre(t, 2.6, 2.8)), z + 0.12, { tam: 0.66 });
        // ele procura no manual, e não está lá
        const choque = j(t, 5.3, 7.2, 0.12), foge = t > 7.6; G.cara(g, 'susto', choque); p.antena = 0.8 * choque; if (choque > 0.5) G.encara(g, j(t, 6.2, 7.2, 0.1)); G.maos(g, 0.05, 0.4, 0.55, choque);
        if (foge) { vai(e, g, 0, 0.6, 1.4, 7.7, 8.9, 0.2, -1); G.cara(g, 'bravo'); } else if (t > 7.2) G.cara(g, 'bravo');
        e.som(1.5, 'plop', 0.6); e.som(2, 'plop', 0.6, 2); e.som(2.6, 'toco', 0.7); e.voz(2.8, 'robo', 'feliz', 0.7); e.voz(4.5, 'massinha', 'feliz'); e.voz(5.4, 'robo', 'susto'); e.voz(7.6, 'robo', 'bravo', 0.8); if (e.cada(4.9, 9, 4) >= 0) e.toca('festinha', 0.35);
      },
    },
  },
  // ---------- URSO ----------
  urso: {
    palhaco: { // travesseiro dentro da caixa. O susto sai mudo: pof
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, tenta = t > 5.2, sobe = j(t, 6.6, 9.6, 0.5);
        if (i) {
          em(e, g, 1, MARCA.em, 0, 0.1); p.fecha = trilha(t, 0, 0, 0.5, 1, 5.2, 1, 5.35, 0); p.mola = tenta ? 0.1 * sobe : 0; const pof = j(t, 5.35, 6.5, 0.08);
          p.amassa = 1 - 0.3 * pof; G.cara(g, 'susto', pof); G.cara(g, 'triste', sobe); p.cabP = -0.3 * pof + 0.1 * sobe; G.maos(g, 0.1, -0.5, 0.35, sobe); if (sobe > 0.4) G.encara(g, 1);
          if (tenta) { const [x, y, z] = e.cabeca(g, 1); e.poe('travesseiro', x, y + 0.3 - 0.16 * pof, z - 0.1, { tam: 0.8, rz: 0.15 * Math.sin(t * 2), ty: 1 - 0.3 * pof }); }
          if (e.cada(5.3, 6.4, 0.12) >= 0) e.sopro('algodao', MARCA.em * L, 1, 0.2, [Math.sin(t * 40) * 0.7, 1, 0.4], 1.1);
          e.som(5.3, 'fumf', 1, -3); e.voz(6.8, 'palhaco', 'triste'); e.voz(8.6, 'palhaco', 'fala', 0.6); return;
        }
        // vem de olhos fechados: ele só queria um lugar fofo para guardar o travesseiro
        vai(e, g, 0, MARCA.de, 0.12, 0.3, 2.3, 0.15); G.cara(g, 'sonso', 1); const poe = j(t, 2.4, 3.5, 0.25); G.maos(g, 0.75, 0.15 - 0.5 * suave(entre(t, 2.8, 3.3)), -0.1, t < 3.4 ? 1 : 0); p.frente = 0.35 * poe;
        if (t < 3.3) { const [x, y, z] = e.mao(g, 0, la(e, 0)); e.poe('travesseiro', x - 0.1 * L, y + 0.05, z + 0.02, { tam: 0.8, rz: 0.2 }); }
        const recua = t > 3.6; if (recua) vai(e, g, 0, 0.12, 0.95, 3.6, 4.5, 0.15); const espera = j(t, 4.4, 5.4, 0.15); G.cara(g, 'sonso', espera); G.mao(g, la(e, 0), 0.5, 0.55, -0.4, espera);
        const ri = j(t, 5.7, 7.6, 0.2); G.cara(g, 'feliz', ri); p.frente += 0.06 * ri * Math.sin(t * 15); p.barriga = 0.2 * ri; if (t > 7.6) { dorme(e, g, 0); p.cabT = 0.3; }
        e.som(3.2, 'travesseiro', 0.6); e.voz(5.9, 'urso', 'feliz', 0.8); e.som(8.2, 'ronco', 0.5);
      },
    },
    carrinho: { // dorme bem no meio da rua. O carrinho buzina, dá ré, desvia. O urso rola junto
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, tomba = suave(entre(t, 1.5, 2.1)), z = trilha(t, 4.6, 0.3, 5.1, 0.75, 6.8, 0.75, 7.3, -0.15);
        if (i) { const buz = j(t, 2.7, 3.9, 0.12), z2 = trilha(t, 4.3, 0.2, 4.9, 0.7, 6.4, 0.7, 7.1, -0.2), av = 0.4 * j(t, 4.9, 5.7, 0.2) + 0.4 * j(t, 7, 7.8, 0.2); em(e, g, 1, MARCA.em - 0.5 + av, z2, 1); p.roda = 9 * av + t * 9 * j(t, 3.9, 4.6, 0.2); G.cara(g, 'bravo'); p.treme = 0.5 * buz; p.frente = 0.1 * av; const desiste = j(t, 8.2, 11, 0.3); G.cara(g, 'triste', desiste); p.amassa = 1 - 0.14 * desiste; p.cabP = -0.25 * desiste; if (desiste > 0.5) G.encara(g, j(t, 9.2, 10.6, 0.15));
          e.som(2.75, 'buzina', 0.9); e.som(3.3, 'buzina', 0.9, 3); e.voz(3.95, 'carrinho', 'bravo'); e.som(5, 'rosca', 0.6); e.som(7.1, 'rosca', 0.6, 2); e.voz(8.3, 'carrinho', 'triste'); if (e.cada(3.9, 7.8, 0.3) >= 0) e.sopro('poeira', (MARCA.em - 1.2) * L, 0.1, z2); return; }
        // ele se deita como quem se deita na própria cama, porque para ele é
        if (t < 1.5) { vai(e, g, 0, MARCA.de, -0.12, 0.1, 1.2, 0.3); G.cara(g, 'sono'); G.mao(g, 0, 0.4, 0.4, -0.3, j(t, 0.9, 1.5, 0.15)); p.boca = 0.6 * j(t, 0.9, 1.5, 0.15); } else { em(e, g, 0, -0.12, z, 0, 0.3 * tomba); dorme(e, g, 0); p.tombaZ = -1.45 * tomba * L; if (Math.abs(z - 0.3) > 0.01 && (j(t, 4.6, 5.1, 0.05) || j(t, 6.8, 7.3, 0.05))) p.y += 0.1; }
        e.som(0.95, 'urBocejo', 0.7); e.som(2.05, 'fumf', 0.8); if (e.cada(2.4, 11, 2.4) >= 0) e.toca('ronco', 0.6);
      },
    },
  },
  // ---------- PALHAÇO ----------
  palhaco: {
    robo: { // nariz vermelho no robô. Ele analisa, aperta e apita. Aperta de novo, só para ter certeza
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, tem = t > 2.5, aperta = [4.9, 6.2, 6.6, 7].reduce((s, a) => s + j(t, a, a + 0.24, 0.06), 0);
        if (i) {
          em(e, g, 1, MARCA.em, 0, 0.35); if (t < 2.4) { G.cara(g, 'normal'); p.cabY = 0.3 * L; }
          const pasmo = j(t, 2.5, 4.7, 0.15); G.cara(g, 'desconfiado', pasmo); p.olhoX = 0; p.olhoY = -0.8 * pasmo; p.cabT = 0.16 * pasmo * Math.sin((t - 2.5) * 2.4); p.antena = 0.4 * pasmo;
          const sim = j(t, 4.7, 7.6, 0.15); G.mao(g, 0, 0.62, 0.34, -0.42, sim); G.cara(g, 'susto', j(t, 4.9, 5.9, 0.08)); G.cara(g, 'feliz', j(t, 6.2, 7.6, 0.1)); if (tem) { const [x, y, z] = e.cabeca(g, 1); e.poe('nariz', x, y - 0.16, z + 0.12, { tam: 0.55 * (1 - 0.35 * aperta), tx: 1 + 0.3 * aperta }); }
          // percebe que alguém viu
          const viu = j(t, 7.7, 11, 0.12); G.cara(g, 'furioso', viu); G.encara(g, viu); p.calor = viu; G.maos(g, 0, -0.4, 0.35, viu); if (e.cada(7.9, 10.8, 0.3) >= 0) estala(e, g, 1, 'vapor', 0.6);
          e.voz(2.7, 'robo', 'fala', 0.8); for (const [k, a] of [4.95, 6.25, 6.65, 7.05].entries()) e.som(a, 'aperto', 0.9, k * 2); e.voz(7.9, 'robo', 'bravo'); return;
        }
        vai(e, g, 0, MARCA.de, 0.05, 0.3, 1.5, 0.15); const poe = j(t, 1.7, 2.7, 0.15); p.mola = 0.35 * poe; p.frente = 0.35 * poe; G.mao(g, la(e, 0), 0.95, 0.25, 0, Math.max(poe, 1 - entre(t, 2.4, 2.5))); G.cara(g, 'sonso');
        if (t < 2.5) naMao(e, g, 0, la(e, 0), 'nariz', -0.08, 0, 0.06, { tam: 0.55 });
        if (t > 2.7) vai(e, g, 0, 0.05, 0.9, 2.7, 3.7, 0.15); const segura = j(t, 3.7, 4.9, 0.15); G.maos(g, 0.45, 0.2, -0.35, segura); p.treme = 0.4 * segura; if (t > 4.95) { gargalhar(g, t, j(t, 4.95, 11, 0.15)); p.mola = 0.2 * Math.abs(Math.sin(t * 7)); G.mao(g, 1, 0.8, 0.4, 0.2, j(t, 5.2, 9, 0.2)); }
        e.som(2.5, 'plop', 0.8); e.voz(5.1, 'palhaco', 'feliz'); e.som(8.4, 'risadinha', 0.8);
      },
    },
    soldado: { // marcha atrás imitando. O soldado vira: estátua. Na terceira, ele só finge que vira
      dura: 12, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, vira = [[2.2, 3.4], [5, 6.2], [8.4, 11.8]] as const, olha = vira.reduce((s, [a, b]) => s + j(t, a, b, 0.14), 0), para = vira.reduce((s, [a, b]) => s + j(t, a - 0.12, b, 0.1), 0), finge = j(t, 7.5, 8.05, 0.12), anda = (x: number) => x < 2.1 ? x : x < 3.4 ? 2.1 : x < 4.9 ? x - 1.3 : x < 6.2 ? 3.6 : Math.min(x, 8.3) - 2.6, d = anda(t), volta = Math.sin(d * 0.9), rumo = Math.cos(d * 0.9);
        const x = -0.9 + 0.55 * volta, dir = rumo > 0 ? 1 : -1;
        if (i) { e.anda(g, 1, x * L, 0, (misturar(1.35 * dir, -1.35 * dir, olha) + 0.9 * finge * -dir) * L); if (olha < 0.5) { passos(g, 'soldado', d * 1.5); G.cara(g, 'orgulho'); } else { G.cara(g, 'desconfiado', olha); p.cabT = 0.1; } if (t > 8.5) { G.cara(g, 'furioso'); G.mao(g, la(e, 1), 0.9, 0.3, 0, j(t, 8.9, 11.6, 0.15)); p.amassa = 1 + 0.03 * Math.sin(t * 30); }
          for (const [a] of vira) e.voz(a + 0.1, 'soldado', 'fala', 0.7); e.voz(8.7, 'soldado', 'bravo'); if (olha < 0.4 && e.cada(0.2, 8.2, 0.42) >= 0) e.toca('pezinho', 0.5); return; }
        const atras = x - 1.15 * dir, flagra = t > 8.3; e.anda(g, 0, (misturar(1.3, atras, suave(entre(t, 0, 0.8)))) * L, 0.1, 1.35 * dir * L);
        // imita com exagero: peito maior, queixo mais alto
        if (para < 0.5 || flagra) { p.y += 0.2 * Math.abs(Math.sin((t < 8.3 ? d * 1.5 : t) * 4)); G.mao(g, ca(e, 0), 0.25, 0.7, 0.12); G.mao(g, la(e, 0), 0.5 * Math.sin(t * 7.5), -0.7, 0.1); p.cabP = 0.4; G.cara(g, 'orgulho'); p.mola = 0.12; }
        if (para > 0.5 && !flagra) { G.cara(g, 'sonso'); p.cabP = 0.35; p.cabY = 0.6 * L * dir; const q = t < 4 ? 0 : 1; if (q) { G.mao(g, 0, 0.6, 0.75, 0.2); G.mao(g, 1, 0.1, -0.5, 0.5); p.rola = 0.18; } else G.maos(g, -0.2, -0.7, 0.05); if (e.cada(2.4, 3.3, 0.45) >= 0 || e.cada(5.2, 6.1, 0.45) >= 0) estala(e, g, 0, 'nota'); }
        if (flagra) { const c = j(t, 9, 9.9, 0.08); G.cara(g, 'susto', c); if (c > 0.3) { p.y = 0; p.cabP = 0; } if (t > 9.9) { G.cara(g, 'sonso'); p.y = 0; G.maos(g, 0.1, 0.35, 0.6); p.amassa = 1; G.encara(g, 1); } }
        e.som(2.5, 'assobio', 0.5); e.som(5.3, 'assobio', 0.5, 3); e.voz(9.1, 'palhaco', 'susto'); e.voz(10.2, 'palhaco', 'fala', 0.8);
      },
    },
  },
  // ---------- SOLDADO ----------
  soldado: {
    urso: { // corneta na cara do urso. A rua inteira acorda, menos ele
      dura: 10.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, sopros = [[1.9, 2.7], [3.6, 4.7], [5.8, 7.8]] as const, k = sopros.reduce((s, [a, b]) => s + j(t, a, b, 0.08), 0), n = t < 3 ? 1 : t < 5 ? 1.5 : 2.4;
        if (i) { em(e, g, 1, MARCA.em, 0, 0.3); dorme(e, g, 1); p.treme = 0.5 * k; p.rola = -0.13 * k * L * n; const vira = j(t, 8.1, 10.5, 0.35); G.mao(g, la(e, 1), 0.8, 0.15, 0, vira); G.cara(g, 'dorme'); if (vira) p.riso = 0.8; if (vira > 0.5) naMao(e, g, 1, la(e, 1), 'corneta', 0.1, 0.02, 0.05, { giro: 1.2 * L, tam: 0.7 }); if (e.cada(0.3, 10.2, 2.7) >= 0) e.toca('ronco', 0.55); return; }
        vai(e, g, 0, MARCA.de, 0.2, 0.2, 1.4, 0.1); const enche = j(t, 1.4, 1.95, 0.1) + j(t, 3, 3.6, 0.1) + j(t, 4.9, 5.8, 0.1); p.amassa = 1 + 0.1 * enche - 0.1 * k; p.frente = -0.2 * enche + 0.16 * k; G.cara(g, k > 0.3 ? 'esforco' : enche > 0.3 ? 'orgulho' : 'normal'); p.treme = 0.6 * k * (n - 1);
        if (t < 8.1) { G.mao(g, la(e, 0), 0.7, 0.38, -0.12, suave(entre(t, 1, 1.4))); const [x, y, z] = e.mao(g, 0, la(e, 0)); if (t > 0.9) e.poe('corneta', x - 0.05 * L, y + 0.03, z + 0.06, { giro: -1.4 * L, tam: 0.7 * (1 + 0.1 * k * Math.sin(t * 40)) }); if (e.cada(1.9, 7.8, 0.2) >= 0 && k > 0.4) e.sopro('nota', x - 0.5 * L, y + 0.1, z, [-L, 0.4, 0.2], n); }
        // roxo e sem ar, ele cumprimenta o adversário
        const morto = j(t, 7.9, 8.8, 0.1), rende = j(t, 8.9, 10.5, 0.2); p.abaixa = 0.4 * morto; G.cara(g, 'triste', morto); p.boca = Math.max(p.boca, 0.7 * morto); G.mao(g, ca(e, 0), 0.3, 0.7, 0.1, rende); G.cara(g, 'orgulho', rende);
        e.som(1.95, 'corneta', 0.6); e.som(3.65, 'corneta', 0.85, 2); e.som(5.85, 'corneta', 1, 4); e.som(6.8, 'corneta', 1, 6); e.voz(8, 'soldado', 'triste'); if (e.em(5.9)) e.tremer(0.8);
      },
    },
    articulado: { // multa por pose sem autorização, colada na testa. Ele acha que pediram autógrafo
      dura: 10.5, faz(e, g, i) {
        const { t } = e, { p } = g, cola = t > 3.6, assina = j(t, 5.6, 7.4, 0.2), entrega = j(t, 7.5, 9.4, 0.2);
        if (i) {
          em(e, g, 1, MARCA.em, 0, 0.2); const pose = 1 - suave(entre(t, 5, 5.4)); G.mao(g, 0, 0.3, 0.95, 0.3, pose); G.mao(g, 1, 0.05, -0.55, 0.4, pose); p.cabY = -0.35 * pose; p.cabP = 0.15 * pose; G.cara(g, 'orgulho');
          if (cola && t < 5.4) { const [x, y, z] = e.cabeca(g, 1); e.mostra('papel', 'multa', x, y + 0.13, z + 0.1, { tam: 0.5, rz: 0.1 + 0.06 * Math.sin(t * 5) }); }
          // tira da testa, lê, e o rosto se ilumina
          if (t > 5.2) { em(e, g, 1, MARCA.em, 0, 0.2 + 0.8 * entrega); G.mao(g, 1, 0.72, 0.1 + 0.05 * entrega, 0.05); const [x, y, z] = e.mao(g, 1, 1); e.mostra('papel', 'multa', x, y + 0.14, z + 0.08, { tam: 0.5, rz: -0.1 }); if (assina > 0.3) { G.mao(g, 0, 0.72, 0.08 + 0.07 * Math.sin(t * 19), -0.35 + 0.1 * Math.cos(t * 13)); G.cara(g, 'feliz'); p.cabP = -0.25; } }
          e.voz(5.1, 'articulado', 'fala', 0.7); e.voz(5.8, 'articulado', 'feliz'); if (e.cada(5.7, 7.2, 0.3) >= 0) e.toca('giz', 0.35); return;
        }
        vai(e, g, 0, MARCA.de, 0.15, 0.2, 1.5, 0.2); const escreve = j(t, 1.6, 2.9, 0.15); G.mao(g, 0, 0.6, 0, -0.3, escreve); G.mao(g, 1, 0.6, 0.05 + 0.06 * Math.sin(t * 21), -0.35, escreve); p.cabP = -0.3 * escreve; G.cara(g, 'bravo');
        if (escreve > 0.3) { const [x, y, z] = e.mao(g, 0, 0); e.mostra('papel', 'multa', x, y + 0.05, z + 0.08, { tam: 0.45 }); }
        const estica = j(t, 3.1, 4, 0.15); G.mao(g, la(e, 0), 0.8, 0.75, 0, estica); p.y += pulinho(t, 3.35, 0.5); G.cara(g, 'orgulho', j(t, 4, 5.6, 0.15));
        const pasmo = j(t, 5.7, 8.4, 0.15); G.cara(g, 'susto', pasmo); if (t > 8.4) { em(e, g, 0, 0.15, 0.2, 0.4); G.cara(g, 'normal'); const guarda = j(t, 8.4, 10.5, 0.3); G.mao(g, 0, 0.5, -0.1, -0.35, guarda); const [x, y, z] = e.mao(g, 0, 0); e.mostra('papel', 'estrela', x, y + 0.05, z + 0.08, { tam: 0.4 }); if (t > 9.3) { G.cara(g, 'feliz'); p.cabP = -0.2; G.encara(g, j(t, 9.9, 10.5, 0.1)); } }
        if (e.cada(1.7, 2.8, 0.25) >= 0) e.toca('giz', 0.3, 5); e.som(3.6, 'esfrega', 0.8, 5); e.voz(4, 'soldado', 'bravo', 0.8); e.voz(5.9, 'soldado', 'fala', 0.7); e.voz(9.3, 'soldado', 'feliz', 0.6);
      },
    },
  },
  // ---------- MECÂNICO ----------
  mecanico: {
    dinossauro: { // pecinhas no chão, bem no caminho. O dinossauro anda por aí de pé descalço
      dura: 10.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, PECAS = [[-0.35, 0.35], [-0.05, 0.15], [-0.6, 0.1], [-0.25, -0.1], [0.1, 0.4]] as const, dor = t > 4.1;
        if (i) {
          const x = vai(e, g, 1, MARCA.em - 0.35, -0.35, 2.7, 4.05, 0.15); G.cara(g, 'feliz'); p.rabo = 0.5 * Math.sin(t * 3);
          if (dor) { const u = t - 4.1, pula = t < 7.4, ox = pula ? 0.5 * Math.sin(u * 1.7) : 0.5 * Math.sin(3.3 * 1.7), susp = j(t, 4.1, 4.75, 0.06); em(e, g, 1, x + ox * 0.6, 0.15, 0.2); if (susp > 0.5) { G.cara(g, 'susto'); G.encara(g, 1); p.amassa = 0.9; } else if (pula) { p.y += 0.34 * Math.abs(Math.sin(u * 6.5)); p.p1y = 0.5; p.p1x = 0.3; G.maos(g, 0.6, -0.4, -0.1); G.cara(g, 'susto'); p.rola = 0.2 * Math.sin(u * 6.5); if (Math.abs(Math.sin(u * 6.5)) < 0.12) e.tremer(0.3); } else { const cai = suave(entre(t, 7.4, 7.7)); p.abaixa = 0.8 * cai; p.y = 0; p.amassa = 1 - 0.14 * Math.exp(-(t - 7.7) * 5) * (t > 7.7 ? 1 : 0); G.cara(g, 'triste'); G.maos(g, 0.5, -0.3, -0.1); } }
          e.voz(4.75, 'dinossauro', 'susto'); if (e.cada(4.9, 7.3, 0.48) >= 0) e.toca('fumf', 0.6); e.som(7.7, 'fumf', 1, -5); if (e.em(7.7)) { e.tremer(1.1); e.poeira(-0.2 * L, 0.05, 0.2, 0.6); } e.voz(8.2, 'dinossauro', 'triste'); return;
        }
        vai(e, g, 0, MARCA.de, 0.35, 0.1, 0.8, 0.2); const joga = j(t, 0.9, 1.9, 0.15); G.maos(g, 0.7, 0.1 - 0.4 * joga, -0.1, joga); G.cara(g, 'sonso'); if (t > 2) vai(e, g, 0, 0.35, 1.15, 2, 2.7, 0.2); naMao(e, g, 0, ca(e, 0), 'maleta', 0, -0.25, 0, { tam: 0.55, giro: 0.4 });
        PECAS.forEach(([x, z], k) => { const u = entre(t, 1.1 + 0.1 * k, 1.45 + 0.1 * k), some = t > 9 + 0.12 * k, n = `tijolo${(k * 3) % 8}` as 'tijolo0'; if (some) return; if (u >= 1) e.poe(n, x * L, 0, z, { tam: 0.8, giro: k * 1.3 }); else e.voa(n, u, [0.3 * L, 0.7, 0.2], [x * L, 0, z], 0.4, { tam: 0.8 }, 1); e.som(1.45 + 0.1 * k, 'bloco', 0.5, k * 2); e.som(9 + 0.12 * k, 'plop', 0.5, k * 2); });
        // o orgulho dura pouco: ele conta as peças, e falta uma
        const ri = j(t, 5, 8.6, 0.2); G.cara(g, 'feliz', ri); G.mao(g, la(e, 0), 0.45, 0.35, -0.35, ri); if (t > 8.7) { G.cara(g, 'desconfiado'); vai(e, g, 0, 1.15, 0.6, 8.7, 9.2, 0.2); G.mao(g, la(e, 0), 0.7, -0.5, 0, j(t, 9, 10, 0.2)); } e.voz(5.3, 'mecanico', 'feliz', 0.8); e.voz(9.9, 'mecanico', 'fala', 0.6);
      },
    },
    carrinho: { // lombada novinha. Era para ele parar. Ele voou, amou e pede outra
      dura: 10, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, voo = (a: number) => { const u = entre(t, a, a + 0.95); return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }, v1 = voo(4.05), v2 = voo(7.35);
        if (i) { const x = t < 3.3 ? -1.5 : t < 5.2 ? misturar(-1.5, 0.75, entre(t, 3.7, 5)) : t < 6.9 ? misturar(0.75, -1.5, suave(entre(t, 6, 6.8))) : misturar(-1.5, 0.75, entre(t, 7, 8.3)), re = t > 6 && t < 6.9; e.anda(g, 1, x * L, 0.45, 1.35 * L, 0.95 * (v1 + 1.3 * v2)); p.roda = t * 14 * (t > 3.2 ? 1 : 0); p.tomba = -0.7 * Math.cos(entre(t, 4.05, 5) * Math.PI) * (v1 > 0 ? 1 : 0) - 0.7 * Math.cos(entre(t, 7.35, 8.3) * Math.PI) * (v2 > 0 ? 1 : 0); G.cara(g, v1 > 0 ? 'susto' : v2 > 0 || t > 5 ? 'gargalha' : 'orgulho'); p.treme = 0.5 * j(t, 3.1, 3.7, 0.1); if (v2 > 0) G.maos(g, 0, 0.9, 0.4); if (re) G.cara(g, 'feliz');
          if (t > 5 && t < 6) { em(e, g, 1, 0.75, 0.45, 0.2); G.encara(g, j(t, 5.3, 5.9, 0.1)); G.cara(g, 'gargalha'); } e.som(3.1, 'rosca', 0.7); e.voz(4.1, 'carrinho', 'susto', 0.8); e.som(5, 'lata', 0.8); e.voz(5.3, 'carrinho', 'feliz'); e.som(6.9, 'buzina', 0.7, 3); e.voz(7.5, 'carrinho', 'feliz'); e.som(8.3, 'lata', 0.8, 3); if (e.em(5) || e.em(8.3)) { e.tremer(0.6); e.poeira(0.75 * L, 0.05, 0.45); } return; }
        vai(e, g, 0, MARCA.de, 0.35, 0, 0.6, -0.25); const monta = j(t, 0.7, 2.5, 0.15), bate = Math.abs(Math.sin((t - 0.7) * 5.2)); G.maos(g, 0.6, -0.2 - 0.4 * bate, -0.1, monta); p.frente = 0.3 * monta; G.cara(g, 'esforco', monta);
        e.poe('lombada', -0.3 * L, 0, 0.45, { ty: Math.max(0.001, suave(entre(t, 0.8, 2.4))), giro: Math.PI / 2 }); if (e.cada(0.9, 2.4, 0.3) >= 0) e.toca('bloco', 0.6, Math.floor(t * 4) - 4);
        G.cara(g, 'orgulho', j(t, 2.6, 4, 0.15)); G.naCintura(g, j(t, 2.6, 4, 0.15)); const pasmo = j(t, 4.2, 5.8, 0.12); G.cara(g, 'susto', pasmo); p.cabP = 0.3 * v1; const raiva = j(t, 7.4, 10, 0.15); G.cara(g, 'furioso', raiva); if (raiva) { G.maos(g, 0.1, 0.5, 0.4, raiva * (0.5 + 0.5 * Math.sin(t * 12))); p.y += 0.12 * Math.abs(Math.sin(t * 8)) * raiva; } e.voz(2.7, 'mecanico', 'feliz', 0.7); e.voz(8.5, 'mecanico', 'bravo');
      },
    },
  },
  // ---------- BONECA ----------
  boneca: {
    massinha: { // tapete de "não encoste" e perfume. A massinha fica cheirosa, e agradece com um abraço
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, abraca = j(t, 6.2, 9.4, 0.25), x1 = misturar(MARCA.em, 0.02, suave(entre(t, 5.6, 6.3)));
        if (i) { em(e, g, 1, x1, 0.1, 0.9); if (t > 5.6 && t < 6.3) passos(g, 'massinha', (t - 5.6) * 2); const cheira = j(t, 3.6, 5.4, 0.2); G.cara(g, 'feliz'); p.cabP = 0.25 * cheira; p.alto = 1 + 0.16 * cheira; if (e.cada(3.6, 5.4, 0.3) >= 0) estala(e, g, 1, 'estrela', 0.3); G.maos(g, 0.9, 0.2, -0.1, Math.max(abraca, j(t, 5.5, 6.3, 0.2))); p.largo = 1 + 0.12 * abraca; e.voz(4, 'massinha', 'feliz', 0.8); e.som(6.3, 'fumf', 0.8); if (t > 9.4) { vai(e, g, 1, 0.02, MARCA.em, 9.5, 10.7, 0.1); G.cara(g, 'orgulho'); } return; }
        vai(e, g, 0, MARCA.de, 0.55, 0, 0.7, 0.1); const abre = suave(entre(t, 0.9, 1.7)); e.poe('tapete', 0.08 * L, 0.005, 0.4, { tx: Math.max(0.001, 0.62 * abre), tz: 0.8 }); if (t > 1.7) e.mostra('placa', 'proibido', 0.12 * L, 0.4 * suave(entre(t, 1.7, 1.9)), 0.62, { tam: 0.5 });
        G.mao(g, la(e, 0), 0.6, -0.5, 0, j(t, 0.8, 1.8, 0.15)); const spray = j(t, 2.5, 4, 0.15); G.mao(g, la(e, 0), 0.85, 0.2, 0, spray); G.cara(g, 'orgulho'); p.cabP = 0.12; p.cabY = 0.3 * spray * L; if (spray > 0.2) { naMao(e, g, 0, la(e, 0), 'perfume', -0.06, 0.02, 0.05, { tam: 0.7 }); if (e.cada(2.7, 3.9, 0.3) >= 0) { const [x, y, z] = e.mao(g, 0, la(e, 0)); e.sopro('vapor', x - 0.2 * L, y + 0.1, z, [-L, 0.2, 0], 1.2, '#ffc4e6'); e.toca('pinga', 0.5, 6); } }
        // o abraço. Ela congela inteira, até o cabelo
        G.cara(g, 'susto', abraca); if (abraca > 0.4) { G.maos(g, 0, 0.75, 0.55); p.treme = 0.35; G.encara(g, j(t, 7.2, 9.2, 0.15)); p.cabP = 0.2; } const nojo = j(t, 9.5, 11, 0.2); G.cara(g, 'bravo', nojo); G.maos(g, 0.3, -0.3 + 0.1 * Math.sin(t * 28), 0.5, nojo); e.voz(2, 'boneca', 'fala', 0.7); e.voz(6.4, 'boneca', 'susto'); e.voz(9.7, 'boneca', 'bravo');
      },
    },
    dinossauro: { // placa de proibido caudas, na altura da cauda. Ele se vira para ler
      dura: 10, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, gira = suave(entre(t, 4.6, 5.3)), bate = t > 5, voa = entre(t, 5, 6.2);
        if (i) { const y = 0.95 - gira * 4.1; e.anda(g, 1, MARCA.em * L, 0.05, y * L); G.cara(g, 'normal'); const le = j(t, 2.6, 4.6, 0.2); p.cabP = -0.3 * le; p.cabT = 0.2 * le; G.cara(g, 'desconfiado', le); p.rabo = 0.8 * Math.sin(entre(t, 4.6, 5.6) * TAU); if (t > 6) { em(e, g, 1, MARCA.em, 0.05, 0.6); G.cara(g, t < 7.4 ? 'susto' : 'sonso'); G.mao(g, la(e, 1), 0.5, 0.5, -0.4, j(t, 6.2, 7.6, 0.2)); p.rabo = -0.3; } e.voz(2.8, 'dinossauro', 'fala', 0.7); e.voz(6.3, 'dinossauro', 'susto', 0.8); return; }
        vai(e, g, 0, MARCA.de, 0.25, 0, 0.9, 0.2); const finca = j(t, 1, 1.9, 0.12); G.maos(g, 0.7, 0.2 - 0.5 * finca, 0, finca); p.frente = 0.2 * finca; G.cara(g, 'orgulho'); const nasce = suave(entre(t, 1.2, 1.4)), px = -0.2 * L;
        if (!bate) { e.mostra('placa', 'cauda', px, 0.72 * nasce, 0.45, { tam: 0.62 * Math.max(0.01, nasce) }); if (t > 1.2) e.poe('microfone', px, 0, 0.4, { tam: 0.01 }); } else if (voa < 1) e.mostra('placa', 'cauda', px + 1.7 * L * voa, 0.72 + 1.6 * voa * (1 - voa) * 2, 0.45, { tam: 0.62, rz: -9 * voa * L });
        // a placa volta para quem mandou
        const leva = j(t, 5.15, 6.6, 0.1); p.tombaZ = -0.4 * leva * L; G.cara(g, 'susto', leva); G.maos(g, 0.1, 0.7, 0.6, leva); if (t > 6.2) { const [x, y, z] = e.cabeca(g, 0); e.mostra('placa', 'cauda', x, y + 0.05, z + 0.12, { tam: 0.55, rz: 0.2 * L }); const raiva = j(t, 7, 10, 0.2); hunf(g, raiva); } e.som(1.25, 'toco', 0.8); e.voz(1.6, 'boneca', 'fala', 0.7); e.som(5.02, 'tapinha', 0.9); e.voz(5.2, 'boneca', 'susto'); e.som(6.2, 'plop', 0.8); e.voz(7.2, 'boneca', 'bravo');
      },
    },
  },
  // ---------- CARRINHO ----------
  carrinho: {
    articulado: { // passa voando. O vento gira os braços do herói como cata-vento
      dura: 9.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, passa = t > 1.5, u = t - 1.75, freia = Math.max(0, 1 - Math.max(0, u) / 4.6), giro = 26 * (Math.max(0, Math.min(u, 4.6)) - Math.min(u, 4.6) ** 2 / 9.2);
        if (i) { em(e, g, 1, -0.55, 0, 0.1); if (u < 0) { G.mao(g, 0, 0.3, 0.9, 0.3); G.mao(g, 1, 0.05, -0.5, 0.4); G.cara(g, 'orgulho'); p.cabY = -0.3; } else if (u < 4.6) { for (const h of [0, 1] as const) G.mao(g, h, 0.12, Math.sin(giro + h * Math.PI), 0.25 + 0.75 * Math.cos(giro + h * Math.PI) * (h ? -1 : 1) * 0.9); G.cara(g, 'susto'); p.rola = 0.1 * freia * Math.sin(t * 11); p.y += 0.16 * freia * Math.abs(Math.sin(t * 5)); if (u > 2.8) { G.cara(g, 'sonso'); p.olhoX = Math.sin(t * 6); } } else { // parou em pose. Ele diz que era o plano
            G.mao(g, 0, 0.5, 0.75, 0.2); G.mao(g, 1, -0.1, 0.5, 0.75); G.cara(g, 'orgulho'); G.encara(g, 1); p.rola = 0.05 * Math.sin(t * 8) * Math.exp(-(u - 4.6)); }
          e.voz(1.95, 'articulado', 'susto'); if (e.cada(1.8, 6, 0.26 + 0.05 * Math.max(0, u)) >= 0) e.toca('junta', 0.4 * freia + 0.1, Math.round(8 * freia)); e.som(6.35, 'tada', 0.6); return; }
        const x = t < 0.9 ? MARCA.de : t < 1.5 ? misturar(MARCA.de, MARCA.de + 0.25, entre(t, 0.9, 1.4)) : t < 3 ? misturar(1.5, -2.6, entre(t, 1.5, 2.15)) : misturar(-2.6, MARCA.de, entre(t, 6.7, 8.2)); e.anda(g, 0, x * L, 0.55, (passa && t < 6.7 ? -1.45 : t >= 6.7 && t < 8.2 ? 1.45 : -1.2) * L); p.roda = t * 24; p.treme = 0.6 * j(t, 0.7, 1.5, 0.1); p.frente = t > 1.5 && t < 2.3 ? 0.16 : 0; G.cara(g, t < 1.5 ? 'sonso' : 'gargalha'); if (t > 2.4 && t < 6.6) p.y = -9; if (t > 8.2) { em(e, g, 0, MARCA.de, 0.55, 0.6); G.cara(g, 'feliz'); }
        if (e.cada(1.5, 2.2, 0.08) >= 0) e.sopro('poeira', x * L, 0.1, 0.5, [L, 0.4, 0], 1.4); e.som(0.7, 'rosca', 0.6); e.som(1.5, 'buzina', 0.8, -2); if (e.em(1.75)) e.tremer(0.5); e.voz(8.4, 'carrinho', 'feliz', 0.7);
      },
    },
    urso: { // bandeirinha de último colocado, fincada no nariz. O ronco faz ela tremular
      dura: 9.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, finca = t > 3;
        if (i) { em(e, g, 1, MARCA.em, 0, 0.3); dorme(e, g, 1); const ronca = Math.sin(t * 2.3), [x, y, z] = e.cabeca(g, 1); if (finca) e.poe('bandeirinha', x + 0.02, y - 0.05, z + 0.18, { tam: 0.8, rz: 0.34 * ronca, rx: 0.3, ty: 1 + 0.1 * Math.max(0, ronca) }); if (e.cada(0.3, 9, 2.73) >= 0) e.toca('ronco', 0.6); const ganha = j(t, 6.8, 9.5, 0.3); if (ganha) p.riso = 0.9; G.mao(g, ca(e, 1), 0.2, 0.9, 0.3, ganha); return; }
        const volta = suave(entre(t, 0.2, 1.1)); em(e, g, 0, MARCA.de - 0.95 * volta, 0.25, 1); p.roda = 5 * volta; G.cara(g, 'sonso'); const estica = j(t, 1.9, 3.2, 0.2); G.mao(g, la(e, 0), 0.95, 0.75, 0, Math.max(estica, j(t, 1.2, 2, 0.1) * 0.5)); p.y += 0.24 * estica; p.tomba = -0.24 * estica; if (!finca && t > 1.2) naMao(e, g, 0, la(e, 0), 'bandeirinha', 0, 0, 0.05, { tam: 0.8 });
        const ri = j(t, 3.5, 6.4, 0.2); if (ri) gargalhar(g, t, ri); if (t > 3.3 && t < 6.4) { const u = (t - 3.3) / 3.1, a = u * TAU; e.anda(g, 0, (0.75 + 0.45 * Math.cos(a) - 0.0) * L, 0.35 + 0.3 * Math.sin(a), (-a - 1.2) * L); p.roda = t * 16; } if (t >= 6.4) em(e, g, 0, 1.2, 0.35, 0.8);
        // de repente parece que o urso ganhou
        const duvida = j(t, 6.9, 9.5, 0.2); G.cara(g, 'desconfiado', duvida); p.cabT = 0.15 * duvida; if (duvida) G.encara(g, j(t, 8.1, 9.2, 0.15)); e.som(3, 'plop', 0.8); e.voz(3.5, 'carrinho', 'feliz'); e.som(4.4, 'buzina', 0.6, 4); e.voz(7.2, 'carrinho', 'fala', 0.7); if (e.em(6.9)) estala(e, g, 0, 'gota');
      },
    },
  },
  // ---------- ARTICULADO ----------
  articulado: {
    palhaco: { // para na frente do palco e leva a plateia. O palhaço tenta aparecer por todos os lados
      dura: 11.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, ondas = [[2.2, 3.4, -0.75], [4.2, 5.4, 0.75], [6.2, 7.6, 0]] as const;
        if (i) { let x = -0.35, sobe = 0; for (const [a, b, d] of ondas) { const k = j(t, a, b, 0.2); x += d * 0.9 * k; if (!d) sobe = k; } em(e, g, 1, x, -0.3, 0); p.mola = 0.95 * sobe + (ondas[0][0] < t && t < 5.5 ? 0.2 * Math.abs(Math.sin(t * 7)) : 0); G.cara(g, 'feliz'); G.maos(g, 0.1, 0.8, 0.55, t > 2 && t < 7.6 ? 1 : 0); if (t < 2) { G.cara(g, 'orgulho'); G.maos(g, 0.2, 0.3, 0.7, 1); } if (t > 7.7) { const murcha = suave(entre(t, 7.7, 8.4)); p.amassa = 1 - 0.18 * murcha; G.cara(g, 'triste'); p.cabP = -0.3 * murcha; const planta = j(t, 9.3, 11.5, 0.15); if (planta) { G.cara(g, 'sonso'); p.cabP = 0; } }
          e.voz(0.4, 'palhaco', 'fala', 0.7); for (const [k, [a]] of ondas.entries()) e.som(a, 'boing', 0.6, k * 3); e.voz(7.9, 'palhaco', 'triste'); e.voz(9.4, 'palhaco', 'oi', 0.7); if (e.cada(0.5, 1.8, 0.5) >= 0) estala(e, g, 1, 'nota'); return; }
        // uma pose por tentativa, sempre bem na frente
        let x = trilha(t, 0.6, MARCA.de, 1.7, -0.3), q = 0; for (const [k, [a, b, d]] of ondas.entries()) { x += d * 0.95 * j(t, a + 0.35, b + 0.35, 0.18); if (t > a + 0.35) q = k + 1; } e.anda(g, 0, x * L, 0.45, (t < 1.7 && t > 0.6 ? -1.3 : [0.2, -0.3, 0.35, 0][q]) * L); if (t < 1.7 && t > 0.6) passos(g, 'articulado', (t - 0.6) * 1.4); G.cara(g, 'orgulho'); if (t > 1.7) { G.mao(g, 0, [0.3, 0.1, 0.6, 0][q], [0.9, 0.6, 0.6, 1][q], [0.3, 0.7, -0.2, 0.25][q]); G.mao(g, 1, [0.05, 0.6, 0.1, 0][q], [-0.5, 0.5, 0.95, 1][q], [0.45, -0.2, 0.3, 0.25][q]); p.cabY = [-0.3, 0.3, -0.2, 0][q] * L; }
        if (e.cada(1.9, 8.4, 0.9) >= 0) { const [a, b, c] = e.cabeca(g, 0); e.sopro('estrela', a, b + 0.2, c + 0.3); e.toca('flash', 0.4); } G.encara(g, j(t, 8.2, 9.2, 0.15)); // e o palhaço cutuca por trás
        const susto = j(t, 9.7, 11.5, 0.08); if (susto) { p.y += pulinho(t, 9.75, 0.8); G.cara(g, 'susto', susto); G.maos(g, 0, 0.6, 0.7, susto); } e.voz(9.75, 'articulado', 'susto'); e.som(9.7, 'aperto', 0.8); e.voz(1.8, 'articulado', 'oi', 0.7);
      },
    },
    dinossauro: { // silêncio, gravando. O dinossauro prende a respiração até não dar mais
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, prende = t > 2.6 && t < 7.4 ? entre(t, 2.6, 7) : 0, solta = t >= 7.4, u = t - 7.4;
        if (i) { em(e, g, 1, MARCA.em, 0, solta ? 1 : 0.4); G.cara(g, 'normal'); if (prende) { G.cara(g, 'normal'); p.palpE = p.palpD = 1.3; p.sobE = p.sobD = 1.1; p.larga = 0.5; p.amassa = 1 + 0.12 * prende; p.largo = 1 + 0.16 * prende; p.treme = 0.9 * prende; G.maos(g, 0.45, 0.45, -0.4, prende); p.rabo = 0.9 * Math.sin(t * (4 + 14 * prende)) * prende; p.calor = prende; } if (solta) { const f = Math.exp(-u * 1.6); G.cara(g, u < 1.3 ? 'gargalha' : 'sonso'); p.boca = Math.max(0, 1 - u); p.frente = 0.4 * f; p.amassa = 1 - 0.12 * f; }
          if (e.cada(3, 7, 0.9) >= 0) estala(e, g, 1, 'gota', 0.3); e.som(2.6, 'prendeAr', 0.5); e.som(7.4, 'vento', 1, -6); if (e.em(7.4)) e.tremer(1.2); if (e.cada(7.4, 8.2, 0.05) >= 0) e.sopro('vapor', (MARCA.em + 0.7) * L, 1.3, 0.2, [L, 0.12, 0], 2.4); e.voz(9.4, 'dinossauro', 'feliz', 0.7); return; }
        vai(e, g, 0, MARCA.de, 0.6, 0, 0.6, 0); const pede = j(t, 1.7, 2.7, 0.15); G.mao(g, la(e, 0), 0.5, 0.5, -0.35, pede); G.cara(g, 'desconfiado', pede); if (t > 0.8 && !solta) e.mostra('placa', 'gravando', -0.15 * L, 0.42 * suave(entre(t, 0.8, 1)), 0.6, { tam: 0.6 }); if (solta) { const q = entre(t, 7.4, 8.6); if (q < 1) e.mostra('placa', 'gravando', (-0.15 + 3 * q) * L, 0.42 + 2 * q * (1 - q), 0.6, { tam: 0.6, rz: -8 * q * L }); }
        // o monólogo é uma pose só, e ele vai trocando de lado bom
        const k = Math.floor((t - 3) / 1.4) % 3; if (t > 3 && !solta) { em(e, g, 0, 0.6, 0, [0.3, -0.3, 0.1][k]); G.mao(g, 0, [0.4, 0, 0.6][k], [0.8, -0.5, 0.4][k], 0.3); G.mao(g, 1, [0, 0.5, 0.2][k], [-0.5, 0.75, -0.6][k], 0.35); G.cara(g, 'orgulho'); if (e.cada(3, 7, 1.4) >= 0) e.toca('arFala', 0.6, k * 2); }
        if (solta) { const voa = suave(entre(u, 0.05, 0.7)); e.anda(g, 0, (0.6 + 1.1 * voa) * L, 0, (-0.9 + TAU * voa) * L, 0.9 * Math.sin(voa * Math.PI)); G.cara(g, 'susto'); G.maos(g, 0, 0.8, 0.6, 1 - entre(u, 1.3, 1.6)); if (u > 1.5) { G.mao(g, 1, 0.5, 0.7, -0.1, 1); G.cara(g, 'orgulho'); p.rola = 0.1; p.cabT = 0.2; } } e.som(0.9, 'toco', 0.7); e.som(8.5, 'junta', 0.8); if (e.em(8.1)) e.poeira(1.7 * L, 0.05, 0.1);
      },
    },
  },
  // ---------- MASSINHA ----------
  massinha: {
    boneca: { // veste os saltos dela, rebola e atende a porta no lugar dela
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, chega = entre(t, 0.4, 3.4), x = misturar(MARCA.de, 0.1, chega), passo = chega * 9;
        if (i) { em(e, g, 1, MARCA.em, -0.05, 0.9); const viu = j(t, 2.2, 4.6, 0.12), confere = j(t, 4.8, 6.6, 0.2); G.cara(g, t < 2.2 ? 'orgulho' : 'normal'); G.cara(g, 'susto', viu); G.maos(g, 0.45, 0.35, -0.4, viu); G.cara(g, 'desconfiado', confere); p.cabT = 0.24 * confere; G.mao(g, la(e, 1), 0.3, 0.8, 0.1, confere); // ela arruma a "gola" da cópia: podia estar melhor
          const conserta = j(t, 6.9, 8.4, 0.2); G.mao(g, la(e, 1), 0.9, 0.05 + 0.1 * Math.sin(t * 12), 0, conserta); G.cara(g, 'esforco', conserta); const nojo = j(t, 8.6, 11, 0.12); G.cara(g, 'furioso', nojo); if (nojo) { G.mao(g, la(e, 1), 0.6, 0.3 + 0.08 * Math.sin(t * 26), 0.3); const [a, b, c] = e.mao(g, 1, la(e, 1)); e.sopro('gota', a, b, c, [0, -1, 0.2], 0.2); } e.voz(2.3, 'boneca', 'susto'); e.voz(5, 'boneca', 'fala', 0.7); e.voz(8.7, 'boneca', 'bravo'); return; }
        e.anda(g, 0, x * L, 0.15, (chega < 1 && chega > 0 ? -1.1 : -0.8) * L); p.y = 0.3; p.alto = 1.38; p.largo = 0.72; const reb = Math.sin(passo * Math.PI); p.rola = (chega < 1 ? 0.24 : 0.1) * (chega < 1 ? reb : Math.sin(t * 3)); G.cara(g, 'orgulho'); p.cabP = 0.25; G.mao(g, 0, 0, 0.7, 0.35); G.mao(g, 1, 0.1, -0.45, 0.45); for (const s of [-1, 1]) e.poe(s < 0 ? 'salto' : 'saltoAzul', (x + 0.02) * L + s * 0.17, 0.08 * Math.max(0, s * reb) * (chega < 1 ? 1 : 0), 0.38, { giro: -0.8 * L, tam: 1.15 });
        if (chega < 1 && e.cada(0.4, 3.4, 0.333) >= 0) e.toca('pezinho', 0.7); G.cara(g, 'sonso', j(t, 4.6, 6.6, 0.2)); const der = j(t, 8.5, 9.6, 0.1); p.alto -= 0.5 * suave(entre(t, 8.5, 8.9)); p.largo += 0.4 * suave(entre(t, 8.5, 8.9)); G.cara(g, 'gargalha', Math.max(der, j(t, 9.4, 11, 0.2))); e.voz(3.6, 'massinha', 'oi', 0.9); if (e.em(3.6)) e.b.voz('boneca', 'fala', 0.35); e.som(8.5, 'luva', 0.8); e.voz(9, 'massinha', 'feliz');
      },
    },
    soldado: { // deita na calçada na hora da ronda. Ele marcha, marcha, e não sai do lugar
      dura: 10.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, deita = suave(entre(t, 1, 1.7)) * (1 - suave(entre(t, 9, 9.8))), x = -0.15;
        if (i) { const chega = entre(t, 2, 3), px = misturar(MARCA.em - 0.35, x, chega), gruda = t > 3; const sai = entre(t, 9, 9.5); e.anda(g, 1, (px - 0.8 * sai) * L, 0.1, 1.3 * L, 0.4 * chega * (1 - sai)); passos(g, 'soldado', (t > 2 ? t - 2 : 0) * (gruda ? 1.4 : 1)); if (gruda) p.y = 0.4 * (1 - sai) + 0.12 * Math.abs(Math.sin(t * 6)); G.mao(g, 0, 0.3 * Math.sin(t * 6), -0.6, 0.1); G.cara(g, 'orgulho'); p.frente = gruda ? 0.12 + 0.05 * Math.sin(t * 6) : 0; const olha = j(t, 6.2, 8, 0.2); if (olha) { G.encara(g, olha); G.cara(g, 'desconfiado', olha); } G.cara(g, 'esforco', j(t, 8, 9.2, 0.15)); if (t > 9.2) { p.cabP = 0.2; G.mao(g, 1, 0.3, 0.7, 0.1); G.cara(g, 'orgulho'); }
          if (e.cada(2, 9.2, 0.52) >= 0) { e.toca('pezinho', 0.5); if (gruda) e.toca('luva', 0.3, Math.round(t) % 4); } e.voz(2.2, 'soldado', 'oi', 0.7); e.voz(6.5, 'soldado', 'fala', 0.7); e.voz(9.3, 'soldado', 'feliz', 0.8); return; }
        if (t < 1) vai(e, g, 0, MARCA.de, x, 0, 0.9, 0.25); else em(e, g, 0, x, 0.25, 0); p.alto = 1 - 0.76 * deita; p.largo = 1 + 0.75 * deita; G.cara(g, 'sonso'); if (deita > 0.5) { G.cara(g, 'feliz', 1); p.riso = 1; const ri = j(t, 4, 8.6, 0.3); p.treme = 0.2 * ri; if (e.cada(4, 8.6, 1.5) >= 0) e.toca('maFeliz', 0.4); G.encara(g, 1); } e.som(1.4, 'luva', 0.8);
        if (t > 9.8) { vai(e, g, 0, x, 1, 9.8, 10.5, 0.25); }
      },
    },
  },
  // ---------- DINOSSAURO ----------
  dinossauro: {
    mecanico: { // um espirro. A torre cai de cima para baixo, uma peça por vez, com toda a calma
      dura: 11, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, N = 7, tx = -0.25, cai = (k: number) => 4.4 + (N - 1 - k) * 0.36;
        for (let k = 0; !i && k < N; k++) { const u = entre(t, cai(k), cai(k) + 0.4), nasce = entre(t, 0.2 + k * 0.2, 0.3 + k * 0.2), lado = k % 2 ? 1 : -1, n = `tijolo${k % 8}` as 'tijolo0'; if (nasce <= 0) continue; if (u <= 0) e.poe(n, (tx + 0.012 * k * Math.sin(k * 5 + t * (t > 3.9 ? 9 : 0))) * L, k * 0.185, 0.35, { tam: 0.8, giro: 0.1 * Math.sin(k * 7) }); else if (u < 1) e.voa(n, u, [tx * L, k * 0.185, 0.35], [(tx + lado * (0.3 + 0.07 * k)) * L, 0, 0.45], 0.25, { tam: 0.8 }, 1); else e.poe(n, (tx + lado * (0.3 + 0.07 * k)) * L, 0, 0.45 + 0.05 * (k % 3), { tam: 0.8, giro: k }); e.som(cai(k) + 0.38, 'bloco', 0.7, k * 2 - 4); if (t < 2) e.som(0.3 + k * 0.2, 'bloco', 0.4, k * 2); }
        if (i) { em(e, g, 1, MARCA.em - 0.1, 0, 0.8); const poe = j(t, 0.1, 1.7, 0.1); G.mao(g, la(e, 1), 0.75, -0.3 + 0.9 * entre(t, 0.2, 1.6), 0.05, poe); G.cara(g, 'esforco', poe); G.cara(g, 'orgulho', j(t, 1.8, 3.4, 0.15)); G.naCintura(g, j(t, 1.8, 3.4, 0.15)); const para = j(t, 3.5, 4.4, 0.08); G.maos(g, 0.8, 0.4, 0, para); G.cara(g, 'susto', para);
          // só acompanha com a cabeça. A última peça ele segura no ar
          const ve = j(t, 4.4, 7.2, 0.15); p.cabP = ve * (0.25 - 0.6 * entre(t, 4.4, 7)); p.cabT = 0.12 * ve * Math.sin(t * 8.7); G.cara(g, 'triste', ve); const olha = j(t, 7.4, 8.9, 0.15); G.encara(g, olha); G.cara(g, 'normal', olha); const raiva = j(t, 9, 11, 0.12); G.cara(g, 'furioso', raiva); G.maos(g, 0.2, 0.7 + 0.15 * Math.sin(t * 16), 0.35, raiva); e.voz(1.9, 'mecanico', 'feliz', 0.7); e.voz(3.6, 'mecanico', 'susto', 0.8); e.voz(9, 'mecanico', 'bravo'); return; }
        em(e, g, 0, 0.95, 0.05, 1); const pre = j(t, 2.6, 3.8, 0.2), at = t - 3.9; G.cara(g, 'normal'); p.cabP = 0.4 * pre; p.boca = 0.5 * pre; G.cara(g, 'esforco', pre); p.frente = -0.22 * pre; if (at > 0) { const f = Math.exp(-at * 4); p.frente = 0.55 * f; p.boca = f; p.amassa = 1 - 0.14 * f; G.cara(g, at < 0.5 ? 'esforco' : at < 5 ? 'susto' : 'sonso'); G.maos(g, 0.45, 0.45, -0.4, j(at, 0.8, 5, 0.2)); }
        if (e.cada(2.7, 3.7, 0.4) >= 0) e.toca('diSusto', 0.35, Math.round((t - 2.7) * 5)); e.som(3.9, 'vento', 1, -4); e.som(3.92, 'fuic', 0.6, -6); if (e.em(3.92)) e.tremer(0.9); if (e.cada(3.9, 4.2, 0.05) >= 0) e.sopro('gota', 0.35 * L, 1.2, 0.2, [-L, 0.1, 0.1], 2); e.voz(9.4, 'dinossauro', 'triste', 0.8);
      },
    },
    robo: { // senta na pilha de sucata dele e choca. Nasce um parafuso
      dura: 11.5, faz(e, g, i) {
        const { t } = e, { p } = g, L = e.lado, senta = suave(entre(t, 1.2, 1.7)), px = 0.35, nasceu = t > 8;
        if (!i) for (const [k, [x, y]] of [[-0.3, 0], [0.02, 0], [0.32, 0], [-0.14, 0.16], [0.18, 0.16]].entries()) e.poe(k % 2 ? 'parafuso' : 'parafusos', (px + x) * L, y * (1 - 0.4 * senta), 0.1 + 0.08 * (k % 3), { giro: k * 1.7, tam: 1.1 });
        if (i) { em(e, g, 1, MARCA.em, 0, 0.9); const conta = j(t, 2.2, 4, 0.2); G.cara(g, 'susto', j(t, 1.3, 2.2, 0.1)); G.mao(g, la(e, 1), 0.8, 0.1, 0.05 * Math.sin(t * 9), conta); G.cara(g, 'bravo', conta); if (e.cada(2.3, 3.9, 0.35) >= 0) e.toca('bipMomento', 0.4, Math.round(t * 3) % 7); const recua = j(t, 4.3, 5.8, 0.12); p.frente = -0.25 * recua; G.cara(g, 'susto', recua); G.maos(g, 0.2, 0.5, 0.4, recua); const espera = j(t, 6, 8, 0.2); G.cruza(g, espera); G.cara(g, 'desconfiado', espera); if (nasceu) { G.cara(g, 'susto', j(t, 8, 8.8, 0.08)); const anota = j(t, 8.9, 11.5, 0.2); G.cara(g, 'orgulho', anota); G.mao(g, 0, 0.6, 0, -0.3, anota); G.mao(g, 1, 0.6, 0.06 + 0.05 * Math.sin(t * 20), -0.3, anota); if (anota > 0.3) { const [a, b, c] = e.mao(g, 1, 0); e.mostra('papel', 'certo', a, b + 0.06, c + 0.08, { tam: 0.42 }); } }
          e.voz(1.5, 'robo', 'susto', 0.8); e.voz(4.4, 'robo', 'susto', 0.7); e.voz(9, 'robo', 'feliz'); return; }
        if (t < 1.2) vai(e, g, 0, MARCA.de, px, 0, 1, 0.05); else em(e, g, 0, px, 0.05, 0.1, 0.18 * senta); p.abaixa = 0.55 * senta; G.cara(g, 'feliz'); p.amassa = 1 + 0.02 * Math.sin(t * 2.4) - 0.12 * Math.max(0, quica(t - 1.7, 6, 18)) * (t > 1.7 ? 1 : 0); const rosna = j(t, 4.1, 5.5, 0.12); em(e, g, 0, px, 0.05, 0.1 + 0.8 * rosna, 0.18 * senta); G.cara(g, 'furioso', rosna); p.frente = 0.3 * rosna; G.maos(g, 0.6, 0.2, 0.2, rosna); G.cara(g, 'sono', j(t, 6, 7.5, 0.3));
        if (t > 7.6) { const ergue = j(t, 7.6, 11.5, 0.2); p.y += 0.3 * ergue; p.abaixa = 0.55 - 0.4 * ergue; p.cabP = -0.4 * ergue; G.cara(g, nasceu ? 'gargalha' : 'desconfiado'); if (nasceu) { const u = t - 8; e.poe('parafuso', (px - 0.3) * L, 0.2 + 0.3 * Math.abs(Math.sin(u * 6)) * Math.exp(-u), 0.6, { tam: 1.5, rz: 0.4 * Math.sin(u * 9) * Math.exp(-u) }); G.maos(g, 0.4, 0.6, 0.4); } }
        e.som(1.7, 'lata', 0.8); if (e.em(1.7)) e.tremer(0.6); e.voz(4.2, 'dinossauro', 'bravo'); e.som(8, 'plop', 0.9, 4); e.voz(8.3, 'dinossauro', 'feliz'); if (e.em(8.05)) e.sopro('estrela', (px - 0.3) * L, 0.6, 0.6);
      },
    },
  },
};
export const pirracaDe = (de: Tipo, contra: Tipo): Pirraca => PIRRACAS[de]?.[contra] ?? CARETA;

// ---------- a primeira carta ----------
/** O bóing que começa tudo. O palhaço (0) chega na caixa, na ponta dos sapatos; o urso (1) dorme em pé, e a carta nasce ali mesmo. */
export const BOING: CenaDeCasa = {
  dura: 12.5, faz(e, g, i) {
    const { t } = e, { p } = g, B = 4.3;
    if (i) {
      em(e, g, 1, MARCA.em, 0, 0.4); if (t < B) { dorme(e, g, 1); if (e.cada(0.3, 3.6, 1.6) >= 0) e.toca('ronco', 0.55); return; }
      const u = t - B, voa = pulinho(t, B, 1.5), pasmo = j(t, B, 6.7, 0.05), vira = j(t, 6.7, 12.5, 0.2), escreve = j(t, 8.3, 11, 0.2); p.y += voa; p.amassa = 1 - 0.24 * Math.max(0, quica(u - 0.34, 6, 20)) * (u > 0.34 ? 1 : 0); G.cara(g, 'susto', pasmo); G.maos(g, 0, 0.8, 0.6, j(t, B, 5.6, 0.1)); p.treme = 0.5 * pasmo;
      // a pausa: olha para o palhaço, olha para o jogador, e só então fica bravo
      if (pasmo) G.encara(g, 1, t < 5.7); G.cara(g, 'bravo', vira); em(e, g, 1, MARCA.em, 0, 0.4 - 0.4 * vira); if (t < 8.3) { G.encara(g, vira); G.naCintura(g, vira); }
      if (escreve > 0.05) { G.mao(g, 0, 0.62, 0, -0.35, escreve); G.mao(g, 1, 0.62, 0.05 + 0.07 * Math.sin(t * 23), -0.3 + 0.1 * Math.sin(t * 7), escreve); p.cabP = -0.3 * escreve; const [x, y, z] = e.mao(g, 1, 0); e.mostra('papel', 'envelope', x, y + 0.05, z + 0.08, { tam: 0.5 }); if (e.cada(8.6, 10.8, 0.3) >= 0) e.toca('giz', 0.4, -4); }
      if (t > 11) { G.mao(g, 1, 0.2, 0.95, 0.2, j(t, 11, 12.5, 0.15)); G.cara(g, 'furioso'); G.encara(g, 1); const [x, y, z] = e.mao(g, 1, 1); e.mostra('papel', 'envelope', x, y + 0.2, z + 0.05, { tam: 0.55, rz: 0.15 * Math.sin(t * 9) }); }
      e.som(B, 'boingGrande', 1); e.voz(B + 0.05, 'urso', 'susto'); if (e.em(B)) { e.tremer(1); estala(e, g, 1, 'estrela'); } e.som(B + 0.34, 'fumf', 0.9); e.voz(6.8, 'urso', 'bravo'); e.voz(11.1, 'urso', 'bravo'); return;
    }
    const chega = entre(t, 0.4, 2.9), x = misturar(MARCA.de, 0.05, chega); em(e, g, 0, x, 0.1, 1);
    if (t < B) { p.fecha = 1; if (chega > 0 && chega < 1) { p.y = 0.12 * Math.abs(Math.sin(chega * Math.PI * 5)); p.amassa = 0.94; if (e.cada(0.4, 2.8, 0.5) >= 0) e.toca('sapato', 0.25, 5); } p.treme = 0.5 * j(t, 3.5, B, 0.1); if (e.cada(3.4, 4.2, 0.2) >= 0) e.toca('risadinha', 0.16, 4); return; }
    const u = t - B; p.mola = 1.1 * Math.exp(-u * 2.2) * Math.cos(u * 11) + 0.12; if (t < 9.6) { gargalhar(g, t, j(t, B, 9.6, 0.1)); G.maos(g, 0, 0.8, 0.7, j(t, B, 6.2, 0.1)); } if (t > 7) vai(e, g, 0, 0.05, 1.05, 7, 8.4, 0.1, t > 8.3 ? 1 : -1); const viu = j(t, 9.7, 12.5, 0.12); G.cara(g, 'sonso', viu); G.maos(g, 0.1, 0.35, 0.6, viu); if (viu) G.encara(g, viu); e.voz(5.2, 'palhaco', 'feliz'); e.voz(7.4, 'palhaco', 'feliz', 0.7); if (e.em(9.9)) estala(e, g, 0, 'nota');
  },
};

// ---------- brigas ----------
/** Acabaram de virar vizinhos: param, medem um ao outro, e cada um vira a cara para o seu lado. */
export const CARETA: CenaDeCasa = {
  dura: 5, faz(e, g, i) {
    const { t } = e, { p } = g, chega = suave(entre(t, 0.3, 1)), s = i ? -1 : 1, encosta = j(t, 1, 3.1, 0.25), vira = suave(entre(t, 3.2, 3.6));
    e.anda(g, i, s * misturar(1.05, 0.62, chega) * e.lado, 0.05, s * misturar(-1.15, 0.9, vira) * e.lado);
    if (chega > 0 && chega < 1) passos(g, e.elenco[i].tipo, chega * 0.5);
    G.cara(g, 'desconfiado', encosta); p.frente = 0.3 * encosta; p.cabP = -0.1 * encosta; p.amassa = 1 + 0.05 * encosta; G.naCintura(g, encosta);
    // aperta um olho, depois o outro
    const pisca = t > 1.9 && t < 3.1; if (pisca) { G.cara(g, 'bravo'); if ((t * 2.2 + i) % 2 < 1) p.palpE *= 0.3; else p.palpD *= 0.3; } if (vira) hunf(g, vira);
    const { tipo } = e.elenco[i]; e.voz(1.2 + 0.7 * i, tipo, 'fala', 0.6); e.voz(3.25 + 0.2 * i, tipo, 'bravo', 0.6); if (i === 0 && e.cada(1.9, 3, 0.4) >= 0) e.sopro('faisca', 0, 1.35, 0.2, [0, 0.4, 0.4], 0.5);
  },
};
/** O que cada um desenha no balão quando perde a paciência. Sem texto: dá para entender mesmo assim. */
const DESAFOROS: Record<Tipo, readonly NomeDaFigura[]> = {
  robo: ['lixo', 'sucata', 'grafico'], urso: ['sono', 'tapaOuvidos', 'proibido'], palhaco: ['aviso', 'corda', 'festa'], soldado: ['multa', 'proibido', 'aviso'], mecanico: ['parede', 'martelo', 'proibido'],
  boneca: ['lixo', 'esponja', 'proibido'], carrinho: ['relogio', 'aviso', 'raio'], articulado: ['gravando', 'estrela', 'proibido'], massinha: ['coracao', 'gosma', 'aviso'], dinossauro: ['cauda', 'raio', 'sucata'],
};
/** Bate-boca: três desaforos para cada lado, cada vez maiores e mais perto. */
export const BATE_BOCA: CenaDeCasa = {
  dura: 8.4, faz(e, g, i) {
    const { t } = e, { p } = g, s = i ? -1 : 1, { tipo } = e.elenco[i], n = Math.floor((t - 0.4) / 1.1), u = ((t - 0.4) % 1.1) / 1.1, fala = n >= 0 && n < 6 && n % 2 === i, k = fala ? j(u, 0, 0.95, 0.12) : 0, sobe = limitar(t / 7, 0, 1), fim = suave(entre(t, 7.1, 7.5));
    e.anda(g, i, s * (0.95 - 0.35 * sobe) * e.lado, 0.05, s * misturar(-1.1, 0.9, fim) * e.lado); G.cara(g, fala ? 'furioso' : 'bravo'); p.boca = fala ? 0.35 + 0.35 * Math.abs(Math.sin(t * 17)) : 0; p.frente = 0.12 + 0.24 * k * (0.6 + sobe); p.amassa = 1 + 0.07 * k * Math.sin(t * 19) * (0.5 + sobe);
    G.mao(g, la(e, i), 0.85, 0.35 + 0.15 * Math.sin(t * 15), 0, k); G.naCintura(g, 1 - k); if (!fala && n >= 0 && n < 6) { p.frente = -0.08 - 0.1 * sobe; p.cabP = 0.12; } if (fim) hunf(g, fim);
    if (fala) { const [x, y, z] = e.cabeca(g, i); e.mostra('balao', DESAFOROS[tipo][Math.floor(n / 2) % 3], x + 0.12 * s * e.lado, y + 0.72 + 0.06 * Math.sin(t * 22) * sobe, z + 0.1, { tam: (0.55 + 0.08 * n) * suave(u / 0.14) * (1 - suave((u - 0.86) / 0.12)), rz: 0.1 * Math.sin(t * 13) * s }); }
    for (let q = i; q < 6; q += 2) e.voz(0.45 + 1.1 * q, tipo, 'bravo', 0.5 + 0.08 * q); e.voz(7.2 + 0.15 * i, tipo, 'bravo', 0.5);
  },
};
/** Nuvem de briga: poeira, estrelas e um sapato que não é de ninguém. Dura até o jogador separar, ou até cansarem. */
export const NUVEM = { entra: 0.9, dura: 9, sai: 1.6 } as const;
/** `solta` é há quanto tempo a nuvem se desfez; negativo enquanto brigam. */
export function nuvem(e: Ensaio, g: G.Gesto, i: number, solta: number): void {
  const { t } = e, { p } = g, L = e.lado, s = i ? -1 : 1, { tipo } = e.elenco[i];
  if (solta >= 0) { // cada um cai sentado do seu lado, e cruza os braços
    const u = suave(entre(solta, 0, 0.5)), h = suave(entre(solta, 0.6, 0.9)); e.anda(g, i, s * misturar(0.2, 1.05, u) * L, 0.05, s * misturar(0, 0.95, h) * L, 0.55 * Math.sin(u * Math.PI)); G.cara(g, 'susto', 1 - h); p.amassa = 1 - 0.2 * Math.max(0, quica(solta - 0.5, 7, 20)) * (solta > 0.5 ? 1 : 0); hunf(g, h); if (!i && e.em(t - solta + e.dt)) e.poeira(0, 0.3, 0.2, 0.7, 10); return;
  }
  const entra = entre(t, 0, NUVEM.entra), a = t * 7.5 + i * Math.PI, dentro = entra >= 1;
  if (!dentro) { e.anda(g, i, s * misturar(1.05, 0.25, entra * entra) * L, 0.05, -s * 1.25 * L); passos(g, tipo, entra * 1.6); G.cara(g, 'furioso'); G.maos(g, 0.5, 0.7, 0.3); }
  else { // de vez em quando um deles põe a cabeça para fora e volta puxado
    const fora = pulso((t + i * 1.3) % 2.6, 1.3, 0.24); e.anda(g, i, 0.42 * Math.cos(a) * L * (1 - fora) + s * 0.72 * fora * L, 0.2 * Math.sin(a), a * (1 - fora) - s * 0.4 * fora, 0.22 * Math.abs(Math.sin(a * 0.7)) + 0.3 * fora); p.rola = 0.6 * Math.sin(a * 0.8) * (1 - fora); G.maos(g, 0.4 * Math.sin(a * 2), 0.7, 0.6); G.cara(g, fora > 0.4 ? 'susto' : 'furioso'); }
  if (i) return;
  const k = suave(entre(t, 0.7, 1.1)); if (k <= 0) return;
  for (let q = 0; q < 15; q++) { const b = q * 2.4 + t * (1.6 + (q % 3) * 0.5), r = 0.5 + 0.3 * ((q * 0.37) % 1), h = 0.32 + 0.95 * ((q * 0.618) % 1), pula = 1 + 0.2 * Math.sin(t * 9 + q); e.poe('tufo', r * Math.cos(b) * 1.25, h, 0.3 + r * Math.sin(b) * 0.6, { tam: 1.25 * k * pula, giro: b, rz: b }); }
  // coisas que voam para fora
  for (let q = 0; q < 3; q++) { const w = 1.5, u = ((t + q * w / 3) % w) / w, n = Math.floor((t + q * w / 3) / w), d = e.acaso(n * 3 + q) * 2 - 1; e.voa((['sapatoVoador', 'parafuso', 'nariz', 'pantufa', 'xicara', 'travesseiro'] as const)[(n * 2 + q) % 6], u, [0, 0.9, 0.35], [1.7 * d, 0, 0.6], 1.3, { tam: 0.75 }, 2); }
  if (e.cada(0.8, 60, 0.16) >= 0) { const d = Math.sin(t * 31); e.sopro(Math.floor(t * 6) % 2 ? 'estrela' : 'poeira', 0.6 * d, 0.9, 0.5, [d, 0.8, 0.5], 1.4); }
  const n = e.cada(0.9, 60, 0.62); if (n >= 0) { e.toca((['toco', 'aperto', 'lata', 'fuic', 'boing', 'plop'] as const)[n % 6], 0.6, (n * 5) % 9 - 4); if (n % 3 === 0) e.b.voz(e.elenco[(n / 3) % 2].tipo, 'bravo', 0.6); if (n % 4 === 0) e.tremer(0.25); }
}

/** Quem saiu à rua com uma carta na mão, esperando ser atendido. Cada um reclama do seu jeito. */
export function pedinte(g: G.Gesto, tipo: Tipo, t: number): void {
  const { p } = g, u = t % 5, bate = j(u, 3, 4.6, 0.1); G.cara(g, bate ? 'furioso' : 'bravo'); G.encara(g, 0.9); G.mao(g, 1, 0.25, 0.85 + 0.1 * Math.sin(t * 9), 0.2); G.mao(g, 0, 0.08, -0.55, 0.32);
  switch (tipo) {
    case 'urso': p.boca = 0.6 * j(u, 1.2, 2.4, 0.3); if (u > 1.2 && u < 2.4) G.cara(g, 'sono'); p.p1y = 0.12 * Math.max(0, Math.sin(t * 6)); break;
    case 'palhaco': p.mola = 0.14 * Math.abs(Math.sin(t * 5)) + 0.3 * bate; break;
    case 'carrinho': p.roda = Math.sin(t * 2) * 3; p.x = 0.12 * Math.sin(t * 2); p.treme = 0.5 * bate; break;
    case 'massinha': p.alto = 1 + 0.16 * bate - 0.05 * Math.sin(t * 5); p.largo = 1 - 0.08 * bate; break;
    case 'soldado': p.y = 0.12 * Math.abs(Math.sin(t * 6)) * bate; p.cabP += 0.15; break;
    case 'articulado': case 'boneca': p.rola = 0.1 * Math.sin(t * 1.6); p.cabT = 0.14; break;
    case 'dinossauro': p.rabo = 0.8 * Math.sin(t * 6); p.amassa = 1 - 0.05 * Math.abs(Math.sin(t * 5)); break;
    default: p.p1y = 0.14 * Math.max(0, Math.sin(t * 9)); p.treme = 0.4 * bate; p.calor = tipo === 'robo' ? bate : 0;
  }
}
/** Em greve na calçada: placa na mão direita, o resto do corpo de braços cruzados. De vez em quando cada um perde a pose do seu jeito. */
export function grevista(g: G.Gesto, tipo: Tipo, t: number): void {
  const { p } = g, u = t % 7, bate = j(u, 2.2, 3.6, 0.15), cansa = j(u, 4.8, 6.6, 0.25); G.cara(g, 'bravo'); G.mao(g, 1, 0.34, 0.5 + 0.06 * Math.sin(t * 4.2), 0.24); G.mao(g, 0, 0.2, -0.1, -0.3, 0.9); p.amassa = 1 - 0.035 * Math.abs(Math.sin(t * 4.2));
  if (bate > 0) { G.cara(g, 'furioso', bate); p.p1y = 0.14 * bate * Math.max(0, Math.sin(t * 11)); p.treme = 0.35 * bate; }
  if (cansa > 0) { if (tipo === 'urso') { G.cara(g, 'dorme', cansa); p.cabP = -0.3 * cansa; } else if (tipo === 'palhaco') { p.mola = 0.4 * cansa * Math.abs(Math.sin(t * 6)); G.cara(g, 'feliz', cansa); } else if (tipo === 'dinossauro') { G.cara(g, 'susto', 0.6 * cansa); p.rabo = Math.sin(t * 5) * cansa; } else if (tipo === 'articulado' || tipo === 'boneca') { p.rola = 0.14 * cansa; p.cabT = 0.2 * cansa; } else G.encara(g, cansa); }
}
/** O jeito de andar de quem vai aprontar, de quem sai de mal e de quem se divertiu. `d` é a distância andada, em palmos. */
export function andaAssim(g: G.Gesto, tipo: Tipo, d: number, humor: 'sonso' | 'bravo' | 'feliz' | 'normal'): void {
  passos(g, tipo, d); if (humor === 'bravo') { hunf(g, 1); g.p.cabP = 0.12; } else if (humor === 'sonso') { G.cara(g, 'sonso'); g.p.frente += 0.12; g.p.cabY = 0.4 * Math.sin(d * 1.3); G.maos(g, 0.4, -0.1, -0.25, 0.8); } else G.cara(g, humor === 'feliz' ? 'feliz' : 'normal', 0.8);
}

// ---------- a Snow passou por aqui ----------
export type Defesa = 'morto' | 'cataloga' | 'susta' | 'papel' | 'esconde' | 'foge';
/** Como cada um encara uma poodle do tamanho de um prédio. */
export const DEFESA: Record<Tipo, Defesa> = { robo: 'cataloga', urso: 'morto', palhaco: 'susta', soldado: 'papel', mecanico: 'papel', articulado: 'papel', boneca: 'esconde', massinha: 'esconde', dinossauro: 'esconde', carrinho: 'foge' };
/** `t` conta desde que ela chegou perto. `lado` é para que lado da tela ela está. O papel sai da mão no instante `ARREMESSO` de cada volta. */
export const ARREMESSO = { volta: 1.7, sai: 0.62 } as const;
export function defende(e: Ensaio, g: G.Gesto, tipo: Tipo, como: Defesa, t: number, lado: number): void {
  const { p } = g, olha = 0.8 * lado;
  if (como === 'morto') { // deita, prende a respiração, espia com um olho. Nove segundos depois, já é sono de verdade
    const u = suave(t / 0.35), dormiu = t > 5; p.tombaZ = -1.45 * u; p.y = 0.3 * u; if (dormiu) { dorme(e, g, 0); return; } G.cara(g, 'dorme'); G.maos(g, 0.35, 0.1, -0.35, u); const espia = j(t, 2.2, 3.6, 0.1); if (espia) { p.palpD = 0.9 * espia; p.olhoX = lado * 0.8; p.riso = -0.2; } return;
  }
  if (como === 'cataloga') { // mede, confere e carimba: sucata, gênero peludo
    p.giro = olha; const mede = j(t, 0.2, 1.8, 0.2), anota = j(t, 1.8, 3.8, 0.2), u = t % 5; G.cara(g, 'desconfiado', mede); G.mao(g, 0, 0.6, 0.75 * mede, 0.2, mede); G.mao(g, 1, 0.6, -0.5, 0.2, mede); G.cara(g, 'orgulho', anota); if (t > 1.8) { G.mao(g, 0, 0.6, 0, -0.3); G.mao(g, 1, 0.6, 0.06 + 0.06 * Math.sin(t * 22), -0.3); const [x, y, z] = e.mao(g, 0, 0); e.mostra('papel', 'sucata', x, y + 0.08, z + 0.08, { tam: 0.42 }); } if (t > 4) { G.encara(g, j(u, 4, 5, 0.15)); G.cara(g, 'feliz'); } return;
  }
  if (como === 'susta') { // BÓING! Ela adora. Ele tenta de novo
    p.giro = olha; const u = t % 2.2; p.fecha = trilha(u, 0, 0, 0.35, 1, 1, 1, 1.08, 0); p.mola = u > 1.08 ? 1.2 * Math.exp(-(u - 1.08) * 3) * Math.abs(Math.cos((u - 1.08) * 10)) : 0; G.cara(g, u > 1.08 && u < 1.7 ? 'furioso' : 'desconfiado'); G.maos(g, 0.3, 0.85, 0.4, u > 1.08 ? 1 : 0); return;
  }
  if (como === 'papel') { const u = t % ARREMESSO.volta, arma = j(u, 0.1, ARREMESSO.sai, 0.18), joga = j(u, ARREMESSO.sai - 0.08, 1.1, 0.08); p.giro = olha; G.cara(g, 'bravo'); G.mao(g, 1, -0.45, 0.8, 0.15, arma); G.mao(g, 1, 0.95, 0.2, 0, joga); p.frente = -0.2 * arma + 0.3 * joga; p.gira = 0.3 * (arma - joga); G.mao(g, 0, 0.5, 0.1, -0.2); if (arma > 0.3 && u < ARREMESSO.sai) { const [x, y, z] = e.mao(g, 0, 1); e.poe('bolaDePapel', x, y, z, { tam: 1.4 }); } return; }
  // atrás do vizinho de quem não gosta: se alguém tiver de ser levado, que seja ele
  G.cara(g, 'susto'); p.abaixa = 0.35; p.treme = 0.7; G.maos(g, 0.6, 0.1, -0.2); const espia = j(t % 2.4, 1.2, 2.2, 0.12); p.rola = 0.34 * espia * lado; p.cabY = 0.5 * lado * espia; if (espia > 0.5) G.cara(g, t > 5 ? 'sonso' : 'susto'); if (tipo === 'dinossauro') p.rabo = 0.5 * Math.sin(t * 9);
}
/** Pendurado na boca dela. Cada um viaja do seu jeito. */
export function naBoca(e: Ensaio, g: G.Gesto, tipo: Tipo): void {
  const { t } = e, { p } = g, s = Math.sin(t * 7); p.rola = 0.32 * s; p.p1x = 0.3 * Math.sin(t * 9); p.p2x = -0.3 * Math.sin(t * 9);
  if (tipo === 'urso') { G.cara(g, 'dorme'); p.bolha = 0.8; G.maos(g, 0.1, -0.8, 0.2); p.p1x *= 0.2; p.p2x *= 0.2; } else if (tipo === 'robo') { G.cara(g, 'orgulho'); G.mao(g, 0, 0.6, 0, -0.3); G.mao(g, 1, 0.6, 0.06 + 0.06 * Math.sin(t * 22), -0.3); const [x, y, z] = e.mao(g, 0, 0); e.mostra('papel', 'sucata', x, y, z + 0.1, { tam: 0.42 }); } else if (tipo === 'palhaco') { gargalhar(g, t); G.maos(g, 0, 0.8, 0.6); p.mola = 0.4 * Math.abs(s); } else if (tipo === 'boneca' || tipo === 'articulado') { G.cara(g, 'susto'); G.mao(g, 0, 0.1, 0.9, 0.2); G.mao(g, 1, 0.2, 0.5, 0.7); G.encara(g, 0.7); } else { G.cara(g, 'susto'); G.maos(g, 0.2 * s, 0.85, 0.5 + 0.2 * Math.sin(t * 13)); p.roda = t * 20; p.rabo = Math.sin(t * 8); }
}

// ---------- o mecânico em serviço ----------
/** O conserto na rua, em voltas de catorze segundos. `feito` vai de 0 a 1. Na casa de um desafeto ele resmunga, faz corpo mole e escolhe a pior cor. */
export const CORES_DO_REMENDO = { bom: [1, 2, 3, 5], ruim: [6, 7, 6, 4] } as const;
export function consertando(e: Ensaio, g: G.Gesto, feito: number, rancor: boolean): void {
  const { t } = e, { p } = g, u = t % 14, L = e.lado, CADA = rancor ? 2.6 : 1.5, cor = CORES_DO_REMENDO[rancor ? 'ruim' : 'bom'], n = Math.min(11, Math.floor(feito * 12)), peca = (k: number) => `tijolo${cor[k % 4]}` as 'tijolo0';
  em(e, g, 0, 0.62, 0.1, 0.85); e.poe('maleta', 1.15 * L, 0, 0.3, { tam: 0.8, giro: -0.4 });
  for (let k = 0; k < n; k++) e.poe(peca(k + (k >> 2)), (-0.32 + 0.24 * (k % 4) + 0.12 * ((k >> 2) % 2)) * L, 0.02 + 0.185 * (k >> 2), 0.02, { tam: 0.8 });
  const v = (u % CADA) / CADA, trabalha = u < 7.5 || u > 12.6, pega = j(v, 0, 0.42, 0.1), poe = j(v, 0.45, 0.8, 0.1), h = la(e, 0);
  if (trabalha) { G.mao(g, ca(e, 0), 0.45, -0.6, 0.1, pega); G.mao(g, h, 0.8, -0.25 + 0.1 * (n >> 2), 0, poe); p.frente = 0.14 * pega + 0.18 * poe; G.cara(g, rancor ? 'bravo' : 'feliz'); if (poe > 0.4 && v < 0.66) naMao(e, g, 0, h, peca(n), 0, -0.05, 0.02, { tam: 0.8 }); if (e.cada(CADA * 0.66, 1e6, CADA) >= 0 && trabalha) { e.toca('clique', 0.8, rancor ? -5 : (n * 2) % 9); e.sopro(rancor ? 'poeira' : 'estrela', -0.1 * L, 0.3, 0.3, [0, 1, 0.5], 0.6); } return; }
  const w = u - 7.5;
  if (rancor) { // para, olha a casa, desaprova, e continua porque é o trabalho dele
    const nega = j(w, 0.3, 2.4, 0.2), chuta = pulso(w, 3.1, 0.12); G.cara(g, 'bravo'); G.cruza(g, nega); p.cabY = 0.4 * Math.sin(t * 7) * nega; p.p1x = 0.5 * chuta; p.p1y = 0.2 * chuta; const fala = j(w, 0.4, 2.6, 0.12); if (fala > 0.05) { const [x, y, z] = e.cabeca(g, 0); e.mostra('balao', (['lixo', 'cauda', 'proibido'] as const)[Math.floor(t / 14) % 3], x + 0.1, y + 0.75, z, { tam: 0.7 * fala }); } if (e.cada(7.9, 1e6, 14) >= 0) e.b.voz('mecanico', 'bravo', 0.6); if (e.cada(10.55, 1e6, 14) >= 0) e.toca('lata', 0.5); const passa = j(w, 3.6, 5, 0.2); G.cara(g, 'sonso', passa); if (passa) G.encara(g, passa); return;
  }
  // falta uma peça: procura na maleta, no chão, atrás dele. Tira do próprio braço, e nem sente falta
  const olha = j(w, 0, 2.6, 0.2), ideia = j(w, 2.6, 3.4, 0.1), tira = j(w, 3.4, 4.6, 0.12); G.cara(g, 'desconfiado', olha); p.cabP = -0.35 * olha; p.cabY = 0.8 * Math.sin(w * 3) * olha; p.gira = 0.5 * Math.sin(w * 3) * olha; G.mao(g, 1, 0.3, 0.75, -0.2, olha); G.cara(g, 'orgulho', ideia); G.mao(g, 1, 0.1, 1, 0.1, ideia); G.mao(g, 0, 0.75, 0.05, 0, tira); G.mao(g, 1, 0.62, 0.02, -0.55, tira); G.cara(g, 'esforco', tira); if (w > 4) { G.cara(g, 'feliz'); naMao(e, g, 0, 1, 'tijolo2', 0, 0.02, 0.04, { tam: 0.8 }); }
  if (e.cada(7.7, 1e6, 14) >= 0) e.b.voz('mecanico', 'fala', 0.5); if (e.cada(11.5, 1e6, 14) >= 0) { e.toca('plop', 0.8, 4); e.b.voz('mecanico', 'feliz', 0.6); }
}
/** Sem sucata na cidade não há peça: senta no meio-fio ao lado da maleta e espera, olhando para o jogador de vez em quando. */
export function semServico(e: Ensaio, g: G.Gesto): void { const { t } = e, { p } = g, u = t % 7; e.anda(g, 0, 0, 0, 0.15); p.abaixa = 0.8; p.p1x = p.p2x = 0.2; e.poe('maleta', 0.62 * e.lado, 0, 0.1, { tam: 0.8, giro: -0.3 }); G.cara(g, 'triste'); G.mao(g, 1, 0.45, 0.2, -0.35); G.mao(g, 0, 0.45, -0.55, 0); p.cabP = -0.2; const o = j(u, 4, 6, 0.2); G.encara(g, o); if (e.cada(4.2, 1e6, 7) >= 0) e.b.voz('mecanico', 'triste', 0.35); }
/** Em greve, ele cruza os braços sentado no telhado que deveria consertar. */
export function noTelhado(e: Ensaio, g: G.Gesto): void { const { t } = e, { p } = g; e.anda(g, 0, 0, 0, 0.1 * Math.sin(t * 0.4)); p.abaixa = 0.75; G.cruza(g); G.cara(g, 'bravo'); p.p1x = 0.25 + 0.12 * Math.sin(t * 2); p.p2x = 0.25 - 0.12 * Math.sin(t * 2); const o = j(t % 6, 3.6, 5.2, 0.15); G.encara(g, o); if (!o) p.cabY = 0.5; }

// ---------- amigos ----------
/** As cenas curtas de quem se gosta. A chave é a dupla, em ordem alfabética. */
export const AMIGOS: Record<string, readonly [Tipo, Tipo, CenaDeCasa]> = {
  soneca: ['urso', 'massinha', { // ela vira travesseiro. Ele agradece dormindo
    dura: 11, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, vira = suave(entre(t, 2.2, 3)), deita = suave(entre(t, 3.6, 4.3));
      if (i) { if (t < 2) vai(e, g, 1, MARCA.em, -0.15, 0.6, 1.6, 0.25); else em(e, g, 1, -0.15, 0.25, 0.4 - 0.4 * vira); G.cara(g, 'feliz'); p.alto = 1 - 0.52 * vira; p.largo = 1 + 0.35 * vira; const agrada = j(t, 5.4, 10.5, 0.4); G.mao(g, la(e, 1), 0.7, 0.3 + 0.1 * Math.sin(t * 3), 0.1, agrada); if (deita) p.alto -= 0.07 * Math.sin(t * 1.9); e.voz(1.8, 'massinha', 'oi', 0.7); e.som(2.4, 'luva', 0.6); if (e.cada(5.5, 10, 1.8) >= 0) estala(e, g, 1, 'coracao' as 'nota', 0.4); return; }
      if (t < 3.6) { em(e, g, 0, 0.75, 0.2, 0.7); G.cara(g, 'sono'); p.rola = 0.14 * Math.sin(t * 1.7) * L; p.cabP = -0.2 * j(t, 0.5, 1.4, 0.2) - 0.25 * j(t, 2.4, 3.4, 0.2); } else { em(e, g, 0, misturar(0.75, 0.62, deita), 0.2, 0, 0.32 * deita); dorme(e, g, 0); p.tombaZ = 1.2 * deita * L; const obg = j(t, 7, 9, 0.3); G.mao(g, ca(e, 0), 0.3, 0.9, 0.2, obg); p.riso = 0.4 + 0.5 * obg; } e.som(0.6, 'urBocejo', 0.6); e.som(4.3, 'travesseiro', 0.7); if (e.cada(5, 10.6, 2.4) >= 0) e.toca('ronco', 0.35); e.som(7.2, 'urOi', 0.5, -3);
    },
  }],
  ensaio: ['boneca', 'articulado', { // sessão de fotos: os dois são modelos, e ninguém trouxe o fotógrafo
    dura: 11, faz(e, g, i) {
      const { t } = e, { p } = g, q = Math.floor((t - 1) / 1.5) % 4, u = ((t - 1) % 1.5) / 1.5, k = suave(u / 0.25), fim = t > 7;
      if (!i) { e.poe('tripe', 0, 0, 1.05, { tam: 0.9 }); e.poe('maquina', 0, 0.66, 1.05, { tam: 0.9, giro: Math.PI }); }
      em(e, g, i, i ? -0.62 : 0.62, 0, fim ? 0.75 : [0.3, -0.2, 0.5, 0][q]); G.cara(g, 'orgulho');
      if (!fim && t > 1) { G.mao(g, 0, [0.3, 0, 0.6, 0.1][(q + i) % 4], [0.9, -0.5, 0.4, 0.8][(q + i) % 4], 0.35, k); G.mao(g, 1, [0, 0.5, 0.1, 0.6][(q + i) % 4], [-0.5, 0.7, 0.9, -0.3][(q + i) % 4], 0.4, k); p.rola = [0.12, -0.14, 0.05, 0.16][(q + i) % 4] * k; p.cabT = [0.14, -0.1, 0.2, 0][(q + i) % 4] * k; if (!i && e.cada(1.4, 6.8, 1.5) >= 0) e.sopro('estrela', 0, 1.7, 0.6); }
      // a pausa: os dois olham para a máquina. Quem apertava o botão?
      if (fim) { const olha = j(t, 7, 8.4, 0.12); G.encara(g, olha); G.cara(g, 'desconfiado', olha); const entende = j(t, 8.5, 9.7, 0.15); G.encara(g, entende, true); G.cara(g, 'susto', entende); if (t > 9.7) { G.cara(g, 'orgulho'); em(e, g, i, i ? -0.62 : 0.62, 0, 0.1); G.mao(g, la(e, i), 0.2, 0.85, 0.3); G.mao(g, ca(e, i), 0.1, -0.5, 0.45); } } e.voz(1 + 0.5 * i, e.elenco[i].tipo, 'fala', 0.6); e.voz(8.6 + 0.2 * i, e.elenco[i].tipo, 'susto', 0.6); e.voz(9.9 + 0.3 * i, e.elenco[i].tipo, 'feliz', 0.7);
    },
  }],
  contagem: ['robo', 'mecanico', { // contam parafusos, cada um o seu monte. Quando o número bate, é festa
    dura: 11.5, faz(e, g, i) {
      const { t } = e, { p } = g, n = Math.min(6, Math.floor((t - 0.8) / 0.62)), u = ((t - 0.8) / 0.62) % 1, conta = t > 0.8 && t < 5.1, olha = j(t, 5.2, 6.7, 0.15), festa = t > 6.9, s = i ? -1 : 1;
      if (!i) { e.poe('caixote', 0, 0, 0.42, { tam: 0.72 }); for (let k = 0; k < 6; k++) for (const w of [-1, 1]) e.poe('parafuso', w * (0.14 + 0.1 * (k % 3)), 0.42 + (conta && k === n ? 0.16 * Math.sin(u * Math.PI) : 0) + (festa ? 0.12 * Math.abs(Math.sin(t * 8 + k)) : 0), 0.34 + 0.12 * Math.floor(k / 3), { tam: 0.8 }); }
      em(e, g, i, s * 0.78, 0.1, 0.75); if (conta) { G.mao(g, la(e, i), 0.7, -0.15 + 0.2 * Math.sin(u * Math.PI), -0.05); p.cabP = -0.4; G.cara(g, 'esforco', 0.4); if (!i && e.cada(0.8, 5, 0.62) >= 0) { e.toca('bipMomento', 0.4, n * 2); e.toca('meFala', 0.25, n * 2); } }
      G.encara(g, olha, true); G.cara(g, 'desconfiado', olha * (1 - suave(entre(t, 6.2, 6.4)))); G.cara(g, 'susto', j(t, 6.2, 6.9, 0.1)); if (festa) { dancar(e, g, i, s * 0.85 * e.lado, 0.05, t - 6.9); G.cara(g, 'gargalha'); if (e.cada(7, 11, 0.5) >= 0) estala(e, g, i, 'estrela'); } e.voz(6.95 + 0.2 * i, e.elenco[i].tipo, 'feliz'); if (!i) e.som(6.9, 'tada', 0.7);
    },
  }],
  piada: ['palhaco', 'dinossauro', { // ele entende a piada cinco segundos depois, e a rua treme
    dura: 14, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, ri = t > 8.2;
      if (i) { em(e, g, 1, MARCA.em, 0, 0.8); G.cara(g, 'normal'); const nada = j(t, 3.4, 8, 0.2); p.palpE = p.palpD = t % 1.9 < 0.12 ? 0 : 0.95; p.cabT = 0.12 * nada * Math.sin(t * 0.9); p.rabo = 0.25 * Math.sin(t * 1.4); G.cara(g, 'susto', j(t, 7.8, 8.25, 0.08)); if (ri) { gargalhar(g, t, 1); p.abaixa = 0.3 * Math.abs(Math.sin(t * 3)); p.rabo = 0.9 * Math.sin(t * 9); G.mao(g, 0, 0.5, -0.3, -0.35); p.frente += 0.2 * Math.sin(t * 5); if (e.cada(8.3, 13.4, 0.42) >= 0) { e.tremer(0.8); e.poeira(MARCA.em * L, 0.05, 0.1, 0.5, 5); e.toca('fumf', 0.6, -4); } } e.voz(8.25, 'dinossauro', 'feliz'); e.voz(10.2, 'dinossauro', 'feliz'); e.voz(12, 'dinossauro', 'feliz', 0.7); return; }
      em(e, g, 0, 0.75, 0, 0.6); const conta = j(t, 0.3, 2.6, 0.15), espera = j(t, 3.2, 5.6, 0.2); G.cara(g, 'feliz'); G.maos(g, 0.5, 0.3 + 0.3 * Math.sin(t * 6), 0.3, conta); p.boca = conta * Math.abs(Math.sin(t * 12)) * 0.6; const tada = j(t, 2.6, 3.3, 0.1); p.mola = 0.5 * tada; G.maos(g, 0, 0.8, 0.7, tada); G.cara(g, 'gargalha', tada); // silêncio. Ele olha para a plateia
      G.cara(g, 'sonso', espera); G.encara(g, j(t, 4.3, 5.6, 0.15)); const desiste = j(t, 5.8, 8.1, 0.2); G.cara(g, 'triste', desiste); p.amassa = 1 - 0.12 * desiste; if (t > 5.9 && t < 8.2) em(e, g, 0, 0.75 + 0.2 * suave(entre(t, 5.9, 7)), 0, -0.6); if (ri) { em(e, g, 0, 0.95, 0, 0.7); p.y = 0.26 * Math.abs(Math.sin(t * 7.5)); G.cara(g, t < 9.2 ? 'susto' : 'gargalha'); G.maos(g, 0, 0.7, 0.6); } e.voz(0.4, 'palhaco', 'fala', 0.7); e.voz(1.4, 'palhaco', 'fala', 0.7); e.som(2.6, 'tada', 0.5); e.som(4.4, 'aperto', 0.3, -5); e.voz(6, 'palhaco', 'triste', 0.7); e.voz(9.3, 'palhaco', 'feliz');
    },
  }],
  sinal: ['carrinho', 'soldado', { // sinal verde. Ele arranca para lugar nenhum e volta para o próximo
    dura: 10.5, faz(e, g, i) {
      const { t } = e, { p } = g, L = e.lado, vai1 = entre(t, 3.6, 4.7), volta = entre(t, 5.6, 7);
      if (i) { em(e, g, 1, MARCA.em, 0.05, 0.4); G.cara(g, 'orgulho'); const para = j(t, 0.3, 2.7, 0.15), verde = j(t, 3.2, 4.8, 0.12), confere = j(t, 7.2, 9, 0.2); G.mao(g, la(e, 1), 0.75, 0.4, 0.1, para); G.mao(g, ca(e, 1), 0.1, 1, 0.25, verde); if (para > 0.3) { const [x, y, z] = e.mao(g, 1, la(e, 1)); e.mostra('placa', 'proibido', x, y + 0.2, z + 0.08, { tam: 0.45 }); } if (verde > 0.3) { const [x, y, z] = e.mao(g, 1, ca(e, 1)); e.mostra('placa', 'certo', x, y + 0.2, z + 0.08, { tam: 0.45 }); } G.mao(g, 1, 0.3, 0.7, 0.1, confere); e.voz(0.4, 'soldado', 'fala', 0.7); e.som(3.2, 'assobio', 0.8); e.voz(7.3, 'soldado', 'feliz'); return; }
      const x = t < 5.6 ? 0.5 + 3.4 * vai1 * vai1 : misturar(3.9, 0.5, suave(volta)); e.anda(g, 0, x * L, 0.45, (t < 3 ? -0.6 : volta > 0 && volta < 1 ? -1.35 : t < 5.6 ? 1.35 : -0.5) * L); p.roda = t * (t < 2.7 ? 2 : 22); p.treme = 0.6 * j(t, 1.4, 3.6, 0.2); G.cara(g, t < 3.6 ? 'esforco' : 'gargalha'); if (vai1 >= 1 && volta <= 0) p.y = -9; if (t > 7.1) { G.cara(g, 'feliz'); p.y = 0.16 * Math.abs(Math.sin(t * 6)) * j(t, 7.1, 9.4, 0.2); G.maos(g, 0, 0.8, 0.5, j(t, 7.1, 9.4, 0.2)); } e.som(1.4, 'rosca', 0.5); e.som(3.6, 'buzina', 0.8, 2); if (e.cada(3.6, 4.7, 0.07) >= 0) e.sopro('poeira', x * L, 0.1, 0.45, [-L, 0.4, 0], 1.3); e.som(5.7, 'rosca', 0.5, 3); e.voz(7.2, 'carrinho', 'feliz');
    },
  }],
};
