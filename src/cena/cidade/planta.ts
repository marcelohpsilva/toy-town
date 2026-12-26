// Onde fica cada coisa na primeira cidade. Só números: nada aqui desenha.
/** Meia largura, começo e fim em Z, altura das paredes, chão e espessura do papelão. */
export const CAIXA = { x: 1.92, z0: -2.62, z1: 2.2, alto: 0.6, chao: 0.05, esp: 0.045 } as const;
export interface Lote { x: number; z: number; /** Lado da rua: 1 direita, -1 esquerda. */ lado: 1 | -1 }
/** Na ordem das regras: de quem está mais perto do jogador para o fundo. */
export const LOTES: readonly Lote[] = ([[-1, 1.42], [1, 1.42], [-1, -0.2], [1, -0.2], [-1, -1.82], [1, -1.82]] as const).map(([lado, z]) => ({ x: lado * 0.98, z, lado }));
/** Lugares dentro do lote, com `x` medido para longe da rua. */
export const NA_CASA = { x: 0.33, z: -0.26 }, NA_FRENTE = { x: -0.42, z: 0.26 }, NA_PORTA = { x: 0.3, z: 0.3 };
export const noLote = (i: number, o: { x: number; z: number }): { x: number; z: number } => { const l = LOTES[i]; return { x: l.x + l.lado * o.x, z: l.z + o.z }; };
/** Aba da frente, dobrada para fora: é onde quem veio quebrado espera a vez. */
export const FILA: readonly { x: number; z: number }[] = [{ x: 0.36, z: 2.52 }, { x: 0.95, z: 2.56 }, { x: 1.54, z: 2.52 }];
export const RAMPA = { z: 2.92 };
export const MONTE_EM = { x: -0.98, z: 3.34, r: 0.82, alto: 0.66 };
/** A vaga do robô de corda e a calçada por onde passam ele e a Snow. */
export const VAGA = { x: 1.0, z: 3.5, giro: -0.95 }, CALCADA = 3.5;
export const PORTAO = { z: -3.62, x: 0 };
/** O que a câmera precisa mostrar. */
export const VISTA = { x: 0, y: 0.1, z: -0.02, meiaLargura: 2.02, meiaAltura: 2.72, elevacao: 0.77, folga: 0.95 };
