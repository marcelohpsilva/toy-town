// Sons da rodada 3: os pets, o escudo e as armas, a prefeitura, a greve em marcha, quem chega e quem vai embora.
import { TAU, suave } from '../nucleo/matematica';
import { acabar, bater, chiado, estalo, filtrar, juntar, oscilar, saturar, silencio, somar, type Curva, type Onda } from './dsp';
import { apito, latido, luva, placa, pontos, semitons, sorte, varia } from './efeitos';
import { hertz } from './musica';
import { lata, toco, vapor } from './robo';
import { fumf } from './urso';

const env = (d: number, entra = 0.01, sai = 0.05): Curva => (t) => suave(t / entra) * (1 - suave((t - d + sai) / sai)), sino = (f: number, t60 = 0.6): Onda => bater([[f, 0.8, t60], [f * 2.76, 0.18, 0.14], [f * 5.4, 0.07, 0.05]]);
/** Cachorro de meia: mais grosso que a Snow, e com mais opinião. */
export const caozinho = (s: number): Onda => acabar(juntar([latido(s, { sai: 300, pico: 540, chega: 380, d1: 0.05, d2: 0.1, volta: 0, sujo: 4 })], [latido(s + 1, { sai: 330, pico: 600, chega: 410, d1: 0.05, d2: 0.1, volta: 0, sujo: 4 }), 0.21, s % 3 ? 0.9 : 0]));
/** Miau: sobe, segura e desce, com desprezo. */
export const miau = (s: number): Onda => { const R = sorte(s, 501), k = varia(R, 0.09), d = 0.62 * varia(R, 0.15), f = pontos(0, 480 * k, 0.12, 820 * k, d * 0.6, 760 * k, d, 430 * k); return acabar(filtrar(saturar(juntar([apito(d, f, env(d, 0.05, 0.2), s, { largura: 0.4, ar: 0.12, corpo: [900, 2100, 3600] })], [oscilar(d, f, (t) => 0.4 * env(d, 0.05, 0.2)(t), 'serra'), 0, 0.4]), 1.6), 'faixa', pontos(0, 700, 0.18, 1900, d, 900), 0.8)); };
/** Seis patas de clipe, em fila. */
export const formiguinha = (s: number): Onda => { const R = sorte(s, 502), k = varia(R, 0.2), y = silencio(0.24); for (let i = 0; i < 6; i++) somar(y, estalo(0.0012, 3400 * k * varia(R, 0.18), 2, s * 17 + i, 0.5 + 0.4 * R()), 0.005 + i * 0.035 * varia(R, 0.12)); somar(y, filtrar(chiado(0.22, env(0.22, 0.03, 0.08), s), 'faixa', 2600 * k, 1.2), 0.005, 0.12); return acabar(y); };
/** Moeda que caiu na mão certa. */
export const moeda = (s: number): Onda => { const k = varia(sorte(s, 503), 0.03); return acabar(juntar([sino(1568 * k, 0.12)], [sino(2093 * k, 0.4), 0.07])); };
/** Água entrando pela casa, com um "glu" no fim. */
export const enxurrada = (s: number): Onda => { const R = sorte(s, 504), d = 1.3, y = filtrar(chiado(d, (t) => env(d, 0.15, 0.6)(t) * (0.7 + 0.3 * Math.sin(TAU * 7 * t)), s), 'faixa', (t) => 700 + 900 * suave(t / 0.5), 0.7); for (let i = 0; i < 9; i++) { const f = 320 + 420 * R(); somar(y, oscilar(0.09, (t) => f + 3800 * t, (t) => 0.5 * suave(t / 0.004) * Math.exp(-t / 0.025)), 0.1 + 1.0 * R()); } return acabar(y); };
/** Móvel arrastado por alguém muito pequeno. */
export const arrasta = (s: number): Onda => { const R = sorte(s, 505), d = 1.1, f = 130 * varia(R, 0.12); return acabar(filtrar(saturar(oscilar(d, (t) => f * (1 + 0.16 * Math.sin(TAU * 5 * t) + 0.05 * Math.sin(TAU * 31 * t)), (t) => env(d, 0.05, 0.1)(t) * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 2.4 * t))), 'serra'), 2), 'faixa', 620, 0.8)); };
/** O escudo acende: acorde que sobe, com vidro. E apaga, com uma rachadura. */
export const escudoLiga = (s: number): Onda => { const k = varia(sorte(s, 506), 0.015), y = silencio(1.1); [60, 67, 72, 76, 79].forEach((n, i) => { const f = hertz(n) * k; somar(y, oscilar(0.9 - i * 0.07, () => f, (t) => 0.3 * suave(t / 0.04) * Math.exp(-t / 0.3)), i * 0.055); somar(y, sino(f * 2, 0.4), i * 0.055, 0.25); }); return acabar(y); };
export const escudoRacha = (s: number): Onda => { const R = sorte(s, 507), y = silencio(1.1); for (let i = 0; i < 16; i++) somar(y, sino((1700 + 3200 * R()) * varia(R, 0.1), 0.12), 0.02 + 0.7 * R() ** 2, 0.5); somar(y, estalo(0.004, 2400, 1, s), 0); [76, 72, 67].forEach((n, i) => somar(y, sino(hertz(n), 0.3), 0.28 + i * 0.14, 0.5)); return acabar(y); };
export const bolhaEstoura = (s: number): Onda => { const k = varia(sorte(s, 508), 0.15); return acabar(juntar([oscilar(0.12, (t) => k * (500 + 2600 * t), (t) => 0.4 * suave(t / 0.03) * (1 - suave((t - 0.09) / 0.03)))], [estalo(0.003, 2600 * k, 0.8, s), 0.12], [filtrar(chiado(0.06, (t) => Math.exp(-t / 0.012), s), 'agudo', 3000), 0.12, 0.6])); };
/** Bexiga d'água: pano molhado e respingo. */
export const bexigada = (s: number): Onda => { const R = sorte(s, 509), k = varia(R, 0.1); return acabar(juntar([filtrar(chiado(0.5, (t) => suave(t / 0.003) * Math.exp(-t / 0.09), s), 'grave', (t) => 5200 * k * Math.exp(-t / 0.12) + 500, 1)], [oscilar(0.16, (t) => 260 * k * Math.exp(-t / 0.05) + 70, (t) => Math.exp(-t / 0.05)), 0, 0.8], ...Array.from({ length: 6 }, (_, i): [Onda, number, number] => [oscilar(0.05, (t) => (700 + 500 * R()) * k + 5000 * t, (t) => 0.4 * Math.exp(-t / 0.014)), 0.12 + 0.05 * i, 0.6]))); };
/** Míssil de espuma: assobio que sobe demais e um "puf". */
export const foguete = (s: number): Onda => { const k = varia(sorte(s, 510), 0.06), d = 0.85; return acabar(juntar([filtrar(chiado(d, (t) => env(d, 0.04, 0.1)(t) * 0.9, s), 'faixa', (t) => k * (900 + 2400 * (t / d)), 1.6)], [oscilar(d, (t) => k * (520 + 900 * (t / d)), env(d, 0.06, 0.1)), 0, 0.35], [fumf(s), d, 1.1])); };
/** Alarme de latinha com barbante. */
export const alarmada = (s: number): Onda => { const R = sorte(s, 511), y = silencio(1); for (let i = 0; i < 8; i++) somar(y, lata(R, { f: 620 + 260 * (i % 2), t60: 0.13 }), i * 0.115, 0.8); return acabar(y); };
/** Martelo de presidir reunião: três batidas, para uma plateia que não veio. */
export const ordem = (s: number): Onda => acabar(juntar([toco(s)], [toco(s + 1), 0.16], [toco(s + 2), 0.36, 1.2]));
/** Fanfarra de posse, com duas cornetas que discordam de meio tom. */
export const fanfarra = (s: number): Onda => { const y = silencio(1.9), k = varia(sorte(s, 512), 0.01); ([[67, 0, 0.13], [67, 0.15, 0.1], [67, 0.27, 0.1], [72, 0.4, 0.32], [71, 0.76, 0.12], [72, 0.9, 0.12], [76, 1.05, 0.75]] as const).forEach(([n, t, d]) => { for (const [q, v] of [[1, 1], [1.018, 0.6]] as const) { const f = hertz(n) * k * q; somar(y, filtrar(oscilar(d, () => f, (u) => v * env(d, 0.012, 0.05)(u) * (0.8 + 0.2 * Math.exp(-u / 0.06)), 'serra'), 'grave', (u) => 900 + 2600 * suave(u / 0.05), 1.2), t); } }); return acabar(y); };
/** Apito de lata de quem acha que manda: dois sopros curtos e a bolinha de cortiça chacoalhando dentro. */
export const apitinho = (s: number): Onda => { const R = sorte(s, 517), y = silencio(0.62), f = 2050 * varia(R, 0.05); ([[0, 0.12], [0.17, 0.38]] as const).forEach(([t, d], i) => somar(y, apito(d, (u) => f * (1 + 0.035 * Math.sin(TAU * 31 * u) + 0.03 * suave(u / 0.05)), env(d, 0.008, 0.05), s + i, { ar: 0.35 }), t, 0.8)); return acabar(y); };
/** Patinho de borracha: um aperto, um quac e meio. */
export const quac = (s: number): Onda => { const R = sorte(s, 518), y = silencio(0.4), k = varia(R, 0.08); ([[0, 0.16, 1], [0.2, 0.12, 0.6]] as const).forEach(([t, d, v]) => { const f = 410 * k; somar(y, filtrar(saturar(oscilar(d, (u) => f * (1.25 - 0.5 * suave(u / d)), env(d, 0.01, 0.05), 'serra'), 2), 'faixa', 1250, 1.3), t, 0.8 * v); }); return acabar(y); };
/** Refrão de passeata: quatro notas de apito e um bumbo de lata. */
export const apitaco = (s: number): Onda => { const R = sorte(s, 513), y = silencio(1.7), base = hertz(74) * varia(R, 0.02); [0, 0, 3, 0].forEach((n, i) => { const f = base * semitons(n), t = [0, 0.3, 0.6, 0.9][i], d = i === 3 ? 0.5 : 0.22; somar(y, apito(d, (u) => f * (1 + 0.05 * Math.sin(TAU * 22 * u)), env(d, 0.01, 0.04), s + i, { ar: 0.3 }), t, 0.8); }); for (let i = 0; i < 4; i++) { somar(y, juntar([bater([[96, 1, 0.16], [190, 0.6, 0.1]])]), i * 0.4, 0.9); somar(y, lata(R, { f: 700, t60: 0.08 }), i * 0.4 + 0.2, 0.35); } return acabar(y); };
/** Batida na porta: três toques e uma tossida de lata. */
export const tocToc = (s: number): Onda => { const y = silencio(0.6); [0, 0.15, 0.32].forEach((t, i) => somar(y, toco(s + (i === 2 ? 1 : 0)), t, i === 2 ? 1 : 0.8)); return acabar(y); };
/** Porta batida por quem quer ser ouvido. O quadro cai depois. */
export const portaBate = (s: number): Onda => { const R = sorte(s, 514); return acabar(juntar([bater([[82, 1.2, 0.2], [164, 0.8, 0.14], [330, 0.5, 0.08]])], [placa(R, { de: 160, ate: 1700, n: 20, t60: 0.2, forca: 2 })], [placa(R, { de: 900, ate: 5200, n: 12, t60: 0.08 }), 0.52, 0.5])); };
/** Violino de brinquedo para despedidas. */
export const violininho = (s: number): Onda => { const y = silencio(2.3), k = varia(sorte(s, 515), 0.015); ([[76, 0, 0.55], [74, 0.5, 0.4], [72, 0.86, 0.4], [71, 1.22, 0.95]] as const).forEach(([n, t, d]) => { const f = hertz(n) * k; somar(y, filtrar(oscilar(d, (u) => f * (1 + 0.012 * Math.sin(TAU * 6.4 * u) * suave(u / 0.2)) * (1 - 0.03 * Math.exp(-u / 0.05)), env(d, 0.07, 0.12), 'serra'), 'faixa', 1500, 0.7), t); }); return acabar(y); };
/** Pacote do correio com alguém dentro. */
export const bercinho = (s: number): Onda => { const y = silencio(1.5), k = varia(sorte(s, 516), 0.02); [79, 76, 79, 84].forEach((n, i) => somar(y, sino(hertz(n) * k, 0.7), i * 0.21, 0.8)); somar(y, luva(s), 0, 0.6); somar(y, apito(0.16, pontos(0, 1300, 0.08, 1900, 0.16, 1500), env(0.16), s), 1.05, 0.7); return acabar(y); };
/** Alavanca do forno: catraca, tranco e chama. */
export const alavanca = (s: number): Onda => { const R = sorte(s, 517), y = silencio(1.4); for (let i = 0; i < 5; i++) somar(y, estalo(0.002, 1500 + 160 * i, 1.4, s + i), i * 0.045, 0.7); somar(y, lata(R, { f: 300, t60: 0.2 }), 0.27, 1); somar(y, filtrar(chiado(0.8, (t) => suave(t / 0.2) * (1 - suave((t - 0.5) / 0.3)) * (0.7 + 0.3 * Math.sin(TAU * 13 * t)), s), 'grave', 700, 0.8), 0.4, 1.2); return acabar(y); };
export const chiaDeGrelha = (s: number): Onda => acabar(juntar([filtrar(vapor(s, 0.9), 'agudo', 1800), 0, 0.8], ...Array.from({ length: 7 }, (_, i): [Onda, number, number] => [estalo(0.0015, 3200, 1.4, s + i), 0.1 + 0.11 * i, 0.5])));
/** O tempo para: a fita perde a força. E volta. */
export const pausaDaFita = (s: number): Onda => { const k = varia(sorte(s, 518), 0.02), d = 0.55; return acabar(juntar([oscilar(d, (t) => k * (740 * (1 - t / d) ** 1.4 + 60), env(d, 0.01, 0.12), 'triangulo')], [estalo(0.003, 900, 1, s), d - 0.05, 0.8])); };
export const voltaDaFita = (s: number): Onda => { const k = varia(sorte(s, 519), 0.02), d = 0.42; return acabar(juntar([estalo(0.003, 900, 1, s), 0, 0.8], [oscilar(d, (t) => k * (80 + 660 * (t / d) ** 0.7), env(d, 0.02, 0.08), 'triangulo'), 0.02], [sino(1480 * k, 0.3), d, 0.6])); };
/** Uma caixa de papelão cai no quintal inteira. */
export const caixaNova = (s: number): Onda => { const R = sorte(s, 520), y = silencio(1.4); somar(y, filtrar(chiado(0.5, (t) => 0.6 * (t / 0.5) ** 2, s), 'faixa', (t) => 500 + 1400 * t, 1), 0); somar(y, bater([[64, 1.3, 0.24], [128, 0.8, 0.16], [260, 0.5, 0.09]]), 0.5); somar(y, placa(R, { de: 150, ate: 2100, n: 26, t60: 0.2, seca: 0.8, forca: 2 }), 0.5, 1); somar(y, placa(R, { de: 220, ate: 2600, n: 18, t60: 0.12, seca: 0.8 }), 0.78, 0.4); return acabar(y); };
/** Casa de lata, de blocos e de videogame caindo no lote. */
export const obraLata = (s: number): Onda => { const R = sorte(s, 521); return acabar(juntar([lata(R, { f: 240, t60: 0.34, n: 20, oca: 0.8 }), 0.36, 1.2], [bater([[90, 1, 0.16]]), 0.36], [lata(R, { f: 620, t60: 0.26, n: 14 }), 1.08, 0.8], [silencio(1.9)])); };
export const obraBlocos = (s: number): Onda => { const R = sorte(s, 522), y = silencio(1.8); for (let i = 0; i < 9; i++) { const f = 620 * semitons([0, 2, 4, 5, 7, 9, 11, 12, 16][i]); somar(y, juntar([bater([[f, 0.8, 0.05], [f * 1.9, 0.4, 0.03]])], [estalo(0.001, 3000, 1, s + i, 0.6)]), i < 6 ? 0.36 + i * 0.05 * varia(R, 0.1) : 1.08 + (i - 6) * 0.07); } return acabar(y); };
/** Liga, faz a musiquinha e trava na última nota. */
export const obraConsole = (s: number): Onda => { const y = silencio(1.9), R = sorte(s, 523), k = varia(R, 0.03); somar(y, placa(R, { de: 200, ate: 2600, n: 20, t60: 0.14 }), 0.36, 0.8); [523, 659, 784, 1047].forEach((f, i) => somar(y, oscilar(0.09, () => f * k, env(0.09, 0.003, 0.02), 'pulso', 0.25), 0.8 + i * 0.1, 0.4)); for (let i = 0; i < 6; i++) somar(y, oscilar(0.045, () => 1047 * k, env(0.045, 0.002, 0.01), 'pulso', 0.25), 1.24 + i * 0.07, 0.35); return acabar(y); };
