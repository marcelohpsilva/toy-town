// Tudo o que existe na cidade: brinquedos, estragos, casas, ferramentas e achados. Uma expansão entra aqui, sem mexer nas regras.
import type { AreaId, PredioId } from './precos.ts';

export type Tipo = 'urso' | 'palhaco' | 'robo';
export type Raridade = 'feira' | 'loja' | 'colecao' | 'limitada' | 'sotao';
export type FerramentaId = 'esponja' | 'agulha' | 'chave' | 'maos' | 'martelo' | 'tintas';
export type Estrago = 'sujo' | 'desmontado' | 'amassado' | 'descosturado' | 'frouxo' | 'emperrado' | 'desbotado';
export type ModeloDeCasa = 'papelao' | 'carretel';

export const RARIDADES: Record<Raridade, { nome: string; bonus: number }> = {
  feira: { nome: 'De feira', bonus: 0 }, loja: { nome: 'De loja', bonus: 0.05 }, colecao: { nome: 'De coleção', bonus: 0.1 }, limitada: { nome: 'Edição limitada', bonus: 0.15 }, sotao: { nome: 'Achado do sótão', bonus: 0.25 },
};

/** Na ordem em que se conserta: primeiro limpa, por último pinta. */
export const ESTRAGOS: Record<Estrago, { nome: string; pedido: string; ferramenta: FerramentaId }> = {
  sujo: { nome: 'Coberto de lama', pedido: 'Precisa de um banho', ferramenta: 'esponja' },
  desmontado: { nome: 'Desmontado', pedido: 'Perdeu uns pedaços', ferramenta: 'maos' },
  amassado: { nome: 'Cheio de galos', pedido: 'Alguém achate estes galos', ferramenta: 'martelo' },
  descosturado: { nome: 'Barriga aberta', pedido: 'O algodão está fugindo', ferramenta: 'agulha' },
  frouxo: { nome: 'Parafuso frouxo', pedido: 'O juízo está solto', ferramenta: 'chave' },
  emperrado: { nome: 'Sem corda', pedido: 'A mola dormiu', ferramenta: 'maos' },
  desbotado: { nome: 'Desbotado', pedido: 'Quer uma cor nova', ferramenta: 'tintas' },
};
export const ORDEM_DOS_ESTRAGOS = Object.keys(ESTRAGOS) as Estrago[];

export const FERRAMENTA: Record<FerramentaId, { nome: string; serve: string }> = {
  esponja: { nome: 'Esponja', serve: 'Tira lama e faz cócegas.' },
  maos: { nome: 'Suas mãos', serve: 'Encaixam peças e dão corda.' },
  agulha: { nome: 'Agulha', serve: 'Fecha barriga de urso.' },
  chave: { nome: 'Chave de fenda', serve: 'Aperta o juízo.' },
  martelo: { nome: 'Martelinho', serve: 'Achata galo de lata. O galo discorda.' },
  tintas: { nome: 'Potes de tinta', serve: 'Você escolhe a cor de cada pedaço.' },
};

export interface Brinquedo {
  nome: string;
  /** Nível de prefeitura em que ele passa a morar na cidade. Antes disso, só vem consertar e vai embora. */
  moraDesde: number;
  /** Por que ele ainda não pode morar aqui. */
  porque?: string;
  estragos: Estrago[];
  nomes: string[]; manias: string[];
  /** Pedaços que aceitam tinta. */
  pedacos: string[];
  /** Cores com que ele sai do monte. O primeiro é o original. */
  cores: Partial<Record<string, string>>[];
}
export const BRINQUEDOS: Record<Tipo, Brinquedo> = {
  urso: {
    nome: 'Urso de pelúcia', moraDesde: 1, estragos: ['sujo', 'descosturado', 'desbotado'], pedacos: ['corpo', 'cabeca', 'mao', 'pe', 'touca'],
    nomes: ['Paçoca', 'Cochilo', 'Farofa', 'Bocejo', 'Quindim', 'Cuscuz', 'Almofada', 'Pamonha', 'Canjica', 'Bolota', 'Fubá', 'Nhoque', 'Tapioca', 'Brioche', 'Cobertor', 'Sagu', 'Edredom', 'Pijama', 'Moletom', 'Pantufa'],
    manias: ['Dorme antes de terminar a fra…', 'Guarda bolacha dentro da costura.', 'Ronca em dó maior.', 'Abraça a porta antes de sair.', 'Conta carneirinhos e se perde no dois.', 'Acha que segunda-feira é um sabor.', 'Já hibernou no meio de um aniversário.', 'Dá boa-noite de manhã, por garantia.', 'Só acorda para almoçar, e depois para jantar.', 'Tem medo de tesoura e de secador.', 'Quando boceja, a rua inteira boceja junto.', 'Perdeu o pijama dentro do próprio pijama.'],
    cores: [{}, { corpo: '#d9a35b', cabeca: '#d9a35b', mao: '#d9a35b', pe: '#d9a35b', touca: '#d7263d' }, { corpo: '#7d8794', cabeca: '#7d8794', mao: '#7d8794', pe: '#7d8794', touca: '#ffc629' }, { corpo: '#e58aa6', cabeca: '#e58aa6', mao: '#e58aa6', pe: '#e58aa6', touca: '#7a3fc6' }, { corpo: '#7b4a2c', cabeca: '#7b4a2c', mao: '#7b4a2c', pe: '#7b4a2c', touca: '#14b8a6' }, { corpo: '#8fbf6a', cabeca: '#8fbf6a', mao: '#8fbf6a', pe: '#8fbf6a', touca: '#ff7a24' }],
  },
  palhaco: {
    nome: 'Palhaço de mola', moraDesde: 1, estragos: ['sujo', 'frouxo', 'emperrado', 'desbotado'], pedacos: ['caixa', 'corpo', 'mao', 'sapato', 'cabelo', 'chapeu'],
    nomes: ['Piripaque', 'Faniquito', 'Xilique', 'Biruta', 'Serelepe', 'Piparote', 'Fuzuê', 'Espalhafato', 'Zureta', 'Bafafá', 'Rebuliço', 'Salseiro', 'Patavina', 'Trololó', 'Estrupício', 'Quiproquó', 'Sururu', 'Badalhoca', 'Cambalacho', 'Fricote'],
    manias: ['Se assusta com a própria piada.', 'Conta piada para a caixa de correio.', 'Só dorme com a tampa fechada.', 'Treina tropeço todo dia, às seis.', 'Ri primeiro e entende depois.', 'Estragou a própria festa surpresa.', 'Tem um nariz reserva para domingo.', 'Cumprimenta dando bóing.', 'Não cabe em nenhum elevador.', 'Escondeu uma torta. Esqueceu onde.', 'Cobra ingresso de quem passa na calçada.', 'Aplaude quando chove.'],
    cores: [{}, { caixa: '#2f7de1', corpo: '#ff7a24', mao: '#ff7a24', cabelo: '#43b649' }, { caixa: '#43b649', corpo: '#e3202c', mao: '#e3202c', cabelo: '#ff7a24', chapeu: '#2f7de1' }, { caixa: '#8a4be0', corpo: '#ffc629', mao: '#ffc629', cabelo: '#ff6fae' }, { caixa: '#ff6fae', corpo: '#14b8a6', mao: '#14b8a6', cabelo: '#ffc629', chapeu: '#8a4be0' }],
  },
  robo: {
    nome: 'Robô de lata', moraDesde: 5, porque: 'Precisa de pilha, e aqui ainda não tem.', estragos: ['sujo', 'desmontado', 'amassado', 'desbotado'], pedacos: ['corpo', 'cabeca', 'mao', 'pe'],
    nomes: ['Rebimboca', 'Bugiganga', 'Gambiarra', 'Arruela', 'Catraca', 'Lataria', 'Alicate', 'Fusível', 'Tomada', 'Ferrolho', 'Dobradiça', 'Disjuntor', 'Geringonça', 'Parafuseta', 'Manivela', 'Curto'],
    manias: ['Pede desculpa para a cadeira.', 'Guarda reclamações por ordem de cheiro.', 'Sonha em ser torradeira.', 'Dá bom-dia em ordem alfabética.', 'Tem cócega no parafuso catorze.', 'Acha que a geladeira é chefe dele.', 'Enferruja só de ouvir “piscina”.', 'Conta até três e pula o dois.', 'Guarda nota fiscal de abraço.', 'Agradece à porta automática.'],
    cores: [{}, { corpo: '#2f7de1', cabeca: '#2f7de1', mao: '#ffc629', pe: '#2f7de1' }, { corpo: '#43b649', cabeca: '#43b649', mao: '#ff6fae', pe: '#43b649' }, { corpo: '#e3202c', cabeca: '#e3202c', mao: '#f1ead8', pe: '#e3202c' }, { corpo: '#8a4be0', cabeca: '#8a4be0', mao: '#14b8a6', pe: '#8a4be0' }],
  },
};
/** Como cada pedaço se chama na hora de pintar. */
export const NOME_DO_PEDACO: Record<string, string> = { corpo: 'corpo', cabeca: 'cabeça', mao: 'mãos', pe: 'pés', touca: 'touca', caixa: 'caixa', sapato: 'sapatos', cabelo: 'cabelo', chapeu: 'chapéu' };
export const TIPOS = Object.keys(BRINQUEDOS) as Tipo[];
/** Enfeite que distingue dois brinquedos do mesmo tipo. */
export const ENFEITES = ['nenhum', 'oculos', 'bigode', 'gravata', 'curativo', 'flor'] as const;
export type Enfeite = (typeof ENFEITES)[number];

export const POTES = ['#e3202c', '#ff7a24', '#ffc629', '#43b649', '#14b8a6', '#2f7de1', '#8a4be0', '#ff6fae'] as const;
export const NOME_DO_POTE: Record<string, string> = { '#e3202c': 'Vermelho', '#ff7a24': 'Laranja', '#ffc629': 'Amarelo', '#43b649': 'Verde', '#14b8a6': 'Turquesa', '#2f7de1': 'Azul', '#8a4be0': 'Roxo', '#ff6fae': 'Rosa' };

export const CASAS: Record<ModeloDeCasa, { nome: string; frase: string }> = {
  papelao: { nome: 'Casa de papelão', frase: 'Cheira a mudança.' },
  carretel: { nome: 'Casa de carretel', frase: 'Dá voltas, mas é da família.' },
};
/** O que dá para levantar. `faz` é a linha da lista de construir; `frase`, a da ficha. */
export const PREDIOS: Record<PredioId, { nome: string; faz: string; frase: string }> = {
  barraco: { nome: 'Barraco', faz: 'Abriga um morador, que paga aluguel.', frase: 'Em pé por teimosia.' },
  mineradora: { nome: 'Mineradora', faz: 'Cava sucata sozinha, até com o jogo fechado.', frase: 'Cava primeiro e pergunta depois.' },
  torre: { nome: 'Torre de vigia', faz: 'Avista montes de sucata escondidos.', frase: 'Balança com o vento e com a opinião dos outros.' },
  quartel: { nome: 'Quartel', faz: 'Os soldados de tampinha buscam sucata.', frase: 'Meia-volta, volver. A outra meia.' },
  casa: { nome: 'Casa', faz: 'Rende mais e aguenta o dobro do tempo.', frase: 'Tem porta que fecha.' },
};
export const NOME_DA_AREA: Record<AreaId, string> = { caixa: 'Caixa de papelão', esquerda: 'Aba da esquerda', direita: 'Aba da direita', fundos: 'Aba do fundo', varanda: 'Varanda', canteiro: 'Canteiro de flores', gramado: 'Gramado', arvore: 'Casa da árvore', galpao: 'Galpão' };

/** Coisas sem valor nenhum que saem do monte junto com as bolinhas. `forma` diz qual peça voa. */
export type Forma = 'tampinha' | 'botao' | 'dado' | 'engrenagem' | 'pilha' | 'lapis' | 'roda' | 'parafuso' | 'meia' | 'carretel';
export const COISAS: readonly [nome: string, forma: Forma][] = [
  ['Meia sem par', 'meia'], ['Dado sem o seis', 'dado'], ['Botão gigante', 'botao'], ['Pilha do século passado', 'pilha'], ['Meio lápis', 'lapis'], ['Tampinha premiada: tente outra vez', 'tampinha'],
  ['Engrenagem de coisa nenhuma', 'engrenagem'], ['Rodinha que fugiu do carrinho', 'roda'], ['Parafuso que sobrou', 'parafuso'], ['Carretel sem linha', 'carretel'], ['Botão de casaco de boneca', 'botao'], ['Outra meia. Também sem par', 'meia'],
  ['Tampinha que se acha moeda', 'tampinha'], ['Lápis que só escreve “oi”', 'lapis'], ['Dado viciado em café', 'dado'], ['Parafuso de reserva do reserva', 'parafuso'],
];
/** Nomes sugeridos para uma cidade nova. */
export const CIDADES = ['Vila Papelão', 'São João do Barbante', 'Nova Tampinha', 'Caixa Alta', 'Botão Grande', 'Porto Papelão', 'Vila Fita Crepe', 'Monte Sucata', 'Santa Rita da Rolha', 'Carretel do Sul', 'Alto do Grampeador', 'Pregador das Almas'];
