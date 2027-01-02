// Cidade nova: tudo o que existe no primeiro segundo.
import { CARTAS_NUMEROS, COMECO, CONSERTO, FERRAMENTAS, MONTE, PIRRACA, QUEBRA, QUINTAL, SNOW, TORRE } from './precos.ts';
import type { FerramentaId } from './conteudo/index.ts';
import type { Cidade } from './cidade.ts';
import { loteNovo } from './obras.ts';
import { cairPeca } from './quintal.ts';

export function novaCidade(id: string, nome: string, agora: number, semente = agora): Cidade {
  const c: Cidade = {
    id, nome, pausada: false, visto: agora, relogio: 0, recursos: { ...COMECO, pilha: 0 }, catada: 0, bolinhas: 0, ganhas: 0, sorte: (Math.floor(Math.abs(semente)) % 2147483645) + 1, proximo: 1,
    areas: { encomenda: loteNovo() }, aberta: 'encomenda', moradores: [], esperando: [], tropa: [], postos: [], escudo: 0, estoque: {}, relacoes: {}, cenas: {}, chegada: { em: null, evita: null }, prefeito: null, eleicao: null, falou: [], notas: [], temOficina: false, oficina: [], monte: { punhados: MONTE.comeco, cavados: 0, seco: 0 }, maquina: null,
    quintal: { montinhos: [], peca: QUINTAL.peca, avista: TORRE.acada[0], cantos: {}, cata: 0 }, ronda: 0, respiro: QUEBRA.respiro,
    ferramentas: (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !FERRAMENTAS[f]), sabe: [], consertos: 0, enguico: CONSERTO.enguico, snow: { espera: SNOW.primeira, visitas: 0, ultimas: [], cartas: 0, vez: 0 }, marcos: [], foto: '',
    prefeitura: 1, cartas: [], expostos: [], ditas: {}, partida: { carta: CARTAS_NUMEROS.primeira, cartas: 0, elogios: 0, pares: [], aberta: 0, proxima: PIRRACA.primeira, roubos: 0, passeata: {}, pets: 0 }, fora: { tempo: 0, quebras: 0, aberto: 0, roubo: false }, missoes: { desde: {}, feitas: {}, injustas: 0 }, energia: { paineis: 0, baterias: 0 }, profissoes: [], vizinhos: [], amigos: [], exercito: [], investimentos: [], emprestimos: [], catastrofes: [],
  };
  for (let i = 0; i < QUINTAL.comeco; i++) cairPeca(c);
  return c;
}
