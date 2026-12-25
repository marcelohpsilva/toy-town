// As cinco animações do robô e o que ele faz quando perde a paciência com o jogador.
// Ele anda em linha reta, para com uma batidinha e continua educado até quando está pegando fogo.
import { TAU, janela, limitar, mec, misturar, suave, trilha } from '../../nucleo/matematica';
import { fazer, salto } from '../boneco';
import { ALTO_DA_BANCADA, LADO_DO_CUBO } from './aderecos';
import type { CtxRobo, MaoRobo } from './modelo';
import { CARAS_ROBO as CARA } from './rosto';
import { ANDA, CARIMBADAS, CARIMBO, CHAMA, MULTA, PARA_DE_DANCAR, PILHA, PILHA_NO_CHAO, RADIO, RAIVA, REV, carimbaVidro, giroPreso, papelImpresso, type AnimRobo } from './tempos';

type Quadro = (x: CtxRobo) => void;

/** Vira para o jogador: primeiro a cabeça, em tranco, e os olhos completam. */
function olhar({ p, olhoY, olhoP }: CtxRobo, k = 1, cabeca = 0.6): void {
  p.cabY += olhoY * cabeca * k; p.cabP += olhoP * cabeca * k;
  p.olhoX = misturar(p.olhoX, limitar(olhoY * (1 - cabeca) * 2.2, -1, 1), k); p.olhoY = misturar(p.olhoY, limitar(olhoP * (1 - cabeca) * 2.2, -1, 1), k);
}
const mao = (h: MaoRobo, alvo: Partial<MaoRobo>): void => { Object.assign(h, alvo); };
/** Garra em pé ao lado da cabeça, pronta para acenar ou discursar. */
const ERGUIDA = { esp: 'corpo', x: 0.16, y: 0.93, z: 0.98, garra: 0.8 } as const;
/** Pequenos cliques de quem nunca fica completamente parado. */
function tique({ p, t }: CtxRobo, k = 1): void {
  const n = Math.floor(t / 1.7), u = t - n * 1.7, a = [0.05, -0.06, 0.02, -0.03][n % 4], b = [0.05, -0.06, 0.02, -0.03][(n + 3) % 4];
  p.cabT += k * mec(u, 0, b, 0.07, a);
  p.cy += k * 0.006 * Math.sin(t * 3.1);
}
/** Um passo: `n` conta os passos, `u` vai de 0 a 1 dentro dele. O pé de fora sobe e o corpo inteiro balança junto. */
function passo({ p, m }: CtxRobo, n: number, u: number, S: number, k = 1, alto = 0.12): void {
  const e = suave((u - 0.12) / 0.68), par = n % 2 === 0, lado = par ? 1 : -1, ar = Math.sin(Math.PI * limitar((u - 0.08) / 0.74, 0, 1));
  const vai = S * (e - 0.5) * k, fica = S * (0.5 - e) * k;
  p.p1x += par ? fica : vai; p.p2x += par ? vai : fica;
  if (par) { p.p2y += alto * ar * k; p.p2r += 0.16 * ar * k; } else { p.p1y += alto * ar * k; p.p1r += 0.16 * ar * k; }
  p.rola -= lado * 0.11 * ar * k; p.cz += lado * 0.035 * ar * k; p.cabT += lado * 0.12 * ar * k;
  const bate = u > 0.8 ? Math.exp(-(u - 0.8) * 22) : 0;
  p.cy -= 0.018 * bate * k; p.pesc -= 0.012 * bate * k; p.tampa += 0.09 * bate * k;
  m[0].x += lado * misturar(-0.17, 0.17, e) * k; m[1].x -= lado * misturar(-0.17, 0.17, e) * k;
  m[0].z += 0.03 * k; m[1].z -= 0.03 * k;
}

// ---------- parado: reverência que emperra ----------
const reverencia: Quadro = (x) => {
  const { p, m, c } = x, R = REV;
  tique(x, 1 - janela(c, 2.3, 8.5, 0.2));
  olhar(x, 1 - janela(c, R.desce - 0.1, 8.6, 0.15));
  // oi
  if (c > R.ola && c < 2.3) {
    const u = c - R.ola;
    mao(m[0], { ...ERGUIDA, z: 1.02 - 0.2 * mec(u, 0.22, 0, 0.32, 1, 0.5, 1, 0.6, 0, 0.78, 0, 0.88, 1), garra: 0.55 + 0.45 * Math.cos(u * 21) });
    p.cabT -= 0.14; p.sobE = p.sobD = 0.6; x.boca = 'riso';
  }
  // desce em linha reta e não sobe mais
  const FUNDO = 1.24;
  let f = FUNDO * mec(c, R.desce, 0, R.trava, 1);
  for (const q of R.puxa) f -= 0.17 * mec(c - q, 0, 0, 0.2, 1, 0.34, 1, 0.42, 0);
  if (c > R.maos) f = FUNDO * (1 - R.estala.reduce((s, e) => s + 0.2 * mec(c - e, 0, 0, 0.05, 1), 0)) - 0.42 * mec(c - R.passa, 0, 0, 0.1, 1, 0.4, 1, R.firma - R.passa, 0);
  p.frente = f;
  const curvo = janela(c, R.trava, R.passa, 0.06), forca = R.puxa.reduce((s, q) => s + janela(c, q, q + 0.36, 0.05), 0);
  p.treme += 0.8 * forca + 0.35 * janela(c, R.maos + 0.3, R.passa, 0.05);
  if (c > R.desce && c < R.firma) { fazer(p, forca > 0.3 ? CARA.bravo : CARA.susto, forca > 0.3 ? 0.6 : curvo); x.boca = forca > 0.3 ? 'apertada' : 'reta'; }
  // o quadril vai para trás para ele não cair de cara
  p.cx -= 0.11 * limitar(f, 0, 1); p.cy += 0.05 * limitar(f, 0, 1);
  // só a cabeça consegue levantar, para ver se alguém viu
  const viu = mec(c, R.olha, 0, R.olha + 0.22, 1, R.maos - 0.1, 1, R.maos + 0.06, 0);
  p.cabP += 1.12 * viu; p.cabY += 0.5 * x.olhoY * viu;
  if (viu > 0.6) { fazer(p, CARA.aflito); p.olhoX = 0.6 * x.olhoY; p.olhoY = 0.2; x.boca = 'torta'; }
  if (c > R.maos && c < R.firma) {
    if (c < R.passa) for (const i of [0, 1]) mao(m[i], { esp: 'cabeca', x: 0.34, y: 0.5, z: (i ? -1 : 1) * 0.2, garra: 0.9 });
    else for (const i of [0, 1]) mao(m[i], { esp: 'corpo', x: 0.3, y: 0.85 + 0.12 * Math.sin(c * 26 + i * 2), z: (i ? -1 : 1) * 0.72, garra: 1 });
    if (c > R.passa) { fazer(p, CARA.susto); x.boca = 'ooo'; p.p1r = 0.2 * janela(c, R.passa, R.firma, 0.1); p.p2r = p.p1r; }
  }
  // e finge que era só para arrumar a orelha
  const o = janela(c, R.orelha - 0.35, R.orelha + 1.0, 0.1);
  if (o > 0.3) { mao(m[0], { esp: 'cabeca', x: 0.04, y: 0.14, z: 0.58, garra: 0.45 }); fazer(p, CARA.sonso, o); p.olhoX = -0.9 * o; p.olhoY = 0.5 * o; x.boca = 'torta'; p.cabT -= 0.08 * o; }
  p.orelha = 1.6 * mec(c, R.orelha, 0, R.orelha + 0.12, 0.33, R.orelha + 0.3, 0.33, R.orelha + 0.42, 0.66, R.orelha + 0.6, 0.66, R.orelha + 0.72, 1);
};

// ---------- parado: a antena pega uma música ----------
const DANCA: [gira: number, rola: number, e: Partial<MaoRobo>, d: Partial<MaoRobo>][] = [
  [0.4, 0.07, { x: 0.2, y: 1.06, z: 0.74 }, { x: 0.32, y: 0.34, z: -0.62 }],
  [-0.4, -0.07, { x: 0.32, y: 0.34, z: 0.62 }, { x: 0.2, y: 1.06, z: -0.74 }],
  [0.16, 0.12, { x: 0.1, y: 0.42, z: 0.95 }, { x: 0.1, y: 1.0, z: -0.88 }],
  [-0.16, -0.12, { x: 0.1, y: 1.0, z: 0.88 }, { x: 0.1, y: 0.42, z: -0.95 }],
];
const radio: Quadro = (x) => {
  const { p, m, c, b } = x, R = RADIO;
  tique(x, 1 - janela(c, R.chia, 10.2, 0.2));
  olhar(x, 1 - janela(c, R.chia, R.olha, 0.1));
  // chiado: a antena procura a estação e a orelha gira sozinha
  const chia = janela(c, R.chia, R.toca, 0.05);
  if (chia > 0) { fazer(p, CARA.desconfiado, chia); p.olhoY = 0.9 * chia; p.cabP += 0.12 * chia; p.orelha = 2.6 * mec(c, R.chia + 0.2, 0, R.chia + 0.4, 0.4, R.chia + 0.62, 0.3, R.toca, 1); x.boca = 'reta'; if (Math.floor(c * 14) !== Math.floor((c - x.dt) * 14)) b.beliscarAntena(5); }
  const n = Math.min(R.passos, Math.floor((c - R.toca) / R.batida)), u = (c - R.toca) - n * R.batida;
  if (c >= R.toca && c < R.solta) {
    const q = DANCA[n % 4], a = DANCA[(n + 3) % 4], k = mec(u, 0, 0, 0.1, 1), solta = mec(c, R.abaixa, 0, R.abaixa + 0.5, 1), parou = c >= PARA_DE_DANCAR;
    p.gira = misturar(a[0], q[0], k) * (1 - solta); p.rola = misturar(a[1], q[1], k) * (1 - solta);
    if (solta < 0.5) { mao(m[0], { ...q[2], garra: n % 2 ? 0 : 1 }); mao(m[1], { ...q[3], garra: n % 2 ? 1 : 0 }); }
    p.cy += (parou ? 0 : -0.045 * Math.exp(-u * 9)) + 0.01;
    p.cabT += (n % 2 ? 0.2 : -0.2) * (1 - solta); p.cabY += p.gira * -0.6;
    // um pé fica no ar quando ele percebe a plateia
    const pe = (n % 2 ? 1 : -1) * (parou ? 1 : salto(u, 0.3)) * (1 - solta);
    if (pe > 0) { p.p1y = 0.15 * pe; p.p1r = 0.25 * pe; } else { p.p2y = -0.15 * pe; p.p2r = -0.25 * pe; }
    if (!parou) { fazer(p, CARA.aliviado, n % 4 === 3 ? 0 : 0.9); x.boca = 'riso'; p.tampa = 0.25 * Math.exp(-u * 12); }
    else {
      const viu = mec(c, R.olha, 0, R.olha + 0.3, 1);
      fazer(p, CARA.susto, 0.4 + 0.4 * viu); x.boca = c < R.abaixa ? 'riso' : 'torta';
      p.olhoX = misturar(0, x.olhoY - p.cabY, viu) * 1.3; p.cabY += viu * 0.5 * (x.olhoY - p.cabY);
    }
  }
  // aperta a antena para baixo, como quem desliga
  if (c > R.abaixa + 0.25 && c < R.solta) { mao(m[1], { esp: 'cabeca', x: 0, y: 0.8, z: -0.1, garra: 0.5 }); p.antena = 1; fazer(p, CARA.sonso); p.olhoX = 0.9; x.boca = 'torta'; }
  // o pé ainda está com a música
  const pe = janela(c, R.pe, R.fim, 0.02);
  if (pe > 0) { const v = c - R.pe; p.p1r = 0.42 * Math.abs(Math.sin((v / R.batida) * Math.PI)); const ve = mec(v, 0.2, 0, 0.36, 1); p.cabP -= 0.62 * ve; p.cabY *= 1 - ve; p.cabY += 0.35 * ve; p.olhoY = -1 * ve; fazer(p, CARA.bravo, 0.7 * ve); x.boca = 'reta'; }
};

// ---------- andando: tromba no bloco, pede desculpa ao bloco e emperra ----------
const andando: Quadro = (x) => {
  const { p, m, c, b, t } = x, A = ANDA, P = b.passeio, bloco = b.aderecos.bloco, fim = A.S * 4;
  bloco.visible = true;
  bloco.scale.setScalar(Math.max(0.001, trilha(c, 0, 0, 0.16, 1.12, 0.26, 1) * (1 - suave((c - 10.25) / 0.25))));
  const n = Math.floor((c - A.sai) / A.D), u = (c - A.sai) / A.D - n, empurra = limitar(n + suave((u - 0.12) / 0.68) - 4, 0, A.insiste) * 0.045;
  bloco.position.set(fim + 0.305 + 0.335 + empurra + 0.1 * mec(c, A.testa, 0, A.testa + 0.08, 1), 0, 0.02);
  bloco.rotation.set(0, 0.16 + 0.05 * n * janela(c, A.bate, A.para, 0.05), -0.05 * Math.exp(-Math.max(0, c - A.bate) * 9) * (c > A.bate ? 1 : 0));
  p.olhoX = 0.12 * Math.sin(t * 1.3); x.boca = 'sorriso';
  if (c >= A.sai && c < A.para) {
    const preso = c >= A.bate;
    passo(x, n, u, A.S, 1);
    P.x = preso ? fim + empurra : A.S * (n + suave((u - 0.12) / 0.68));
    if (preso) { p.p1x *= 0.35; p.p2x *= 0.35; p.frente += 0.12 + 0.05 * Math.sin(u * Math.PI); fazer(p, CARA.desconfiado, 0.7); x.boca = n % 2 ? 'reta' : 'torta'; }
    if (preso && c < A.bate + 0.4) p.frente += 0.16 * Math.exp(-(c - A.bate) * 9) * Math.cos((c - A.bate) * 26);
  }
  if (c >= A.para) P.x = fim + A.insiste * 0.045 - 0.06 * mec(c, A.ve + 0.32, 0, A.ve + 0.4, 1);
  // olha para baixo e descobre com quem estava falando
  const ve = mec(c, A.ve, 0, A.ve + 0.14, 1, A.curva, 1, A.curva + 0.1, 0);
  p.cabP -= 0.62 * ve; p.olhoY -= 0.7 * ve;
  if (c > A.ve + 0.32 && c < A.testa) { fazer(p, CARA.aflito); x.boca = c < A.curva ? 'ooo' : 'sorriso'; for (const i of [0, 1]) mao(m[i], { x: 0.36, y: 0.52, z: (i ? -1 : 1) * 0.13, garra: 0.2 }); }
  // desculpa caprichada: a testa encontra o bloco
  p.frente += 1.12 * mec(c, A.curva, 0, A.testa, 1, A.testa + 0.14, 0.62, A.testa + 0.34, 0);
  const zonzo = c > A.testa ? suave((c - A.testa) / 0.08) * (1 - suave((c - A.meia) / 0.5)) : 0;
  if (zonzo > 0) {
    const v = c - A.testa, tk = Math.exp(-v * 3.2);
    p.cabT += 0.3 * tk * Math.sin(v * 38); p.treme += tk; p.tampa += 0.6 * salto(v, 0.3);
    fazer(p, CARA.susto, 0.5 * zonzo); p.palpE = misturar(p.palpE, 0.75, zonzo); p.palpD = misturar(p.palpD, 1.2, zonzo);
    p.olhoX = Math.cos(c * 11) * zonzo; p.olhoY = Math.sin(c * 11) * zonzo; x.boca = 'tonta';
    p.luz = c < A.gira && Math.sin(c * 47) > 0.55 ? 0.3 : 1;
  }
  // emperrou: gira no lugar até desengatar
  const g = giroPreso(c), gira = janela(c, A.gira, A.fim, 0.08);
  P.giro = g * TAU + (0.5 * TAU * [0.0, 0.25, 0.5, 0.75].reduce((s, d) => s + 0.25 * mec(c, A.meia + d * 0.6, 0, A.meia + d * 0.6 + 0.07, 1), 0));
  if (gira > 0) {
    const vel = (giroPreso(c + 0.02) - giroPreso(c - 0.02)) / 0.04, k = limitar(vel / 2.2, 0, 1);
    for (const i of [0, 1]) mao(m[i], { x: -0.12 * k, y: misturar(0.1, 0.68, k), z: (i ? -1 : 1) * misturar(0.6, 1.08, k), garra: 1 });
    p.rola += 0.05 * Math.sin(c * 31); p.p1y = 0.05 * Math.abs(Math.sin(c * 24)); p.p2y = 0.05 * Math.abs(Math.cos(c * 24)); p.antena = 0;
  }
  // volta para casa torto
  if (c >= A.volta && c < A.meia) {
    const q = (c - A.volta) / 0.425, nn = Math.floor(q), uu = q - nn, x0 = fim + A.insiste * 0.045 - 0.06;
    passo(x, nn, uu, x0 / 4, 1);
    P.x = x0 * (1 - (nn + suave((uu - 0.12) / 0.68)) / 4);
    P.z = 0.13 * Math.sin((q / 4) * TAU); P.giro += 0.3 * Math.sin((q / 4) * TAU + 0.6) * janela(q, 0, 4, 0.3); p.rola += 0.09 * Math.sin(q * 2.2);
  } else if (c >= A.meia) { P.x = 0; if (c > A.meia + 0.6) { olhar(x, suave((c - A.meia - 0.6) / 0.15)); x.boca = 'sorriso'; } }
};

// ---------- trabalhando: o carimbo toma conta dele ----------
const ESPACO = 0.27, Z_CARIMBO = 0.1, X_MESA = 0.6;
const trabalhando: Quadro = (x) => {
  const { p, m, c, b, vez } = x, A = b.aderecos, K = CARIMBO, H = ALTO_DA_BANCADA, topo = H + LADO_DO_CUBO + 0.297;
  const surge = Math.max(0.001, trilha(c, 0, 0, 0.18, 1.08, 0.3, 1) * (1 - suave((c - 12.65) / 0.25)));
  A.bancada.visible = true; A.bancada.position.set(X_MESA, 0, 0); A.bancada.scale.setScalar(surge);
  A.carimbo.visible = c < K.tira + 2.9;
  // a esteira anda um cubo por carimbada
  let k = 0;
  while (k < CARIMBADAS.length && CARIMBADAS[k] <= c) k++;
  const antes = k ? CARIMBADAS[k - 1] : 0.2, prox = CARIMBADAS[k] ?? antes + 1e3, dur = Math.min(prox - antes, 0.8), u = limitar((c - antes) / dur, 0, 1), fase = k - 1 + (k < CARIMBADAS.length ? mec(u, 0.22, 0, 0.68, 1) : mec(c - K.mesa, 0.04, 0, 0.5, 1.5));
  A.cubos.forEach(({ g, estrela }, i) => {
    const N = A.cubos.length, j = i + N * Math.round((fase + 0.4 - i) / N), z = Z_CARIMBO + (fase - j) * ESPACO, fora = Math.abs(z) > 0.8;
    g.visible = !fora; g.position.set(0, H, z);
    const pronto = j < k, amassa = j === k - 1 && c - antes < 0.12 ? 1 - 0.28 * (1 - (c - antes) / 0.12) : 1;
    g.scale.set(1 / Math.sqrt(amassa), amassa, 1 / Math.sqrt(amassa)); g.rotation.y = pronto ? 0 : 0.12 * Math.sin(j * 2.1);
    estrela.visible = pronto; (estrela.userData.frente as { visible: boolean }).visible = pronto;
  });
  // o braço do carimbo
  const doido = suave((c - 4.6) / 2.2), raiva = janela(c, 5.6, K.testa, 0.4);
  const alto = k < CARIMBADAS.length ? mec(u, 0, 0, Math.min(0.34, 0.12 + dur * 0.3), 1, 0.8, 1, 1, 0) : 1;
  p.frente = 0.13 + 0.03 * (1 - alto);
  let ax = X_MESA - 0.04, ay = topo + misturar(0.3, 0.2, doido) * alto, az = Z_CARIMBO;
  const NOBAIXO = { esp: 'raiz', livre: 0, rx: Math.PI, ry: 0, rz: 0, garra: 0.02, torce: 0 } as const;
  if (c > K.mesa + 0.05 && c < K.testa + 0.02) {
    // sem cubo na frente, ele carimba o que encontrar
    const [q1, q2, q3] = K.solto, v = c;
    ax += mec(v, K.mesa + 0.1, 0, q1 - 0.05, 0.02, q1 + 0.05, 0.02, q2 - 0.05, -0.12, q2 + 0.05, -0.12, q3 - 0.05, 0.1);
    az = mec(v, K.mesa + 0.1, Z_CARIMBO, q1 - 0.05, 0.5, q1 + 0.05, 0.5, q2 - 0.05, -0.3, q2 + 0.05, -0.3, q3 - 0.05, 0.42);
    ay = topo - 0.02 + 0.26 * (1 - Math.max(...K.solto.map((q) => (v < q ? suave((v - q + 0.11) / 0.1) : 1 - suave((v - q - 0.03) / 0.1)))));
    ay -= LADO_DO_CUBO * 0.9 * (1 - suave((v - q3) / 0.1));
  }
  mao(m[0], { ...NOBAIXO, x: ax, y: ay, z: az });
  // a outra garra primeiro ajuda, depois tenta segurar o braço
  mao(m[1], { esp: 'raiz', x: 0.52, y: H + 0.26, z: -0.42, garra: 0.7 });
  if (c > 6.2 && c < K.testa) mao(m[1], { esp: 'raiz', x: ax - 0.12, y: ay + 0.12, z: az - 0.16, garra: 0.35 + 0.3 * Math.sin(c * 40) });
  // olha o trabalho, mostra para você, depois se assusta com o próprio braço
  p.cabP -= 0.34; p.cabY += 0.16; p.olhoY = -0.5; p.olhoX = 0.2;
  const orgulho = janela(c, CARIMBADAS[1] + 0.1, CARIMBADAS[2] - 0.12, 0.1);
  if (orgulho > 0) { p.cabP += 0.34 * orgulho; olhar(x, orgulho); fazer(p, CARA.gentil, orgulho); x.boca = 'riso'; }
  p.cabP += 0.05 * (1 - alto); p.cy -= 0.02 * (1 - alto); p.treme += 0.55 * raiva + 0.25 * doido;
  if (raiva > 0) { fazer(p, CARA.susto, raiva); p.olhoY = -0.4; x.boca = Math.sin(c * 20) > 0 ? 'ooo' : 'apertada'; p.calor = 0.3 * raiva; }
  // no próprio olho. Silêncio
  if (c > K.solto[2] + 0.12) {
    const cola = c >= K.testa && c < K.tira, sobe = mec(c, K.solto[2] + 0.14, 0, K.testa, 1);
    if (c < K.tira) mao(m[0], { esp: 'cabeca', livre: 0, rx: 0, ry: 0, rz: Math.PI / 2, x: 0.405 + 0.29 + 0.4 * (1 - sobe), y: 0.332, z: 0.162, garra: 0.02 });
    if (c >= K.testa) {
      A.olho.visible = c > K.tira + 0.02;
      const v = c - K.testa;
      p.treme = 0; p.calor = 0; p.cabP = 0.1 - 0.35 * Math.exp(-v * 7) * Math.cos(v * 20); p.cabY = 0; p.frente = -0.06; p.tampa = 0.5 * salto(v, 0.24);
      fazer(p, CARA.susto, cola ? 0.75 : 0); if (cola) { p.olhoY = 0.1; p.olhoX = 0.9; x.boca = 'reta'; mao(m[1], { esp: 'corpo', x: 0.05, y: 0.12, z: -0.62, garra: 1 }); }
    }
  }
  if (c >= K.tira) {
    const v = c - K.tira;
    mao(m[1], { esp: 'corpo', x: 0.03, y: 0.1, z: -0.6, garra: 0.35 });
    mao(m[0], v < 0.18 ? { esp: 'cabeca', livre: 0, rz: Math.PI / 2, rx: 0, ry: 0, x: 1.1, y: 0.332, z: 0.2, garra: 0.02 } : { ...NOBAIXO, x: 0.5, y: topo + 0.12, z: 0.45 });
    p.olhoX = 0.9 * (1 - suave((v - 0.7) / 0.1)); p.olhoY = 0;
    // gostou do resultado
    if (v > 0.72) { olhar(x, suave((v - 0.72) / 0.12)); fazer(p, CARA.gentil); p.sobE = p.sobD = 1; x.boca = 'riso'; p.cabT = 0.13 * Math.sin((v - 0.72) * 9) * (1 - suave((v - 0.72) / 1.6)); p.cy += 0.03 * salto(v - 0.72, 0.2); }
    if (carimbaVidro(vez)) {
      const w = c - K.vidro, vai = mec(w, -0.32, 0, -0.03, 1, 0.12, 1, 0.42, 0);
      if (w > -0.5 && w < 0.5) { const s = b.ate(0.3 + 0.44 * vai); mao(m[0], { esp: 'raiz', livre: 1, x: s.x, y: s.y, z: s.z, garra: 0.02 }); x.boca = 'riso'; }
      if (x.passou(K.vidro)) b.noVidro('carimbo', b.ponto(0, 0, 0.29, 0));
    }
  }
};

// ---------- reclamando: educado até explodir ----------
const reclamando: Quadro = (x) => {
  const { p, m, c, b, dt } = x, R = RAIVA;
  const sobe = trilha(c, 0, 0, 2.4, 0.34, 4.2, 0.5, R.estoura, 1.08, R.estoura + 0.5, 0), forca = janela(c, R.chia, R.estoura, 0.6) * suave((c - R.chia) / 1.6);
  olhar(x, 1 - janela(c, R.chia + 0.4, R.calmo, 0.3) * 0.8);
  p.calor = sobe; p.treme = 0.15 * sobe + 0.9 * forca;
  // conta as queixas nos dedos, muito educado. A garra só tem dois dedos, e a pálpebra entrega o resto
  if (c < R.calmo + 0.4) {
    const g = Math.floor(c / 0.48) % 2;
    mao(m[0], { x: 0.4, y: 0.42 + 0.06 * g, z: 0.12, garra: 0.25 }); mao(m[1], { x: 0.4, y: 0.4 - 0.04 * g, z: -0.12, garra: 0.25 });
    fazer(p, CARA.gentil); p.raiva = misturar(-0.25, 0.7, limitar(sobe * 1.4, 0, 1));
    p.frente = 0.07 * Math.sin(c * 6.5) * (1 - forca); p.cabT = 0.07 * Math.sin(c * 4.1); x.boca = 'sorriso';
    if (c > R.fala + 0.15 && c < R.vapor1) {
      const dedos = mec(c, R.um, 0, R.um + 0.08, 0.5, R.dois, 0.5, R.dois + 0.08, 1), falta = mec(c, R.tres, 0, R.tres + 0.1, 1);
      mao(m[0], { x: 0.36, y: 0.7 + 0.04 * salto(c - R.um, 0.2) + 0.04 * salto(c - R.dois, 0.2) + 0.03 * falta * Math.sin(c * 34), z: 0.44, garra: dedos });
      mao(m[1], { x: 0.3, y: 0.34, z: -0.3, garra: 0.2 });
      p.cabP += 0.07 * (salto(c - R.um, 0.25) + salto(c - R.dois, 0.25)); p.cabY += 0.25 * falta; p.cabP -= 0.18 * falta; p.olhoX = misturar(p.olhoX, 0.5, falta); p.olhoY = misturar(p.olhoY, -0.7, falta); if (falta > 0.5) { x.boca = 'torta'; p.palpD = 1.1; }
    }
    p.palpE = misturar(p.palpE, 0.35, janela(c % 0.7, 0.5, 0.62, 0.03) * limitar(sobe * 2.4, 0, 1));
  }
  p.orelha = c < R.estoura ? 5 * sobe * Math.sin(c * 5) : 0;
  // vapor por uma orelha, tampa; vapor pela outra, tampa
  const v1 = c > R.vapor1 && c < R.tapa1, v2 = c > R.vapor2 && c < R.tapa2;
  if (v1 || v2) { const s = v1 ? 1 : -1; p.olhoX = s * 1; p.olhoY = 0.2; p.cabT += s * 0.1; x.boca = 'reta'; b.vazar(dt, 34, (q) => b.soltarDe('vapor', 'cabeca', -0.02, 0.29, s * 0.5, 0, 0.18, s, 0.8 + q)); }
  if (c > R.tapa1 - 0.12 && c < R.estoura + 0.55) mao(m[0], { esp: 'cabeca', x: -0.02, y: 0.29, z: 0.52, garra: 0.1 });
  if (c > R.tapa2 - 0.12 && c < R.estoura + 0.75) mao(m[1], { esp: 'cabeca', x: -0.02, y: 0.29, z: -0.52, garra: 0.1 });
  if (forca > 0) {
    fazer(p, CARA.susto, forca); p.pupila = misturar(1, 0.35, forca); p.raiva = 0.5 * forca; x.boca = 'apertada';
    p.cabS = 1 + 0.1 * forca + 0.012 * forca * Math.sin(c * 70); p.pesc = 0.08 * forca; p.cy = 0.03 * forca * Math.abs(Math.sin(c * 30)); p.tampa = 0.16 * forca * Math.abs(Math.sin(c * 41)); p.tampaT = 0.12 * forca * Math.sin(c * 37);
    // a chaleira escapa pelas frestas
    if (c > R.chia + 0.7) b.vazar(dt, 20 * forca, (q) => { const s = q > 0.5 ? 1 : -1; b.soltarDe('vapor', 'cabeca', 0.1, 0.56, s * 0.3, 0.3, 0.6, s, 0.5); });
  }
  if (c >= R.estoura) {
    const v = c - R.estoura;
    p.tampa = v < R.tampa - R.estoura ? 3.4 * Math.sin((v / (R.tampa - R.estoura)) * Math.PI) : 0.12 * salto(v - (R.tampa - R.estoura), 0.13); p.tampaT = v < 0.77 ? v * 8.2 : 0;
    p.cabS = 1 - 0.09 * Math.exp(-v * 5) * Math.cos(v * 22); p.pesc = -0.03 * Math.exp(-v * 4); p.amassa = 1 - 0.1 * Math.exp(-v * 6) * Math.cos(v * 20);
    if (v < 0.75) { b.vazar(dt, 70 * (1 - v / 0.8), (q) => b.soltarDe('vapor', 'cabeca', (q - 0.5) * 0.2, 0.6, (q * 7 % 1 - 0.5) * 0.2, (q - 0.5) * 0.4, 1, (q * 7 % 1 - 0.5) * 0.4, 2)); }
    const paz = janela(v, 0.12, R.calmo + 0.45 - R.estoura, 0.15);
    fazer(p, CARA.aliviado, paz); if (paz > 0) x.boca = 'sorriso';
  }
  if (c > R.calmo + 0.4) { fazer(p, CARA.gentil); x.boca = 'sorriso'; }
  // tudo resolvido, com muita dignidade... quase tudo
  const pum = (t: number, f: number) => { const v = c - t; if (v > 0 && v < 0.5) { p.cy += 0.05 * f * salto(v, 0.16); p.treme += f * Math.exp(-v * 9); } if (x.passou(t)) for (let i = 0; i < 3 + 4 * f; i++) b.soltarDe('pum', 'corpo', -0.34, 0.08, 0.16 + (i % 3) * 0.06, -0.75, 0.3 + 0.12 * (i % 2), 0.8 + (i % 3 - 1) * 0.3, f * 1.1); };
  pum(R.pum1, 0.6);
  if (c > R.pum1 && c < R.curva) { const v = c - R.pum1; fazer(p, CARA.susto, 0.7); x.boca = 'reta'; const d = 1 - mec(c, R.viu, 0, R.viu + 0.1, 1); p.cabY *= 1 - d; p.olhoX = -0.2 * d; p.cabP += 0.03 * Math.exp(-v * 4); }
  // "mil desculpas": curvado, piora
  p.frente += 1.0 * mec(c, R.curva, 0, R.curva + 0.2, 1, R.disfarca - 0.15, 1, R.disfarca + 0.1, 0);
  pum(R.pum2, 1.3);
  if (c > R.curva && c < R.disfarca) { fazer(p, c > R.pum2 ? CARA.susto : CARA.aflito); x.boca = c > R.pum2 ? 'ooo' : 'sorriso'; p.cabP += 0.9 * mec(c, R.pum2 + 0.12, 0, R.pum2 + 0.24, 1); }
  if (c > R.disfarca) {
    const v = c - R.disfarca, k = 1 - suave((v - 1.35) / 0.3);
    fazer(p, CARA.sonso, k); p.olhoX = -1 * k; p.olhoY = 0.6 * k; p.cabY = misturar(p.cabY, -0.5, k); x.boca = v < 1.35 ? 'torta' : 'sorriso';
    mao(m[1], { esp: 'corpo', x: -0.4, y: 0.12, z: -0.24, garra: 0.8 }); if (v < 1.2) { mao(m[0], { esp: 'corpo', x: -0.4 + 0.1 * Math.sin(v * 22), y: 0.14, z: 0.26, garra: 0.8 }); }
  }
};

// ---------- piada: a pilha acaba no meio da frase ----------
const piada: Quadro = (x) => {
  const { p, m, c, b } = x, R = PILHA, morto = c >= R.morre && c < R.tapa, falta = suave((c - R.cai) / (R.morre - R.cai));
  p.carga = c < R.tapa ? trilha(c, 0, 1.7, 1.2, 0.95, R.morre, 0.02) : c < R.foge ? 4 : 0;
  // discurso solene
  if (c < R.morre) {
    const n = Math.floor((c - R.fala) / 0.55), u = c - R.fala - n * 0.55, q = [[0.34, 0.98, 0.66], [0.42, 0.78, 0.5], [0.24, 1.06, 0.8], [0.44, 0.86, 0.36]][(n + 4) % 4], vivo = 1 - falta;
    olhar(x, vivo);
    if (c > R.fala) { mao(m[0], { x: q[0], y: misturar(q[1], 0.12, falta), z: misturar(q[2], 0.56, falta), garra: 0.75 }); mao(m[1], { x: 0.3 * vivo, y: 0.34 * vivo + 0.06, z: -0.28 - 0.26 * falta, garra: 0.2 }); }
    p.frente = -0.07 * vivo + 0.05 * vivo * Math.exp(-u * 8); p.sobE = p.sobD = 0.5 * vivo; p.cabT = 0.06 * (n % 2 ? 1 : -1) * vivo;
  }
  // tudo escorre em câmera lenta
  if (c >= R.cai && c < R.tapa) {
    const q = c < R.morre ? falta : 1;
    p.frente += 0.36 * q; p.cabP -= 0.5 * q; p.cabT += 0.16 * q; p.cy -= 0.035 * q; p.antena = suave((c - R.cai - 0.6) / 1.0); fazer(p, CARA.apagado, q); p.luz = 1 - q; p.olhoY = -0.4 * q; p.pesc = -0.02 * q;
    x.boca = c < R.cai + 0.9 ? 'reta' : c < R.morre - 0.35 ? 'triste' : 'nada';
    if (c > R.cai && c < R.morre && Math.sin(c * 31) > 0.6) p.luz *= 0.45;
  }
  // só uma garra ainda funciona
  if (c >= R.mexe && c < R.tapa + 0.2) {
    const abre = mec(c, R.abre, 0, R.abre + 0.28, 1, R.fecha, 1, R.fecha + 0.14, 0), rola = R.rola.reduce((s, r) => s + mec(c, r, 0, r + 0.27, 1), 0);
    let hx = 0.44, hy = 0.24, hz = -0.34;
    if (c < R.abre) { const toc = Math.max(...R.bate.map((q) => salto(c - q + 0.09, 0.18))); hx = 0.58 - 0.14 * toc; hz = -0.22; }
    else if (c < R.rola[0] - 0.12) { hx = 0.44 + 0.22 * Math.sin(abre * Math.PI * 0.8); hz = -0.36 + 0.3 * abre; }
    else if (c < R.fecha) { hy = 0.35 - 0.2 * (rola % 1 || (rola > 0 ? 1 : 0)); hx = 0.45 + 0.08 * janela(rola % 1, 0.9, 1, 0.03); hz = -0.21; }
    else if (c < R.fecha + 0.2) { hx = 0.62 - 0.12 * (1 - abre); hz = -0.05 - 0.28 * (1 - abre); }
    else { const w = c - R.tapa; hx = w < 0 ? 0.52 + 0.5 * mec(w, -0.32, 0, -0.1, 1, 0, 0) : 0.44; hy = 0.5; hz = -0.2; }
    mao(m[1], { x: hx, y: hy, z: hz, garra: c > R.rola[0] - 0.1 && c < R.fecha ? 0.05 : 0.45 });
    p.porta = abre; p.pilha = -rola * Math.PI;
    p.carga = c > R.rola[1] && c < R.tapa ? 0.4 * (Math.sin(c * 50) > 0 ? 1 : 0) : p.carga;
  }
  // volta com pilha demais
  if (c >= R.tapa && c < R.foge) {
    const v = c - R.tapa, n = Math.floor(v / 0.17), q = [[0.3, 1.1, 0.8], [0.5, 0.5, 0.2], [0.1, 0.9, 1.0], [0.45, 0.95, 0.3]], a = q[n % 4], d = q[(n + 1) % 4];
    olhar(x, 1, 0.3);
    p.porta = 0; p.luz = 1.5; fazer(p, CARA.susto, 0.65); p.sobE = 1; p.sobD = n % 2 ? 1.1 : -0.2; p.pupila = 0.6; x.boca = n % 2 ? 'riso' : 'ooo';
    mao(m[0], { x: a[0], y: a[1], z: a[2], garra: n % 2 }); if (v > 0.2) mao(m[1], { x: d[0], y: d[1], z: -d[2], garra: (n + 1) % 2 });
    p.cy = 0.05 * Math.abs(Math.sin(v * 19)); p.p1y = 0.1 * Math.max(0, Math.sin(v * 19)); p.p2y = 0.1 * Math.max(0, -Math.sin(v * 19)); p.rola = 0.07 * Math.sin(v * 19); p.gira = 0.3 * Math.sin(v * 7.3);
    p.treme = 0.5; p.frente = -0.3 * Math.exp(-v * 7);
    // a cabeça dá duas voltas inteiras
    p.cabY = p.cabY * (1 - janela(v, 0.9, 1.75, 0.05)) + TAU * 2 * suave((v - 0.95) / 0.75) - (v > 1.71 ? TAU * 2 : 0);
    p.tampa = 0.12 * Math.abs(Math.sin(v * 23)); p.orelha = v * 14;
  }
  // POP. A pilha foi embora e levou o robô junto
  if (c >= R.foge) {
    const v = c - R.foge, A = b.aderecos.pilha, cai = limitar((c - R.tomba) / (R.blem - R.tomba), 0, 1);
    p.porta = 0.8 + 0.2 * Math.exp(-v * 4) * Math.cos(v * 17); p.luz = 0; p.antena = suave((v - 0.05) / 0.2); fazer(p, CARA.susto); p.luz = 0; x.boca = 'nada'; p.pupila = 0.7;
    // congela no meio do gesto
    mao(m[0], { x: 0.1, y: 1.02, z: 0.92, garra: 1 }); mao(m[1], { x: 0.45, y: 0.62, z: -0.4, garra: 0 });
    p.gira = 0.2 * (1 - cai); p.rola = 0.05; p.p1y = 0.12; p.p1r = 0.2; p.cabT = -0.2 * (1 - cai); p.cabY = 0.35 * (1 - cai);
    p.tomboZ = -(Math.PI / 2 - 0.05) * (cai < 1 ? cai ** 3 : 1 - 0.07 * salto(c - R.blem, 0.2) - 0.02 * salto(c - R.blem - 0.2, 0.12));
    if (cai >= 1) p.p1y = p.p1r = 0;
    // a pilha quica e vai rolando até parar bem onde a cara dele vai cair
    const g = 9, vy = 2.5, t1 = (vy + Math.sqrt(vy * vy + 2 * g * 0.62)) / g, t2 = (2 * vy * 0.45) / g, t3 = (2 * vy * 0.2) / g, w = v - t1, [fx, fz] = PILHA_NO_CHAO;
    let y = 0.68 + vy * v - (g * v * v) / 2;
    if (w > 0) y = 0.07 + Math.max(0, w < t2 ? vy * 0.45 * w - (g * w * w) / 2 : w < t2 + t3 ? vy * 0.2 * (w - t2) - (g * (w - t2) ** 2) / 2 : 0);
    const anda = w > 0 ? 1 - Math.exp(-w * 2.6) : 0, px = v < t1 ? 0.35 + (0.75 * v) / t1 : misturar(1.1, fx, anda), pz = misturar(0, fz, w > 0 ? misturar(0.25, 1, anda) : (0.25 * v) / t1);
    A.visible = true; A.position.set(px, Math.max(0.07, y), pz); A.rotation.set(v < t1 ? (v / t1) * TAU * 2 : 0, Math.PI / 2 - 0.25, w > 0 ? pz / 0.07 : 0, 'YXZ');
    // sobra luz para dois segundos: ele vê a pilha e quase alcança
    const viva = janela(c, R.bip, R.apaga, 0.02), [z1, z2, z3] = R.estica;
    if (viva > 0) {
      p.luz = 0.7 * viva * (Math.sin(c * 43) > 0.75 ? 0.5 : 1); x.boca = c > z1 - 0.2 ? 'triste' : 'reta'; p.palpE = p.palpD = 1; p.pupila = 1;
      p.olhoX = -0.95 * mec(c, R.bip + 0.3, 0, R.bip + 0.4, 1); p.olhoY = 0; p.cabY -= 0.16 * mec(c, R.bip + 0.3, 0, R.bip + 0.4, 1);
    }
    const chega = 0.4 * mec(c, z1, 0, z1 + 0.07, 1) + 0.3 * mec(c, z2, 0, z2 + 0.07, 1) + 0.2 * mec(c, z3, 0, z3 + 0.07, 1);
    if (c > z1) mao(m[1], { esp: 'corpo', x: misturar(0.45, 0.62, chega), y: misturar(0.62, 0.94, chega), z: misturar(-0.4, -0.3, chega), garra: c > R.apaga ? 0.2 : 1 });
  }
  if (morto && x.passou(R.morre + 0.02)) b.calar();
};

// ---------- com o jogador: multa por excesso de cutucada ----------
const multa: Quadro = (x) => {
  const { p, m, c, b } = x, R = MULTA, A = b.aderecos;
  olhar(x, 1, 0.75);
  p.frente += -0.12 * mec(c, 0, 0, 0.08, 1, 0.5, 1, 0.6, 0);
  fazer(p, CARA.bravo, 0.75 * (1 - suave((c - R.vidro - 0.2) / 0.2))); x.boca = 'reta'; p.calor = 0.22 * janela(c, 0.1, R.vidro, 0.2);
  // "um momentinho, por favor"
  if (c > R.espera && c < R.imprime) { mao(m[0], { ...ERGUIDA, y: 0.98 + 0.03 * Math.sin(c * 16), z: 0.86, x: 0.34, garra: 0 }); p.cabT = 0.1; x.boca = 'sorriso'; }
  const sai = janela(c, R.imprime, R.fim, 0.05), comp = papelImpresso(c), tirou = c >= R.rasga;
  if (sai > 0) {
    const l = ((c - R.imprime) * 4.6) % 2, z = l < 1 ? l * 2 - 1 : 3 - l * 2;
    p.olhoX = z; p.olhoY = -0.75; p.palpE = p.palpD = 0.6; p.raiva = 0.5; p.cabT = 0.02 * Math.sin(c * 90); p.treme = 0.35; p.cabP -= 0.05; x.boca = 'nada';
    for (const i of [0, 1]) mao(m[i], { x: 0.05, y: 0.16, z: (i ? -1 : 1) * 0.58, garra: 0.1 });
  }
  if (A.fita && A.papel && comp > 0.02 && !tirou) {
    A.papel.visible = true;
    const o = b.noRaiz('cabeca', 0.292, 0.045, 0), d = b.noRaiz('cabeca', 1.292, 0.045, 0).sub(o).setY(0).normalize(), l = b.noRaiz('cabeca', 0.292, 0.045, 1).sub(o).normalize();
    A.fita.desenhar(o, d, l, comp, 0.004, 0.05 * Math.sin(c * 5));
  }
  // rasga e cola no vidro
  const pega = mec(c, R.fim + 0.05, 0, R.fim + 0.18, 1);
  if (pega > 0 && c < R.vidro + 0.45) {
    const vai = mec(c, R.rasga + 0.2, 0, R.vidro, 1, R.vidro + 0.12, 1, R.vidro + 0.42, 0);
    if (c < R.rasga + 0.12) mao(m[0], { esp: 'cabeca', x: 0.42, y: 0.0, z: 0.17 + 0.3 * mec(c, R.rasga - 0.05, 0, R.rasga + 0.06, 1), garra: c > R.fim + 0.18 ? 0 : 0.9 });
    else { const s = b.ate(0.18 + 0.56 * vai); mao(m[0], { esp: 'raiz', x: s.x, y: s.y, z: s.z, garra: c < R.vidro ? 0 : 1 }); }
    p.cabT += 0.12 * mec(c, R.rasga - 0.05, 0, R.rasga + 0.04, 1, R.rasga + 0.2, 0);
    if (A.fita && A.papel && c >= R.rasga && c < R.vidro) { A.papel.visible = true; const o = b.noRaiz(0, 0, 0.12, 0), d = b.noRaiz(0, 0, 0.3, 0.02).sub(o).normalize(), l = b.noRaiz(0, 0.2, 0.12, 0).sub(o).normalize(); A.fita.desenhar(o, d.setY(d.y * 0.2), l, 0.62, -9, 0.4); }
    if (x.passou(R.vidro)) b.noVidro('bilhete', [0, 0.02]);
  }
  if (c > R.vidro + 0.35) {
    // espia por trás do bilhete para ver se você leu
    const e = mec(c, R.espia, 0, R.espia + 0.24, 1, R.volta, 1, R.volta + 0.2, 0), dorme = janela(c, R.espia + 0.6, R.espia + 0.72, 0.03) + janela(c, R.espia + 0.86, R.espia + 0.98, 0.03);
    p.calor = 0; fazer(p, CARA.gentil); x.boca = 'sorriso';
    b.passeio.z = 0.82 * e; p.rola += 0.36 * e; p.cabT += 0.2 * e; p.p2y = 0.16 * e; p.cz = 0.12 * e;
    mao(m[0], { x: 0.1, y: 0.2 + 0.3 * e, z: 0.62 + 0.2 * e, garra: 0.3 });
    if (e > 0.4) { fazer(p, CARA.desconfiado, e); p.palpE *= 1 - Math.min(1, dorme); p.palpD *= 1 - Math.min(1, dorme); x.boca = 'reta'; }
  }
};

// ---------- com o jogador: tem alguém aí? ----------
const chamando: Quadro = (x) => {
  const { p, m, c, b, dt } = x, R = CHAMA;
  olhar(x, 1 - janela(c, 0.2, 1.1, 0.08) - janela(c, R.relogio, 4.2, 0.1), 0.75);
  // procura para os dois lados
  const proc = janela(c, 0.2, 1.1, 0.08); p.cabY += proc * mec(c, 0.2, 0, 0.3, 0.8, 0.62, 0.8, 0.76, -0.6); fazer(p, CARA.desconfiado, proc);
  if (c > 1.2 && c < R.desiste) {
    const forte = c > 4.3, bate = R.toques.reduce((s, q) => Math.max(s, salto(c - q + 0.07, 0.15)), 0);
    if (c < 2.7 || forte) { const s = b.ate(0.5 + 0.06 * bate); mao(m[0], { esp: 'raiz', x: s.x, y: s.y, z: s.z, garra: 0 }); }
    fazer(p, forte ? CARA.bravo : CARA.gentil, forte ? 0.7 : 1); x.boca = forte ? 'brava' : c < 2.7 ? 'ooo' : 'reta';
    p.frente += 0.1; p.cabP += 0.04 * bate;
  }
  for (const q of R.toques) if (x.passou(q)) b.noVidro('toc', b.ponto(0, 0, 0.2, 0));
  // olha o relógio que ele não tem
  const rel = janela(c, R.relogio, 4.2, 0.1);
  if (rel > 0.2) { mao(m[1], { x: 0.44, y: 0.5, z: -0.2, garra: 0.2 }); mao(m[0], { x: 0.46, y: 0.56 + 0.05 * Math.abs(Math.sin((c - R.relogio) * 10)), z: 0.02, garra: 0 }); p.cabP -= 0.45 * rel; p.cabY -= 0.2 * rel; p.olhoY = -0.8 * rel; x.boca = 'reta'; }
  if (c > R.desiste) {
    const k = mec(c, R.desiste, 0, R.desiste + 0.12, 1, 6.9, 1, 7.1, 0);
    p.frente += 0.3 * k; p.cabP -= 0.35 * k; p.antena = 0.7 * k; fazer(p, CARA.apagado, 0.8 * k); p.luz = 1; x.boca = 'triste';
    if (c < R.desiste + 0.7) b.vazar(dt, 22, (q) => { const s = q > 0.5 ? 1 : -1; b.soltarDe('vapor', 'cabeca', -0.02, 0.29, s * 0.5, 0, -0.2, s, 0.7); });
  }
};

// ---------- com o jogador: você girou demais a câmera ----------
const tonto: Quadro = (x) => {
  const { p, m, c, b } = x, k = 1 - suave((c - 2.7) / 0.7), g = c * 6.2 - c * c * 0.7;
  p.olhoX = Math.cos(c * 12) * k; p.olhoY = Math.sin(c * 12) * k; p.palpE = misturar(0.95, 0.7, k); p.palpD = misturar(0.95, 1.2, k); x.boca = c < 2.9 ? 'tonta' : 'torta';
  p.frente = 0.22 * Math.cos(g) * k; p.rola = 0.24 * Math.sin(g) * k; p.cabT = -0.3 * Math.sin(g - 0.7) * k; p.cabP = -0.2 * Math.cos(g - 0.7) * k;
  p.p1y = 0.09 * Math.max(0, -Math.sin(g)) * k; p.p2y = 0.09 * Math.max(0, Math.sin(g)) * k; p.cz = 0.08 * Math.sin(g) * k;
  for (const i of [0, 1]) mao(m[i], { x: 0.1 + 0.2 * Math.sin(g + i), y: misturar(0.1, 0.55 + 0.2 * Math.sin(g * 1.3 + i * 3), k), z: (i ? -1 : 1) * misturar(0.6, 0.92, k), garra: 1 });
  if (Math.floor(c * 9) !== Math.floor((c - x.dt) * 9) && c < 2.4) b.beliscarAntena(6 * k);
  if (c > 3.1) { olhar(x, suave((c - 3.1) / 0.15)); fazer(p, CARA.bravo, 0.55 * janela(c, 3.1, 4.2, 0.15)); x.boca = c < 4.1 ? 'reta' : 'sorriso'; }
};

export const ANIMACOES: Record<AnimRobo, Quadro> = { parado: (x) => (x.vez % 2 ? radio(x) : reverencia(x)), andando, trabalhando, reclamando, piada, multa, chamando, tonto };
