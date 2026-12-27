// As missões da cidade. A recompensa é uma figurinha, para não virar obrigação. A conta de cada uma está em missoes.ts, na pasta das regras.
import type { Tipo } from './index.ts';
export type MissaoId = 'pazArmada' | 'ruaEmFesta' | 'detetive' | 'bonzinho' | 'casaDosSonhos' | 'casaDeFerreiro' | 'turmaCompleta' | 'impossivel';
export const MISSOES: Record<MissaoId, { nome: string; faz: string; feito: string; figurinha: { nome: string; quem: Tipo[] } }> = {
  pazArmada: { nome: 'Paz armada', faz: 'Urso e palhaço na mesma caixa, os dois com felicidade acima de 50, por um dia inteiro.', feito: 'Um dia inteiro sem bóing às três da manhã. Ninguém acredita.', figurinha: { nome: 'Aperto de mão com os dedos cruzados', quem: ['urso', 'palhaco'] } },
  ruaEmFesta: { nome: 'Rua em festa', faz: 'Três casas da mesma caixa em festa ao mesmo tempo.', feito: 'A música das três casas é diferente. Ninguém percebeu.', figurinha: { nome: 'Bandeirinhas da rua inteira', quem: ['palhaco', 'dinossauro', 'massinha'] } },
  detetive: { nome: 'Detetive', faz: 'Resolver cinco cartas em que o vizinho acusado era inocente.', feito: 'Os culpados eram uma goteira e uma conta. Os vizinhos querem desculpas.', figurinha: { nome: 'Lupa de garrafa', quem: ['robo'] } },
  bonzinho: { nome: 'Prefeito bonzinho', faz: 'Um dia inteiro de imposto zero para todo mundo.', feito: 'Amanhã eles vão achar que era para sempre.', figurinha: { nome: 'Cofrinho vazio e feliz', quem: ['dinossauro'] } },
  casaDosSonhos: { nome: 'Casa dos sonhos', faz: 'Os seis cômodos de uma casa no nível 3.', feito: 'Tem piscina, cinema e panqueca voadora. O tapete ainda é do vizinho.', figurinha: { nome: 'Chave da casa dos sonhos', quem: ['boneca'] } },
  casaDeFerreiro: { nome: 'Casa de ferreiro', faz: 'A casa do mecânico sem nada quebrado por três dias.', feito: 'Ele passou os três dias procurando o defeito.', figurinha: { nome: 'Bloco de ouro', quem: ['mecanico'] } },
  turmaCompleta: { nome: 'Turma completa', faz: 'Os nove tipos que moram em casa e um soldado no quartel.', feito: 'Agora a foto tem todo mundo. O dinossauro piscou.', figurinha: { nome: 'Foto da turma', quem: ['articulado', 'soldado', 'carrinho'] } },
  impossivel: { nome: 'O impossível', faz: 'Robô, urso e palhaço juntos na festa dos quatro. São três brigas para acalmar.', feito: 'Os três na mesma mesa, sem ninguém embaixo dela. A foto saiu tremida: foi o fotógrafo.', figurinha: { nome: 'O Impossível', quem: ['robo', 'urso', 'palhaco'] } },
};
export const LISTA_DE_MISSOES = Object.keys(MISSOES) as MissaoId[];
