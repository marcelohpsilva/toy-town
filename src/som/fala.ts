// Brinquedês: planeja sílabas inventadas. O mesmo plano vira som (voz.ts) e mexe a boca do boneco.
import { limitar, sorteio, suave, TAU } from '../nucleo/matematica';
import { ehFalaNova, falaDaTurma, type FalaNova } from './turma';

export type Vogal = 'a' | 'é' | 'ê' | 'i' | 'ó' | 'ô' | 'u' | 'ã' | 'm';
export type Consoante = '' | 'h' | 'p' | 'b' | 't' | 'd' | 'k' | 'g' | 'm' | 'n' | 'l' | 'r' | 's' | 'x' | 'f' | 'v' | 'nh';

export interface Silaba {
  /** Início e duração, em segundos. */
  t: number; d: number;
  c: Consoante; v: Vogal; v2?: Vogal;
  /** Tom no começo e no fim, em hertz. */
  f0: number; f1: number;
  forca: number;
  /** 0 = voz limpa, 1 = só sopro. */
  sopro?: number;
  /** Tremor de tom: profundidade (fração) e velocidade (hertz). */
  tremor?: number; vel?: number;
  /** Rouquidão de quem está bravo. */
  raspa?: number;
}

/** Bipes do robô: mesma ideia, mas em notas de uma escala, porque ele faz questão de ser educado. */
export type FalaDoRobo = 'bipOi' | 'bipDuvida' | 'bipSusto' | 'bipDesculpa' | 'bipDiscurso' | 'bipDerrete' | 'bipReclama' | 'bipRapido' | 'bipContente' | 'bipBravo' | 'bipMomento' | 'bipSuspiro';
/** O urso fala devagar, com metade da boca, e às vezes não termina. */
export type FalaDoUrso = 'urOi' | 'urHum' | 'urAcordou' | 'urBocejo' | 'urQueixa' | 'urTudoBem' | 'urAh' | 'urNhom' | 'urContente' | 'urUe' | 'urForca' | 'urSonho' | 'urRisada';
export type TipoFala = FalaDoRobo | FalaDoUrso | FalaNova | 'risada' | 'risadinha' | 'resmungo' | 'hunf' | 'suspiro' | 'grito' | 'ue' | 'cantarola' | 'tada' | 'opa' | 'ai' | 'dica' | 'panico' | 'soluco' | 'bronca' | 'nanao';
export interface Fala { tipo: TipoFala; dur: number; silabas: Silaba[] }

const ABERTURA: Record<Vogal, [number, number]> = {
  a: [0.95, 1.05], é: [0.75, 1.12], ê: [0.5, 1.15], i: [0.32, 1.25], ó: [0.75, 0.78], ô: [0.55, 0.62], u: [0.35, 0.5], ã: [0.6, 0.95], m: [0.02, 0.85],
};

/** Boca no instante u da fala: quanto abre, largura e se há voz. */
export function bocaDaFala(f: Fala, u: number): { abre: number; larga: number; voz: number } {
  for (const s of f.silabas) {
    if (u < s.t - 0.02 || u > s.t + s.d) continue;
    const k = limitar((u - s.t) / s.d, 0, 1), [a1, l1] = ABERTURA[s.v], [a2, l2] = ABERTURA[s.v2 ?? s.v];
    const fecha = suave((u - s.t + 0.02) / 0.05) * (1 - suave((k - 0.72) / 0.28) * 0.75);
    return { abre: (a1 + (a2 - a1) * k) * fecha * limitar(0.5 + s.forca * 0.5, 0, 1), larga: l1 + (l2 - l1) * k, voz: 1 };
  }
  return { abre: 0.03, larga: 1, voz: 0 };
}

/** Jeito da risada: tom de baixo e de cima, tempo de cada "há", quanto dele tem voz, e sopro. */
export const RISADA = { base: 290, alto: 750, passo: 0.142, cheio: 0.86, sopro: 0.3, escorrega: 0.6 };

const escolher = <T>(R: () => number, l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(R() * l.length))];

/** Fita com a pilha no fim: até `de` anda normal, depois arrasta até quase parar em `ate`. Diz a velocidade em cada instante. */
export const FITA = { de: 1.95, ate: 3.95 };
export const velocidadeDaFita = (t: number): number => { const u = limitar((t - FITA.de) / (FITA.ate - FITA.de), 0, 1); return Math.max(0.05, (1 - u) ** 1.35); };

const PENTA = [0, 2, 4, 7, 9];
/** Bipes por grau da escala: 0 é o dó, 5 é o dó de cima. */
function biparFala(tipo: FalaDoRobo, R: () => number): Fala {
  const s: Silaba[] = [], base = 440 * 2 ** (Math.floor(R() * 4) / 12), nota = (g: number) => base * 2 ** ((12 * Math.floor(g / 5) + PENTA[((g % 5) + 5) % 5]) / 12);
  let t = 0.01;
  const cons: Consoante[] = ['b', 'p', 'd', 't', 'b', 'g'], vog: Vogal[] = ['i', 'é', 'ó', 'u', 'a', 'ê'];
  const bip = (g: number, d: number, forca = 0.8, mais: Partial<Silaba> = {}) => { const f = nota(g); s.push({ t, d: d * 0.86, c: escolher(R, cons), v: escolher(R, vog), f0: f, f1: f, forca, ...mais }); t += d; };
  const frase = (gs: readonly number[], d: number, ultima = 2.2, mais: Partial<Silaba> = {}) => gs.forEach((g, i) => bip(g, d * (i === gs.length - 1 ? ultima : 1), 0.72 + 0.2 * (i % 2 ? 0 : 1), mais));
  const pausa = (d: number) => { t += d; };
  switch (tipo) {
    case 'bipOi': frase(escolher(R, [[0, 2, 5], [2, 0, 4], [0, 4, 2, 5], [4, 2, 6], [0, 0, 5]] as const), 0.1); break;
    case 'bipDuvida': frase(escolher(R, [[2], [0, 2], [2, 1]] as const), 0.1, 1); { const f = nota(3); s.push({ t, d: 0.09, c: 'b', v: 'i', f0: f, f1: f, forca: 0.8 }, { t: t + 0.09, d: 0.15, c: '', v: 'i', f0: nota(6), f1: nota(6), forca: 0.85 }); t += 0.27; } break;
    case 'bipSusto': bip(8, 0.055, 1, { c: 'p', v: 'i' }); bip(5 + Math.floor(R() * 3), 0.055, 0.9, { v: 'i' }); bip(9, 0.12, 1, { c: 'p', v: 'i' }); break;
    case 'bipDesculpa': frase([5, 4, 3], 0.095, 1.5); pausa(0.05); frase([4, 3, 2], 0.095, 1.5); pausa(0.05); frase(escolher(R, [[2, 1, 0], [1, 2, 0], [2, 0, 0]] as const), 0.105, 2.6); break;
    case 'bipMomento': frase(escolher(R, [[2, 2, 4, 2], [2, 4, 4, 2], [4, 2, 2, 4]] as const), 0.082, 2.4); break;
    case 'bipBravo': bip(-5, 0.1, 0.9, { raspa: 0.8, v: 'u', c: 'g' }); bip(-6, 0.3, 1, { raspa: 1, v: 'ô', c: 'b' }); break;
    case 'bipSuspiro': for (let i = 0; i < 9; i++) bip(5 - i, 0.07 + 0.012 * i, 0.8 - 0.05 * i, { c: i ? '' : 'h', v: i < 4 ? 'a' : 'u', sopro: 0.25 }); break;
    case 'bipContente': [0, 2, 4, 5].forEach((g) => bip(g, 0.075, 0.8)); bip(7, 0.46, 1, { v: 'a', c: 't', tremor: 0.02, vel: 9 }); break;
    case 'bipReclama': {
      // conta as queixas: cada uma um pouco mais alta, mais rápida e mais rouca
      [0.02, 0.4, 1.0, 1.62].forEach((quando, k) => { t = Math.max(t, quando); const n = [3, 5, 6, 7][k], sobe = [1, 2, 4, 6][k]; for (let i = 0; i < n; i++) bip(sobe + [0, 2, 1, 3, 2, 4, 1][(i + Math.floor(R() * 3)) % 7], [0.11, 0.1, 0.088, 0.075][k] * (i === n - 1 ? 1.5 : 1), 0.7 + 0.08 * k, { raspa: k * 0.2 }); });
      break;
    }
    case 'bipRapido': { const n = 30; for (let i = 0; i < n; i++) bip(5 + Math.floor(R() * 8), 0.082, 0.7 + 0.3 * R()); break; }
    case 'bipDiscurso': case 'bipDerrete':
      // discurso solene: frases que sobem um degrau e descansam na última nota
      frase([0, 0, 2], 0.15, 2.1); pausa(0.08); frase([4, 4, 2, 5], 0.14, 2.0); pausa(0.08); frase([5, 4, 5, 7, 6], 0.13, 2.2); pausa(0.06); frase([5, 4, 2, 4, 2, 1, 0], 0.14, 2.6);
      break;
  }
  return { tipo, dur: t, silabas: s };
}

/** A queixa do urso anda no ritmo do dedo dele, que balança cada vez mais devagar: devolve o instante de cada meia sacudida. */
export const RITMO_DA_QUEIXA = { dura: 2.75, pressa: 15 };
export const sacudida = (k: number): number => { const { dura: T, pressa } = RITMO_DA_QUEIXA; return T * (1 - Math.sqrt(Math.max(0, 1 - (k * Math.PI) / (pressa * T)))); };
function falaDoUrso(tipo: FalaDoUrso, R: () => number): Fala {
  const s: Silaba[] = [], v = (a: number) => 1 + (R() * 2 - 1) * a, k = v(0.07);
  let t = 0.01;
  const diz = (d: number, c: Consoante, vog: Vogal, f0: number, f1: number, forca = 0.8, mais: Partial<Silaba> = {}, resta = 0) => { s.push({ t, d, c, v: vog, f0: f0 * k, f1: f1 * k, forca, ...mais }); t += d + resta; };
  const grunhe: Consoante[] = ['b', 'm', 'g', 'b', 'n', 'v', 'd', 'l'], vog: Vogal[] = ['ô', 'ó', 'u', 'a', 'ô', 'ê'];
  switch (tipo) {
    case 'urOi': diz(0.2, '', 'ô', 142, 158, 0.75); diz(0.5, 'b', 'ó', 172, 112, 0.85, { v2: 'u', tremor: 0.02, vel: 5 }); break;
    case 'urHum': diz(0.5, 'h', 'm', 118, 176 * v(0.1), 0.75); break;
    case 'urAcordou': diz(0.17, 'h', 'ã', 262, 205, 1); t += 0.04; diz(0.12, 'g', 'ó', 190, 178, 0.8); diz(0.2, 'b', 'ó', 198, 150, 0.85, { v2: 'u' }); break;
    case 'urBocejo': {
      // sobe abrindo, treme lá em cima e desmonta
      const alto = 236 * v(0.09);
      diz(0.62, 'h', 'ô', 122, alto * 0.94, 0.7, { v2: 'a', sopro: 0.35 }); diz(0.66, '', 'a', alto * 0.95, alto * 0.86, 1, { v2: 'ó', sopro: 0.2, tremor: 0.03, vel: 5.5 }); diz(0.56, '', 'ó', alto * 0.85, 92, 0.8, { v2: 'u', sopro: 0.45 });
      break;
    }
    case 'urQueixa':
      // uma sílaba por sacudida de dedo: começa bravo e a corda acaba
      for (let i = 0; i < 13; i++) {
        const de = sacudida(i), ate = Math.min(RITMO_DA_QUEIXA.dura, sacudida(i + 1)), w = de / RITMO_DA_QUEIXA.dura, d = Math.min(0.62, ate - de), f = (i % 4 === 3 ? 196 : 172) * (1 - 0.42 * w) * v(0.06);
        s.push({ t: 0.01 + de, d: d * 0.95, c: i > 10 ? 'm' : escolher(R, grunhe), v: escolher(R, vog), v2: w > 0.5 ? 'u' : undefined, f0: f * 1.05 * k, f1: f * (0.95 - 0.16 * w) * k, forca: 0.95 - 0.5 * w, raspa: 0.45 * (1 - w), sopro: 0.7 * w * w });
        t = 0.01 + de + d;
      }
      break;
    case 'urTudoBem': diz(0.17, '', 'm', 150, 138, 0.7, {}, 0.05); diz(0.36, 'h', 'm', 132, 172, 0.75); if (R() < 0.6) { t += 0.08; diz(0.32, 'b', 'ó', 150, 116, 0.55, { v2: 'm', sopro: 0.3 }); } break;
    case 'urAh': diz(0.5, 'h', 'ã', 150, 232 * v(0.06), 0.9, { v2: 'a', sopro: 0.55, tremor: 0.03, vel: 12 }); break;
    case 'urNhom': diz(0.16, 'nh', 'ó', 128 * v(0.12), 150, 0.75, { v2: 'm' }); diz(0.14, 'm', 'm', 140, 112, 0.5); break;
    case 'urContente': diz(0.42, 'h', 'm', 138, 188 * v(0.06), 0.8); diz(0.72, '', 'm', 188, 118, 0.85, { v2: 'ó', tremor: 0.02, vel: 5 }); break;
    case 'urUe': diz(0.2, '', 'u', 124, 134, 0.7); diz(0.4, '', 'é', 136, 226 * v(0.08), 0.8, { v2: 'ê' }); break;
    case 'urForca': diz(0.42, 'g', 'm', 168, 236 * v(0.08), 0.9, { raspa: 0.8, tremor: 0.07, vel: 24 }); break;
    case 'urSonho': { const n = 3 + Math.floor(R() * 2); for (let i = 0; i < n; i++) diz((0.17 + 0.1 * R()) * (i === n - 1 ? 1.7 : 1), escolher(R, grunhe), escolher(R, vog), 128 * v(0.12), 104 * v(0.1), 0.5, { sopro: 0.5, v2: i === n - 1 ? 'm' : undefined }, 0.05 * R()); break; }
    case 'urRisada': { const n = 4 + Math.floor(R() * 2); for (let i = 0; i < n; i++) diz(0.115, 'h', i % 2 ? 'ô' : 'ó', (214 - 13 * i) * v(0.05), (150 - 9 * i), 0.9 - 0.08 * i, { sopro: 0.3 }, 0.045); break; }
  }
  return { tipo, dur: t, silabas: s };
}

/** Monta uma fala nova. A mesma semente dá sempre a mesma fala. */
export function planejarFala(tipo: TipoFala, semente: number): Fala {
  if (tipo.startsWith('bip')) {
    const f = biparFala(tipo as FalaDoRobo, sorteio(semente * 7919 + tipo.length * 257 + tipo.charCodeAt(4)));
    if (tipo !== 'bipDerrete') return f;
    // estica as sílabas pela velocidade da fita, para a boca acompanhar a voz derretendo
    const passou: number[] = [];
    for (let i = 0, x = 0; i < 480; i++) { passou.push(x); x += velocidadeDaFita(i / 100) / 100; }
    const real = (x: number) => { const i = passou.findIndex((v) => v >= x); return (i < 0 ? passou.length : i) / 100; };
    const silabas = f.silabas.map((k) => { const t = real(k.t); return { ...k, t, d: real(k.t + k.d) - t }; }).filter((k) => k.t < FITA.ate);
    return { tipo, dur: FITA.ate + 0.1, silabas };
  }
  if (ehFalaNova(tipo)) return falaDaTurma(tipo, sorteio(semente * 7919 + tipo.length * 211 + tipo.charCodeAt(0) * 31 + tipo.charCodeAt(2) * 7));
  if (tipo.startsWith('ur')) return falaDoUrso(tipo as FalaDoUrso, sorteio(semente * 7919 + tipo.length * 193 + tipo.charCodeAt(3) * 7));
  const R = sorteio(semente * 7919 + tipo.length * 131 + 17), s: Silaba[] = [];
  const v = (a: number) => 1 + (R() * 2 - 1) * a; // pequena variação
  let t = 0.01;
  switch (tipo) {
    case 'risada': {
      // sobe e desce como uma mola: há há hé hí hí hé há hó hó
      const J = RISADA, n = 9 + Math.floor(R() * 4), topo = 0.42 + R() * 0.16, base = J.base * v(0.08), alto = J.alto * v(0.12), passo = J.passo * v(0.08);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), sobe = u < topo ? suave(u / topo) : 1 - suave((u - topo) / (1 - topo));
        const f = base + (alto - base) * sobe, vog: Vogal = sobe > 0.8 ? 'i' : sobe > 0.5 ? 'é' : u < topo ? 'a' : 'ó', d = passo * (0.92 + 0.42 * u * u);
        s.push({ t, d: d * J.cheio, c: 'h', v: vog, f0: f * 1.05, f1: f * 1.05 * J.escorrega, forca: 0.72 + 0.28 * sobe, sopro: J.sopro * (1 + u) });
        t += d;
      }
      // rabicho: às vezes um soluço, às vezes um "uuui" que escorrega
      t += 0.05;
      if (R() < 0.5) { s.push({ t, d: 0.09, c: 'h', v: 'i', f0: 620 * v(0.1), f1: 880, forca: 0.6 }); t += 0.12; }
      else { s.push({ t, d: 0.42, c: 'h', v: 'u', v2: 'i', f0: 300, f1: 470 * v(0.1), forca: 0.55, tremor: 0.07, vel: 11 }); t += 0.44; }
      break;
    }
    case 'risadinha': {
      const n = 4 + Math.floor(R() * 2), b = 430 * v(0.12);
      for (let i = 0; i < n; i++) { const f = b * (1 + 0.11 * i); s.push({ t, d: 0.105, c: 'h', v: i % 2 ? 'i' : 'é', f0: f * 1.05, f1: f * 0.66, forca: 0.65, sopro: 0.28 }); t += 0.125; }
      break;
    }
    case 'resmungo': {
      // discussão: frases curtas que sobem, com uma palavra esticada no fim
      const cons: Consoante[] = ['b', 'l', 'g', 'n', 'p', 'd', 'r', 'm', 'v', 't', 'k'], vog: Vogal[] = ['a', 'ó', 'é', 'ô', 'u', 'ê'];
      for (let fr = 0; fr < 2; fr++) {
        const n = 6 + Math.floor(R() * 3), base = (225 + fr * 45) * v(0.06);
        for (let i = 0; i < n; i++) {
          const ult = i === n - 1, u = i / (n - 1), d = ult ? 0.25 : 0.098 * v(0.16), f = base * (1 + 0.42 * Math.sin(u * Math.PI * (0.75 + R() * 0.2)) + (i % 2 ? 0.1 : 0));
          s.push({ t, d: d * 0.94, c: escolher(R, cons), v: escolher(R, vog), v2: ult ? escolher(R, ['a', 'ó'] as const) : undefined, f0: f * 1.06, f1: ult ? f * 0.72 : f * 0.97, forca: ult ? 1 : 0.7 + 0.25 * (i % 2), raspa: 0.35 + (ult ? 0.35 : 0), tremor: ult ? 0.05 : 0, vel: 13 });
          t += d;
        }
        t += 0.13;
      }
      break;
    }
    case 'bronca': {
      // sermão: três frases, cada uma mais alta, que terminam numa palavra comprida e bem mastigada
      const cons: Consoante[] = ['b', 'n', 'g', 'd', 'p', 'l', 't', 'm', 'v'], vog: Vogal[] = ['a', 'ã', 'é', 'ó', 'ê', 'ô'];
      for (let fr = 0; fr < 3; fr++) {
        const n = [4, 5, 6][fr] + Math.floor(R() * 2), base = [262, 305, 362][fr] * v(0.05);
        for (let i = 0; i < n; i++) {
          const ult = i === n - 1, d = ult ? 0.23 : 0.088 * v(0.14), f = base * (1 + 0.16 * (i % 2) + 0.1 * (i / n));
          s.push({ t, d: d * 0.92, c: escolher(R, cons), v: ult ? 'ã' : escolher(R, vog), v2: ult ? 'ó' : undefined, f0: f * (ult ? 1.3 : 1.05), f1: f * (ult ? 0.82 : 0.96), forca: ult ? 1 : 0.75 + 0.2 * (i % 2), raspa: 0.3 + 0.12 * fr + (ult ? 0.2 : 0), tremor: ult ? 0.04 : 0, vel: 12 });
          t += d;
        }
        t += 0.09;
      }
      break;
    }
    case 'nanao': [0, 0.18, 0.36, 0.54].forEach((q, i) => { const ult = i === 3, f = [430, 395, 430, 470][i] * v(0.03); s.push({ t: 0.01 + q, d: ult ? 0.38 : 0.13, c: 'n', v: 'ã', v2: ult ? 'ô' : undefined, f0: f * 1.06, f1: ult ? f * 0.6 : f * 0.95, forca: ult ? 1 : 0.85, raspa: 0.35 }); }); t = 0.95; break;
    case 'hunf': s.push({ t, d: 0.1, c: 'h', v: 'm', f0: 300 * v(0.08), f1: 250, forca: 0.8, raspa: 0.3 }, { t: t + 0.1, d: 0.17, c: 'f', v: 'u', f0: 220, f1: 150, forca: 0.75, sopro: 0.85 }); t += 0.3; break;
    case 'suspiro': s.push({ t, d: 0.2, c: 'h', v: 'a', f0: 330 * v(0.08), f1: 370, forca: 0.45, sopro: 0.7 }, { t: t + 0.21, d: 0.95, c: 'h', v: 'a', v2: 'u', f0: 360 * v(0.06), f1: 120, forca: 0.65, sopro: 0.6 }); t += 1.2; break;
    case 'grito': {
      // a voz passa pela mola e sai em ondas
      const n = 1.15 + R() * 0.25;
      s.push({ t, d: n, c: '', v: 'a', v2: 'ê', f0: 340 * v(0.06), f1: 640 * v(0.08), forca: 1, tremor: 0.2, vel: 8.2, raspa: 0.12 });
      t += n + 0.05;
      break;
    }
    case 'ue': s.push({ t, d: 0.13, c: '', v: 'u', f0: 270 * v(0.07), f1: 300, forca: 0.6 }, { t: t + 0.13, d: 0.24, c: '', v: 'é', v2: 'ê', f0: 330, f1: 590 * v(0.08), forca: 0.75 }); t += 0.4; break;
    case 'cantarola': {
      // boca fechada, notas de uma escala alegre
      const esc = [0, 2, 4, 7, 9, 12], n = 6, b = 262 * 2 ** (Math.round((R() - 0.5) * 4) / 12);
      let g = 1 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const f = b * 2 ** (esc[g] / 12), d = i === n - 1 ? 0.42 : i % 3 === 2 ? 0.34 : 0.19;
        s.push({ t, d: d * 0.93, c: 'm', v: i % 3 === 2 ? 'ô' : 'm', f0: f * 0.985, f1: f, forca: 0.5, tremor: 0.018, vel: 6 });
        t += d;
        g = limitar(g + (R() < 0.55 ? 1 : -1) * (R() < 0.3 ? 2 : 1), 0, esc.length - 1);
      }
      break;
    }
    case 'tada': s.push({ t, d: 0.12, c: 't', v: 'a', f0: 330 * v(0.05), f1: 330, forca: 0.8 }, { t: t + 0.16, d: 0.52, c: 'd', v: 'a', f0: 440 * v(0.05), f1: 455, forca: 1, tremor: 0.045, vel: 6.5 }); t += 0.7; break;
    case 'opa': s.push({ t, d: 0.13, c: '', v: 'ó', f0: 420 * v(0.08), f1: 520, forca: 0.8 }, { t: t + 0.15, d: 0.2, c: 'p', v: 'a', f0: 470, f1: 300, forca: 0.85 }); t += 0.36; break;
    case 'ai': s.push({ t, d: 0.2 + R() * 0.08, c: '', v: 'a', v2: 'i', f0: 560 * v(0.12), f1: 380 * v(0.1), forca: 0.85 }); t += 0.29; break;
    case 'soluco': s.push({ t, d: 0.055, c: 'h', v: 'i', f0: 420 * v(0.12), f1: 900, forca: 1 }, { t: t + 0.075, d: 0.045, c: 'k', v: 'u', f0: 380, f1: 240, forca: 0.5 }); t += 0.14; break;
    case 'panico': {
      // robozinho correndo em círculos
      const n = 3 + Math.floor(R() * 3), b = 720 * v(0.16);
      for (let i = 0; i < n; i++) { const d = 0.1 * v(0.25), f = b * (i % 2 ? 1.22 : 1); s.push({ t, d, c: escolher(R, ['', 'p', 'b', 'k'] as const), v: escolher(R, ['i', 'é', 'u', 'a'] as const), f0: f, f1: f * 1.16, forca: 0.8 }); t += d + 0.035; }
      break;
    }
    case 'dica': s.push({ t, d: 0.09, c: 'h', v: 'm', f0: 330 * v(0.1), f1: 380, forca: 0.6 }, { t: t + 0.12, d: 0.13, c: '', v: 'm', f0: 420, f1: 500 * v(0.1), forca: 0.6 }); t += 0.27; break;
  }
  return { tipo, dur: t, silabas: s };
}

/** Curva do tom dentro da sílaba, com o tremor. */
export const tomDaSilaba = (s: Silaba, u: number): number => {
  const k = u / s.d, f = s.f0 * Math.pow(s.f1 / s.f0, k);
  return s.tremor ? f * (1 + s.tremor * Math.sin(TAU * (s.vel ?? 6) * u) * suave(u / 0.08)) : f;
};
