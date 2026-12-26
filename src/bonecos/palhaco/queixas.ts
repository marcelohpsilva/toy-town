// O palhaço reclama com quem está jogando: bronca de nariz no vidro, placa de fechado e tontura de câmera girada.
import { ALTURA } from './partes';
import { janela, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { aberto, cruzar, encarar, levar, mao } from './gestos';
import type { Contexto, PoseMao } from './modelo';
import { CARAS, fazerCara } from './rosto';
import { BRONCA as B, PLACA as P, TONTO_PALHACO as T } from './tempos';

const REPOUSO = 1.3;
const guardada = (s: number): PoseMao => mao({ esp: 'caixa', x: 0.15, y: 0.55, z: s * 0.14, rz: -0.3, dobra: 1 });
/** Encolhido dentro da caixa. */
function sumir({ p, m }: Contexto, k = 1): void { p.alt = misturar(p.alt, 0.02, k); p.freio = Math.max(p.freio, 0.8 * k); m[0] = levar(m[0], guardada(1), k); m[1] = levar(m[1], guardada(-1), k); }

/** Estica a mola até a câmera, amassa o nariz no vidro e fala umas verdades. */
export function bronca(x: Contexto): void {
  const { p, m, c, b } = x;
  if (c < B.agacha) {
    // congela no meio do balanço e vira devagar
    const k = suave((c - 0.3) / 0.4); p.freio = 0.9; encarar(x, suave((c - B.olha) / 0.22)); fazerCara(p, CARAS.tedio, k); p.raiva = 0.5 * k; p.alt = REPOUSO; return;
  }
  if (c < B.vidro) { const k = suave((c - B.agacha) / 0.14); encarar(x); fazerCara(p, CARAS.bravo); p.alt = misturar(REPOUSO, 0.62, k); p.bAperta = 1 - 0.1 * k; p.cabAperta = 1 - 0.1 * k; p.freio = 0.6; if (c < B.vidro - 0.19) return; }
  if (c < B.solta) {
    // no vidro: `ir` leva o nariz até lá
    const u = c - B.vidro, ir = suave((c - B.vidro + 0.19) / 0.19), grita = janela(c, B.fala, B.toques[0] - 0.15, 0.1), perto = suave((c - B.perto) / 0.3) * (1 - suave((c - B.percebe) / 0.12)), viu = suave((c - B.percebe) / 0.12);
    const treme = Math.exp(-Math.max(0, u) * 7), nx = 0.05 * Math.sin(c * 9) * grita - 0.03 * viu, ny = 0.02 + 0.03 * Math.sin(c * 14) * grita - 0.06 * perto;
    let toque = 0; for (const q of B.toques) toque = Math.max(toque, janela(c, q - 0.03, q + 0.03, 0.05));
    b.encostar(nx, ny - 0.02 * toque, misturar(1.24, 1.08, perto) + 0.05 * viu, ir);
    p.vidro = ir; p.alt = 2.6; p.narizP = suave(u / 0.05) * (0.75 + 0.25 * Math.sin(c * 14) * grita) * (1 - 0.6 * viu);
    fazerCara(p, CARAS.bravo); p.boca = 0.12 + 0.5 * grita * Math.abs(Math.sin(c * 13)) + 0.5 * toque * (1 - perto); p.pupila = 0.85; p.olhoX = 0.12 * Math.sin(c * 9) * grita; p.olhoY = 0.08; p.vesgo = 0.55 * (1 - perto) * (1 - viu);
    p.cabT = 0.12 * Math.sin(c * 8.3) * grita + 0.1 * treme * Math.sin(u * 40); p.cabAperta = 1 + 0.1 * treme;
    p.palpE = misturar(0.95, 0.5, perto); p.palpD = misturar(0.95, 0.38, perto); p.torta = 0.6 * perto; p.vib = 0.35;
    // a mão espalmada segura o vidro; a outra bate com o dedo, uma vez por sílaba
    const bate = janela(c, B.toques[0] - 0.25, B.toques[3] + 0.15, 0.1);
    m[1] = mao({ esp: 'cabeca', x: 0.4, y: -0.36, z: -0.4, rx: 0, rz: 0, abre: 1, dobra: 0, polegar: 0 });
    m[0] = levar(mao({ esp: 'cabeca', x: 0.1, y: -0.5, z: 0.45, rz: -0.5, dobra: 0.9 }), mao({ esp: 'cabeca', x: 0.22 + 0.2 * toque, y: -0.37 - 0.05 * toque, z: 0.46, rx: 0.12, rz: -0.35 - 0.85 * toque, dobra: 1, aponta: 1, polegar: 0.55 }), Math.max(bate, 0.35 * grita));
    if (viu > 0) {
      // a mola range. Ele olha para trás sem virar a cabeça
      const v = c - B.percebe; fazerCara(p, CARAS.susto, viu); p.olhoX = trilha(v, 0, 0, 0.12, -1, 0.42, -1, 0.5, 1, 0.68, 1, 0.76, 0); p.olhoY = trilha(v, 0, 0, 0.12, -0.35, 0.68, -0.35, 0.76, 0); p.boca = 0.05; p.riso = -0.3; p.vib = 0.4 + 1.2 * v; p.cabAperta = 1 + 0.12 * suave(v / 0.9);
      m[0] = levar(m[0], mao({ esp: 'cabeca', x: 0.4, y: -0.36, z: 0.4, abre: 1, dobra: 0, polegar: 0 }), viu);
    }
    return;
  }
  // a mola puxa de volta, com tudo, e a tampa fecha em cima
  const u = c - B.solta;
  if (x.passou(B.solta)) b.empurrar(-14, 0, 2);
  p.freio = 0.3 + 0.5 * suave(u / 0.3);
  fazerCara(p, CARAS.panico); p.vib = 2 * Math.exp(-u * 3); p.chY = 0.9 * Math.max(0, Math.sin(Math.min(1, u / 0.5) * Math.PI));
  for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = mao({ x: 0.5, y: 0.35 + 0.2 * Math.sin(c * 23 + i), z: s * 0.5, rx: s * 0.3, abre: 1, dobra: 0 }); }
  if (c < B.volta) {
    const k = suave((c - B.fecha + 0.22) / 0.2); sumir(x, k); p.tampa = c < B.fecha - 0.06 ? 1 : 0; p.chY *= 1 - k;
    const q = c - B.fecha; if (q > 0) { p.bRola = 0.08 * Math.sin(q * 30) * Math.exp(-q * 4); p.bAperta = 1 - 0.1 * Math.exp(-q * 8) * Math.cos(q * 26); }
    // sobrou um dedo para a última palavra
    const fora = janela(c, B.dedo, B.some, 0.12); if (fora > 0) { const f = Math.sin(c * 17) * janela(c, B.dedo + 0.15, B.some - 0.1, 0.08); p.tampa = 0.14 * fora; m[0] = levar(guardada(1), mao({ esp: 'caixa', x: 0.5, y: ALTURA + 0.32, z: 0.36 + 0.09 * f, rx: 0.36 * f, dobra: 1, aponta: 1, polegar: 1 }), fora); }
    return;
  }
  // volta emburrado, de braços cruzados, e confere se fez efeito
  const v = c - B.volta, some = suave((c - B.fim + 0.3) / 0.3); p.vib = 0; p.chY = 0; p.alt = misturar(0.02, REPOUSO, suave(v / 0.28)); encarar(x); fazerCara(p, CARAS.orgulhoso); p.raiva = 0.35; p.riso = -0.5;
  p.cabY = misturar(p.cabY, -0.35, 1 - some); p.cabP += 0.14 * (1 - some); p.olhoX = limitar(x.olhoY * 0.7, -1, 1) * suave((v - 0.8) / 0.1) - 0.4 * (1 - suave((v - 0.8) / 0.1));
  m[0] = guardada(1); m[1] = guardada(-1); cruzar(m, suave((v - 0.12) / 0.25)); if (some > 0) { fazerCara(p, { riso: 0.65, raiva: 0, boca: 0.08, torta: 0 }, some); }
}

/** Pendura a placa de fechado. Silêncio. Vira a placa e volta como se nada tivesse acontecido. */
export function placa(x: Contexto): void {
  const { p, m, c, b } = x, desce = suave((c - P.desce) / 0.4);
  encarar(x); fazerCara(p, CARAS.tedio, suave(c / 0.25)); p.cabT = 0.12 * suave(c / 0.4);
  // a placa: aparece na mão, balança no prego e depois gira
  const noPrego = suave((c - P.pendura) / 0.1), w = c - P.pendura, bal = 0.42 * Math.exp(-Math.max(0, w) * 2.1) * Math.cos(Math.max(0, w) * 9);
  b.aviso.visible = c > P.mao + 0.06 && c < P.fim - 0.02;
  b.aviso.position.set(misturar(0.68, 0.575, noPrego), misturar(ALTURA + 0.32, 0.86, suave((c - P.mao - 0.12) / 0.36)), 0);
  const virou = suave((c - P.vira) / 0.32); b.aviso.rotation.set(bal * noPrego + 0.3 * Math.exp(-Math.max(0, c - P.vira - 0.3) * 2.4) * Math.cos((c - P.vira) * 10) * (c > P.vira ? 1 : 0), Math.PI * virou + 0.25 * Math.sin(Math.max(0, c - P.vira - 0.3) * 12) * Math.exp(-Math.max(0, c - P.vira - 0.3) * 3) * (c > P.vira + 0.3 ? 1 : 0), 0, 'YXZ');
  b.aviso.scale.setScalar(c > P.fim - 0.3 ? 1 - suave((c - P.fim + 0.3) / 0.26) : suave((c - P.mao) / 0.16));
  if (c < P.desce) { p.lz = 0; p.cabP -= 0.05; p.alt = REPOUSO - 0.08 * suave((c - P.suspira) / 0.5); return; }
  if (c < P.abre) {
    // desce olhando para o jogador até a tampa fechar
    p.alt = misturar(REPOUSO - 0.08, 0.02, desce); p.freio = 0.9; m[0] = levar(m[0], guardada(1), desce); m[1] = levar(m[1], guardada(-1), desce);
    p.tampa = c < P.fecha - 0.12 ? 1 : 0;
    const pega = (y: number): PoseMao => mao({ esp: 'caixa', x: 0.66, y, z: 0.1, rz: -1.9, dobra: 0.85, polegar: 0.8 });
    const tira = janela(c, P.mao, P.solta, 0.14); if (tira > 0) { p.tampa = 0.13 * tira; m[0] = levar(guardada(1), pega(b.aviso.position.y + 0.1), tira); }
    const mexe = janela(c, P.volta, P.vira + 0.3, 0.12); if (mexe > 0) { p.tampa = 0.13 * mexe; m[0] = levar(guardada(1), { ...pega(0.94), z: 0.18 - 0.36 * virou }, mexe); }
    // confere se ainda tem alguém aí
    const k = trilha(c, P.espia, 0, P.espia + 0.2, 1, P.some - 0.14, 1, P.some, 0);
    if (k > 0) { const e = c - P.confere; p.tampa = 0.235 * k; p.alt = misturar(0.02, 0.4, k); p.lx = 0.06 * k; p.cabT = 0; fazerCara(p, { palpE: 1.05, palpD: 1.05, riso: 0, boca: 0.02, sobE: 0.3, sobD: 0.7, raiva: -0.3, torta: 0 }); p.olhoX = trilha(e, 0, 0, 0.08, -1.1, 0.28, -1.1, 0.36, limitar(x.olhoY * 1.1, -1, 1)); p.olhoY = 0; p.cabY = 0; }
    return;
  }
  // aberto! e um sorriso grande demais
  const u = c - P.abre, calma = suave((c - P.fim + 0.8) / 0.4);
  if (x.passou(P.abre)) b.empurrar(0, 14, 0);
  p.alt = misturar(1.75, REPOUSO, suave(u / 0.4)); p.tampa = 1; p.vib = 1.3 * Math.exp(-u * 2); p.cabT = 0; fazerCara(p, CARAS.feliz); fazerCara(p, { boca: 0.9, palpE: 1.2, palpD: 1.2 }, 1 - suave((u - 0.7) / 0.3)); p.chY = 0.6 * Math.max(0, Math.sin(Math.min(1, u / 0.6) * Math.PI));
  p.cabP += 0.07 * Math.sin(u * 13) * (1 - calma);
  for (const i of [0, 1]) m[i] = levar(aberto(i ? -1 : 1, 0.5 + 0.1 * Math.sin(c * 14 + i), 0.74), m[i], calma);
}

/** Rodaram a câmera demais: a cabeça continua girando depois que o mundo parou. */
export function tonto(x: Contexto): void {
  const { p, m, c } = x, k = (1 - suave((c - T.sacode) / 0.3)) * suave(c / 0.3), f = c * 6.2;
  p.lz = 0.52 * Math.sin(f) * k; p.lx = 0.42 * Math.cos(f) * k; p.alt = REPOUSO - 0.2 * k; p.cabT = 0.42 * Math.sin(f - 0.7) * k; p.cabP = 0.3 * Math.cos(f - 0.7) * k; p.freio = 0.3;
  p.olhoX = 0.8 * Math.sin(c * 9.5) * k; p.olhoY = 0.8 * Math.cos(c * 9.5) * k; p.vesgo = 0.9 * Math.sin(c * 4.1) * k; p.palpE = 1 + 0.2 * k; p.palpD = 1 - 0.35 * k; p.lingua = k > 0.4 ? 1 : 0; p.boca = 0.08 + 0.3 * k; p.torta = 0.7 * Math.sin(c * 5) * k; p.riso = misturar(0.65, -0.2, k); p.sobE = 0.7 * k; p.sobD = -0.3 * k;
  p.chT = 0.3 * Math.sin(f - 1.3) * k; p.bRola = 0.05 * Math.sin(f) * k; p.s1r = 0.35 * k * Math.max(0, Math.sin(f)); p.s2r = 0.35 * k * Math.max(0, -Math.sin(f));
  for (const q of T.soluco) { const u = c - q; if (u > 0 && u < 0.4) { p.alt += 0.4 * Math.sin((u / 0.4) * Math.PI) * Math.exp(-u * 3); p.chY = 0.35 * Math.sin((u / 0.4) * Math.PI); } }
  // sacode a cabeça como cachorro molhado e fica de mal
  const s = c - T.sacode;
  if (s > 0) { const q = janela(s, 0, 0.5, 0.08); p.cabY = 0.75 * Math.sin(s * 30) * q; p.palpE = p.palpD = q > 0.3 ? 0.05 : 0.9; if (s > 0.6) { encarar(x, suave((s - 0.6) / 0.12)); fazerCara(p, CARAS.desconfiado, janela(s, 0.6, 1.25, 0.12)); } }
  for (const i of [0, 1]) { const l = i ? -1 : 1; m[i] = levar(m[i], mao({ esp: 'cabeca', x: 0.12, y: 0.02, z: l * 0.52, rx: -l * 0.5, dobra: 0.15, abre: 0.6 }), k * 0.95); }
}
