// Os pets: um por casa, dois por caixa. Ajudam sempre, aprontam no máximo uma vez por dia e só com o jogo aberto. Nunca são um peso.
import { HUMOR, PET } from './precos.ts';
import { LISTA_DE_COMODOS, LISTA_DE_PETS, PETS, type ComodoId, type PetId } from './conteudo/index.ts';
import { dado, nivelInteiro, type Cidade, type Endereco, type Erguido, type Morador } from './cidade.ts';
import { vizinhas } from './mapa.ts';
import { daCaixa, petAtivo, petsAtivos, rua, type Rua } from './humor.ts';

/** Quantos pets desta caixa já fazem efeito, e se cabe mais um. */
export const cabePet = (c: Cidade, o: Endereco, r: Rua = rua(c)): boolean => petsAtivos(c, o.area, r).length < PET.porCaixa;
/** Os quatro estão na cerca, de malinha, à espera de uma escolha. */
export const escolhendoPet = (c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): boolean => !m.pet && nivelInteiro(x.predio, 'quintal') >= 2 && cabePet(c, x, r);
export function adotar(c: Cidade, id: number, tipo: PetId): boolean {
  const r = rua(c), x = r.casas.find((y) => r.quem.get(y.predio)?.id === id), m = x && r.quem.get(x.predio);
  if (!x || !m || !LISTA_DE_PETS.includes(tipo) || !escolhendoPet(c, x, m, r)) return false;
  const usados = [...c.moradores, ...c.esperando].flatMap((q) => q.pet?.nome ?? []), livres = PETS[tipo].nomes.filter((n) => !usados.includes(n)), l = livres.length ? livres : PETS[tipo].nomes;
  m.pet = { tipo, nome: l[Math.floor(dado(c, c.relogio, 'pet', id) * l.length)], desde: c.relogio, aprontou: null, junta: 0 };
  return true;
}
/** Quem muda de caixa entra no fim da fila dos pets. */
export const mudouDeCaixa = (c: Cidade, m: Morador): void => { if (m.pet) m.pet.desde = c.relogio; };

export interface Travessura { dono: number; pet: PetId; onde: Endereco; comodo?: ComodoId; vaga?: number; para?: Endereco }
/** Um dos pets da caixa que está na tela apronta, se já passou um dia desde a última. */
export function travessura(c: Cidade, r: Rua = rua(c)): Travessura | null {
  const l = petsAtivos(c, c.aberta, r).filter(({ m }) => m.levado === null && (m.pet!.aprontou === null ? c.relogio - m.pet!.desde > 2 * HUMOR.passo : c.relogio - m.pet!.aprontou >= PET.apronta));
  for (const { x, m } of l) { const t = aprontar(c, x, m, r); if (t) { m.pet!.aprontou = c.relogio; return t; } }
  return null;
}
export function aprontar(c: Cidade, x: Erguido, m: Morador, r: Rua = rua(c)): Travessura | null {
  const p = x.predio, onde = { area: x.area, lote: x.lote }, t: Travessura = { dono: m.id, pet: m.pet!.tipo, onde }, sorte = dado(c, c.relogio, 'apronta', m.id);
  if (t.pet === 'cachorro') { m.pet!.portao = true; return t; }
  if (t.pet === 'gato') { const l = p.utensilios.flatMap((u, i) => (u && p.caido !== i ? [i] : [])); if (!l.length) return null; t.vaga = p.caido = l[Math.floor(sorte * l.length)]; return t; }
  if (t.pet === 'pato') { const l = LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou === null && k !== 'telhado' && k !== 'cerca' && k !== 'quintal'); if (!l.length) return null; t.comodo = l[Math.floor(sorte * l.length)]; Object.assign(p.comodos[t.comodo], { quebrou: c.relogio, agua: true }); return t; }
  const viz = vizinhas(c, x, r.casas).filter((y) => r.quem.has(y.predio)); if (!viz.length || p.sofa) return null;
  const v = viz[Math.floor(sorte * viz.length)]; t.para = p.sofa = { area: v.area, lote: v.lote }; return t;
}
/** O toque que resolve: o utensílio volta à prateleira, e o sofá, para casa. */
export function arrumar(p: Erguido['predio']): boolean { if (p.caido === undefined && !p.sofa) return false; delete p.caido; delete p.sofa; return true; }
/** A formiga traz a parte dela. Devolve sucata inteira. */
export function carregar(c: Cidade, x: Erguido, m: Morador, horas: number, r: Rua): number {
  if (m.pet?.tipo !== 'formiga' || !petAtivo(c, x, m, r)) return 0;
  m.pet.junta += (PET.formiga / 24) * horas; const n = Math.floor(m.pet.junta + 1e-9); m.pet.junta = Math.max(0, m.pet.junta - n); return n;
}
/** Quem tem cachorro nesta caixa: ele late antes de a Snow entrar. */
export const avisaDaSnow = (c: Cidade, r: Rua = rua(c)): Morador | null => petsAtivos(c, c.aberta, r).find(({ m }) => m.pet!.tipo === 'cachorro')?.m ?? null;
export const donosDePet = (c: Cidade, r: Rua = rua(c)): Morador[] => daCaixa(c, c.aberta, r).filter(({ m }) => m.pet).map(({ m }) => m);
