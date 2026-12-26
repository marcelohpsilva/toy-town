// Tempos da reclamação em coro: quarenta brinquedos param ao mesmo tempo e encaram quem está cutucando.
export const CORO = { para: 0.05, vira: 0.1, silencio: 0.7, pisca: 1.55, respira: 2.15, bate: 2.6, costas: 3.35, chega: 4.15, ronco: 4.5, acorda: 6.4, percebe: 6.75, corre: 7.5, fim: 9.2 } as const;
/** Onde cada um cai na chegada: o intervalo entre uma queda e outra vai encurtando. */
export const chegada = (i: number, n: number): number => 0.55 + 3.6 * (i / Math.max(1, n - 1)) ** 0.72;
/** Tempo entre o começo da queda e o chão. */
export const QUEDA = 0.5;
