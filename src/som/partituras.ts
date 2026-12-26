// Partituras: que som toca em que instante de cada animação. Os tempos vêm das próprias animações.
import { CORO } from '../cena/coro';
import { ENCONTRO as E } from '../cena/encontro';
import { DESFEITA, PASSADA } from '../bonecos/snow/modelo';
import { ANDA, CARIMBADAS, CARIMBO, CHAMA, MULTA, PARA_DE_DANCAR, PILHA, RADIO, RAIVA, REV, carimbaVidro } from '../bonecos/robo/tempos';
import { ABRACO, BOCEJO, COCHILO, PENA, QUEIXA, RONCO, SONAMBULO, TONTO_URSO, VARRE } from '../bonecos/urso/tempos';
import { AGARRA, BATE1, BATE2, BATIDA, BOING, CORDA, ESPIA, LANCES, PARADA, PASSOS, QUEDAS, RECOLHE, SAI, SAIDA, SOLTA, VOLTA1, VOLTA2, voltasDaCorda } from '../bonecos/palhaco/animacoes';
import { BRONCA, PLACA, TONTO_PALHACO } from '../bonecos/palhaco/tempos';
import type { Anim, Tela } from '../cena/mundo';
import { RONCOS_DA_CAIXA, SEQUESTRO as Q } from '../cena/sequestro';
import { LINHAS_DA_MULTA, linhaImpressa } from '../bonecos/robo/cenas';
import { TAU } from '../nucleo/matematica';
import { sacudida } from './fala';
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
  /** A bandinha perde a força e para, como fita no fim da pilha. Em segundos. */
  derrete?: number;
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

/** `volta` conta as repetições seguidas; `vez`, todas as vezes que a animação já apareceu. */
type Partitura = (volta: number, vez: number) => Evento[];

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

Object.assign(palhaco, {
  // silêncio, uma respirada, e o rosto dele está no vidro
  bronca: () => {
    const Q = BRONCA;
    return [
      { t: 0.05, musica: false }, s(Q.hunf, 'hunf', 1.1), s(Q.agacha, 'rangido', 1.2, { tom: 2 }), s(Q.vidro - 0.16, 'boing', 1.2, { tom: 3 }),
      s(Q.vidro, 'vidroToc', 1.3), s(Q.vidro + 0.01, 'buzina', 0.8, { tom: -4 }), s(Q.fala, 'bronca', 1.15), { t: Q.toques[0] - 0.08, cala: ['bronca'] },
      // cada batida do dedo é uma sílaba
      s(Q.toques[0] - 0.01, 'nanao', 1.15), ...Q.toques.map((q, i) => s(q, 'vidroToc', 0.85, { tom: 4 + i })),
      ...Q.range.map((q, i) => s(q, 'rangido', 1 + 0.25 * i, { tom: 4 * i, treme: 0.1 })), s(Q.percebe + 0.12, 'ue', 0.9, { tom: -2 }),
      s(Q.solta, 'boingGrande', 1.15, { treme: 1.8 }), s(Q.solta + 0.02, 'grito', 0.6), s(Q.solta, 'esfrega', 0.7), { t: Q.fecha, cala: ['grito', 'boingGrande'] }, s(Q.fecha, 'tampaFecha', 1.2, { treme: 0.8 }), s(Q.fecha + 0.12, 'ai', 0.9, { abafado: true }),
      s(Q.dedo, 'tampaAbre', 0.4), s(Q.dedo + 0.22, 'nanao', 0.6, { abafado: true, tom: 2 }), s(Q.some + 0.08, 'tampaFecha', 0.5, { tom: 3 }),
      s(Q.volta, 'tampaAbre', 0.7), s(Q.volta + 0.06, 'boing', 0.8), s(Q.volta + 0.55, 'hunf', 1), { t: Q.fim - 0.3, musica: true },
    ];
  },
  placa: () => {
    const Q = PLACA;
    return [
      s(Q.suspira, 'suspiro', 1, { musica: false }), s(Q.desce + 0.05, 'rangido', 0.9, { tom: -3 }), s(Q.fecha - 0.02, 'tampaFecha', 0.9),
      s(Q.mao, 'tampaAbre', 0.45), s(Q.mao + 0.1, 'luva', 1.2), s(Q.pendura, 'toco', 0.9), s(Q.pendura + 0.35, 'toco', 0.35, { tom: 3 }), s(Q.solta + 0.1, 'tampaFecha', 0.5, { tom: 2 }),
      // fechado. Ninguém
      s(Q.espia, 'tampaAbre', 0.4), s(Q.confere + 0.02, 'clique', 1.3, { tom: 6 }), s(Q.confere + 0.36, 'clique', 1.3, { tom: 3 }), s(Q.confere + 0.55, 'dica', 0.75, { abafado: true }), s(Q.some, 'tampaFecha', 0.35),
      s(Q.volta, 'tampaAbre', 0.4), s(Q.vira + 0.05, 'gude', 0.9), s(Q.vira + 0.3, 'toco', 0.8, { tom: 5 }),
      s(Q.abre, 'boingGrande', 0.9, { treme: 1.1 }), s(Q.abre, 'tampaAbre', 0.8), s(Q.abre + 0.06, 'tada', 1.15), s(Q.abre + 0.95, 'risadinha', 0.9), { t: Q.abre + 1, musica: true },
    ];
  },
  tonto: () => [
    s(0.02, 'tontura', 1), s(0.35, 'boingFundo', 0.6), s(1.2, 'boingFundo', 0.5, { tom: -2 }), ...TONTO_PALHACO.soluco.map((q, i) => s(q, 'soluco', 1.1, { tom: 3 * i })), s(2.75, 'ue', 0.8, { tom: -4 }),
    { t: TONTO_PALHACO.sacode, cala: ['tontura'] }, s(TONTO_PALHACO.sacode, 'tremelique', 0.7, { tom: 5 }), s(TONTO_PALHACO.sacode + 0.65, 'hunf', 1),
  ],
} satisfies Partial<Record<Anim, Partitura>>);

const snow: Partial<Record<Anim, Partitura>> = {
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
  desfeita: () => {
    const D = DESFEITA;
    return [
      { t: 0.02, musica: false }, s(D.encara + 0.35, 'bufo', 1), ...galope(D.vira, D.vira + 0.5, () => 0.7),
      // de costas, uma olhada por cima do ombro: ela está medindo a distância
      s(D.espia + 0.12, 'ganido', 0.5, { tom: -5 }),
      ...repetir(9, (i) => s(D.chuta + 0.04 + i * 0.157, 'chuteDeGrama', 0.9 + 0.3 * (i % 2))), ...D.bate.map((q, i) => s(q, 'torrao', i === 4 ? 1.3 : 0.8 + 0.08 * i, { tom: i === 4 ? -4 : i % 2 ? 2 : 0 })),
      s(D.confere + 0.2, 'bufo', 0.8, { tom: 2 }), ...galope(D.volta, D.volta + 0.5, () => 0.6), s(D.volta + 0.75, 'latido', 0.6, { tom: 3 }), s(D.volta + 1.15, 'arfar', 1), { t: D.volta + 0.9, musica: true },
    ];
  },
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

const urso: Partial<Record<Anim, Partitura>> = {
  parado: (_, vez) => {
    if (vez % 2) {
      const R = BOCEJO;
      return [
        s(R.abre - 0.02, 'urBocejo'), s(R.engole - 0.31, 'fup', 1.05), { t: R.engole - 0.01, cala: ['urBocejo'], musica: false },
        // mastiga o pompom sem saber o que é
        ...R.mastiga.map((q) => s(q, 'urNhom')), s(R.olha + 0.05, 'urHum', 1.1, { abafado: true }),
        ...R.puxa.flatMap((q, i) => [s(q, 'esticaPano', 1, { tom: 3 * i }), s(q + 0.02, 'urForca', 0.9, { abafado: true, tom: 2 * i })]),
        s(R.solta, 'plop', 1.1), s(R.solta + 0.08, 'urAcordou', 0.7), s(R.bate, 'tapinha', 1.4), s(R.bate + 0.02, 'fuic', 0.55, { tom: 4 }),
        s(R.tosse, 'urForca', 0.7, { tom: 5 }), s(R.tosse + 0.05, 'fumf', 0.35, { tom: 5 }), { t: R.tosse + 0.6, musica: true },
        s(R.outro, 'urBocejo', 0.55, { tom: -1, abafado: true }), s(R.tapa, 'tapinha', 0.8),
      ];
    }
    const R = COCHILO;
    return [
      s(R.roncos[0], 'ronco', 0.95), s(R.acorda - 0.04, 'ploc', 0.8, { cala: ['ronco'] }), s(R.acorda, 'urAcordou', 0.9), s(R.disfarca + 0.2, 'urTudoBem', 0.9),
      s(R.tomba + 0.3, 'rosna', 0.7), s(R.roncos[1], 'ronco'), s(R.roncos[2], 'ronco', 1.05),
      // a bolha estoura. Ele percebe o ângulo, e ninguém respira
      s(R.ploc, 'ploc', 1.1, { cala: ['ronco'], musica: false }), s(R.chao, 'fumf', 1.1, { treme: 1 }), s(R.chao + 0.04, 'fuic', 0.6), s(R.roncos[3] + 0.12, 'ronco', 0.9),
      { t: R.levanta, cala: ['ronco'] }, s(R.levanta, 'chocalho', 1), s(R.levanta + 0.7, 'urHum', 0.6), { t: R.levanta + 0.6, musica: true },
    ];
  },
  andando: () => {
    const R = SONAMBULO;
    return [
      ...[0.05, 1.95, 3.85, 5.75].map((q, i) => s(q, 'ronco', 0.8 + 0.06 * i)),
      ...repetir(5, (i) => s(R.sai + (i + 1) * R.D - 0.05, 'passoFofo', 1, { tom: i % 2 ? -3 : 0 })),
      s(R.tomba + 0.1, 'rosna', 0.75), s(R.chao, 'fumf', 1.05, { treme: 0.9 }),
      // deitado, as pernas não ficaram sabendo
      ...repetir(8, (i) => [s(R.chao + 0.3 + i * R.D * 0.92, 'varrida', 0.45, { tom: i % 2 ? -4 : -1 }), s(R.chao + 0.45 + i * R.D * 0.92, 'passoFofo', 0.6)]),
      { t: R.para, musica: false, cala: ['varrida', 'passoFofo'] }, s(R.ultimo + 0.3, 'passoFofo', 1.5, { tom: 3 }), s(R.para + 0.35, 'ronco', 0.7),
      s(R.coca, 'cocaPano', 1), s(R.coca + 0.15, 'urSonho', 0.9), s(R.levanta, 'chocalho', 1), { t: R.levanta + 0.4, musica: true },
    ];
  },
  trabalhando: () => {
    const R = VARRE;
    return [
      s(0.05, 'surge', 0.9), ...R.golpes.map((q, i) => s(q + 0.18, 'varrida', 1 - 0.16 * i, { tom: -i })), s(R.golpes[1] + 0.35, 'urSonho', 0.7), s(R.golpes[3] - 0.5, 'urBocejo', 0.35, { tom: 1 }),
      s(R.encosta - 0.05, 'urContente', 0.7), ...R.roncos.map((q, i) => s(q, 'ronco', 0.9 + 0.15 * i)),
      // o apito do ronco devolve o monte inteiro
      s(R.sopra, 'folhasVoam', 1.1), s(8.9, 'ronco', 0.8), s(R.escorrega, 'esticaPano', 0.45, { tom: 4 }), s(R.toc, 'vassouraCai', 1.1, { treme: 0.4, musica: false }),
      { t: R.abre, cala: ['ronco'] }, s(R.abre + 0.05, 'ploc', 0.7), s(R.olha + 0.05, 'urUe', 1),
      s(R.chao, 'fumf', 1.15, { treme: 1.1 }), s(R.chao + 0.03, 'fuic', 0.7), s(R.chao + 0.12, 'ronco', 0.8), { t: R.levanta, cala: ['ronco'] }, s(R.levanta, 'chocalho', 0.9), { t: R.levanta + 0.5, musica: true },
    ];
  },
  reclamando: () => {
    const R = QUEIXA;
    return [
      s(R.peito + 0.1, 'urAcordou', 0.9, { tom: -2 }), s(R.bocejo - 0.02, 'urBocejo', 1.05), s(R.tapa, 'tapinha', 1.3, { cala: ['urBocejo'] }),
      // cada sacudida do dedo é uma sílaba, e a corda vai acabando
      s(R.denovo, 'urQueixa', 1.05), ...[1, 3, 5].map((k) => s(R.denovo + sacudida(k), 'passoFofo', 1.5 - 0.15 * k, { treme: 0.15 })),
      { t: R.para, musica: false }, s(R.ronco, 'ronco', 0.95), s(R.encosta, 'ploc', 1, { cala: ['ronco'] }), s(R.lembra, 'urAcordou', 1),
      // bravo com o quê, mesmo?
      s(R.esquece + 0.05, 'urUe', 0.95), s(R.tudobem + 0.1, 'urTudoBem', 1.05), s(R.tudobem + 0.62, 'fuic', 0.5, { tom: -2 }), { t: R.tudobem + 0.7, musica: true },
    ];
  },
  piada: (_, vez) => {
    const R = PENA;
    return [
      s(R.boanoite, 'urOi', 0.95), s(R.cai, 'rosna', 0.8), s(R.chao, 'fumf', 0.95, { treme: 0.7 }), ...R.roncos.map((q, i) => s(q, 'ronco', 0.85 + 0.12 * i)),
      s(R.entra - 0.18, 'fup', 0.5, { tom: 9, musica: false }), s(R.entra, 'ploc', 0.7, { cala: ['ronco'] }),
      ...R.ah.map((q, i) => s(q, 'urAh', 0.75 + 0.2 * i, { tom: [0, 2, 5][i] })), s(R.alarme + 0.12, 'urTudoBem', 0.85),
      s(R.tchum, 'tchum', 1.15, { treme: 2.6 }), s(R.volta - 0.42, 'chapeuCai', 0.75, { tom: -3 }), s(R.chao2, 'fumf', 1.3, { treme: 1.8 }), s(R.chao2 + 0.03, 'fuic', 1), s(R.chao2 + 0.1, 'chocalho', 0.45),
      // a pena volta. O espirro também, quando a cena já acabou
      s(R.percebe + 0.15, 'urAh', 0.9), ...(vez % 2 ? [] : [s(15.1, 'tchum', 0.4, { depois: 1.1, tom: 3, abafado: true })]), { t: 15.15, musica: true },
    ];
  },
  abraco: () => {
    const R = ABRACO;
    return [
      s(R.olha, 'urTudoBem', 1, { musica: false }), s(R.abre, 'urOi', 0.7), s(R.vai + 0.08, 'passoFofo', 1.2), s(R.vai + 0.3, 'passoFofo', 1.3, { tom: -2 }),
      s(R.gruda, 'abracaVidro', 1.1, { treme: 1.3 }), s(R.gruda + 0.25, 'urContente', 1), ...R.tapinhas.flatMap((q, i) => [s(q + 0.1, 'tapinha', 1.2, { tom: i }), s(q + 0.1, 'vidroToc', 0.22, { tom: -5 })]),
      s(R.dorme, 'ronco', 0.95), s(R.desce[0] + 0.03, 'escorrega', 0.9), s(R.desce[1], 'escorrega', 1, { tom: -3 }), { t: R.some, cala: ['ronco'] },
      s(R.fumf, 'fumf', 1.1, { treme: 0.6 }), s(R.fumf + 0.05, 'fuic', 0.5), s(R.ronco, 'ronco', 0.8), { t: R.ronco + 1.2, musica: true },
    ];
  },
  tonto: () => [s(0, 'tontura', 0.9), ...repetir(4, (i) => s(0.3 + i * 0.6, 'passoFofo', 1.1, { tom: [0, -3, 2, -2][i] })), s(TONTO_URSO.senta + 0.22, 'fumf', 0.9), s(TONTO_URSO.senta + 0.26, 'fuic', 0.6), s(TONTO_URSO.dorme, 'ronco', 0.9)],
  guarda: () => repetir(3, (i) => s(i * RONCO, 'ronco', 0.9)),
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

const robo: Partial<Record<Anim, Partitura>> = {
  parado: (_, vez) => vez % 2 ? [
    // a antena pega uma música e só ela toca
    s(RADIO.chia, 'chiadoDeRadio', 1, { musica: false }), ...repetir(3, (i) => s(RADIO.chia + 0.25 + i * 0.27, 'botao', 1.2, { tom: i * 2 })),
    s(RADIO.toca, 'radinho', 1.05), ...repetir(RADIO.passos, (i) => s(RADIO.toca + i * RADIO.batida + 0.02, i % 2 ? 'servo' : 'passoLata', i % 2 ? 0.7 : 0.55, { tom: i % 4 })),
    { t: PARA_DE_DANCAR, cala: ['radinho'] }, s(PARA_DE_DANCAR, 'botao', 1.5, { tom: -5 }),
    // silêncio: ele percebe que tem plateia
    s(RADIO.olha + 0.02, 'servo', 0.8, { tom: 5 }), s(RADIO.abaixa, 'servo', 0.9, { tom: -4 }), s(RADIO.abaixa + 0.32, 'garra', 1), s(RADIO.solta, 'antena', 1.1), s(RADIO.solta + 0.12, 'bipMomento', 0.8),
    // o pé não parou
    ...repetir(2, (i) => s(RADIO.pe + (i + 1) * RADIO.batida, 'passoLata', 0.75, { tom: 2 })), s(RADIO.fim, 'bipBravo', 0.55, { tom: 5 }), { t: 10.9, musica: true },
  ] : [
    s(REV.ola - 0.05, 'servo', 0.9), s(REV.ola + 0.28, 'bipOi'), ...repetir(3, (i) => s(REV.ola + 0.3 + i * 0.3, 'garra', 0.8, { tom: i })),
    s(REV.desce, 'servo', 1, { tom: -5 }), s(REV.trava - 0.02, 'trava', 1, { treme: 0.5, musica: false }),
    ...REV.puxa.flatMap((q, i) => [s(q, 'servo', 1.2, { tom: 3 + 3 * i }), s(q + 0.33, 'costas', 0.7, { tom: -4 })]),
    s(REV.olha, 'servo', 0.7, { tom: 6 }), s(REV.olha + 0.42, 'bipDuvida', 0.75),
    s(REV.maos, 'garra', 1.1), ...REV.estala.map((q, i) => s(q, 'costas', 0.85 + 0.08 * i, { tom: 1.5 * i, treme: 0.12 })),
    s(REV.passa, 'antena', 1, { tom: -5 }), s(REV.passa + 0.06, 'bipSusto', 0.9), s(REV.firma, 'lata', 0.9, { tom: -3 }),
    ...repetir(3, (i) => s(REV.orelha + i * 0.3, 'botao', 1.4, { tom: 2 * i })), s(REV.orelha + 0.75, 'bipMomento', 0.85), { t: 10.4, musica: true },
  ],
  andando: () => [
    s(0.05, 'surge', 1),
    ...repetir(4, (i) => s(ANDA.sai + (i + 0.82) * ANDA.D, 'passoLata', 0.95, { tom: i % 2 ? -3 : 0 })), s(ANDA.sai + 0.1, 'bipOi', 0.6),
    // anda contra o bloco sem entender por que o quintal parou de passar
    s(ANDA.bate, 'toco', 1.1, { treme: 0.5 }), s(ANDA.bate + 0.03, 'lata', 0.7),
    ...repetir(ANDA.insiste, (i) => [s(ANDA.bate + (i + 0.82) * ANDA.D, 'passoLata', 0.8, { tom: i % 2 ? -2 : 1 }), s(ANDA.bate + (i + 0.35) * ANDA.D, 'toco', 0.4, { tom: 3 + i })]),
    s(ANDA.bate + 1.0, 'bipDuvida', 0.9), { t: ANDA.para, musica: false },
    s(ANDA.ve, 'servo', 0.9, { tom: 2 }), s(ANDA.ve + 0.33, 'bipSusto', 1.05),
    s(ANDA.curva - 0.2, 'bipDesculpa', 0.8), { t: ANDA.testa, cala: ['bipDesculpa'] }, s(ANDA.testa, 'testada', 1.1, { treme: 1.1 }),
    s(ANDA.gira - 0.12, 'trava', 0.75), s(ANDA.gira, 'giroDeLata', 1),
    s(ANDA.fim + 0.08, 'tontura', 0.8), ...repetir(4, (i) => s(ANDA.volta + (i + 0.82) * 0.425, 'passoLata', 0.85, { tom: [-4, 2, -2, 3][i] })),
    ...repetir(4, (i) => s(ANDA.meia + i * 0.15, 'costas', 0.5, { tom: 3 })), s(ANDA.meia + 0.72, 'bipMomento', 0.8), { t: ANDA.meia + 0.8, musica: true },
  ],
  trabalhando: (_, vez) => [
    s(0.05, 'surge', 1, { tom: -4 }),
    ...CARIMBADAS.flatMap((q, i) => [s(q, 'carimbada', 0.85 + 0.3 * Math.min(1, i / 14), { tom: Math.min(7, i * 0.45), ...(i > 9 ? { treme: 0.12 } : {}) }), ...(i < 5 ? [s(q + 0.18, 'servo', 0.5, { tom: 2 + i })] : [])]),
    s(CARIMBADAS[1] + 0.12, 'bipContente', 0.8), { t: 5.1, musica: false }, s(5.4, 'bipSusto', 1), s(6.35, 'bipSusto', 1.1, { tom: 3 }),
    ...CARIMBO.solto.map((q, i) => s(q, i === 1 ? 'toco' : 'carimbada', 1.2, { tom: -3 + 3 * i, treme: 0.4 })), s(CARIMBO.solto[2] + 0.14, 'servo', 1.2, { tom: 7 }),
    s(CARIMBO.testa, 'testada', 0.6, { tom: 4, treme: 0.8 }), s(CARIMBO.testa, 'carimbada', 1.3),
    // um segundo inteiro com o carimbo no olho
    s(CARIMBO.tira, 'desgruda', 1.2), s(CARIMBO.tira + 0.74, 'bipContente', 1.05), { t: CARIMBO.tira + 1.2, musica: true },
    ...(carimbaVidro(vez) ? [s(CARIMBO.vidro - 0.34, 'servo', 1.2, { tom: 5 }), s(CARIMBO.vidro, 'vidroToc', 0.9), s(CARIMBO.vidro, 'carimbada', 1.4, { treme: 0.9 }), s(CARIMBO.vidro + 0.4, 'bipOi', 0.9)] : []),
  ],
  reclamando: () => [
    s(RAIVA.fala, 'bipReclama', 1.05), s(RAIVA.um, 'garra', 0.9), s(RAIVA.dois, 'garra', 0.9, { tom: 3 }), ...repetir(4, (i) => s(RAIVA.tres + 0.1 + i * 0.11, 'garra', 0.5, { tom: 5 })),
    s(RAIVA.vapor1, 'vapor', 1), s(RAIVA.vapor1 + 0.12, 'bipSusto', 0.6, { musica: false }), { t: RAIVA.tapa1, cala: ['vapor'] }, s(RAIVA.tapa1, 'lata', 0.8, { tom: 4 }),
    s(RAIVA.vapor2, 'vapor', 1.05, { tom: 2 }), { t: RAIVA.tapa2, cala: ['vapor'] }, s(RAIVA.tapa2, 'lata', 0.85, { tom: 6 }),
    s(RAIVA.chia, 'chaleira', 1), ...repetir(7, (i) => s(RAIVA.chia + 0.7 + i * 0.18, 'lata', 0.16 + 0.07 * i, { tom: 7 + i })),
    s(RAIVA.estoura, 'tampaVoa', 1.1, { treme: 1.6 }), s(RAIVA.estoura + 0.12, 'bipSuspiro', 0.8), s(RAIVA.tampa, 'tampaRoda', 0.9),
    // paz, dignidade e silêncio
    s(RAIVA.pum1, 'pumDeLata', 0.75), s(RAIVA.viu, 'servo', 0.6, { tom: 6 }),
    s(RAIVA.curva - 0.08, 'bipDesculpa', 0.95), { t: RAIVA.pum2, cala: ['bipDesculpa'] }, s(RAIVA.pum2, 'pumDeLata', 1.2, { tom: -3, treme: 0.5 }),
    s(RAIVA.disfarca + 0.15, 'bipMomento', 0.75, { tom: 5 }), s(RAIVA.disfarca + 0.75, 'bipMomento', 0.6, { tom: 7 }), { t: RAIVA.disfarca + 1.3, musica: true },
  ],
  piada: () => [
    s(PILHA.fala, 'bipDerrete', 1.05), s(PILHA.fala - 0.2, 'servo', 0.8), s(1.15, 'bipFraco', 0.6), s(1.9, 'bipFraco', 0.6),
    // a pilha leva a voz dele e a música do quintal junto
    { t: PILHA.cai, derrete: 1.9 }, s(PILHA.cai + 0.5, 'servo', 0.6, { tom: -7 }), s(PILHA.morre - 0.02, 'apaga', 1.1, { cala: ['bipDerrete'] }),
    // escuro e silêncio
    s(PILHA.mexe, 'servo', 0.6, { tom: -3 }), ...PILHA.bate.map((q) => s(q, 'lata', 0.75, { tom: 5 })), s(PILHA.abre, 'portinha', 1),
    ...PILHA.rola.map((q, i) => s(q, 'pilhaRola', 1, { tom: i })), s(PILHA.fecha, 'portinha', 1, { tom: -2 }),
    s(PILHA.tapa, 'lata', 1.3, { tom: -4, treme: 0.9 }), s(PILHA.tapa + 0.02, 'liga', 1), s(PILHA.tapa + 0.35, 'bipRapido', 1), ...repetir(12, (i) => s(PILHA.tapa + 0.35 + i * 0.17, 'passoLata', 0.55, { tom: 4 + (i % 3) })),
    s(PILHA.foge, 'pilhaPula', 1.05, { cala: ['bipRapido', 'passoLata'], treme: 0.5 }), s(PILHA.foge + 0.02, 'apaga', 0.9, { tom: 3 }),
    s(PILHA.tomba + 0.1, 'servo', 0.35, { tom: -9 }), s(PILHA.blem, 'tomboDeLata', 1.1, { treme: 2.2 }),
    s(PILHA.bip, 'bipFraco', 1), s(PILHA.bip + 0.42, 'bipFraco', 0.9, { tom: -1 }), ...PILHA.estica.map((q, i) => s(q, 'servo', 0.55 - 0.1 * i, { tom: -5 - 2 * i })), s(PILHA.apaga, 'bipFraco', 0.75, { tom: -5 }), { t: 16.95, musica: true },
  ],
  multa: () => [
    s(0.02, 'bipBravo', 1, { musica: false }), s(MULTA.espera, 'servo', 0.8), s(MULTA.espera + 0.1, 'bipMomento', 1),
    ...repetir(15, (i) => s(MULTA.imprime + (i * (MULTA.fim - MULTA.imprime)) / 15, 'impressora', 0.95)),
    s(MULTA.fim + 0.1, 'garra', 1), s(MULTA.rasga - 0.04, 'rasga', 1.1), s(MULTA.rasga + 0.22, 'servo', 1, { tom: 4 }),
    s(MULTA.vidro, 'tapaNoVidro', 1.15, { treme: 1.5 }), s(MULTA.vidro + 0.45, 'bipContente', 0.6, { tom: -3 }),
    s(MULTA.espia, 'servo', 0.8), s(MULTA.espia + 0.45, 'bipDuvida', 0.9), s(MULTA.volta, 'servo', 0.7, { tom: -3 }), { t: MULTA.volta + 0.4, musica: true },
  ],
  chamando: () => [
    s(0.2, 'servo', 0.7), s(0.62, 'servo', 0.7, { tom: -4 }), ...CHAMA.toques.map((q, i) => s(q, 'vidroToc', i < 3 ? 0.95 : 1.15, { tom: i % 2 })), s(2.42, 'bipDuvida', 1),
    s(CHAMA.relogio, 'servo', 0.6), ...repetir(3, (i) => s(CHAMA.relogio + 0.2 + i * 0.31, 'botao', 1.2, { tom: -2 })), s(5.2, 'bipBravo', 0.8),
    s(CHAMA.desiste, 'bipSuspiro', 1), s(CHAMA.desiste + 0.05, 'vapor', 0.6, { tom: -3 }),
  ],
  tonto: () => [s(0, 'tontura', 1), ...repetir(5, (i) => s(0.25 + i * 0.5, 'passoLata', 0.7, { tom: [0, -4, 3, -2, 1][i] })), s(3.12, 'bipBravo', 0.9)],
};

const caixa: Partial<Record<Anim, Partitura>> = {
  parado: () => repetir(6, (i) => s(0.02 + i * RONCO, 'ronco', 0.55)),
  caixa: () => [
    ...RONCOS_DA_CAIXA.filter((q) => q < Q.some || q >= Q.passa1).map((q) => s(q, 'ronco', q < Q.chega ? 0.8 : q >= Q.passa1 ? 1.05 : q > Q.vira ? 0.75 : 1)),
    s(Q.porta, 'abaAbre', 1), ...repetir(Q.passos, (i) => s(Q.sai + (i + 0.82) * Q.D, 'passoLata', 0.8, { tom: i % 2 ? -3 : 0 })), s(1.35, 'bipOi', 0.7),
    s(Q.pergunta - 0.12, 'bipDuvida', 1), ...repetir(3, (i) => s(Q.pergunta + 0.14 + i * 0.12, 'garra', 0.8, { tom: i })), s(Q.apito + 0.05, 'antena', 0.9), s(Q.apito + 0.42, 'antena', 0.6, { tom: 4 }),
    s(Q.bravo, 'bipBravo', 1.05), s(Q.bravo + 0.13, 'passoLata', 1), s(Q.vira, 'servo', 0.9),
    // a impressora encobre os passos dela
    ...repetir(LINHAS_DA_MULTA, (i) => s(linhaImpressa(i), 'impressora', 0.6)), { t: Q.espia - 0.2, musica: false },
    ...repetir(5, (i) => s(Q.entra + 0.12 + i * 0.26, 'patinha', 0.45, { tom: [0, -3, 2, -2, 1][i] })),
    s(Q.morde, 'fuic', 0.95, { tom: 2 }),
    // um segundo parado, com o apito do ronco no meio do silêncio
    ...repetir(4, (i) => s(Q.segue + 0.3 + i * 0.24, 'patinha', 0.45, { tom: [1, -2, 2, -3][i] })), s(Q.some - 0.15, 'disparada', 0.45), { t: Q.some, cala: ['ronco'] },
    s(Q.fim + 0.02, 'garra', 0.9), s(Q.rasga - 0.03, 'rasga', 1), s(Q.entrega, 'servo', 0.9, { tom: 3 }), s(Q.entrega + 0.1, 'bipMomento', 0.95), s(Q.nada + 0.12, 'bipDuvida', 0.9), s(Q.nada + 0.34, 'servo', 0.5, { tom: 5 }),
    s(Q.bolha + 0.12, 'servo', 0.5, { tom: 7 }), s(Q.ploc, 'ploc', 1.3), s(Q.susto + 0.05, 'bipSusto', 1.15), s(Q.susto + 0.03, 'tampaVoa', 0.25, { tom: 7 }),
    s(Q.acusa, 'servo', 0.9, { tom: -4 }), s(Q.acusa + 0.32, 'botao', 1.4, { tom: -4 }), s(Q.vidro, 'tapaNoVidro', 1.05, { treme: 1.2 }), s(Q.bronca, 'bipReclama', 1), { t: Q.passa1 + 0.42, cala: ['bipReclama'] },
    // três passagens. Ele ouve todas e não vê nenhuma
    s(Q.passa1 + 0.05, 'disparada', 0.8), ...galope(Q.passa1, Q.passa1 + 1.05, (t) => 0.35 + 0.65 * Math.sin((Math.PI * (t - Q.passa1)) / 1.05)), s(Q.passa1 + 0.5, 'bipDuvida', 0.7, { tom: 4 }),
    s(Q.passa2 + 0.05, 'disparada', 0.8, { tom: -2 }), ...galope(Q.passa2, Q.passa2 + 1.05, (t) => 0.35 + 0.65 * Math.sin((Math.PI * (t - Q.passa2)) / 1.05)), s(Q.passa2 + 0.5, 'bipSusto', 0.7),
    ...galope(Q.passa3, Q.freia, (t) => 0.3 + 0.7 * ((t - Q.passa3) / 0.6)), s(Q.freia - 0.02, 'freada', 1), { t: Q.solta, cala: ['ronco'] }, s(Q.solta, 'fumf', 0.85), s(Q.solta + 0.04, 'fuic', 0.5), s(Q.solta + 0.12, 'aperto', 0.6),
    s(Q.foge, 'disparada', 0.9), ...galope(Q.foge, Q.sumiu, (t) => Math.max(0.06, 1 - (t - Q.foge) / 0.95)),
    s(Q.volta, 'servo', 1), s(Q.ve, 'bipSusto', 0.9, { tom: 2 }), s(Q.ve + 0.42, 'bipDuvida', 0.9),
    s(Q.acorda, 'urHum', 0.9), s(Q.continencia, 'urTudoBem', 1.15), s(Q.continencia - 0.02, 'tapinha', 0.9), s(Q.olha, 'servo', 0.8, { tom: -3 }), s(Q.olha + 0.4, 'antena', 0.7, { tom: -6 }),
    s(Q.dorme + 0.1, 'ronco', 1), s(Q.suspiro + 0.05, 'bipSuspiro', 0.85), { t: Q.acaba - 0.2, musica: true },
  ],
  resgate: () => [
    s(0, 'aperto', 1.2, { tom: 3 }), s(0.05, 'ganido', 0.8, { tom: 4 }), s(0.34, 'fumf', 1.1, { treme: 0.8 }), s(0.38, 'fuic', 0.8), ...[0.59, 2.49].map((t) => s(t, 'ronco', 0.95)),
    s(0.4, 'bipSusto', 0.8), s(0.72, 'disparada', 0.9), ...galope(0.75, 1.9, (t) => Math.max(0.06, 1 - (t - 0.75) / 1.1)), s(0.85, 'bipContente', 1), ...repetir(6, (i) => s(0.77 + i * 0.385, 'passoLata', 0.7, { tom: i % 2 ? 3 : 0 })), { t: 3.6, musica: true },
  ],
};

const multidao: Partial<Record<Anim, Partitura>> = {
  // o silêncio entre a cabeçada geral e a piscada é a piada: nada toca ali
  coro: () => [
    { t: 0, musica: false, cala: ['olaDeTodos'] }, s(CORO.vira, 'cabecas', 1), s(CORO.pisca, 'piscadaGeral', 1), s(CORO.respira, 'prendeAr', 1),
    s(CORO.bate, 'hunfGeral', 1), s(CORO.bate, 'pisadaGeral', 1, { treme: 1.5 }), s(CORO.costas, 'deCostas', 1),
    s(CORO.ronco, 'ronco', 1.25), s(CORO.acorda, 'urAcordou', 1.15), s(CORO.percebe + 0.1, 'urUe', 1), ...repetir(4, (i) => s(CORO.corre + i * 0.075, 'passoFofo', 1.5, { tom: i % 2 ? -3 : 1 })), s(CORO.corre + 0.42, 'fuic', 0.7),
    s(CORO.fim - 0.42, 'deCostas', 0.6), { t: CORO.fim - 0.1, musica: true },
  ],
  tonto: () => [s(0, 'tontura', 0.9), s(0.35, 'ue', 0.8), s(0.8, 'bipDuvida', 0.7), s(1.5, 'urHum', 0.9), s(2.3, 'deCostas', 0.5), s(3.1, 'bipMomento', 0.7), s(3.6, 'ai', 0.8)],
};

const TODAS: Record<Tela, Partial<Record<Anim, Partitura>>> = { cidade: multidao, oficina: {}, casa: {}, palhaco, snow, robo, urso, juntos, caixa, consertos: {}, multidao, adivinha: {} };

/** Eventos de uma volta da animação, em ordem. */
export const partitura = (tela: Tela, anim: Anim, volta = 0, vez = volta): Evento[] => (TODAS[tela][anim]?.(volta, vez) ?? []).sort((a, b) => a.t - b.t);
