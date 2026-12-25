// Partituras: que som toca em que instante de cada animação. Os tempos vêm das próprias animações.
import { ENCONTRO as E } from '../cena/encontro';
import { PASSADA } from '../bonecos/bolinhas/modelo';
import { AGARRA, BATE1, BATE2, BATIDA, BOING, CORDA, ESPIA, LANCES, PARADA, PASSOS, QUEDAS, RECOLHE, SAI, SAIDA, SOLTA, VOLTA1, VOLTA2, voltasDaCorda } from '../bonecos/palhaco/animacoes';
import type { Anim, Tela } from '../cena/mundo';
import { TAU } from '../nucleo/matematica';
import { CAIXINHA } from './musica';
import type { NomeSom } from './receitas';

export interface Evento {
  t: number;
  som?: NomeSom;
  vol?: number;
  tom?: number;
  abafado?: boolean;
  /** Corta (false) ou devolve (true) a bandinha. */
  musica?: boolean;
  /** Cala sons que ainda estão tocando. */
  cala?: NomeSom[];
  /** Treme a câmera. */
  treme?: number;
  /** Atraso depois do instante t. Serve para o som que sobra quando a cena já acabou. */
  depois?: number;
}
const s = (t: number, som: NomeSom, vol = 1, mais: Partial<Evento> = {}): Evento => ({ t, som, vol, ...mais });
const repetir = (n: number, f: (i: number) => Evento | Evento[]): Evento[] => Array.from({ length: n }, (_, i) => f(i)).flat();

/** Quatro patas a galope: duas da frente, duas de trás. `vol` recebe o instante. */
function galope(de: number, ate: number, vol: (t: number) => number): Evento[] {
  const ciclo = TAU / PASSADA, saida: Evento[] = [];
  for (let k = Math.floor(de / ciclo); k * ciclo < ate; k++)
    [2.6, 3.1, 5.6, 6.02].forEach((f, i) => { const t = k * ciclo + f / PASSADA; if (t >= de && t < ate) saida.push(s(t, 'patinha', vol(t), { tom: [0, 2, -4, -2][i] })); });
  return saida;
}

type Partitura = (volta: number) => Evento[];

const palhaco: Partial<Record<Anim, Partitura>> = {
  surpresa: () => [s(0, 'tampaAbre', 0.9), s(0, 'boingGrande', 1, { treme: 1.6 }), s(0.06, 'tada', 1.1), { t: 1.6, musica: true }],
  parado: (volta) => [
    s(0.75, 'cantarola'),
    ...repetir(6, (i) => s((i + 1.5) / 1.9, 'pezinho', i % 2 ? 0.8 : 1)),
    ...(volta % 2 ? [
      // soluço
      s(5.0, 'soluco'), s(5.02, 'boing', 0.35, { tom: 4 }), s(6.55, 'soluco', 1), s(6.57, 'boing', 0.4, { tom: 5 }), s(8.55, 'soluco', 1), s(8.57, 'boing', 0.8), s(9.35, 'risadinha', 0.9),
    ] : [
      s(4.3, 'rangido', 0.8, { tom: 2 }), s(5.35, 'rangido', 0.9), s(6.3, 'rangido', 1, { tom: -3 }),
      s(7.34, 'clique', 1.4, { tom: 7 }), s(7.74, 'clique', 1.4, { tom: 4 }),
      s(8.4, 'boing', 1.15), s(8.46, 'opa'), s(9.25, 'risadinha'),
    ]),
  ],
  andando: () => [
    s(SAIDA - 0.03, 'ue'), s(SAIDA + 0.02, 'boing', 0.6, { tom: -3 }),
    ...repetir(Math.floor((PARADA - SAIDA) * PASSOS), (i) => s(SAIDA + (i + 1) / PASSOS, 'sapato', 0.85 + 0.15 * (i % 2), { tom: i % 2 ? -4 : 0 })),
    s(2.7, 'ai', 0.8),
    s(PARADA, 'freada', 0.8, { tom: 3, musica: false }), s(PARADA + 0.05, 'boing', 1.25, { tom: -5 }), s(PARADA + 0.12, 'opa'),
    s(PARADA + 1.18, 'luva', 1.2), s(PARADA + 1.95, 'luva', 1), s(PARADA + 1.42, 'dica'), { t: PARADA + 2.4, musica: true },
  ],
  trabalhando: () => {
    // a melodia sobe junto com a confiança dele
    const notas = [0, 4, 7, 4, 0, 4, 7, 12, 2, 5, 9, 5, 2, 5, 9, 14, 4, 7, 12, 16];
    return [
      ...repetir(LANCES, (i) => s(0.6 + i * BATIDA, 'gude', 0.7 + 0.3 * (i / LANCES), { tom: notas[i % 20] - 7 })),
      s(3.35, 'cantarola', 0.9),
      { t: 0.6 + LANCES * BATIDA, musica: false }, s(0.6 + LANCES * BATIDA + 0.02, 'disparada', 0.6), s(0.6 + LANCES * BATIDA + 0.1, 'tada', 1.1),
      ...QUEDAS.flatMap((q, i) => [s(q, 'cabecada', 1, { tom: -3 * i, treme: 0.3 }), s(q + 0.03, 'boingFundo', 0.75, { tom: -2 * i })]),
      s(QUEDAS[0] + 0.12, 'ai', 0.9),
      s(QUEDAS[2] + 0.42, 'tampaFecha', 0.8), s(QUEDAS[2] + 1.02, 'tampaAbre', 0.7), s(QUEDAS[2] + 1.22, 'dica', 1.1, { abafado: true }),
      s(QUEDAS[2] + 2.05, 'boing', 1), s(QUEDAS[2] + 2.25, 'risadinha'), { t: QUEDAS[2] + 2.6, musica: true },
    ];
  },
  reclamando: () => [
    s(0.1, 'resmungo', 1.05), { t: 2.4, musica: false }, s(2.47, 'hunf', 1.1),
    s(BATE1 + 0.05, 'tampaFecha', 1, { treme: 0.4 }), s(BATE1 + 0.12, 'resmungo', 0.8, { abafado: true }),
    ...repetir(2, (i) => s(BATE1 + (i + 0.5) / 3.2, 'pezinho', 1.2)),
    { t: VOLTA1, cala: ['resmungo'] }, s(VOLTA1, 'boing', 1.2, { tom: -3 }), s(VOLTA1, 'tampaAbre', 0.8),
    s(4.8, 'clique', 1.3, { tom: 5 }), s(5.32, 'clique', 1.3, { tom: 2 }),
    s(BATE2 + 0.05, 'tampaFecha', 1.2, { tom: -2, treme: 0.7 }), s(BATE2 + 0.32, 'tremelique', 1), s(BATE2 + 0.36, 'resmungo', 0.9, { abafado: true, tom: 3 }),
    { t: BATE2 + 1.72, cala: ['resmungo', 'tremelique'] },
    s(VOLTA2, 'boingGrande', 0.95, { treme: 1.4 }), s(VOLTA2 + 0.1, 'grito', 0.7), s(VOLTA2 + 0.3, 'chapeuCai', 0.9),
    s(9.15, 'suspiro', 1.05), s(10.35, 'boingFundo', 0.35), { t: 11.3, musica: true }, s(11.4, 'boing', 0.6, { tom: 2 }),
  ],
  piada: () => {
    const cliques: Evento[] = [], notas: Evento[] = [];
    // a manivela gira e o som sai do ângulo dela, não do relógio
    let proxClique = 0.125, proxNota = 0;
    for (let t = CORDA[0]; t <= CORDA[1] + 0.001; t += 0.002) {
      const v = voltasDaCorda(t);
      if (v >= proxClique) { cliques.push(s(t, 'catraca', 0.55 + 0.25 * (cliques.length % 2))); proxClique += 0.125; }
      if (v >= proxNota * 0.25 + 0.02 && proxNota < CAIXINHA.length) { notas.push(s(t, 'caixinha', 1, { tom: CAIXINHA[proxNota] - 72 })); proxNota++; }
    }
    return [
      { t: 0.3, musica: false }, s(0.36, 'tampaAbre', 0.5), s(0.82, 'luva', 1.1), s(0.98, 'luva', 0.9), s(1.12, 'luva', 1.1),
      ...cliques, ...notas,
      s(5.1, 'dica', 0.8, { abafado: true }), s(5.88, 'tampaFecha', 0.45),
      // silêncio. Só o pé
      s(6.69, 'pezinho', 1.4), s(6.99, 'pezinho', 1.4),
      s(ESPIA, 'tampaAbre', 0.4), s(7.68, 'clique', 1.3, { tom: 7 }), s(8.05, 'clique', 1.3, { tom: 4 }), s(8.54, 'tampaFecha', 0.35),
      s(SAI, 'tampaAbre', 0.9), s(SAI + 0.45, 'ue', 1.1),
      s(BOING, 'boingGrande', 1.15, { treme: 2.4 }), s(BOING, 'tampaAbre', 0.6), s(BOING + 0.14, 'grito', 0.72), s(BOING + 0.5, 'chapeuCai', 0.9),
      { t: AGARRA, cala: ['boingGrande', 'grito'] }, s(AGARRA, 'luva', 1.6),
      s(SOLTA, 'boing', 1, { tom: -7 }), s(SOLTA + 0.35, 'suspiro', 0.95),
      s(RECOLHE + 0.48, 'tampaFecha', 0.9),
      ...repetir(3, (i) => [s(14.35 + ((i + 1) * Math.PI) / 9.2, 'boingFundo', 0.95 - 0.25 * i, { abafado: true, tom: -i }), s(14.35 + ((i + 1) * Math.PI) / 9.2, 'sapato', 0.6 - 0.15 * i, { tom: -i })]),
      // a cena já acabou, a mola não
      s(15.4, 'boing', 0.55, { depois: 1.15, tom: -2, abafado: true }), s(15.4, 'boing', 0.3, { depois: 2.6, tom: -4, abafado: true }), { t: 15.45, musica: true },
    ];
  },
};

const bolinhas: Partial<Record<Anim, Partitura>> = {
  parado: (volta) => [s(0.5, 'arfar', 0.9), s(volta % 2 ? 3.85 : 2.28, 'ganido', 0.8), s(5.4, 'arfar', 0.8)],
  correr: (volta) => [...galope(0, TAU / PASSADA, () => 1), ...(volta % 6 === 1 ? [s(0.05, 'panico', 0.75)] : [])],
  latir: () => [s(0.555, 'latido', 0.85), s(1.105, 'latido', 0.95), s(1.655, 'latido', 1.15), s(1.97, 'aperto', 0.75, { tom: -5 }), s(2.42, 'ganido', 1)],
  coco: () => [
    ...galope(0, 1.1, () => 0.6), s(0.2, 'farejar', 1.1), { t: 1.5, musica: false },
    s(1.78, 'esforco', 1), s(3.34, 'esforco', 1.1, { tom: 3 }),
    // ela percebeu que tem gente olhando: silêncio entre um e outro
    s(3.74, 'ploft', 1.1), s(4.35, 'ganido', 0.8, { tom: -3 }), { t: 4.75, musica: true },
    ...repetir(8, (i) => s(4.84 + i * 0.157, 'chuteDeGrama', 0.7 + 0.3 * (i % 2))), s(6.45, 'latido', 0.7, { tom: 2 }), s(7.0, 'arfar', 1),
  ],
  petisco: () => [
    s(0.12, 'ganido', 0.9, { tom: 2 }), s(0.55, 'petiscoCai', 1), s(0.9, 'petiscoCai', 0.6, { tom: 2 }), s(1.25, 'petiscoCai', 0.35, { tom: 4 }), s(1.4, 'patinha', 0.8),
    s(1.84, 'nhac', 0.9), ...[2.05, 2.4, 2.77, 3.14, 3.51].map((t, i) => s(t, 'croc', 0.95 - 0.1 * i, { tom: -i * 0.7 })), s(3.8, 'glup', 1.1), s(4.6, 'ganido', 1),
  ],
  roubo: () => [
    ...galope(0.05, 1.4, (t) => 0.25 + 0.7 * (t / 1.4)), s(1.38, 'freada', 1), s(1.45, 'panico', 0.9), s(1.95, 'panico', 0.8, { tom: 2 }),
    { t: 2.2, musica: false }, s(2.26, 'nhac', 1.1, { treme: 0.8 }),
    // silêncio: ela olha para você com a casa na boca. Alguém mora ali
    s(3.35, 'panico', 0.55, { tom: 4 }),
    s(4.0, 'patina', 1), s(4.4, 'disparada', 1.1), { t: 4.45, musica: true },
    ...galope(4.42, 5.9, (t) => Math.max(0.08, 1 - (t - 4.42) / 1.5)), s(5.7, 'panico', 0.6), s(6.35, 'panico', 0.4, { tom: 3 }),
  ],
};

const juntos: Partial<Record<Anim, Partitura>> = {
  parado: palhaco.parado,
  encontro: () => [
    ...galope(0.05, E.chega, (t) => 0.3 + 0.7 * (t / E.chega)), s(E.chega - 0.05, 'freada', 0.9), { t: E.chega + 0.1, musica: false },
    s(E.cheira + 0.15, 'farejar', 1.2), s(2.5, 'farejar', 1.3), s(E.pezinho + 0.12, 'pezinho', 1.3), s(E.pezinho + 0.36, 'pezinho', 1.3), s(3.55, 'ganido', 1),
    // quase um segundo de nada
    s(E.bu, 'tampaAbre', 0.9), s(E.bu, 'boingGrande', 0.95, { treme: 2 }), s(E.bu + 0.05, 'tada', 1.1), s(E.bu + 0.08, 'aperto', 1, { tom: 5 }), s(E.bu + 0.44, 'patinha', 1.4, { tom: -5 }),
    s(E.ri - 0.05, 'risada', 1.1),
    ...E.latidos.flatMap((t, i) => [s(t - 0.045, 'latido', 1 + 0.12 * i, { tom: -i * 0.6, treme: 0.4 + 0.4 * i }), s(t + 0.02, 'boing', 0.5 + 0.15 * i, { tom: 2 - 2 * i })]),
    { t: E.latidos[0], cala: ['risada', 'boingGrande'] }, s(E.latidos[2] + 0.2, 'grito', 0.55), s(E.latidos[2] + 0.22, 'aperto', 0.8, { tom: -6 }), s(E.latidos[2] + 0.38, 'chapeuCai', 0.8),
    s(E.convite + 0.1, 'risadinha', 1), s(9.6, 'ganido', 1), s(10.45, 'farejar', 1.1),
    s(E.morde, 'buzina', 1.2), s(E.morde + 0.02, 'nhac', 0.5), ...E.puxoes.map((t, i) => s(t, 'buzina', 0.8, { tom: 2 * (i + 1) })), s(E.morde + 0.1, 'rangido', 1.1, { tom: 3 }),
    s(E.solta, 'ploft', 1, { tom: 5 }), s(E.solta + 0.02, 'boing', 1.2, { tom: -4 }), s(E.solta + 0.1, 'ai', 1),
    // mostra o troféu para você
    s(E.exibe + 0.12, 'buzina', 0.8, { tom: 4 }), s(E.exibe + 0.36, 'buzina', 0.8, { tom: 7 }),
    // vai embora buzinando no ritmo do galope
    s(E.foge - 0.1, 'disparada', 0.9), ...galope(E.foge, E.foge + 1.2, (t) => Math.max(0.06, 1 - (t - E.foge) / 1.2)),
    ...repetir(4, (i) => s(E.foge + 0.12 + (i * TAU) / PASSADA, 'buzina', 0.8 * 0.62 ** i, { tom: i % 2 ? 5 : 2 })),
    s(E.procura + 0.05, 'luva', 1.2), s(E.procura + 0.2, 'luva', 1.2), s(E.procura + 0.35, 'luva', 1.2), s(E.encara, 'hunf', 1),
    s(E.novo, 'ploft', 0.8, { tom: 8 }), s(E.novo + 0.1, 'buzina', 0.9, { tom: 7 }), s(E.novo + 0.5, 'tada', 0.8), { t: E.novo + 0.7, musica: true },
    s(E.fim - 0.05, 'buzina', 0.12, { depois: 1.4, tom: 3 }),
  ],
};

const TODAS: Record<Tela, Partial<Record<Anim, Partitura>>> = { palhaco, bolinhas, juntos };

/** Eventos de uma volta da animação, em ordem. */
export const partitura = (tela: Tela, anim: Anim, volta = 0): Evento[] => (TODAS[tela][anim]?.(volta) ?? []).sort((a, b) => a.t - b.t);
