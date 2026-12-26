// Os seis cômodos da casa. Cômodo é conforto; o tamanho da casa é outra conta. Mudou um nome ou uma frase? É só aqui.
export type ComodoId = 'sala' | 'quarto' | 'cozinha' | 'telhado' | 'cerca' | 'quintal';
export interface TextoDoComodo {
  nome: string;
  /** O que existe em cada nível: tralha, arrumado e absurdo. */
  niveis: readonly [string, string, string];
  quebrado: string;
  /** Como o morador pede um melhor. */
  pedido: string;
}
export const COMODOS: Record<ComodoId, TextoDoComodo> = {
  sala: { nome: 'sala', niveis: ['Sofá de caixa de fósforo', 'Sofá de esponja', 'Cinema com tela de celular velho'], quebrado: 'O sofá virou catapulta', pedido: 'uma sala melhor' },
  quarto: { nome: 'quarto', niveis: ['Cama de lata de sardinha', 'Cama de luva de forno', 'Beliche com escorregador de régua'], quebrado: 'A cama fecha com ele dentro', pedido: 'um quarto melhor' },
  cozinha: { nome: 'cozinha', niveis: ['Mesa de tampinha', 'Pia de casca de noz', 'Máquina de panqueca que atira longe'], quebrado: 'A cozinha jorra espuma', pedido: 'uma cozinha melhor' },
  telhado: { nome: 'telhado', niveis: ['Folha de caderno', 'Telhas de cartas de baralho', 'CD giratório com luneta'], quebrado: 'Goteira, sempre em cima dele', pedido: 'um telhado melhor' },
  cerca: { nome: 'cerca', niveis: ['Palitos de picolé', 'Lápis de cor', 'Réguas com portão que abre sozinho'], quebrado: 'A cerca caiu em dominó', pedido: 'uma cerca melhor' },
  quintal: { nome: 'quintal', niveis: ['Terra batida', 'Grama de esponja', 'Piscina de tampa com trampolim'], quebrado: 'Um buraco, e formigas levando o almoço', pedido: 'um quintal melhor' },
};
export const LISTA_DE_COMODOS = Object.keys(COMODOS) as ComodoId[];
