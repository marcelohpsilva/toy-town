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

/** Os bairros. Cada um tem duas ou três caixas, e cada caixa é um quarteirão de seis lotes. */
export type BairroId = 'comeco' | 'varanda' | 'canteiro' | 'gramado' | 'arvore' | 'galpao';
/** As caixas, na ordem em que a cidade cresce. No resto do código, a "área" de um endereço é sempre uma caixa. */
export type AreaId = 'encomenda' | 'sapato' | 'cereal' | 'pizza' | 'videogame' | 'ovos' | 'cha' | 'tenis' | 'ferramentas' | 'chapeu' | 'natal' | 'geladeira' | 'televisao';
export const LOTES_POR_CAIXA = 6;
/** `preco` e `renda` são os da casa comum de nível 1. No começo a casa nasce da reforma de um barraco; ali o preço só serve de base para as melhorias. */
export const BAIRROS: Record<BairroId, { preco: number; renda: number; /** Nível da prefeitura que abre o bairro. */ desde: number }> = {
  comeco: { preco: 20, renda: 6, desde: 1 },
  varanda: { preco: 150, renda: 25, desde: 2 },
  canteiro: { preco: 900, renda: 90, desde: 3 },
  gramado: { preco: 5000, renda: 300, desde: 4 },
  arvore: { preco: 25000, renda: 900, desde: 6 },
  galpao: { preco: 110000, renda: 2600, desde: 8 },
};
/** Em que bairro cada caixa fica, e quanto custa em sucata. Null: abre de graça, com a prefeitura ou quando a primeira do bairro enche. */
export const AREAS: Record<AreaId, { bairro: BairroId; abre: number | null }> = {
  encomenda: { bairro: 'comeco', abre: null }, sapato: { bairro: 'comeco', abre: 30 }, cereal: { bairro: 'comeco', abre: 150 },
  pizza: { bairro: 'varanda', abre: null }, videogame: { bairro: 'varanda', abre: null }, ovos: { bairro: 'canteiro', abre: null }, cha: { bairro: 'canteiro', abre: null },
  tenis: { bairro: 'gramado', abre: null }, ferramentas: { bairro: 'gramado', abre: null }, chapeu: { bairro: 'arvore', abre: null }, natal: { bairro: 'arvore', abre: null }, geladeira: { bairro: 'galpao', abre: null }, televisao: { bairro: 'galpao', abre: null },
};
export const CAIXAS = Object.keys(AREAS) as AreaId[];

/** Os modelos de casa. `preco` e `imposto` multiplicam os da casa comum do bairro; `espera` é quantas melhorias de cômodo o morador acha o mínimo; `desde`, a prefeitura que libera. */
export const MODELOS = {
  papelao: { preco: 1, imposto: 1, espera: 0, desde: 1 },
  carretel: { preco: 1, imposto: 1, espera: 0, desde: 1 },
  lata: { preco: 2, imposto: 1.5, espera: 2, desde: 2 },
  blocos: { preco: 4, imposto: 2.5, espera: 5, desde: 3 },
  console: { preco: 7, imposto: 4, espera: 8, desde: 4 },
} as const;
/** As três classes: quanto cada uma paga e até que modelo pode morar. Sobe quem passa `sobe` feliz; abaixo do normal, a conta recomeça. */
export const CLASSES = { imposto: { 1: 0.5, 2: 1, 3: 1.5 }, ate: { 1: 'lata', 2: 'blocos', 3: 'console' }, sobe: 3 * DIA } as const;
/** Desta prefeitura em diante, construir, melhorar e reformar custam só bolinhas. A sucata fica para consertos, brinquedos, utensílios, presentes e munição. */
export const SO_BOLINHAS = 3;
/** Vender devolve esta parte do que foi gasto. Quem já custou bolinhas devolve bolinhas e mais isto de sucata por nível. */
export const VENDA = { parte: 0.5, sucataPorNivel: 10 };

/** Construções de sucata: preço em sucata no nível 1 e quantas cabem na cidade. */
export type DeSucata = 'barraco' | 'mineradora' | 'torre' | 'quartel';
export type PredioId = DeSucata | 'casa';
export const DE_SUCATA: Record<DeSucata, { preco: number; limite: number }> = {
  barraco: { preco: 10, limite: Infinity },
  mineradora: { preco: 15, limite: 1 },
  torre: { preco: 25, limite: 1 },
  quartel: { preco: 30, limite: 1 },
};
/** Com o que a cidade começa, e o preço da oficina, que fica na aba da caixa e não ocupa lote. Construção aceita qualquer sucata; brinquedo pede o tipo certo. */
export const COMECO = { metal: 16, pano: 12, plastico: 12 } as const;
export const OFICINA = { preco: 10 };
/** Bolinhas por hora do barraco de nível 1. */
export const BARRACO = { renda: 4 };
/** Sucata por hora no nível 1, dos três tipos em partes iguais. Com o jogo fechado, a caçamba enche em `horas` e a mineradora para. */
export const MINERADORA = { aberto: 120, fechado: 60, horas: 8 };
/** Forno de cacos: a mineradora derrete vidro em vez de juntar sucata. Nunca rende mais que esta parte do imposto da cidade. */
export const FORNO = { desde: 3, limite: 0.05 };
/** A torre avista um monte escondido de tempos em tempos. `acada` e `vale` são por nível. */
export const TORRE = { acada: [100 * SEGUNDO, 90 * SEGUNDO, 80 * SEGUNDO], vale: [8, 12, 16], cabem: 2, lugares: 6 };
/** O quartel. Cada soldado sai em ronda, cata e volta em `volta`, só com o jogo aberto. */
export const QUARTEL = {
  volta: 50 * SEGUNDO, traz: 2, treino: 5, /** Quantos saem em ronda atrás de sucata, por maior que seja a tropa. */ rondam: 3,
  /** O posto de guarda de cada caixa: quanto custa erguer e quantos cabem. */ posto: 20, porPosto: 2,
  /** O que cada nível pede e dá. `escudo` é quanto dura a proteção; `recarga`, a munição de um escudo inteiro, em sucata. */
  niveis: [
    { prefeitura: 1, preco: 30, moeda: 'sucata', escudo: 15 * MINUTO, recarga: 10 },
    { prefeitura: 2, preco: 150, moeda: 'sucata', escudo: HORA, recarga: 15 },
    { prefeitura: 3, preco: 3000, moeda: 'bolinhas', escudo: 3 * HORA, recarga: 25 },
    { prefeitura: 4, preco: 60_000, moeda: 'bolinhas', escudo: 8 * HORA, recarga: 40 },
    { prefeitura: 5, preco: 750_000, moeda: 'bolinhas', escudo: 16 * HORA, recarga: 60 },
    { prefeitura: 6, preco: 6_000_000, moeda: 'bolinhas', escudo: DIA, recarga: 80 },
  ],
  /** O símbolo pisca quando falta isto. */ avisa: 5 * MINUTO,
} as const;
/** Reforma: em bolinhas, o barraco vira casa. */
export const REFORMA = 60;

/** Sucata miúda no quintal: uma peça chega a cada `peca`, e cada montinho junta algumas. Um toque leva o montinho inteiro.
 *  Quando o quintal esvazia, outra peça vem em `socorro`: sempre há o que catar, e o jogador nunca fica só esperando. */
export const QUINTAL = { peca: 22 * SEGUNDO, socorro: 4 * SEGUNDO, montinhos: 6, porMontinho: 3, comeco: 10, lugares: 14,
  /** Passou de tantas casas, a cidade grande cata menos: cada caixa tem só dois cantos com sucata, e cada um vale `vezes` o que valia. Recolhido um, o próximo cai em `volta`. */
  casas: 3, cantos: 2, vezes: 3, volta: 30 * SEGUNDO };
/** O robozinho catador que vem com cada caixa: sucata por hora, com o jogo aberto ou fechado, e quantas horas ele aguenta sem ninguém olhar. */
export const CATADOR = { porHora: 20, horas: 8 };

/** Mineradora, torre e quartel cansam e quebram inteiros. Moradia, não: nela quebram os cômodos, um de cada vez.
 *  Construção cansa e quebra. De sucata, aguenta `dura`; as outras, `forte` vezes isso, e o conserto delas custa e demora o dobro. Quebrada, trabalha pela metade. */
export const QUEBRA = {
  dura: 16 * HORA, forte: 2, rende: 0.5,
  /** Entre uma quebra e a seguinte passa pelo menos isto, e nunca há mais que tantas ao mesmo tempo. */
  respiro: 3 * HORA, juntas: 3,
  /** Conserto de uma construção de sucata de nível 1: preço em sucata e quantas marteladas. */
  preco: 3, marteladas: 3,
};

/** Para subir de nível: pagar o preço e ter esta parte das construções no nível máximo atual. */
export const SUBIR = 0.6;
export type Moeda = 'sucata' | 'bolinhas';
export const PREFEITURA: readonly { preco: number; moeda: Moeda; maximo: number; abre: BairroId | null; dia: number }[] = [
  { preco: 0, moeda: 'sucata', maximo: 3, abre: 'comeco', dia: 1 },
  { preco: 200, moeda: 'sucata', maximo: 6, abre: 'varanda', dia: 1 },
  { preco: 20_000, moeda: 'bolinhas', maximo: 9, abre: 'canteiro', dia: 4 },
  { preco: 400_000, moeda: 'bolinhas', maximo: 12, abre: 'gramado', dia: 10 },
  { preco: 5_000_000, moeda: 'bolinhas', maximo: 15, abre: null, dia: 22 },
  { preco: 40_000_000, moeda: 'bolinhas', maximo: 18, abre: 'arvore', dia: 41 },
  { preco: 150_000_000, moeda: 'bolinhas', maximo: 21, abre: null, dia: 80 },
  { preco: 600_000_000, moeda: 'bolinhas', maximo: 24, abre: 'galpao', dia: 130 },
];
/** O prefeito fala no máximo uma vez a cada `respiro`. De madrugada, o robô às vezes confessa. */
export const PREFEITO = { respiro: 3 * MINUTO, sonha: 0.25, noite: [23, 5], candidatos: 3 } as const;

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

/** A Snow só ataca a caixa que está na tela. Com escudo, foge sem nada; sem ele, leva uma coisa por visita. */
export const SNOW = {
  /** A primeira visita da cidade, em tempo de jogo, não leva nada. A segunda demora mais; as outras vêm entre `de` e `ate`. */
  primeira: 7.5 * MINUTO, segunda: 5 * MINUTO, de: 180 * SEGUNDO, ate: 240 * SEGUNDO, /** Quem volta ao jogo tem este sossego. */ sossego: 60 * SEGUNDO,
  /** Uma ou duas artes de passagem, além do roubo. */
  duas: 0.6,
  /** Quando ela foge, fica sucata revirada para catar: quantos montinhos e quanto vale cada um. */
  lixo: { montinhos: 3, vale: 2 },
  /** Do estoque ela leva até `sucata`, e nunca mais que a `parte` dele; de uma casa, até `imposto` do que está na porta; o morador volta sozinho depois de `morador`. */
  rouba: { sucata: 40, parte: 0.5, imposto: HORA, morador: 10 * MINUTO, humor: -10 },
  /** No máximo tantos roubos por partida. Com o jogo fechado, um por ausência, depois de tanto tempo sem escudo. */
  roubos: 3, fechado: 2 * HORA,
  /** Massinha na caixa: o roubo cai para isto. */
  massinha: 0.5,
  /** Alarme de galinha e cachorro avisam com esta antecedência. */
  aviso: 5 * SEGUNDO,
  /** Cartas sobre ela: no máximo tantas por partida, fora das três que interrompem. Somem sozinhas. */
  cartas: 1, chance: 0.6, culpaVizinho: 0.4, carta: 8 * HORA,
};

// ---------- humor e imposto ----------
export const HUMOR = {
  /** O humor de quem chega, e o ponto de partida do alvo. */
  base: 65,
  /** O que é ruim derruba na hora; o que é bom sobe aos poucos, em pontos por hora, com o jogo aberto ou fechado. */
  sobe: 30,
  /** O relógio do humor anda em passos deste tamanho, contados na idade da cidade: assim, passar de uma vez dá o mesmo que passar aos pedaços. */
  passo: 5 * MINUTO,
  /** Onde cada clima começa. Abaixo de `greve`, só para de pagar quem está com o imposto acima do recomendado. */
  festa: 75, normal: 40, greve: 20,
};
export const PAGA = { festa: 1.1, normal: 1, quebra: 0.8, greve: 0 };
/** Quanto a função rende em cada clima. */
export const FUNCIONA = { festa: 1.25, normal: 1, quebra: 0.5, greve: 0 };
export const IMPOSTO = {
  /** Cada toque muda 10% do recomendado, de zero até o dobro. */
  passo: 0.1, teto: 2,
  /** No alvo: de graça, e cada 10% acima do recomendado. */
  gratis: 20, acima: -7,
};
export const VIZINHOS = {
  desafeto: -8, amigo: 6, melhor: 8, minimo: -16, maximo: 12,
  /** Quanto da implicância passa por cada defesa. Com mais de uma, vale só a melhor. */
  abafado: 0.5, cerca: [1, 0.75, 0.5],
};
/** O que cada nível de cômodo faz. Cada um serve para uma coisa só: é isso que faz de cada reforma uma escolha. */
export const COMODO = {
  sala: [0, 8, 15],
  /** O quarto traz filhotes: o primeiro chega logo. */
  quarto: [0, 5 * DIA, 3 * DIA], primeiro: 2 * HORA,
  /** A cozinha aumenta o imposto recomendado. */
  cozinha: [0, 0.1, 0.2],
  /** De quanto em quanto tempo, em média, um cômodo se desgasta. */
  telhado: [4 * DIA, 6 * DIA, 10 * DIA],
} as const;
/** Morador exigente: cada melhoria que falta para o que o modelo pede tira isto. */
export const EXIGENTE = -4;
export const CASA = {
  /** No alvo, por cômodo quebrado, e até onde soma. */
  quebrado: -8, piorQuebrado: -24,
  /** Preço do conserto simples, em qualquer sucata. */
  conserto: 5,
  /** Reforma de um cômodo: sucata e horas do imposto recomendado, por nível. No barraco, só até o 2. Da prefeitura 3 em diante, só as horas de `depois`. */
  nivel2: { sucata: 10, horas: 0, depois: 3 }, nivel3: { sucata: 30, horas: 8, depois: 9 },
  /** Bravo, o morador quebra um cômodo por dia. Em qualquer casa, no máximo um a cada `respiro`. */
  respiro: DIA,
  /** A casa do mecânico é sempre a mais torta da rua. */
  desgasteDoMecanico: 2,
  /** Uma ausência quebra no máximo tantos cômodos na cidade inteira. */
  ausencia: 5,
  /** O balde segura a goteira por este tempo. */
  balde: DIA,
};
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
  robo: 40, soldado: 8,
  /** Cada robô a mais rende menos: o primeiro inteiro, o segundo 60%, os seguintes 40%. */
  robos: [1, 0.6, 0.4],
  /** Palhaço, mecânico e massinha cuidam da caixa onde moram; o carrinho, da dele e da seguinte. */
  palhaco: { humor: 8 },
  mecanico: { comodo: 10 * MINUTO, desafeto: 2 },
  /** Turistas por dia e quanto cada um deixa, em horas do imposto da casa. */
  turista: { porDia: 6, horas: 0.5 },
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
  placaSolar: { preco: 40, dono: 0, vizinho: 0, desde: 3 },
} as const;
export const TURISTAS_DO_HOLOFOTE = 2;
/** Quanto a placa solar aumenta o imposto recomendado. */
export const PLACA_SOLAR = 0.05;

// ---------- quem chega, filhotes e pets ----------
export const CHEGADA = {
  /** Com casa vaga, alguém aparece neste tempo. Sem casa, aparece do mesmo jeito, só que bem depois. */
  demora: 40 * SEGUNDO, semCasa: 10 * MINUTO,
  /** Depois de mandar alguém embora, a casa fica vaga por este tempo: a fama do prefeito se espalhou. */
  fama: HORA, saudade: -10,
};
/** Morador ou trabalhador. O trabalhador paga `imposto` vezes o recomendado, e ajuda a caixa onde mora. */
export const RUMO = {
  imposto: 0.5, /** De quanto em quanto tempo dá para trocar. */ troca: DIA,
  /** Urso vigia noturno: mais prazo nas cartas. Palhaço animador: a mais em cada festa. Boneca decoradora: reforma mais barata. Articulado carregador: consertos mais rápidos. */
  vigia: 2 * MINUTO, animador: 5, decoradora: 0.9, carregador: 1.25,
};
export const FILHOTE = { cresce: DIA };
export const PET = { porCaixa: 2, agrado: 5, preferido: 8, apronta: DIA, formiga: 15 };

// ---------- relações e festas ----------
export const RELACAO = {
  /** Onde cada faixa começa, e com quanto cada dupla nasce. */
  desafeto: -40, amigo: 30, melhor: 70, inicio: { desafeto: -40, neutro: 0, amigo: 40 },
  /** Daqui para cima eles se aturam numa festa, mesmo sem serem amigos. */ paz: -10,
  dia: 5, presente: 15, precoDoPresente: 10, mediacao: 10, tarefa: 20, /** O resultado da tarefa fica exposto por este tempo. */ exposta: DIA,
  /** O aparelho da dupla acaba com a pirraça e aproxima um pouco por dia. */ aparelho: { preco: 15, dia: 5 },
  festa: 10, snow: 3, apartar: 3, brigar: -5, pirraca: -3,
  /** Sucata que cai de uma briga inteira. Cada dupla só conta uma briga por dia. */
  cai: 5,
};
export const FESTA = {
  quantos: 4, humor: 40, descanso: 2 * DIA,
  rua: { pontos: 10, dura: DIA }, churrasco: { pontos: 15, dura: 2 * DIA, vizinhos: 5 },
  /** Quintal no nível 3 sem quatro amigos. */ churrasquinho: { pontos: 5, dura: DIA },
};
/** Com tantas casas em greve na mesma caixa, eles saem em passeata, de tempos em tempos. */
export const PASSEATA = { quantos: 3, repete: 5 * MINUTO, dura: 20 * SEGUNDO };

// ---------- cartas e missões ----------
export const CARTAS_NUMEROS = {
  /** Abaixo desta felicidade, imposto acima do recomendado vira carta. Acima dela, só a partir de tantas vezes o recomendado. */
  reclama: 45, caro: 1.2,
  /** Cartas abertas ao mesmo tempo na cidade, e queixas novas por partida. A vencida continua contando. */
  abertas: 2, porPartida: 3, elogios: 1,
  /** O relógio da carta. Só anda com o jogo aberto e nenhuma carta sendo lida. Venceu, greve. */
  prazo: 10 * MINUTO,
  /** A mesma casa não repete a mesma causa antes disto. */
  repete: DIA,
  /** Tempo de jogo aberto até a primeira queixa da partida e entre uma e outra; sem ninguém para reclamar, tenta de novo logo. */
  primeira: 45 * SEGUNDO, intervalo: 150 * SEGUNDO, tenta: 15 * SEGUNDO,
  /** Casa sem nenhum cômodo melhorado vira queixa depois deste tempo. */
  simples: 6 * HORA,
  /** Resolvida a carta, o imposto não provoca outra greve antes disto. */
  tregua: HORA,
  /** Com vizinho de quem falar mal, esta parte das cartas põe a culpa nele. */
  culpa: 0.7,
  /** A queixa de pirraça passa sozinha. */
  pirraca: DIA,
  /** Presente que vem com o elogio, em sucata. */
  presente: 6,
};
/** O enfeite de tralha: a saída barata de quem acha a casa simples. Vale como reforma por uns dias. */
export const ENFEITE = { preco: 10, dura: 3 * DIA };
export const MISSAO = { paz: { humor: 50, dura: DIA }, festa: 3, detetive: 5, bonzinho: DIA, ferreiro: 3 * DIA };
