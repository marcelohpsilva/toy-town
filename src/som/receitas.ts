// Catálogo de sons: nome para mostrar, de quem é, volume e quantas variações existem.
import { aparar, nivelar, type Onda } from './dsp';
import * as E from './efeitos';
import { planejarFala, type TipoFala } from './fala';
import { musica } from './musica';
import { TIMBRES, falarCom } from './voz';

export type Canal = 'efeitos' | 'vozes' | 'musica';
export type Dono = 'Palhaço de mola' | 'Bolinhas' | 'Quintal';

export interface Receita {
  nome: string;
  dono: Dono;
  canal: Canal;
  /** Volume alvo, em dB, medido como o alto-falante do iPhone toca. */
  volume: number;
  variacoes: number;
  faz: (semente: number) => Onda;
  /** Fala correspondente, para a boca acompanhar. */
  fala?: TipoFala;
  /** Variação rara: a última da lista aparece uma vez em cada `raro`. */
  raro?: number;
  /** Quando um som toca muito, ele cede lugar primeiro. */
  baixo?: boolean;
  /** Não aparece na mesa de sons. */
  oculto?: boolean;
}

const voz = (nome: string, fala: TipoFala, volume: number, variacoes = 5): Receita => ({
  nome, dono: 'Palhaço de mola', canal: 'vozes', volume, variacoes, fala,
  faz: (s) => falarCom(planejarFala(fala, s), TIMBRES.palhaco, s),
});
const efeito = (dono: Dono, nome: string, volume: number, variacoes: number, faz: (s: number) => Onda, mais: Partial<Receita> = {}): Receita => ({ nome, dono, canal: 'efeitos', volume, variacoes, faz, ...mais });

const P: Dono = 'Palhaço de mola', B: Dono = 'Bolinhas', Q: Dono = 'Quintal';

export const RECEITAS = {
  // palhaço
  boingGrande: efeito(P, 'BÓÓÓING da piada', -12.5, 5, E.boingGrande),
  boing: efeito(P, 'Bóing pequeno', -17, 7, E.boing),
  boingFundo: efeito(P, 'Bóing afundando', -18, 5, E.boingFundo),
  risada: voz('Risada que sobe e desce', 'risada', -15.5, 6),
  risadinha: voz('Risadinha', 'risadinha', -18),
  resmungo: voz('Reclamação', 'resmungo', -16, 6),
  hunf: voz('Hunf!', 'hunf', -18),
  suspiro: voz('Suspiro de desistência', 'suspiro', -18),
  grito: voz('Grito na mola', 'grito', -15),
  ue: voz('Ué?', 'ue', -18),
  cantarola: voz('Cantarolando', 'cantarola', -21, 6),
  tada: voz('Tchan-nan!', 'tada', -16),
  opa: voz('Opa!', 'opa', -17),
  ai: voz('Ai!', 'ai', -17, 6),
  dica: voz('Hum-hum', 'dica', -20),
  soluco: voz('Soluço', 'soluco', -17),
  buzina: efeito(P, 'Nariz de buzina', -16, 5, E.buzina),
  sapato: efeito(P, 'Passo do sapatão', -21, 8, E.sapato, { baixo: true }),
  pezinho: efeito(P, 'Pé batendo', -25, 6, E.pezinho, { baixo: true }),
  tampaFecha: efeito(P, 'Tampa batendo', -16, 5, E.tampaFecha),
  tampaAbre: efeito(P, 'Tampa abrindo', -20, 5, E.tampaAbre),
  tremelique: efeito(P, 'Caixa tremendo', -21, 5, E.tremelique),
  rangido: efeito(P, 'Mola cedendo', -24, 5, E.rangido),
  catraca: efeito(P, 'Manivela', -28, 8, E.catraca, { baixo: true }),
  caixinha: efeito(P, 'Nota da caixinha', -21, 5, E.caixinha),
  gude: efeito(P, 'Malabarismo', -23, 5, E.gude, { baixo: true }),
  cabecada: efeito(P, 'Bolinha na cabeça', -17, 5, E.cabecada),
  chapeuCai: efeito(P, 'Chapéu caindo', -21, 5, E.chapeuCai),
  luva: efeito(P, 'Luva de pano', -28, 5, E.luva, { baixo: true }),
  // Bolinhas
  latido: efeito(B, 'Latido de apertar', -15, 6, E.latido),
  aperto: efeito(B, 'Fic! (toque nela)', -17, 6, E.aperto),
  ganido: efeito(B, 'Hm? de cachorro', -22, 5, E.ganido),
  arfar: efeito(B, 'Língua de fora', -31, 5, E.arfar, { baixo: true }),
  patinha: efeito(B, 'Passinhos', -26, 8, E.patinha, { baixo: true }),
  esforco: efeito(B, 'Fazendo força', -23, 5, E.esforco),
  ploft: efeito(B, 'Ploft', -15, 6, (s) => E.ploft(s, s === 6), { raro: 9 }),
  chuteDeGrama: efeito(B, 'Chutando grama', -24, 5, E.chuteDeGrama, { baixo: true }),
  farejar: efeito(B, 'Farejando', -25, 5, E.farejar),
  petiscoCai: efeito(B, 'Petisco caindo', -20, 5, E.petiscoCai),
  nhac: efeito(B, 'Nhac!', -16, 5, E.nhac),
  croc: efeito(B, 'Croc', -20, 7, E.croc),
  glup: efeito(B, 'Glup', -19, 5, E.glup),
  freada: efeito(B, 'Freada', -20, 5, E.freada),
  patina: efeito(B, 'Patinando no lugar', -20, 5, E.patina),
  disparada: efeito(B, 'Disparada', -19, 5, E.disparada),
  // quintal
  panico: { ...voz('Robozinhos em pânico', 'panico', -22, 6), dono: Q, faz: (s) => falarCom(planejarFala('panico', s), TIMBRES.robozinho, s) },
  musica: { nome: 'Bandinha de brinquedo', dono: Q, canal: 'musica', volume: -27, variacoes: 1, faz: () => musica() },
  clique: efeito(Q, 'Botão', -27, 5, E.clique, { oculto: true, baixo: true }),
} satisfies Record<string, Receita>;

export type NomeSom = keyof typeof RECEITAS;
export const NOMES = Object.keys(RECEITAS) as NomeSom[];
export const receita = (n: NomeSom): Receita => RECEITAS[n];

/** Som pronto para tocar, no volume certo. As variações começam em 1. */
export function fazer(nome: NomeSom, variacao: number): Onda {
  const r = receita(nome);
  return nome === 'musica' ? nivelar(r.faz(1), r.volume) : nivelar(aparar(r.faz(variacao)), r.volume);
}

/** Escolhe a próxima variação sem repetir a anterior; a rara só de vez em quando. */
export function sortearVariacao(nome: NomeSom, anterior: number, R: () => number = Math.random): number {
  const r = receita(nome), comuns = r.raro ? r.variacoes - 1 : r.variacoes;
  if (r.variacoes === 1) return 1;
  if (r.raro && anterior !== r.variacoes && R() < 1 / r.raro) return r.variacoes;
  let v = 1 + Math.floor(R() * comuns);
  if (v === anterior) v = (v % comuns) + 1;
  return v;
}
