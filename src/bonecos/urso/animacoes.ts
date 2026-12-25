// O que o urso faz: quase sempre dormir no pior momento. Ele tomba devagar, nunca reclama e ronca com apito.
import { TAU, janela, limitar, misturar, suave, trilha } from '../../nucleo/matematica';
import { fazer, salto } from '../boneco';
import { CABO, FOLHAS } from './aderecos';
import type { CtxUrso, MaoUrso } from './modelo';
import { CARAS_URSO as CARA } from './rosto';
import { ABRACO, BOCEJO, COCHILO, PENA, QUEIXA, RONCO, SONAMBULO, TONTO_URSO, VARRE, type AnimUrso } from './tempos';

type Quadro = (x: CtxUrso) => void;
const mao = (h: MaoUrso, alvo: Partial<MaoUrso>): void => { Object.assign(h, alvo); };

/** Vira para o jogador, com a cabeça devagar e os olhos na frente. */
function olhar({ p, olhoY, olhoP }: CtxUrso, k = 1, cabeca = 0.55): void {
  p.cabY += olhoY * cabeca * k; p.cabP += olhoP * cabeca * k;
  p.olhoX = misturar(p.olhoX, limitar(olhoY * (1 - cabeca) * 2.4, -1, 1), k); p.olhoY = misturar(p.olhoY, limitar(olhoP * (1 - cabeca) * 2.4, -1, 1), k);
}
/** Balanço de quem está de pé por costume. */
function balanco({ p, t }: CtxUrso, k = 1): void {
  p.rola += 0.035 * k * Math.sin(t * 1.25); p.cabT += 0.05 * k * Math.sin(t * 1.25 - 0.8); p.barriga += 0.14 * k * (0.5 + 0.5 * Math.sin(t * 2.1)); p.cy -= 0.006 * k * (1 + Math.sin(t * 2.1));
}
/** Ronco: a barriga enche, a boca treme e, na volta, a bolha cresce no nariz. `u` vai de 0 a 1. */
function ronco({ p, c }: CtxUrso, u: number, k = 1): void {
  if (u < 0 || u >= 1) return;
  const cheio = suave(u / 0.44) * (1 - suave((u - 0.5) / 0.46)), puxa = janela(u, 0.02, 0.42, 0.05);
  p.barriga += 0.62 * cheio * k; p.pesc += 0.02 * cheio * k; p.cabP += 0.1 * cheio * k; p.cy += 0.012 * cheio * k;
  p.boca = Math.max(p.boca, k * puxa * (0.26 + 0.1 * Math.sin(c * 74))); p.larga = 1; p.franze = Math.max(p.franze, 0.5 * puxa * k);
  p.bolha = k * trilha(u, 0, 1, 0.42, 0.16, 0.52, 0.16, 0.97, 1);
}
/** Vários roncos seguidos. Devolve verdadeiro enquanto algum acontece. */
function roncos(x: CtxUrso, quando: readonly number[], k = 1): boolean {
  let sim = false;
  for (const q of quando) { const u = (x.c - q) / RONCO; if (u >= 0 && u < 1) { ronco(x, u, k); sim = true; } }
  return sim;
}
/** Queda de pano: bate, amassa e assenta sem quicar. */
function amassar({ p }: CtxUrso, v: number, forca = 1): void { if (v > 0) p.amassa *= 1 - 0.24 * forca * Math.exp(-v * 7) * Math.cos(v * 17); }
/** Poeira e um tufo de algodão por alguma costura. */
function fumf({ b }: CtxUrso, x: number, z: number, algodao = true): void {
  for (const s of [1, -1]) b.soltarDe('poeira', 'raiz', x, 0.06, z + s * 0.3, 0.3, 0.35, s, 1.1);
  if (algodao) b.soltarDe('algodao', 'raiz', x, 0.3, z, 0, 1, 0.1, 0.7);
}

// ---------- parado: cochila num ângulo impossível ----------
const cochilo: Quadro = (x) => {
  const { p, m, c } = x, R = COCHILO, caiu = c >= R.cai;
  balanco(x, 1 - janela(c, R.tomba, R.levanta, 0.4));
  const pesa = Math.max(janela(c, R.dorme, R.acorda, 0.7) * (c < R.acorda ? 1 : 0), suave((c - R.tomba) / 0.9) * (c < R.percebe ? 1 : 0), c > R.chao + 0.05 ? 1 : 0);
  olhar(x, 1 - pesa);
  fazer(p, CARA.dormindo, pesa);
  if (c < R.acorda) { p.cabP -= 0.5 * pesa; p.frente += 0.12 * pesa; p.cabT += 0.12 * pesa; }
  roncos(x, R.roncos, caiu && c < R.chao ? 0 : 1);
  // acorda com o próprio ronco e finge que nem dormiu
  if (c >= R.acorda && c < R.tomba) {
    const v = c - R.acorda, k = 1 - suave((v - 0.35) / 0.3);
    fazer(p, CARA.acordou, k); p.cabP += 0.24 * Math.exp(-v * 8); p.pesc += 0.06 * salto(v, 0.25); p.cy += 0.03 * salto(v, 0.2);
    if (c > R.disfarca) { fazer(p, CARA.disfarca, 1 - k); mao(m[0], { esp: 'cabeca', x: 0.06, y: 0.66, z: 0.3 + 0.05 * Math.sin(v * 13), dobra: 0.4 }); p.olhoX = -0.9; p.olhoY = 0.4; p.cabT -= 0.12; }
  }
  // vai tombando e para onde ninguém pararia
  if (c >= R.tomba && c < R.levanta) {
    const vai = trilha(c, R.tomba, 0, R.torto, 0.7, R.percebe, 0.84, R.cai, 0.82), balanca = 0.035 * Math.sin((c - R.torto) * (TAU / RONCO)) * janela(c, R.torto, R.percebe, 0.3);
    if (!caiu) { p.tomboZ = -(vai + balanca); p.cabT -= 0.32 * suave((c - R.tomba) / 1.2); }
    for (const i of [0, 1]) mao(m[i], { x: 0.02, y: 0.08, z: (i ? -1 : 1) * 0.46 });
    if (c >= R.percebe && !caiu) { // a bolha estourou: percebe o ângulo sem mexer mais nada
      fazer(p, CARA.acordou); p.olhoX = trilha(c, R.percebe + 0.2, 0, R.percebe + 0.3, 0.9); p.cabT = -0.32; p.bolha = 0;
    }
    if (caiu) {
      const q = limitar((c - R.cai) / (R.chao - R.cai), 0, 1);
      p.tomboZ = -(0.82 + (1.5 - 0.82) * q * q);
      if (c < R.chao) { fazer(p, CARA.acordou); p.boca = 0.5; } else { p.cabT = -0.1; mao(m[0], { x: 0.36, y: 0.3, z: 0.1 }); p.p1x = 0.16; p.p1y = 0.04; p.p1z = -0.05; }
      amassar(x, c - R.chao);
      if (x.passou(R.chao)) fumf(x, 0, -0.75);
    }
  }
  // levanta sem acordar, como joão-bobo
  if (c >= R.levanta) { const v = c - R.levanta; p.tomboZ = -1.5 * trilha(v, 0, 1, 0.42, -0.22, 0.68, 0.1, 0.88, -0.04, 1, 0); fazer(p, CARA.dormindo, 1 - suave((v - 0.75) / 0.25)); }
};

// ---------- parado: o bocejo engole o pompom ----------
const bocejo: Quadro = (x) => {
  const { p, m, c, b } = x, R = BOCEJO;
  balanco(x); olhar(x, 1 - janela(c, R.abre, R.engole + 0.3, 0.3)); fazer(p, CARA.sono, 1 - janela(c, R.engole, 9, 0.2));
  const abre = trilha(c, R.abre, 0, R.abre + 0.7, 0.7, R.suga, 1.7, R.engole - 0.06, 2.05, R.engole + 0.02, 0);
  if (c < R.engole + 0.05) {
    const k = limitar(abre / 1.6, 0, 1);
    p.boca = abre; p.cabP += 0.42 * k; p.barriga += 0.9 * k; p.frente -= 0.16 * k; fazer(p, CARA.forca, k); p.sobE = p.sobD = 1 * k; p.raiva = -0.4;
    for (const i of [0, 1]) mao(m[i], { x: misturar(0.06, -0.05, k), y: misturar(0.12, 1.12, k), z: (i ? -1 : 1) * misturar(0.5, 0.62, k), dobra: 0.2 });
  }
  // o ar puxa o pompom para dentro
  const dentro = c > R.suga && c < R.solta;
  if (dentro) { b.puxa = suave((c - R.suga) / (R.engole - R.suga)) ** 1.5; b.puxaPara.set(0.47, -0.21, 0); }
  if (c > R.engole && c < R.solta) {
    const v = c - R.engole, nhoc = R.mastiga.reduce((s, q) => s + salto(c - q, 0.34), 0);
    p.bochecha = 0.9 + 0.12 * nhoc; p.boca = 0; p.larga = 0.7; p.riso = -0.5; p.cabP += 0.06 * nhoc; p.franze = 0.6 * nhoc; p.pesc -= 0.03 * nhoc;
    fazer(p, CARA.sono, 1 - suave((v - 1.4) / 0.1));
    // demora para notar
    if (c > R.olha) { fazer(p, CARA.acordou); p.riso = -0.6; }
    const forca = R.puxa.reduce((s, q) => s + janela(c, q, q + 0.42, 0.08), 0), segura = suave((c - R.puxa[0] + 0.35) / 0.2);
    for (const i of [0, 1]) mao(m[i], { esp: 'cabeca', x: misturar(0.4, 0.56 + 0.16 * forca, segura), y: misturar(0.0, 0.18, segura), z: (i ? -1 : 1) * misturar(0.4, 0.13, segura), dobra: -0.2 });
    if (forca > 0) { fazer(p, CARA.forca, forca); p.cabP -= 0.3 * forca; p.frente += 0.12 * forca; p.cabT = 0.06 * Math.sin(c * 40) * forca; }
  }
  if (c >= R.solta && c < R.tosse + 0.6) {
    const v = c - R.solta;
    p.boca = 1.1 * (1 - suave(v / 0.25)); fazer(p, CARA.acordou, 1 - suave((v - 1.2) / 0.4)); p.cabP += 0.35 * Math.exp(-v * 6); p.frente -= 0.2 * Math.exp(-v * 5);
    for (const i of [0, 1]) mao(m[i], { x: 0.3, y: 0.7, z: (i ? -1 : 1) * 0.62 });
    // o pompom dá a volta e acerta a nuca
    if (v < 0.42) { b.puxa = 1; const a = -0.4 + (v / 0.42) * (Math.PI * 1.18), r = 0.62; b.puxaPara.set(Math.cos(a) * r, 0.1 + Math.sin(a) * r, 0.1); }
    const w = c - R.bate; if (w > 0) { p.cabP -= 0.42 * Math.exp(-w * 6) * Math.cos(w * 14); if (w < 0.3) { p.palpE = p.palpD = 0.05; } }
    const q = c - R.tosse; if (q > 0) { p.boca = 0.5 * salto(q, 0.22); p.frente += 0.16 * salto(q, 0.26); if (x.passou(R.tosse + 0.04)) b.soltarDe('algodao', 'cabeca', 0.58, -0.18, 0, 1, 0.25, 0, 0.9); }
  }
  // da segunda vez ele aprendeu: tapa a boca e vigia o pompom
  if (c > R.outro - 0.5) {
    const v = janela(c, R.outro, R.fim, 0.4);
    mao(m[0], { esp: 'cabeca', x: 0.6, y: 0.17, z: 0.1, dobra: -0.6 }); p.boca = 0.9 * v; p.cabP += 0.18 * v; p.barriga += 0.5 * v; p.olhoX = 0.9; p.olhoY = 0.4; p.palpE = 0.5; p.palpD = 0.95; p.sobD = 0.9;
  }
};

// ---------- andando: sonâmbulo ----------
function passada({ p }: CtxUrso, n: number, u: number, S: number, k = 1, alto = 0.13): void {
  const e = suave(u), par = n % 2 === 0, lado = par ? 1 : -1, ar = Math.sin(Math.PI * u), vai = S * (e - 0.5) * k, fica = S * (0.5 - e) * k;
  p.p1x += par ? fica : vai; p.p2x += par ? vai : fica;
  if (par) { p.p2y += alto * ar * k; p.p2r += 0.35 * ar * k; } else { p.p1y += alto * ar * k; p.p1r += 0.35 * ar * k; }
  p.rola -= lado * 0.13 * ar * k; p.cz += lado * 0.05 * ar * k; p.cabT += lado * 0.13 * ar * k; p.cy -= 0.02 * (1 - ar) * k;
}
const andando: Quadro = (x) => {
  const { p, m, c, b } = x, R = SONAMBULO, P = b.passeio, q = (c - R.sai) / R.D, n = Math.max(0, Math.floor(q)), u = limitar(q - n, 0, 1), chao = c >= R.chao;
  fazer(p, CARA.dormindo); p.riso = 0.8;
  ronco(x, ((c - R.sai + 0.3) % RONCO) / RONCO, c < R.para - 0.2 ? 1 : 0);
  for (const i of [0, 1]) mao(m[i], { x: 0.5, y: 0.55 + 0.03 * Math.sin(c * 5 + i * 2), z: (i ? -1 : 1) * 0.24, dobra: -0.3 });
  const vel = c < R.para ? 1 : 0, anda = limitar(q, 0, R.passos);
  if (c > R.sai && c < R.para) passada(x, n, u, R.S * (chao ? 1.7 : 1), vel, chao ? 0.02 : 0.13);
  P.x = -0.32 + R.S * (Math.min(R.passos, Math.floor(anda)) + suave(anda - Math.floor(anda)));
  // tomba andando e nem percebe: as pernas continuam e ele vira ponteiro de relógio
  const t = limitar((c - R.tomba) / (R.chao - R.tomba), 0, 1);
  p.tomboZ = -1.5 * t ** 2.4;
  if (chao) {
    amassar(x, c - R.chao); p.rola = p.cz = 0; p.cabT = -0.12;
    const g = limitar((c - R.chao - 0.25) / (R.para - R.chao - 0.25), 0, 1);
    P.giro = -TAU * R.voltas * (g + 0.012 * Math.sin(g * TAU * 9));
    P.x += 0.85 * Math.sin(P.giro); P.z = -0.85 * (1 - Math.cos(P.giro));
    if (c < R.para && x.passou(Math.ceil((c - x.dt) / 0.28) * 0.28)) b.soltarDe('poeira', 'raiz', 0.1, 0.05, 0.05, -0.6, 0.4, 0.3, 0.7);
    // o último passo chega atrasado
    const w = c - R.ultimo; if (w > 0 && w < 0.4) p.p1x = 0.24 * salto(w, 0.4);
    if (c > R.para) roncos(x, [R.para + 0.35]);
    const co = janela(c, R.coca, R.levanta - 0.3, 0.15); if (co > 0) mao(m[0], { x: 0.4, y: 0.22 + 0.06 * Math.sin(c * 17), z: 0.12 });
  }
  if (x.passou(R.chao)) fumf(x, 0, -0.75);
  if (c > R.levanta) { const v = c - R.levanta; p.tomboZ = -1.5 * trilha(v, 0, 1, 0.42, -0.2, 0.7, 0.08, 0.95, 0); const k = 1 - suave(v / 0.9); P.x *= k; P.z = 0; P.giro = 0; if (v > 0.9) { fazer(p, CARA.sono, 1); olhar(x, 1); } }
};

// ---------- trabalhando: varre, dorme na vassoura e sopra tudo de volta ----------
const trabalhando: Quadro = (x) => {
  const { p, m, c, b } = x, R = VARRE, A = b.aderecos, f = A.folhas;
  const n = R.golpes.filter((g) => c >= g).length, g0 = R.golpes[Math.max(0, n - 1)], dur = (R.golpes[n] ?? R.encosta) - g0, u = n ? limitar((c - g0) / Math.min(dur, 0.9), 0, 1) : 0;
  const cansa = suave(c / R.encosta), dorme = c >= R.encosta - 0.15 && c < R.abre;
  // vassoura: vai e volta, depois vira bengala
  const varre = c < R.encosta ? trilha(u, 0, 0, 0.35, -1, 0.75, 1, 1, 0) : 0, some = 1 - suave((c - 13.3) / 0.3);
  let bx = 0.52 + 0.14 * varre, bz = 0.05, tx = 0.16 - 0.05 * varre, ty = 1.5, tz = 0.12, by = 0.02 + 0.06 * Math.max(0, -varre);
  if (c >= R.encosta - 0.4) { const k = suave((c - R.encosta + 0.4) / 0.5); bx = misturar(bx, 0.98, k); tx = misturar(tx, 0.8, k); ty = misturar(1.5, 1.3, k); tz = misturar(tz, 0.02, k); }
  // ela escorrega e cai. Ele fica
  const e = c - R.escorrega;
  if (e > 0) { const q = limitar(e / (R.toc - R.escorrega), 0, 1) ** 2; tx = 0.8 + Math.sin(q * 1.52) * 0.2; tz = 0.05 + Math.sin(q * 1.52) * 1.6; ty = Math.max(0.05, Math.cos(q * 1.52) * 1.5); bx = 0.98 - 0.02 * q; by = 0.03 + 0.03 * salto(c - R.toc, 0.14); }
  A.porVassoura(bx, by, bz, tx, ty, tz); A.vassoura.scale.setScalar(Math.max(0.001, some));
  // corpo
  fazer(p, CARA.sono); p.palpE *= 1 - 0.6 * cansa; p.palpD *= 1 - 0.6 * cansa; p.cabP -= 0.3; p.olhoY = -0.6;
  if (c < R.encosta) {
    p.frente += 0.1 + 0.09 * varre; p.gira += 0.16 * varre; p.cabT += 0.1 * cansa * Math.sin(c * 2);
    const h = b.aderecos.vassoura, py = (s: number) => { const l = (0.3 + CABO * s) / (0.3 + CABO); return [bx + (tx - bx) * l, by + (ty - by) * l, bz + (tz - bz) * l] as const; };
    void h; const [ax, ay, az] = py(0.72), [dx, dy, dz] = py(0.42);
    mao(m[0], { esp: 'raiz', x: ax, y: ay, z: az + 0.06, dobra: 0.1 }); mao(m[1], { esp: 'raiz', x: dx, y: dy, z: dz - 0.05, dobra: -0.5 });
  } else {
    // queixo e patas em cima do cabo
    const k = suave((c - R.encosta) / 0.5);
    p.frente += 0.3 * k; p.tombo = 0.3 * k; p.cabP += 0.3 * k; p.cx -= 0.03 * k; p.cabT = 0.2 * k;
    for (const i of [0, 1]) mao(m[i], { esp: 'raiz', x: 0.86, y: 1.0 + 0.04 * i, z: (i ? -1 : 1) * 0.08 + 0.02, dobra: -0.7 });
    if (dorme) { fazer(p, CARA.dormindo); roncos(x, R.roncos); if (c > 9) ronco(x, ((c - 8.9) % RONCO) / RONCO, 0.7); }
    if (c > R.sopra - 0.02 && c < R.sopra + 0.9) { const v = c - R.sopra; p.boca = 0.55 * (1 - suave((v - 0.5) / 0.3)); p.bochecha = 0.9 * Math.exp(-v * 3); p.larga = 0.6; p.frente += 0.06; p.bolha = 0; }
    // abre um olho, procura a vassoura, olha para você
    if (c >= R.abre && c < R.cai) { p.palpD = 0; p.palpE = suave((c - R.abre) / 0.12) * 1.1; p.sobE = 0.9; p.olhoX = trilha(c, R.abre + 0.15, 0, R.abre + 0.25, 0.7); p.olhoY = -0.8; p.riso = 0; p.bolha = 0; if (c > R.olha) { fazer(p, CARA.acordou); olhar(x, 1, 0.3); } }
    if (c >= R.cai) { const q = limitar((c - R.cai) / (R.chao - R.cai), 0, 1); p.tombo = misturar(0.3, 1.42, q * q); fazer(p, q < 1 ? CARA.acordou : CARA.dormindo); p.frente = 0.3 * (1 - q); for (const i of [0, 1]) mao(m[i], { esp: 'corpo', x: 0.12, y: 1.0, z: (i ? -1 : 1) * 0.5, dobra: 0 }); amassar(x, c - R.chao); p.cabP = 0.25; p.cabT = 0; if (x.passou(R.chao)) { fumf(x, 0.8, 0); } }
    if (c >= R.levanta) { const v = c - R.levanta; p.tombo = 1.42 * trilha(v, 0, 1, 0.4, -0.12, 0.65, 0.05, 0.85, 0); fazer(p, CARA.sono); }
  }
  // folhas
  if (!f) return;
  f.visible = true;
  const varrido = R.golpes.reduce((s, g, i) => s + suave((c - g - 0.3) / 0.35) * [0.34, 0.3, 0.22, 0.14][i], 0), v = c - R.sopra;
  const ar = (q: number) => { const w = (c - q) / RONCO; return w > 0 && w < 0.55 ? suave(w / 0.45) * (1 - suave((w - 0.47) / 0.08)) : 0; };
  const puxa = 0.3 * ar(R.roncos[0]) + 0.62 * ar(R.roncos[1]);
  for (let i = 0; i < FOLHAS; i++) {
    const o = A.monte[i], q = i / FOLHAS, falta = 1 - varrido;
    let X = o.x + 0.38 + o.de * 0.75 * falta, y = 0.02 + 0.012 * (i % 5) * varrido, z = o.z + o.dz * falta, vira = 0.25 * Math.sin(i * 2.4), k = o.k * suave((c - 0.03 * i) / 0.25) * some, giro = o.g;
    // o ronco puxa o monte para perto e o apito devolve com força
    X -= puxa * (0.5 + 0.4 * q); y += 0.1 * puxa * (i % 3); giro += puxa * 1.5;
    if (v > -0.02) { const w = Math.max(0, v - 0.02 * (i % 7)), a = (q - 0.5) * 2.6, d = (1.1 + 0.9 * ((i * 0.37) % 1)) * (1 - Math.exp(-w * 2.4)); X += Math.cos(a) * d; z += Math.sin(a) * d * 1.2; y += Math.max(0, (1.1 + 0.8 * ((i * 0.61) % 1)) * w * Math.exp(-w * 1.5)); giro += w * 7 * Math.exp(-w * 0.9); vira += Math.sin(w * 9 + i) * Math.exp(-w * 0.8); if (w > 2.4) k *= 1; }
    A.porFolha(i, X, y, z, giro, vira, k);
  }
  f.instanceMatrix.needsUpdate = true;
  if (x.passou(R.sopra + 0.03)) for (let i = 0; i < 9; i++) b.soltarDe('folha', 'raiz', 0.75, 0.25, 0, 1, 0.5 + 0.1 * (i % 3), (i - 4) * 0.28, 1.5);
};

// ---------- reclamando: urso não consegue ----------
const reclamando: Quadro = (x) => {
  const { p, m, c } = x, R = QUEIXA;
  balanco(x, 0.6); olhar(x, 1);
  const brava = janela(c, R.peito, R.bocejo + 0.2, 0.2) + janela(c, R.denovo, R.para, 0.2);
  fazer(p, CARA.bravo, Math.min(1, brava)); p.barriga += 0.45 * brava; p.frente -= 0.08 * brava;
  const DEDO = { esp: 'corpo', x: 0.22, y: 0.98, z: 0.66, dobra: -0.8 } as const;
  // junta coragem, levanta o dedo... e sai um bocejo
  if (c > R.peito + 0.25 && c < R.tapa) {
    mao(m[0], { ...DEDO, y: 0.98 + 0.03 * Math.sin(c * 12) }); mao(m[1], { x: 0.02, y: 0.2, z: -0.4, dobra: 0.9 });
    const a = trilha(c, R.bocejo, 0, R.bocejo + 0.7, 0.9, R.bocejo + 1.25, 1.45, R.tapa - 0.2, 0.7, R.tapa, 0), k = limitar(a, 0, 1);
    p.boca = a; p.cabP += 0.32 * k; fazer(p, CARA.forca, k * 0.9); p.sobE = p.sobD = 0.9 * k; p.raiva = misturar(p.raiva, -0.5, k); p.barriga += 0.4 * k;
  }
  if (c >= R.tapa && c < R.denovo) { mao(m[0], { esp: 'cabeca', x: 0.6, y: 0.18, z: 0.1, dobra: -0.6 }); fazer(p, CARA.acordou, 0.8); p.olhoX = 0; }
  // de novo: bate o pé e balança o dedo, cada vez mais devagar
  if (c >= R.denovo && c < R.lembra) {
    const v = Math.min(c, R.para) - R.denovo, T = R.para - R.denovo, w = v / T, fase = 15 * (v - (v * v) / (2 * T)), sono = suave((w - 0.25) / 0.75), desce = suave((c - R.ronco - 0.4) / (R.encosta - R.ronco - 0.4));
    mao(m[0], { ...DEDO, z: 0.66 + 0.13 * Math.sin(fase) * (1 - 0.3 * w) }); mao(m[1], { x: 0.02, y: 0.2, z: -0.4, dobra: 0.9 });
    p.cabT += 0.1 * Math.sin(fase) * (1 - w); p.palpE = misturar(p.palpE, 0, sono); p.palpD = misturar(p.palpD, 0, suave((w - 0.15) / 0.7)); p.raiva = misturar(p.raiva, 0.3, sono); p.cabP -= 0.3 * sono; p.frente += 0.12 * sono;
    p.p2y = 0.1 * Math.max(0, Math.sin(fase * 1.0)) * (1 - w);
    roncos(x, [R.ronco]);
    // o dedo levantado desce sozinho até o nariz
    if (desce > 0) { const S = { x: 0.56, y: 0.33, z: 0.04 }; mao(m[0], desce < 0.5 ? { ...DEDO, y: 0.98 + 0.05 * desce, z: 0.66 - 0.5 * desce } : { esp: 'cabeca', ...S, y: S.y + 0.25 * (1 - desce) * 2, dobra: -0.6 }); if (c > R.encosta - 0.05) { p.nariz = 1.25; p.franze = 0.8; } }
  }
  // acorda bravo, mas com o quê?
  if (c >= R.lembra) {
    const v = c - R.lembra, k = janela(c, R.lembra, R.esquece, 0.1);
    fazer(p, CARA.acordou, janela(v, 0, 0.35, 0.05)); if (v > 0.35) fazer(p, CARA.bravo, k); p.cabP += 0.2 * Math.exp(-v * 7);
    if (v > 0.35 && c < R.esquece) { mao(m[0], { ...DEDO }); p.olhoX = trilha(c, R.lembra + 0.6, 0, R.lembra + 0.75, 0.9); p.olhoY = trilha(c, R.lembra + 0.6, 0, R.lembra + 0.75, 0.9); }
    if (c >= R.esquece) {
      const d = janela(c, R.esquece, R.tudobem, 0.12);
      fazer(p, CARA.disfarca, d); for (const i of [0, 1]) mao(m[i], { x: 0.22, y: misturar(0.12, 0.52, d), z: (i ? -1 : 1) * misturar(0.5, 0.64, d), dobra: -1 }); p.cabT += 0.22 * d; p.pesc -= 0.05 * d;
      const q = suave((c - R.tudobem) / 0.3); if (q > 0) { fazer(p, CARA.manso, q); for (const i of [0, 1]) mao(m[i], { x: 0.42, y: 0.24 + 0.04 * Math.sin(c * 9 + i * 3), z: (i ? -1 : 1) * 0.13, dobra: -0.4 }); p.barriga += 0.2 * salto((c * 1.45) % 1, 0.5); }
    }
  }
};

// ---------- piada: a pena ----------
const piada: Quadro = (x) => {
  const { p, m, c, b } = x, R = PENA, P = b.passeio, A = b.aderecos.pena, deitado = c >= R.cai && c < R.tchum;
  if (c < R.cai) { olhar(x, 1); fazer(p, CARA.manso); balanco(x); mao(m[0], { x: 0.2, y: 0.86, z: 0.6 + 0.1 * Math.sin(c * 12), dobra: -0.4 }); }
  if (deitado) {
    const q = limitar((c - R.cai) / (R.chao - R.cai), 0, 1), v = c - R.chao;
    p.tombo = -1.5 * q * q; fazer(p, CARA.dormindo); amassar(x, v); for (const i of [0, 1]) mao(m[i], v > 0 ? { x: 0.42, y: 0.2, z: (i ? -1 : 1) * 0.12 } : { x: 0.3, y: 0.7, z: (i ? -1 : 1) * 0.5 });
    p.p1r = p.p2r = 0.25 * suave(v / 0.3); p.p1z = 0.06; p.p2z = -0.06;
    if (x.passou(R.chao)) fumf(x, -0.75, 0, false);
    if (c < R.entra) roncos(x, R.roncos);
  }
  // a pena sobe e desce com o ronco. Na terceira, entra
  const n = b.noRaiz('cabeca', 0.6, -0.07, 0), cara = Math.atan2(b.cameraCasa.x, b.cameraCasa.z), viva = c > R.chega && c < R.entra;
  if (viva) {
    const i = R.roncos.filter((r) => c >= r).length - 1, u = i < 0 ? 0 : (c - R.roncos[i]) / RONCO, alto = [0.55, 0.75, 1.0], antes = i <= 0 ? 0.62 : alto[i - 1], depois = alto[Math.max(0, i)];
    let h = i < 0 ? misturar(1.7, 0.62, suave((c - R.chega) / (R.roncos[0] - R.chega))) : trilha(u, 0, antes, 0.42, i === 2 ? 0 : 0.12, 0.52, 0.12, 0.97, depois);
    if (i === 2) h = antes * (1 - suave((c - R.roncos[2]) / (R.entra - R.roncos[2])) ** 1.6);
    const w = 0.13 * Math.sin(c * 2.6) * Math.min(1, h * 2);
    A.visible = true; A.position.set(P.x + n.x + w, n.y + 0.03 + h, n.z + w * 0.6); A.rotation.set(0.25 * Math.sin(c * 2.6 + 1), cara + 0.3 * Math.sin(c * 1.1), 1.35 + 0.55 * Math.cos(c * 2.6), 'YXZ'); A.scale.setScalar(1.7 * (c > R.entra - 0.1 ? 0.55 : 1));
  }
  // acorda com a pena no nariz: ah... ah... aaaah
  if (c >= R.entra && c < R.tchum) {
    const v = c - R.entra, abre = suave((c - R.abre) / 0.06);
    p.bolha = 0; p.nariz = 1 + 0.25 * salto(v, 0.2) + 0.08 * Math.sin(c * 31) * abre; p.franze = 0.5 + 0.5 * Math.sin(c * 17);
    if (abre > 0) { fazer(p, CARA.acordou, abre); p.olhoY = -0.9; p.olhoX = 0; }
    let ergue = 0, ar = 0;
    R.ah.forEach((a, i) => { const k = trilha(c, a, 0, a + 0.42, 1, a + 0.62, 0.72); if (c >= a) { ar = [0.35, 0.65, 1][i] * k; ergue = [0.2, 0.45, 0.8][i] * (0.6 + 0.4 * k); } });
    const passa = suave((c - R.alarme) / 0.35), vem = suave((c - R.tchum + 0.22) / 0.2);
    ar *= 1 - passa; ergue *= 1 - 0.85 * passa;
    p.boca = 1.5 * ar; p.barriga += 1.3 * ar; p.cabP += 0.45 * ar; p.tombo = -1.5 + 0.8 * ergue; fazer(p, CARA.forca, ar * 0.8); p.sobE = p.sobD = 1.1 * Math.max(ar, 0.3); p.raiva = -0.6;
    if (c > R.ah[0]) for (const i of [0, 1]) mao(m[i], { x: 0.3, y: 0.75 * ergue + 0.2, z: (i ? -1 : 1) * (0.3 + 0.4 * ergue), dobra: 0.2 });
    // alarme falso
    if (passa > 0) { fazer(p, CARA.manso, passa * (1 - vem)); p.boca *= 1 - passa; p.bochecha = 0.4 * passa * (1 - vem); if (vem > 0) { fazer(p, CARA.acordou, vem); p.boca = 1.9 * vem; p.barriga += 1.4 * vem; } }
  }
  // TCHUM: ele vai embora de ré
  if (c >= R.tchum) {
    const v = c - R.tchum;
    if (x.passou(R.tchum + 0.01)) { for (let i = 0; i < 5; i++) b.soltarDe('algodao', 'raiz', 0.1, 0.5, 0, 0.7, 0.8 - 0.1 * i, (i - 2) * 0.3, 1.5); b.soltarDe('gota', 'raiz', 0.2, 0.7, 0, 1, 0.5, 0, 1.4); }
    if (c < R.volta) { P.x = -7.5 * v; P.y = 1.1 * suave(v / 0.1) + 3.4 * v; p.tombo = -1.1 - 13 * v; fazer(p, CARA.forca); p.boca = 1.4; for (const i of [0, 1]) mao(m[i], { x: 0.5, y: 0.8, z: (i ? -1 : 1) * 0.6 }); }
    else {
      // cai do céu, sentado
      const q = limitar((c - R.volta) / (R.chao2 - R.volta), 0, 1), w = c - R.chao2;
      P.y = 3.4 * (1 - q * q); p.cy = -0.27; p.p1x = 0.52; p.p2x = 0.5; p.p1r = 1.45; p.p2r = 1.4; p.p1z = 0.12; p.p2z = -0.12; p.frente = 0.05;
      for (const i of [0, 1]) mao(m[i], q < 1 ? { x: 0.1, y: 1.05, z: (i ? -1 : 1) * 0.6 } : { x: 0.3, y: 0.05, z: (i ? -1 : 1) * 0.3 });
      fazer(p, CARA.acordou, 1 - suave((w - 0.6) / 0.4)); amassar(x, w, 1.4); if (x.passou(R.chao2)) fumf(x, 0, 0);
      if (w > 0.25) { p.palpE = misturar(p.palpE, 0.5, suave((w - 0.6) / 0.4)); p.cabT = 0.12 * Math.sin(w * 5) * Math.exp(-w); }
      // a pena volta, sem pressa nenhuma
      const f = b.noRaiz('cabeca', 0.6, -0.03, 0), desce = suave((c - R.chao2) / (R.pousa - R.chao2)), h = 1.5 * (1 - desce), z = 0.22 * Math.sin(c * 3) * (1 - desce);
      A.visible = true; A.scale.setScalar(1.7); A.rotation.set(0.2, cara + 0.3 * Math.cos(c * 2) * (1 - desce), 1.5 + 0.6 * Math.cos(c * 3) * (1 - desce), 'YXZ'); A.position.set(P.x + f.x + 0.03 + z * 0.4, f.y + h, f.z + z + 0.2 * desce);
      if (c > R.chao2 + 0.5) { p.olhoY = misturar(0.9, -0.95, desce); p.olhoX = -0.2; }
      if (c > R.percebe) { fazer(p, CARA.acordou); p.olhoY = -0.95; p.boca = 0.35 * suave((c - R.percebe - 0.2) / 0.3); p.cabP += 0.2 * suave((c - R.percebe) / 0.6); p.barriga += 0.8 * suave((c - R.percebe - 0.1) / 0.6); }
    }
  }
};

// ---------- com o jogador: abraço no vidro ----------
const abraco: Quadro = (x) => {
  const { p, m, c, b } = x, R = ABRACO, P = b.passeio, cam = b.cameraCasa, giro = -Math.atan2(cam.z, cam.x), perto = c < R.some + 0.2;
  if (c < R.vai) { olhar(x, 1); balanco(x); fazer(p, CARA.manso, suave((c - R.olha) / 0.3)); p.cabT += 0.2 * janela(c, R.olha, R.vai, 0.2); const k = suave((c - R.abre) / 0.3); for (const i of [0, 1]) mao(m[i], { x: misturar(0.06, 0.34, k), y: misturar(0.12, 0.62, k), z: (i ? -1 : 1) * misturar(0.5, 0.72, k), dobra: -0.2 }); P.giro = giro * suave((c - 0.5) / 0.5); }
  else if (perto) {
    // anda até o vidro e gruda nele de cara
    const k = suave((c - R.vai) / (R.gruda - R.vai)), v = c - R.gruda, l = Math.hypot(cam.x, cam.z), d = Math.min(l - 0.5, 0.6 / b.abertura.largura), fica = l - d - 0.42, fx = cam.x / l, fz = cam.z / l, olho = cam.y - (cam.y - 1.0) * (d / l), inclina = Math.atan2(cam.y - 1.0, l);
    const desce = 0.42 * suave((c - R.desce[0]) / (R.para - R.desce[0])) + 2.9 * suave((c - R.desce[1]) / (R.some - R.desce[1])) ** 1.4;
    P.giro = giro; P.x = fx * fica * k; P.z = fz * fica * k; P.y = misturar(0.25 * Math.abs(Math.sin(k * Math.PI * 2)), olho - 1.24, k) - desce; p.tombo = -inclina * k;
    b.achata = v > 0 ? 0.62 + 0.1 * Math.exp(-v * 6) * Math.cos(v * 24) : 1;
    for (const i of [0, 1]) mao(m[i], { x: 0.42, y: 0.62 + 0.12 * k, z: (i ? -1 : 1) * 0.6, dobra: 0.1 });
    R.tapinhas.forEach((q) => { m[0].x += 0.0; m[0].y += 0.09 * salto(c - q, 0.2); });
    fazer(p, CARA.manso); p.cabT = 0.16; p.cabP = 0.05;
    if (v > 0) { p.bochecha = 0.7; p.nariz = 1.25; p.larga = 1.2; p.aperta = 0.7; }
    const s = suave((c - R.dorme) / 0.4); fazer(p, CARA.dormindo, s); p.cabT += 0.16 * s; p.boca = 0.22 * s; p.lingua = 0.4 * s;
    if (x.passou(R.gruda)) { b.noVidro('bafo', [0, 0.12]); }
    if (x.passou(R.desce[0] + 0.15)) b.noVidro('nariz', [-0.05, 0.1]);
  } else {
    // caiu para fora da tela; reaparece no lugar dele, dormindo
    p.tomboZ = -1.5; fazer(p, CARA.dormindo); p.cabT = -0.1; mao(m[0], { x: 0.36, y: 0.3, z: 0.1 }); p.p1x = 0.16; amassar(x, c - R.fumf); roncos(x, [R.ronco]);
    if (x.passou(R.fumf)) fumf(x, 0, -0.75);
    P.y = c < R.fumf ? 1.8 * (1 - ((c - R.some - 0.2) / (R.fumf - R.some - 0.2)) ** 2) : 0;
  }
};
const tonto: Quadro = (x) => {
  const { p, m, c } = x, R = TONTO_URSO, k = 1 - suave((c - R.senta) / 0.4), s = suave((c - R.senta) / 0.28), a = c * 5.2;
  p.palpE = 0.7; p.palpD = 1.1; p.olhoX = Math.cos(a * 1.3) * k; p.olhoY = Math.sin(a * 1.3) * k; p.sobE = 0.6; p.sobD = 0.2; p.raiva = -0.7; p.riso = -0.3;
  p.rola = 0.24 * Math.sin(a) * k; p.frente = 0.16 * Math.cos(a) * k; p.cabT = 0.3 * Math.sin(a - 0.9) * k; p.cabP = 0.16 * Math.cos(a - 0.9) * k;
  p.p1y = 0.1 * Math.max(0, Math.sin(a)) * k; p.p2y = 0.1 * Math.max(0, -Math.sin(a)) * k;
  for (const i of [0, 1]) mao(m[i], { x: 0.2, y: misturar(0.05, 0.5, k), z: (i ? -1 : 1) * misturar(0.32, 0.75, k) });
  p.cy = -0.27 * s; p.p1x = 0.52 * s; p.p2x = 0.5 * s; p.p1r = 1.45 * s; p.p2r = 1.4 * s; p.p1z = 0.12 * s; p.p2z = -0.12 * s; amassar(x, c - R.senta - 0.24, 1.2);
  if (x.passou(R.senta + 0.24)) fumf(x, 0, 0, false);
  const d = suave((c - R.dorme) / 0.4); fazer(p, CARA.dormindo, d); p.cabT += 0.35 * d; p.cabP -= 0.3 * d;
  if (c > R.dorme) ronco(x, (c - R.dorme) / RONCO, 1);
};

// ---------- na cena da caixa ----------
/** Dorme em pé, de sentinela, com a pata na testa. */
const guarda: Quadro = (x) => {
  const { p, m, c } = x;
  fazer(p, CARA.dormindo); p.cabP -= 0.16; p.cabT += 0.16 + 0.05 * Math.sin(c * 1.1); p.rola += 0.05 * Math.sin(c * (TAU / 5.7)); p.frente += 0.04;
  mao(m[0], { esp: 'cabeca', x: 0.32, y: 0.5, z: 0.3, dobra: 0.5 }); mao(m[1], { x: 0.0, y: 0.08, z: -0.42 });
  ronco(x, (c % RONCO) / RONCO);
};
/** Pendurado na boca de alguém, mole como pano. */
const levado: Quadro = (x) => {
  const { p, m, c } = x;
  fazer(p, CARA.dormindo); p.riso = 1; ronco(x, (c % RONCO) / RONCO);
  for (const i of [0, 1]) mao(m[i], { mole: 1, x: 0.5, y: 0.4, z: (i ? -1 : 1) * 0.3 });
  p.cabP = 0.12 * Math.sin(c * 6); p.cabT = 0.1 * Math.sin(c * 5);
};

const parado: Quadro = (x) => (x.vez % 2 ? bocejo : cochilo)(x);
export const ANIMACOES: Record<AnimUrso, Quadro> = { parado, andando, trabalhando, reclamando, piada, abraco, tonto, levado, guarda };
