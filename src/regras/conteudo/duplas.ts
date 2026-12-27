// As histórias das duplas: brigas, trégua e amizade. O trio principal tem cenas próprias; as outras duplas usam as pirraças da rua e quatro cenas de amizade que servem para qualquer um.
import type { Tipo } from './index.ts';

export type FaseDaDupla = 'briga' | 'tregua' | 'amizade';
export interface CenaDaDupla { id: string; fase: FaseDaDupla; /** Quem faz e quem recebe. */ de: Tipo; em: Tipo; titulo: string; texto: string }
export const DUPLAS: readonly CenaDaDupla[] = [
  { id: 'despertador', fase: 'briga', de: 'palhaco', em: 'urso', titulo: 'O despertador', texto: 'O palhaço pôs um despertador no travesseiro. O urso o arremessou longe, sem abrir os olhos. Acertou a janela do robô.' },
  { id: 'fita', fase: 'briga', de: 'urso', em: 'palhaco', titulo: 'Fita adesiva', texto: 'O urso fechou a caixa do palhaço com fita. Ele tentou pular, e a caixa foi embora quicando.' },
  { id: 'karaoke3h', fase: 'briga', de: 'palhaco', em: 'urso', titulo: 'Karaokê às três', texto: 'O urso cantou junto, dormindo, e cantou melhor. O palhaço devolveu o microfone, ofendido.' },
  { id: 'riDormindo', fase: 'tregua', de: 'palhaco', em: 'urso', titulo: 'Ele ri dormindo', texto: 'O palhaço descobriu que o urso ri dormindo. Agora conta as piadas bem baixinho.' },
  { id: 'showDeNinar', fase: 'amizade', de: 'palhaco', em: 'urso', titulo: 'Show de ninar', texto: 'O urso tem lugar fixo na primeira fila e não viu nenhum show até hoje.' },
  { id: 'movelUsado', fase: 'briga', de: 'robo', em: 'urso', titulo: 'Móvel usado', texto: 'O robô etiquetou o urso como “móvel usado” e o pôs à venda. Apareceu um comprador.' },
  { id: 'cargaPesada', fase: 'briga', de: 'urso', em: 'robo', titulo: 'Carga pesada', texto: 'O urso cochilou no carrinho de sucata. O robô fez a ronda inteira com ele em cima e registrou: “carga pesada”.' },
  { id: 'multaDoRonco', fase: 'briga', de: 'robo', em: 'urso', titulo: 'Multa do ronco', texto: 'O robô mediu o ronco e aplicou uma multa. O urso usou a multa de cobertor.' },
  { id: 'compasso', fase: 'tregua', de: 'robo', em: 'urso', titulo: 'No compasso', texto: 'O robô calculou que o ronco tem ritmo perfeito. Passou a trabalhar no compasso.' },
  { id: 'carneirinhos', fase: 'amizade', de: 'robo', em: 'urso', titulo: 'Carneirinhos', texto: 'O robô tentou dormir pela primeira vez. Contou carneirinhos. Depois conferiu a contagem.' },
  { id: 'torta', fase: 'briga', de: 'palhaco', em: 'robo', titulo: 'Torta na cara', texto: 'O robô analisou: “creme, 80%. Intenção: desconhecida”. Devolveu outra, calculada, em cheio.' },
  { id: 'tocToc', fase: 'briga', de: 'palhaco', em: 'robo', titulo: 'Toc, toc', texto: '“Toc, toc.” O robô abriu, não viu ninguém, fechou. Doze vezes. Ele contou.' },
  { id: 'doisParafusos', fase: 'briga', de: 'palhaco', em: 'robo', titulo: 'Dois parafusos', texto: 'O palhaço trocou dois parafusos do pote. O robô recomeçou a contagem do zero, tremendo.' },
  { id: 'risoAtrasado', fase: 'tregua', de: 'robo', em: 'palhaco', titulo: 'Riso com atraso', texto: 'O robô riu pela primeira vez, com três dias de atraso, no meio da rua, sozinho.' },
  { id: 'duplaDePalco', fase: 'amizade', de: 'palhaco', em: 'robo', titulo: 'A dupla', texto: 'O palhaço conta a piada, e o robô explica. A plateia ri da explicação.' },
];
/** Servem para qualquer dupla de amigos. {a} e {b} viram os nomes. */
export const AMIZADES: readonly { id: string; titulo: string; texto: string }[] = [
  { id: 'cafe', titulo: 'Café na cerca', texto: '{a} e {b} tomaram café por cima da cerca. O café acabou. A conversa, não.' },
  { id: 'karaokeADois', titulo: 'Karaokê a dois', texto: '{a} e {b} cantaram a mesma música em dois tons. Os dois acham que acertaram.' },
  { id: 'praia', titulo: 'Cadeira de praia', texto: '{a} e {b} abriram cadeiras de praia para ver a Snow levar bolha de sabão.' },
  { id: 'prato', titulo: 'O prato que volta vazio', texto: '{a} mandou um prato de comida para {b}. O prato voltou vazio, com um bilhete: “faltou sal”.' },
];
/** Os grupos de quatro que se dão bem sem fazer as pazes, e a cena de cada festa. */
export const QUARTETOS: readonly { quem: readonly Tipo[]; cena: string }[] = [
  { quem: ['robo', 'mecanico', 'boneca', 'articulado'], cena: 'O robô mede a distância entre os convidados. Os outros três só posam.' },
  { quem: ['urso', 'mecanico', 'boneca', 'articulado'], cena: 'O urso dorme na grelha desligada. Ninguém tem coragem de acender.' },
  { quem: ['urso', 'mecanico', 'articulado', 'massinha'], cena: 'A massinha vira a mesa. Alguém apoia o prato, e ela agradece.' },
  { quem: ['palhaco', 'carrinho', 'massinha', 'dinossauro'], cena: 'O dinossauro sopra a brasa e apaga a festa inteira.' },
];
export const FESTA_DOS_IGUAIS: Partial<Record<Tipo, string>> = {
  urso: 'Quatro ursos: ninguém percebeu que a festa começou.', robo: 'Quatro robôs: a festa durou os quatro minutos previstos.', palhaco: 'Quatro palhaços: quatro shows ao mesmo tempo, plateia zero.', mecanico: 'Quatro mecânicos: desmontaram a mesa para ver como era.', boneca: 'Quatro bonecas: ninguém chegou, para não ser a primeira.',
  carrinho: 'Quatro carrinhos: a festa foi uma corrida. Todos ganharam.', articulado: 'Quatro articulados: travaram no brinde. Continuam brindando.', massinha: 'Quatro massinhas: começaram quatro, terminou uma, bem grande.', dinossauro: 'Quatro dinossauros: dançaram na ponta dos pés. Tremeu a caixa vizinha.',
};
export const FESTA_COMUM = 'Bandeirinha, música e um prato de tampinhas. Ninguém brigou, e ninguém entendeu como.';
/** Subir de classe vira festa, e cada um muda alguma coisa. */
export const PROMOCAO: Partial<Record<Tipo, string>> = {
  robo: 'ganhou gravata. Ela tem número de série.', urso: 'trocou o travesseiro por um de seda. Dorme igual, mas com desdém.', palhaco: 'passou a cobrar ingresso. Ele mesmo pagou o primeiro.', mecanico: 'pôs um bloco dourado no boné. Não combina. Ele sabe.', boneca: 'contratou um vento particular para o cabelo.',
  carrinho: 'pôs bancos de couro. É de sapato.', articulado: 'ganhou uma pose nova. Precisa de três pessoas para sair dela.', massinha: 'passou purpurina. Já está na rua inteira.', dinossauro: 'trocou a xícara minúscula por outra, menor e mais cara.',
};
export const NOME_DA_CLASSE = { 1: 'simples', 2: 'média', 3: 'alta' } as const;
/** O filhote apronta por um dia e depois pede um rumo. */
export const TRAVESSURAS = ['Desenhou o prefeito na parede. Ficou parecido demais.', 'Escondeu a sala dentro da cozinha.', 'Pôs meia na goteira. A goteira ficou elegante.', 'Vendeu a cerca ao vizinho. Por um botão.', 'Dormiu dentro do sapato e acordou calçado.'] as const;
export const NO_SOFA = ['Cresceu e não sai do sofá. Perguntou a senha do wi-fi outra vez.', 'Diz que vai procurar casa amanhã. O amanhã dele é em agosto.', 'Reclamou que o wi-fi está lento. Não há wi-fi.'] as const;
