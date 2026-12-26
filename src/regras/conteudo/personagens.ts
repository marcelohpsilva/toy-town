// Quem é quem: o que cada brinquedo faz, quanto paga, do que é feito, com quem briga e como ele é.
// Tudo o que aparece na ficha da oficina sai daqui. Os números das funções ficam em precos.ts.
import type { Material, Tipo } from './index.ts';

export type FaixaDeImposto = 'zero' | 'baixo' | 'medio' | 'alto';
/** Quando ele aparece na oficina. */
export type Chegada = 'inicio' | 'quartel' | 'aba' | 'prefeitura2' | 'prefeitura3';
export interface Personagem {
  /** A função numa frase curta: quem nunca jogou precisa entender só com ela. */
  faz: string;
  /** Um detalhe a mais, quando a função pede. */
  mais?: string;
  /** Parte da função que depende de algo que ainda não existe no jogo. A ficha mostra "em breve". */
  embreve?: string;
  imposto: FaixaDeImposto;
  receita: Partial<Record<Material, number>>;
  chega: Chegada;
  desafeto: Tipo; implica: Tipo; amigo: Tipo;
  /** Quem ele é, em duas frases. */
  jeito: string;
  /** O que ele faz em casa em cada humor. Aparece embaixo do nome, dentro da casa. */
  festa: string; normal: string; quebra: string;
  /** Artigo, para as frases da tela: "o robô", "a boneca". */
  artigo: 'o' | 'a'; curto: string;
}
export const CHEGADAS: Record<Chegada, string> = { inicio: 'Desde o início', quartel: 'Chega com o quartel', aba: 'Chega quando a primeira parede da caixa cair', prefeitura2: 'Chega com a prefeitura 2', prefeitura3: 'Chega com a prefeitura 3' };
export const NOME_DO_IMPOSTO: Record<FaixaDeImposto, string> = { zero: 'zero', baixo: 'baixo', medio: 'médio', alto: 'alto' };

export const PERSONAGENS: Record<Tipo, Personagem> = {
  robo: {
    faz: 'Cata sucata sozinho, o dia inteiro.', embreve: 'Dirigir o caminhão de limpeza', imposto: 'baixo', receita: { metal: 10, plastico: 2 }, chega: 'inicio', desafeto: 'urso', implica: 'massinha', amigo: 'mecanico', artigo: 'o', curto: 'robô',
    jeito: 'Trabalha sem parar, conta tudo e não entende descanso, piada nem sofá. Fala com a geladeira como se fosse da família.',
    festa: 'Dança quatro passos exatos com a geladeira', normal: 'Passa pano no pano de chão', quebra: 'Em modo de faxina: joga tudo pela janela, por tamanho',
  },
  urso: {
    faz: 'Só paga imposto. E dorme.', imposto: 'medio', receita: { pano: 8, plastico: 2 }, chega: 'inicio', desafeto: 'palhaco', implica: 'carrinho', amigo: 'massinha', artigo: 'o', curto: 'urso',
    jeito: 'Dorme 19 horas por dia e acha pouco. É educado até ser acordado. Guarda rancor dormindo, e as brigas dele acontecem em sonho.',
    festa: 'Dança lenta com o travesseiro, de olhos fechados', normal: 'Ronca na rede de meia', quebra: 'Sonâmbulo furioso: bate o travesseiro em tudo',
  },
  palhaco: {
    faz: 'Alegra as 8 casas mais próximas.', mais: 'Menos as de quem implica com ele.', imposto: 'baixo', receita: { metal: 5, pano: 4, plastico: 3 }, chega: 'inicio', desafeto: 'robo', implica: 'soldado', amigo: 'dinossauro', artigo: 'o', curto: 'palhaço',
    jeito: 'Precisa de plateia como planta precisa de água. Conta a mesma piada até alguém rir. Não conhece volume baixo.',
    festa: 'Show na mesa, com o chapéu grudado no teto', normal: 'Ensaia caretas e aplaude a si mesmo', quebra: 'Trancado na caixa, ao som de uma valsa triste',
  },
  soldado: {
    faz: 'Busca sucata em ronda, aos pulinhos.', embreve: 'Defender a cidade dos perigos', imposto: 'zero', receita: { plastico: 6 }, chega: 'quartel', desafeto: 'urso', implica: 'articulado', amigo: 'carrinho', artigo: 'o', curto: 'soldado',
    jeito: 'Leva tudo a sério. Escreve relatório de guerra sobre uma formiga. Tem os pés presos na base, então pula e finge que é marcha.',
    festa: 'Baile em formação: descansar por três segundos exatos', normal: 'Rega a planta e bate continência para ela', quebra: 'Barricada na sala. A torradeira está vencendo',
  },
  mecanico: {
    faz: 'Conserta os cômodos das 8 casas mais próximas.', mais: 'Sem ele, nada sobe de nível.', imposto: 'baixo', receita: { plastico: 12, metal: 3 }, chega: 'aba', desafeto: 'dinossauro', implica: 'carrinho', amigo: 'robo', artigo: 'o', curto: 'mecânico',
    jeito: 'Assobia, coça o boné e avisa que quem fez aquilo antes fez tudo errado, mesmo quando foi ele. A cor nunca combina, e ele acha lindo.',
    festa: 'Churrasco na laje, com mais um andar de blocos', normal: 'Testa a mesma peça em três buracos diferentes', quebra: 'Desmonta a parede para ver o que tem atrás. Outra parede',
  },
  boneca: {
    faz: 'Só paga imposto, e paga muito.', imposto: 'alto', receita: { pano: 15, plastico: 15 }, chega: 'prefeitura2', desafeto: 'massinha', implica: 'dinossauro', amigo: 'articulado', artigo: 'a', curto: 'boneca',
    jeito: 'Vive como se houvesse fotógrafos em volta. Nunca desce do salto, porque o salto não sai do pé.',
    festa: 'Desfile na passarela de régua, com narração própria', normal: 'Passa pó no rosto e some dentro da nuvem', quebra: 'Atira sapatos na parede. Todos do pé esquerdo',
  },
  carrinho: {
    faz: 'Recolhe sozinho o imposto das 12 casas mais próximas.', imposto: 'baixo', receita: { metal: 10, plastico: 10 }, chega: 'prefeitura2', desafeto: 'articulado', implica: 'urso', amigo: 'soldado', artigo: 'o', curto: 'carrinho',
    jeito: 'Acha que é piloto de corrida. Narra a própria vida como locutor, freia tarde, capota e finge que foi de propósito.',
    festa: 'Corrida na sala. O pódio tem três lugares, todos dele', normal: 'Dá polimento no próprio capô e faz “vrum” baixinho', quebra: 'De rodas para cima, acelerando, à espera do replay',
  },
  articulado: {
    faz: 'Atrai até 6 turistas por dia.', mais: 'Cada um deixa meia hora do imposto da casa dele.', imposto: 'medio', receita: { plastico: 20, metal: 5 }, chega: 'prefeitura2', desafeto: 'palhaco', implica: 'dinossauro', amigo: 'boneca', artigo: 'o', curto: 'articulado',
    jeito: 'Faz poses heroicas para ninguém. Ensaia o “bom dia” no espelho. Quando acerta a pose perfeita, trava nela.',
    festa: 'Concurso de estátua. Ele ganha: travou de verdade', normal: 'Testa sete jeitos de sentar na mesma cadeira', quebra: 'Reclama com tanto gesto que os braços se soltam',
  },
  massinha: {
    faz: 'Espanta as formigas dos quintais das 8 casas mais próximas.', mais: 'Mas suja a rua de quem mora ao lado.', imposto: 'baixo', receita: { metal: 8, pano: 8, plastico: 8 }, chega: 'prefeitura3', desafeto: 'boneca', implica: 'soldado', amigo: 'urso', artigo: 'a', curto: 'massinha',
    jeito: 'Abraça todo mundo e leva um pedacinho de cada um. Tenta virar outras coisas e quase acerta.',
    festa: 'Virou a pista de dança. Quem pisa quica', normal: 'Tentou virar um vaso. Virou uma chaleira. Aceitou', quebra: 'Monstro até o teto, rugido e “splotch”',
  },
  dinossauro: {
    faz: 'Deixa os consertos do mecânico 25% mais rápidos.', mais: 'No máximo dois dinossauros somam.', imposto: 'baixo', receita: { plastico: 30, metal: 5 }, chega: 'prefeitura3', desafeto: 'mecanico', implica: 'robo', amigo: 'palhaco', artigo: 'o', curto: 'dinossauro',
    jeito: 'Enorme, gentil e desastrado. Acha que é pequeno. Pede desculpas a cada passo, e cada passo pede outra desculpa.',
    festa: 'Pula no ritmo, e a mobília inteira pula junto', normal: 'Toma chá numa xícara minúscula, de dedinho levantado', quebra: 'Preparou um rugido terrível. Saiu um patinho',
  },
};
/** De que lado está a implicância de `a` com `b`: 2 desafeto, 1 implicância, -1 amigo, 0 nada. */
export const relacao = (a: Tipo, b: Tipo): 2 | 1 | 0 | -1 => { const p = PERSONAGENS[a]; return p.desafeto === b ? 2 : p.implica === b ? 1 : p.amigo === b ? -1 : 0; };
export const comArtigo = (t: Tipo): string => `${PERSONAGENS[t].artigo} ${PERSONAGENS[t].curto}`;
export const deQuem = (t: Tipo): string => `d${PERSONAGENS[t].artigo} ${PERSONAGENS[t].curto}`;
