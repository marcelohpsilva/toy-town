// Todos os preços, prazos e chances do jogo, num lugar só. Mudou um número? Rode `npm run simular` e confira o ritmo.
// Esta pasta é TypeScript puro: roda no aparelho, nos testes e, mais tarde, no servidor.
export const SEGUNDO = 1000, MINUTO = 60 * SEGUNDO, HORA = 60 * MINUTO, DIA = 24 * HORA;

export const RENDA = {
  /** Com o jogo fechado, aluguéis e fábricas rendem esta parte. */
  fechado: 0.5,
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
/** Bolinhas por hora do barraco de nível 1. */
export const BARRACO = { renda: 4 };
/** Sucata por hora no nível 1. Com o jogo fechado, a caçamba enche em `horas` e a mineradora para. */
export const MINERADORA = { aberto: 40, fechado: 20, horas: 8 };
/** Da prefeitura `desde` em diante, a mineradora separa estas partes da sucata em plástico e metal. Zeradas até os dois existirem no jogo. */
export const SEPARA = { desde: 2, plastico: 0, metal: 0 };
/** A torre avista um monte escondido de tempos em tempos. `acada` e `vale` são por nível. */
export const TORRE = { acada: [100 * SEGUNDO, 90 * SEGUNDO, 80 * SEGUNDO], vale: [8, 12, 16], cabem: 2, lugares: 6 };
/** Cada soldado sai, cata e volta em `volta`, só com o jogo aberto. `soldados` é por nível. */
export const QUARTEL = { volta: 50 * SEGUNDO, traz: 2, soldados: [3, 5, 7] };
/** Reforma: em bolinhas, o barraco vira casa. */
export const REFORMA = 60;

/** Sucata miúda no quintal: uma peça chega a cada `peca`, e cada montinho junta algumas. Um toque leva o montinho inteiro.
 *  Quando o quintal esvazia, outra peça vem em `socorro`: sempre há o que catar, e o jogador nunca fica só esperando. */
export const QUINTAL = { peca: 22 * SEGUNDO, socorro: 4 * SEGUNDO, montinhos: 6, porMontinho: 3, comeco: 10, lugares: 14 };

/** Construção cansa e quebra. De sucata, aguenta `dura`; as outras, `forte` vezes isso, e o conserto delas custa e demora o dobro. Quebrada, trabalha pela metade. */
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
export const PREFEITURA_PRONTA = 2;

/** Máquinas a corda: cada volta na chave dá um pouco de trabalho, até encher a mola. Com o jogo aberto, o Trambolho capricha. */
export const CORDA = { cheia: 8 * HORA, voltas: 4, punhado: 20 * MINUTO, punhadoAberto: 45 * SEGUNDO };

export const MONTE = {
  /** Punhados que cabem no monte e quantos já estão lá no primeiro dia. */
  cabe: 12, comeco: 11,
  /** Sucata por punhado, do mínimo ao máximo. */
  sucata: [1, 1],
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

/** A Snow passa levando lixo na boca. Quem toca nela ganha a sucata que cair. */
export const SNOW = { espera: 70 * SEGUNDO, sucata: 1, porVisita: 4 };
