// Os quatro pets: como ajudam, como aprontam, de quem são os preferidos e a cena de cada dupla. Os números ficam em precos.ts.
import type { Tipo } from './index.ts';

export type PetId = 'cachorro' | 'gato' | 'pato' | 'formiga';
export interface TextoDoPet {
  nome: string; artigo: 'o' | 'a'; frase: string;
  /** O que ele faz de bom, com número. */ ajuda: string;
  /** O que ele apronta, no máximo uma vez por dia. */ apronta: string;
  /** O recado de quando ele apronta. {dono} e {pet}. */ aprontou: string;
  /** Como o jogador resolve. */ resolve: string;
  /** A cena que ele faz sozinho. */ cena: string;
  nomes: readonly string[];
}
export const PETS: Record<PetId, TextoDoPet> = {
  cachorro: { nome: 'Cachorro', artigo: 'o', frase: 'Guarda a casa. Guarda também o seu sapato.', ajuda: 'Late 5 segundos antes de a Snow entrar na caixa.', apronta: 'Às vezes abre o portão para a Snow, abanando o rabo. Aí ela vai direto à casa dele.', aprontou: '{pet} abriu o portão para a Snow. Está muito orgulhoso.', resolve: 'Com escudo, não faz diferença.', cena: 'Enterra o controle remoto. Traz de volta um osso. Traz de volta o vizinho.', nomes: ['Farejo', 'Biscoito', 'Sargento Lambida', 'Pulga', 'Dom Rabicó', 'Cavuco', 'Meia', 'Trufa'] },
  gato: { nome: 'Gato', artigo: 'o', frase: 'A casa agora é dele. O dono pode ficar.', ajuda: 'As pirraças contra esta casa não tiram felicidade. Ele encara o vizinho até ele desistir.', apronta: 'Às vezes empurra um utensílio da prateleira, olhando para você. O utensílio desliga até alguém tocar nele.', aprontou: '{pet} empurrou um utensílio da prateleira, olhando para você.', resolve: 'Toque no utensílio caído para ligar de novo.', cena: 'Ignora a cama nova e dorme na caixa em que ela veio.', nomes: ['Fiapo', 'Majestade', 'Novelo', 'Desdém', 'Bigode', 'Seu Miau', 'Almôndega', 'Preguiça'] },
  pato: { nome: 'Pato', artigo: 'o', frase: 'Goteira, para ele, é chuveiro.', ajuda: 'Goteira não incomoda nesta casa. Ele mora embaixo dela.', apronta: 'Às vezes vaza água dentro de casa. Um cômodo alaga e conta como quebrado.', aprontou: '{pet} vazou. A casa de {dono} está boiando.', resolve: 'O conserto custa 5 de sucata.', cena: 'O dono atravessa a sala num barquinho de papel, e o pato cobra passagem.', nomes: ['Quá', 'Torneira', 'Almirante', 'Pinga', 'Boia', 'Sabonete', 'Dona Poça', 'Bico Doce'] },
  formiga: { nome: 'Formiga', artigo: 'a', frase: 'Pequena, de coleira azul, e mais forte que a mobília.', ajuda: 'Traz 15 de sucata por dia, num pedaço dez vezes maior que ela. E a praga de formigas a respeita.', apronta: 'Às vezes carrega o sofá para a casa do vizinho. O morador vai junto, sentado.', aprontou: '{pet} levou o sofá de {dono} para a casa do vizinho.', resolve: 'Toque no sofá para trazer de volta.', cena: 'Anda em fila, sozinha.', nomes: ['Tonelada', 'Dona Migalha', 'Guindaste', 'Pontinho', 'Formigônia', 'Mudança', 'Seu Grão', 'Titã'] },
};
export const LISTA_DE_PETS = Object.keys(PETS) as PetId[];
/** O preferido de cada morador, e o que os dois fazem juntos. */
export const PREFERIDO: Partial<Record<Tipo, { pet: PetId; cena: string }>> = {
  robo: { pet: 'formiga', cena: 'Finalmente alguém que trabalha mais do que ele. Ele sente orgulho e um pouco de medo.' },
  urso: { pet: 'gato', cena: 'Disputam quem dorme mais. O júri também dormiu.' },
  palhaco: { pet: 'pato', cena: 'O pato aperta a si mesmo na hora da piada. É mais engraçado que o palhaço.' },
  mecanico: { pet: 'cachorro', cena: 'Pede a chave. O cachorro traz a colher. Ele usa a colher.' },
  boneca: { pet: 'gato', cena: 'Os dois se ignoram com elegância, na mesma almofada.' },
  carrinho: { pet: 'cachorro', cena: 'O cachorro corre atrás dele o dia todo. Um dia alcança, e ninguém sabe o que fazer.' },
  articulado: { pet: 'pato', cena: 'Ele ensaia uma pose heroica. O pato imita e fica melhor.' },
  massinha: { pet: 'cachorro', cena: 'Ela vira um osso por gentileza. Arrepende-se.' },
  dinossauro: { pet: 'formiga', cena: 'Passa o dia olhando para o chão, com medo de pisar nela.' },
};
/** Dois pets na mesma caixa também se encontram. */
export const ENCONTRO_DE_PETS: readonly { de: PetId; em: PetId; cena: string }[] = [
  { de: 'cachorro', em: 'gato', cena: 'O cachorro persegue o gato. O gato para. O cachorro lembra que tinha um compromisso.' },
  { de: 'formiga', em: 'pato', cena: 'A formiga atravessa a poça do pato num barco de folha. Ele cobra passagem.' },
];
export const VISITA_DOS_PETS = 'Os quatro apareceram na cerca, de malinha. Escolha um.';
/** A praga encontra a formiga da casa: são parentes. */
export const PARENTES = 'As formigas chegaram à casa de {dono} e deram de cara com {pet}. São primas. Mostraram fotos e foram embora.';
