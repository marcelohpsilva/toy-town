// Todas as cenas de casa, por brinquedo e por humor. Um brinquedo novo entra aqui com as suas.
import type { Gesto } from '../../bonecos/gesto';
import type { Clima } from '../../regras/cidade';
import type { Tipo } from '../../regras/conteudo';
import type { Ensaio } from './ensaio';
import { ARTICULADO, BONECA, CARRINHO, DINOSSAURO, MASSINHA, MECANICO, SOLDADO } from './os-sete';
import { PALHACO, ROBO, URSO } from './robo-urso-palhaco';

/** Uma cena que repete a cada `dura` segundos. `i` diz quem está sendo movido: 0 é o dono da casa, 1 em diante são os convidados. */
export interface CenaDeCasa { dura: number; faz: (e: Ensaio, g: Gesto, i: number) => void }
/** O que cada um faz em casa. `normal` tem mais de uma, para a segunda visita não ser igual à primeira. */
export interface Atuacao { festa: CenaDeCasa; normal: readonly CenaDeCasa[]; quebra: CenaDeCasa; greve: CenaDeCasa; segredo: CenaDeCasa }
export const ATUACOES: Record<Tipo, Atuacao> = { robo: ROBO, urso: URSO, palhaco: PALHACO, soldado: SOLDADO, mecanico: MECANICO, boneca: BONECA, carrinho: CARRINHO, articulado: ARTICULADO, massinha: MASSINHA, dinossauro: DINOSSAURO };
export const cenaDe = (t: Tipo, clima: Clima | 'segredo', vez = 0): CenaDeCasa => { const a = ATUACOES[t]; return clima === 'normal' ? a.normal[vez % a.normal.length] : a[clima]; };
