// As cinco animações do palhaço de mola. Tempos em segundos; medidas em palmos (a caixa tem 1).
import { TAU, janela, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { CARAS, fazerCara } from './rosto';
import { ENCONTRO as E } from '../../cena/encontro';
import type { Contexto, PoseMao } from './modelo';

export type AnimPalhaco = 'parado' | 'andando' | 'trabalhando' | 'reclamando' | 'piada' | 'encontro' | 'guardado' | 'surpresa' | 'solto';

export const DURACAO_PALHACO: Record<AnimPalhaco, number> = { parado: 11, andando: 7.6, trabalhando: 11.6, reclamando: 12, piada: 15.5, encontro: E.fim, guardado: 7, surpresa: 3.2, solto: 1e9 };

const ALTURA_CAIXA = 0.92, REPOUSO = 1.3;

const mao = (o: Partial<PoseMao>): PoseMao => ({ esp: 'corpo', x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, dobra: 0.1, aponta: 0, abre: 0.4, polegar: 0.1, ...o });
/** Passa de uma pose de mão para outra. Se os espaços forem diferentes, troca no meio; a mão desliza sozinha. */
function levar(a: PoseMao, b: PoseMao, k: number): PoseMao {
  if (k <= 0) return a;
  if (k >= 1) return b;
  if (a.esp !== b.esp) return k < 0.5 ? a : b;
  const r = { ...b };
  for (const n of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'dobra', 'aponta', 'abre', 'polegar'] as const) r[n] = misturar(a[n], b[n], k);
  return r;
}

/** Olha para a câmera, dividindo entre cabeça e pupilas. */
function encarar(x: Contexto, k = 1): void {
  x.p.cabY = misturar(x.p.cabY, x.olhoY * 0.62, k);
  x.p.cabP = misturar(x.p.cabP, x.olhoP * 0.5, k);
  x.p.olhoX = misturar(x.p.olhoX, limitar(x.olhoY * 0.7, -1, 1), k);
  x.p.olhoY = misturar(x.p.olhoY, limitar(x.olhoP * 0.7, -1, 1), k);
}

/** Braços abertos ao lado do corpo, palmas para a câmera. */
const aberto = (s: number, alto = 0.25, largo = 0.78): PoseMao => mao({ x: 0.16, y: alto, z: s * largo, rx: s * 1.05, rz: -0.1, abre: 0.9, dobra: 0.02, polegar: 0 });

// ---------- 1. parado ----------
// Balança, cantarola e bate o pé. Numa volta a mola vai cedendo sem ele perceber, até só sobrarem os olhos.
// Na outra ele tem soluço. A mesma piada nunca vem duas vezes seguidas.
export const SOLUCOS = [5.0, 6.55, 8.55];
function parado(x: Contexto): void {
  const { p, m, c, t } = x, outra = Math.floor(t / DURACAO_PALHACO.parado) % 2 === 1;
  const cede = outra ? 0 : trilha(c, 4.2, 0, 7.0, 0.8, 7.15, 1, 8.35, 1, 8.4, 0), pop = !outra && c > 8.4;
  const leve = 1 - cede;
  p.lz = 0.085 * Math.sin(t * 2.1) * leve; p.lx = 0.05 * Math.sin(t * 4.2 + 0.6) * leve;
  p.cabT = 0.1 * Math.sin(t * 2.1 - 0.5) * leve; p.alt = REPOUSO + 0.035 * Math.sin(t * 4.2);
  encarar(x, trilha(c, 0, 0.35, 0.8, 1, 2.6, 1, 3.2, 0.25, 4.0, 0.25, 4.4, 1));
  p.boca = 0.05; p.riso = 0.75;
  // bate o pé enquanto cantarola
  const bate = janela(c, 0.7, 3.4, 0.2);
  p.s1r = 0.3 * bate * Math.max(0, Math.sin(c * TAU * 1.9));
  // cedendo: a cabeça desce, os olhos percebem tarde
  p.alt -= 0.985 * cede;
  if (cede > 0.02) {
    p.riso = misturar(0.75, 0.1, suave((c - 5.6) / 1)); p.boca = 0.03;
    const viu = suave((c - 5.7) / 0.25);
    p.olhoY = misturar(p.olhoY, -0.9, viu * (1 - suave((c - 6.4) / 0.3)));
    p.sobE = misturar(0, 0.9, viu); p.sobD = misturar(0, 0.55, viu); p.raiva = -0.6 * viu;
    if (c > 7.15) { // só os olhos para fora: confere se alguém viu
      p.olhoX = trilha(c, 7.2, 0, 7.32, 1, 7.6, 1, 7.72, -1, 7.98, -1, 8.08, limitar(x.olhoY, -1, 1)); p.olhoY = 0.1; p.cabY = 0;
      p.palpE = p.palpD = 1.05; p.cabP = 0.06;
    }
    p.tampa = 1;
    for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = { ...m[i], z: s * misturar(0.3, 0.34, cede), dobra: 0.55 }; }
  }
  if (outra) soluco(x);
  if (!outra && x.passou(8.4)) x.b.empurrar(0, 5.5, 0);
  if (pop) {
    // volta num pulo, como se nada tivesse acontecido
    const u = c - 8.4;
    p.chY = 0.62 * Math.max(0, Math.sin(Math.min(1, u / 0.62) * Math.PI));
    fazerCara(p, CARAS.susto, 1 - suave((u - 0.25) / 0.2));
    fazerCara(p, CARAS.feliz, suave((u - 0.3) / 0.25) * (1 - suave((c - 10.2) / 0.5)));
    p.vib = 0.7 * Math.exp(-u * 2.2);
    encarar(x);
    const k = suave(u / 0.16) * (1 - suave((c - 10) / 0.4));
    m[0] = levar(m[0], aberto(1, 0.32), k); m[1] = levar(m[1], aberto(-1, 0.32), k);
  }
}

function soluco(x: Contexto): void {
  const { p, m, c, b } = x;
  SOLUCOS.forEach((k, i) => {
    const u = c - k;
    if (x.passou(k)) b.empurrar(0.6, 6.5 + 2.5 * i, (i % 2 ? 1 : -1) * 1.4);
    if (u > 0 && u < 0.7) {
      const f = 1 - suave((u - 0.22) / 0.4);
      fazerCara(p, CARAS.susto, f); p.boca = misturar(p.boca, u < 0.09 ? 0.5 : 0.04, f);
      p.chY = (0.3 + 0.25 * i) * Math.max(0, Math.sin(Math.min(1, u / 0.42) * Math.PI)); p.vib = (0.5 + 0.3 * i) * Math.exp(-u * 4);
    }
  });
  // confere se alguém ouviu
  const olha = janela(c, 5.65, 6.4, 0.12); p.olhoX = misturar(p.olhoX, trilha(c, 5.75, -1, 6.05, -1, 6.12, 1), olha); fazerCara(p, { riso: 0, boca: 0.02, sobD: 0.8, sobE: 0.3 }, olha);
  // tapa a boca, para garantir
  const tapa = suave((c - 6.95) / 0.15) * (1 - suave((c - 8.56) / 0.06));
  fazerCara(p, { palpE: 1.05, palpD: 1.05, sobE: 0.7, sobD: 0.7, raiva: -0.5, boca: 0.02 }, tapa); encarar(x, tapa);
  m[0] = levar(m[0], mao({ esp: 'cabeca', x: 0.46, y: -0.27, z: 0.16, rx: -1.15, rz: 0.1, dobra: 0.12, abre: 0.15, polegar: 0.3 }), tapa);
  const passou = suave((c - 9.2) / 0.2) * (1 - suave((c - 10.4) / 0.4)); fazerCara(p, CARAS.feliz, 0.8 * passou); encarar(x, passou);
}

// ---------- 2. andando ----------
// Quem manda são os sapatos. O corpo vai atrás, atrasado, e quando eles param ele continua.
const RAIO = 0.92;
export const SAIDA = 0.45, PARADA = 5.0, PASSOS = 3.4;
function andando(x: Contexto): void {
  const { p, m, c, b } = x, anda = janela(c, SAIDA, PARADA, 0.05), vel = 1 / (PARADA - SAIDA);
  const u = limitar((c - SAIDA) * vel, 0, 1), a = u * TAU, f = (c - SAIDA) * PASSOS * Math.PI;
  // uma volta completa, começando e terminando no mesmo lugar
  b.passeio.x = Math.sin(a) * RAIO; b.passeio.z = (1 - Math.cos(a)) * RAIO; b.passeio.giro = -a;
  if (anda > 0.01) {
    const p1 = Math.sin(f), p2 = Math.sin(f + Math.PI);
    p.s1y = 0.2 * Math.max(0, p1) * anda; p.s2y = 0.2 * Math.max(0, p2) * anda;
    p.s1x = 0.2 * Math.cos(f) * -anda; p.s2x = 0.2 * Math.cos(f + Math.PI) * -anda;
    p.s1r = (0.55 * Math.max(0, p1) - 0.2 * Math.max(0, -Math.cos(f)) * Math.max(0, p1)) * anda; p.s2r = 0.55 * Math.max(0, p2) * anda;
    p.by = 0.07 * Math.abs(Math.sin(f)) * anda; p.bRola = 0.11 * Math.sin(f) * anda; p.bInclina = -0.05 * anda;
    p.bAperta = 1 + 0.035 * Math.cos(f * 2) * anda;
    // o corpo é arrastado: tomba para trás e chacoalha
    p.lx = -0.42 * anda * (1 - 0.35 * suave((c - 1.2) / 1.2)); p.lz = 0.1 * Math.sin(f) * anda; p.alt = 1.12 + 0.07 * Math.cos(f * 2);
    p.cabP = 0.22; p.cabT = 0.13 * Math.sin(f + 0.8); p.cabY = 0.25 * Math.sin(f * 0.25);
    p.boca = 0.32; p.riso = 0.1; p.palpE = p.palpD = 1.12; p.sobE = p.sobD = 0.7; p.raiva = -0.4;
    p.olhoY = -0.35;
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, g = f * 1 + i * Math.PI;
      m[i] = mao({ x: 0.28 + 0.2 * Math.sin(g), y: 0.3 + 0.22 * Math.sin(g + 1.2), z: s * 0.66, rx: s * (0.9 + 0.35 * Math.sin(g)), rz: -0.4 + 0.5 * Math.cos(g), abre: 0.9, dobra: 0.05 });
    }
  }
  if (x.passou(SAIDA)) b.empurrar(-6, -1.5, 0);
  if (x.passou(PARADA)) b.empurrar(13.5, -3.5, 0);
  if (c > PARADA) {
    // freada: a caixa parou, a cabeça não
    const u2 = c - PARADA;
    p.bInclina = -0.2 * Math.exp(-u2 * 5) * Math.cos(u2 * 13); p.s1r = p.s2r = 0.35 * Math.exp(-u2 * 6); p.lx = 0.3 * (1 - suave((u2 - 0.02) / 0.5)); p.alt = 1.3 - 0.3 * (1 - suave(u2 / 0.6));
    fazerCara(p, CARAS.panico, 1 - suave((u2 - 0.55) / 0.3)); p.vib = 0.8 * Math.exp(-u2 * 1.7);
    p.chT = -0.25 * suave((u2 - 0.1) / 0.1) * (1 - suave((u2 - 1.55) / 0.15));
    const cai = 1 - suave((u2 - 0.5) / 0.25);
    for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = levar(m[i], mao({ x: 0.5, y: 0.2, z: s * 0.55, rx: s * 0.6, rz: -1.2, abre: 1, dobra: 0 }), cai); }
    if (u2 > 0.8) {
      // ajeita o chapéu e disfarça
      encarar(x, suave((u2 - 1.1) / 0.3)); fazerCara(p, CARAS.semgraca, suave((u2 - 0.8) / 0.3) * (1 - suave((u2 - 2.2) / 0.3)));
      m[0] = levar(m[0], mao({ esp: 'cabeca', x: 0.1, y: 0.33, z: 0.36, rx: -1.0, rz: -0.35, dobra: 0.5, polegar: 0.2 }), suave((u2 - 1.15) / 0.2) * (1 - suave((u2 - 2.0) / 0.2)));
    }
  }
}

// ---------- 3. trabalhando ----------
// Malabarismo: ele começa concentrado, fica convencido, e aí as bolinhas lembram que existe gravidade.
export const BATIDA = 0.29, LANCES = 20; // tempo entre lances; os sons usam o mesmo número
const VOO = 1.95 * BATIDA, FIM_LANCES = 0.6 + LANCES * BATIDA;
export const QUEDAS = [FIM_LANCES + 1.5, FIM_LANCES + 1.86, FIM_LANCES + 2.2];
const YM = 1.72, XM = 0.62;
function lugarDaMao(s: number, dentro: number): [number, number] { return [s * misturar(0.52, 0.2, dentro), YM]; }
function trabalhando(x: Contexto): void {
  const { p, m, c, b } = x, tj = c - 0.6, faz = c >= 0.6 && c < FIM_LANCES, conv = suave((c - 3.2) / 0.6);
  p.alt = 1.22;
  const bols = b.bolinhas;
  if (c < FIM_LANCES + 0.05) {
    const j = Math.max(0, tj / BATIDA);
    p.alt += faz ? 0.05 * Math.sin(j * TAU) : 0; p.lz = faz ? 0.06 * Math.sin(j * Math.PI) : 0; p.lx = 0.06;
    fazerCara(p, CARAS.concentrado, 1 - conv); fazerCara(p, CARAS.orgulhoso, conv);
    if (conv < 0.5) { p.olhoY = 0.62; p.olhoX = 0.55 * Math.sin(j * Math.PI + 0.7); p.cabP = 0.16; } else { encarar(x); p.cabP += 0.12; p.cabT = 0.14 * Math.sin(j * Math.PI); }
    // mãos: pegam por fora e lançam por dentro
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, fase = ((((faz ? j : 0) - i) % 2) + 2) % 2, segura = 1.05; // logo após lançar, volta vazia para fora
      const dentro = fase < 2 - segura ? 1 - suave(fase / (2 - segura)) : suave((fase - (2 - segura)) / segura);
      const fundo = fase >= 2 - segura ? Math.sin(((fase - (2 - segura)) / segura) * Math.PI) : -0.3 * Math.sin((fase / (2 - segura)) * Math.PI);
      const [z, y] = lugarDaMao(s, dentro);
      m[i] = mao({ esp: 'raiz', x: XM, y: y - 0.13 * fundo - 0.1, z, rx: 0, rz: -1.35, dobra: 0.35, abre: 0.6, polegar: 0.2 });
    }
    for (let k = 0; k < 3; k++) {
      const bo = bols[k];
      bo.visible = c > 0.1;
      if (!faz) { const i = k % 2, s = i ? -1 : 1; bo.position.set(XM + 0.13, YM + (k === 2 ? 0.13 : 0), s * 0.5); if (c < 0.6) m[i] = mao({ esp: 'raiz', x: XM, y: YM - 0.1, z: s * 0.52, rz: -1.35, dobra: 0.4, abre: 0.6 }); continue; }
      let lance = Math.floor(j); while (((lance % 3) + 3) % 3 !== k) lance--;
      const s = (j - lance) * BATIDA, deMao = ((lance % 2) + 2) % 2 ? -1 : 1, u = s / VOO;
      if (lance < 0) { bo.position.set(XM + 0.13, YM, (k % 2 ? -1 : 1) * 0.5); continue; }
      if (u < 1) bo.position.set(XM + 0.13, YM + 4 * 1.12 * u * (1 - u), misturar(deMao * 0.2, -deMao * 0.52, u));
      else { const q = suave((s - VOO) / (3 * BATIDA - VOO)); bo.position.set(XM + 0.13, YM - 0.13 * Math.sin(q * Math.PI), misturar(-deMao * 0.52, -deMao * 0.2, q)); }
      bo.rotation.set(s * 7, s * 4, 0);
    }
  } else {
    const u = c - FIM_LANCES, caiu = QUEDAS.filter((q) => c >= q).length;
    // joga as três para cima e abre os braços: ta-dá!
    const pose = suave(u / 0.12) * (1 - suave((c - QUEDAS[2] - 0.05) / 0.12));
    for (const i of [0, 1]) m[i] = levar(m[i], aberto(i ? -1 : 1, 0.45, 0.72), pose);
    fazerCara(p, CARAS.feliz); encarar(x); p.lx = 0.1;
    for (let k = 0; k < 3; k++) {
      const bo = bols[k], q = QUEDAS[k], sobe = u * 7.5, falta = q - c;
      if (falta > 0.45 && YM + sobe < 6) { bo.visible = true; bo.position.set(XM - 0.4 * Math.min(1, u * 2), YM + sobe, (k - 1) * 0.16 * Math.max(0, 1 - u)); }
      else if (falta <= 0.45 && falta > 0) { bo.visible = true; bo.position.set(0.02, b.corpo.position.y + 1.22 + falta * 9, 0.05); }
      else if (falta <= 0) {
        // bate na cabeça e quica para fora
        const w = -falta, dir = [1, -1, 0.3][k];
        bo.visible = w < 1.1; const y0 = 2.65 - k * 0.42, y = y0 + 3.2 * w - 9 * w * w;
        bo.position.set(0.3 + w * 1.5, y > 0.08 ? y : 0.08 + 0.2 * Math.abs(Math.sin((w - 0.7) * 9)) * Math.exp(-(w - 0.7) * 4), 0.05 + dir * w * 1.7);
      }
    }
    if (caiu) {
      const w = c - QUEDAS[caiu - 1];
      p.alt = [0, 0.86, 0.48, 0.03][caiu]; p.freio = caiu === 3 ? 0.75 : 0.12; p.cabAperta = 1 - 0.2 * Math.exp(-w * 14) * Math.cos(w * 40);
      fazerCara(p, caiu < 3 ? CARAS.semgraca : CARAS.tedio, 1); p.palpE = p.palpD = w < 0.1 ? 0 : [0, 0.95, 0.7, 0.4][caiu]; p.olhoY = caiu === 1 ? 0.9 : 0;
      p.lx = 0;
    }
    if (caiu >= 1) for (const i of [0, 1]) m[i] = levar(aberto(i ? -1 : 1, [0, 0.35, 0.1, 0][caiu], 0.6), m[i], suave((c - QUEDAS[2]) / 0.1));
    if (caiu < 3) for (const i of [0, 1]) if (caiu) m[i] = aberto(i ? -1 : 1, 0.45 - caiu * 0.16, 0.72);
    if (caiu === 3) {
      // a tampa fecha sozinha; depois de um tempo sai só um polegar
      const w = c - QUEDAS[2];
      p.tampa = trilha(w, 0.2, 1, 0.42, 0, 1.0, 0, 1.12, 0.34, 1.9, 0.34, 2.05, 1);
      const sai = suave((w - 1.05) / 0.16);
      const some = mao({ esp: 'caixa', x: 0.2, y: 0.5, z: 0.12, rz: -0.2, dobra: 1 });
      m[1] = { ...some, z: -0.12 };
      m[0] = levar(some, mao({ esp: 'caixa', x: 0.36, y: ALTURA_CAIXA + 0.24 + 0.03 * Math.sin(w * 9), z: 0.17, rx: 1.0, dobra: 1, polegar: 1 }), sai);
      if (w > 2.05) { p.alt = 1.22; fazerCara(p, CARAS.feliz); encarar(x); }
    }
    if (x.passou(QUEDAS[0]) || x.passou(QUEDAS[1]) || x.passou(QUEDAS[2])) b.empurrar(0, -6, 0);
  }
}

// ---------- 4. reclamando ----------
// Quer sair de cena batendo a tampa. A mola não deixa.
export const BATE1 = 3.55, VOLTA1 = 4.15, BATE2 = 5.65, VOLTA2 = 7.65;
function reclamando(x: Contexto): void {
  const { p, m, c, b } = x;
  encarar(x);
  const discute = janela(c, 0.1, 2.35, 0.15), bico = janela(c, 2.45, BATE1 - 0.2, 0.12);
  if (c < BATE1 - 0.15) {
    fazerCara(p, CARAS.bravo);
    // dedo em riste, no ritmo das sílabas
    const f = c * TAU * 2.55;
    p.lx = 0.3 * discute + 0.05 * Math.sin(f) * discute; p.alt = 1.3 + 0.05 * Math.sin(f * 2) * discute; p.cabT = 0.13 * Math.sin(f * 0.5) * discute; p.cabP += 0.08 * Math.sin(f) * discute;
    p.s2r = 0.3 * Math.max(0, Math.sin(c * TAU * 2.55)) * discute;
    m[0] = levar(m[0], mao({ x: 0.34 + 0.12 * Math.sin(f), y: 0.42 + 0.1 * Math.sin(f), z: 0.74, rx: 0.25 + 0.22 * Math.sin(f), rz: -0.3 - 0.45 * Math.sin(f), dobra: 1, aponta: 1, polegar: 1 }), discute);
    m[1] = levar(m[1], mao({ x: 0.1, y: -0.05, z: -0.3, rx: 2.0, ry: 0, rz: -0.3, dobra: 0.9, polegar: 0.8 }), discute);
    if (bico > 0) {
      // cruza os braços, vira a cara e empina o nariz
      cruzar(m, bico);
      p.cabY = misturar(p.cabY, -0.95, bico); p.cabP = misturar(p.cabP, 0.3, bico); p.palpE = p.palpD = misturar(p.palpE, 0.02, bico); p.boca = misturar(p.boca, 0.02, bico); p.sobE = p.sobD = misturar(p.sobE, 0.5, bico); p.lx = 0;
    }
    return;
  }
  // desce e bate a tampa; a mola devolve
  const some = (t0: number, t1: number) => trilha(c, t0 - 0.15, 0, t0, 1, t1, 1, t1 + 0.001, 0);
  const d1 = some(BATE1, VOLTA1), d2 = some(BATE2, VOLTA2), dentro = Math.max(d1, d2);
  p.alt = misturar(1.3, 0.02, dentro);
  if (c < BATE2 + 0.2) fazerCara(p, CARAS.bravo);
  p.tampa = Math.min(trilha(c, BATE1 - 0.05, 1, BATE1 + 0.06, 0, VOLTA1, 0, VOLTA1 + 0.01, 1), trilha(c, BATE2 - 0.05, 1, BATE2 + 0.06, 0, VOLTA2, 0, VOLTA2 + 0.01, 1));
  if (dentro > 0.5) { for (const i of [0, 1]) m[i] = mao({ esp: 'caixa', x: 0.1, y: 0.5, z: (i ? -1 : 1) * 0.15, dobra: 1 }); }
  if (c < VOLTA1 && c > BATE1) p.s1r = 0.42 * Math.max(0, Math.sin((c - BATE1) * TAU * 3.2)); // o pé continua reclamando
  if (x.passou(VOLTA1)) b.empurrar(0, 6, 0);
  if (c >= VOLTA1 && c < BATE2 - 0.15) {
    const u = c - VOLTA1;
    fazerCara(p, CARAS.bravo); p.vib = 0.9 * Math.exp(-u * 2); cruzar(m, 1);
    p.palpE = p.palpD = 0.6;
    // de braços cruzados, finge que foi de propósito; só os olhos conferem a plateia
    p.cabY = -0.55; p.olhoX = trilha(u, 0.55, -0.4, 0.65, 1.1, 1.1, 1.1, 1.2, -0.3); p.chY = 0.5 * Math.max(0, Math.sin(Math.min(1, u / 0.5) * Math.PI));
  }
  if (c >= BATE2 && c < VOLTA2) {
    // segunda tentativa: segura a tampa por dentro com as pontas dos dedos
    const u = c - BATE2, luta = suave((u - 0.3) / 0.2) * (1 - suave((c - VOLTA2 + 0.3) / 0.06)), f = Math.sin(c * 47) * luta;
    p.tampa = Math.max(0, 0.06 + 0.05 * Math.sin(c * 31)) * luta; p.bRola = 0.028 * f; p.by = 0.02 * Math.abs(f); p.bAperta = 1 + 0.05 * luta * Math.sin(c * 23);
    p.s1r = 0.25 * luta * Math.max(0, Math.sin(c * 40)); p.s2r = 0.25 * luta * Math.max(0, -Math.sin(c * 40));
    if (luta > 0.05) for (const i of [0, 1]) m[i] = mao({ esp: 'caixa', x: 0.5, y: ALTURA_CAIXA + 0.06 + 0.03 * f, z: (i ? -1 : 1) * 0.24, rz: -1.9, dobra: 0.75, abre: 0.2, polegar: 1 });
  }
  if (x.passou(VOLTA2)) b.empurrar(0.5, 15, 0.6);
  if (c >= VOLTA2) {
    const u = c - VOLTA2, tomba = suave((u - 1.05) / 0.35) * (1 - suave((c - 11.35) / 0.35));
    fazerCara(p, CARAS.panico, 1 - suave((u - 0.7) / 0.25)); fazerCara(p, CARAS.cansado, suave((u - 0.8) / 0.3) * (1 - suave((c - 11.4) / 0.3)));
    p.vib = 1.2 * Math.exp(-u * 1.5) * (1 - tomba); p.chY = 1.5 * Math.max(0, Math.sin(Math.min(1, u / 0.95) * Math.PI)); p.chT = u < 0.95 ? u * 6.6 : 0;
    // desiste: a mola amolece e ele fica pendurado para fora da caixa
    p.lx = 0.86 * tomba; p.alt = misturar(1.3, 0.94, tomba); p.freio = 0.55 * tomba; p.inclina = -0.62 * tomba; p.cabP = misturar(p.cabP, 0.35, tomba); p.cabT = 0.12 * tomba;
    const solta = mao({ esp: 'raiz', x: 1.22, y: 0.5, z: 0.38, rz: -2.9, dobra: 0.25, abre: 0.3 });
    if (tomba > 0) { m[0] = levar(aberto(1, 0.2, 0.6), solta, tomba); m[1] = levar(aberto(-1, 0.2, 0.6), { ...solta, z: -0.38, x: 1.16 }, tomba); }
    if (u < 1.05) for (const i of [0, 1]) m[i] = mao({ x: 0.1, y: 0.75, z: (i ? -1 : 1) * 0.6, rx: (i ? -1 : 1) * 0.5, abre: 1, dobra: 0 });
    if (tomba > 0.5) p.olhoY = 0.4;
  }
}
function cruzar(m: PoseMao[], k: number): void {
  m[0] = levar(m[0], mao({ x: 0.36, y: 0.13, z: -0.17, rx: -1.5, rz: -0.25, dobra: 0.7, polegar: 0.7 }), k);
  m[1] = levar(m[1], mao({ x: 0.42, y: 0.05, z: 0.17, rx: 1.5, rz: -0.25, dobra: 0.7, polegar: 0.7 }), k);
}

// ---------- 5. a piada só dele ----------
// Dá corda em si mesmo, a música chega na hora do susto e... nada. A mola dispara na hora errada.
export const CORDA = [1.35, 4.75], SEGUNDO = 5.35, ESPIA = 7.35, SAI = 8.75, BOING = 10.55, AGARRA = 12.0, SOLTA = 12.75, RECOLHE = 13.6;
/** Voltas da manivela: acelera no meio e quase para no fim. */
export const voltasDaCorda = (c: number) => {
  const u = limitar((c - CORDA[0]) / (CORDA[1] - CORDA[0]), 0, 1);
  return 3.75 * (u < 0.7 ? u / 0.8 : 0.875 + (0.125 * Math.sin(((u - 0.7) / 0.3) * Math.PI * 0.5)));
};
function piada(x: Contexto): void {
  const { p, m, c, b } = x;
  const guardada = (s: number) => mao({ esp: 'caixa', x: 0.15, y: 0.55, z: s * 0.14, rz: -0.3, dobra: 1 });
  m[0] = guardada(1); m[1] = guardada(-1);
  p.alt = 0.02; p.tampa = 0; p.manivela = voltasDaCorda(c) * TAU;
  // 1. sai uma mão, tateia a caixa, acha a manivela e dá corda
  const fresta = trilha(c, 0.35, 0, 0.5, 0.13, 5.75, 0.13, 5.9, 0);
  p.tampa = fresta;
  if (c > 0.4 && c < 5.85) {
    const ang = p.manivela, punho = { x: 0.02 - Math.sin(ang) * 0.2, y: 0.5 - Math.cos(ang) * 0.2 };
    const naBorda = mao({ esp: 'caixa', x: 0.12, y: ALTURA_CAIXA + 0.08, z: 0.56, rx: 1.75, rz: 0, dobra: 0.3 }); // dedos para fora, sobre a lateral
    const tateia = mao({ esp: 'caixa', x: 0.12 + 0.17 * Math.sin((c - 0.75) * 15), y: 0.8 - 0.1 * suave((c - 0.8) / 0.4), z: 0.6, rx: 2.7, rz: 0, dobra: 0.35 + 0.25 * Math.sin((c - 0.75) * 30), abre: 0.7 });
    const pega = mao({ esp: 'caixa', x: punho.x, y: punho.y + 0.12, z: 0.74, rx: 2.95, dobra: 0.92, polegar: 0.9 });
    let h = levar(guardada(1), naBorda, suave((c - 0.42) / 0.14));
    h = levar(h, tateia, suave((c - 0.68) / 0.12));
    h = levar(h, pega, suave((c - 1.14) / 0.12));
    // um dedo: "peraí"
    h = levar(h, mao({ esp: 'caixa', x: 0.5, y: ALTURA_CAIXA + 0.3 + 0.035 * Math.sin((c - 4.95) * 22) * janela(c, 5.0, 5.35, 0.08), z: 0.5, rx: 0.12, rz: 0, dobra: 1, aponta: 1, polegar: 1 }), suave((c - 4.82) / 0.14));
    h = levar(h, guardada(1), suave((c - 5.55) / 0.15));
    m[0] = h;
    p.bRola = 0.018 * Math.sin(p.manivela * 2) * janela(c, CORDA[0], CORDA[1]);
  }
  // 2. silêncio. um pezinho impaciente
  p.s2r = 0.4 * (janela(c, 6.55, 6.62, 0.07) + janela(c, 6.85, 6.92, 0.07));
  // 3. espia pela fresta
  if (c > ESPIA - 0.1 && c < SAI) {
    const k = trilha(c, ESPIA, 0, ESPIA + 0.18, 1, 8.42, 1, 8.55, 0);
    p.tampa = 0.235 * k; p.alt = misturar(0.02, 0.4, k); p.lx = 0.06 * k;
    p.palpE = p.palpD = 1.05; p.riso = 0; p.boca = 0.02; p.sobE = 0.2; p.sobD = 0.7; p.raiva = -0.3;
    p.olhoX = trilha(c, 7.62, 0, 7.7, 1.1, 7.98, 1.1, 8.06, -1.1, 8.26, -1.1, 8.32, limitar(x.olhoY * 1.1, -1, 1)); p.olhoY = 0;
  }
  // 4. desiste do susto: abre a tampa com a mão e dá de ombros
  if (c >= SAI && c < BOING) {
    const u = c - SAI, sobe = suave(u / 0.45), ombros = janela(c, 9.75, 10.7, 0.16);
    p.tampa = suave(u / 0.35); p.alt = misturar(0.1, 0.92, sobe) + 0.1 * ombros; p.freio = 0.8;
    encarar(x, sobe); fazerCara(p, CARAS.semgraca, sobe); p.cabT = 0.17 * ombros; p.cabP += 0.03;
    m[0] = { ...m[0], ...mao({ esp: 'caixa', x: 0.47, y: ALTURA_CAIXA + 0.055, z: 0.3, rz: -1.72, dobra: 0.42 }) }; m[1] = { ...m[0], z: -0.3 };
    for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = levar(m[i], mao({ x: 0.36, y: 0.2, z: s * 0.6, rx: s * 1.15, ry: 0, rz: -0.95, dobra: 0.05, abre: 0.8, polegar: 0 }), ombros); }
  }
  // 5. BÓING no meio do gesto. O chapéu fica parado no ar
  if (x.passou(BOING)) { b.empurrar(0, 24, 1.2); }
  if (c >= BOING && c < RECOLHE + 0.4) {
    const u = c - BOING, seg = janela(c, AGARRA, SOLTA, 0.07);
    p.tampa = 1; p.alt = trilha(u, 0, 2.6, 0.16, 2.3, 0.6, 1.35);
    p.vib = 2.6 * Math.exp(-u * 0.42) * (1 - seg);
    fazerCara(p, CARAS.panico, 1 - suave((u - 1.1) / 0.2));
    p.olhoX = 0.5 * Math.sin(u * 21) * (1 - suave((u - 1.2) / 0.2)); p.olhoY = 0.4 * Math.cos(u * 23) * (1 - suave((u - 1.2) / 0.2));
    // a cabeça vai, o chapéu espera e cai atrasado
    p.chY = u < 1.3 ? Math.max(0, (u < 0.14 ? 0 : 0.1 + 1.55 * Math.sin(Math.min(1, (u - 0.14) / 1.0) * Math.PI))) : 0; p.chT = u > 0.14 && u < 1.14 ? (u - 0.14) * 6.28 : 0;
    for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = mao({ x: 0.1, y: 0.5 + 0.45 * Math.cos(u * 17 + i), z: s * 0.72, rx: s * (0.5 + 0.7 * Math.sin(u * 19 + i * 2)), abre: 1, dobra: 0 }); }
    if (c > AGARRA - 0.12) {
      // agarra a mola: para. solta: volta sozinha
      fazerCara(p, CARAS.desconfiado, seg); p.freio = seg; encarar(x, 0.6 * (1 - seg)); if (seg > 0.4) { p.cabP = -0.35; p.olhoY = -0.8; }
      const pega = (s: number) => mao({ x: 0.2, y: -0.17, z: s * 0.17, rx: -s * 1.3, rz: -0.5, dobra: 0.75, polegar: 0.6 });
      const k = suave((c - AGARRA + 0.12) / 0.12) * (1 - suave((c - SOLTA) / 0.1));
      m[0] = levar(m[0], pega(1), k); m[1] = levar(m[1], pega(-1), k);
      if (c > SOLTA) { fazerCara(p, CARAS.cansado, 0.9); encarar(x); p.vib = 1.5 * Math.exp(-(c - SOLTA) * 0.8); m[0] = levar(aberto(1, 0.0, 0.5), m[0], 0); m[1] = levar(aberto(-1, 0.0, 0.5), m[1], 0); }
    }
    if (x.passou(SOLTA)) b.empurrar(1.5, 1.5, 4);
  }
  // 6. desce, a tampa fecha, e a caixa continua fazendo bóing
  if (c >= RECOLHE) {
    const u = c - RECOLHE, k = suave(u / 0.4);
    p.alt = misturar(1.35, 0.02, k); p.vib *= 1 - k; p.freio = k; p.tampa = trilha(u, 0.3, 1, 0.5, 0); fazerCara(p, CARAS.cansado);
    m[0] = levar(m[0], guardada(1), k); m[1] = levar(m[1], guardada(-1), k);
    const r = c - 14.35;
    if (r > 0) { const am = Math.exp(-r * 2.1), pulo = Math.abs(Math.sin(r * 9.2)); p.by = 0.17 * pulo * am; p.bAperta = 1 + 0.13 * Math.sin(r * 18.4) * am; p.bRola = 0.09 * Math.sin(r * 9.2) * am; p.s1r = 0.4 * pulo * am; p.s2r = 0.4 * pulo * am; }
  }
}

// ---------- abertura ----------
/** Escondido na caixa, esperando alguém tocar. Não se aguenta e espia. */
function guardado(x: Contexto): void {
  const { p, m, c } = x, k = trilha(c, 2.5, 0, 2.75, 1, 4.7, 1, 4.82, 0);
  m[0] = mao({ esp: 'caixa', x: 0.15, y: 0.55, z: 0.14, dobra: 1 }); m[1] = { ...m[0], z: -0.14 };
  p.tampa = 0.235 * k; p.alt = misturar(0.02, 0.4, k); p.lx = 0.06 * k; p.freio = 0.8;
  p.s1r = 0.4 * (janela(c, 1.1, 1.16, 0.07) + janela(c, 1.4, 1.46, 0.07) + janela(c, 5.6, 5.66, 0.07));
  p.palpE = p.palpD = c > 4.05 && c < 4.16 ? 0 : 1.05; p.riso = 0; p.boca = 0.02; p.sobE = 0.2; p.sobD = 0.7;
  p.olhoX = trilha(c, 2.9, 0, 3.0, 1.1, 3.3, 1.1, 3.4, -1.1, 3.75, -1.1, 3.85, limitar(x.olhoY * 1.1, -1, 1)); p.olhoY = 0;
  p.bRola = 0.02 * Math.sin(c * 55) * janela(c, 6.1, 6.5, 0.1);
}
function surpresa(x: Contexto): void {
  const { p, m, c, b } = x;
  if (x.passou(0.02)) b.empurrar(0, 21, 0);
  p.alt = trilha(c, 0, 2.2, 0.15, 2.0, 0.55, REPOUSO); p.vib = 2 * Math.exp(-c * 1.3); encarar(x);
  p.chY = 1.1 * Math.max(0, Math.sin(Math.min(1, c / 0.75) * Math.PI)); p.chT = c < 0.75 ? c * 8.4 : 0;
  fazerCara(p, CARAS.feliz); fazerCara(p, { palpE: 1.2, palpD: 1.2, boca: 0.95 }, 1 - suave((c - 0.6) / 0.3));
  const k = 1 - suave((c - 2.4) / 0.4);
  for (const i of [0, 1]) m[i] = levar(m[i], aberto(i ? -1 : 1, 0.55 + 0.1 * Math.sin(c * 14 + i), 0.72), k);
}

// ---------- os dois juntos ----------
// Ele prega o susto da vida dele. Ela responde. Ele oferece amizade. Ela aceita o nariz.
function encontro(x: Contexto): void {
  const { p, m, c, b } = x;
  const guardada = (s: number) => mao({ esp: 'caixa', x: 0.15, y: 0.55, z: s * 0.14, rz: -0.3, dobra: 1 });
  const paraEla = (k = 1) => { p.cabY = misturar(p.cabY, x.outroY * 0.85, k); p.cabP = misturar(p.cabP, x.outroP * 0.5, k); p.olhoX = misturar(p.olhoX, limitar(x.outroY * 0.5, -1, 1), k); p.olhoY = misturar(p.olhoY, limitar(x.outroP, -1, 1), k); };
  if (c < E.bu) {
    // escondido. Só os sapatos aparecem, e um deles não aguenta ficar parado
    m[0] = guardada(1); m[1] = guardada(-1);
    p.alt = 0.02; p.tampa = 0.05 * janela(c, 3.75, 4.15, 0.08);
    p.s1r = 0.42 * (janela(c, E.pezinho, E.pezinho + 0.05, 0.07) + janela(c, E.pezinho + 0.24, E.pezinho + 0.29, 0.07));
    p.bRola = 0.012 * Math.sin(c * 60) * janela(c, 4.4, E.bu, 0.1);
    return;
  }
  if (x.passou(E.bu)) b.empurrar(0, 19, 0);
  const [l1, l2, l3] = E.latidos, contra = (f: number) => b.empurrar(-Math.cos(x.outroY) * f, 1.5, -Math.sin(x.outroY) * f);
  p.alt = 1.3;
  if (c < l1) {
    // BU! e uma risada comprida demais
    const u = c - E.bu, bu = 1 - suave((u - 0.5) / 0.2), ri = janela(c, E.ri, l1 - 0.05, 0.15), f = c * TAU * 3.5;
    p.alt = misturar(1.75, 1.3, suave(u / 0.5)); p.vib = 1.5 * Math.exp(-u * 1.4); paraEla(1 - 0.5 * ri);
    fazerCara(p, CARAS.feliz); p.palpE = p.palpD = misturar(0.85, 1.25, bu); p.boca = misturar(0.5, 0.95, bu);
    p.chY = 0.7 * Math.max(0, Math.sin(Math.min(1, u / 0.6) * Math.PI));
    for (const i of [0, 1]) m[i] = levar(m[i], mao({ x: 0.25, y: 0.62, z: (i ? -1 : 1) * 0.66, rx: (i ? -1 : 1) * 0.45, abre: 1, dobra: 0.05 }), bu);
    if (ri > 0) {
      // aponta para ela e segura a barriga
      p.lx = 0.12 * Math.sin(f) * ri; p.cabP += (0.22 + 0.12 * Math.sin(f)) * ri; p.cabT = 0.12 * Math.sin(f * 0.5) * ri; fazerCara(p, { palpE: 0.35, palpD: 0.35, aperta: 1, sobE: 0.9, sobD: 0.9 }, ri);
      m[0] = levar(m[0], mao({ x: 0.5, y: 0.3 + 0.05 * Math.sin(f), z: 0.7, rx: 0.95, rz: -0.8, dobra: 1, aponta: 1, polegar: 1 }), ri);
      m[1] = levar(m[1], mao({ x: 0.33, y: 0.04, z: -0.12, rx: -0.2, rz: -1.2, dobra: 0.5 }), ri);
    }
  } else if (c < E.convite) {
    // cada latido o derruba para trás
    const n = c < l2 ? 0 : c < l3 ? 1 : 2, u = c - E.latidos[n], calma = suave((c - 8.35) / 0.4);
    if (x.passou(l1)) contra(8); if (x.passou(l2)) contra(11); if (x.passou(l3)) contra(16);
    paraEla(1); fazerCara(p, n ? CARAS.panico : CARAS.susto); fazerCara(p, CARAS.semgraca, calma);
    p.vib = (0.7 + 0.5 * n) * Math.exp(-u * 1.6) * (1 - calma);
    p.chY = n < 2 ? 0.4 * Math.max(0, Math.sin(Math.min(1, u / 0.4) * Math.PI)) : 1.6 * Math.max(0, Math.sin(Math.min(1, u / 0.95) * Math.PI)); p.chT = n === 2 && u < 0.95 ? u * 6.6 : 0;
    for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = levar(mao({ x: 0.5, y: 0.35 + 0.1 * Math.sin(c * 21 + i), z: s * 0.5, rx: s * 0.3, rz: -0.1, abre: 1, dobra: 0 }), m[i], calma); }
    if (c > 8.85) p.olhoX = trilha(c, 8.85, p.olhoX, 8.95, limitar(x.olhoY, -1, 1), 9.2, limitar(x.olhoY, -1, 1), 9.3, p.olhoX);
  } else if (c < E.solta) {
    // oferece a mão. Ela tem outros planos
    const oferta = janela(c, E.convite, E.morde - 0.2, 0.2), perto = suave((c - E.aproxima) / 0.6), presa = c >= E.morde;
    paraEla(1); fazerCara(p, CARAS.semgraca); fazerCara(p, { boca: 0.35, riso: 0.9, torta: 0 }, oferta * (1 - perto));
    p.lx = -0.14 * perto; p.cabT = 0.12 * Math.sin(c * 7) * oferta * (1 - perto); p.freio = 0.5;
    m[0] = levar(m[0], mao({ x: 0.55, y: 0.18 + 0.05 * Math.sin(c * 9), z: 0.6, rx: 0.95, rz: -1.0, abre: 0.5, dobra: 0.02, polegar: 0 }), oferta);
    if (perto > 0.3 && !presa) { fazerCara(p, { palpE: 1.15, palpD: 1.15, sobE: 0.9, sobD: 0.9, raiva: -0.7, boca: 0.03, riso: 0.1 }, suave((c - 10.6) / 0.2)); p.olhoX = 0; p.olhoY = -0.5 * perto; }
    if (presa) {
      fazerCara(p, CARAS.panico); p.boca = 0.7; p.olhoX = 0.2 * Math.sin(c * 31); p.lx = 0;
      for (const i of [0, 1]) { const s = i ? -1 : 1; m[i] = mao({ x: -0.25 + 0.1 * Math.sin(c * 25 + i * 2), y: 0.35, z: s * 0.6, rx: s * 0.9, rz: 0.6, abre: 1, dobra: 0 }); }
    }
  } else {
    // sem nariz
    const u = c - E.solta, procura = janela(c, E.procura, E.encara, 0.12), encaraK = suave((c - E.encara) / 0.2), n = c - E.novo;
    if (x.passou(E.solta)) b.empurrar(3, 5, -2);
    p.nariz = n < 0 ? 0 : trilha(n, 0, 0, 0.1, 1.75, 0.22, 0.75, 0.32, 1.2, 0.42, 1);
    p.vib = 1.8 * Math.exp(-u * 1.1); paraEla(1 - suave((c - E.procura + 0.05) / 0.3));
    fazerCara(p, CARAS.panico, 1 - suave((u - 0.6) / 0.25)); fazerCara(p, CARAS.susto, 0.7 * procura); p.pupila = misturar(p.pupila, 0.8, procura);
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, bate = Math.sin(c * 22 + i * Math.PI);
      m[i] = levar(u < 0.7 ? mao({ x: 0.2, y: 0.5 + 0.3 * Math.cos(u * 17 + i), z: s * 0.7, rx: s * 0.6, abre: 1, dobra: 0 }) : m[i], mao({ esp: 'cabeca', x: 0.44, y: -0.12 + 0.03 * bate, z: s * (0.1 + 0.03 * bate), rx: -s * 0.35, rz: 0.15, dobra: 0.3, abre: 0.3 }), procura);
    }
    if (procura > 0) { p.olhoX = 0; p.olhoY = -0.9; p.cabP = -0.1 * procura; }
    if (c > E.encara - 0.1) {
      encarar(x, encaraK); fazerCara(p, CARAS.tedio, encaraK);
      if (n > 0) { fazerCara(p, CARAS.susto, 1 - suave((n - 0.35) / 0.15)); fazerCara(p, CARAS.feliz, suave((n - 0.4) / 0.2)); p.chY = 0.35 * Math.max(0, Math.sin(Math.min(1, n / 0.4) * Math.PI)); }
      const alegre = suave((n - 0.45) / 0.2); for (const i of [0, 1]) m[i] = levar(m[i], aberto(i ? -1 : 1, 0.35), alegre);
    }
    if (x.passou(E.novo)) b.empurrar(-2.5, 4, 0);
  }
}

export const ANIMACOES: Record<AnimPalhaco, (x: Contexto) => void> = { parado, andando, trabalhando, reclamando, piada, encontro, guardado, surpresa, solto: () => {} };
