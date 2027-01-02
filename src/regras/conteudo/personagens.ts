// Quem é quem: o que cada brinquedo faz, quanto paga, do que é feito, com quem briga e como ele é.
// Tudo o que aparece na ficha da oficina sai daqui. Os números das funções ficam em precos.ts.
import type { Material, Tipo } from './index.ts';

/** A classe com que cada tipo começa: é ela que diz quanto ele paga. */
export type Classe = 1 | 2 | 3;
/** Quando ele aparece na oficina. */
export type Chegada = 'inicio' | 'quartel' | 'sapato' | 'prefeitura2' | 'prefeitura3';
export interface Personagem {
  /** A função numa frase curta: quem nunca jogou precisa entender só com ela. */
  faz: string;
  /** Um detalhe a mais, quando a função pede. */
  mais?: string;
  /** Parte da função que depende de algo que ainda não existe no jogo. A ficha mostra "em breve". */
  embreve?: string;
  classe: Classe;
  receita: Partial<Record<Material, number>>;
  chega: Chegada;
  desafeto: Tipo; /** Só provoca: uma cena leve, sem tirar felicidade. */ provoca: Tipo; amigo: Tipo;
  /** Quem ele é, em duas frases. */
  jeito: string;
  /** O que ele faz em casa em cada humor. Aparece embaixo do nome, dentro da casa. */
  festa: string; normal: string; quebra: string;
  /** Artigo, para as frases da tela: "o robô", "a boneca". */
  artigo: 'o' | 'a'; curto: string;
}
export const CHEGADAS: Record<Chegada, string> = { inicio: 'Desde o início', quartel: 'Chega com o quartel', sapato: 'Chega com a Caixa de Sapato', prefeitura2: 'Chega com a prefeitura 2', prefeitura3: 'Chega com a prefeitura 3' };

export const PERSONAGENS: Record<Tipo, Personagem> = {
  robo: {
    faz: 'Cata 40 de sucata por hora.', mais: 'O segundo robô cata 60% disso, e os outros, 40%.', classe: 1, receita: { metal: 10, plastico: 2 }, chega: 'inicio', desafeto: 'urso', provoca: 'massinha', amigo: 'mecanico', artigo: 'o', curto: 'robô',
    jeito: 'Trabalha sem parar, conta tudo e não entende descanso, piada nem sofá. Fala com a geladeira como se fosse da família.',
    festa: 'Dança quatro passos exatos com a geladeira', normal: 'Passa pano no pano de chão', quebra: 'Em modo de faxina: joga tudo pela janela, por tamanho',
  },
  urso: {
    faz: 'Paga imposto médio. E dorme.', classe: 2, receita: { pano: 8, plastico: 2 }, chega: 'inicio', desafeto: 'palhaco', provoca: 'carrinho', amigo: 'massinha', artigo: 'o', curto: 'urso',
    jeito: 'Dorme 19 horas por dia e acha pouco. É educado até ser acordado. Guarda rancor dormindo, e as brigas dele acontecem em sonho.',
    festa: 'Dança lenta com o travesseiro, de olhos fechados', normal: 'Ronca na rede de meia', quebra: 'Sonâmbulo furioso: bate o travesseiro em tudo',
  },
  palhaco: {
    faz: '+8 de felicidade para os vizinhos da caixa.', mais: 'Menos para quem implica com ele.', classe: 1, receita: { metal: 5, pano: 4, plastico: 3 }, chega: 'inicio', desafeto: 'robo', provoca: 'soldado', amigo: 'dinossauro', artigo: 'o', curto: 'palhaço',
    jeito: 'Precisa de plateia como planta precisa de água. Conta a mesma piada até alguém rir. Não conhece volume baixo.',
    festa: 'Show na mesa, com o chapéu grudado no teto', normal: 'Ensaia caretas e aplaude a si mesmo', quebra: 'Trancado na caixa, ao som de uma valsa triste',
  },
  soldado: {
    faz: 'Mora no quartel e atira na Snow quando há escudo.', mais: 'Entre uma visita e outra, busca 8 de sucata por hora.', classe: 1, receita: { plastico: 6 }, chega: 'quartel', desafeto: 'urso', provoca: 'articulado', amigo: 'carrinho', artigo: 'o', curto: 'soldado',
    jeito: 'Leva tudo a sério. Escreve relatório de guerra sobre uma formiga. Tem os pés presos na base, então pula e finge que é marcha.',
    festa: 'Baile em formação: descansar por três segundos exatos', normal: 'Rega a planta e bate continência para ela', quebra: 'Barricada na sala. A torradeira está vencendo',
  },
  mecanico: {
    faz: 'Conserta sozinho os cômodos da caixa onde mora.', mais: 'Sem ele, nada sobe de nível.', classe: 1, receita: { plastico: 12, metal: 3 }, chega: 'sapato', desafeto: 'dinossauro', provoca: 'carrinho', amigo: 'robo', artigo: 'o', curto: 'mecânico',
    jeito: 'Assobia, coça o boné e avisa que quem fez aquilo antes fez tudo errado, mesmo quando foi ele. A cor nunca combina, e ele acha lindo.',
    festa: 'Churrasco na laje, com mais um andar de blocos', normal: 'Testa a mesma peça em três buracos diferentes', quebra: 'Desmonta a parede para ver o que tem atrás. Outra parede',
  },
  boneca: {
    faz: 'Paga imposto alto: 1,5 vez o normal.', classe: 3, receita: { pano: 15, plastico: 15 }, chega: 'prefeitura2', desafeto: 'massinha', provoca: 'dinossauro', amigo: 'articulado', artigo: 'a', curto: 'boneca',
    jeito: 'Vive como se houvesse fotógrafos em volta. Nunca desce do salto, porque o salto não sai do pé.',
    festa: 'Desfile na passarela de régua, com narração própria', normal: 'Passa pó no rosto e some dentro da nuvem', quebra: 'Atira sapatos na parede. Todos do pé esquerdo',
  },
  carrinho: {
    faz: 'Recolhe o imposto da caixa dele e da seguinte, 1 vez por hora.', classe: 1, receita: { metal: 10, plastico: 10 }, chega: 'prefeitura2', desafeto: 'articulado', provoca: 'urso', amigo: 'soldado', artigo: 'o', curto: 'carrinho',
    jeito: 'Acha que é piloto de corrida. Narra a própria vida como locutor, freia tarde, capota e finge que foi de propósito.',
    festa: 'Corrida na sala. O pódio tem três lugares, todos dele', normal: 'Dá polimento no próprio capô e faz “vrum” baixinho', quebra: 'De rodas para cima, acelerando, à espera do replay',
  },
  articulado: {
    faz: 'Atrai até 6 turistas por dia.', mais: 'Cada um deixa meia hora do imposto da casa dele.', classe: 2, receita: { plastico: 20, metal: 5 }, chega: 'prefeitura2', desafeto: 'palhaco', provoca: 'dinossauro', amigo: 'boneca', artigo: 'o', curto: 'articulado',
    jeito: 'Faz poses heroicas para ninguém. Ensaia o “bom dia” no espelho. Quando acerta a pose perfeita, trava nela.',
    festa: 'Concurso de estátua. Ele ganha: travou de verdade', normal: 'Testa sete jeitos de sentar na mesma cadeira', quebra: 'Reclama com tanto gesto que os braços se soltam',
  },
  massinha: {
    faz: 'Corta pela metade o que a Snow rouba na caixa dela.', mais: 'O focinho gruda, e ela perde tempo.', classe: 1, receita: { metal: 8, pano: 8, plastico: 8 }, chega: 'prefeitura3', desafeto: 'boneca', provoca: 'soldado', amigo: 'urso', artigo: 'a', curto: 'massinha',
    jeito: 'Abraça todo mundo e leva um pedacinho de cada um. Tenta virar outras coisas e quase acerta.',
    festa: 'Virou a pista de dança. Quem pisa quica', normal: 'Tentou virar um vaso. Virou uma chaleira. Aceitou', quebra: 'Monstro até o teto, rugido e “splotch”',
  },
  dinossauro: {
    faz: 'Deixa os consertos do mecânico 25% mais rápidos.', mais: 'No máximo dois dinossauros somam.', classe: 1, receita: { plastico: 30, metal: 5 }, chega: 'prefeitura3', desafeto: 'mecanico', provoca: 'robo', amigo: 'palhaco', artigo: 'o', curto: 'dinossauro',
    jeito: 'Enorme, gentil e desastrado. Acha que é pequeno. Pede desculpas a cada passo, e cada passo pede outra desculpa.',
    festa: 'Pula no ritmo, e a mobília inteira pula junto', normal: 'Toma chá numa xícara minúscula, de dedinho levantado', quebra: 'Preparou um rugido terrível. Saiu um patinho',
  },
};
/** De que lado está a implicância de `a` com `b`: 2 desafeto, -1 amigo, 0 nada. Cada tipo tem um desafeto só. */
export const relacao = (a: Tipo, b: Tipo): 2 | 0 | -1 => { const p = PERSONAGENS[a]; return p.desafeto === b ? 2 : p.amigo === b ? -1 : 0; };
export const provoca = (a: Tipo, b: Tipo): boolean => PERSONAGENS[a].provoca === b && relacao(a, b) === 0;
export const comArtigo = (t: Tipo): string => `${PERSONAGENS[t].artigo} ${PERSONAGENS[t].curto}`;
export const deQuem = (t: Tipo): string => `d${PERSONAGENS[t].artigo} ${PERSONAGENS[t].curto}`;
