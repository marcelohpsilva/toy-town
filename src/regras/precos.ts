// Todos os preços, prazos e chances do jogo, num lugar só. Mudou um número? Rode `npm run simular` e confira o ritmo.
// Esta pasta é TypeScript puro: roda no aparelho, nos testes e, mais tarde, no servidor.
export const SEGUNDO = 1000, MINUTO = 60 * SEGUNDO, HORA = 60 * MINUTO, DIA = 24 * HORA;

export const RENDA = {
  /** Com o jogo fechado, o imposto continua igual: humor, renda e reparos dão o mesmo resultado nos dois casos. */
  fechado: 1,
  /** Cada construção tira esta parte da renda total. Só pesa a partir da prefeitura 2, quando a cidade ganha equipes. */
  manutencao: 0.0025, manutencaoDesde: 2,
  /** Teto dos salários de todas as equipes juntas. */
  salarios: 0.25,
};

/** Cada nível encarece a construção e rende um pouco mais que o anterior. Até o nível `sucata`, a melhoria se paga em sucata; depois, em bolinhas. */
export const NIVEL = { encarece: 1.45, rende: 1.05, sucata: 3 };

export type AreaId = 'caixa' | 'esquerda' | 'direita' | 'fundos' | 'varanda' | 'canteiro' | 'gramado' | 'arvore' | 'galpao';
/** `preco` e `renda` são os da casa de nível 1. Na caixa e nas abas a casa nasce da reforma de um barraco; o preço só serve de base para as melhorias. */
export const AREAS: Record<AreaId, { lotes: number; preco: number; renda: number }> = {
  caixa: { lotes: 6, preco: 20, renda: 6 },
  esquerda: { lotes: 4, preco: 20, renda: 6 },
  direita: { lotes: 4, preco: 20, renda: 6 },
  fundos: { lotes: 4, preco: 20, renda: 6 },
  varanda: { lotes: 8, preco: 150, renda: 25 },
  canteiro: { lotes: 10, preco: 900, renda: 90 },
  gramado: { lotes: 10, preco: 5000, renda: 300 },
  arvore: { lotes: 12, preco: 25000, renda: 900 },
  galpao: { lotes: 12, preco: 110000, renda: 2600 },
};
/** Abas do papelão que o jogador abre quando a caixa enche, na ordem que quiser. O preço, em sucata, depende só de quantas já abriu. */
export const ABAS = ['esquerda', 'direita', 'fundos'] as const;
export const FAIXAS = [20, 60, 150] as const;

/** Construções de sucata: preço em sucata no nível 1 e quantas cabem na cidade. */
export type DeSucata = 'barraco' | 'mineradora' | 'torre' | 'quartel';
export type PredioId = DeSucata | 'casa';
export const DE_SUCATA: Record<DeSucata, { preco: number; limite: number }> = {
  barraco: { preco: 10, limite: Infinity },
  mineradora: { preco: 15, limite: 3 },
  torre: { preco: 25, limite: 1 },
  quartel: { preco: 30, limite: 1 },
};
/** Com o que a cidade começa, e o preço da oficina, que fica na aba da caixa e não ocupa lote. Construção aceita qualquer sucata; brinquedo pede o tipo certo. */
export const COMECO = { metal: 16, pano: 12, plastico: 12 } as const;
export const OFICINA = { preco: 10 };
/** Bolinhas por hora do barraco de nível 1. */
export const BARRACO = { renda: 4 };
/** Sucata por hora no nível 1, dos três tipos em partes iguais. Com o jogo fechado, a caçamba enche em `horas` e a mineradora para. */
export const MINERADORA = { aberto: 40, fechado: 20, horas: 8 };
/** A torre avista um monte escondido de tempos em tempos. `acada` e `vale` são por nível. */
export const TORRE = { acada: [100 * SEGUNDO, 90 * SEGUNDO, 80 * SEGUNDO], vale: [8, 12, 16], cabem: 2, lugares: 6 };
/** Cada soldado sai, cata e volta em `volta`, só com o jogo aberto. `soldados` é por nível. */
export const QUARTEL = { volta: 50 * SEGUNDO, traz: 2, soldados: [3, 5, 7] };
/** Reforma: em bolinhas, o barraco vira casa. */
export const REFORMA = 60;

/** Sucata miúda no quintal: uma peça chega a cada `peca`, e cada montinho junta algumas. Um toque leva o montinho inteiro.
 *  Quando o quintal esvazia, outra peça vem em `socorro`: sempre há o que catar, e o jogador nunca fica só esperando. */
export const QUINTAL = { peca: 22 * SEGUNDO, socorro: 4 * SEGUNDO, montinhos: 6, porMontinho: 3, comeco: 10, lugares: 14 };

/** Mineradora, torre e quartel cansam e quebram inteiros. Moradia, não: nela quebram os cômodos, um de cada vez.
 *  Construção cansa e quebra. De sucata, aguenta `dura`; as outras, `forte` vezes isso, e o conserto delas custa e demora o dobro. Quebrada, trabalha pela metade. */
export const QUEBRA = {
  dura: 16 * HORA, forte: 2, rende: 0.5,
  /** Entre uma quebra e a seguinte passa pelo menos isto, e nunca há mais que tantas ao mesmo tempo. */
  respiro: 3 * HORA, juntas: 3,
  /** Conserto de uma construção de sucata de nível 1: preço em sucata e quantas marteladas. */
  preco: 3, marteladas: 3,
};

/** Para subir de nível: pagar o preço e, da prefeitura 4 em diante, ter esta parte das construções no nível máximo atual. */
export const SUBIR = 0.6;
export type Moeda = 'sucata' | 'bolinhas';
export const PREFEITURA: readonly { preco: number; moeda: Moeda; maximo: number; abre: AreaId | null; dia: number }[] = [
  { preco: 0, moeda: 'sucata', maximo: 3, abre: 'caixa', dia: 1 },
  { preco: 200, moeda: 'sucata', maximo: 6, abre: 'varanda', dia: 1 },
  { preco: 20000, moeda: 'bolinhas', maximo: 9, abre: 'canteiro', dia: 4 },
  { preco: 250000, moeda: 'bolinhas', maximo: 12, abre: 'gramado', dia: 12 },
  { preco: 1800000, moeda: 'bolinhas', maximo: 15, abre: null, dia: 24 },
  { preco: 9000000, moeda: 'bolinhas', maximo: 18, abre: 'arvore', dia: 41 },
  { preco: 30000000, moeda: 'bolinhas', maximo: 21, abre: null, dia: 100 },
  { preco: 90000000, moeda: 'bolinhas', maximo: 24, abre: 'galpao', dia: 175 },
];
/** Até onde a cidade já foi construída. O que vem depois aparece como meta, mas em obras. */
export const PREFEITURA_PRONTA = 3;
/** Áreas que já têm chão. A prefeitura 3 traz dois brinquedos novos; o canteiro dela ainda está em obras. */
export const AREAS_PRONTAS: readonly AreaId[] = ['caixa', 'esquerda', 'direita', 'fundos', 'varanda'];

/** Máquinas a corda: cada volta na chave dá um pouco de trabalho, até encher a mola. Com o jogo aberto, o Trambolho capricha. */
export const CORDA = { cheia: 8 * HORA, voltas: 4, punhado: 20 * MINUTO, punhadoAberto: 45 * SEGUNDO };

export const MONTE = {
  /** Punhados que cabem no monte e quantos já estão lá no primeiro dia. */
  cabe: 12, comeco: 11,
  /** Sucata por punhado, do mínimo ao máximo. */
  sucata: [1, 2],
  /** A cada tantos punhados sai um brinquedo quebrado, se houver lugar na fila. */
  brinquedoACada: 3,
};

export const CONSERTO = {
  /** Brinquedos esperando conserto ao mesmo tempo, e consertados esperando uma casa. */
  fila: 3, espera: 3,
  /** Peças que sobram de cada estrago resolvido viram sucata: antes da varanda, consertar também ajuda a cidade a crescer. */
  sobra: 1,
  /** Quanto vale resolver cada estrago, em horas de renda, e o mínimo em bolinhas. O que pede ferramenta comprada paga mais. */
  horas: { sujo: 0.2, desmontado: 0.25, amassado: 0.35, descosturado: 0.3, frouxo: 0.2, emperrado: 0.2, desbotado: 0.4 }, minimo: 6,
  /** Um morador enguiça de vez em quando. Nunca o mesmo antes deste descanso. */
  enguico: 7 * HORA, descanso: 10 * HORA,
  /** A máquina também precisa de reparo depois de tantas cordas inteiras. */
  maquinaACada: 3,
};

/** Ferramentas da oficina. As grátis já vêm na caixa; as outras abrem consertos novos, que pagam mais. */
export const FERRAMENTAS = { esponja: 0, agulha: 0, chave: 0, maos: 0, martelo: 80, tintas: 300 };

/** A Snow apronta com o jogo aberto. Estas visitas leves não entram na conta das catástrofes. */
export const SNOW = {
  /** A primeira visita da partida chega até este tempo; as outras, entre `de` e `ate`. */
  primeira: 75 * SEGUNDO, de: 120 * SEGUNDO, ate: 180 * SEGUNDO,
  /** Chance de fazer duas artes na mesma visita, e não uma. */
  duas: 0.6,
  /** Lixo revirado: quantos montinhos espalha e quanto vale cada um. */
  lixo: { montinhos: 3, vale: 2 },
  /** O que cai da boca dela com um toque, e o agrado de quem foi solto. */
  sucata: 1, resgate: { sucata: 2, humor: 3 },
  /** Susto que o lança-bolinhas dá no vizinho quando erra: a chance e o humor que tira. */
  mira: { erra: 0.35, tira: 3 },
  /** Cerca caída e quintal amassado: no máximo tantos ao mesmo tempo na cidade. Antes desta prefeitura, a bagunça dela não tira humor nem abre buraco. */
  juntas: 2, pesaDesde: 2,
  /** Cartas sobre ela: no máximo tantas por partida, fora das três que interrompem. Somem sozinhas. */
  cartas: 1, chance: 0.6, culpaVizinho: 0.4, carta: 8 * HORA,
};

// ---------- humor e imposto ----------
export const HUMOR = {
  /** O humor de quem chega, e o ponto de partida do alvo. */
  base: 65,
  /** Pontos por hora na direção do alvo. */
  sobe: 3, desce: 5,
  /** O relógio do humor anda em passos deste tamanho, contados na idade da cidade: assim, passar de uma vez dá o mesmo que passar aos pedaços. */
  passo: 5 * MINUTO,
  /** Onde cada clima começa. Quem entra em greve só volta ao passar de `volta`. */
  festa: 75, normal: 40, greve: 20, volta: 30,
  /** Com o jogo fechado, ninguém cai abaixo de `piso`, e depois de `para` o humor não muda mais. */
  piso: 25, para: 48 * HORA,
};
export const PAGA = { festa: 1.1, normal: 1, quebra: 0.8, greve: 0 };
/** Quanto a função rende em cada clima. */
export const FUNCIONA = { festa: 1.25, normal: 1, quebra: 0.5, greve: 0 };
export const IMPOSTO = {
  /** Quanto do valor da casa cada faixa paga. */
  faixa: { zero: 0, baixo: 0.5, medio: 1, alto: 1.5 },
  /** Cada toque muda 10% do recomendado, de zero até o dobro. */
  passo: 0.1, teto: 2,
  /** No alvo: de graça, e cada 10% acima do recomendado. */
  gratis: 20, acima: -8,
  /** Quem tem recomendado zero e mesmo assim paga começa com o alvo menor. */
  cobrarDeZero: -10,
  /** Cada nível de cômodo acima do primeiro aumenta o recomendado. */
  porComodo: 0.02,
};
export const VIZINHOS = {
  desafeto: -15, implica: -8, amigo: 6, minimo: -30, maximo: 12,
  /** Vizinha é a casa cujo lote encosta: até esta distância na planta, e no máximo tantas. */
  longe: 2, quantas: 4,
  /** Tapa-ouvidos ou muro: o desafeto pesa isto. Os dois juntos não somam. */
  abafado: 0.5,
};
export const CASA = {
  /** No alvo, por cômodo quebrado. */
  quebrado: -8,
  /** Preço do conserto simples, em qualquer sucata. */
  conserto: 5,
  /** Reforma de um cômodo: sucata e horas do imposto recomendado, por nível. No barraco, só a sucata, e só até o 2. */
  nivel2: { sucata: 10, horas: 2 }, nivel3: { sucata: 30, horas: 8 },
  /** Bravo, o morador quebra um cômodo por dia. O desgaste comum leva um a cada `desgaste`, em média. */
  desgaste: 4 * DIA, respiro: DIA,
  /** A casa do mecânico é sempre a mais torta da rua. */
  desgasteDoMecanico: 2,
  /** Uma ausência quebra no máximo tantos cômodos na cidade inteira. */
  ausencia: 5,
  /** O balde segura a goteira por este tempo. */
  balde: DIA,
};
export const CONFORTO = { porNivel: 1, maximo: 12 };
export const DESEJO = {
  /** De quanto em quanto tempo, em média, e quando ele desiste. */
  acada: 5 * DIA, dura: 3 * DIA,
  /** Não atendido há `espera`, pesa; atendido, alegra por `alegra`. */
  espera: DIA, pesa: -10, atendido: 10, alegra: 2 * DIA,
  /** Chance de um vizinho querer igual, só que maior. */
  inveja: 0.35,
};
/** Pirraça: uma por dia em cada par de desafetos vizinhos. Tira humor na hora e nunca quebra a casa. */
export const PIRRACA = { tira: 5, descanso: DIA, /** Com o jogo aberto, a primeira da partida e o intervalo até a seguinte. */ primeira: 50 * SEGUNDO, intervalo: 75 * SEGUNDO };

// ---------- funções ----------
export const FUNCAO = {
  /** Sucata por hora. */
  robo: 20, soldado: 8,
  /** Cada robô a mais rende menos: o primeiro inteiro, o segundo 60%, os seguintes 40%. */
  robos: [1, 0.6, 0.4],
  /** Humor que o palhaço dá às casas próximas. */
  palhaco: { humor: 8, casas: 8 },
  mecanico: { casas: 8, comodo: 10 * MINUTO, desafeto: 2 },
  carrinho: { casas: 12 },
  /** Turistas por dia e quanto cada um deixa, em horas do imposto da casa. */
  turista: { porDia: 6, horas: 0.5 },
  massinha: { casas: 8, suja: -2 },
  dinossauro: { acelera: 0.25, somam: 2 },
};
/** Banco da oficina: quantos esperam casa sentados. */
export const BANCO = 3;

// ---------- utensílios ----------
export const VAGAS_DE_UTENSILIO = 2;
/** Preço em sucata, efeito no dono, efeito nos vizinhos e quando aparece na oficina (nível de prefeitura). */
export const DE_UTENSILIO = {
  tapaOuvidos: { preco: 25, dono: 0, vizinho: 0, desde: 1 },
  gnomo: { preco: 20, dono: 8, vizinho: -4, desde: 1 },
  balde: { preco: 15, dono: 0, vizinho: 0, desde: 1 },
  sugestoes: { preco: 20, dono: 5, vizinho: 0, desde: 1 },
  muro: { preco: 30, dono: 0, vizinho: 0, desde: 2 },
  karaoke: { preco: 35, dono: 10, vizinho: -5, desde: 2 },
  varal: { preco: 20, dono: 0, vizinho: 0, desde: 2 },
  holofote: { preco: 40, dono: 0, vizinho: -3, desde: 2 },
  alarme: { preco: 25, dono: 0, vizinho: 0, desde: 2 },
  lancaBolinhas: { preco: 30, dono: 0, vizinho: 0, desde: 1 },
  placaSolar: { preco: 40, dono: 0, vizinho: 0, desde: 9 },
} as const;
export const TURISTAS_DO_HOLOFOTE = 2;

// ---------- cartas e missões ----------
export const CARTAS_NUMEROS = {
  /** Humor em que ele reclama e humor em que a queixa some. */
  reclama: 45, passa: 55,
  /** No máximo tantas interrompem o jogador por partida; as outras viram envelope em cima da casa. */
  porPartida: 3, elogios: 1,
  /** Com desafeto ao lado, esta parte das cartas culpa o desafeto. */
  culpa: 0.7,
  /** A queixa de pirraça passa sozinha. */
  pirraca: DIA,
  /** Presente que vem com o elogio, em sucata. */
  presente: 6,
  /** Depois de urso e palhaço morando na cidade, a primeira carta chega em tanto tempo de jogo aberto. */
  estreia: 25 * SEGUNDO, entre: 20 * SEGUNDO,
};
export const MISSAO = { paz: { humor: 50, dura: DIA }, festa: 3, detetive: 5, bonzinho: DIA, ferreiro: 3 * DIA };
