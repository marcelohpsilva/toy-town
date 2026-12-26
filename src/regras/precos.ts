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

/** Cada nível encarece a construção e rende um pouco mais que o anterior. */
export const NIVEL = { encarece: 1.45, rende: 1.05 };

export type AreaId = 'caixa' | 'varanda' | 'canteiro' | 'gramado' | 'arvore' | 'galpao';
export const AREAS: Record<AreaId, { lotes: number; preco: number; renda: number }> = {
  caixa: { lotes: 6, preco: 20, renda: 6 },
  varanda: { lotes: 8, preco: 150, renda: 25 },
  canteiro: { lotes: 10, preco: 900, renda: 90 },
  gramado: { lotes: 10, preco: 5000, renda: 300 },
  arvore: { lotes: 12, preco: 25000, renda: 900 },
  galpao: { lotes: 12, preco: 110000, renda: 2600 },
};

/** Para subir de nível: pagar o preço e ter esta parte das construções no nível máximo atual. */
export const SUBIR = 0.6;
export const PREFEITURA: readonly { preco: number; maximo: number; abre: AreaId | null; dia: number }[] = [
  { preco: 0, maximo: 3, abre: 'caixa', dia: 1 },
  { preco: 1500, maximo: 6, abre: 'varanda', dia: 3 },
  { preco: 20000, maximo: 9, abre: 'canteiro', dia: 6 },
  { preco: 250000, maximo: 12, abre: 'gramado', dia: 12 },
  { preco: 1800000, maximo: 15, abre: null, dia: 24 },
  { preco: 9000000, maximo: 18, abre: 'arvore', dia: 41 },
  { preco: 30000000, maximo: 21, abre: null, dia: 100 },
  { preco: 90000000, maximo: 24, abre: 'galpao', dia: 175 },
];

/** Máquinas a corda: cada volta na chave dá um pouco de trabalho, até encher a mola. */
export const CORDA = { cheia: 8 * HORA, voltas: 4, punhado: 20 * MINUTO };

export const MONTE = {
  /** Punhados que cabem no monte e quantos já estão lá no primeiro dia. */
  cabe: 12, comeco: 11,
  /** Bolinhas por punhado: o que for maior entre o mínimo e estes minutos de renda. */
  minimo: 3, minutos: 6,
  /** A cada tantos punhados sai um brinquedo quebrado, se houver lugar na fila. */
  brinquedoACada: 4,
  /** Bolinhas dos primeiros punhados: com o primeiro aluguel de cada morador, pagam as três primeiras casas. */
  primeiras: [9, 11, 6, 8, 9, 10, 10],
};

export const CONSERTO = {
  /** Brinquedos esperando ao mesmo tempo. */
  fila: 3,
  /** Quanto vale resolver cada estrago, em horas de renda, e o mínimo em bolinhas. O que pede ferramenta comprada paga mais. */
  horas: { sujo: 0.5, desmontado: 0.7, amassado: 1, descosturado: 0.8, frouxo: 0.6, emperrado: 0.6, desbotado: 1.2 }, minimo: 6,
  /** Um morador enguiça de vez em quando. Nunca o mesmo antes deste descanso. */
  enguico: 7 * HORA, descanso: 10 * HORA,
  /** A máquina também precisa de reparo depois de tantas cordas inteiras. */
  maquinaACada: 3,
};

/** Ferramentas da oficina. As grátis já vêm na caixa; as outras abrem consertos novos, que pagam mais. */
export const FERRAMENTAS = { esponja: 0, agulha: 0, chave: 0, maos: 0, martelo: 80, tintas: 300 };

/** A Snow passa levando lixo na boca. Quem toca nela ganha o que cair. */
export const SNOW = { espera: 70 * SEGUNDO, minutos: 5, minimo: 2, porVisita: 4 };
