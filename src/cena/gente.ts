// O que muda de um brinquedo para outro quando ele está em cena: tamanho, voz, som do passo e do pouso. Um tipo novo se registra aqui.
import type { Tipo } from '../regras/conteudo';
import type { NomeSom } from '../som/receitas';

/** O que cada um diz em cada estado. As cenas pedem pelo estado, e a voz sai a de quem fala. */
export type Tom = 'oi' | 'fala' | 'feliz' | 'bravo' | 'susto' | 'triste';
export const VOZES: Record<Tipo, Record<Tom, readonly NomeSom[]>> = {
  robo: { oi: ['bipOi'], fala: ['bipMomento', 'bipDuvida', 'bipOi'], feliz: ['bipContente'], bravo: ['bipReclama', 'bipBravo'], susto: ['bipSusto'], triste: ['bipSuspiro', 'bipDesculpa'] },
  urso: { oi: ['urOi'], fala: ['urTudoBem', 'urHum', 'urUe'], feliz: ['urContente', 'urRisada'], bravo: ['urQueixa', 'urForca'], susto: ['urAcordou'], triste: ['urBocejo', 'urAh'] },
  palhaco: { oi: ['opa', 'risadinha'], fala: ['ue', 'dica', 'risadinha'], feliz: ['risada', 'tada'], bravo: ['resmungo', 'hunf', 'bronca'], susto: ['grito', 'opa'], triste: ['suspiro'] },
  soldado: { oi: ['soOi'], fala: ['soFala'], feliz: ['soFeliz'], bravo: ['soBravo'], susto: ['soSusto'], triste: ['soTriste'] },
  mecanico: { oi: ['meOi', 'assobio'], fala: ['meFala'], feliz: ['meFeliz'], bravo: ['meBravo'], susto: ['meSusto'], triste: ['meTriste'] },
  boneca: { oi: ['boOi'], fala: ['boFala'], feliz: ['boFeliz'], bravo: ['boBravo'], susto: ['boSusto'], triste: ['boTriste'] },
  carrinho: { oi: ['caOi'], fala: ['caFala'], feliz: ['caFeliz'], bravo: ['caBravo'], susto: ['caSusto'], triste: ['caTriste'] },
  articulado: { oi: ['arOi'], fala: ['arFala'], feliz: ['arFeliz'], bravo: ['arBravo'], susto: ['arSusto'], triste: ['arTriste'] },
  massinha: { oi: ['maOi'], fala: ['maFala'], feliz: ['maFeliz'], bravo: ['maBravo'], susto: ['maSusto'], triste: ['maTriste'] },
  dinossauro: { oi: ['diOi'], fala: ['diFala'], feliz: ['diFeliz'], bravo: ['diBravo'], susto: ['diSusto'], triste: ['diTriste'] },
};
/** Barulho do corpo: quando pisa, quando cai e quando alguém encosta. */
export const PISA: Record<Tipo, NomeSom> = { robo: 'passoLata', urso: 'passoFofo', palhaco: 'sapato', soldado: 'pezinho', mecanico: 'toco', boneca: 'pezinho', carrinho: 'rosca', articulado: 'junta', massinha: 'luva', dinossauro: 'passoFofo' };
export const POUSO: Record<Tipo, NomeSom> = { robo: 'passoLata', urso: 'fumf', palhaco: 'boing', soldado: 'cartao', mecanico: 'bloco', boneca: 'cartao', carrinho: 'lata', articulado: 'junta', massinha: 'torta', dinossauro: 'fumf' };
export const ENCOSTA: Record<Tipo, NomeSom> = { robo: 'lata', urso: 'fuic', palhaco: 'boing', soldado: 'cartao', mecanico: 'bloco', boneca: 'aperto', carrinho: 'buzina', articulado: 'junta', massinha: 'plop', dinossauro: 'fuic' };
/** O que ele faz sozinho na porta de casa, baixinho. */
export const SOZINHO: Record<Tipo, readonly NomeSom[]> = {
  robo: ['servo', 'bipContente', 'bipSuspiro'], urso: ['ronco', 'urSonho', 'urBocejo'], palhaco: ['cantarola', 'risadinha', 'soluco'], soldado: ['soOi', 'soFala'], mecanico: ['assobio', 'meFala'], boneca: ['boFala', 'boFeliz'], carrinho: ['caOi', 'vrum'], articulado: ['arOi', 'junta'], massinha: ['maOi', 'maFala'], dinossauro: ['diFala', 'diOi'],
};

/** Tamanho de cada um na cidade, na oficina e dentro de casa, e a altura em palmos. */
export const NA_CIDADE: Record<Tipo, number> = { robo: 0.375, urso: 0.388, palhaco: 0.312, soldado: 0.362, mecanico: 0.375, boneca: 0.338, carrinho: 0.388, articulado: 0.356, massinha: 0.388, dinossauro: 0.438 };
export const DE_PERTO: Record<Tipo, number> = { robo: 0.42, urso: 0.42, palhaco: 0.33, soldado: 0.42, mecanico: 0.42, boneca: 0.35, carrinho: 0.5, articulado: 0.4, massinha: 0.52, dinossauro: 0.44 };
export const ALTURA: Record<Tipo, number> = { robo: 2.25, urso: 2.05, palhaco: 2.75, soldado: 2.05, mecanico: 2.0, boneca: 2.75, carrinho: 1.25, articulado: 2.35, massinha: 1.55, dinossauro: 2.1 };
