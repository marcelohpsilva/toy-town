// As queixas da rodada 4: o que cada um escreve quando a casa é simples, há cocô na porta ou o vizinho canta, a dica do P.S. e o que ele diz quando resolve.
// A carta pode pôr a culpa em quem quiser. O P.S. diz sempre a verdade: a ação e o número que aparecem nele são os que o botão faz.
import type { Tipo } from './index.ts';

/** O que pode incomodar de verdade. `desejo` é pedido, não queixa: sem relógio e sem greve. */
export type Problema = 'imposto' | 'vizinho' | 'comodo' | 'casa' | 'barulho' | 'coco' | 'formigas' | 'desejo';
export const LISTA_DE_PROBLEMAS: readonly Problema[] = ['imposto', 'vizinho', 'comodo', 'casa', 'barulho', 'coco', 'formigas', 'desejo'];
/** O problema em duas palavras, para a casa e para a lista de cartas. */
export const NOME_DO_PROBLEMA: Record<Problema, string> = { imposto: 'Imposto alto', vizinho: 'Vizinho chato', comodo: 'Cômodo quebrado', casa: 'Casa simples demais', barulho: 'Barulho do vizinho', coco: 'Presente da Snow', formigas: 'Formigas', desejo: 'Um pedido' };

/** {valor} é o imposto recomendado, {comodo} o que quebrou, {vizinho} "o urso", {coisa} o que ele pediu. Os preços entram pelo nome: {conserto}, {enfeite}, {presente}, {tapa}. */
export interface Queixas {
  /** O que ele escreve. */ casa: readonly string[]; barulho: readonly string[]; coco: readonly string[]; formigas: readonly string[];
  /** A verdade, no fim da carta. Uma por causa. */ ps: Record<Problema, string>;
  /** Quando a carta se resolve. */ resolvido: string;
}
export const QUEIXAS: Partial<Record<Tipo, Queixas>> = {
  robo: {
    casa: ['Inventário da casa: uma parede, outra parede, eu. Terminei em 2 segundos.', 'A casa tem nota 3. A escala vai até 400.'],
    barulho: ['O vizinho canta 11% fora do tom. Medi 11 vezes. Estou 100% fora de mim.'],
    coco: ['Objeto não identificado na porta. Morno. Não consta no catálogo. Nem vai constar.'],
    formigas: ['Formigas levaram meu almoço em fila. A fila estava perfeita. Estou dividido.'],
    ps: {
      imposto: 'Solução calculada: imposto em {valor}. Margem de erro: nenhuma.', vizinho: 'Solicito mediação. Levarei gráficos. São 14.', comodo: 'Defeito: {comodo}. Conserto: {conserto} de sucata. Eu aceito recibo.',
      casa: 'Um enfeite de tralha custa {enfeite} de sucata. Já medi a parede. Já medi de novo.', barulho: 'Desligar o karaokê custa zero. Zero é o meu número favorito.', coco: 'Um toque seu remove o objeto. Eu não tenho esse botão.', formigas: 'Um toque nelas resolve. Sugiro começar pela número 1. Estão numeradas.', desejo: 'O item pedido é {coisa}. O formulário está assinado, carimbado e um pouco mastigado.',
    },
    resolvido: 'Reclamação encerrada. Arquivo na letra A, de “até que enfim”.',
  },
  urso: {
    casa: ['Minha casa é tão vazia que meu ronco volta. E me acorda. E reclama.', 'Olhei para a parede e dormi de tédio. Normalmente eu durmo por vocação.'],
    barulho: ['O vizinho canta de noite. Ronquei mais alto. Ele achou que era um dueto.'],
    coco: ['Tem uma coisa na minha porta. Achei que era um travesseiro. NÃO ERA.'],
    formigas: ['As formigas levaram meu almoço e me deram boa-noite. Respeito. Mas era meu almoço.'],
    ps: {
      imposto: 'Com o imposto em {valor}, eu durmo. Sem isso, eu também durmo, mas de cara feia.', vizinho: 'Junte nós dois numa mediação. Pode ser deitado.', comodo: 'Quebrou: {comodo}. São {conserto} de sucata. Conserte baixinho.',
      casa: 'Um enfeite na parede resolvia. São {enfeite} de sucata. De preferência, um travesseiro.', barulho: 'Desligue o karaokê dele. Eu agradeço roncando.', coco: 'Um toque seu, e some. Eu iria, mas fica a três passos daqui.', formigas: 'É só tocar nelas. Eu tentei. Dormi no meio, e elas me contornaram.', desejo: 'O que eu quero é {coisa}. Não tenho pressa. Nunca tive.',
    },
    resolvido: 'Resolveu? Que bom. Me conta amanhã. Zzz.',
  },
  palhaco: {
    casa: ['Minha casa é tão sem graça que a piada entra e sai sem bater.', 'Tem eco aqui. Conto a piada, e o eco não ri. Até o eco, prefeito!'],
    barulho: ['O vizinho roubou meu lugar de mais barulhento da rua! Era o meu único título!'],
    coco: ['Pisei numa pegadinha na minha porta. Não fui eu que fiz. Estou com inveja.'],
    formigas: ['Um circo de formigas se apresentou no meu almoço. Levaram o almoço e o aplauso.'],
    ps: {
      imposto: 'Abaixa para {valor} e eu paro de contar a piada do pintinho. Talvez.', vizinho: 'Um presente para {vizinho} ajudaria. Não pode ser torta. De novo.', comodo: 'Conserta aí: {comodo}. Por {conserto} de sucata eu até devolvo os parafusos.',
      casa: 'Por {enfeite} de sucata, você pendura um enfeite. Eu finjo que é plateia.', barulho: 'Desliga o karaokê dele. É grátis. Meu ciúme é que sai caro.', coco: 'Um toque seu, e a pegadinha some. Guarde a ideia, ela é boa.', formigas: 'Toque nelas que elas vão embora. Eu toquei uma buzina. Elas pediram bis.', desejo: 'Eu quero é {coisa}! Depois eu explico. Não vai fazer sentido.',
    },
    resolvido: 'Ganhei! Não sei o quê! GANHEI!',
  },
  mecanico: {
    casa: ['Casa pelada. Nem uma prateleira torta. Assim eu nem tenho do que falar mal.', 'Morei em caixas melhores. Esta aqui nem empenou direito.'],
    barulho: ['O vizinho canta desde as seis. Nem obra minha começa às seis. Começa às onze.'],
    coco: ['Largaram material na minha porta. Não é massa corrida. Eu conferi. Com a colher.'],
    formigas: ['Formiga abriu túnel no meu quintal sem planta nem alvará. Ficou ótimo. Estou com ódio.'],
    ps: {
      imposto: 'Orçamento fechado: imposto em {valor}. Não faço por menos. Faço, mas não conto.', vizinho: 'Chame {vizinho} para uma mediação. Eu levo a trena, para medir quem tem razão.', comodo: 'Defeito: {comodo}. {conserto} de sucata. Eu mesmo faria, mas estou ofendido.',
      casa: 'Um enfeite sai por {enfeite} de sucata. Torto, eu não cobro a mais.', barulho: 'Tem um botão no karaokê dele. Desligue. Se sobrar uma peça, é minha.', coco: 'Um toque seu, e limpa. Não mande para mim, que eu faço cimento com isso.', formigas: 'Toque nelas e acabou. Ou um varal de meias: nem eu aguento.', desejo: 'Falta uma coisa nesta casa: {coisa}. O resto falta também, mas deixa.',
    },
    resolvido: 'Serviço aprovado. Achei um defeito, mas é de estimação.',
  },
  boneca: {
    casa: ['Recebi visitas. Elas perguntaram onde ficava o resto da casa. Eu desmaiei.', 'Minha sala não tem um espelho sequer. Há dias não sou elogiada por ninguém bonito.'],
    barulho: ['O vizinho canta. Chamemos de “canta”. Chamemos também um advogado.'],
    coco: ['Há uma ESCULTURA na minha porta. É contemporânea. E é recente.'],
    formigas: ['Desfilaram no meu quintal sem convite. Seis pernas cada uma. Nenhum sapato.'],
    ps: {
      imposto: 'Eu sorrio por {valor}. É o meu cachê mínimo.', vizinho: 'Uma mediação, prefeito. Eu falo primeiro, por último e no meio.', comodo: 'Sofro por causa disto: {comodo}. {conserto} de sucata. Meu sofrimento custava mais.',
      casa: 'Um enfeite, por {enfeite} de sucata. Pode ser um retrato meu. Deve.', barulho: 'Desligue aquilo. É de graça, e o bairro me agradece.', coco: 'Há uma ESCULTURA na minha porta. Um toque seu e ela some.', formigas: 'Basta tocar nelas. Eu não toco. Eu apenas aponto.', desejo: 'Eu não peço. Eu menciono: {coisa}. Pronto, mencionei.',
    },
    resolvido: 'Aceito o pedido de desculpas que você ia fazer.',
  },
  carrinho: {
    casa: ['Dou a volta na casa em 2 segundos. Não é elogio a mim. Um pouco é. Mas a casa é vazia!', 'Bati na única coisa que tinha na sala. Era a parede.'],
    barulho: ['O vizinho canta mais alto que o meu motor! O MEU motor! Ouviu? NÃO, NÉ!'],
    coco: ['Derrapei numa mancha na largada! Não era óleo! REPITO: NÃO ERA ÓLEO!'],
    formigas: ['Ultrapassado por uma formiga carregando o MEU almoço! Exijo a revanche e o almoço!'],
    ps: {
      imposto: 'Imposto em {valor} e eu acelero. Agora! Já baixou? E agora?', vizinho: 'Muda um de nós de casa. Eu vou rapidinho. Já fui. Voltei.', comodo: 'Pit stop: {comodo}! {conserto} de sucata! Meu recorde é 4 segundos, sem gritar!',
      casa: 'Um enfeite! {enfeite} de sucata! Eu desvio dele, prometo! Quase sempre!', barulho: 'Aperta o botão de desligar do karaokê! Eu apertaria, mas não tenho dedo!', coco: 'Um toque seu limpa a pista! Eu já passei quatro vezes. Piorou.', formigas: 'Toca nelas! Bandeira preta para as formigas! Desclassificadas!', desejo: 'Quero {coisa}! Para ontem! Hoje também serve, mas vou buzinar!',
    },
    resolvido: 'BANDEIRADA! Foi o problema mais rápido que eu já tive!',
  },
  articulado: {
    casa: ['Um herói precisa de um cenário. Eu tenho uma parede. Ela não me acompanha na pose.', 'Ninguém acredita no meu passado quando vê a minha sala. Nem eu.'],
    barulho: ['Travei no meio de um agudo do vizinho. Estou de boca aberta há uma hora.'],
    coco: ['Pisei em algo na porta e fiz a melhor pose da minha vida. Não quero falar sobre isso.'],
    formigas: ['Enfrentei um exército. Era de formigas. Perdi. Contem que eram ursos.'],
    ps: {
      imposto: 'Baixe para {valor}. Um herói também tem boleto.', vizinho: 'Uma mediação, prefeito. Eu chego em câmera lenta. Comecem sem mim.', comodo: 'Vilão da vez: {comodo}. Ele se rende por {conserto} de sucata.',
      casa: 'Herói não mora assim. Reforme a sala. Ou pelo menos o espelho: {enfeite} de sucata.', barulho: 'Desligue o karaokê. Eu faria, mas este braço só sobe.', coco: 'Um toque seu, e a honra volta. O sapato, não sei.', formigas: 'Toque nelas. Eu distraio as da frente com este peitoral.', desejo: 'Todo herói tem um item lendário. O meu seria {coisa}.',
    },
    resolvido: 'Missão cumprida! Por você. Mas a pose é minha.',
  },
  massinha: {
    casa: ['Minha casa é tão vazia que eu virei um sofá. Ninguém sentou.', 'Virei três móveis para a visita. A visita sentou no que era a minha cara.'],
    barulho: ['O vizinho canta, e eu tremo igual gelatina. Hoje tremi até virar duas.'],
    coco: ['Fiz amizade com uma bolinha marrom na porta. Ela não é massinha. Estou confusa.'],
    formigas: ['As formigas levaram meu almoço. E o meu cotovelo. O cotovelo era importante.'],
    ps: {
      imposto: 'Com o imposto em {valor}, eu paro de murchar. Estou com cara de panqueca.', vizinho: 'Dê um presente para {vizinho} por mim. Eu não consigo soltar os meus.', comodo: 'Está quebrado: {comodo}. {conserto} de sucata. Tentei tapar comigo mesma.',
      casa: 'Um enfeite custa {enfeite} de sucata. Eu prometo não virar ele.', barulho: 'Desligue o karaokê do vizinho. Eu abracei o aparelho. Saiu abafado, mas saiu.', coco: 'Um toque seu, e ela some. Não deixe a gente se despedir.', formigas: 'Elas levaram um pedaço de mim. Toque nelas. Eu quero de volta.', desejo: 'Eu queria {coisa}. Tentei virar uma. Ficou parecido de longe, no escuro.',
    },
    resolvido: 'Oba! Me abraça? Já abracei. Agora espera.',
  },
  dinossauro: {
    casa: ['Não quero incomodar, mas a casa está vazia. Fui eu que esbarrei em tudo? Desculpa.', 'Olhei para a sala e suspirei. O suspiro levou a cortina. Era a única coisa.'],
    barulho: ['O vizinho canta bonito. Alto. Eu aplaudi com a cauda. Agora falta uma parede.'],
    coco: ['Tem uma coisinha na porta. Juro que desta vez não fui eu. Obrigado por acreditar.'],
    formigas: ['As formigas me mandaram sair do quintal. Eu saí. Elas foram muito firmes.'],
    ps: {
      imposto: 'Se der, baixa para {valor}? Se não der, desculpa. Mas dá?', vizinho: 'Dá para conversar nós três? Eu levo biscoito. Eu levo lenço.', comodo: 'Acho que fui eu: {comodo}. São {conserto} de sucata. Desculpa. De novo.',
      casa: 'Um enfeitinho, por {enfeite} de sucata? Ponha no alto. Mais alto. Longe da cauda.', barulho: 'Desculpa incomodar. Um tapa-ouvidos ajudava. Eu não tenho orelha.', coco: 'Um toque seu resolve. Eu tentei soprar. Agora está na janela.', formigas: 'Você toca nelas, por favor? Com carinho. Elas estão trabalhando.', desejo: 'Seria muito abuso querer {coisa}? Seria. Esquece. Mas eu queria.',
    },
    resolvido: 'Obrigado! Vou comemorar sentado, por segurança.',
  },
};

/** O que cada um escuta do próprio tapa-ouvidos, do enfeite de tralha e do resto. Enfeites de tralha: três, para a parede não ser sempre igual. */
export const ENFEITES_DE_TRALHA: readonly { nome: string; frase: string }[] = [
  { nome: 'Tampinha emoldurada', frase: 'Vale três dias. A tampinha acha que é para sempre.' },
  { nome: 'Troféu de pilha gasta', frase: 'Primeiro lugar em nada. Brilha do mesmo jeito.' },
  { nome: 'Quadro de botão', frase: 'Quatro furos. Os críticos viram sete.' },
];
