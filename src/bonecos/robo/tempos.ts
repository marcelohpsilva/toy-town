// Tempos das animações do robô, em segundos. Movimento, sons e textura do som usam os mesmos números.
import { limitar, mec, suave } from '../../nucleo/matematica';
import { SEQUESTRO } from '../../cena/sequestro';

export const DURACAO_ROBO = { parado: 11.2, andando: 10.6, trabalhando: 13, reclamando: 12.6, piada: 17, multa: 9.8, chamando: 7.4, tonto: 4.4, caixa: SEQUESTRO.acaba, festa: 4.6, montagem: 1e9 } as const;
export type AnimRobo = keyof typeof DURACAO_ROBO;
export const REV = { ola: 0.85, desce: 2.5, trava: 2.86, puxa: [3.6, 4.35], olha: 5.0, maos: 5.95, estala: [6.35, 6.6, 6.85, 7.1, 7.35], passa: 7.62, firma: 8.4, orelha: 9.05 } as const;
export const RADIO = { chia: 1.0, toca: 2.0, batida: 0.42, passos: 11, olha: 7.35, abaixa: 8.35, solta: 9.15, pe: 9.5, fim: 10.45 } as const;
export const PARA_DE_DANCAR = RADIO.toca + RADIO.batida * RADIO.passos;
export const ANDA = { sai: 0.25, D: 0.38, S: 0.3, bate: 0.25 + 4 * 0.38, insiste: 5, para: 0.25 + 9 * 0.38, ve: 4.05, curva: 4.72, testa: 4.98, gira: 5.55, fim: 7.35, volta: 7.85, meia: 9.55 } as const;
export const VOLTAS_NO_LUGAR = 2.5;
/** Quanto ele já girou: arranca, embala e para aos trancos. */
export const giroPreso = (t: number): number => { const u = limitar((t - ANDA.gira) / (ANDA.fim - ANDA.gira), 0, 1), e = u < 0.75 ? 0.92 * suave(u / 0.75) : 0.92 + 0.08 * mec(u, 0.75, 0, 0.8, 0.4, 0.86, 0.4, 0.9, 0.8, 0.95, 0.8, 1, 1); return e * VOLTAS_NO_LUGAR; };
const INTERVALOS = [0.74, 0.74, 0.7, 0.6, 0.5, 0.42, 0.34, 0.28, 0.24, 0.21, 0.18, 0.16, 0.145, 0.13, 0.12];
/** Instante de cada carimbada na mesa. */
export const CARIMBADAS: readonly number[] = (() => { const l = [0.95]; while (l[l.length - 1] < 7.3) l.push(l[l.length - 1] + (INTERVALOS[l.length - 1] ?? 0.115)); return l; })();
export const CARIMBO = { mesa: CARIMBADAS[CARIMBADAS.length - 1], solto: [7.72, 8.0, 8.26] as const, testa: 8.72, tira: 9.85, vidro: 11.25 };
export const carimbaVidro = (vez: number): boolean => vez % 3 === 2;
export const RAIVA = { fala: 0.15, um: 0.55, dois: 1.15, tres: 1.8, vapor1: 2.55, tapa1: 3.05, vapor2: 3.5, tapa2: 3.98, chia: 4.35, estoura: 6.35, tampa: 7.12, calmo: 7.3, pum1: 8.55, viu: 8.95, curva: 9.7, pum2: 10.05, disfarca: 10.75 } as const;
export const PILHA = { fala: 0.35, cai: 2.35, morre: 4.3, mexe: 6.0, bate: [6.45, 6.68] as const, abre: 6.95, rola: [7.45, 7.8, 8.15] as const, fecha: 8.6, tapa: 9.15, foge: 11.9, tomba: 13.2, blem: 13.92, bip: 14.75, estica: [15.35, 15.7, 16.02], apaga: 16.35 } as const;
/** Onde a pilha para, em palmos, medida a partir do robô em pé. */
export const PILHA_NO_CHAO = [0.78, -1.62] as const;
export const MULTA = { olha: 0.1, espera: 0.75, imprime: 1.75, fim: 5.0, rasga: 5.35, vidro: 6.0, espia: 7.35, volta: 8.95 } as const;
/** Quanto papel já saiu, em trancos de linha impressa. */
export const papelImpresso = (t: number): number => { const n = 15, u = limitar((t - MULTA.imprime) / (MULTA.fim - MULTA.imprime), 0, 1) * n, i = Math.floor(u); return (2.35 / n) * (i + suave((u - i - 0.7) / 0.3)); };
export const CHAMA = { toques: [1.75, 2.0, 2.25, 4.55, 4.72, 4.89, 5.06], relogio: 3.1, desiste: 5.75 } as const;
