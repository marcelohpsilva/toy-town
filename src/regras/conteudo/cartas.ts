// As cartas: tudo o que os moradores escrevem ao prefeito. Para acrescentar uma frase, escreva mais uma linha na lista certa. Mais nada precisa mudar.
// Regras da casa: até 95 letras, uma piada só, ninguém é vilão. Preparação, pausa e queda.
import type { Tipo } from './index.ts';
import type { ComodoId } from './comodos.ts';
import type { UtensilioId } from './utensilios.ts';

/** O que se pode desejar: um utensílio ou um cômodo num certo nível. */
export type Quer = { utensilio: UtensilioId } | { comodo: ComodoId; nivel: 2 | 3 };
export interface Cartas {
  /** Contra quem ele implica. A primeira chave é o desafeto. */
  contra: Partial<Record<Tipo, readonly string[]>>;
  imposto: readonly string[]; casa: readonly string[];
  /** Quando um cômodo em especial quebrou. */
  comodo: Partial<Record<ComodoId, readonly string[]>>;
  desejos: readonly { quer: Quer; frase: string }[];
  /** Qualquer outro desejo. {coisa} vira "uma sala melhor", "um gnomo de jardim"… */
  pede: readonly string[];
  /** Quando ele quer o que o vizinho ganhou, só que maior. {coisa} e {vizinho}. */
  inveja: readonly string[];
  /** Quando a rua é que incomoda: karaokê, holofote, gnomo do vizinho, chão sujo. */
  rua: readonly string[];
  elogio: readonly string[];
  /** Depois que a Snow passou, e quando a culpa de ela ter vindo é do {vizinho}. */
  snow: readonly string[]; atraiu: string;
  /** Com o tapa-ouvidos, ele responde tudo errado. */
  surdo: readonly string[];
  /** A plaquinha da greve. */
  greve: string;
}
const u = (utensilio: UtensilioId, frase: string) => ({ quer: { utensilio }, frase }), c = (comodo: ComodoId, nivel: 2 | 3, frase: string) => ({ quer: { comodo, nivel }, frase });

export const CARTAS: Record<Tipo, Cartas> = {
  robo: {
    contra: {
      urso: ['O urso dormiu 19 horas. Eu contei. Depois contei de novo, para ter raiva duas vezes.', 'Perguntei ao urso qual era a meta dele. Ele respondeu: “ronc”. Anotei como 11%.', 'O urso ronca a cada 4,2 segundos. Exceto quando eu espero. Aí são 9.', 'Emprestei uma vassoura ao urso. Ele está dormindo com ela. Quero a vassoura de volta.'],
      massinha: ['Achei massinha na engrenagem 4. A engrenagem 4 não quer falar sobre isso.', 'A massinha me abraçou às 14h07. São 16h30. Continuo sendo abraçado.', 'Limpei o rastro da massinha. Ela agradeceu. Com outro rastro.'],
    },
    imposto: ['Calculei o imposto. Calculei de novo. O erro não está em mim.', 'Mostrei o imposto à geladeira. Ela ficou gelada. Mais.', 'Vendi o parafuso 9 para pagar o imposto. Se eu inclinar para a esquerda, é por isso.'],
    casa: ['A cozinha jorra espuma. Classifiquei como piscina. Ainda assim, conserte.', 'Itens inteiros na casa: 3. Um deles sou eu. Revise os outros dois.', 'Fiz a lista do que está quebrado. A lista rasgou. Acrescentei a lista.'],
    comodo: { telhado: ['Goteira detectada. Local: minha cabeça. Som: plim. Frequência: ofensiva.'], quarto: ['A cama me dobrou ao meio. Estou arquivado na letra R.'], cerca: ['A cerca caiu em ordem alfabética. Respeito, mas conserte.'], quintal: ['Formigas levaram meu almoço em fila. A fila estava perfeita. Estou dividido.'] },
    desejos: [u('placaSolar', 'Solicito placa solar. Motivo: dignidade.'), u('sugestoes', 'Solicito caixa de sugestões. Tenho 4.112. As primeiras 4.000 são sobre o urso.'), c('cozinha', 2, 'A geladeira merece uma cozinha melhor. Ela não pediu. Ela nunca pede.')],
    pede: ['Solicito {coisa}. Preenchi o formulário em três vias. Comi uma, por engano.'],
    inveja: ['O vizinho tem {coisa}. Medi. Preciso do mesmo modelo, 12% maior.'],
    rua: ['O barulho da rua passou do limite. O limite sou eu que faço, com esta régua.'],
    elogio: ['Nível de satisfação: 98%. Os outros 2% são o urso.', 'Detectei calor no peito. Não é defeito. Conferi três vezes.', 'A geladeira fez “hmmm” hoje. É o maior elogio que ela já deu.'],
    snow: ['A poodle me catalogou primeiro. Fui classificado como “osso”. Discordo do sistema.', 'Registrei a Snow como sucata fofa. Ela me registrou como brinquedo. Empate técnico.', 'Fui carregado por 14 metros. Velocidade: alta. Dignidade: não encontrada.'], atraiu: 'A Snow veio pelo cheiro de {vizinho}. Tenho um gráfico. O gráfico late.',
    surdo: ['Sim, prefeito: aceito a sopa.', 'Repita, por favor. Registrei “batata”.'],
    greve: 'Fora de serviço. Pergunte ao urso como é.',
  },
  urso: {
    contra: {
      palhaco: ['BÓING às 3 da manhã. BÓING às 3h05. Eu já estava sonhando com a mudança DELE.', 'O palhaço contou uma piada na minha janela. Ri dormindo. Foi sem querer. Não conta.', 'Sonhei que o palhaço morava longe. Acordei com BÓING. Quero voltar para o sonho.', 'O palhaço me perguntou “toc, toc?”. Eu não abri. Ele ainda está lá.'],
      carrinho: ['O carrinho buzina para me acordar. Depois pergunta se eu estava dormindo.', 'O carrinho deu 40 voltas na minha cama. Achei que era o quarto que girava.', 'O carrinho disse que dormir é perder tempo. Perdi oito horas pensando nisso.'],
    },
    imposto: ['Com esse imposto, vou ter que trabalhar. Prefeito, eu sou um urso de pelúcia.', 'Contei o imposto em vez de carneirinhos. Foi a primeira noite que passei em claro.', 'Paguei com o algodão da perna esquerda. Agora só durmo do lado direito.'],
    casa: ['Minha cama quebrou. Dormi em pé. Caí. Continuei dormindo, mas com mágoa.', 'Tem alguma coisa quebrada aqui. Não abri os olhos para ver. Mas eu senti.', 'A casa rangeu a noite toda. Eu ronquei mais alto. Ninguém ganhou.'],
    comodo: { telhado: ['Pinga na minha testa. Virei para o lado. A goteira virou também.'], quarto: ['A cama fechou comigo dentro. Dormi ótimo. Agora queria sair para o almoço.'], cozinha: ['Acordei no meio da espuma. Achei que era nuvem. Achei que era enfim.'], sala: ['O sofá me jogou pela janela. Acordei na calçada. Já tinha acordado em lugar pior.'] },
    desejos: [u('tapaOuvidos', 'Quero um tapa-ouvidos. Um grande. Para a casa inteira.'), c('quarto', 2, 'Quero uma cama melhor. Esta tem cheiro de sardinha. Sonho com o mar, e enjoo.'), c('quarto', 3, 'Quero beliche. Durmo embaixo. Em cima dorme o sono de reserva.')],
    pede: ['Quero {coisa}. Pode entregar baixinho. Deixe na porta e saia de costas.'],
    inveja: ['Sonhei com {coisa}. Acordei, e era do vizinho. O meu pode ser maior?'],
    rua: ['A rua faz barulho até de olhos fechados. Eu testei.'],
    elogio: ['Dormi bem. Obrigado. Não precisa responder, já voltei a dormir.', 'Hoje acordei sozinho e não foi por raiva. Achei estranho. Dormi de novo.', 'Sonhei com a cidade. Era igual. Isso é bom, prefeito.'],
    snow: ['Fingi de morto para a Snow. Foi tão bom que só acordei agora. Que dia é hoje?', 'A Snow me lambeu enquanto eu dormia. Sonhei que chovia língua.', 'A Snow roubou meu travesseiro. O travesseiro era eu.'], atraiu: 'A Snow latiu na minha janela. Quem ensinou foi {vizinho}. Eu ouvi dormindo.',
    surdo: ['Bom dia? Já é Natal?', 'Pode deixar, prefeito, eu gosto de queijo.'],
    greve: 'Greve. É igual a antes, mas de propósito.',
  },
  palhaco: {
    contra: {
      robo: ['Contei 42 piadas para o robô. Ele respondeu: “registrado”.', 'O robô riu! Alarme falso. Era um parafuso solto.', 'Fiz cócegas no robô. Ele me deu um recibo.', 'Perguntei ao robô por que a galinha atravessou a rua. Ele trouxe o mapa.'],
      soldado: ['O soldado mandou a plateia rir em fila. Ninguém ri em fila, prefeito!', 'O soldado revistou minha torta. Com o dedo. E lambeu, por segurança.', 'Pedi uma salva de palmas ao soldado. Ele trouxe um canhão.'],
    },
    imposto: ['Quer ouvir uma piada curta? Minha carteira depois do imposto.', 'Esse imposto não tem graça. E olha que eu acho graça em corrimão.', 'Tentei pagar com risada. O cofrinho não ri, prefeito. Fiquei preocupado com ele.'],
    casa: ['O sofá virou catapulta. Eu adorei. A visita ainda não voltou.', 'Minha casa caiu no meio da piada. Foi a única que riu na hora certa.', 'Quebrou tudo aqui! Achei que era aplauso. Era o armário.'],
    comodo: { telhado: ['A goteira pinga bem no fim da piada. Ela tem mais ritmo do que eu. Tire ela daqui.'], quarto: ['A cama me engoliu e me cuspiu. Tentei cobrar ingresso, mas não sei de quem.'], cerca: ['A cerca caiu em dominó. Fiz a cara de quem planejou. Ninguém viu.'], cozinha: ['A cozinha solta espuma. Fiz barba, bigode e peruca. Agora acabou o assunto.'] },
    desejos: [u('karaoke', 'Quero um karaokê. A rua precisa disso. Ela não sabe, mas precisa.'), c('sala', 2, 'Minha plateia senta numa caixa de fósforo. Por isso só cabem palitos.'), c('sala', 3, 'Quero uma tela grande. Para eu me ver rindo de mim. É público garantido.')],
    pede: ['Quero {coisa}! É para um número novo. Ainda não sei qual. Vai ter fumaça.'],
    inveja: ['{vizinho} ganhou {coisa}! Quero um maior, com cortina e tambor antes!'],
    rua: ['A rua está sem graça hoje. Eu conferi pessoalmente, de porta em porta.'],
    elogio: ['Hoje riram de mim DE PROPÓSITO! Melhor cidade do quintal!', 'Uma formiga aplaudiu! Bom, ela estava se coçando. Mas olhou para mim!', 'Prefeito, sonhei que o senhor ria. Acordei e ensaiei mais um pouco.'],
    snow: ['Pulei da caixa para assustar a Snow. Ela pediu bis. Melhor plateia da minha vida!', 'A Snow fugiu com meu nariz. Tenho mais onze. Mas aquele era o de domingo.', 'Contei uma piada para a Snow. Ela rolou no chão! No meu chão. Com lama.'], atraiu: 'A Snow só veio porque {vizinho} não riu da minha piada. Cachorro sente clima.',
    surdo: ['O QUÊ? AH, OBRIGADO, SÃO FALSOS!', 'Também acho, prefeito: melancia!'],
    greve: 'Hoje não tem espetáculo. Nem ontem teve, mas hoje é de propósito.',
  },
  soldado: {
    contra: {
      urso: ['O urso dormiu na guarda. O travesseiro também. Quero os dois presos.', 'Interroguei o urso por três horas. Ele confessou que estava com sono.', 'O urso ronca em código. Anotei tudo. A mensagem é “ronc”.', 'Mandei o urso montar guarda. Ele montou uma cama de guarda.'],
      articulado: ['O articulado bateu continência e travou. Estou respondendo há 40 minutos.', 'O articulado ocupou a rua com um cotovelo. Considero invasão.', 'Mandei o articulado descansar. Ele perguntou de que ângulo.'],
    },
    imposto: ['Cobrar imposto de soldado? Vou reclamar ao meu superior. É o senhor.', 'Paguei o imposto em posição de sentido. O bolso ficou em posição de vazio.', 'O cofre foi saqueado às 6h. Pelo carnê. Não houve resistência.'],
    casa: ['Goteira às 5 em ponto. O inimigo é a chuva. Estamos perdendo.', 'Perdemos a sala. Repito: perdemos a sala. A torradeira avança.', 'A base foi atingida. Pelo tempo. Ele não usa uniforme, é covardia.'],
    comodo: { cerca: ['A cerca caiu sem lutar. Está presa para investigação.'], quintal: ['Formigas cruzaram a fronteira com o meu sanduíche. Em fila. Pediram continência.'], cozinha: ['Espuma na cozinha. Recuei até o corredor. Ela recuou também. Impasse.'], quarto: ['A cama me fez prisioneiro. Não falei nada. Só o nome e o número do sapato.'] },
    desejos: [c('cerca', 2, 'Solicito cerca nova. Um caracol invadiu a base. Devagar, mas invadiu.'), c('cerca', 3, 'Solicito portão que abre sozinho. Hoje sou eu que abro, e finjo ser dois.'), u('balde', 'Solicito balde com boia. Para a Marinha. A Marinha sou eu, às quintas.')],
    pede: ['Solicito {coisa}. Urgência: máxima. Motivo: segredo. O segredo é que eu quero muito.'],
    inveja: ['O vizinho recebeu {coisa}. É corrida armamentista. Quero um maior.'],
    rua: ['Situação da rua: suspeita. Uma folha passou duas vezes.'],
    elogio: ['Situação da casa: segura. Situação do coração: também, senhor.', 'Hoje não houve inimigos. Senti falta, mas obrigado.', 'Condecorei o senhor. A medalha é uma tampinha. O coração é de plástico verde.'],
    snow: ['Dei ordem de parada à Snow. Ela parou. Em cima de mim.', 'O inimigo é branco, fofo e lambe o posto de guarda. Peço reforço e uma toalha.', 'Prendi a Snow às 15h. Às 15h01 ela me levou para passear.'], atraiu: 'A Snow entrou pelo lado de {vizinho}. Sentinela, nenhuma. Biscoito, três.',
    surdo: ['Sim, senhor! Pudim, senhor!', 'Entendido: atacar a padaria.'],
    greve: 'Em greve. Em posição de greve. Descansar.',
  },
  mecanico: {
    contra: {
      dinossauro: ['O dinossauro pisou em mim. De novo. Agora tenho uma perna no ombro.', 'O dinossauro disse “licença” e levou a parede. A licença ele devolveu.', 'Montei uma torre de 90 peças. O dinossauro achou linda. Ele achou de perto.', 'O dinossauro quis ajudar. Passei o dia consertando a ajuda.'],
      carrinho: ['O carrinho espalhou minha maleta e gritou: “novo recorde!” Eram 812 pecinhas.', 'O carrinho pediu revisão grátis. Tirei as rodas para olhar. Que paz.', 'O carrinho bateu no meu portão. Ele disse que o portão estava devagar demais.'],
    },
    imposto: ['Com esse imposto, o orçamento muda. Sempre muda, mas agora tenho motivo.', 'Montei o carnê do imposto em blocos. Caiu em cima de mim. Doeu igual.', 'Para pagar o imposto, vendi a peça que falta. Agora faltam duas.'],
    casa: ['Minha casa está caindo. Eu sei, sou mecânico. Não tenho tempo para mim.', 'Chamei um mecânico para a minha casa. Atendi a porta. Fiquei sem graça.', 'Quem montou esta casa não sabia nada. Eu lembro bem do dia.'],
    comodo: { telhado: ['Pinga dentro. Pus um balde. O balde é de blocos. Pinga do balde também.'], cerca: ['A cerca caiu. Faltava uma peça. Está comigo, mas não vou dizer onde.'], cozinha: ['Jorra espuma da cozinha. Apertei tudo. Agora jorra do quarto.'], sala: ['O sofá me arremessou. Voei bem. Aterrissei em 14 peças. Achei 13.'] },
    desejos: [c('telhado', 2, 'Quero um telhado novo. Eu faria, mas cobro caro.'), c('quintal', 2, 'Quero grama no quintal. Pecinha some na terra. Já plantei umas trezentas.'), u('muro', 'Quero um muro com paisagem. Vejo parede o dia todo, queria ver parede com mar.')],
    pede: ['Quero {coisa}. Dou o orçamento: ai, ai, ai. É isso, já é o orçamento.'],
    inveja: ['O vizinho ganhou {coisa}. Olhei por dentro. Fizeram errado. Quero um maior.'],
    rua: ['A rua está torta. Pus uma pecinha embaixo. Agora está torta e colorida.'],
    elogio: ['Casa firme, cerca reta, imposto justo. Vou até cumprir o prazo.', 'Hoje combinou tudo: verde com laranja, laranja com roxo. Que cidade!', 'Terminei um serviço e não sobrou peça. Contei de novo. Chorei.'],
    snow: ['A Snow encostou na cerca. Eu ia dizer que estava firme. Eu ia dizer.', 'Ela levou três pecinhas na boca. Devolveu duas. Estou esperando a natureza.', 'A Snow derrubou minha torre. Reergui. Ela abanou o rabo. Reergui de novo.'], atraiu: 'Foi {vizinho} que deixou a Snow entrar. Eu só deixei o portão aberto.',
    surdo: ['Azul? Já pus laranja.', 'Pode sim, prefeito, mas com cimento por cima.'],
    greve: 'Volto já. O “já” ainda não tem data.',
  },
  boneca: {
    contra: {
      massinha: ['A massinha encostou no meu sofá. Agora ele é roxo e me abraça.', 'A massinha disse que somos parecidas. Precisei me deitar. Em pé, claro.', 'A massinha pediu um retoque. Emprestei o pincel. Ela devolveu um pincel com cara.', 'A massinha foi ao meu desfile. Ela era o tapete. Ninguém me avisou.'],
      dinossauro: ['O dinossauro pisou nas minhas rosas e disse “ops”. “Ops” não planta rosas.', 'O dinossauro elogiou meu sapato. De dentro dele.', 'O dinossauro espirrou no meu penteado. Agora ele aponta para o norte.'],
    },
    imposto: ['Pago o maior imposto da rua e nem ganhei um tapete vermelho?', 'Com esse imposto, repeti uma roupa. Repeti, prefeito. Uma roupa.', 'Tive que vender um sapato. O outro está em depressão.'],
    casa: ['Há uma goteira no meu penteado. Repito: no meu PENTEADO.', 'Minha casa quebrou de um jeito nada fotogênico.', 'Recebi visita com a casa assim. Disse que era tendência. Ela acreditou e copiou.'],
    comodo: { sala: ['O sofá me lançou pela janela. Aterrissei de pé e de perfil. Mas não é o ponto.'], quintal: ['Formigas desfilaram com o meu almoço. A última fez pose. Melhor que a minha.'], cozinha: ['A espuma chegou à minha cintura. Combinou com o vestido. Tirem mesmo assim.'], cerca: ['A cerca caiu, e agora me veem de graça.'] },
    desejos: [u('gnomo', 'O vizinho tem um gnomo. Eu quero dois. Maiores.'), c('sala', 2, 'Meu sofá é uma caixa de fósforo. Eu brilho, prefeito, mas não assim.'), c('quintal', 3, 'Quero uma piscina. Não é para nadar. É para eu ficar ao lado dela.')],
    pede: ['Quero {coisa}. Em dourado. Se não houver dourado, pinte de dourado.'],
    inveja: ['Vi {coisa} na casa do lado. Que gosto duvidoso. Quero igual, maior.'],
    rua: ['A rua me vê passar e não aplaude. Falta educação. Ou plateia. Ou os dois.'],
    elogio: ['Aprovo esta cidade. Pode mandar gravar a frase numa estátua. Minha.', 'Hoje um passarinho me fotografou com os olhos. Que nível, prefeito.', 'Acordei bonita. Nada de novo. Mas a casa acompanhou.'],
    snow: ['A Snow é branca, fofa e tem mais cachos do que eu. Exijo que seja proibida.', 'Fui carregada pela cintura, de cabeça para baixo. De longe, pareceu dança.', 'A Snow babou no meu vestido. Agora é um vestido de noite. De noite chuvosa.'], atraiu: 'A Snow veio atrás de {vizinho}. Eu avisei que aquele perfume era de salsicha.',
    surdo: ['Obrigada, é natural. O quê?', 'Sim, prefeito, o vestido é de atum.'],
    greve: 'A artista não receberá ninguém. Nem o carnê.',
  },
  carrinho: {
    contra: {
      articulado: ['O articulado posou no meio da pista. Fiquei 20 minutos atrás de uma pose.', 'O articulado fez sinal de pare. Parei. Era uma pose. PERDI A VOLTA, AMIGOS!', 'O articulado travou no meu box. Usei ele de cavalete. Ele achou que era foto.', 'O articulado acenou para mim. Bati no poste. O poste não acenou. Mais educado.'],
      urso: ['O urso dormiu na minha vaga. Ele nem tem rodas!', 'Buzinei para o urso por dez minutos. Ele começou a roncar no ritmo.', 'O urso levou nove dias para atravessar a rua. Dois foram na faixa.'],
    },
    imposto: ['Esse imposto passou do limite de velocidade.', 'Com esse imposto, corro com três rodas. A quarta ficou de garantia.', 'E ELE PASSA VOANDO! Quem? O meu dinheiro. Que ultrapassagem, amigos.'],
    casa: ['A cerca caiu. Não, eu não estava a 200 por hora. Estava a 190.', 'Tem uma parede aberta com o meu formato. Coincidência incrível, amigos.', 'A casa pediu pit stop! E o mecânico não vem! E a torcida chora!'],
    comodo: { quarto: ['A cama me fechou no box. Perdi a largada do café.'], sala: ['O sofá virou catapulta. MELHOR LARGADA DA TEMPORADA. Mas conserte, amigos.'], quintal: ['Caí no buraco do quintal. Faltavam 58 voltas. Dei todas lá dentro.'], telhado: ['Pista molhada na sala! Troquei os pneus. Continua molhada!'] },
    desejos: [c('quintal', 2, 'Quero grama no quintal. É para cortar caminho. Quer dizer, para enfeitar.'), c('quintal', 3, 'Quero uma pista no quintal. Com torcida, se couber.'), u('holofote', 'Quero luz na pista! À noite corro de memória, e a memória bate muito.')],
    pede: ['Quero {coisa}! Em quanto tempo? Já deu! Passou! Era para ontem, amigos!'],
    inveja: ['O vizinho LARGOU NA FRENTE com {coisa}! Quero um maior e mais veloz!'],
    rua: ['A rua tem curvas demais. Tem uma. Mas eu passo por ela muitas vezes.'],
    elogio: ['E ele CRUZA a linha de chegada da felicidade! Que cidade, amigos!', 'Bati só duas vezes hoje. Recorde! Ninguém viu a terceira.', 'Dei uma volta inteira sem ninguém reclamar. Voltei para conferir.'],
    snow: ['Perdi a corrida para a Snow. Ela nem sabia que era corrida. Isso dói mais.', 'A Snow me levou na boca. Primeira vez que ando de carona. Devagar demais. Gostei.', 'Buzinei para a Snow sair da frente. Ela buzinou de volta. Era latido. Respeito.'], atraiu: '{vizinho} chamou a Snow. Ela parou na minha vaga e soltou pelo no motor.',
    surdo: ['Vrum? VRUM!', 'Fale mais alto, prefeito, estou a 190.'],
    greve: 'Motor desligado. Bandeira vermelha. Vrum só em pensamento.',
  },
  articulado: {
    contra: {
      palhaco: ['O palhaço roubou minha plateia. Eram três moscas, mas eram minhas.', 'O palhaço riu da minha pose dramática. Era a mais dramática. Agora é cômica.', 'O palhaço pulou na minha frente bem no clímax. Estou há dois dias no clímax.', 'O palhaço me pediu para fazer cara de riso. Fiz. Travou. Socorro. Ha. Ha.'],
      dinossauro: ['O dinossauro pisca em TODAS as fotos. Já foram 43.', 'O dinossauro tentou a minha pose. A calçada não aguentou o talento.', 'O dinossauro segurou meu holofote. Agora são dois meios holofotes.'],
    },
    imposto: ['Com esse imposto, só dá para a pose econômica. É esta. Triste, né?', 'O imposto levou meu cotovelo bom. Agora só tenho lado ruim.', 'Fiz a pose de quem paga imposto. Doeu tanto que ficou linda.'],
    casa: ['A cama fechou comigo dentro. Fiquei numa pose ótima, e ninguém viu.', 'A casa desabou, e eu segurei o teto. Heroico. Ninguém tirou foto. Soltei.', 'Tudo aqui estala. Metade sou eu. A outra metade é com o senhor.'],
    comodo: { telhado: ['A goteira estragou minha cena de choro. Ela chora melhor.'], sala: ['O sofá me arremessou no meio da pose. O voo foi bom. O pouso foi sincero.'], cerca: ['A cerca caiu uma ripa por vez. Que tempo dramático. Aprendi muito.'], cozinha: ['Fiquei preso na espuma, de braço erguido. Acharam que era anúncio de sabão.'] },
    desejos: [u('holofote', 'Quero um holofote. A luz da lua não me valoriza.'), c('sala', 2, 'Quero um sofá que me entenda. Ou que pelo menos dobre onde eu dobro.'), c('telhado', 3, 'Quero um disco girando no telhado. Eu fico parado, e o mundo me contorna.')],
    pede: ['Quero {coisa}. Vou recebê-lo assim: de lado, queixo alto. Avise a hora.'],
    inveja: ['O vizinho posou com {coisa}. Quero um maior, ou uma lente que diminua ele.'],
    rua: ['A rua não me olha. Passei nove vezes. Na décima, tropecei de propósito. Nada.'],
    elogio: ['Acordei, me olhei no espelho e bati palma. A casa ajudou.', 'Acertei a pose da felicidade. Travei nela. Pode deixar.', 'Um turista perguntou se eu era estátua. Melhor dia da minha vida.'],
    snow: ['Fiquei imóvel para a Snow não me ver. Ela me enterrou. A pose ficou ótima.', 'A Snow me babou do lado bom. Cancelei todas as fotos. Eram zero.', 'Fui levado na boca da Snow. Mantive o queixo erguido. O queixo dela.'], atraiu: 'A Snow estragou minha foto. {vizinho} estava atrás, segurando o biscoito.',
    surdo: ['Claro, prefeito: de três quartos.', 'Meu ângulo? Sim, com leite.'],
    greve: 'Em greve nesta pose. Não é preguiça, é arte.',
  },
  massinha: {
    contra: {
      boneca: ['A boneca me chamou de meleca. Eu sou MASSINHA. Meleca é minha prima.', 'A boneca limpou a mão depois do nosso abraço. Limpou em mim. Virei a toalha.', 'Imitei a boneca para agradar. Ficou igual! Ela não gostou de se ver.', 'A boneca pôs um tapete “não encoste”. Encostei. Estava escrito em cima dele.'],
      soldado: ['O soldado marchou em cima de mim. Agora tenho cara de sola.', 'O soldado mandou eu ficar reta. Fiquei reta. Deitada também vale, né?', 'O soldado me prendeu numa cela. Saí entre as barras. Sou solta.'],
    },
    imposto: ['Tiraram tanto imposto que fiquei do tamanho de uma ervilha. Olha: ervilha.', 'Paguei com um pedacinho de mim. O cofrinho agora tem perna.', 'Esse imposto me deixou no chão. Eu já ficava no chão, mas agora é triste.'],
    casa: ['A goteira está me amolecendo. Isso não é drama. É química.', 'A casa quebrou e eu tapei o buraco. Agora não posso sair. Oi, prefeito.', 'O que quebrou, eu imitei. Tem duas pias quebradas. Uma sou eu.'],
    comodo: { quarto: ['A cama fechou comigo dentro. Saí pelos quatro lados.'], cerca: ['A cerca caiu em mim. Agora sou listrada. Até gostei, mas conserte.'], quintal: ['As formigas levaram meu almoço. E um dedo meu. Ele acenou.'], cozinha: ['Tem espuma na cozinha. Entrei nela e não sei mais onde eu termino.'] },
    desejos: [c('sala', 2, 'Quero um tapete novo. O antigo virou parte de mim.'), u('balde', 'Quero um balde com boia. Quando derreto, gosto de saber onde.'), c('cozinha', 3, 'Quero a máquina de panqueca. Queria conhecer alguém parecido comigo.')],
    pede: ['Quero {coisa}. Eu já virei um, mas durou pouco. O de verdade fica em pé?'],
    inveja: ['Abracei {coisa} do vizinho e fiquei com saudade. Quero um maior.'],
    rua: ['A rua gruda em mim. Ou sou eu nela. Faz tempo que a gente não se separa.'],
    elogio: ['Estou tão feliz que virei um coração! Era para ser uma batata.', 'Abracei a casa inteira. Coube! Fiquei fininha de alegria.', 'Hoje ninguém pisou em mim. Três me abraçaram. Um ainda está aqui.'],
    snow: ['A Snow me mastigou! Agora tenho formato de dente. Combina com meus olhos!', 'Abracei a Snow e voltei com pelo. Estou fofa dos dois jeitos!', 'A Snow me esticou até a esquina. Dei bom-dia para as duas ruas ao mesmo tempo!'], atraiu: '{vizinho} disse que eu pareço biscoito. Na frente da Snow. Em voz alta.',
    surdo: ['Abraço? ACEITO!', 'Sim, prefeito, sou de tutti-frutti.'],
    greve: 'Em greve. Se pisar, é sem querer. Mas dói.',
  },
  dinossauro: {
    contra: {
      mecanico: ['O mecânico deixa pecinha no chão. Eu tenho dois pés e nenhum chinelo.', 'Encostei na torre do mecânico. Só encostei. Com licença de quem já caiu.', 'O mecânico me deu um capacete. Coube numa unha. Usei mesmo assim, desculpe.', 'O mecânico remendou minha casa de rosa e marrom. Eu agradeci. Eu sempre agradeço.'],
      robo: ['O robô reciclou meu ovo. Era de chocolate, mas era meu.', 'O robô mediu meu pé e apitou. Medi o robô e ele coube no meu pé. Desculpe.', 'Pedi desculpa ao robô. Ele disse: “qual das 61?”. Pedi a 62.'],
    },
    imposto: ['Esse imposto é pré-histórico. E olha que eu estava lá.', 'Fui pagar o imposto e quebrei o balcão. Agora devo o imposto e o balcão.', 'Com esse imposto, só tomo meia xícara de chá. A xícara já era meia.'],
    casa: ['Há um buraco no quintal com o formato do meu pé. Não sei quem foi.', 'Alguma coisa quebrou aqui. Eu nem me mexi. Só respirei. Desculpe.', 'A parede caiu quando pedi licença. Devia ter pedido mais baixo.'],
    comodo: { sala: ['Sentei no sofá. O sofá sentou em mim.'], quarto: ['A cama fechou com a minha cauda dentro. Eu estava do lado de fora. Oi, cauda.'], telhado: ['Pinga no meu focinho. Fui espirrar e segurei. Segurei a casa também.'], cerca: ['A cerca caiu inteira. Era só um tchauzinho com a cauda. Tchau, cerca.'] },
    desejos: [c('quintal', 2, 'Quero mais espaço. Já comecei, tirando uma parede.'), c('sala', 2, 'Quero um sofá que não grite quando eu sento.'), u('varal', 'Quero um varal. Minhas meias são grandes. Podem servir de rede para o urso.')],
    pede: ['Se não for incômodo, quero {coisa}. Se for incômodo, desculpe, quero também.'],
    inveja: ['O vizinho tem {coisa}. Olhei de perto e entortou. Pode ser um maior?'],
    rua: ['A rua treme quando eu passo. Achei que ela tinha medo. Hoje fui de meia.'],
    elogio: ['Passei o dia inteiro sem quebrar nada! Quase nada. Obrigado!', 'Uma borboleta pousou em mim. Fiquei parado seis horas. Valeu a pena.', 'Hoje dancei e só caiu um quadro. Era feio. Até ele ficou melhor.'],
    snow: ['Rugi para a Snow. Saiu “quá”. Ela me trouxe pão.', 'Sou maior do que ela. Expliquei isso lá de cima do poste.', 'A Snow quis brincar comigo. Eu quis brincar de sumir. Ganhei por pouco.'], atraiu: 'A Snow veio visitar {vizinho} e errou de casa. Estou escrevendo debaixo da mesa.',
    surdo: ['Desculpe! O que eu quebrei?', 'Sim, aceito mais chá. De novo?'],
    greve: 'Desculpe, estou em greve. Desculpe mesmo.',
  },
};

/** O que o mecânico resmunga no balão enquanto conserta a casa de quem ele não gosta. */
export const RESMUNGOS: Record<'dinossauro' | 'carrinho', { chega: readonly string[]; meio: readonly string[]; fim: readonly string[] }> = {
  dinossauro: { chega: ['Quem fez este buraco? Ah. O pé.', 'Bato na porta? Ela já caiu.'], meio: ['Três pregos. Para ELE, dois.', 'Marrom com rosa. Ele merece.', 'Esta peça era minha. Da canela.', 'Ele agradeceu. Que raiva.'], fim: ['Pronto. Consertei. Sorrir não estava no orçamento.', 'Se ele pisar, eu não vi.'] },
  carrinho: { chega: ['Recorde de quê? De conta para pagar?', 'A cerca bateu no carro, foi?'], meio: ['Vou devagar. De propósito.', 'Verde-musgo com roxo. Que feio. Perfeito.', 'Se buzinar, tiro mais uma peça.', 'Replay do quê? Do prejuízo?'], fim: ['Pronto. Consertei. Sorrir não estava no orçamento.', 'Pode bater de novo. Cobro igual.'] },
};
/** Fora da casa dos desafetos, ele é só um profissional orgulhoso. */
export const CONVERSA_DO_MECANICO = {
  chega: ['Ih. Quem mexeu nisto aqui?', 'Rapidinho. Volto quinta.', 'Quem montou isto fez tudo errado.'], meio: ['Amarelo com roxo. Uma beleza.', 'Clique. Ouviu? É arte.', 'Falta uma. Espera. Meu braço tem.', 'Azul não tinha. Pus três de cada.'], fim: ['Ficou lindo. Não olhe de lado.', 'Sobrou uma peça. Ninguém viu.'],
  amigo: ['Ficou tão bom que eu moraria aqui. A minha caiu.'], semSucata: ['Sem sucata, sem clique.'], greve: ['Daqui de cima se vê tudo quebrado.'], placa: 'consertado de má vontade',
} as const;
