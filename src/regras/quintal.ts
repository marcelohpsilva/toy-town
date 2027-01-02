// A sucata do quintal: montinhos que se levam com um toque, os escondidos que a torre avista e a ronda da tropa.
import { CATADOR, HORA, QUARTEL, QUINTAL, TORRE, type AreaId } from './precos.ts';
import { MATERIAIS, type Material } from './conteudo/index.ts';
import { achar, caixasAbertas, moradias, doNivel, escolher, forca, receber, sortear, type Cidade, type Montinho } from './cidade.ts';

/** A cidade já passou do tamanho em que catar é o trabalho principal? Daqui em diante há menos montes, e cada um vale mais. */
export const cidadeGrande = (c: Cidade): boolean => moradias(c).length > QUINTAL.casas;
const aVista = (c: Cidade): Montinho[] => c.quintal.montinhos.filter((m) => !m.oculto);
const escondidos = (c: Cidade): Montinho[] => c.quintal.montinhos.filter((m) => m.oculto);
export function novoMontinho(c: Cidade, oculto: boolean, vale: number, canto?: { area: AreaId; lugares: number[] }): Montinho | null {
  const usados = c.quintal.montinhos.filter((m) => m.oculto === oculto && !m.area).map((m) => m.lugar), livres = canto?.lugares ?? Array.from({ length: oculto ? TORRE.lugares : QUINTAL.lugares }, (_, i) => i).filter((i) => !usados.includes(i));
  if (!livres.length) return null;
  // o tipo que falta no chão vem primeiro: o jogador sempre pode escolher o que catar
  const conta = (m: Material) => c.quintal.montinhos.filter((x) => x.feito === m).length, menor = Math.min(...MATERIAIS.map(conta));
  const novo: Montinho = { id: c.proximo++, lugar: escolher(c, livres), vale, oculto, feito: escolher(c, MATERIAIS.filter((m) => conta(m) === menor)), ...(canto ? { area: canto.area } : {}) };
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

// ---------- cidade grande: dois cantos por caixa ----------
/** O pátio fica na frente da primeira caixa: o que ainda está lá conta como dela. */
export const montesDa = (c: Cidade, a: AreaId): Montinho[] => c.quintal.montinhos.filter((m) => (m.area ?? 'encomenda') === a);
/** Um monte num canto livre da caixa. Devolve null quando ela já tem os que cabem. */
export function novoCanto(c: Cidade, a: AreaId, vale: number): Montinho | null {
  const l = montesDa(c, a); if (l.length >= QUINTAL.cantos) return null;
  const livres = Array.from({ length: QUINTAL.cantos }, (_, i) => i).filter((i) => !l.some((m) => m.area && m.lugar === i)), m = novoMontinho(c, false, vale, { area: a, lugares: livres }); return m;
}
function cairNosCantos(c: Cidade, tempo: number): void {
  const q = c.quintal;
  for (const a of caixasAbertas(c)) {
    let falta = (q.cantos[a] ?? QUINTAL.volta) - tempo;
    while (falta <= 0) {
      // primeiro os dois cantos; depois eles engordam até o triplo do que um montinho guardava
      const magro = montesDa(c, a).find((m) => m.area && m.vale < QUINTAL.porMontinho * QUINTAL.vezes);
      if (novoCanto(c, a, QUINTAL.vezes)) falta += QUINTAL.volta; else if (magro) { magro.vale += QUINTAL.vezes; falta += QUINTAL.volta; } else { falta = 0; break; }
    }
    q.cantos[a] = falta;
  }
}
/** A torre, na cidade grande, não faz monte novo: acha coisa boa embaixo de um que já existe, ou cai num canto vazio. */
function avistar(c: Cidade, vale: number): boolean {
  if (c.quintal.montinhos.filter((m) => m.avistado || m.oculto).length >= TORRE.cabem) return false;
  const l = caixasAbertas(c).filter((a) => !montesDa(c, a).some((m) => m.avistado)); if (!l.length) return false;
  const a = escolher(c, l), m = montesDa(c, a).find((x) => x.area) ?? novoCanto(c, a, 0); if (!m) return false;
  m.vale += vale; m.avistado = true; return true;
}
/** Os catadores andam sozinhos e põem no bolso o que acham. Com o jogo fechado, param depois de `CATADOR.horas`. Chamar antes de somar `tempo` em `c.fora`. */
export function catarSozinhos(c: Cidade, tempo: number, aberto: boolean): number {
  const vale = aberto ? tempo : Math.min(tempo, Math.max(0, CATADOR.horas * HORA - c.fora.tempo)), q = c.quintal;
  q.cata += (vale / HORA) * CATADOR.porHora * caixasAbertas(c).length; const n = Math.floor(q.cata + 1e-9); q.cata = Math.max(0, q.cata - n);
  return n ? receber(c, 'sucata', n) : 0;
}

/** Um toque leva o montinho inteiro. */
export function catar(c: Cidade, id: number): Montinho | null {
  const l = c.quintal.montinhos, i = l.findIndex((m) => m.id === id);
  if (i < 0) return null;
  const [m] = l.splice(i, 1);
  receber(c, 'sucata', m.vale, m.feito);
  // recolhido um, o próximo cai em `volta`: nem na hora, nem duas vezes mais tarde
  if (m.area) { c.quintal.cantos[m.area] = QUINTAL.volta; if (m.avistado && c.quintal.avista <= 0) c.quintal.avista = doNivel(TORRE.acada, achar(c, 'torre')?.predio.nivel ?? 1); return m; }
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
  const grande = cidadeGrande(c);
  if (grande) cairNosCantos(c, tempo); else q.peca -= tempo;
  while (!grande && q.peca <= 0) { if (!cairPeca(c)) { q.peca = 0; break; } q.peca += QUINTAL.peca; }
  const torre = achar(c, 'torre')?.predio;
  if (torre) {
    q.avista -= tempo * forca(torre);
    while (q.avista <= 0 && grande) { if (!avistar(c, doNivel(TORRE.vale, torre.nivel))) { q.avista = 0; break; } q.avista += doNivel(TORRE.acada, torre.nivel); }
    while (q.avista <= 0 && !grande) { if (escondidos(c).length >= TORRE.cabem) { q.avista = 0; break; } novoMontinho(c, true, doNivel(TORRE.vale, torre.nivel)); q.avista += doNivel(TORRE.acada, torre.nivel); }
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
