// Os utensílios: quase todos resolvem um problema criando outro. Os números do efeito ficam em precos.ts.
export type UtensilioId = 'tapaOuvidos' | 'gnomo' | 'balde' | 'sugestoes' | 'muro' | 'karaoke' | 'varal' | 'holofote' | 'alarme' | 'lancaBolinhas' | 'placaSolar' | 'ventilador';
export interface TextoDoUtensilio {
  nome: string; faz: string; troco: string;
  /** Como o morador pede: "Quero um tapa-ouvidos". */
  pedido: string;
  /** O que falta existir no jogo para ele servir. Enquanto isso, a oficina mostra "em breve". */
  falta?: string;
}
export const UTENSILIOS: Record<UtensilioId, TextoDoUtensilio> = {
  tapaOuvidos: { nome: 'Tapa-ouvidos gigante', faz: 'O desafeto pesa metade, e barulho não entra.', troco: 'Ele não ouve ninguém e responde tudo errado.', pedido: 'um tapa-ouvidos gigante' },
  gnomo: { nome: 'Gnomo de jardim', faz: 'O dono fica bem mais feliz.', troco: 'Os vizinhos ficam com inveja.', pedido: 'um gnomo de jardim' },
  balde: { nome: 'Balde com boia', faz: 'Goteira não incomoda por um dia.', troco: 'A boia vira piscina, e ele pede toalha.', pedido: 'um balde com boia' },
  sugestoes: { nome: 'Caixa de sugestões', faz: 'O morador se sente ouvido.', troco: 'Tem um triturador dentro. Ele nunca pode descobrir.', pedido: 'uma caixa de sugestões' },
  muro: { nome: 'Muro de paisagem', faz: 'O desafeto some atrás de uma praia de papelão e pesa metade.', troco: 'O vizinho também vê a praia e aparece de sunga.', pedido: 'um muro de paisagem' },
  karaoke: { nome: 'Karaokê de lata', faz: 'O dono canta e fica muito feliz.', troco: 'Os vizinhos escutam. Todos.', pedido: 'um karaokê de lata' },
  varal: { nome: 'Varal de meias', faz: 'As formigas não chegam perto do quintal.', troco: 'As visitas também não.', pedido: 'um varal de meias' },
  holofote: { nome: 'Holofote de lanterna', faz: 'Traz mais 2 turistas por dia.', troco: 'Ninguém ao lado dorme direito.', pedido: 'um holofote' },
  alarme: { nome: 'Alarme de galinha', faz: 'Avisa quando um animal se aproxima.', troco: 'Cacareja também para borboleta.', pedido: 'um alarme de galinha', falta: 'animais atrevidos' },
  lancaBolinhas: { nome: 'Lança-bolinhas', faz: 'Afasta a Snow da casa.', troco: 'De vez em quando acerta o vizinho.', pedido: 'um lança-bolinhas', falta: 'uma Snow que faça bagunça' },
  placaSolar: { nome: 'Placa solar', faz: 'A casa produz energia.', troco: 'Em dia de chuva, ele reclama do tempo com o prefeito.', pedido: 'uma placa solar', falta: 'energia' },
  ventilador: { nome: 'Ventilador de ponta-cabeça', faz: 'Protege da neve.', troco: 'Sopra a neve para o vizinho.', pedido: 'um ventilador de ponta-cabeça', falta: 'neve' },
};
export const LISTA_DE_UTENSILIOS = Object.keys(UTENSILIOS) as UtensilioId[];
