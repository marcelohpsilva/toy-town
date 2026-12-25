// O robô na cena da caixa: vai multar o vigia que dorme e é o único que não vê o que acontece atrás dele.
import { TAU, janela, mec, misturar, suave } from '../../nucleo/matematica';
import { MULTA_NO_VIDRO, SEQUESTRO as S } from '../../cena/sequestro';
import { fazer, salto } from '../boneco';
import { ERGUIDA, mao, olhar, passo, tique, type Quadro } from './gestos';
import { CARAS_ROBO as CARA } from './rosto';

/** Quanto papel já saiu. A impressora para um instante quando ele acha que ouviu alguma coisa. */
export const LINHAS_DA_MULTA = 24;
export const linhaImpressa = (i: number): number => { const t = S.imprime + (i * (S.fim - S.imprime - (S.segue - S.gelo - 0.15))) / LINHAS_DA_MULTA; return t < S.gelo ? t : t + (S.segue - S.gelo - 0.15); };

export const caixa: Quadro = (x) => {
  const { p, m, c, b } = x, A = b.aderecos;
  // sai de casa em quatro passos
  const n = (c - S.sai) / S.D;
  if (n >= 0 && n < S.passos) passo(x, Math.floor(n), n % 1, 0.32);
  if (c < S.chega) { fazer(p, CARA.gentil); x.boca = 'sorriso'; return; }
  if (c < S.vira) {
    // cumprimenta, chega perto e leva o apito do ronco na antena
    const perto = mec(c, S.pergunta, 0, S.pergunta + 0.14, 1, S.bravo, 1, S.bravo + 0.12, 0), sopro = janela(c, S.apito, S.apito + 0.66, 0.08);
    fazer(p, CARA.desconfiado, 0.8); x.boca = 'reta';
    if (c < S.pergunta) { mao(m[0], { ...ERGUIDA, garra: 0.6 + 0.4 * Math.cos(c * 24) }); fazer(p, CARA.gentil); x.boca = 'riso'; }
    p.frente = 0.3 * perto; p.cabP -= 0.16 * perto; p.cabT = 0.16 * perto; p.olhoY = -0.35;
    if (sopro > 0) { p.palpE = p.palpD = misturar(p.palpE, 0.15, sopro); p.cabP += 0.24 * sopro; p.frente -= 0.12 * sopro; if (Math.floor(c * 30) % 2) b.beliscarAntena(2.6 * sopro); x.boca = 'apertada'; }
    // abana a garra na frente dos olhos dele
    const abana = janela(c, S.pergunta + 0.12, S.apito, 0.06);
    if (abana > 0) mao(m[0], { esp: 'corpo', x: 0.62, y: 0.7, z: 0.16 + 0.17 * Math.sin(c * 27), garra: 1 });
    if (c > S.bravo) { fazer(p, CARA.bravo); x.boca = 'apertada'; p.p1y = 0.12 * salto(c - S.bravo - 0.05, 0.16); for (const i of [0, 1]) mao(m[i], { x: 0.05, y: 0.36, z: (i ? -1 : 1) * 0.5, garra: 0.1 }); p.calor = 0.18; }
    return;
  }
  // ---------- de costas para o crime ----------
  if (c < S.entrega) {
    const parou = c > S.gelo && c < S.segue - 0.15, feito = Array.from({ length: LINHAS_DA_MULTA + 1 }, (_, i) => linhaImpressa(i)).filter((t) => t <= c).length - 1, comp = (2.75 / LINHAS_DA_MULTA) * Math.max(0, feito);
    fazer(p, CARA.bravo, 0.7); p.calor = 0.12; x.boca = c > S.imprime && c < S.fim ? 'nada' : 'reta';
    for (const i of [0, 1]) mao(m[i], { x: 0.05, y: 0.16, z: (i ? -1 : 1) * 0.58, garra: 0.1 });
    if (c > S.imprime && c < S.fim) { const l = (c * 3.4) % 2, z = l < 1 ? l * 2 - 1 : 3 - l * 2; p.olhoX = z; p.olhoY = -0.75; p.palpE = p.palpD = 0.62; p.treme = 0.3; p.cabP -= 0.05; }
    // ouviu um apito? Só os olhos vão até o canto. A cabeça, não
    if (parou) { const v = c - S.gelo, k = mec(v, 0.12, 0, 0.2, 1, 0.92, 1, 1.0, 0); p.treme = 0; fazer(p, CARA.desconfiado, k); p.olhoX = misturar(0, 0.95, k); p.olhoY = 0.1; p.cabY = 0.12 * k; p.orelha = 0.5 * k; }
    if (A.fita && A.papel && comp > 0.02 && c < S.rasga) {
      A.papel.visible = true;
      const o = b.noRaiz('cabeca', 0.292, 0.045, 0), d = b.noRaiz('cabeca', 1.292, 0.045, 0).sub(o).setY(0).normalize(), l = b.noRaiz('cabeca', 0.292, 0.045, 1).sub(o).normalize();
      A.fita.desenhar(o, d, l, comp, 0.004, 0.05 * Math.sin(c * 5));
    }
    if (c > S.fim) { mao(m[0], { esp: 'cabeca', x: 0.42, y: 0, z: 0.17 + 0.3 * mec(c, S.rasga - 0.05, 0, S.rasga + 0.06, 1), garra: c > S.fim + 0.12 ? 0 : 0.9 }); p.cabT += 0.14 * mec(c, S.rasga - 0.05, 0, S.rasga + 0.04, 1, S.rasga + 0.2, 0); }
    if (c > S.rasga) segurarPapel(x);
    return;
  }
  // ---------- entrega a multa para uma bolha ----------
  if (c < S.acusa) {
    const estica = mec(c, S.entrega + 0.06, 0, S.entrega + 0.24, 1, S.nada, 1, S.nada + 0.3, 0.35);
    if (c < S.nada) { fazer(p, CARA.gentil); p.palpE = p.palpD = 0.12; x.boca = 'riso'; p.cabP += 0.14; } // olhos fechados, cheio de razão
    else { fazer(p, CARA.susto, 0.7); p.olhoY = -0.2; p.olhoX = mec(c, S.nada + 0.12, 0, S.nada + 0.18, -0.8, S.nada + 0.34, -0.8, S.nada + 0.4, 0.8, S.bolha - 0.02, 0.8, S.bolha + 0.04, 0); x.boca = 'ooo'; p.cabT = 0.2 * mec(c, S.bolha, 0, S.bolha + 0.08, 1, S.ploc, 1, S.ploc + 0.05, 0); }
    mao(m[1], { esp: 'corpo', x: 0.3 + 0.34 * estica, y: 0.62, z: -0.34, garra: 0 });
    segurarPapel(x, 1);
    // cutuca a bolha que ficou no ar
    if (c > S.bolha) { const vai = mec(c, S.bolha + 0.1, 0, S.bolha + 0.26, 0.7, S.ploc - 0.08, 0.7, S.ploc, 1, S.ploc + 0.06, 1, S.ploc + 0.16, 0.2); mao(m[0], { esp: 'corpo', x: 0.3 + 0.5 * vai, y: 0.44 + 0.22 * vai, z: 0.36 - 0.28 * vai, garra: 0.15 }); p.frente = 0.12 * vai; }
    const v = c - S.ploc;
    if (v > 0) { fazer(p, CARA.susto); x.boca = 'ooo'; p.frente = -0.2 * Math.exp(-v * 5); p.cy = 0.06 * salto(v, 0.2); p.p1y = p.p2y = 0.1 * salto(v, 0.2); p.tampa = 0.7 * Math.exp(-v * 6); p.treme = 0.5 * Math.exp(-v * 3); if (v > 0.35) { p.cabY = mec(c, S.ploc + 0.35, 0, S.ploc + 0.41, 0.7, S.ploc + 0.56, 0.7, S.ploc + 0.62, -0.7); } }
    return;
  }
  // ---------- alguém viu tudo e não falou nada ----------
  if (c < S.volta) {
    const k = mec(c, S.acusa + 0.1, 0, S.acusa + 0.3, 1);
    olhar(x, k, 0.75); fazer(p, CARA.desconfiado, k); x.boca = 'reta'; p.palpE = p.palpD = misturar(p.palpE, 0.42, k);
    segurarPapel(x, 1, c < S.vidro);
    const vai = mec(c, S.acusa + 0.42, 0, S.vidro, 1, S.vidro + 0.12, 1, S.vidro + 0.4, 0);
    if (vai > 0) { const a = b.ate(0.72 * vai, MULTA_NO_VIDRO); mao(m[1], { esp: 'raiz', x: a.x, y: a.y, z: a.z, garra: c < S.vidro ? 0 : 1 }); }
    if (c > S.bronca) {
      // bronca com o dedo em riste, e o olho escapando para trás a cada galope
      const v = c - S.bronca, ouve = [S.passa1, S.passa2].reduce((s, q) => s + janela(c, q + 0.42, q + 1.25, 0.05), 0), bate = Math.sin(v * 11);
      fazer(p, CARA.bravo, 1 - ouve); x.boca = ouve > 0.5 ? 'ooo' : 'riso'; p.calor = 0.28 * (1 - ouve);
      if (ouve < 0.5) { const d = b.ate(0.34); mao(m[0], { esp: 'raiz', x: d.x, y: d.y - 0.02 + 0.12 * Math.max(0, bate), z: d.z + 0.52, garra: 0.05 }); p.frente += 0.08 + 0.05 * bate; p.cabP += 0.06 * bate; p.rola = 0.04 * Math.sin(v * 5.5); }
      else { fazer(p, CARA.susto, ouve); p.olhoX = c < S.passa2 ? misturar(-1, 1, suave((c - S.passa1 - 0.4) / 0.6)) : misturar(1, -1, suave((c - S.passa2 - 0.4) / 0.6)); for (const i of [0, 1]) mao(m[i], { x: 0.12, y: 0.42, z: (i ? -1 : 1) * 0.56, garra: 0.6 }); }
      if (c > S.freia - 0.1) { const w = mec(c, S.freia, 0, S.freia + 0.1, 1); fazer(p, CARA.aflito, w); p.olhoX = 0.6; x.boca = 'torta'; for (const i of [0, 1]) mao(m[i], { x: 0.05, y: 0.12, z: (i ? -1 : 1) * 0.6 }); if (c > S.solta) p.olhoX = 0.95; }
    }
    return;
  }
  // ---------- e está tudo no lugar ----------
  const v = c - S.ve;
  if (c < S.olha) { fazer(p, CARA.susto, 1 - 0.6 * suave((v - 0.4) / 0.3)); x.boca = v < 0.5 ? 'ooo' : 'torta'; p.frente = 0.26 * mec(c, S.ve + 0.25, 0, S.ve + 0.42, 1, S.acorda, 1, S.acorda + 0.1, 0); p.cabT = 0.22 * mec(c, S.ve + 0.3, 0, S.ve + 0.4, 1, S.ve + 0.62, 1, S.ve + 0.7, -1, S.acorda, -1, S.acorda + 0.08, 0); if (c > S.acorda) { p.frente = -0.16; p.p2x = -0.1; } }
  else {
    olhar(x, 1, 0.75); fazer(p, CARA.aflito); p.palpE = p.palpD = 0.55; x.boca = 'reta';
    p.antena = suave((c - S.olha - 0.35) / 0.35);
    const q = c - S.suspiro; if (q > 0) { p.pesc -= 0.05 * suave(q / 0.5); p.frente += 0.12 * suave(q / 0.8); p.palpE = p.palpD = misturar(0.55, 0.1, janela(q, 0.1, 0.9, 0.2)); for (const i of [0, 1]) mao(m[i], { x: 0.1, y: 0.04, z: (i ? -1 : 1) * 0.6, garra: 0.8 }); }
  }
  tique(x, 0.4);
};

/** Segura a multa rasgada na garra: 0 é a direita dele, 1 a esquerda. */
function segurarPapel({ b, c }: Parameters<Quadro>[0], i: 0 | 1 = 0, sim = true): void {
  const A = b.aderecos;
  if (!sim || !A.fita || !A.papel) return;
  A.papel.visible = true;
  const o = b.noRaiz(i, 0, 0.12, 0), d = b.noRaiz(i, 0, 0.3, 0.02).sub(o).normalize(), l = b.noRaiz(i, 0.2, 0.12, 0).sub(o).normalize();
  A.fita.desenhar(o, d.setY(d.y * 0.2), l, 0.62, -9, 0.4 + 0.1 * Math.sin(c * 6));
}

/** Festa de quem recuperou um amigo: pulinhos duros e garras batendo. */
export const festa: Quadro = (x) => {
  const { p, m, c } = x, u = (c * 2.6) % 1, pulo = Math.sin(Math.PI * u), k = janela(c, 0.35, 3.4, 0.2);
  olhar(x, 1 - k); fazer(p, c < 0.35 ? CARA.susto : CARA.gentil); x.boca = c < 0.35 ? 'ooo' : 'riso';
  p.cy = 0.1 * pulo * k; p.p1y = p.p2y = 0.17 * pulo * k; p.rola = 0.1 * Math.sin(c * 2.6 * Math.PI) * k; p.amassa = 1 - 0.05 * (1 - pulo) * k;
  for (const i of [0, 1]) mao(m[i], { esp: 'corpo', x: 0.32 * k + 0.03, y: misturar(0.1, 0.86, k), z: (i ? -1 : 1) * misturar(0.6, 0.16 + 0.3 * Math.abs(Math.sin(c * 2.6 * TAU)), k), garra: 1 });
};
