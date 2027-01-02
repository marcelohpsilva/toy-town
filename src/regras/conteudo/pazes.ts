// Fazer as pazes: a mediação do prefeito, os presentes errados, a tarefa a dois e o aparelho de cada dupla. Mudou uma piada? É só aqui.
import type { Tipo } from './index.ts';

/** O aparelho da dupla: acaba com a pirraça. A ordem dos dois não importa. */
export interface AparelhoDaDupla { entre: readonly [Tipo, Tipo]; nome: string; frase: string; efeito: string }
export const APARELHOS: readonly AparelhoDaDupla[] = [
  { entre: ['urso', 'palhaco'], nome: 'Tapa-ouvidos de pompom', frase: 'Agora o BÓING é só uma vibração.', efeito: 'Acaba com o BÓING' },
  { entre: ['robo', 'urso'], nome: 'Transformador de ronco', frase: 'Cada ronco acende uma lâmpada. O robô aprova.', efeito: 'Acaba com a contagem de roncos' },
  { entre: ['palhaco', 'robo'], nome: 'Óculos à prova de torta', frase: 'Com limpador de para-brisa.', efeito: 'Acaba com as tortas' },
  { entre: ['mecanico', 'dinossauro'], nome: 'Pantufas tamanho 90', frase: 'Pisa macio. Pisa em tudo, mas macio.', efeito: 'Acaba com os pisões' },
  { entre: ['boneca', 'massinha'], nome: 'Capa de chuva de gala', frase: 'Pode abraçar. Com hora marcada.', efeito: 'Acaba com as manchas' },
  { entre: ['carrinho', 'articulado'], nome: 'Semáforo de bolso', frase: 'Verde: posa. Vermelho: posa parado.', efeito: 'Acaba com a disputa da calçada' },
  { entre: ['articulado', 'palhaco'], nome: 'Espelho que aplaude', frase: 'Finalmente uma plateia que entende os dois.', efeito: 'Acaba com a imitação' },
  { entre: ['soldado', 'urso'], nome: 'Café de dar corda', frase: 'Três voltas e ele fica acordado. Por dois minutos.', efeito: 'Acaba com a revista noturna' },
];
/** Duas pessoas que nunca implicaram de nascença, mas brigaram: serve para qualquer uma. */
export const APARELHO_COMUM: Omit<AparelhoDaDupla, 'entre'> = { nome: 'Cerca de bolso', frase: 'Abre, fecha e não resolve. Mas abre.', efeito: 'Acaba com a pirraça' };
export const aparelhoDe = (a: Tipo, b: Tipo): Omit<AparelhoDaDupla, 'entre'> => APARELHOS.find(({ entre: [x, y] }) => (x === a && y === b) || (x === b && y === a)) ?? APARELHO_COMUM;

/** O presente é sempre errado para quem recebe, e ele adora. `o` é o presente; `reage`, o que acontece com ele. */
export const PRESENTES: Record<Tipo, readonly { o: string; reage: string }[]> = {
  robo: [{ o: 'um despertador quebrado', reage: 'Está certo duas vezes por dia. Ele confere as duas.' }, { o: 'um pano de prato', reage: 'Registrou como “manta térmica”. Dorme com ela.' }],
  urso: [{ o: 'uma corneta', reage: 'Dormiu em cima. Ela ronca junto.' }, { o: 'um par de patins', reage: 'Dormiu de pé, andando. Foi até a esquina.' }],
  palhaco: [{ o: 'um manual de contabilidade', reage: 'Leu em voz alta. Foi o show do ano.' }, { o: 'um guarda-chuva furado', reage: 'Abriu dentro de casa. Choveu. Aplaudiu.' }],
  soldado: [{ o: 'um laço cor-de-rosa', reage: 'Condecorou a si mesmo com ele.' }],
  mecanico: [{ o: 'uma flor de verdade', reage: 'Procurou o parafuso dela. Achou lindo não ter.' }, { o: 'um quebra-cabeça montado', reage: 'Desmontou. Sobrou uma peça. Chorou de alegria.' }],
  boneca: [{ o: 'uma lata de graxa', reage: 'É um creme francês. Ninguém vai contar.' }, { o: 'um capacete de obra', reage: 'Usou na festa. Duas pessoas copiaram.' }],
  carrinho: [{ o: 'uma lesma de estimação', reage: 'Já perdeu duas corridas para ela. Pediu revanche.' }, { o: 'um par de meias', reage: 'Calçou nas rodas. Derrapa com elegância.' }],
  articulado: [{ o: 'uma cadeira de balanço', reage: 'Travou nela. Continua balançando desde ontem.' }, { o: 'um espanador', reage: 'Ergueu como uma espada. Espirrou. Manteve a pose.' }],
  massinha: [{ o: 'um pente', reage: 'Engoliu. Disse que assenta bem.' }, { o: 'um cabide', reage: 'Pendurou-se nele. Escorreu feliz.' }],
  dinossauro: [{ o: 'uma xícara do tamanho de um botão', reage: 'Chorou. Encheu a xícara. Transbordou a sala.' }, { o: 'um sininho', reage: 'Agora avisa antes de esbarrar. Avisa e esbarra.' }],
};

/** A tarefa a dois. Fica torta e exposta no quintal por um dia. {a} e {b} viram os nomes. */
export type TarefaId = 'plantar' | 'consertar' | 'pintar';
export const TAREFAS: Record<TarefaId, { nome: string; faz: string; fim: readonly string[]; placa: string }> = {
  plantar: { nome: 'Plantar', faz: 'Uma planta, duas opiniões', fim: ['plantaram um cacto. Ele já fugiu.', 'plantaram uma flor de cabeça para baixo. A minhoca elogiou.'], placa: 'JARDIM' },
  consertar: { nome: 'Consertar a cerca', faz: 'Um martelo para os dois', fim: ['consertaram a cerca. Ela agora abre para o lado de cima.', 'consertaram a cerca. Ficou ótima, e no lugar errado.'], placa: 'OBRA' },
  pintar: { nome: 'Pintar o muro', faz: 'Duas cores, nenhum acordo', fim: ['pintaram o muro. Metade de cada cor, e eles próprios também.', 'pintaram um retrato do prefeito. Parece uma batata. Ficou fiel.'], placa: 'ARTE' },
};
export const LISTA_DE_TAREFAS = Object.keys(TAREFAS) as TarefaId[];

/** A mediação: duas versões absurdas e a decisão. `de` fala primeiro. Pelo menos duas por dupla de desafetos. */
export interface Mediacao { de: Tipo; em: Tipo; versoes: readonly [string, string]; /** O que um prefeito deste tipo decide nesta briga. Os outros usam a lista comum. */ decide?: Partial<Record<Tipo, string>> }
export const MEDIACOES: readonly Mediacao[] = [
  { de: 'urso', em: 'palhaco', versoes: ['Ele fez BÓING no meu sonho.', 'No sonho dele, eu era o melhor da festa.'], decide: { robo: 'Decisão: proibido sonhar sem licença.' } },
  { de: 'urso', em: 'palhaco', versoes: ['Ele me acordou para perguntar se eu estava dormindo.', 'E ele respondeu que sim! Mentiroso!'] },
  { de: 'robo', em: 'urso', versoes: ['Ele dormiu em cima do meu relatório.', 'Era o relatório mais macio da rua.'], decide: { palhaco: 'Abracem-se! Não? Então abracem a mim!' } },
  { de: 'robo', em: 'urso', versoes: ['Ele ronca fora do horário comercial.', 'Eu ronco em regime de plantão.'] },
  { de: 'palhaco', em: 'robo', versoes: ['Contei a melhor piada do mundo, e ele pediu a fonte.', 'A galinha atravessou a rua sem motivo documentado.'] },
  { de: 'palhaco', em: 'robo', versoes: ['Ele me deu nota 2 no riso!', 'Arredondei para cima.'] },
  { de: 'mecanico', em: 'dinossauro', versoes: ['Ele espirrou, e a minha obra virou outra obra.', 'Desculpa. Eu espirrei para dentro. Foi pior.'] },
  { de: 'mecanico', em: 'dinossauro', versoes: ['Terminei um muro. Ele se encostou no muro.', 'Era um muro? Eu disse “com licença” para ele.'] },
  { de: 'boneca', em: 'massinha', versoes: ['Ela me deu a mão. A mão FICOU.', 'Era presente.'], decide: { dinossauro: 'Não vi nada. Caso encerrado.' } },
  { de: 'boneca', em: 'massinha', versoes: ['Ela virou uma cópia minha. Com mais bochecha.', 'Era uma homenagem! Com mais bochecha!'] },
  { de: 'carrinho', em: 'articulado', versoes: ['Ele posa no meio da pista! NO MEIO!', 'A pista é que passa no meio da minha pose.'] },
  { de: 'carrinho', em: 'articulado', versoes: ['Buzinei, e ele achou que era para ele. Agradeceu!', 'Era um fã. Eu reconheço um fã.'] },
  { de: 'articulado', em: 'palhaco', versoes: ['Ele me imitou. E o pior: saiu melhor.', 'Eu só tropecei parado!'] },
  { de: 'articulado', em: 'palhaco', versoes: ['Travei no salto, e ele vendeu ingresso.', 'Metade do dinheiro era dele. Gastei a metade dele.'] },
  { de: 'soldado', em: 'urso', versoes: ['Encontrei o sentinela dormindo. Ele não é sentinela. Agrava.', 'Eu estava vigiando o travesseiro. Por dentro.'] },
  { de: 'soldado', em: 'urso', versoes: ['Mandei formar fila. Ele formou um monte.', 'Era uma fila deitada.'] },
];
/** Servem para qualquer par que tenha virado desafeto sem nascer assim. */
export const MEDIACOES_COMUNS: readonly (readonly [string, string])[] = [['Foi ele que começou!', 'Eu comecei depois!'], ['Ele respirou perto da minha cerca.', 'Era a minha vez de respirar!']];
/** O prefeito atrapalha, cada um do seu jeito. {certo} é quem ganhou a razão, {outro} é quem perdeu. */
export const DECISOES: Partial<Record<Tipo, readonly string[]>> = {
  robo: ['{certo} tem razão por 51 a 49. Os dois estão multados pela diferença.', 'Caso arquivado na letra C, de “cansei”.'],
  palhaco: ['{certo} ganhou! O prêmio é uma medalha! A medalha é minha!', 'Empate! Com vitória de {certo}! E torta para todos!'],
  urso: ['{certo} tem razão. Boa noite. São duas da tarde? Boa noite.', 'Decidi dormindo. Quem discordar, me acorde. Não me acorde.'],
  boneca: ['{certo} tem razão, porque chorou mais bonito.', 'Decido por {certo}. Agora desmaio. Alguém traga um sofá.'],
  dinossauro: ['{certo}, acho. Cada um na sua casa. Eu na minha. Sozinho. Em paz.', 'Não vi nada. {certo} ganhou. Caso encerrado.'],
  articulado: ['Declaro inaugurada a razão de {certo}! Cortem a fita! Que fita?', 'Povo desta calçada! {certo} venceu! Aplaudam a mim!'],
  carrinho: ['{certo} tem razão. A taxa do processo... olha a hora! Tchau!', 'Fica com {certo}. Se alguém cobrar, eu nunca estive aqui.'],
};
/** Quem perde sai resmungando. Não tira pontos. */
export const RESMUNGA: Record<Tipo, string> = {
  robo: 'Vou recorrer. Em três vias.', urso: 'Hunf. Vou dormir de costas para ele.', palhaco: 'Perdi? PERDI? Dá uma boa piada, isso.', soldado: 'Recuo tático. Com bico.', mecanico: 'Eu teria decidido melhor. E mais torto.', boneca: 'Vou lembrar disto em todas as entrevistas.', carrinho: 'Foi a largada que foi ruim!', articulado: 'Perdi de pé. E de perfil.', massinha: 'Tudo bem. Vou ali murchar um pouquinho.', dinossauro: 'Desculpa por ter tido razão. Por dentro.',
};
