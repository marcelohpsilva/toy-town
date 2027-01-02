// Catálogo de sons: nome para mostrar, de quem é, volume e quantas variações existem.
import { aparar, nivelar, type Onda } from './dsp';
import * as E from './efeitos';
import { FITA, planejarFala, velocidadeDaFita, type FalaDoRobo, type FalaDoUrso, type TipoFala } from './fala';
import { musica } from './musica';
import * as X from './caixas';
import * as C from './cidade';
import * as O from './construcoes';
import * as K from './consertos';
import * as T from './coro';
import * as L from './robo';
import type { FalaNova } from './turma';
import * as U from './urso';
import * as W from './vizinhanca';
import { TIMBRES, biparCom, falarCom, naFita, type Timbre } from './voz';

export type Canal = 'efeitos' | 'vozes' | 'musica';
export type Dono = 'Palhaço de mola' | 'Robô de lata' | 'Urso de pelúcia' | 'Soldado' | 'Mecânico' | 'Boneca' | 'Carrinho' | 'Articulado' | 'Massinha' | 'Dinossauro' | 'Snow' | 'Consertos' | 'Vizinhança' | 'Pets' | 'Quartel' | 'Prefeitura' | 'Cidade' | 'Todo mundo' | 'Quintal';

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

const bipe = (nome: string, fala: FalaDoRobo, volume: number, variacoes = 5): Receita => ({ nome, dono: R, canal: 'vozes', volume, variacoes, fala, faz: (s) => biparCom(planejarFala(fala, s), s) });

const urro = (nome: string, fala: FalaDoUrso, volume: number, variacoes = 5): Receita => ({ nome, dono: Z, canal: 'vozes', volume, variacoes, fala, faz: (s) => U.falarUrso(planejarFala(fala, s), s) });

const turma = (nome: string, fala: FalaNova, dono: Dono, T: Timbre, volume: number, variacoes = 5): Receita => ({ nome, dono, canal: 'vozes', volume, variacoes, fala, faz: (s) => falarCom(planejarFala(fala, s), T, s) });
const J: Dono = 'Vizinhança';

const P: Dono = 'Palhaço de mola', R: Dono = 'Robô de lata', Z: Dono = 'Urso de pelúcia', B: Dono = 'Snow', Q: Dono = 'Quintal', N: Dono = 'Consertos', V: Dono = 'Cidade', G: Dono = 'Todo mundo';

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
  bronca: voz('Bronca no vidro', 'bronca', -15.5),
  nanao: voz('Nã, nã, nã, não!', 'nanao', -15),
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
  // robô
  bipOi: bipe('Bi-pó-bi! (oi)', 'bipOi', -18),
  bipDuvida: bipe('Bip?', 'bipDuvida', -18),
  bipSusto: bipe('Bipe de susto', 'bipSusto', -17),
  bipDesculpa: bipe('Mil desculpas', 'bipDesculpa', -17.5),
  bipMomento: bipe('Um momentinho', 'bipMomento', -18),
  bipReclama: bipe('Contando as queixas', 'bipReclama', -16.5),
  bipBravo: bipe('Bipe bravo', 'bipBravo', -16),
  bipSuspiro: bipe('Bipe de desânimo', 'bipSuspiro', -18.5),
  bipContente: bipe('Bipe satisfeito', 'bipContente', -17),
  bipDerrete: { ...bipe('A voz derrete', 'bipDerrete', -16), faz: (s) => naFita(biparCom(planejarFala('bipDiscurso', s), s), velocidadeDaFita, FITA.ate + 0.15) },
  bipRapido: bipe('Pilha demais', 'bipRapido', -16.5),
  lata: efeito(R, 'Toque na lata', -18, 6, L.lataToque),
  passoLata: efeito(R, 'Passo de lata', -21, 8, L.passoLata, { baixo: true }),
  servo: efeito(R, 'Motorzinho', -25, 6, L.servo, { baixo: true }),
  trava: efeito(R, 'Emperrou', -16, 5, L.trava),
  costas: efeito(R, 'Costas estalando', -18, 5, L.costas),
  antena: efeito(R, 'Antena', -20, 5, L.antena),
  botao: efeito(R, 'Botão da orelha', -24, 6, L.botao, { baixo: true }),
  portinha: efeito(R, 'Porta das pilhas', -20, 5, L.portinha),
  garra: efeito(R, 'Garra', -22, 6, L.garra, { baixo: true }),
  chiadoDeRadio: efeito(R, 'Procurando estação', -21, 5, L.chiadoDeRadio),
  radinho: efeito(R, 'Música da antena', -18, 5, L.radinho),
  testada: efeito(R, 'Testada no bloco', -14.5, 5, L.testada),
  giroDeLata: efeito(R, 'Girando no lugar', -18, 5, L.giroDeLata),
  carimbada: efeito(R, 'Carimbada', -18, 8, L.carimbada, { baixo: true }),
  desgruda: efeito(R, 'Carimbo desgrudando', -17, 5, L.desgruda),
  vapor: efeito(R, 'Vapor pela orelha', -19, 6, L.vapor),
  chaleira: efeito(R, 'Chaleira', -16.5, 5, L.chaleira),
  tampaVoa: efeito(R, 'Tampa voando', -13.5, 5, L.tampaVoa),
  tampaRoda: efeito(R, 'Tampa rodando', -19, 5, L.tampaRoda),
  pumDeLata: efeito(R, 'Pum de lata', -15, 6, (s) => L.pumDeLata(s, s === 6), { raro: 9 }),
  pilhaRola: efeito(R, 'Rolando as pilhas', -20, 5, L.pilhaRola),
  liga: efeito(R, 'Pilha de volta', -16, 5, L.liga),
  apaga: efeito(R, 'Apagou', -18, 5, L.apaga),
  pilhaPula: efeito(R, 'Pilha fugindo', -18, 5, L.pilhaPula),
  tomboDeLata: efeito(R, 'BLÉM! (tombo)', -12.5, 5, L.tomboDeLata),
  bipFraco: efeito(R, 'Último bipe', -23, 5, L.bipFraco),
  impressora: efeito(R, 'Impressora', -20, 8, L.impressora),
  rasga: efeito(R, 'Rasgando papel', -18, 5, L.rasga),
  tapaNoVidro: efeito(R, 'Multa no vidro', -14, 5, L.tapaNoVidro),
  // urso
  ronco: efeito(Z, 'Ronco com apito', -17, 8, U.ronco),
  urOi: urro('Oi, devagar', 'urOi', -17.5),
  urHum: urro('Hmm?', 'urHum', -19),
  urAcordou: urro('Hã?! (acordou)', 'urAcordou', -16),
  urBocejo: urro('Bocejo', 'urBocejo', -15.5),
  urQueixa: urro('Tentando reclamar', 'urQueixa', -16.5),
  urTudoBem: urro('Tudo bem', 'urTudoBem', -18.5),
  urAh: urro('Ah… ah…', 'urAh', -17),
  urNhom: urro('Nhom', 'urNhom', -18.5),
  urContente: urro('Abraço', 'urContente', -17),
  urUe: urro('Ué? sonolento', 'urUe', -17.5),
  urForca: urro('Fazendo força', 'urForca', -17),
  urSonho: urro('Falando dormindo', 'urSonho', -20.5),
  urRisada: urro('Cócegas', 'urRisada', -16.5),
  tchum: efeito(Z, 'TCHUM!', -12, 5, U.tchum),
  fumf: efeito(Z, 'Fumf! (tombo de pano)', -15.5, 6, U.fumf),
  passoFofo: efeito(Z, 'Passo fofo', -24, 8, U.passoFofo, { baixo: true }),
  tapinha: efeito(Z, 'Tapinha de pata', -20, 6, U.tapinha, { baixo: true }),
  fuic: efeito(Z, 'Apito da barriga', -16.5, 6, U.fuic),
  rosna: efeito(Z, 'Rosnado de inclinar', -18, 5, U.rosna),
  chocalho: efeito(Z, 'Chocalho de dentro', -20, 5, U.chocalho),
  esticaPano: efeito(Z, 'Puxando a touca', -21, 5, U.esticaPano),
  cocaPano: efeito(Z, 'Coçando a barriga', -23, 5, U.cocaPano),
  fup: efeito(Z, 'Engoliu o pompom', -15.5, 5, U.fup),
  plop: efeito(Z, 'Desengasgou', -15.5, 5, U.plop),
  ploc: efeito(Z, 'Bolha estourando', -18, 6, U.ploc),
  varrida: efeito(Z, 'Varrendo', -21, 6, U.varrida),
  folhasVoam: efeito(Z, 'Folhas voando', -17, 5, U.folhasVoam),
  vassouraCai: efeito(Z, 'Vassoura caindo', -17, 5, U.vassouraCai),
  abracaVidro: efeito(Z, 'Abraço no vidro', -14.5, 5, U.abracaVidro),
  escorrega: efeito(Z, 'Focinho no vidro', -18.5, 5, U.escorrega),
  // Snow
  latido: efeito(B, 'Latido de apertar', -15, 6, E.latido),
  aperto: efeito(B, 'Fic! (toque nela)', -17, 6, E.aperto),
  ganido: efeito(B, 'Hm? de cachorro', -22, 5, E.ganido),
  arfar: efeito(B, 'Língua de fora', -31, 5, E.arfar, { baixo: true }),
  patinha: efeito(B, 'Passinhos', -26, 8, E.patinha, { baixo: true }),
  esforco: efeito(B, 'Fazendo força', -23, 5, E.esforco),
  ploft: efeito(B, 'Ploft', -15, 6, (s) => E.ploft(s, s === 6), { raro: 9 }),
  chuteDeGrama: efeito(B, 'Chutando grama', -24, 5, E.chuteDeGrama, { baixo: true }),
  farejar: efeito(B, 'Farejando', -25, 5, E.farejar),
  bufo: efeito(B, 'Pff! (desdém)', -20, 5, E.bufo),
  torrao: efeito(B, 'Grama no vidro', -16, 6, E.torrao),
  petiscoCai: efeito(B, 'Petisco caindo', -20, 5, E.petiscoCai),
  nhac: efeito(B, 'Nhac!', -16, 5, E.nhac),
  croc: efeito(B, 'Croc', -20, 7, E.croc),
  glup: efeito(B, 'Glup', -19, 5, E.glup),
  freada: efeito(B, 'Freada', -20, 5, E.freada),
  patina: efeito(B, 'Patinando no lugar', -20, 5, E.patina),
  disparada: efeito(B, 'Disparada', -19, 5, E.disparada),
  // consertos
  encaixa: efeito(N, 'Peça encaixando', -16, 6, K.encaixa),
  salta: efeito(N, 'Peça saltando fora', -16, 6, K.salta),
  rosca: efeito(N, 'Parafuso girando', -21, 8, K.rosca, { baixo: true }),
  apertou: efeito(N, 'Aperto certo', -16, 5, K.apertou),
  fura: efeito(N, 'Agulha no pano', -19, 7, K.fura),
  linha: efeito(N, 'Linha correndo', -22, 6, K.linha),
  no: efeito(N, 'Nó', -18, 5, K.no),
  descostura: efeito(N, 'Pontos arrebentando', -16, 5, K.descostura),
  consertou: efeito(N, 'Consertou!', -15, 5, K.consertou),
  esponja: efeito(N, 'Esponja molhada', -21, 7, C.esponja, { baixo: true }),
  sacode: efeito(N, 'Sacudindo a água', -18, 5, C.sacode),
  martelo: efeito(N, 'Martelinho de borracha', -15.5, 7, C.martelo),
  galo: efeito(N, 'Amassado mudando de lugar', -16, 6, C.galo),
  pincel: efeito(N, 'Pincelada', -20, 6, C.pincel, { baixo: true }),
  pote: efeito(N, 'Pincel no pote', -18, 6, C.pote),
  chaveGrande: efeito(N, 'Chave do Trambolho', -20, 8, C.chaveGrande, { baixo: true }),
  cordaCheia: efeito(N, 'Corda no fim', -16.5, 5, C.cordaCheia),
  // cidade
  cavar: efeito(V, 'Revirando a sucata', -18.5, 7, C.cavar),
  achado: efeito(V, 'Achou!', -18, 5, C.achado),
  caixaCai: efeito(V, 'A caixa cai no quintal', -12.5, 5, C.caixaCai),
  casaPapelao: efeito(V, 'Montando a casa de papelão', -16, 5, C.casaPapelao),
  casaCarretel: efeito(V, 'Montando a casa de carretel', -16, 5, C.casaCarretel),
  compra: efeito(V, 'Pagando com bolinhas', -17.5, 5, C.compra),
  mudanca: efeito(V, 'Chegou de mudança', -16.5, 5, C.mudanca),
  portaTrancada: efeito(V, 'Porta trancada', -17, 5, C.portaTrancada),
  semBolinhas: efeito(V, 'Cofrinho vazio', -18, 5, C.semBolinhas),
  giz: efeito(V, 'Giz no papelão', -21, 6, C.giz),
  pecinha: efeito(V, 'Uma peça de sucata', -25, 12, O.pecinha, { baixo: true }),
  montinho: efeito(V, 'Catando sucata na grama', -18.5, 8, O.montinho),
  obraBarraco: efeito(V, 'Montando o barraco', -15.5, 5, O.obraBarraco),
  obraMineradora: efeito(V, 'Montando a mineradora', -15.5, 5, O.obraMineradora),
  obraTorre: efeito(V, 'Montando a torre de vigia', -15.5, 5, O.obraTorre),
  obraQuartel: efeito(V, 'Montando o quartel', -15, 5, O.obraQuartel),
  broca: efeito(V, 'A mineradora cava', -22, 7, O.broca, { baixo: true }),
  avista: efeito(V, 'O vigia viu sucata', -19, 5, O.avista),
  corneta: efeito(V, 'Corneta dos soldados', -18, 6, O.corneta),
  marcha: efeito(V, 'Soldados de tampinha', -20, 6, O.marcha, { baixo: true }),
  abaCai: efeito(V, 'A parede da caixa cai', -13, 5, O.abaCai),
  portaoAbre: efeito(V, 'O portão da varanda cai', -13, 5, O.portaoAbre),
  quebrou: efeito(V, 'Construção em pedaços', -15, 6, O.quebrou),
  martelada: efeito(V, 'Martelo no prego', -16.5, 7, O.martelada),
  nivel: efeito(V, 'Subiu de nível', -16.5, 5, O.nivel),
  reforma: efeito(V, 'Barraco vira casa', -16, 5, O.reforma),
  // a turma nova
  soOi: turma('Sentido!', 'soOi', 'Soldado', TIMBRES.soldado, -17.5),
  soFala: turma('Relatório', 'soFala', 'Soldado', TIMBRES.soldado, -18),
  soFeliz: turma('Vitória!', 'soFeliz', 'Soldado', TIMBRES.soldado, -17),
  soBravo: turma('Inimigo à vista', 'soBravo', 'Soldado', TIMBRES.soldado, -16),
  soSusto: turma('Emboscada!', 'soSusto', 'Soldado', TIMBRES.soldado, -16),
  soTriste: turma('Baixa em combate', 'soTriste', 'Soldado', TIMBRES.soldado, -18),
  meOi: turma('Opa, bão?', 'meOi', 'Mecânico', TIMBRES.mecanico, -17.5),
  meFala: turma('Dando orçamento', 'meFala', 'Mecânico', TIMBRES.mecanico, -18),
  meFeliz: turma('Ficou lindo', 'meFeliz', 'Mecânico', TIMBRES.mecanico, -17),
  meBravo: turma('Resmungando', 'meBravo', 'Mecânico', TIMBRES.mecanico, -16),
  meSusto: turma('Eita!', 'meSusto', 'Mecânico', TIMBRES.mecanico, -16),
  meTriste: turma('Isso aí vai longe', 'meTriste', 'Mecânico', TIMBRES.mecanico, -18),
  boOi: turma('Queridaaa', 'boOi', 'Boneca', TIMBRES.boneca, -17.5),
  boFala: turma('Contando de si', 'boFala', 'Boneca', TIMBRES.boneca, -18),
  boFeliz: turma('Risada de festa', 'boFeliz', 'Boneca', TIMBRES.boneca, -17),
  boBravo: turma('Que ab-sur-do!', 'boBravo', 'Boneca', TIMBRES.boneca, -16),
  boSusto: turma('Gritinho', 'boSusto', 'Boneca', TIMBRES.boneca, -16),
  boTriste: turma('Drama', 'boTriste', 'Boneca', TIMBRES.boneca, -18),
  caOi: turma('Vrum, oi!', 'caOi', 'Carrinho', TIMBRES.carrinho, -17.5),
  caFala: turma('Narrando a corrida', 'caFala', 'Carrinho', TIMBRES.carrinho, -18),
  caFeliz: turma('Vitóóória', 'caFeliz', 'Carrinho', TIMBRES.carrinho, -17),
  caBravo: turma('Acelerando de raiva', 'caBravo', 'Carrinho', TIMBRES.carrinho, -16),
  caSusto: turma('Freeeeia!', 'caSusto', 'Carrinho', TIMBRES.carrinho, -16),
  caTriste: turma('Sem combustível', 'caTriste', 'Carrinho', TIMBRES.carrinho, -18),
  arOi: turma('Bom dia, ensaiado', 'arOi', 'Articulado', TIMBRES.articulado, -17.5),
  arFala: turma('Discurso heroico', 'arFala', 'Articulado', TIMBRES.articulado, -18),
  arFeliz: turma('Ha. Ha. Ha.', 'arFeliz', 'Articulado', TIMBRES.articulado, -17),
  arBravo: turma('Nããão!', 'arBravo', 'Articulado', TIMBRES.articulado, -16),
  arSusto: turma('Voz de susto', 'arSusto', 'Articulado', TIMBRES.articulado, -16),
  arTriste: turma('Ó, destino', 'arTriste', 'Articulado', TIMBRES.articulado, -18),
  maOi: turma('Blub, oi', 'maOi', 'Massinha', TIMBRES.massinha, -17.5),
  maFala: turma('Blub, blub', 'maFala', 'Massinha', TIMBRES.massinha, -18),
  maFeliz: turma('Borbulhando', 'maFeliz', 'Massinha', TIMBRES.massinha, -17),
  maBravo: turma('Bolha brava', 'maBravo', 'Massinha', TIMBRES.massinha, -16),
  maSusto: turma('Buiii!', 'maSusto', 'Massinha', TIMBRES.massinha, -16),
  maTriste: turma('Murchou', 'maTriste', 'Massinha', TIMBRES.massinha, -18),
  diOi: turma('Oi, desculpa', 'diOi', 'Dinossauro', TIMBRES.dinossauro, -17.5),
  diFala: turma('Falando baixinho', 'diFala', 'Dinossauro', TIMBRES.dinossauro, -18),
  diFeliz: turma('Risada com fininho', 'diFeliz', 'Dinossauro', TIMBRES.dinossauro, -17),
  diBravo: turma('Rugido, quase', 'diBravo', 'Dinossauro', TIMBRES.dinossauro, -16),
  diSusto: turma('Iiih!', 'diSusto', 'Dinossauro', TIMBRES.dinossauro, -16),
  diTriste: turma('Que tristeza grande', 'diTriste', 'Dinossauro', TIMBRES.dinossauro, -18),
  // vizinhança
  bloco: efeito(J, 'Clique de bloco', -17, 8, W.bloco),
  blocosCaem: efeito(J, 'Torre de blocos caindo', -15, 5, W.blocosCaem),
  assobio: efeito(J, 'Assobio do mecânico', -19, 5, W.assobio),
  tcharam: efeito(J, 'Tcharam!', -16, 5, W.tcharam),
  poeirada: efeito(J, 'Poeira e batidas', -17, 5, W.poeirada),
  travesseiro: efeito(J, 'Travesseirada', -16.5, 6, W.travesseiro),
  torta: efeito(J, 'Torta na parede', -15.5, 6, W.torta),
  splotch: efeito(J, 'Splotch', -15, 5, W.splotch),
  estica: efeito(J, 'Massa crescendo', -20, 5, W.estica),
  vrum: efeito(J, 'Vrum', -17, 5, W.vrum),
  capota: efeito(J, 'Capotou', -14.5, 5, W.capota),
  patinho: efeito(J, 'Quá!', -15.5, 5, W.patinho),
  rugido: efeito(J, 'Rugido terrível', -14, 5, W.rugido),
  galinha: efeito(J, 'Galinha de borracha', -15, 5, W.galinha),
  espirro: efeito(J, 'A-a-atchim gigante', -14, 5, W.espirro),
  junta: efeito(J, 'Junta estalando', -20, 6, W.junta),
  flash: efeito(J, 'Fotografia', -20, 5, W.flash),
  palmas: efeito(J, 'Um só aplaudindo', -19, 5, W.palmas),
  plateia: efeito(J, 'Aplausos', -18.5, 5, W.plateia),
  confete: efeito(J, 'Confete', -18, 5, W.confete),
  pinga: efeito(J, 'Goteira', -23, 6, W.pinga, { baixo: true }),
  valsaTriste: efeito(J, 'Valsa triste', -18, 5, W.valsaTriste),
  festinha: efeito(J, 'Festa na vizinhança', -20, 5, W.festinha),
  briga: efeito(J, 'Nuvem de briga', -15, 5, W.briga),
  envelope: efeito(J, 'Chegou carta', -18, 5, W.envelope),
  abreCarta: efeito(J, 'Abrindo a carta', -21, 5, W.abreCarta),
  portaAbre: efeito(J, 'Entrando na casa', -18.5, 5, W.portaAbre),
  torradeira: efeito(J, 'Plim da torradeira', -17, 5, W.torradeira),
  cartao: efeito(J, 'Plaquinha fincada', -18, 6, W.cartao),
  tique: efeito(J, 'Mexendo no imposto', -24, 8, W.tique, { baixo: true }),
  vento: efeito(J, 'Coisa voando', -20, 6, W.vento, { baixo: true }),
  buraco: efeito(J, 'Caiu no buraco', -17, 5, W.buraco),
  // todo mundo junto
  hunfGeral: efeito(G, 'HUMPF! de quarenta', -13.5, 5, T.hunfGeral, { canal: 'vozes' }),
  pisadaGeral: efeito(G, 'Pisada geral', -13.5, 5, T.pisadaGeral),
  olaDeTodos: efeito(G, 'Ôôô da onda', -16, 5, T.olaDeTodos, { canal: 'vozes' }),
  prendeAr: efeito(G, 'Todos prendendo o ar', -21, 5, T.prendeAr),
  cabecas: efeito(G, 'Cabeças virando', -20, 5, T.cabecas),
  piscadaGeral: efeito(G, 'Piscada geral', -23, 5, T.piscadaGeral),
  deCostas: efeito(G, 'Todos viram de costas', -19, 5, T.deCostas),
  // quintal
  panico: { ...voz('Robozinhos em pânico', 'panico', -22, 6), dono: Q, faz: (s) => falarCom(planejarFala('panico', s), TIMBRES.robozinho, s) },
  musica: { nome: 'Bandinha de brinquedo', dono: Q, canal: 'musica', volume: -27, variacoes: 1, faz: () => musica() },
  toco: efeito(Q, 'Bloco de madeira', -18, 6, L.toco),
  vidroToc: efeito(Q, 'Toc no vidro', -16, 6, L.vidroToc),
  esfrega: efeito(Q, 'Limpando o vidro', -21, 5, L.esfrega),
  papelao: efeito(Q, 'Batida no papelão', -18, 6, L.papelao),
  abaAbre: efeito(Q, 'Porta de papelão', -19, 5, L.abaAbre),
  papelCai: efeito(Q, 'Papel caindo', -23, 5, L.papelCai),
  tontura: efeito(Q, 'Tontura', -18, 5, L.tontura),
  surge: efeito(Q, 'Coisa aparecendo', -24, 5, L.surge, { baixo: true }),
  clique: efeito(Q, 'Botão', -27, 5, E.clique, { oculto: true, baixo: true }),
  // rodada 3
  caozinho: efeito('Pets', 'Au! do cachorro', -17, 5, X.caozinho),
  miau: efeito('Pets', 'Miau', -18, 5, X.miau),
  formiguinha: efeito('Pets', 'Seis patas', -28, 5, X.formiguinha, { baixo: true }),
  enxurrada: efeito('Pets', 'O pato vazou', -18, 5, X.enxurrada),
  arrasta: efeito('Pets', 'Sofá em mudança', -19, 5, X.arrasta),
  escudoLiga: efeito('Quartel', 'Escudo ligado', -16.5, 5, X.escudoLiga),
  escudoRacha: efeito('Quartel', 'Escudo acabou', -17, 5, X.escudoRacha),
  bolhaEstoura: efeito('Quartel', 'Bolha de sabão', -20, 5, X.bolhaEstoura),
  bexigada: efeito('Quartel', 'Bexiga d’água', -16.5, 5, X.bexigada),
  foguete: efeito('Quartel', 'Míssil de espuma', -16.5, 5, X.foguete),
  alarmada: efeito('Quartel', 'Alarme de latinhas', -17, 5, X.alarmada),
  ordem: efeito('Prefeitura', 'Martelo da prefeitura', -18, 5, X.ordem),
  fanfarra: efeito('Prefeitura', 'Fanfarra de posse', -16.5, 5, X.fanfarra),
  apito: efeito('Prefeitura', 'Apito dos soldados', -20, 5, X.apitinho),
  quac: efeito('Prefeitura', 'Patinho de borracha', -23, 6, X.quac),
  apitaco: efeito('Prefeitura', 'Passeata', -18, 5, X.apitaco),
  tocToc: efeito(V, 'Alguém na porta', -19, 5, X.tocToc),
  portaBate: efeito(V, 'Porta batida', -15.5, 5, X.portaBate),
  violininho: efeito(V, 'Violino de despedida', -19, 5, X.violininho),
  bercinho: efeito(V, 'Encomenda com furos', -18, 5, X.bercinho),
  moeda: efeito(V, 'Moeda', -22, 5, X.moeda),
  alavanca: efeito(V, 'Alavanca do forno', -17.5, 5, X.alavanca),
  chiaDeGrelha: efeito(V, 'Churrasquinho', -22, 5, X.chiaDeGrelha),
  caixaNova: efeito(V, 'Caixa nova', -14.5, 5, X.caixaNova),
  obraLata: efeito(V, 'Casa de lata', -16, 5, X.obraLata),
  obraBlocos: efeito(V, 'Casa de blocos', -16.5, 5, X.obraBlocos),
  obraConsole: efeito(V, 'Casa de videogame', -17, 5, X.obraConsole),
  pausaDaFita: efeito(V, 'Pausa', -21, 5, X.pausaDaFita),
  voltaDaFita: efeito(V, 'Continuar', -21, 5, X.voltaDaFita),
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
