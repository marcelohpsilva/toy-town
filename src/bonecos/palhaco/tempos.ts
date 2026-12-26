// Tempos das reclamações do palhaço com o jogador, em segundos. Movimento e sons usam os mesmos números.

/** Vem até o vidro dar bronca de perto. A mola aguenta, mas não para sempre. */
export const BRONCA = { olha: 0.1, hunf: 0.62, agacha: 0.95, vidro: 1.32, fala: 1.6, toques: [3.95, 4.13, 4.31, 4.49] as const, perto: 4.75, range: [5.35, 5.72, 6.05] as const, percebe: 5.6, solta: 6.5, fecha: 7.05, dedo: 7.95, some: 8.95, volta: 9.4, fim: 11 } as const;
/** Fecha para o público. Não aguenta nem dez segundos sem plateia. */
export const PLACA = { suspira: 0.2, desce: 0.95, fecha: 1.4, mao: 1.85, pendura: 2.35, solta: 2.6, espia: 3.95, confere: 4.35, some: 5.3, volta: 5.6, vira: 5.95, abre: 6.55, fim: 9 } as const;
export const TONTO_PALHACO = { soluco: [1.5, 2.5] as const, sacode: 3.35, fim: 4.8 } as const;
