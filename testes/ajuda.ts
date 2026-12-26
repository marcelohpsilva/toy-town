// Atalhos dos testes: cidades prontas em vários pontos do jogo.
import { comodosNovos, type Cidade, type Endereco, type Morador, type Predio } from '../src/regras/cidade';
import { nasceMorador } from '../src/regras/casa';
import type { Tipo } from '../src/regras/conteudo';
import { construir } from '../src/regras/obras';
import { consertar, entregar, faltaConsertar } from '../src/regras/oficina';
import { novaCidade } from '../src/regras/nova';
import { ABAS, AREAS, HORA, type AreaId, type PredioId } from '../src/regras/precos';
import { passar } from '../src/regras/tempo';

export const T0 = 1_800_000_000_000;
export const nova = (semente = 5): Cidade => novaCidade('c1', 'Teste', T0, semente);
/** Deixa a cidade com exatamente tanta sucata, em partes iguais. */
export const poe = (c: Cidade, n: number): void => { Object.assign(c.recursos, { metal: Math.ceil(n / 3), pano: Math.ceil((n - 1) / 3), plastico: Math.floor(n / 3) }); };
/** Dinheiro à vontade, para testar outra coisa. Já com a oficina de pé. */
export const rica = (semente = 5): Cidade => { const c = nova(semente); poe(c, 100_000); c.bolinhas = 100_000; c.temOficina = true; return c; };
export const anda = (c: Cidade, tempo: number, aberto = true) => passar(c, c.visto + tempo, aberto);
export const consertarTudo = (c: Cidade): void => { while (c.oficina.length) { const s = c.oficina[0]; for (const e of faltaConsertar(s)) consertar(c, s.id, e); if (!entregar(c, s.id)) throw new Error('não entregou'); } };
export const erguer = (c: Cidade, tipo: PredioId, area: AreaId = 'caixa', lote = c.areas[area]!.findIndex((x) => !x)): Predio => { const p = construir(c, area, lote, tipo); if (!p) throw new Error(`não deu para construir ${tipo} em ${area} ${lote}`); return p; };
export const gente = (c: Cidade, tipo: Tipo, humor = 65): Morador => { const id = c.proximo++, m = nasceMorador(c, { id, tipo, nome: `Teste ${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' }, humor); c.moradores.push(m); return m; };
/** Põe um morador de mentira em cada moradia vazia. Carrinho e massinha não brigam nem são amigos, e o imposto dos dois é médio e baixo. */
export function povoar(c: Cidade, tipos: readonly Tipo[] = ['urso']): Cidade {
  let i = 0;
  for (const l of Object.values(c.areas)) for (const p of l) if (p && (p.tipo === 'barraco' || p.tipo === 'casa') && p.morador === null) p.morador = gente(c, tipos[i++ % tipos.length]).id;
  return c;
}
/** Uma casa pronta, sem obra nem preço, com quem se pedir dentro. */
export function casa(c: Cidade, area: AreaId, lote: number, quem?: Tipo, tipo: 'casa' | 'barraco' = 'casa'): { p: Predio; m: Morador } {
  c.areas[area] ??= Array.from({ length: AREAS[area].lotes }, () => null);
  const p: Predio = { tipo, modelo: 'papelao', nivel: 1, morador: null, guardado: 0, uso: 0, quebrado: false, comodos: comodosNovos(), utensilios: [null, null], abalo: null }, m = quem ? gente(c, quem) : undefined;
  if (m) p.morador = m.id;
  c.areas[area]![lote] = p;
  return { p, m: m! };
}
/** A caixa cheia do jeito que o jogo sugere, com três moradores que se aturam. */
export function caixaPronta(): Cidade { const c = rica(); for (const t of ['barraco', 'mineradora', 'barraco', 'barraco', 'torre', 'quartel'] as const) erguer(c, t); return povoar(c, ['urso', 'mecanico', 'boneca']); }
/** Os 18 lotes do papelão ocupados. */
export function papelaoCheio(): Cidade { const c = caixaPronta(); for (const a of ABAS) { c.areas[a] = Array.from({ length: AREAS[a].lotes }, () => null); for (let i = 0; i < 4; i++) erguer(c, 'barraco', a, i); } return povoar(c, ['urso']); }
export const em = (c: Cidade, o: Endereco): Predio => c.areas[o.area]![o.lote]!;
export { HORA };
