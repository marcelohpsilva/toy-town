// As caixas da cidade: cada uma é um quarteirão. Nome, estampa e cores. Todas as marcas são inventadas. Quem abre o quê está em precos.ts.
import type { AreaId, BairroId } from '../precos.ts';

/** Como a caixa é por fora. `estampa` escolhe o desenho; as cores valem para o papelão, a tinta e o detalhe. */
export type Estampa = 'fita' | 'risco' | 'grao' | 'pizza' | 'pixel' | 'ovo' | 'folha' | 'onda' | 'grade' | 'laco' | 'estrela' | 'gelo' | 'chiado';
export interface TextoDaCaixa { nome: string; marca: string; frase: string; estampa: Estampa; papel: string; tinta: string; detalhe: string }
export const TEXTO_DA_CAIXA: Record<AreaId, TextoDaCaixa> = {
  encomenda: { nome: 'Caixa de Encomenda', marca: 'FRÁGIL (mais ou menos)', frase: 'Chegou com o endereço errado. Ficou.', estampa: 'fita', papel: '#c99b62', tinta: '#8a5a2c', detalhe: '#e3202c' },
  sapato: { nome: 'Caixa de Sapato', marca: 'PÉ DIREITO', frase: 'O sapato esquerdo nunca veio. A boneca investiga.', estampa: 'risco', papel: '#e58b4a', tinta: '#ffffff', detalhe: '#2f7de1' },
  cereal: { nome: 'Caixa de Cereal', marca: 'CROQUE-CROC', frase: 'Tem brinde dentro. O brinde são eles.', estampa: 'grao', papel: '#ffc629', tinta: '#e3202c', detalhe: '#43b649' },
  pizza: { nome: 'Caixa de Pizza', marca: 'PIZZA DO TIO ZÉ BORDA', frase: 'O cheiro ficou. O urso também.', estampa: 'pizza', papel: '#f1e4c9', tinta: '#d7263d', detalhe: '#43b649' },
  videogame: { nome: 'Caixa de Videogame', marca: 'MEGA PULO 3', frase: 'O manual nunca foi aberto. Dá para ver.', estampa: 'pixel', papel: '#4b3fa8', tinta: '#7df0e0', detalhe: '#ff6fae' },
  ovos: { nome: 'Caixa de Ovos', marca: 'GRANJA CÓ-CÓ', frase: 'Pisam devagar aqui. Menos o dinossauro.', estampa: 'ovo', papel: '#b9b3a6', tinta: '#fff8e7', detalhe: '#ff7a24' },
  cha: { nome: 'Caixa de Chá', marca: 'CHÁ DE SUMIÇO', frase: 'Quem bebe some por meia hora. É ótimo.', estampa: 'folha', papel: '#7fb069', tinta: '#fff1c9', detalhe: '#7a4b2a' },
  tenis: { nome: 'Caixa de Tênis', marca: 'CORRE-CORRE', frase: 'O carrinho diz que esta caixa é mais rápida.', estampa: 'onda', papel: '#e3202c', tinta: '#ffffff', detalhe: '#23262e' },
  ferramentas: { nome: 'Caixa de Ferramentas', marca: 'APERTA & TORCE', frase: 'Faltam três chaves. O mecânico jura que não foi ele.', estampa: 'grade', papel: '#4a6fa5', tinta: '#ffc629', detalhe: '#23262e' },
  chapeu: { nome: 'Caixa de Chapéu', marca: 'MADAME ABA LARGA', frase: 'Redonda por educação, quadrada por economia.', estampa: 'laco', papel: '#f3c3d6', tinta: '#7a3fc6', detalhe: '#ffffff' },
  natal: { nome: 'Caixa de Enfeites de Natal', marca: 'SÓ EM DEZEMBRO', frase: 'É Natal o ano inteiro. Ninguém teve coragem de avisar.', estampa: 'estrela', papel: '#1f7a4a', tinta: '#ffd84d', detalhe: '#e3202c' },
  geladeira: { nome: 'Caixa de Geladeira', marca: 'POLO SUL', frase: 'O robô visita toda semana e fica calado, de chapéu na mão.', estampa: 'gelo', papel: '#a9cfe6', tinta: '#ffffff', detalhe: '#2f7de1' },
  televisao: { nome: 'Caixa de Televisão', marca: '99 CANAIS, NADA PASSANDO', frase: 'Todo mundo aqui acha que está no ar.', estampa: 'chiado', papel: '#3a3f4d', tinta: '#e9e4d8', detalhe: '#ff7a24' },
};
/** O que cabe no muro da frente e se lê de longe. A primeira caixa leva o nome da cidade. */
export const NO_MURO: Record<AreaId, string> = { encomenda: 'FRÁGIL', sapato: 'PÉ DIREITO', cereal: 'CROQUE-CROC', pizza: 'ZÉ BORDA', videogame: 'MEGA PULO 3', ovos: 'CÓ-CÓ', cha: 'SUMIÇO', tenis: 'CORRE-CORRE', ferramentas: 'APERTA & TORCE', chapeu: 'ABA LARGA', natal: 'SÓ EM DEZEMBRO', geladeira: 'POLO SUL', televisao: '99 CANAIS' };
export const NOME_DO_BAIRRO: Record<BairroId, string> = { comeco: 'Começo', varanda: 'Varanda', canteiro: 'Canteiro', gramado: 'Gramado', arvore: 'Casa da árvore', galpao: 'Galpão' };
/** O perigo de cada bairro. Nenhum foi construído ainda: a prefeitura mostra "em breve". */
export const PERIGO_DO_BAIRRO: Record<BairroId, string | null> = { comeco: null, varanda: 'chuva de vento', canteiro: 'regador fora de hora', gramado: 'cortador de grama', arvore: 'passarinho curioso', galpao: 'faxina de sábado' };
export const NOME_DA_AREA: Record<AreaId, string> = Object.fromEntries(Object.entries(TEXTO_DA_CAIXA).map(([k, v]) => [k, v.nome])) as Record<AreaId, string>;
