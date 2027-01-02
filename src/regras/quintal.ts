// A sucata do quintal: montinhos que se levam com um toque, os escondidos que a torre avista e a ronda da tropa.
import { QUARTEL, QUINTAL, TORRE } from './precos.ts';
import { MATERIAIS, type Material } from './conteudo/index.ts';
import { achar, doNivel, escolher, forca, receber, sortear, type Cidade, type Montinho } from './cidade.ts';

const aVista = (c: Cidade): Montinho[] => c.quintal.montinhos.filter((m) => !m.oculto);
const escondidos = (c: Cidade): Montinho[] => c.quintal.montinhos.filter((m) => m.oculto);
export function novoMontinho(c: Cidade, oculto: boolean, vale: number): Montinho | null {
  const usados = c.quintal.montinhos.filter((m) => m.oculto === oculto).map((m) => m.lugar), livres = Array.from({ length: oculto ? TORRE.lugares : QUINTAL.lugares }, (_, i) => i).filter((i) => !usados.includes(i));
  if (!livres.length) return null;
  // o tipo que falta no chão vem primeiro: o jogador sempre pode escolher o que catar
  const conta = (m: Material) => c.quintal.montinhos.filter((x) => x.feito === m).length, menor = Math.min(...MATERIAIS.map(conta));
  const novo: Montinho = { id: c.proximo++, lugar: escolher(c, livres), vale, oculto, feito: escolher(c, MATERIAIS.filter((m) => conta(m) === menor)) };
  c.quintal.montinhos.push(novo);
  return novo;
}
/** Uma peça cai no quintal: começa um montinho ou engorda outro. Devolve false quando não cabe mais nada. */
export function cairPeca(c: Cidade): boolean {
  const l = aVista(c), magros = l.filter((m) => m.vale < QUINTAL.porMontinho);
  // primeiro espalha, depois engorda
  if (l.length < QUINTAL.montinhos && (!magros.length || l.length < 3 || sortear(c) < 0.4)) novoMontinho(c, false, 1);
  else if (magros.length) escolher(c, magros).vale++;
  else return false;
  return true;
}

/** Um toque leva o montinho inteiro. */
export function catar(c: Cidade, id: number): Montinho | null {
  const l = c.quintal.montinhos, i = l.findIndex((m) => m.id === id);
  if (i < 0) return null;
  const [m] = l.splice(i, 1);
  receber(c, 'sucata', m.vale, m.feito);
  // com tudo cheio o relógio esperava em zero: abriu lugar, ele volta a andar
  if (m.oculto) { if (c.quintal.avista <= 0) c.quintal.avista = doNivel(TORRE.acada, achar(c, 'torre')?.predio.nivel ?? 1); } else if (c.quintal.peca <= 0) c.quintal.peca = QUINTAL.peca;
  // quintal vazio pede socorro: a próxima peça já vem
  if (!aVista(c).length) c.quintal.peca = Math.min(c.quintal.peca, QUINTAL.socorro);
  return m;
}

/** Só alguns saem em ronda: com 26 soldados catando, a sucata não teria mais graça. */
const rondam = (c: Cidade): number => Math.min(QUARTEL.rondam, c.tropa.length);
/** Onde cada soldado está na ronda, de 0 (saindo) a 1 (chegando com a sucata). */
export function rondas(c: Cidade, relogio = c.ronda): number[] { const n = achar(c, 'quartel') ? rondam(c) : 0; return Array.from({ length: n }, (_, i) => (relogio / QUARTEL.volta + i / n) % 1); }

/** Passa o tempo no quintal. Devolve a sucata que os soldados trouxeram, que já entrou no bolso. */
export function passarQuintal(c: Cidade, tempo: number, aberto: boolean): number {
  const q = c.quintal;
  q.peca -= tempo;
  while (q.peca <= 0) { if (!cairPeca(c)) { q.peca = 0; break; } q.peca += QUINTAL.peca; }
  const torre = achar(c, 'torre')?.predio;
  if (torre) {
    q.avista -= tempo * forca(torre);
    while (q.avista <= 0) { if (escondidos(c).length >= TORRE.cabem) { q.avista = 0; break; } novoMontinho(c, true, doNivel(TORRE.vale, torre.nivel)); q.avista += doNivel(TORRE.acada, torre.nivel); }
  }
  const quartel = achar(c, 'quartel')?.predio;
  if (!quartel || !aberto || !c.tropa.length) return 0;
  // espalhados na ronda, os soldados chegam um de cada vez
  const vezes = () => Math.floor((c.ronda / QUARTEL.volta) * rondam(c)), antes = vezes();
  c.ronda += tempo * forca(quartel);
  return receber(c, 'sucata', (vezes() - antes) * QUARTEL.traz);
}

/** Perigos que a torre avisa e que os soldados enfrentam. Nenhum existe ainda: quando a etapa dos perigos entrar, é só preencher `c.catastrofes`. */
export const perigosAVista = (c: Cidade): unknown[] => (achar(c, 'torre') ? c.catastrofes : []);
