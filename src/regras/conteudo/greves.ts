// A greve: a placa, a carta e a última palavra de cada um. A carta cita um vizinho; se ele não morar na caixa, entra outro.
import type { Tipo } from './index.ts';

export interface TextoDaGreve {
  placa: string;
  /** A carta, quando o vizinho citado mora na caixa. */ carta: string; cita: Tipo;
  /** Quando é outro vizinho. {vizinho} vira "o urso". */ outro: string;
  /** Quando ele mora sozinho na caixa. */ sozinho: string;
  volta: string;
}
export const GREVES: Partial<Record<Tipo, TextoDaGreve>> = {
  robo: { placa: 'ERRO: PAGAMENTO NÃO ENCONTRADO', cita: 'urso', carta: 'Não pago mais nada até baixar o imposto. E o urso está dormindo. Anexo: gráfico.', outro: 'Não pago mais nada até baixar o imposto. E {vizinho} respirou fora do horário. Anexo: gráfico.', sozinho: 'Não pago mais nada até baixar o imposto. A geladeira apoia o movimento.', volta: 'Imposto dentro da norma. Volto a pagar. Rancor: 98% e caindo.' },
  urso: { placa: 'GREVE DE FOME (só até o almoço)', cita: 'palhaco', carta: 'Não pago mais nada até baixar o imposto. E o palhaço fez bóing. Boa noite.', outro: 'Não pago mais nada até baixar o imposto. E {vizinho} pisou alto. Boa noite.', sozinho: 'Não pago mais nada até baixar o imposto. Estou parado há três dias. Dois foram sem querer.', volta: 'Baixou? Volto a pagar. Me acorda quando eu estiver feliz.' },
  palhaco: { placa: 'ESSA PIADA NÃO TEVE GRAÇA', cita: 'robo', carta: 'Não pago mais nada até baixar o imposto! E o robô não riu. NEM UM BIP.', outro: 'Não pago mais nada até baixar o imposto! E {vizinho} não riu. NEM DE LADO.', sozinho: 'Não pago mais nada até baixar o imposto! E ninguém veio ao show. NEM EU.', volta: 'Agora, sim, uma piada boa! Volto a pagar. O sorriso vem depois.' },
  mecanico: { placa: 'GR_VE (faltou uma peça)', cita: 'dinossauro', carta: 'Obra parada. Não pago mais nada até baixar o imposto. E o dinossauro pisou no orçamento.', outro: 'Obra parada. Não pago mais nada até baixar o imposto. E {vizinho} sumiu com o meu lápis.', sozinho: 'Obra parada. Não pago mais nada até baixar o imposto. Quem fez esta greve antes fez errado.', volta: 'Orçamento aprovado. Volto a pagar. A alegria fica pronta em duas horas.' },
  boneca: { placa: 'SOFRENDO COM ELEGÂNCIA', cita: 'massinha', carta: 'Não pago nem uma bolinha até baixar o imposto. E a massinha respirou perto de mim.', outro: 'Não pago nem uma bolinha até baixar o imposto. E {vizinho} usou a minha cor.', sozinho: 'Não pago nem uma bolinha até baixar o imposto. Sofro sozinha, mas de perfil.', volta: 'Aceito suas desculpas. Volto a pagar. O sorriso vem de limusine.' },
  carrinho: { placa: 'SEM COMBUSTÍVEL FINANCEIRO', cita: 'articulado', carta: 'Bandeira vermelha! Não pago mais nada até baixar o imposto. E o articulado posa na pista.', outro: 'Bandeira vermelha! Não pago mais nada até baixar o imposto. E {vizinho} parou na minha vaga.', sozinho: 'Bandeira vermelha! Não pago mais nada até baixar o imposto. Sigo líder. Parado, mas líder.', volta: 'Bandeira verde! Volto a pagar. O bom humor está na última curva.' },
  articulado: { placa: 'TRAVADO DE INDIGNAÇÃO', cita: 'palhaco', carta: 'Não pago mais nada até baixar o imposto. Repare na pose. O palhaço copiou.', outro: 'Não pago mais nada até baixar o imposto. Repare na pose. {vizinho} copiou.', sozinho: 'Não pago mais nada até baixar o imposto. Repare na pose. Alguém repare, por favor.', volta: 'Destravei! Volto a pagar. O sorriso ainda está emperrado.' },
  massinha: { placa: 'NÃO', cita: 'boneca', carta: 'Me espremeram. Não pago mais nada até baixar o imposto. E a boneca me chamou de mancha.', outro: 'Me espremeram. Não pago mais nada até baixar o imposto. E {vizinho} pisou em mim. Sem querer.', sozinho: 'Me espremeram. Não pago mais nada até baixar o imposto. Virei a própria placa.', volta: 'Ufa, desinchei. Volto a pagar. Vou amolecendo aos poucos.' },
  dinossauro: { placa: 'grrr', cita: 'mecanico', carta: 'Não pago mais nada até baixar o imposto. Desculpa. E o mecânico largou pecinhas no chão.', outro: 'Não pago mais nada até baixar o imposto. Desculpa. E {vizinho} riu do meu rugido.', sozinho: 'Não pago mais nada até baixar o imposto. Desculpa. Escrevi baixinho para não assustar.', volta: 'Obrigado! Volto a pagar. Chorei um pouco. Inundou a sala.' },
};
/** O que o morador diz e faz com cada toque no mais. Quanto maior o susto, mais longe na lista. */
export const CARETAS = ['Fez careta.', 'Cruzou os braços.', 'Jogou o chapéu no chão.', 'Está escolhendo a letra da placa.'] as const;

/** Mandar embora: o discurso, o que ele esqueceu e o que diz antes de bater a porta. */
export interface TextoDaDespedida { discurso: string; esqueceu: string; volta: string }
export const DESPEDIDAS: Partial<Record<Tipo, TextoDaDespedida>> = {
  urso: { discurso: 'Vou embora. Me acordem quando eu chegar.', esqueceu: 'o travesseiro', volta: 'Esqueci o travesseiro. Já que estou aqui, cinco minutinhos.' },
  palhaco: { discurso: 'Vocês vão sentir falta do bóing!', esqueceu: 'o nariz reserva', volta: 'Esqueci o nariz reserva! E o final da piada!' },
  boneca: { discurso: 'Eu não fui despejada. Eu superei este bairro.', esqueceu: 'o sapato esquerdo', volta: 'Voltei só pelo sapato. Não olhem. Olhem um pouco.' },
  articulado: { discurso: 'Guardem esta pose. É a última que vocês verão de graça.', esqueceu: 'o espelho', volta: 'Esqueci o espelho. Ele também não quer ficar.' },
  robo: { discurso: 'Desligamento aceito. Motivo registrado: “saudade antecipada”.', esqueceu: 'o ímã da geladeira', volta: 'Retorno de 4 segundos. A geladeira precisava ouvir um tchau.' },
  mecanico: { discurso: 'Vou, mas aviso: quem me despejou fez tudo errado.', esqueceu: 'a parede da sala', volta: 'Esqueci uma peça. Era a que segurava o teto. Brincadeira. Acho.' },
  carrinho: { discurso: 'Não estou saindo. Estou largando na frente!', esqueceu: 'o troféu', volta: 'Volta de apresentação! Só vim buscar o troféu que eu me dei.' },
  massinha: { discurso: 'Levo um pedacinho de cada um. Literalmente.', esqueceu: 'metade dela', volta: 'Esqueci metade de mim no sofá. Pronto. Agora vou inteira.' },
  dinossauro: { discurso: 'Desculpa ir embora. Desculpa ter vindo. Desculpa a porta.', esqueceu: 'a xícara', volta: 'Esqueci a xícara. Vou na ponta dos pés. Pronto, derrubei a cerca.' },
};
