// Onde fica cada coisa na caixa que está na tela: lotes, ruas, montes e o que a câmera precisa mostrar. Só números: nada aqui desenha.
// A tela mostra uma caixa por vez, e todas têm a mesma planta. Por isso, na cena, o número do lote basta: quem usa filtra antes pela caixa aberta.
import type { Endereco } from '../../regras/cidade';
import { BORDA, LOTES_DA_CAIXA } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import type { Enquadro } from '../palco';

export interface Ponto { x: number; z: number }
/** Meia largura, começo e fim em Z, altura das paredes, chão e espessura do papelão. */
export const CAIXA = { ...BORDA, alto: 0.62, chao: 0.05 } as const;
/** Quanto as construções crescem em relação ao molde: com seis lotes na tela, cabe casa maior. */
export const CASA_GRANDE = 1.3;

/** Lugares dentro do lote, com `x` medido para longe da rua. A casa fica no canto de fora; o quintal, do lado da rua. */
const NO_LOTE = {
  casa: { x: 0.36, z: -0.26 }, frente: { x: -0.36, z: 0.44 }, porta: { x: 0.3, z: 0.5 }, placa: { x: 0, z: -0.05 },
  /** O bicho, a churrasqueira e a malinha dos pets. */
  pet: { x: -0.6, z: 0.02 }, cria: { x: 0.02, z: 0.64 }, grelha: { x: -0.56, z: -0.5 }, cerca: { x: 0, z: 0 },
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
/** A prefeitura: uma pracinha no meio da primeira caixa, fora dos lotes. */
export const PRACA = { x: 0, z: -0.42, area: 'encomenda' as AreaId } as const;

// ---------- a calçada da oficina: fica na frente da caixa que estiver aberta ----------
/** Onde quem veio quebrado espera a vez. */
export const FILA: readonly Ponto[] = [{ x: 1.02, z: 3.3 }, { x: 1.62, z: 3.34 }, { x: 2.2, z: 3.3 }];
export const OFICINA_EM = { x: 1.6, y: 0.05, z: 2.92, tam: 1.22 };
/** O banco de quem já está consertado e quer casa. */
export const CALCADA_DE_ESPERA: readonly Ponto[] = [{ x: 0.98, z: 3.98 }, { x: 1.6, z: 4.0 }, { x: 2.22, z: 3.98 }];
export const RAMPA = { z: 3.45 };
export const MONTE_EM = { x: -1.62, z: 3.5, r: 0.8, alto: 0.68 };
/** A vaga do robô de corda, a lata em que ele mora, logo atrás, e a calçada por onde passam ele e a Snow. */
export const VAGA = { x: 0.2, z: 3.95, giro: -1.35 }, LATA = { x: -0.24, z: 3.6, giro: -0.42, alto: 0.76 }, CALCADA = 4.36;

/** Onde a sucata cai: duas fileiras na grama da frente, perto do dedo. */
export const GRAMA: readonly Ponto[] = [...Array.from({ length: 7 }, (_, i) => ({ x: -2.16 + 0.72 * i, z: 4.92 + 0.05 * (i % 2) })), ...Array.from({ length: 7 }, (_, i) => ({ x: -1.84 + 0.64 * i, z: 5.46 - 0.05 * (i % 2) }))];
/** Esconderijos que só a torre vê: atrás da caixa e nos cantos da frente. */
export const ESCONDERIJOS: readonly Ponto[] = [{ x: -2.2, z: -3.8 }, { x: 2.2, z: -3.8 }, { x: -0.75, z: -3.85 }, { x: 0.75, z: -3.85 }, { x: -2.5, z: 2.86 }, { x: 2.52, z: 2.9 }];
export const lugarDoMontinho = (m: { lugar: number; oculto: boolean }): Ponto & { y: number } => { const l = m.oculto ? ESCONDERIJOS : GRAMA, p = l[m.lugar % l.length]; return { ...p, y: chaoEm(p) }; };

/** Onde cabe uma cena de rua: as travessas, os dois largos e a frente da caixa. */
export const PALCOS: readonly Ponto[] = [{ x: 0, z: 1.72 }, { x: 0, z: -2.2 }, ...TRAVESSAS.flatMap((z) => [{ x: -1.35, z: z + 0.06 }, { x: 1.35, z: z + 0.06 }]), { x: -0.2, z: 2.86 }];
/** Beira da rua, na frente de cada lote: é onde quem escreveu uma carta ou entrou em greve vem esperar. */
export const naRua = (i: number): Ponto => { const l = LOTES[i]; return { x: l.x - l.lado * 0.96, z: l.z + 0.62 }; };
/** A volta da passeata: desce por um lado da rua e sobe pelo outro. */
export const PASSEATA: readonly Ponto[] = [{ x: -0.5, z: 2.2 }, { x: 0.5, z: 2.2 }, { x: 0.5, z: -2.6 }, { x: -0.5, z: -2.6 }];
/** Lugares bons para passear: o jardim da frente, a calçada, o pé do monte e as esquinas. */
export const PASSEIOS: readonly Ponto[] = [{ x: -2.1, z: 4.5 }, { x: -1.2, z: 4.62 }, { x: -0.45, z: 4.5 }, { x: 0.6, z: 4.6 }, { x: 1.55, z: 4.55 }, { x: 2.4, z: 4.3 }, { x: -2.55, z: 3.5 }, { x: -0.3, z: 3.05 }, { x: -1.2, z: 0.66 }, { x: 1.2, z: -1.28 }, { x: 0.1, z: 2.1 }, { x: 0.05, z: -2.75 }];

// ---------- chão e caminhos ----------
export type Zona = 'fora' | 'caixa';
export const zona = (p: Ponto): Zona => (p.z > CAIXA.z1 + 0.04 || p.z < CAIXA.z0 - 0.02 || Math.abs(p.x) > CAIXA.x ? 'fora' : 'caixa');
export const chaoEm = (p: Ponto): number => (zona(p) === 'caixa' ? CAIXA.chao : p.z > RAMPA.z + 0.02 || p.z < CAIXA.z0 || Math.abs(p.x) > CAIXA.x ? 0.012 : 0.05);
/** O caminho entre dois lugares, pelas ruas e sem passar por dentro da prefeitura. */
export function caminho(de: Ponto, para: Ponto): Ponto[] {
  const a = zona(de), b = zona(para), faixa = (p: Ponto) => (p.x < 0 ? -FAIXA : FAIXA), la = faixa(de), lb = faixa(para);
  if (a === 'fora' && b === 'fora') return [de, { x: (de.x + para.x) / 2, z: Math.min(de.z, para.z) + 0.06 }, para];
  if (a === 'fora') return [de, { x: de.x, z: 3.42 }, { x: lb, z: 3.0 }, { x: lb, z: para.z }, para];
  if (b === 'fora') return [de, { x: la, z: de.z }, { x: la, z: 3.0 }, { x: para.x, z: 3.42 }, para];
  if (la === lb) return [de, { x: la, z: de.z }, { x: lb, z: para.z }, para];
  const meio = (de.z + para.z) / 2, t = [...TRAVESSAS, 2.3].sort((p, q) => Math.abs(p - meio) - Math.abs(q - meio))[0];
  return [de, { x: la, z: de.z }, { x: la, z: t }, { x: lb, z: t }, { x: lb, z: para.z }, para];
}

// ---------- câmera ----------
/** A caixa inteira e a grama da frente, onde a sucata cai. Com `mapa`, quem manda é a câmera do jogador. */
export const vista = (): Enquadro => ({ ...vistaDoBairro(), mapa: true });
/** O mesmo lugar, com a câmera emprestada a uma cena. */
export const vistaDoBairro = (): Enquadro => ({
  x: 0, y: 0.1, z: 0.9, meiaLargura: 2.78, meiaAltura: 3.4, elevacao: 0.86, 
  cabe: { fundo: { y: 1.1, z: CAIXA.z0 }, beira: { y: 0, z: 5.7 } },
});
/** De perto, para falar de um lote só. */
export const vistaDoLote = (i: number): Enquadro => { const l = LOTES[i]; return { x: l.x, y: l.y + 0.36, z: l.z + 0.06, meiaLargura: 1.26, meiaAltura: 1.05, elevacao: 0.7, folga: 0.95 }; };
export const vistaDaPraca = (): Enquadro => ({ x: PRACA.x, y: 0.62, z: PRACA.z, meiaLargura: 1.05, meiaAltura: 0.95, elevacao: 0.5, folga: 0.95 });
/** Centro e meia largura do pedaço de quintal que ganha sombra: quanto menor, mais nítida. */
export const SOMBRA: readonly [x: number, z: number, meio: number] = [0, 0.95, 4.9];
/** Onde a grama não pode nascer: na caixa, na frente dela, embaixo do monte, na calçada e onde a sucata cai. */
export const semGrama = (x: number, z: number): boolean =>
  (Math.abs(x) < CAIXA.x + 0.5 && z > CAIXA.z0 - 0.75 && z < RAMPA.z + 0.1) || Math.hypot(x - MONTE_EM.x, z - MONTE_EM.z) < MONTE_EM.r + 0.05 || (x > -0.55 && x < 3 && z >= 3 && z < 4.66) || GRAMA.some((p) => Math.hypot(p.x - x, p.z - z) < 0.24);
