// Onde fica cada coisa na caixa que está na tela: lotes, ruas, montes e o que a câmera precisa mostrar. Só números: nada aqui desenha.
// A tela mostra uma caixa por vez, e todas têm a mesma planta. Por isso, na cena, o número do lote basta: quem usa filtra antes pela caixa aberta.
import type { Endereco } from '../../regras/cidade';
import { BORDA, LOTES_DA_CAIXA } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import { limitar } from '../../nucleo/matematica';
import type { Enquadro } from '../palco';

export interface Ponto { x: number; z: number }
/** Meia largura, começo e fim em Z, altura das paredes, chão e espessura do papelão. */
export const CAIXA = { ...BORDA, alto: 0.36, chao: 0.05 } as const;
/** Quanto as construções crescem em relação ao molde: com seis lotes na tela, cabe casa maior. */
export const CASA_GRANDE = 1.3;

/** Lugares dentro do lote, com `x` medido para longe da rua. A casa fica no canto de fora; o quintal, do lado da rua. */
const NO_LOTE = {
  casa: { x: 0.36, z: -0.26 }, frente: { x: -0.36, z: 0.44 }, porta: { x: 0.3, z: 0.5 }, placa: { x: 0, z: -0.05 },
  /** O bicho, a churrasqueira e a malinha dos pets. */
  pet: { x: -0.6, z: 0.02 }, cria: { x: 0.02, z: 0.64 }, grelha: { x: -0.56, z: -0.5 }, cerca: { x: 0, z: 0 },
  /** A obra que dois vizinhos fizeram juntos, exposta por um dia. */
  obra: { x: -0.62, z: 0.34 },
} as const;
export type Canto = keyof typeof NO_LOTE;
/** `lado` diz para onde a rua não está: 1 direita, -1 esquerda. */
export interface Lote extends Ponto { lote: number; y: number; lado: 1 | -1 }
/** De quem está mais perto do jogador para o fundo. */
export const LOTES: readonly Lote[] = LOTES_DA_CAIXA.map(([x, z, lado], lote) => ({ lote, x, z, y: CAIXA.chao, lado }));
/** Metade do lote cercado, e a distância da rua até ele. */
export const LOTE = { meia: 1.0, tras: 0.82, frente: 0.78 } as const;
export const indice = (o: Endereco): number => o.lote;
export const noLote = (i: number, onde: Canto): Ponto => { const l = LOTES[i], o = NO_LOTE[onde]; return { x: l.x + l.lado * o.x, z: l.z + o.z }; };
/** Travessas entre as fileiras de lotes, e por onde se anda dos dois lados da pracinha. */
export const TRAVESSAS = [0.62, -1.33] as const, FAIXA = 0.38;
/** O posto de guarda, encostado no portão, e as duas sentinelas, uma de cada lado dele. */
export const POSTO_EM = { x: -0.8, z: 2.47 } as const;
export const SENTINELAS: readonly Ponto[] = [{ x: -0.53, z: 2.5 }, { x: 0.58, z: 2.5 }];
/** A prefeitura: uma pracinha no meio da primeira caixa, fora dos lotes. */
export const PRACA = { x: 0, z: -0.42, area: 'encomenda' as AreaId } as const;

// ---------- a rua da frente e o pátio da oficina, que fica depois dela ----------
/** Meio da rua que passa na frente da caixa, e meio das ruas dos lados. */
export const RUA = { z: 2.9, x: 3, meia: 0.33 } as const;
/** O pátio existe na frente da caixa que está na tela? Só a primeira tem. Quem passeia precisa saber: na frente das outras há outro bairro. */
export const frente = { patio: true };
/** O retângulo do pátio. */
export const PATIO = { x: BORDA.x, z0: 3.3, z1: 9.05 } as const;
/** Onde quem veio quebrado espera a vez. */
export const FILA: readonly Ponto[] = [{ x: 1.02, z: 4.25 }, { x: 1.62, z: 4.29 }, { x: 2.2, z: 4.25 }];
export const OFICINA_EM = { x: 1.6, y: 0.05, z: 3.87, tam: 1.22 };
/** O banco de quem já está consertado e quer casa. */
export const CALCADA_DE_ESPERA: readonly Ponto[] = [{ x: 0.98, z: 4.93 }, { x: 1.6, z: 4.95 }, { x: 2.22, z: 4.93 }];
export const MONTE_EM = { x: -1.62, z: 4.45, r: 0.8, alto: 0.68 };
/** A vaga do robô de corda, a lata em que ele mora, logo atrás, e por onde ele sai do pátio. */
export const VAGA = { x: 0.2, z: 4.9, giro: -1.35 }, LATA = { x: -0.24, z: 4.55, giro: -0.42, alto: 0.76 }, CALCADA = 5.31;

/** Onde a sucata cai: duas fileiras na grama da frente, perto do dedo. */
export const GRAMA: readonly Ponto[] = [...Array.from({ length: 7 }, (_, i) => ({ x: -2.16 + 0.72 * i, z: 5.72 + 0.05 * (i % 2) })), ...Array.from({ length: 7 }, (_, i) => ({ x: -1.84 + 0.64 * i, z: 6.24 - 0.05 * (i % 2) }))];
/** Esconderijos que só a torre vê: nos cantos do pátio, atrás da oficina e do monte. */
export const ESCONDERIJOS: readonly Ponto[] = [{ x: -2.4, z: 7.1 }, { x: 2.4, z: 7.1 }, { x: -0.8, z: 7.2 }, { x: 0.8, z: 7.2 }, { x: -2.4, z: 3.62 }, { x: 0.62, z: 3.6 }];
/** Os dois cantos de cada caixa em que a sucata cai quando a cidade cresce: no começo da travessa do fundo, onde nenhuma casa tapa e nenhuma porta abre. */
export const CANTOS: readonly Ponto[] = [{ x: -0.86, z: -1.36 }, { x: 0.86, z: -1.36 }];
export const lugarDoMontinho = (m: { lugar: number; oculto: boolean }): Ponto & { y: number } => { const l = m.oculto ? ESCONDERIJOS : GRAMA, p = l[m.lugar % l.length]; return { ...p, y: chaoEm(p) }; };

/** Onde cabe uma cena de rua: as travessas, os dois largos e a frente da caixa. */
export const PALCOS: readonly Ponto[] = [{ x: 0, z: 1.72 }, { x: 0, z: -2.2 }, ...TRAVESSAS.flatMap((z) => [{ x: -1.35, z: z + 0.06 }, { x: 1.35, z: z + 0.06 }]), { x: -0.2, z: 2.9 }];
/** Beira da rua, na frente de cada lote: é onde quem escreveu uma carta ou entrou em greve vem esperar. */
export const naRua = (i: number): Ponto => { const l = LOTES[i]; return { x: l.x - l.lado * 0.96, z: l.z + 0.62 }; };
/** A volta da passeata: desce por um lado da rua e sobe pelo outro. */
export const PASSEATA: readonly Ponto[] = [{ x: -0.5, z: 2.2 }, { x: 0.5, z: 2.2 }, { x: 0.5, z: -2.6 }, { x: -0.5, z: -2.6 }];
/** Lugares bons para passear: o pátio, a rua, o pé do monte e as esquinas. */
export const PASSEIOS: readonly Ponto[] = [{ x: -2.1, z: 5.4 }, { x: -1.2, z: 5.48 }, { x: -0.45, z: 5.4 }, { x: 0.6, z: 5.45 }, { x: 1.55, z: 5.42 }, { x: 2.4, z: 5.2 }, { x: -2.5, z: 3.6 }, { x: -0.3, z: 2.95 }, { x: 1.5, z: 2.9 }, { x: -1.9, z: 2.9 }, { x: -1.2, z: 0.66 }, { x: 1.2, z: -1.28 }, { x: 0.1, z: 2.1 }, { x: 0.05, z: -2.75 }];
/** Os que valem para a caixa que está na tela. */
export const passeios = (): readonly Ponto[] => (frente.patio ? PASSEIOS : PASSEIOS.filter((p) => p.z < 3.2));
/** Por onde se sai da cidade: a rua da frente até a esquina. */
export const ESQUINA: Ponto = { x: RUA.x, z: RUA.z };

// ---------- chão e caminhos ----------
export type Zona = 'fora' | 'caixa';
export const zona = (p: Ponto): Zona => (p.z > CAIXA.z1 + 0.04 || p.z < CAIXA.z0 - 0.02 || Math.abs(p.x) > CAIXA.x ? 'fora' : 'caixa');
export const chaoEm = (p: Ponto): number => (zona(p) === 'caixa' ? CAIXA.chao : p.z > PATIO.z0 && p.z < PATIO.z1 && Math.abs(p.x) < PATIO.x ? 0.05 : 0.012);
/** O caminho entre dois lugares, pelas ruas e sem passar por dentro da prefeitura. */
export function caminho(de: Ponto, para: Ponto): Ponto[] {
  const a = zona(de), b = zona(para), faixa = (p: Ponto) => (p.x < 0 ? -FAIXA : FAIXA), la = faixa(de), lb = faixa(para);
  if (a === 'fora' && b === 'fora') return [de, { x: (de.x + para.x) / 2, z: (de.z + para.z) / 2 + 0.06 }, para];
  // entra e sai pelo portão; quem vai ao pátio atravessa a rua na faixa
  if (a === 'fora') return [de, ...(de.z > PATIO.z0 ? [{ x: limitar(de.x, -0.5, 0.5), z: 3.5 }] : []), { x: lb, z: RUA.z }, { x: lb, z: para.z }, para];
  if (b === 'fora') return [de, { x: la, z: de.z }, { x: la, z: RUA.z }, ...(para.z > PATIO.z0 ? [{ x: limitar(para.x, -0.5, 0.5), z: 3.5 }] : []), para];
  if (la === lb) return [de, { x: la, z: de.z }, { x: lb, z: para.z }, para];
  const meio = (de.z + para.z) / 2, t = [...TRAVESSAS, 2.3].sort((p, q) => Math.abs(p - meio) - Math.abs(q - meio))[0];
  return [de, { x: la, z: de.z }, { x: la, z: t }, { x: lb, z: t }, { x: lb, z: para.z }, para];
}

// ---------- câmera ----------
/** A caixa inteira e a grama da frente, onde a sucata cai. Com `mapa`, quem manda é a câmera do jogador. */
export const vista = (): Enquadro => ({ ...vistaDoBairro(), mapa: true });
/** O mesmo lugar, com a câmera emprestada a uma cena. */
export const vistaDoBairro = (): Enquadro => ({
  x: 0, y: 0.1, z: 1.1, meiaLargura: 2.78, meiaAltura: 3.4, elevacao: 0.86, 
  cabe: { fundo: { y: 1.1, z: CAIXA.z0 }, beira: { y: 0, z: 6.45 } },
});
/** De perto, para falar de um lote só. */
export const vistaDoLote = (i: number): Enquadro => { const l = LOTES[i]; return { x: l.x, y: l.y + 0.36, z: l.z + 0.06, meiaLargura: 1.26, meiaAltura: 1.05, elevacao: 0.7, folga: 0.95 }; };
export const vistaDaPraca = (): Enquadro => ({ x: PRACA.x, y: 0.62, z: PRACA.z, meiaLargura: 1.05, meiaAltura: 0.95, elevacao: 0.5, folga: 0.95 });
/** Centro e meia largura do pedaço de quintal que ganha sombra: quanto menor, mais nítida. */
export const SOMBRA: readonly [x: number, z: number, meio: number] = [0, 1.2, 5.2];
