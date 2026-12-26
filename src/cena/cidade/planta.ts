// Onde fica cada coisa na cidade: lotes, ruas, montes e o que a câmera precisa mostrar. Só números: nada aqui desenha.
import type { Cidade, Endereco } from '../../regras/cidade';
import type { AreaId } from '../../regras/precos';
import type { Enquadro } from '../palco';

export interface Ponto { x: number; z: number }
/** Meia largura, começo e fim em Z, altura das paredes, chão e espessura do papelão. */
export const CAIXA = { x: 1.92, z0: -2.4, z1: 2.2, alto: 0.56, chao: 0.05, esp: 0.045 } as const;
/** Aba deitada na grama: quanto avança, a altura do chão dela e a meia largura da que fica nos fundos. */
export const FAIXA = { larga: 1.2, chao: 0.056, fundos: 2.26 } as const;
export const PORTAO = { z: -4.3, x: 0 };
/** Piso da varanda: altura, meia largura e profundidade. */
export const PISO = { y: 0.525, x: 3.2, fundo: 2.95 } as const;

/** Lugares dentro do lote, com `x` medido para longe da rua. Na faixa estreita, quem mora fica ao lado da casa. */
const JEITO = {
  largo: { casa: { x: 0.33, z: -0.2 }, frente: { x: -0.4, z: 0.28 }, porta: { x: 0.3, z: 0.36 }, placa: { x: 0.02, z: -0.12 }, tam: 1 },
  faixa: { casa: { x: 0.17, z: -0.12 }, frente: { x: -0.35, z: 0.04 }, porta: { x: -0.33, z: 0.38 }, placa: { x: 0.04, z: -0.06 }, tam: 0.88 },
} as const;
export type Canto = 'casa' | 'frente' | 'porta' | 'placa';
/** `lado` diz para onde a rua não está: 1 direita, -1 esquerda. */
export interface Lote extends Ponto { area: AreaId; lote: number; y: number; lado: 1 | -1; jeito: (typeof JEITO)[keyof typeof JEITO] }

const RUAS_DA_CAIXA = [1.42, -0.08, -1.58], FILAS_DA_FAIXA = [1.62, 0.47, -0.68, -1.83], MEIO_DA_FAIXA = CAIXA.x + CAIXA.esp + FAIXA.larga / 2, FUNDOS = CAIXA.z0 - CAIXA.esp - FAIXA.larga / 2;
const lista = (area: AreaId, y: number, jeito: Lote['jeito'], l: readonly (readonly [x: number, z: number, lado: 1 | -1])[]): Lote[] => l.map(([x, z, lado], lote) => ({ area, lote, x, z, y, lado, jeito }));
/** Todos os lotes, na ordem em que as áreas podem abrir. O número daqui é o endereço que a cena usa. */
export const LOTES: readonly Lote[] = [
  // de quem está mais perto do jogador para o fundo
  ...lista('caixa', CAIXA.chao, JEITO.largo, RUAS_DA_CAIXA.flatMap((z) => [[-0.98, z, -1], [0.98, z, 1]] as const)),
  ...lista('esquerda', FAIXA.chao, JEITO.faixa, FILAS_DA_FAIXA.map((z) => [-MEIO_DA_FAIXA, z, -1] as const)),
  ...lista('direita', FAIXA.chao, JEITO.faixa, FILAS_DA_FAIXA.map((z) => [MEIO_DA_FAIXA, z, 1] as const)),
  // nos fundos, os lotes das pontas olham para fora: a caixa esconderia quem ficasse do lado de dentro
  ...lista('fundos', FAIXA.chao, JEITO.faixa, [[-0.62, FUNDOS, -1], [0.62, FUNDOS, 1], [-1.7, FUNDOS, 1], [1.7, FUNDOS, -1]]),
  ...lista('varanda', PISO.y, JEITO.largo, [-0.98, -2.24].flatMap((z) => [[-0.86, PORTAO.z + z, -1], [0.86, PORTAO.z + z, 1], [-2.3, PORTAO.z + z, -1], [2.3, PORTAO.z + z, 1]] as const)),
];
const COMECO = Object.fromEntries(LOTES.map((l, i) => [l.area, i - l.lote])) as Partial<Record<AreaId, number>>;
export const indice = (o: Endereco): number => (COMECO[o.area] ?? 0) + o.lote;
export const endereco = (i: number): Endereco => ({ area: LOTES[i].area, lote: LOTES[i].lote });
export const noLote = (i: number, onde: Canto): Ponto => { const l = LOTES[i], o = l.jeito[onde]; return { x: l.x + l.lado * o.x, z: l.z + o.z }; };
/** Do centro do lote da caixa até a borda de trás e a da frente. */
export const LOTE = { tras: 0.6, frente: 0.62, perto: 0.32, longe: 1.8 } as const;
/** Travessas entre as fileiras de lotes da caixa. */
export const TRAVESSAS = [0.66, -0.84] as const;

/** Aba da frente, dobrada para fora: é onde quem veio quebrado espera a vez. */
export const FILA: readonly Ponto[] = [{ x: 0.72, z: 2.8 }, { x: 1.18, z: 2.84 }, { x: 1.64, z: 2.8 }];
/** A oficina fica atrás da fila, encostada na parede da caixa. */
export const OFICINA_EM = { x: 1.18, y: 0.05, z: 2.46 };
/** Quem espera casa e não acha lote vago fica na calçada com um cartaz, longe o bastante da fila para não tapar quem espera conserto. */
export const CALCADA_DE_ESPERA: readonly Ponto[] = [{ x: 0.62, z: 3.38 }, { x: 1.14, z: 3.42 }, { x: 1.66, z: 3.38 }];
export const RAMPA = { z: 2.92 };
export const MONTE_EM = { x: -1.06, z: 3.02, r: 0.72, alto: 0.6 };
/** A vaga do robô de corda, a lata em que ele mora, logo atrás, e a calçada por onde passam ele e a Snow. */
export const VAGA = { x: 0.31, z: 3.42, giro: -1.35 }, LATA = { x: -0.02, z: 3.14, giro: -0.42, alto: 0.62 }, CALCADA = 3.72;

/** Onde a sucata cai: duas fileiras na grama da frente, perto do dedo e longe de tudo o que ainda vai abrir. */
export const GRAMA: readonly Ponto[] = [...Array.from({ length: 7 }, (_, i) => ({ x: -1.74 + 0.58 * i, z: 4.2 + 0.05 * (i % 2) })), ...Array.from({ length: 7 }, (_, i) => ({ x: -1.5 + 0.5 * i, z: 4.72 - 0.05 * (i % 2) }))];
/** Esconderijos que só a torre vê: atrás da caixa, atrás do guarda-corpo e nos cantos da frente. */
export const ESCONDERIJOS: readonly Ponto[] = [{ x: -2.34, z: -2.9 }, { x: 2.34, z: -2.9 }, { x: -2.4, z: PORTAO.z - 0.2 }, { x: 2.4, z: PORTAO.z - 0.2 }, { x: -2.04, z: 2.56 }, { x: 2.04, z: 2.56 }];
export const lugarDoMontinho = (m: { lugar: number; oculto: boolean }): Ponto & { y: number } => { const l = m.oculto ? ESCONDERIJOS : GRAMA, p = l[m.lugar % l.length]; return { ...p, y: chaoEm(p) }; };

/** Onde cabe uma cena de rua: o meio da rua, as travessas, a frente das casas da faixa e o tablado da varanda. */
export const PALCOS: readonly Ponto[] = [
  ...[1.78, 0.32, -1.18].map((z) => ({ x: 0, z })), ...[0.68, -0.82].flatMap((z) => [{ x: -0.95, z }, { x: 0.95, z }]),
  ...[1.62, 0.47, -0.68, -1.83].flatMap((z) => [{ x: -2.38, z: z + 0.44 }, { x: 2.38, z: z + 0.44 }]),
  { x: 0, z: -2.72 }, { x: -1.2, z: -2.66 }, { x: 1.2, z: -2.66 }, ...[-0.62, -1.9].flatMap((z) => [-1.6, 0, 1.6].map((x) => ({ x, z: PORTAO.z + z }))),
];
/** Beira da rua, na frente de cada lote: é onde quem escreveu uma carta vem esperar. */
export const naRua = (i: number): Ponto => { const l = LOTES[i]; return l.area === 'caixa' || l.area === 'varanda' ? { x: l.x - l.lado * 0.72, z: l.z + 0.5 } : l.area === 'fundos' ? { x: l.x - l.lado * 0.3, z: l.z + 0.4 } : { x: l.x - l.lado * 0.52, z: l.z + 0.34 }; };
/** Lugares bons para passear: o jardim da frente, a calçada, o pé do monte e as esquinas. Na varanda, a beira do guarda-corpo. */
export const PASSEIOS: readonly Ponto[] = [{ x: -1.75, z: 3.95 }, { x: -0.95, z: 4.0 }, { x: -0.35, z: 3.95 }, { x: 0.55, z: 3.98 }, { x: 1.35, z: 3.95 }, { x: 1.95, z: 3.6 }, { x: -2.05, z: 3.1 }, { x: -0.1, z: 2.7 }, { x: 2.15, z: 2.75 }, { x: -0.55, z: 0.66 }, { x: 0.6, z: -0.84 }, { x: 0.05, z: 1.9 }];
export const NA_VARANDA: readonly Ponto[] = [{ x: -2.6, z: PORTAO.z - 0.35 }, { x: -1.4, z: PORTAO.z - 0.32 }, { x: 0, z: PORTAO.z - 0.45 }, { x: 1.4, z: PORTAO.z - 0.32 }, { x: 2.6, z: PORTAO.z - 0.35 }];

// ---------- chão e caminhos ----------
export type Zona = 'fora' | 'caixa' | 'esquerda' | 'direita' | 'fundos' | 'varanda';
export const zona = (p: Ponto): Zona => (p.z > CAIXA.z1 + 0.04 ? 'fora' : p.z < PORTAO.z ? 'varanda' : p.z < CAIXA.z0 - 0.02 ? 'fundos' : p.x < -CAIXA.x ? 'esquerda' : p.x > CAIXA.x ? 'direita' : 'caixa');
export function chaoEm(p: Ponto): number {
  const z = zona(p);
  return z === 'varanda' ? (Math.abs(p.x) < PISO.x ? PISO.y : 0) : z === 'caixa' ? CAIXA.chao : z !== 'fora' ? (Math.abs(p.x) < (z === 'fundos' ? FAIXA.fundos : 9) ? FAIXA.chao : 0.012) : p.z > 2.95 || Math.abs(p.x) > CAIXA.x ? 0.012 : 0.05;
}
/** Ruazinha entre a caixa e a faixa do lado, e a que passa na frente dos lotes do fundo. */
const VIELA = CAIXA.x - 0.01, BECO = CAIXA.z0 - 0.08;
/** O caminho entre dois lugares, pelas ruas. Null quando não há caminho por terra: para a varanda e de volta, só de mola. */
export function caminho(de: Ponto, para: Ponto): Ponto[] | null {
  const a = zona(de), b = zona(para), faixa = para.z < de.z ? 0.1 : -0.1;
  if ((a === 'varanda') !== (b === 'varanda')) return null;
  if (a === b) {
    if (a === 'fora') return [de, { x: (de.x + para.x) / 2, z: Math.min(de.z, para.z) + 0.06 }, para];
    if (a === 'esquerda' || a === 'direita') { const x = a === 'esquerda' ? -VIELA : VIELA; return [de, { x, z: de.z }, { x, z: para.z }, para]; }
    if (a === 'fundos') return [de, { x: de.x, z: BECO }, { x: para.x, z: BECO }, para];
  }
  /** Da ponta até a rua principal. */
  const saida = (p: Ponto, z: Zona): Ponto[] => {
    if (z === 'fora') return [{ x: p.x, z: 2.84 }, { x: 0.12, z: 2.76 }];
    if (z === 'fundos') return [{ x: p.x, z: BECO }, { x: faixa, z: BECO }];
    if (z === 'varanda') return [{ x: p.x, z: p.z + 0.16 }, { x: faixa, z: p.z + 0.16 }];
    if (z === 'caixa') return [{ x: faixa, z: p.z }];
    const x = z === 'esquerda' ? -VIELA : VIELA, t = Math.abs(p.z - TRAVESSAS[0]) < Math.abs(p.z - TRAVESSAS[1]) ? TRAVESSAS[0] : TRAVESSAS[1];
    return [{ x, z: p.z }, { x, z: t }, { x: faixa, z: t }];
  };
  return [de, ...saida(de, a), ...saida(para, b).reverse(), para];
}

// ---------- câmera ----------
/** O que a câmera precisa mostrar: começa na caixa e recua conforme a cidade ganha terreno. A grama onde a sucata cai aparece sempre. */
export function vista(c: Cidade | null): Enquadro {
  const e = !!c?.areas.esquerda, d = !!c?.areas.direita, v = !!c?.areas.varanda, x = (d ? 0.47 : 0) - (e ? 0.47 : 0), meiaLargura = 2.48 + (e ? 0.5 : 0) + (d ? 0.5 : 0);
  return {
    x, y: 0.1, z: v ? -0.72 : 0.22, meiaLargura: Math.max(meiaLargura, v ? 3.05 : 0), meiaAltura: 3, elevacao: v ? 0.86 : 0.8, folga: 0.95, passeia: { x: meiaLargura - 0.9, z: v ? 3.6 : 2.4 },
    // até o guarda-corpo, onde a torre também acha sucata, ou até o fim da varanda
    cabe: { fundo: v ? { y: PISO.y + 0.3, z: PORTAO.z - PISO.fundo } : { y: 0.9, z: PORTAO.z }, beira: { y: 0, z: 4.95 } },
  };
}
/** De perto, para falar de um lote só. */
export const vistaDoLote = (i: number): Enquadro => { const l = LOTES[i], k = l.jeito.tam; return { x: l.x * (l.area === 'caixa' ? 0.86 : 1), y: l.y + 0.25, z: l.z + 0.1, meiaLargura: 1.15 * k, meiaAltura: 0.95 * k, elevacao: 0.72, folga: 0.95 }; };
/** O pedaço de papelão que vai cair, ou o portão: o assunto inteiro numa tela. */
const NO_MEIO: Partial<Record<AreaId, Ponto & { y: number }>> = { esquerda: { x: -CAIXA.x, y: 0.62, z: 0.1 }, direita: { x: CAIXA.x, y: 0.62, z: 0.1 }, fundos: { x: 0, y: 1, z: CAIXA.z0 }, varanda: { x: PORTAO.x, y: 0.9, z: PORTAO.z } };
export const meioDaArea = (a: AreaId): Ponto & { y: number } => NO_MEIO[a] ?? { x: 0, y: 0.6, z: 0 };
export const vistaDaAba = (a: AreaId): Enquadro => { const m = meioDaArea(a); return { x: m.x * 0.94, y: 0.2, z: m.z + (a === 'fundos' ? 0.3 : 0.1), meiaLargura: a === 'fundos' ? 2.35 : 2.0, meiaAltura: a === 'fundos' ? 1.25 : 1.9, elevacao: 0.8, folga: 0.95 }; };
/** O portão, ou a porta da casa grande quando a varanda já é da cidade. */
export const vistaDoPortao = (aberto: boolean): Enquadro => (aberto ? { x: 0, y: 1.15, z: PORTAO.z - PISO.fundo, meiaLargura: 1.7, meiaAltura: 1.15, elevacao: 0.5, folga: 0.95 } : { x: 0, y: 0.75, z: PORTAO.z, meiaLargura: 1.5, meiaAltura: 0.95, elevacao: 0.42, folga: 0.95 });
/** Centro e meia largura do pedaço de quintal que ganha sombra: quanto menor, mais nítida. */
export function sombra(c: Cidade | null): [x: number, z: number, meio: number] { return c?.areas.varanda ? [0, -1.2, 6.2] : c?.areas.fundos ? [0, 0.55, 4.4] : [0, 1, 3.95]; }
/** Onde a grama não pode nascer: na caixa, nas abas abertas, embaixo do monte, na varanda, na calçada e onde a sucata cai. */
export function semGrama(c: Cidade | null): (x: number, z: number) => boolean {
  const lado = (s: 1 | -1) => (c?.areas[s > 0 ? 'direita' : 'esquerda'] ? CAIXA.x + FAIXA.larga + 0.12 : CAIXA.x + 0.55), tras = c?.areas.fundos ? CAIXA.z0 - FAIXA.larga - 0.2 : CAIXA.z0 - 0.75;
  return (x, z) => (x > -lado(-1) && x < lado(1) && z > CAIXA.z0 - 0.1 && z < 3) || (Math.abs(x) < FAIXA.fundos && z > tras && z < CAIXA.z0) || Math.hypot(x - MONTE_EM.x, z - MONTE_EM.z) < MONTE_EM.r + 0.05 || (Math.abs(x) < PISO.x + 0.2 && z < PORTAO.z + 0.6 && z > PORTAO.z - PISO.fundo) || (x > -0.4 && z >= 3 && z < 4.05) || GRAMA.some((p) => Math.hypot(p.x - x, p.z - z) < 0.2);
}
