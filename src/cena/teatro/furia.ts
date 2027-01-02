// Morador furioso: a cena de quem está com uma carta aberta, mesmo que a felicidade esteja razoável. Cada um perde a cabeça do seu jeito.
// É só cena: nada disto gasta cômodo nem dinheiro. Ao resolver, entra a CALMA: ele para no meio do arremesso, olha para o objeto e o devolve ao lugar.
import * as G from '../../bonecos/gesto';
import { TAU, janela as j, limitar, misturar, pulso, suave } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';
import type { NomeDaCoisa } from './coisas';
import { passos, pulinho } from './danca';
import { entre, quica, type Ensaio } from './ensaio';
import type { CenaDeCasa } from './index';
import { SOLDADO } from './os-sete';

/** O fundo da sala, onde tudo bate. */
const FUNDO = -2.25;
/** Quebrou na parede: barulho, tremida e pó. */
const estoura = (e: Ensaio, t: number, x: number, y: number, tom = 0, z = FUNDO + 0.2): void => { e.som(t, 'quebrou', 0.6, tom); if (e.em(t)) { e.tremer(0.5); e.poeira(x, y, z, 0.16, 6); } };

/** Robô: seis pratos em fila, do menor para o maior. Arremessa, confere o estrago e anota. */
const PRATOS = 6;
const ROBO: CenaDeCasa = { dura: 15.6, faz(e, g) {
  const { t } = e, { p } = g, volta = 2.3, k = Math.min(PRATOS - 1, Math.floor(Math.max(0, t - 0.6) / volta)), u = t - 0.6 - k * volta, tam = (n: number) => 0.62 + 0.17 * n, vaga = (n: number) => -1.75 + 0.3 * n + 0.032 * n * n;
  const alvo = (n: number): [number, number, number] => [-1.5 + 0.62 * n, 2.45 + 0.35 * (n % 2), FUNDO];
  p.antena = 0.6; G.cara(g, 'furioso'); e.poe('tabua', -0.92, 0.5, 0.95, { tx: 1.5, tam: 0.95 }); for (const x of [-1.9, 0.02]) e.poe('caixote', x, 0, 0.95, { tam: 0.95, ty: 1.2 });
  const pega = j(u, 0, 0.5, 0.1), mira = j(u, 0.45, 0.85, 0.08), solta = j(u, 0.82, 1.1, 0.05), anota = j(u, 1.25, 2.2, 0.1), naMao = u > 0.3 && u < 0.86;
  e.anda(g, 0, vaga(k) * 0.35 + 0.35, -0.15, -0.35 * pega + 0.3 * anota); p.cabP = 0.35 * pega;
  G.mao(g, 0, 0.75, -0.25, -0.05, pega); G.mao(g, 0, -0.35, 0.85, 0.35, mira); G.mao(g, 0, 0.85, 0.45, 0.1, solta); p.frente = -0.14 * mira + 0.3 * solta;
  for (let n = k; n < PRATOS; n++) if (n > k || !naMao) { if (n > k || u < 0.3) e.poe('prato', vaga(n), 0.56, 0.95, { tam: tam(n) }); }
  if (naMao) { const [x, y, z] = e.mao(g, 0, 0); e.poe('prato', x, y, z, { tam: tam(k), rx: 1.1 * mira, rz: 0.3 }); }
  e.voa('prato', entre(u, 0.86, 1.18), [-0.2, 1.7, 0.1], alvo(k), 0.2, { tam: tam(k), rx: 1.3 }, 3);
  // os cacos ficam, também em ordem de tamanho
  for (let n = 0; n <= k; n++) if (n < k || u > 1.4) for (const l of [-1, 1]) e.poe('prato', alvo(n)[0] + 0.13 * l, 0.02, -1.45 + 0.07 * l, { tam: tam(n) * 0.85, tx: 0.5, rz: 0.25 * l, giro: n * 1.3 + l });
  for (let n = 0; n < PRATOS; n++) { const s = 0.6 + n * volta; e.som(s + 0.3, 'servo', 0.35, n); e.som(s + 0.84, 'vento', 0.5, 4 - n); estoura(e, s + 1.18, alvo(n)[0], alvo(n)[1], 6 - 2 * n); e.som(s + 1.4, 'bipRapido', 0.45, n); e.som(s + 1.95, 'tique', 0.6, n); }
  // a prancheta, e um risco para cada prato
  G.mao(g, 1, 0.5, 0.1, -0.25, 0.85); const [a, b, c] = e.mao(g, 0, 1); e.poe('tabuleta', a, b + 0.1, c + 0.05, { rx: -0.5, giro: 0.25 }); G.mao(g, 0, 0.55, 0.16 + 0.1 * Math.sin(t * 21), -0.2 + 0.1 * Math.cos(t * 13), anota); G.cara(g, 'orgulho', anota * 0.8); p.cabP += 0.35 * anota;
  if (e.cada(0.6, 15, volta * 2) >= 0) e.b.voz('robo', 'bravo', 0.75);
  if (e.cada(0.2, 15.4, 0.8) >= 0) { const [x, y, z] = e.cabeca(g, 0); e.sopro('vapor', x, y + 0.5, z - 0.2); }
} };

/** Urso: bate o travesseiro na parede até sair pena. Dorme no meio de um golpe. Acorda e continua. */
const URSO: CenaDeCasa = { dura: 15, faz(e, g) {
  const { t } = e, { p } = g, GOLPES = [1, 1.9, 2.8, 3.6, 4.3, 10.9, 11.6, 12.2, 12.8, 13.4], dorme = j(t, 5.1, 10.2, 0.25), bate = (q: number) => j(t, q - 0.45, q + 0.05, 0.09), ergue = Math.max(...GOLPES.map(bate), dorme * 0.9), desce = Math.max(...GOLPES.map((q) => pulso(t, q, 0.09)));
  e.poe('parede', 1.25, 0, 0.0, { giro: -1.15, tam: 1.45, rx: 0.03 * desce }); e.anda(g, 0, -0.3, 0.3, 1.0); G.cara(g, 'furioso');
  p.frente = 0.32 * desce - 0.12 * ergue * (1 - desce); p.treme = 0.5 * (1 - dorme); for (const m of [0, 1] as const) G.mao(g, m, 0.25 + 0.65 * desce, 0.95 - 0.75 * desce, 0.12, Math.max(0.75, ergue));
  const [a0, b0, c0] = e.mao(g, 0, 0), [a1, b1, c1] = e.mao(g, 0, 1); e.poe('travesseiro', (a0 + a1) / 2 + 0.1, (b0 + b1) / 2 + 0.05, (c0 + c1) / 2, { giro: 0.9, rx: 0.5, rz: -1.1 * desce, tam: 1.25, ty: 1 - 0.045 * GOLPES.filter((q) => q < t).length });
  GOLPES.forEach((q, n) => { if (e.em(q)) { e.toca('travesseiro', 1, -3 + (n % 3)); e.toca('tapinha', 0.5, -6); e.tremer(0.5); e.poeira(0.95, 1.25, 0.15, 0.25, 4 + n, 'algodao'); } });
  // pena no ar e pena no chão, cada vez mais
  const soltas = GOLPES.filter((q) => q < t).length * 2; for (let n = 0; n < soltas; n++) { const q = GOLPES[n >> 1], u = Math.min(1, (t - q) / (2.2 + e.acaso(n))), x = 0.95 - 2.1 * e.acaso(n + 30) * suave(u), z = 0.25 + 1 * e.acaso(n + 60) * u; e.poe('pena', x + 0.12 * Math.sin(t * 2.4 + n) * (1 - u), misturar(1.9 + 0.5 * e.acaso(n + 90), 0.03, u), z, { giro: n, rz: 0.5 * Math.sin(t * 3 + n) * (1 - u) }); }
  // dormiu com os braços no alto. O travesseiro também parou
  if (dorme > 0.1) { G.cara(g, 'dorme', dorme); p.bolha = 0.9 * dorme * (0.7 + 0.3 * Math.sin(t * 2.2)); p.rola = 0.1 * Math.sin(t * 1.4) * dorme; p.cabP = 0.35 * dorme; if (e.cada(5.6, 9.9, 1.5) >= 0) { e.toca('ronco', 0.5); const [x, y, z] = e.cabeca(g, 0); e.sopro('ze', x, y + 0.4, z); } }
  const acorda = j(t, 10.15, 10.7, 0.05); G.cara(g, 'susto', acorda); e.som(10.15, 'bolhaEstoura', 0.6); e.voz(10.2, 'urso', 'susto', 0.7); e.voz(0.5, 'urso', 'bravo'); e.voz(3.1, 'urso', 'bravo', 0.8); e.voz(11.1, 'urso', 'bravo');
  G.cara(g, 'esforco', j(t, 13.7, 15, 0.1)); p.amassa = 1 - 0.05 * Math.abs(Math.sin(t * 6)) * j(t, 13.7, 15, 0.1); e.som(13.9, 'arfar', 0.5, -5);
} };

/** Palhaço: pula no teto e volta. A cada volta, derruba outra coisa com o nariz. */
const NARIZ: readonly (readonly [NomeDaCoisa, number, number])[] = [['vaso', -1.45, 1], ['abajur', 1.35, 1], ['bule', -0.75, 1.3], ['cadeira', 0.8, 0.9], ['espelho', 1.9, 0.85]];
const PALHACO: CenaDeCasa = { dura: 15.5, faz(e, g) {
  const { t } = e, { p } = g, volta = 2.9, k = Math.floor((t - 0.5) / volta), u = t - 0.5 - Math.max(0, k) * volta, alvo = NARIZ[limitar(k, 0, 4)], l = Math.sign(alvo[1]);
  e.anda(g, 0, 0, 0); G.cara(g, 'furioso'); p.fecha = 0;
  // comprime, dispara, bate no teto, e na volta balança até o objeto
  const dentro = j(u, 0, 0.5, 0.12), sobe = entre(u, 0.5, 0.68), desce = entre(u, 0.86, 1.15), balanca = j(u, 1.2, 1.75, 0.13); p.amassa = 1 - 0.28 * dentro; p.mola = 1.95 * suave(sobe) * (1 - suave(desce)) + 0.16 * Math.max(0, quica(u - 1.15, 3, 15)) * (u > 1.15 ? 1 : 0); p.rola = -l * 0.95 * balanca * (Math.abs(alvo[1]) > 1.2 ? 1.15 : 0.85); p.treme = 0.8 * dentro;
  G.maos(g, 0.1, 0.95, 0.3, j(u, 0.5, 1.2, 0.08)); G.cara(g, 'susto', j(u, 0.66, 1, 0.04)); G.cara(g, 'orgulho', j(u, 1.9, 2.7, 0.1));
  for (let n = 0; n < 5; n++) { const s = 0.5 + n * volta, [nome, x, tam] = NARIZ[n], bateu = s + 1.38, cai = entre(t, bateu, bateu + 0.35), z = 0.15 + 0.25 * (n % 2); e.poe(nome, x + 0.25 * Math.sign(x) * cai, 0.1 * Math.sin(Math.PI * cai), z, { tam, rz: -Math.sign(x) * 1.5 * cai * cai, giro: 0.3 });
    e.som(s + 0.05, 'catraca', 0.35, n); e.som(s + 0.5, 'boing', 0.9, n * 2); e.som(s + 0.68, 'cabecada', 0.8, -n); if (e.em(s + 0.68)) { e.tremer(0.9); e.poeira(0, 3.7, 0, 0.3, 6); } if (e.em(bateu)) { e.toca('buzina', 0.45, 3 + n); e.sopro('estrela', x * 0.8, 1.2, z + 0.3); } estoura(e, bateu + 0.35, x, 0.2, n * 2 - 3, z + 0.2); }
  if (e.cada(0.9, 15, volta * 2) >= 0) e.b.voz('palhaco', 'bravo', 0.8);
} };

/** Mecânico: desmonta o sofá peça por peça e monta de novo, com raiva e torto. */
const PARTES = 5;
const MECANICO: CenaDeCasa = { dura: 16, faz(e, g) {
  const { t } = e, { p } = g, tira = entre(t, 0.8, 6.3) * PARTES, poe = entre(t, 7.6, 13.1) * PARTES, montando = t > 7.2, n = montando ? poe : tira, u = n % 1, ocupado = n > 0 && n < PARTES;
  G.cara(g, 'furioso'); e.anda(g, 0, montando ? 0.35 - 0.25 * u : -0.15 + 0.35 * u, 0.1, montando ? 0.9 - 1.3 * j(u, 0, 0.45, 0.1) : 0.9 - 1.5 * j(u, 0.5, 0.95, 0.1));
  // cinco blocos fazem o sofá. Certos na ida, tortos na volta
  const CERTO: readonly [number, number, number][] = [[0.75, 0, 0.1], [1.33, 0, 0.1], [0.75, 0.3, -0.16], [1.33, 0.3, -0.16], [1.04, 0.58, -0.2]], SOFA: NomeDaCoisa = 'gomoDeSofa';
  for (let i = 0; i < PARTES; i++) {
    const ordem = PARTES - 1 - i, saiu = tira - ordem, entrou = poe - i, [x, y, z] = CERTO[i], chao: [number, number, number] = [-1.9 + 0.42 * ordem, 0, 0.9 - 0.25 * (ordem % 2)], torto: [number, number, number] = [x + [-0.1, 0.16, 0.05, -0.12, 0.22][i], y + [0, 0, 0.04, 0.1, 0.16][i], z + [0.1, -0.08, 0.05, 0.1, 0][i]], l = { tam: 0.95, giro: 0.1 * i, rz: 0.4 * i };
    if (saiu < 0.5) e.poe(SOFA, x, y, z, { tam: 0.95 }); else if (saiu < 0.95) e.voa(SOFA, (saiu - 0.5) / 0.45, [x, y, z], chao, 1.1, { tam: 0.95 }, 2);
    else if (entrou < 0.3) e.poe(SOFA, ...chao, l); else if (entrou < 0.6) e.voa(SOFA, (entrou - 0.3) / 0.3, chao, torto, 1, { tam: 0.95 }, 1);
    else e.poe(SOFA, ...torto, { tam: 0.95, giro: [0.35, -0.4, 0.5, -0.3, 0.7][i], rz: [0.06, -0.1, 0.16, -0.2, 0.3][i] + 0.05 * Math.sin(t * 30) * Math.max(0, 1 - (entrou - 0.6) * 3) });
  }
  const puxa = ocupado ? (montando ? j(u, 0.3, 0.65, 0.08) : j(u, 0.1, 0.55, 0.08)) : 0; G.maos(g, 0.8, 0.05 + 0.4 * puxa, -0.02, ocupado ? 0.9 : 0); p.frente = 0.3 * puxa; p.treme = ocupado ? 0.5 + 0.8 * puxa : 0;
  for (let i = 0; i < PARTES; i++) { e.som(0.8 + (i + 0.5) * 1.1, 'desgruda', 0.7, i); e.som(0.8 + (i + 0.95) * 1.1, 'bloco', 0.8, -i); const s = 7.6 + (i + 0.6) * 1.1; e.som(s, 'bloco', 1, i * 2); e.som(s + 0.14, 'martelada', 0.7, -2); if (e.em(s)) { e.tremer(0.5); e.sopro('faisca', 0.9, 0.9, 0.4); } }
  // admira a obra. Uma peça cai. Ele finge que não viu
  const olha = j(t, 13.3, 15.8, 0.15); G.naCintura(g, olha); G.cara(g, 'orgulho', olha); e.voz(13.4, 'mecanico', 'feliz', 0.7); e.som(14.5, 'pecinha', 0.7); e.poe('parafuso', 1.35 + 0.3 * entre(t, 14.3, 14.6), 0.9 * (1 - entre(t, 14.3, 14.6) ** 2) + 0.04, 0.5, { rz: 1.4 }); G.cara(g, 'sonso', j(t, 14.6, 16, 0.08)); p.cabY = -0.7 * j(t, 14.6, 16, 0.12);
  e.voz(0.5, 'mecanico', 'bravo'); e.voz(4, 'mecanico', 'bravo', 0.8); e.voz(8.2, 'mecanico', 'bravo'); e.voz(11, 'mecanico', 'bravo', 0.8);
} };

/** Boneca: joga sapatos, um pé de cada par, e arruma o cabelo entre um e outro. */
const PARES: readonly NomeDaCoisa[] = ['salto', 'saltoAzul', 'saltoVerde', 'pantufa', 'sapatoVoador'];
const BONECA: CenaDeCasa = { dura: 15.5, faz(e, g) {
  const { t } = e, { p } = g, volta = 2.8, k = limitar(Math.floor((t - 0.5) / volta), 0, 4), u = t - 0.5 - k * volta, l = k % 2 ? 1 : -1, m = (k % 2) as 0 | 1, alvo = (n: number): [number, number, number] => [(n % 2 ? 1 : -1) * (0.7 + 0.3 * n), 2.2 + 0.3 * (n % 3), FUNDO];
  e.anda(g, 0, 0, 0.05, 0.35 * l * j(u, 0, 1.1, 0.12)); G.cara(g, 'furioso');
  // a fila de pares, no chão. O outro pé fica, sozinho, e isso é o pior
  PARES.forEach((n, i) => { const x = -1.7 + i * 0.85, foi = i < k || (i === k && u > 0.25); e.poe(n, x - 0.13, 0, 1.0, { tam: 1.25, giro: 0.4 }); if (!foi) e.poe(n, x + 0.16, 0, 1.0, { tam: 1.25, giro: 0.4 }); });
  const pega = j(u, 0, 0.35, 0.08), arma = j(u, 0.35, 0.75, 0.08), joga = j(u, 0.72, 1, 0.05), cabelo = j(u, 1.25, 2.55, 0.12); G.mao(g, m, 0.6, -0.6, 0.1, pega); p.abaixa = 0.4 * pega; G.mao(g, m, -0.3, 0.9, 0.35, arma); G.mao(g, m, 0.85, 0.5, 0.1, joga); p.frente = -0.12 * arma + 0.28 * joga;
  if (u > 0.25 && u < 0.76) { const [x, y, z] = e.mao(g, 0, m); e.poe(PARES[k], x, y, z, { tam: 1.4, rz: 0.5 }); } e.voa(PARES[k], entre(u, 0.76, 1.06), [0.3 * l, 1.8, 0.3], alvo(k), 0.25, { tam: 1.4 }, 4);
  for (let n = 0; n <= k; n++) if (n < k || u > 1.5) e.poe(PARES[n], alvo(n)[0], 0, -1.5 + 0.08 * n, { tam: 1.3, rz: 1.5, giro: n * 2 });
  // calma absoluta: as duas mãos no penteado, um retoque, e volta a fúria
  G.cara(g, 'orgulho', cabelo); G.mao(g, 0, 0.02, 0.98 + 0.05 * Math.sin(t * 9), 0.16, cabelo); G.mao(g, 1, 0.02, 0.98 + 0.05 * Math.cos(t * 9), 0.16, cabelo); p.cabT = 0.16 * Math.sin(t * 4) * cabelo; p.rola = 0.08 * l * cabelo;
  for (let n = 0; n < 5; n++) { const s = 0.5 + n * volta; e.som(s + 0.74, 'vento', 0.5, 5); estoura(e, s + 1.06, alvo(n)[0], alvo(n)[1], n * 2); e.som(s + 1.5, 'esfrega', 0.3, 6); e.som(s + 2.3, 'tique', 0.5, 7); if (e.em(s + 0.4)) e.b.voz('boneca', n % 2 ? 'susto' : 'bravo', 0.8); }
} };

/** Carrinho: dá voltas derrapando até o tapete enrolar nele. */
const CARRINHO: CenaDeCasa = { dura: 15, faz(e, g) {
  const { t } = e, { p } = g, gira = Math.min(t, 7.4), a = gira * (1.5 + gira * 0.16), enrola = suave((t - 6.3) / 1.1), sai = entre(t, 11.6, 12.6), r = 1 - enrola;
  const x = 1.55 * Math.cos(a) * r, z = 0.15 + 0.62 * Math.sin(a) * r; e.anda(g, 0, x, z, t < 7.4 ? -a - 0.35 : -a * 0 + 0.5 * Math.sin(t * 7) * j(t, 8.4, 11, 0.2), pulinho(t, 7.5, 0.25)); p.roda = t < 7.4 ? a * 9 : a * 9 + (t - 7.4) * 26 * j(t, 8.4, 11.4, 0.1); p.rola = 0.28 * (t < 7 ? 1 : 0); G.cara(g, 'furioso');
  if (e.cada(0.1, 7.2, 0.09) >= 0) e.sopro('poeira', x, 0.05, z + 0.1, [0, 0.8, 0.4], 0.7); if (e.cada(0.2, 7, 1.1) >= 0) { e.toca('vrum', 0.7, Math.floor(t)); e.toca('patina', 0.4, 2); } if (e.cada(0.9, 7, 1.6) >= 0) e.toca('freada', 0.5, 2);
  // o tapete: primeiro anda junto, depois vira um rolo com um carrinho dentro
  if (enrola < 1) e.poe('tapete', x * 0.25, 0, 0.2, { tam: 2.3, giro: -a * 0.35, tx: 1 - 0.75 * enrola, tz: 1 - 0.3 * enrola }); if (enrola > 0.3) { const q = p.giro, aberto = sai * 1.2; for (const n of [0, 1, 2, 3]) { const w = (n / 4) * TAU + t * 0.2 * (1 - enrola); e.poe('tapete', 0.82 * Math.cos(w) * enrola * (1 + aberto), Math.max(0.02, 0.52 + 0.56 * Math.sin(w) - 0.6 * sai), z + 0.15 + aberto * 0.3, { tam: 1.9, giro: 0.35 * Math.sin(q), rz: w + Math.PI / 2, tx: n % 2 ? 0.98 : 0.72, tz: 1.5 * (1 - 0.4 * sai) }); } }
  e.som(6.4, 'arrasta', 0.7); e.som(7.4, 'freada', 0.9); if (e.em(7.5)) { e.toca('capota', 0.6, 3); e.tremer(0.9); e.poeira(0, 0.1, 0.3, 0.7, 9); } G.cara(g, 'susto', j(t, 7.3, 8.4, 0.05)); e.voz(7.5, 'carrinho', 'susto'); e.voz(0.4, 'carrinho', 'bravo'); e.voz(4, 'carrinho', 'bravo');
  // acelera enrolado. Não vai a lugar nenhum, e narra isso
  const forca = j(t, 8.4, 11.4, 0.1); p.treme = 1.5 * forca; G.cara(g, 'esforco', forca); if (e.cada(8.5, 11.2, 0.9) >= 0) { e.toca('vrum', 0.6, -4); e.sopro('vapor', -0.3, 0.3, 0.3); } e.voz(9.6, 'carrinho', 'fala', 0.7); if (e.em(11.6)) { e.toca('esticaPano', 0.8); e.poeira(0, 0.2, 0.3, 0.5, 8); } G.cara(g, 'orgulho', j(t, 12, 14.6, 0.1)); G.maos(g, 0.3, 0.9, 0.4, j(t, 12, 14, 0.12)); e.voz(12.1, 'carrinho', 'feliz');
} };

/** Articulado: ergue o sofá com um braço, trava na pose e precisa pedir ajuda. */
const ARTICULADO: CenaDeCasa = { dura: 15.5, faz(e, g) {
  const { t } = e, { p } = g, pega = j(t, 0.9, 2.3, 0.2), ergue = suave((t - 2) / 0.9) * (1 - suave((t - 13.3) / 0.35)), trava = j(t, 3.5, 13.2, 0.05), solta = entre(t, 13.3, 13.65);
  e.anda(g, 0, -0.15, 0.1, 0.35 * pega); G.cara(g, 'furioso'); p.abaixa = 0.75 * pega; p.frente = 0.3 * pega - 0.05 * ergue; p.treme = 1.2 * j(t, 1.6, 3, 0.2); G.mao(g, 1, 0.5, -0.55, 0.3, pega); G.mao(g, 1, 0.05, 1.02, 0.1, ergue);
  const [x, y, z] = e.mao(g, 0, 1), u = Math.max(ergue, 0); e.poe('sofazinho', misturar(0.75, x, u) + 0.35 * solta, misturar(0, y + 0.02, u), misturar(0.35, z, u), { tam: 1.15, giro: 0.15, rz: 0.09 * Math.sin(t * 5) * (u > 0.9 ? 1 : 0) * (1 - trava) }); if (e.em(2)) e.toca('esforco', 0.6, 3); e.som(2.9, 'vento', 0.4, -4);
  // clac. Travou. Só os olhos se mexem
  e.som(3.5, 'junta', 1); if (e.em(3.5)) e.tremer(0.3); if (trava > 0.5) { G.cara(g, 'susto', j(t, 3.5, 5, 0.04)); p.olhoX = 0.9 * Math.sin((t - 5) * 2.2) * j(t, 4.8, 8, 0.1); G.cara(g, 'desconfiado', j(t, 5, 7.8, 0.1)); } G.mao(g, 0, 0.1, -0.5, 0.36, trava * (1 - j(t, 8, 13, 0.15)));
  const pede = j(t, 8, 13, 0.15); G.cara(g, 'triste', pede); G.encara(g, pede); G.mao(g, 0, 0.6, 0.4 + 0.25 * Math.sin(t * 8), 0.4, pede); e.voz(8.1, 'articulado', 'oi'); e.voz(9.9, 'articulado', 'triste'); e.voz(11.6, 'articulado', 'fala', 0.7); for (const q of [6.2, 10.9, 12.4]) e.som(q, 'rangido', 0.4, 3);
  // o sofá se resolve sozinho, para baixo
  e.som(13.25, 'junta', 0.8, -3); if (e.em(13.65)) { e.toca('quebrou', 0.8, -4); e.tremer(1.1); e.poeira(0.9, 0.1, 0.4, 0.6, 10); } G.cara(g, 'susto', j(t, 13.6, 14.2, 0.04)); G.cara(g, 'furioso', j(t, 14.2, 15.5, 0.08)); e.voz(0.5, 'articulado', 'bravo'); e.voz(14.3, 'articulado', 'bravo');
} };

/** Massinha: engole a cadeira e cospe uma cadeira de massinha. */
const MASSINHA: CenaDeCasa = { dura: 15, faz(e, g) {
  const { t } = e, { p } = g, chega = suave((t - 1) / 0.8), abre = j(t, 2, 3.7, 0.2), engole = entre(t, 2.9, 3.5), cheia = suave((t - 3.3) / 0.3) * (1 - suave((t - 8.7) / 0.15)), cospe = entre(t, 8.7, 9.25);
  e.anda(g, 0, -0.55 + 0.35 * chega * (1 - suave((t - 4) / 0.8)), 0.1, 0.9 - 0.75 * suave((t - 3.8) / 0.5) + 0.7 * suave((t - 8) / 0.4)); G.cara(g, 'furioso'); p.alto = 1 + 0.25 * abre + 0.2 * cheia; p.largo = 1 + 0.5 * cheia + 0.12 * abre; p.boca = Math.max(abre, j(t, 8.6, 9.4, 0.05)); G.maos(g, 0.8, 0.5, 0.4, abre);
  // a cadeira entra inteira: dá para ver a quina andando lá dentro
  if (engole < 1) e.poe('cadeira', 0.85 - 0.95 * engole, 0.45 * engole, 0.15 + 0.1 * engole, { giro: -0.5, tam: 1 - 0.55 * engole * engole, rz: 1.1 * engole }); e.som(2, 'estica', 0.8, -3); e.som(3.4, 'glup', 1, -4); if (e.em(3.5)) e.tremer(0.4);
  const mexe = cheia * Math.sin(t * 7); p.rola = 0.09 * mexe; p.largo += 0.05 * mexe; G.maos(g, 0.45, -0.5, 0.3, j(t, 4, 8, 0.2)); G.cara(g, 'sonso', j(t, 4, 5.6, 0.1)); G.cara(g, 'esforco', j(t, 5.8, 8.7, 0.15)); p.treme = 1.5 * j(t, 7, 8.7, 0.4); for (const q of [4.6, 5.7, 6.6]) e.som(q, 'croc', 0.6, q);
  // sai outra: mole, com as cores dele, e ainda tremendo
  if (cospe > 0) { const u = Math.min(1, cospe), treme = u >= 1 ? quica(t - 9.25, 3, 17) : 0, baba = suave((t - 11.6) / 2.6); e.poe('cadeiraMole', misturar(-0.1, 1.05, u), 0.9 * (1 - u) + 1.1 * 4 * u * (1 - u) * 0.5, 0.25, { giro: -0.5 + 4 * (1 - u), tam: 0.5 + 0.55 * u, ty: 1 - 0.22 * treme - 0.3 * baba, tx: 1 + 0.16 * treme + 0.12 * baba, rz: 0.12 * baba }); }
  e.som(8.7, 'plop', 1, -5); e.som(9.25, 'splotch', 0.8, 3); if (e.em(9.25)) { e.tremer(0.5); e.poeira(1.05, 0.1, 0.3, 0.4, 7, 'gota', '#7a45d6'); } G.cara(g, 'orgulho', j(t, 9.5, 11.6, 0.1)); e.voz(9.6, 'massinha', 'feliz'); G.cara(g, 'desconfiado', j(t, 11.8, 13.4, 0.1)); G.cara(g, 'furioso', j(t, 13.5, 15, 0.1)); e.som(12, 'estica', 0.4, -6); e.voz(0.4, 'massinha', 'bravo'); e.voz(13.5, 'massinha', 'bravo');
} };

/** Dinossauro: ruge baixinho, pede desculpa e derruba a estante com a cauda. */
const DINOSSAURO: CenaDeCasa = { dura: 15, faz(e, g) {
  const { t } = e, { p } = g, enche = j(t, 0.8, 2.6, 0.5), rugiu = j(t, 2.6, 3.6, 0.08), desculpa = j(t, 4, 6.6, 0.2), vira = suave((t - 6.8) / 0.55), cai = entre(t, 7.15, 7.7), olha = j(t, 8.3, 10.4, 0.15), arruma = j(t, 11, 14.4, 0.2);
  e.anda(g, 0, -0.35, 0.2, 0.15 - 1.25 * vira + 1.9 * suave((t - 8.1) / 0.5)); G.cara(g, 'furioso'); p.amassa = 1 + 0.16 * enche; p.cabP = 0.3 * enche; G.maos(g, 0.4, 0.7, 0.5, enche); p.treme = 1.2 * enche; p.boca = Math.max(p.boca, 0.55 * rugiu); e.som(2.6, 'rugido', 0.22, 7); e.som(0.9, 'arfar', 0.5, -7);
  // desculpou-se com a sala toda. E virou para ir embora
  G.cara(g, 'triste', desculpa); G.encara(g, desculpa); p.frente = 0.35 * desculpa * Math.abs(Math.sin((t - 4) * 2.4)); G.maos(g, 0.7, 0.1, -0.3, desculpa); e.voz(4.1, 'dinossauro', 'triste', 0.8); p.rabo = 1.1 * Math.sin(t * 3) * (1 - vira) * 0.4 + 1.3 * j(t, 6.9, 7.5, 0.1);
  const q = cai * cai; e.poe('estante', 1.2, 0, -0.15, { giro: -0.35, rz: -1.45 * q }); const COISAS: readonly [NomeDaCoisa, number][] = [['vaso', 1.5], ['trofeu', 1.5], ['bule', 0.95], ['despertador', 0.95], ['xicara', 0.42]];
  COISAS.forEach(([n, y], i) => { const u = entre(t, 7.35, 7.85 + 0.06 * i), x = 1.0 + 0.2 * (i % 3); if (cai <= 0) e.poe(n, x, y, -0.1, { tam: 0.8 }); else if (u < 1) e.voa(n, Math.max(0.01, u), [x, y, -0.1], [1.9 - 0.5 * i, 0.05, 0.9 - 0.12 * i], 0.3, { tam: 0.8 }, 1); else if (!(arruma > 0.3 && i === 1)) e.poe(n, 1.9 - 0.5 * i, 0.05, 0.9 - 0.12 * i, { tam: 0.8, rz: 1.5, giro: i }); });
  if (e.em(7.15)) e.toca('tapinha', 0.7, -5); if (e.em(7.65)) { e.toca('quebrou', 1, -5); e.tremer(1.3); e.poeira(1.6, 0.1, 0.3, 0.8, 12); } e.som(7.9, 'quebrou', 0.7, 3); e.som(8.1, 'toco', 0.6); e.som(8.9, 'pilhaRola', 0.5);
  G.cara(g, 'susto', j(t, 7.6, 9, 0.05)); e.voz(7.8, 'dinossauro', 'susto'); G.maos(g, 0.35, 0.95, -0.1, olha); G.cara(g, 'triste', olha * 0.9); e.voz(9.2, 'dinossauro', 'triste', 0.8);
  // levanta uma coisa só, com todo o cuidado, e põe em cima do entulho
  if (arruma > 0.3) { G.maos(g, 0.7, 0.05, -0.2, arruma); const [a, b, c] = e.mao(g, 0, 0); e.poe('trofeu', a + 0.1, b, c + 0.1, { tam: 0.8, rz: 0.2 * Math.sin(t * 3) }); G.cara(g, 'sonso', arruma); } p.cabP += 0.3 * arruma; e.voz(12, 'dinossauro', 'fala', 0.5); if (e.em(14.3)) e.toca('toco', 0.5, 4); e.voz(0.4, 'dinossauro', 'bravo', 0.7);
} };

/** O soldado não manda carta: se um dia mandar, guerreia com a cozinha, como sempre. */
export const FURIA: Record<Tipo, CenaDeCasa> = { robo: ROBO, urso: URSO, palhaco: PALHACO, soldado: SOLDADO.quebra, mecanico: MECANICO, boneca: BONECA, carrinho: CARRINHO, articulado: ARTICULADO, massinha: MASSINHA, dinossauro: DINOSSAURO };

/** O que cada um tinha na mão quando a carta foi resolvida. */
const NA_MAO: Record<Tipo, NomeDaCoisa> = { robo: 'prato', urso: 'travesseiro', palhaco: 'vaso', soldado: 'torrada', mecanico: 'gomoDeSofa', boneca: 'salto', carrinho: 'cone', articulado: 'cadeira', massinha: 'cadeiraMole', dinossauro: 'trofeu' };
/** Parou no meio do arremesso. Olha para o objeto. Devolve ao lugar, ajeita, e faz cara de quem nunca fez nada. */
export const calma = (tipo: Tipo): CenaDeCasa => ({ dura: 6.2, faz(e, g) {
  const { t } = e, { p } = g, o = NA_MAO[tipo], segura = t < 3.5, arma = j(t, -1, 1.3, 0.15), examina = j(t, 1.3, 2.5, 0.15), anda = entre(t, 2.5, 3.2), deixa = j(t, 3.1, 3.8, 0.12), ajeita = j(t, 4, 4.6, 0.08), sonso = j(t, 4.7, 6.2, 0.12), grande = tipo === 'articulado' || tipo === 'massinha' ? 0.8 : 1.1;
  e.anda(g, 0, -0.45 + 0.35 * suave(anda), 0.1, 0.8 * suave((t - 2.4) / 0.3) * (1 - suave((t - 4.6) / 0.3))); passos(g, tipo, anda * 1.4, j(t, 2.5, 3.2, 0.08)); e.poe('mesa', 0.95, 0, 0.05, { tam: 0.8 });
  G.cara(g, 'furioso', j(t, -1, 0.35, 0.1)); G.cara(g, 'susto', j(t, 0.3, 1.3, 0.06)); G.cara(g, 'desconfiado', examina); G.cara(g, 'triste', j(t, 2.5, 4, 0.1) * 0.5); G.cara(g, 'sonso', sonso); G.encara(g, Math.max(j(t, 0.5, 1.2, 0.06), sonso));
  G.mao(g, 0, 0.1, 0.8, 0.62, arma); G.mao(g, 0, 0.62, 0.3, -0.12, Math.max(examina, j(t, 2.4, 3.3, 0.1) * 0.9)); G.mao(g, 0, 0.85, 0.02, -0.1, deixa); G.mao(g, 0, 0.8, 0.12, -0.1, ajeita); p.cabP = 0.25 * examina + 0.3 * deixa; p.frente = 0.15 * deixa; if (sonso > 0.1) G.maos(g, -0.25, -0.75, 0.05, sonso);
  if (segura) { const [x, y, z] = e.mao(g, 0, 0); e.poe(o, x + 0.04, y - 0.02, z + 0.04, { tam: grande, rz: 0.4 * arma }); } else e.poe(o, 0.95, 0.56 + (o === 'travesseiro' ? 0.05 : 0), 0.05, { tam: grande, giro: 0.35 * (1 - suave((t - 4.1) / 0.3)) });
  e.som(0.02, 'freada', 0.25, 9); e.voz(0.5, tipo, 'susto', 0.6); e.som(3.5, o === 'travesseiro' ? 'fumf' : 'toco', 0.6, 3); e.som(4.2, 'tique', 0.5, 5); if (e.em(4.3)) e.sopro('estrela', 0.95, 1, 0.3); e.voz(4.9, tipo, 'feliz', 0.6);
} });

