// Onde fica cada coisa na primeira cidade. Só números: nada aqui desenha.
/** Meia largura, começo e fim em Z, altura das paredes, chão e espessura do papelão. */
export const CAIXA = { x: 1.92, z0: -2.4, z1: 2.2, alto: 0.56, chao: 0.05, esp: 0.045 } as const;
export interface Lote { x: number; z: number; /** Lado da rua: 1 direita, -1 esquerda. */ lado: 1 | -1 }
/** Na ordem das regras: de quem está mais perto do jogador para o fundo. */
export const LOTES: readonly Lote[] = ([[-1, 1.42], [1, 1.42], [-1, -0.08], [1, -0.08], [-1, -1.58], [1, -1.58]] as const).map(([lado, z]) => ({ x: lado * 0.98, z, lado }));
/** Do centro do lote até a borda de trás e a da frente. */
export const LOTE = { tras: 0.6, frente: 0.62, perto: 0.32, longe: 1.8 } as const;
/** Travessas entre as fileiras de lotes. */
export const TRAVESSAS = [0.66, -0.84] as const;
/** Lugares dentro do lote, com `x` medido para longe da rua. */
export const NA_CASA = { x: 0.33, z: -0.2 }, NA_FRENTE = { x: -0.4, z: 0.28 }, NA_PORTA = { x: 0.3, z: 0.36 };
export const noLote = (i: number, o: { x: number; z: number }): { x: number; z: number } => { const l = LOTES[i]; return { x: l.x + l.lado * o.x, z: l.z + o.z }; };
/** Aba da frente, dobrada para fora: é onde quem veio quebrado espera a vez. */
export const FILA: readonly { x: number; z: number }[] = [{ x: 0.6, z: 2.5 }, { x: 1.12, z: 2.54 }, { x: 1.64, z: 2.5 }];
export const RAMPA = { z: 2.92 };
export const MONTE_EM = { x: -1.06, z: 3.02, r: 0.72, alto: 0.6 };
/** A vaga do robô de corda e a calçada por onde passam ele e a Snow. */
export const VAGA = { x: 0.06, z: 3.24, giro: -1.25 }, CALCADA = 3.72;
export const PORTAO = { z: -3.3, x: 0 };
/** O que a câmera precisa mostrar. */
export const VISTA = { x: 0, y: 0.1, z: 0.2, meiaLargura: 2.1, meiaAltura: 2.72, elevacao: 0.79, folga: 0.95 };
