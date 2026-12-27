// Os utensílios: quase todos resolvem um problema criando outro. Os números do efeito ficam em precos.ts.
export type UtensilioId = 'tapaOuvidos' | 'gnomo' | 'balde' | 'sugestoes' | 'muro' | 'karaoke' | 'varal' | 'holofote' | 'alarme' | 'lancaBolinhas' | 'placaSolar';
export interface TextoDoUtensilio {
  nome: string; /** A piada. */ frase: string; /** O efeito, curto e com número. */ faz: string; /** O outro lado. */ troco: string;
  /** Como o morador pede: "Quero um tapa-ouvidos". */
  pedido: string;
  /** O que falta existir no jogo para ele servir. Enquanto isso, a oficina mostra "em breve". */
  falta?: string;
}
export const UTENSILIOS: Record<UtensilioId, TextoDoUtensilio> = {
  tapaOuvidos: { nome: 'Tapa-ouvidos gigante', frase: 'Agora ele ignora você também.', faz: 'Desafetos pesam metade.', troco: 'Não soma com a cerca nem com o muro: vale o melhor.', pedido: 'um tapa-ouvidos gigante' },
  gnomo: { nome: 'Gnomo de jardim', frase: 'Ele não faz nada. Mas faz com muita confiança.', faz: '+8 nesta casa.', troco: '−4 nas vizinhas.', pedido: 'um gnomo de jardim' },
  balde: { nome: 'Balde com boia', frase: 'Piscina coberta. Coberta de goteira.', faz: 'Goteira não conta por 1 dia.', troco: 'Depois disso, só consertando.', pedido: 'um balde com boia' },
  sugestoes: { nome: 'Caixa de sugestões', frase: 'Lemos todas. Mentira.', faz: '+5 de felicidade.', troco: 'Tem um triturador dentro. Ele nunca pode descobrir.', pedido: 'uma caixa de sugestões' },
  muro: { nome: 'Muro de paisagem', frase: 'Vista para o mar. Cheiro de papelão.', faz: 'Desafetos pesam metade.', troco: 'Não soma com a cerca nem com o tapa-ouvidos.', pedido: 'um muro de paisagem' },
  karaoke: { nome: 'Karaokê de lata', frase: 'Desafinar é um direito.', faz: '+10 nesta casa.', troco: '−5 nas vizinhas.', pedido: 'um karaokê de lata' },
  varal: { nome: 'Varal de meias', frase: 'Nem formiga aguenta.', faz: 'Formigas não atacam esta casa.', troco: 'Turistas também não chegam perto.', pedido: 'um varal de meias' },
  holofote: { nome: 'Holofote de lanterna', frase: 'Todo mundo vê. Ninguém dorme.', faz: '+2 turistas por dia.', troco: '−3 nas vizinhas.', pedido: 'um holofote' },
  alarme: { nome: 'Alarme de galinha', frase: 'Cacareja por tudo. Inclusive por nada.', faz: 'Avisa 5 segundos antes de a Snow entrar.', troco: 'O dono se esconde, e ela leva outro.', pedido: 'um alarme de galinha' },
  lancaBolinhas: { nome: 'Lança-bolinhas', frase: 'Mira ótima. Alvo opcional.', faz: 'A Snow escolhe outra casa.', troco: 'Se todas tiverem um, ela escolhe qualquer uma.', pedido: 'um lança-bolinhas' },
  placaSolar: { nome: 'Placa solar', frase: 'Trabalha de dia e se gaba à noite.', faz: 'Imposto recomendado +5%.', troco: 'Ainda não gera energia: isso vem em outra etapa.', pedido: 'uma placa solar' },
};
export const LISTA_DE_UTENSILIOS = Object.keys(UTENSILIOS) as UtensilioId[];
