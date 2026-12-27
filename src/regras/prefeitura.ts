// A prefeitura: o que falta para subir, o que o próximo nível abre, quem manda e a eleição. O prefeito é graça pura: não muda número nenhum.
import { AREAS, BAIRROS, CAIXAS, DE_UTENSILIO, MODELOS, PREFEITO, PREFEITURA, QUARTEL, SUBIR, type AreaId, type BairroId } from './precos.ts';
import { CASAS, NOME_DO_BAIRRO, PERIGO_DO_BAIRRO, PERSONAGENS, PREFEITOS, UTENSILIOS, type Ocasiao, type Tipo, type UtensilioId } from './conteudo/index.ts';
import { cheia, dado, nivelMaximo, pagar, podePagar, precoDaPrefeitura, predios, type Cidade, type Erguido, type Preco } from './cidade.ts';

/** O que conta para subir: tudo, menos a mineradora desligada, que só espera ser vendida. */
const contam = (c: Cidade): Erguido[] => predios(c).filter((x) => !x.predio.desligada);
export const noTeto = (c: Cidade, x: Erguido): boolean => x.predio.nivel >= nivelMaximo(c, x.predio.tipo);
export interface Subida { nivel: number; preco: Preco; podePagar: boolean; /** Construções no teto, quantas precisam estar e quantas existem. */ tem: number; precisa: number; total: number; teto: number; pronta: boolean }
/** A lista do que falta para o próximo nível. Null no último. */
export function subida(c: Cidade): Subida | null {
  const preco = precoDaPrefeitura(c.prefeitura + 1);
  if (!preco) return null;
  const l = contam(c), tem = l.filter((x) => noTeto(c, x)).length, precisa = Math.max(1, Math.ceil(l.length * SUBIR - 1e-9)), da = podePagar(c, preco);
  return { nivel: c.prefeitura + 1, preco, podePagar: da, tem, precisa, total: l.length, teto: PREFEITURA[c.prefeitura - 1].maximo, pronta: da && tem >= precisa };
}
/** O que o nível traz, linha por linha, para a tela dizer antes. */
export function traz(nivel: number): string[] {
  const p = PREFEITURA[nivel - 1], l: string[] = [], chega = (Object.keys(PERSONAGENS) as Tipo[]).filter((t) => PERSONAGENS[t].chega === `prefeitura${nivel}`).map((t) => PERSONAGENS[t].curto);
  if (!p) return l;
  if (p.abre) { const n = CAIXAS.filter((a) => AREAS[a].bairro === p.abre).length, perigo = PERIGO_DO_BAIRRO[p.abre]; l.push(`${NOME_DO_BAIRRO[p.abre]}: mais ${n} caixas de 6 lotes.${perigo ? ` Perigo: ${perigo}, em breve.` : ''}`); }
  l.push(`Construções até o nível ${p.maximo}.`);
  for (const k of Object.keys(MODELOS) as (keyof typeof MODELOS)[]) if (nivel > 1 && MODELOS[k].desde === nivel) l.push(`${CASAS[k].nome}: imposto ${String(MODELOS[k].imposto).replace('.', ',')} vezes maior.`);
  if (chega.length) l.push(`Moradores novos: ${chega.join(', ')}.`);
  const q = QUARTEL.niveis.findIndex((x) => x.prefeitura === nivel); if (q > 0) l.push(`Quartel até o nível ${q + 1}.`);
  if (nivel === 3) l.push('Forno de cacos na mineradora. Obras passam a custar só bolinhas.');
  const u = (Object.keys(DE_UTENSILIO) as UtensilioId[]).filter((x) => nivel > 1 && DE_UTENSILIO[x].desde === nivel).map((x) => UTENSILIOS[x].nome.toLowerCase()); if (u.length) l.push(`Utensílios: ${u.join(', ')}.`);
  return l;
}
export const doBairro = (b: BairroId): AreaId[] => CAIXAS.filter((a) => AREAS[a].bairro === b);
/** A primeira caixa de cada bairro abre com a prefeitura; a segunda, quando a primeira enche. As do começo se compram. */
export function abrirDeGraca(c: Cidade): AreaId[] {
  const novas: AreaId[] = [];
  for (const b of Object.keys(BAIRROS) as BairroId[]) {
    if (c.prefeitura < BAIRROS[b].desde) continue;
    doBairro(b).forEach((a, i, l) => { if (!c.areas[a] && AREAS[a].abre === null && (i === 0 || cheia(c, l[i - 1]))) { c.areas[a] = [null, null, null, null, null, null]; novas.push(a); } });
  }
  return novas;
}
export function subirPrefeitura(c: Cidade): { nivel: number; abriu: AreaId[] } | null {
  const s = subida(c);
  if (!s?.pronta || !pagar(c, s.preco)) return null;
  c.prefeitura++;
  const abriu = abrirDeGraca(c);
  c.eleicao = c.prefeito ? candidatos(c) : null;
  return { nivel: c.prefeitura, abriu };
}
// ---------- quem manda ----------
/** Três candidatos, nenhum deles o prefeito atual. */
export function candidatos(c: Cidade): Tipo[] { return PREFEITOS.map((p) => p.tipo).filter((t) => t !== c.prefeito).map((t) => ({ t, x: dado(c, 0, 'eleição', c.prefeitura, t) })).sort((a, b) => a.x - b.x).slice(0, PREFEITO.candidatos).map((x) => x.t); }
export const promessa = (c: Cidade, t: Tipo): string => { const l = PREFEITOS.find((p) => p.tipo === t)!.promessas; return l[Math.floor(dado(c, 0, 'promessa', c.prefeitura, t) * l.length)]; };
/** Escolhe ou troca o prefeito. Null mantém o atual e encerra a eleição. */
export function eleger(c: Cidade, t: Tipo | null): { saiu: Tipo | null } | null {
  if (t && !PREFEITOS.some((p) => p.tipo === t)) return null;
  const antes = c.prefeito;
  if (t) c.prefeito = t;
  c.eleicao = null;
  return { saiu: t && antes && antes !== t ? antes : null };
}
/** A próxima fala do prefeito nesta ocasião. Nenhuma volta antes de as outras da mesma lista terem saído. */
export function fala(c: Cidade, o: Ocasiao): string | null {
  const l = PREFEITOS.find((p) => p.tipo === c.prefeito)?.falas[o];
  if (!l?.length) return null;
  let novas = l.filter((f) => !c.falou.includes(f));
  if (!novas.length) { c.falou = c.falou.filter((f) => !l.includes(f)); novas = [...l]; }
  const f = novas[Math.floor(dado(c, c.relogio, 'prefeito', o, c.falou.length) * novas.length)];
  c.falou.push(f); if (c.falou.length > 60) c.falou.shift();
  return f;
}

