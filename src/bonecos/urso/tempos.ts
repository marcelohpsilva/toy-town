// Tempos das animações do urso, em segundos. Movimento e sons usam os mesmos números.
import { SEQUESTRO } from '../../cena/sequestro';

export const DURACAO_URSO = { parado: 12.4, andando: 11.6, trabalhando: 14, reclamando: 12.4, piada: 15.2, abraco: 9.4, tonto: 5.4, levado: 3.8, guarda: 5.7, caixa: SEQUESTRO.acaba, solto: 4.6, costura: 1e9 } as const;
export type AnimUrso = keyof typeof DURACAO_URSO;

/** Um ronco inteiro: puxa o ar roncando e solta num apito de brinquedo. */
export const RONCO = 1.9;
/** Cochilo em pé, num ângulo impossível. */
export const COCHILO = { dorme: 1.2, roncos: [1.55, 5.35, 7.25, 10.0] as const, acorda: 3.55, disfarca: 3.95, tomba: 4.9, torto: 6.2, ploc: 9.12 - 0.02, percebe: 9.15, cai: 9.75, chao: 10.02, levanta: 11.35 } as const;
/** Bocejo que engole o pompom da própria touca. */
export const BOCEJO = { abre: 1.3, suga: 2.75, engole: 3.3, mastiga: [3.95, 4.4] as const, olha: 4.95, puxa: [5.75, 6.35] as const, solta: 6.95, bate: 7.4, tosse: 8.2, outro: 9.7, tapa: 10.1, fim: 11.5 } as const;
export const SONAMBULO = { sai: 0.35, D: 0.56, S: 0.24, passos: 6, tomba: 3.15, chao: 4.0, para: 8.35, ultimo: 8.75, coca: 9.35, levanta: 10.55, voltas: 2 } as const;
export const VARRE = { golpes: [0.5, 1.35, 2.35, 3.55] as const, encosta: 4.45, roncos: [4.95, 6.95] as const, sopra: 7.95, escorrega: 9.15, toc: 9.6, abre: 10.6, olha: 11.05, cai: 11.75, chao: 12.05, levanta: 12.95 } as const;
export const QUEIXA = { peito: 0.25, bocejo: 1.15, tapa: 3.05, denovo: 3.6, para: 6.35, ronco: 6.55, encosta: 8.55, lembra: 8.65, esquece: 9.75, tudobem: 10.7 } as const;
export const PENA = { boanoite: 0.25, cai: 1.05, chao: 1.38, chega: 1.6, roncos: [2.35, 4.25, 6.15] as const, entra: 6.75, abre: 7.05, ah: [7.7, 8.45, 9.2] as const, alarme: 9.95, tchum: 10.95, volta: 12.05, chao2: 12.32, pousa: 14.05, percebe: 14.4 } as const;
export const ABRACO = { olha: 0.1, abre: 0.7, vai: 1.15, gruda: 1.7, tapinhas: [2.35, 2.65, 2.95] as const, dorme: 3.5, desce: [4.1, 5.35] as const, para: 4.75, some: 6.35, fumf: 6.75, ronco: 7.2 } as const;
export const TONTO_URSO = { senta: 2.7, dorme: 3.4 } as const;
