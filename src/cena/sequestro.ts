// Tempos da cena da caixa, em segundos. O urso dorme de sentinela, o robô vai multá-lo, e a Bolinhas aproveita que ninguém está olhando.
// Animações, câmera e sons usam os mesmos números.
import { limitar, suave, trilha } from '../nucleo/matematica';

export const SEQUESTRO = {
  porta: 0.55, sai: 0.8, D: 0.38, passos: 4, chega: 2.4, pergunta: 2.6, apito: 3.02, bravo: 3.75, vira: 4.05, imprime: 4.45,
  espia: 5.0, abaixa: 6.35, entra: 6.75, chegou: 8.05, morde: 8.6, gelo: 8.66, segue: 9.75, some: 11.1, fim: 11.25,
  rasga: 11.45, entrega: 11.9, nada: 12.45, bolha: 12.9, ploc: 13.5, susto: 13.55, acusa: 14.3, vidro: 15.1, bronca: 15.45,
  passa1: 16.2, passa2: 17.55, passa3: 18.9, freia: 19.5, solta: 19.95, foge: 20.25, sumiu: 21.2, volta: 21.4, ve: 21.85, acorda: 22.75, continencia: 23.05, olha: 23.85, dorme: 24.35, suspiro: 24.65, acaba: 26,
} as const;
const S = SEQUESTRO;
/** Um ronco começa a cada 1,9 s, do começo ao fim, onde quer que o urso esteja. */
export const RONCOS_DA_CAIXA = [0.1, 2.0, 3.9, 5.8, 7.7, 9.75, 11.65, 16.0, 17.45, 18.9] as const;

/** Onde a multa fica colada: longe do posto do urso e do caminho da cabeça dela. */
export const MULTA_NO_VIDRO: [number, number] = [0.46, 0.5];

/** Lugares no quintal, em x e z. */
export const NA_CAIXA = { urso: [-0.5, 0.1], robo: [0.12, 0.26], porta: [0.92, -0.9], caixa: [0.62, -1.5] } as const;
export const ESCALA_NA_CAIXA = 0.42;
/** Distância entre o meio da Bolinhas e a boca dela, quando ela abaixa para pegar. */
const BOCA = 1.25;
export const LARGURA_DA_CORRIDA = 5.2;

/** Onde ela está e para onde olha. `giro` 0 é para a direita da tela. */
export function rotaDaBolinhas(c: number): { x: number; y: number; z: number; giro: number; visivel: boolean; corre: number; anda: number } {
  const parada = NA_CAIXA.urso[0] - BOCA, z = NA_CAIXA.urso[1] - 0.04, o = { x: parada, y: 0, z, giro: 0, visivel: true, corre: 0, anda: 0 };
  if (c < S.entra - 0.1) { // uma cabeça enorme aparece devagar atrás da caixa
    const sobe = trilha(c, S.espia, 0, S.espia + 0.7, 1, S.abaixa, 1, S.abaixa + 0.22, 0);
    return { ...o, x: 0.5, z: -3.15, y: -1.35 * (1 - sobe), giro: -Math.PI / 2, visivel: sobe > 0.01 };
  }
  if (c < S.chegou) { const u = limitar((c - S.entra) / (S.chegou - S.entra), 0, 1); return { ...o, x: parada - 1.75 * (1 - u), anda: u < 1 ? 1 : 0 }; }
  if (c < S.segue + 0.15) return o;
  if (c < S.some + 0.4) { const u = limitar((c - S.segue - 0.15) / (S.some - S.segue - 0.15), 0, 1); return { ...o, x: parada - 2.6 * u ** 1.5, visivel: u < 1, anda: -1 }; }
  for (const [q, dir] of [[S.passa1, 1], [S.passa2, -1]] as const) if (c >= q && c < q + 1.05) { const u = (c - q) / 1.05; return { ...o, x: dir * LARGURA_DA_CORRIDA * (u - 0.5), z: -0.32, giro: dir > 0 ? 0 : Math.PI, corre: 1 }; }
  if (c >= S.passa3 && c < S.foge) { const u = limitar((c - S.passa3) / (S.freia - S.passa3), 0, 1); return { ...o, x: parada - 2.6 * (1 - (1 - (1 - u) ** 1.6)), corre: 1 - suave((u - 0.75) / 0.25) }; }
  if (c >= S.foge && c < S.sumiu) { const v = c - S.foge; return { ...o, x: parada - 3.4 * suave(v / 0.95) ** 1.6, giro: Math.PI * suave((v + 0.02) / 0.24), corre: 1 }; }
  return { ...o, visivel: false };
}
/** O urso está na boca dela? */
export const naBoca = (c: number): boolean => c >= S.morde && c < S.solta;
export const carregando = (c: number): boolean => naBoca(c) && (c < S.some || c >= S.passa1) && rotaDaBolinhas(c).visivel;

/** Caminho do robô: sai pela porta, para ao lado do urso e nunca vê nada. Ângulo 0 olha para a direita da tela. */
export function rotaDoRobo(c: number): { x: number; z: number; giro: number } {
  const [px, pz] = NA_CAIXA.porta, [rx, rz] = NA_CAIXA.robo, n = limitar((c - S.sai) / S.D, 0, S.passos), k = (Math.floor(n) + suave((n % 1 - 0.12) / 0.68)) / S.passos;
  const anda = -Math.atan2(rz - pz, rx - px), urso = -2.72, camera = -1.42, costas = -1.02;
  // vira em trancos: urso, câmera, urso outra vez
  const giro = trilha(c, 0, anda, S.chega - 0.1, anda, S.chega + 0.1, urso, S.vira, urso, S.vira + 0.16, costas, S.entrega - 0.12, costas, S.entrega + 0.04, urso, S.acusa, urso, S.acusa + 0.2, camera, S.volta, camera, S.volta + 0.18, urso, S.olha, urso, S.olha + 0.14, -1.9);
  return { x: px + (rx - px) * Math.min(1, k), z: pz + (rz - pz) * Math.min(1, k), giro };
}
