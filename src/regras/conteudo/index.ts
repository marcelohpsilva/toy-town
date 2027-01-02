// Tudo o que existe na cidade: brinquedos, estragos, casas, ferramentas e achados. Uma expansão entra aqui, sem mexer nas regras.
import type { MODELOS, PredioId } from '../precos.ts';

/** Os dez brinquedos. Robô, urso e palhaço são os três primeiros e brigam em triângulo. */
export type Tipo = 'robo' | 'urso' | 'palhaco' | 'soldado' | 'mecanico' | 'boneca' | 'carrinho' | 'articulado' | 'massinha' | 'dinossauro';
/** Os três tipos de sucata. */
export type Material = 'metal' | 'pano' | 'plastico';
export type Raridade = 'feira' | 'loja' | 'colecao' | 'limitada' | 'sotao';
export type FerramentaId = 'esponja' | 'agulha' | 'chave' | 'maos' | 'martelo' | 'tintas';
export type Estrago = 'sujo' | 'desmontado' | 'amassado' | 'descosturado' | 'frouxo' | 'emperrado' | 'desbotado';
export type ModeloDeCasa = keyof typeof MODELOS;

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
  estragos: Estrago[];
  nomes: string[]; manias: string[];
  /** Pedaços que aceitam tinta. */
  pedacos: string[];
  /** Cores com que ele sai do monte. O primeiro é o original. */
  cores: Partial<Record<string, string>>[];
}
export const BRINQUEDOS: Record<Tipo, Brinquedo> = {
  urso: {
    nome: 'Urso de pelúcia', estragos: ['sujo', 'descosturado', 'desbotado'], pedacos: ['corpo', 'cabeca', 'mao', 'pe', 'touca'],
    nomes: ['Cochilo', 'Tufo', 'Almofada', 'Seu Domingo', 'Paçoca', 'Farofa', 'Bocejo', 'Quindim', 'Cuscuz', 'Pamonha', 'Canjica', 'Bolota', 'Fubá', 'Nhoque', 'Tapioca', 'Brioche', 'Cobertor', 'Sagu', 'Edredom', 'Pijama', 'Moletom', 'Pantufa'],
    manias: ['Dorme antes de terminar a fra…', 'Guarda bolacha dentro da costura.', 'Ronca em dó maior.', 'Abraça a porta antes de sair.', 'Conta carneirinhos e se perde no dois.', 'Acha que segunda-feira é um sabor.', 'Já hibernou no meio de um aniversário.', 'Dá boa-noite de manhã, por garantia.', 'Só acorda para almoçar, e depois para jantar.', 'Tem medo de tesoura e de secador.', 'Quando boceja, a rua inteira boceja junto.', 'Perdeu o pijama dentro do próprio pijama.'],
    cores: [{}, { corpo: '#d9a35b', cabeca: '#d9a35b', mao: '#d9a35b', pe: '#d9a35b', touca: '#d7263d' }, { corpo: '#7d8794', cabeca: '#7d8794', mao: '#7d8794', pe: '#7d8794', touca: '#ffc629' }, { corpo: '#e58aa6', cabeca: '#e58aa6', mao: '#e58aa6', pe: '#e58aa6', touca: '#7a3fc6' }, { corpo: '#7b4a2c', cabeca: '#7b4a2c', mao: '#7b4a2c', pe: '#7b4a2c', touca: '#14b8a6' }, { corpo: '#8fbf6a', cabeca: '#8fbf6a', mao: '#8fbf6a', pe: '#8fbf6a', touca: '#ff7a24' }],
  },
  palhaco: {
    nome: 'Palhaço de mola', estragos: ['sujo', 'frouxo', 'emperrado', 'desbotado'], pedacos: ['caixa', 'corpo', 'mao', 'sapato', 'cabelo', 'chapeu'],
    nomes: ['Molinha', 'Piruá', 'Seu Risadinha', 'Tum-Tum', 'Piripaque', 'Faniquito', 'Xilique', 'Biruta', 'Serelepe', 'Piparote', 'Fuzuê', 'Espalhafato', 'Zureta', 'Bafafá', 'Rebuliço', 'Salseiro', 'Patavina', 'Trololó', 'Estrupício', 'Quiproquó', 'Sururu', 'Badalhoca', 'Cambalacho', 'Fricote'],
    manias: ['Se assusta com a própria piada.', 'Conta piada para a caixa de correio.', 'Só dorme com a tampa fechada.', 'Treina tropeço todo dia, às seis.', 'Ri primeiro e entende depois.', 'Estragou a própria festa surpresa.', 'Tem um nariz reserva para domingo.', 'Cumprimenta dando bóing.', 'Não cabe em nenhum elevador.', 'Escondeu uma torta. Esqueceu onde.', 'Cobra ingresso de quem passa na calçada.', 'Aplaude quando chove.'],
    cores: [{}, { caixa: '#2f7de1', corpo: '#ff7a24', mao: '#ff7a24', cabelo: '#43b649' }, { caixa: '#43b649', corpo: '#e3202c', mao: '#e3202c', cabelo: '#ff7a24', chapeu: '#2f7de1' }, { caixa: '#8a4be0', corpo: '#ffc629', mao: '#ffc629', cabelo: '#ff6fae' }, { caixa: '#ff6fae', corpo: '#14b8a6', mao: '#14b8a6', cabelo: '#ffc629', chapeu: '#8a4be0' }],
  },
  robo: {
    nome: 'Robô de lata', estragos: ['sujo', 'desmontado', 'amassado', 'desbotado'], pedacos: ['corpo', 'cabeca', 'mao', 'pe'],
    nomes: ['Sr. Bip', 'Lata-7', 'Parafuso', 'Sucatão', 'Rebimboca', 'Bugiganga', 'Gambiarra', 'Arruela', 'Catraca', 'Lataria', 'Alicate', 'Fusível', 'Tomada', 'Ferrolho', 'Dobradiça', 'Disjuntor', 'Geringonça', 'Parafuseta', 'Manivela', 'Curto'],
    manias: ['Pede desculpa para a cadeira.', 'Guarda reclamações por ordem de cheiro.', 'Sonha em ser torradeira.', 'Dá bom-dia em ordem alfabética.', 'Tem cócega no parafuso catorze.', 'Acha que a geladeira é chefe dele.', 'Enferruja só de ouvir “piscina”.', 'Conta até três e pula o dois.', 'Guarda nota fiscal de abraço.', 'Agradece à porta automática.'],
    cores: [{}, { corpo: '#2f7de1', cabeca: '#2f7de1', mao: '#ffc629', pe: '#2f7de1' }, { corpo: '#43b649', cabeca: '#43b649', mao: '#ff6fae', pe: '#43b649' }, { corpo: '#e3202c', cabeca: '#e3202c', mao: '#f1ead8', pe: '#e3202c' }, { corpo: '#8a4be0', cabeca: '#8a4be0', mao: '#14b8a6', pe: '#8a4be0' }],
  },
  soldado: {
    nome: 'Soldado', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['corpo', 'cabeca', 'mao', 'pe', 'capacete'],
    nomes: ['Cabo Tampinha', 'Sargento Rebarba', 'Recruta Verde', 'Capitã Forma', 'Major Encaixe', 'Tenente Bolha', 'Cabo Plástico', 'Soldado Raso', 'Coronel Molde', 'Alferes Pingo'],
    manias: ['Bate continência para a caixa de correio.', 'Pede senha a quem já entrou.', 'Dorme em pé e chama de vigília.', 'Revista a própria sombra.', 'Anota o horário das formigas.', 'Declarou trégua com a torradeira.', 'Chama o banho de operação anfíbia.', 'Marcha até a geladeira. É longe, aos pulinhos.', 'Conta as uvas antes e depois do lanche.', 'Tem um mapa da própria sala.'],
    cores: [{}, { corpo: '#c2a35a', cabeca: '#c2a35a', mao: '#c2a35a', pe: '#c2a35a', capacete: '#a5863f' }, { corpo: '#5b87b8', cabeca: '#5b87b8', mao: '#5b87b8', pe: '#5b87b8', capacete: '#41658f' }, { corpo: '#8b9198', cabeca: '#8b9198', mao: '#8b9198', pe: '#8b9198', capacete: '#6b7178' }, { corpo: '#c25b4a', cabeca: '#c25b4a', mao: '#c25b4a', pe: '#c25b4a', capacete: '#8f3d30' }],
  },
  mecanico: {
    nome: 'Mecânico de blocos', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['macacao', 'camisa', 'cabeca', 'mao', 'pe', 'bone'],
    nomes: ['Seu Encaixe', 'Tijolinho', 'Mestre Pino', 'Dona Laje', 'Clique', 'Dona Arruela', 'Zé Pecinha', 'Seu Bloco', 'Mestra Rosca', 'Sobrou Uma'],
    manias: ['Assobia antes de dizer o preço.', 'Acha lindo laranja com roxo.', 'Mede tudo com o próprio pé.', 'Guarda uma peça no boné, por via das dúvidas.', 'Diz “rapidinho” e some até quinta.', 'Culpa o mecânico anterior. Era ele.', 'Almoça às onze. Às onze e meia também.', 'Empresta o braço e depois procura.', 'Tem 812 pecinhas. Faltam sempre três.', 'Bate na parede e escuta se ela tosse.'],
    cores: [{}, { macacao: '#e3202c', camisa: '#ffc629', bone: '#2f7de1' }, { macacao: '#43b649', camisa: '#ff7a24', bone: '#8a4be0' }, { macacao: '#8a4be0', camisa: '#43b649', bone: '#ff7a24' }, { macacao: '#33415c', camisa: '#ff6fae', bone: '#ffc629' }],
  },
  boneca: {
    nome: 'Boneca de luxo', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['vestido', 'cabelo', 'sapato', 'mao'],
    nomes: ['Duquesa', 'Valentina', 'Perla', 'Dona Glamour', 'Marquesa', 'Lantejoula', 'Bianca Brilho', 'Madame Laço', 'Safira', 'Condessa Purpurina'],
    manias: ['Acena para fotógrafos que não existem.', 'Entra em casa de costas, pela pose.', 'Tem um espelho para cada humor.', 'Chama a chuva de falta de educação.', 'Só atravessa a rua se for passarela.', 'Dá autógrafo na conta de luz.', 'Agradece prêmio que não ganhou.', 'Descansa em pé. O salto não dobra.', 'Tem 40 sapatos, todos do pé esquerdo.', 'Suspira em francês.'],
    cores: [{}, { vestido: '#7a3fc6', cabelo: '#2c1a12', sapato: '#ffc629' }, { vestido: '#14b8a6', cabelo: '#c1502a', sapato: '#ff6fae' }, { vestido: '#d7263d', cabelo: '#1c1a22', sapato: '#f2f2f2' }, { vestido: '#2f7de1', cabelo: '#f1e4c0', sapato: '#8a4be0' }],
  },
  carrinho: {
    nome: 'Carrinho', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['corpo', 'faixa', 'mao', 'roda'],
    nomes: ['Turbo', 'Faísca', 'Volta Rápida', 'Seu Freio', 'Zunido', 'Marcha Lenta', 'Dona Curva', 'Derrapada', 'Pistão', 'Bafo Quente'],
    manias: ['Dá seta dentro de casa.', 'Narra o próprio café da manhã.', 'Estaciona em três vagas, por respeito a si mesmo.', 'Faz pit stop para beber água.', 'Já ultrapassou a própria sombra.', 'Freia para borboleta. E capota.', 'Comemora quando o sinal abre.', 'Acha que todo mundo está atrás dele.', 'Buzina para a lua sair da frente.', 'Dorme com o motor ligado, bem baixinho.'],
    cores: [{}, { corpo: '#2f7de1', faixa: '#ffffff' }, { corpo: '#ffc629', faixa: '#23262e' }, { corpo: '#43b649', faixa: '#ffc629' }, { corpo: '#8a4be0', faixa: '#ff6fae' }],
  },
  articulado: {
    nome: 'Articulado', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['corpo', 'calca', 'mao', 'pe', 'cabelo'],
    nomes: ['Flex', 'Estalo', 'Jonas Junta', 'Dona Pose', 'Cotovelo', 'Rótula', 'Capitão Quadril', 'Dobradinha', 'Jéssica Joelho', 'Torcicolo'],
    manias: ['Faz pose para abrir a porta.', 'Trava quando espirra.', 'Tem um lado bom. Ainda procura qual.', 'Cumprimenta com o cotovelo ao contrário.', 'Ensaia tropeço para parecer natural.', 'Contrai o abdômen de plástico.', 'Já ficou de braço erguido por nove dias.', 'Olha o horizonte. O horizonte é o muro.', 'Range quando mente.', 'Senta em câmera lenta.'],
    cores: [{}, { corpo: '#2f7de1', calca: '#e3202c', cabelo: '#f0c14b', pe: '#e3202c' }, { corpo: '#43b649', calca: '#3a3f4d', cabelo: '#c1502a', pe: '#ffc629' }, { corpo: '#ffc629', calca: '#7a3fc6', cabelo: '#1c1a22', pe: '#7a3fc6' }, { corpo: '#23262e', calca: '#23262e', cabelo: '#e9e4d8', pe: '#ff7a24' }],
  },
  massinha: {
    nome: 'Massinha', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['corpo', 'mao', 'bolinha'],
    nomes: ['Grudinha', 'Rolinho', 'Lili Mole', 'Gosma', 'Bolota', 'Pudim', 'Dona Meleca', 'Croquete', 'Amassadinho', 'Chicletão'],
    manias: ['Abraça e esquece de soltar.', 'Já foi confundida com sobremesa.', 'Coleciona impressões digitais.', 'Tentou ser um cavalo. Foi uma mesa.', 'Escorrega de propósito.', 'Guarda um botão que não é dela.', 'Seca nas pontas quando fica triste.', 'Passa por baixo da porta para fazer surpresa.', 'Muda de forma quando mente.', 'Acha que todo mundo é um abraço.'],
    cores: [{}, { corpo: '#ff6fae', mao: '#ff6fae', bolinha: '#ffc629' }, { corpo: '#43b649', mao: '#43b649', bolinha: '#ff7a24' }, { corpo: '#2fa8e1', mao: '#2fa8e1', bolinha: '#ff6fae' }, { corpo: '#ff7a24', mao: '#ff7a24', bolinha: '#8a4be0' }],
  },
  dinossauro: {
    nome: 'Dinossauro', estragos: ['sujo', 'desmontado', 'desbotado'], pedacos: ['corpo', 'barriga', 'espinho', 'mao', 'pe'],
    nomes: ['Pisão', 'Dentinho', 'Dona Cauda', 'Trovão', 'Fofossauro', 'Terremoto', 'Delicado', 'Dona Pegada', 'Biscoito', 'Fóssil'],
    manias: ['Pede licença para o vento.', 'Acha que cabe na casinha do cachorro.', 'Anda na ponta dos pés. A rua treme igual.', 'Cheira flor e engole o vaso.', 'Usa a cauda como desculpa.', 'Já pediu perdão a um degrau.', 'Tem uma xícara que não deixa ninguém lavar.', 'Espirra e muda o mapa.', 'Coleciona coisas pequenas. Eram grandes antes.', 'Diz “ops” antes de fazer.'],
    cores: [{}, { corpo: '#3aa0c9', barriga: '#dff1f2', espinho: '#ff7a24', mao: '#3aa0c9', pe: '#3aa0c9' }, { corpo: '#d98236', barriga: '#fbe6bd', espinho: '#6b3fa0', mao: '#d98236', pe: '#d98236' }, { corpo: '#9b59c9', barriga: '#f1dff5', espinho: '#ffc629', mao: '#9b59c9', pe: '#9b59c9' }, { corpo: '#d9566a', barriga: '#ffe1d6', espinho: '#2fa89a', mao: '#d9566a', pe: '#d9566a' }],
  },
};
/** Como cada pedaço se chama na hora de pintar. */
export const NOME_DO_PEDACO: Record<string, string> = { corpo: 'corpo', cabeca: 'cabeça', mao: 'mãos', pe: 'pés', touca: 'touca', caixa: 'caixa', sapato: 'sapatos', cabelo: 'cabelo', chapeu: 'chapéu', capacete: 'capacete', macacao: 'macacão', camisa: 'camisa', bone: 'boné', vestido: 'vestido', faixa: 'faixa', roda: 'rodas', calca: 'calça', bolinha: 'bolinha', barriga: 'barriga', espinho: 'espinhos' };
/** Quem chega estragado à porta da cidade; os outros saem da oficina, porque trabalham. O soldado mora no quartel. */
export const QUE_CHEGAM: readonly Tipo[] = ['urso', 'palhaco', 'boneca', 'articulado'];
export const ehTrabalhador = (t: Tipo): boolean => !QUE_CHEGAM.includes(t);
export const TIPOS: readonly Tipo[] = ['robo', 'urso', 'palhaco', 'soldado', 'mecanico', 'boneca', 'carrinho', 'articulado', 'massinha', 'dinossauro'];
export const MATERIAIS: readonly Material[] = ['metal', 'pano', 'plastico'];
export const NOME_DO_MATERIAL: Record<Material, string> = { metal: 'metal', pano: 'pano', plastico: 'plástico' };
/** Enfeite que distingue dois brinquedos do mesmo tipo. */
export const ENFEITES = ['nenhum', 'oculos', 'bigode', 'gravata', 'curativo', 'flor'] as const;
export type Enfeite = (typeof ENFEITES)[number];

export const POTES = ['#e3202c', '#ff7a24', '#ffc629', '#43b649', '#14b8a6', '#2f7de1', '#8a4be0', '#ff6fae', '#fbf7ee'] as const;
export const NOME_DO_POTE: Record<string, string> = { '#e3202c': 'Vermelho', '#ff7a24': 'Laranja', '#ffc629': 'Amarelo', '#43b649': 'Verde', '#14b8a6': 'Turquesa', '#2f7de1': 'Azul', '#8a4be0': 'Roxo', '#ff6fae': 'Rosa', '#fbf7ee': 'Branco' };

/** As casas: a piada de cada uma. O preço, o imposto e o que o morador espera ficam em precos.ts. */
export const CASAS: Record<ModeloDeCasa, { nome: string; frase: string }> = {
  papelao: { nome: 'Casa de papelão', frase: 'Cheira a mudança.' },
  carretel: { nome: 'Casa de carretel', frase: 'Dá voltas, mas é da família.' },
  lata: { nome: 'Lata de biscoito', frase: 'Todo mundo abre achando que é biscoito. É linha de costura.' },
  blocos: { nome: 'Casa de blocos', frase: 'Sólida. Desde que ninguém pise descalço.' },
  console: { nome: 'Videogame antigo', frase: 'Às vezes trava. Assopre a porta e tente de novo.' },
};
/** O que dá para levantar. `frase` é a piada; `faz`, o efeito, com número. */
export const PREDIOS: Record<PredioId, { nome: string; faz: string; frase: string }> = {
  barraco: { nome: 'Barraco', faz: 'Casa para 1 morador. Imposto de até 4 por hora.', frase: 'Em pé por teimosia.' },
  mineradora: { nome: 'Mineradora', faz: '120 de sucata por hora, 60 com o jogo fechado.', frase: 'Cavar é fácil. O buraco é que dá trabalho.' },
  torre: { nome: 'Torre de vigia', faz: 'Acha um monte de 8 de sucata a cada 100 segundos.', frase: 'Vê tudo. Entende metade.' },
  quartel: { nome: 'Quartel', faz: 'Escudo contra a Snow por 15 minutos. Cabem 2 soldados.', frase: 'Disciplina, coragem e água com sabão.' },
  casa: { nome: 'Casa', faz: 'Casa para 1 morador. Os cômodos chegam ao nível 3.', frase: 'Tem porta que fecha.' },
};

/** Coisas sem valor nenhum que saem do monte junto com as bolinhas. `forma` diz qual peça voa. */
export type Forma = 'tampinha' | 'botao' | 'dado' | 'engrenagem' | 'pilha' | 'lapis' | 'roda' | 'parafuso' | 'meia' | 'carretel';
export const COISAS: readonly [nome: string, forma: Forma][] = [
  ['Meia sem par', 'meia'], ['Dado sem o seis', 'dado'], ['Botão gigante', 'botao'], ['Pilha do século passado', 'pilha'], ['Meio lápis', 'lapis'], ['Tampinha premiada: tente outra vez', 'tampinha'],
  ['Engrenagem de coisa nenhuma', 'engrenagem'], ['Rodinha que fugiu do carrinho', 'roda'], ['Parafuso que sobrou', 'parafuso'], ['Carretel sem linha', 'carretel'], ['Botão de casaco de boneca', 'botao'], ['Outra meia. Também sem par', 'meia'],
  ['Tampinha que se acha moeda', 'tampinha'], ['Lápis que só escreve “oi”', 'lapis'], ['Dado viciado em café', 'dado'], ['Parafuso de reserva do reserva', 'parafuso'],
];
/** De que é feita cada coisa que sai do monte: o jogador vê o tipo antes de cavar. */
export const FEITO_DE: Record<Forma, Material> = { tampinha: 'metal', botao: 'plastico', dado: 'plastico', engrenagem: 'metal', pilha: 'metal', lapis: 'plastico', roda: 'plastico', parafuso: 'metal', meia: 'pano', carretel: 'pano' };
/** Nomes sugeridos para uma cidade nova. */
export const CIDADES = ['Vila Papelão', 'São João do Barbante', 'Nova Tampinha', 'Caixa Alta', 'Botão Grande', 'Porto Papelão', 'Vila Fita Crepe', 'Monte Sucata', 'Santa Rita da Rolha', 'Carretel do Sul', 'Alto do Grampeador', 'Pregador das Almas'];

export * from './comodos.ts';
export * from './utensilios.ts';
export * from './personagens.ts';
export * from './cartas.ts';
export * from './missoes.ts';
export * from './caixas.ts';
export * from './pets.ts';
export * from './greves.ts';
export * from './tropa.ts';
export * from './prefeitos.ts';
export * from './duplas.ts';
export * from './queixas.ts';
export * from './pazes.ts';
