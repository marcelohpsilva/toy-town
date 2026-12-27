// Os seis cômodos da casa. Cada um serve para uma coisa só; os números do efeito ficam em precos.ts. Mudou um nome ou uma frase? É só aqui.
export type ComodoId = 'sala' | 'quarto' | 'cozinha' | 'telhado' | 'cerca' | 'quintal';
export interface TextoDoComodo {
  nome: string;
  /** O que existe em cada nível: tralha, arrumado e absurdo. */
  niveis: readonly [string, string, string];
  quebrado: string;
  /** Como o morador pede um melhor. */
  pedido: string;
  /** A piada e, embaixo dela, o efeito em cada nível. */
  frase: string; faz: readonly [string, string, string];
}
export const COMODOS: Record<ComodoId, TextoDoComodo> = {
  sala: { nome: 'sala', niveis: ['Sofá de caixa de fósforo', 'Sofá de esponja', 'Cinema com tela de celular velho'], quebrado: 'O sofá virou catapulta', pedido: 'uma sala melhor', frase: 'Um sofá melhor para reclamar sentado.', faz: ['sem efeito', '+8 de felicidade', '+15 de felicidade'] },
  quarto: { nome: 'quarto', niveis: ['Cama de lata de sardinha', 'Cama de luva de forno', 'Beliche com escorregador de régua'], quebrado: 'A cama fecha com ele dentro', pedido: 'um quarto melhor', frase: 'Sempre cabe mais um. Cabe mesmo?', faz: ['sem filhotes', 'um filhote a cada 5 dias, e o primeiro em 2 horas', 'um filhote a cada 3 dias'] },
  cozinha: { nome: 'cozinha', niveis: ['Mesa de tampinha', 'Pia de casca de noz', 'Máquina de panqueca que atira longe'], quebrado: 'A cozinha jorra espuma', pedido: 'uma cozinha melhor', frase: 'Barriga cheia assina qualquer imposto.', faz: ['sem efeito', 'imposto recomendado +10%', 'imposto recomendado +20%'] },
  telhado: { nome: 'telhado', niveis: ['Folha de caderno', 'Telhas de cartas de baralho', 'CD giratório com luneta'], quebrado: 'Goteira, sempre em cima dele', pedido: 'um telhado melhor', frase: 'A chuva agora bate antes de entrar.', faz: ['um cômodo quebra a cada 4 dias', 'um cômodo quebra a cada 6 dias', 'um cômodo quebra a cada 10 dias'] },
  cerca: { nome: 'cerca', niveis: ['Palitos de picolé', 'Lápis de cor', 'Réguas com portão que abre sozinho'], quebrado: 'A cerca caiu em dominó', pedido: 'uma cerca melhor', frase: 'Boas réguas fazem bons vizinhos.', faz: ['sem efeito', 'desafetos pesam 25% menos, e a Snow prefere outra casa', 'desafetos pesam 50% menos, e a Snow prefere outra casa'] },
  quintal: { nome: 'quintal', niveis: ['Terra batida', 'Grama de esponja', 'Piscina de tampa e churrasqueira de lata'], quebrado: 'Um buraco, e formigas levando o almoço', pedido: 'um quintal melhor', frase: 'Terra, sol e alguém cavando.', faz: ['sem pet', 'pode ter 1 pet', '1 pet e churrasqueira, com festa de +15'] },
};
export const LISTA_DE_COMODOS = Object.keys(COMODOS) as ComodoId[];
