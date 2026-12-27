// A tropa do quartel: os quatro tiros, o que cada um faz com a Snow e o que acontece quando dá errado.
export type ArmaId = 'tenis' | 'bolha' | 'bexiga' | 'missil';
export interface TextoDaArma { nome: string; /** Nível do quartel que ensina. */ nivel: number; frase: string; faz: string; errado: string }
export const ARMAS: Record<ArmaId, TextoDaArma> = {
  tenis: { nome: 'Bola de tênis', nivel: 1, frase: 'Mira na Snow. Acerta a rotina dela.', faz: 'Ela esquece o roubo e corre atrás. Volta com a bola, querendo mais.', errado: 'A bola quicou pelas casas e acordou o urso.' },
  bolha: { nome: 'Bolha de sabão', nivel: 2, frase: 'Arma secreta. Cheira a lavanda.', faz: 'Ela fica hipnotizada, tenta morder, e a bolha a leva flutuando para fora da caixa.', errado: 'Uma bolha levou o soldado também.' },
  bexiga: { nome: 'Bexiga d’água', nivel: 2, frase: 'O recruta carrega com cuidado. Com pouco cuidado.', faz: 'Ela fica encharcada e magrinha, sacode o pelo e molha a rua inteira.', errado: 'O recruta apertou demais. Estourou na mão.' },
  missil: { nome: 'Míssil de espuma', nivel: 3, frase: 'Alta tecnologia. Baixa pontaria.', faz: 'Gruda no focinho como ventosa. Ela sai de ré, vesga.', errado: 'Grudou na testa do sargento, que finge que é medalha.' },
};
export const LISTA_DE_ARMAS = Object.keys(ARMAS) as ArmaId[];
/** O que conta o morador que a Snow levou e devolveu. */
export const HISTORIAS = ['Voltou enlameado e jura que foram três dias.', 'Diz que a Snow o levou à Lua. A Lua era uma tigela.', 'Conta que negociou a própria soltura. Pagou com um botão.', 'Voltou com cheiro de cachorro e opinião sobre ossos.', 'Diz que foi rei de uma casinha. Por dez minutos.', 'Garante que ele é que levou a Snow para passear.'] as const;
