// O urso na cena da caixa: sentinela, refém e sentinela outra vez, sempre dormindo.
import { TAU, janela, misturar, suave } from '../../nucleo/matematica';
import { RONCOS_DA_CAIXA, SEQUESTRO as S, naBoca } from '../../cena/sequestro';
import { fazer, salto } from '../boneco';
import { amassar, mao, olhar, ronco, type Quadro } from './gestos';
import { CARAS_URSO as CARA } from './rosto';
import { RONCO } from './tempos';

/** Dorme em pé, de sentinela, com a pata na testa. */
export const guarda: Quadro = (x) => {
  const { c } = x;
  sentinela(x);
  ronco(x, (c % RONCO) / RONCO);
};
function sentinela({ p, m, c }: Parameters<Quadro>[0]): void {
  fazer(p, CARA.dormindo); p.cabP -= 0.16; p.cabT += 0.16 + 0.05 * Math.sin(c * 1.1); p.rola += 0.05 * Math.sin(c * (TAU / 5.7)); p.frente += 0.04;
  mao(m[0], { esp: 'cabeca', x: 0.34, y: 0.36, z: 0.36, dobra: 0.5 }); mao(m[1], { x: 0.0, y: 0.08, z: -0.42 });
}
/** Pendurado na boca de alguém, mole como pano. */
export const levado: Quadro = (x) => {
  const { p, m, c } = x;
  fazer(p, CARA.dormindo); p.riso = 1;
  for (const i of [0, 1]) mao(m[i], { mole: 1, x: 0.1, y: -0.05, z: (i ? -1 : 1) * 0.34 });
  p.cabP = -0.18 + 0.05 * Math.sin(c * 7); p.cabT = 0.12 * Math.sin(c * 6); p.p1r = 0.5; p.p2r = 0.35; p.p1x = 0.05; p.p1y = 0.02; p.amassa = 1.05;
};
export const caixa: Quadro = (x) => {
  const { p, m, c } = x;
  if (naBoca(c)) levado(x);
  else {
    sentinela(x);
    const v = c - S.solta;
    if (v > 0) { amassar(x, v, 1.1); p.rola += 0.16 * Math.exp(-v * 2.4) * Math.sin(v * 13); if (v < 0.5) mao(m[0], { x: 0.1, y: 0.05 + 0.3 * v, z: 0.42 }); }
    if (c > S.acorda && c < S.dorme) {
      // abre um olho só e bate continência: tudo em ordem
      const k = janela(c, S.acorda, S.dorme, 0.12), q = c - S.continencia;
      p.palpD = misturar(0, 0.95, k); p.palpE = misturar(0, 0.45, k); p.sobD = 0.8 * k; p.cabP += 0.2 * k; p.cabT -= 0.16 * k; p.riso = 1; p.cy += 0.05 * salto(q, 0.2); p.barriga += 0.5 * k;
      olhar(x, 0.8 * k, 0.4);
      mao(m[0], { esp: 'cabeca', x: 0.32, y: 0.37 + 0.12 * salto(q + 0.12, 0.2), z: 0.38 + 0.2 * salto(q + 0.12, 0.2), dobra: 0.7 });
    }
    if (c >= S.dorme) p.cabP -= 0.12 * suave((c - S.dorme) / 0.3);
  }
  // o ronco não respeita nada disso
  for (const q of RONCOS_DA_CAIXA) { const u = (c - q) / RONCO; if (u >= 0 && u < 1 && !(q < S.solta && c > S.solta)) ronco(x, u); }
  if (c > S.dorme + 0.1) ronco(x, (c - S.dorme - 0.1) / RONCO);
};
/** Caiu da boca da Bolinhas e continuou dormindo. */
export const solto: Quadro = (x) => {
  const { p, m, c } = x, chao = 0.34, v = c - chao;
  fazer(p, CARA.dormindo); p.riso = 0.8;
  const q = Math.min(1, c / chao);
  p.tomboZ = -1.5 * q * q; if (v > 0) { p.cabT = -0.1; mao(m[0], { x: 0.36, y: 0.3, z: 0.1 }); p.p1x = 0.16; amassar(x, v, 1.2); ronco(x, ((c - chao - 0.25) % RONCO) / RONCO); }
};
