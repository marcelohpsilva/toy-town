// A oficina da aba: o que já dá para fabricar, quanto falta de cada sucata e o brinquedo novo saindo da bancada.
import { BANCO, OFICINA } from './precos.ts';
import { BRINQUEDOS, CHEGADAS, ehTrabalhador, PERSONAGENS, TIPOS, type Tipo } from './conteudo/index.ts';
import { faltaDaReceita, gastar, pagar, quantos, quantosDe, temReceita, type Cidade, type Morador, type Receita, type Servico } from './cidade.ts';
import { criarBoneco } from './oficina.ts';
import { cabeSoldado } from './quartel.ts';

export function construirOficina(c: Cidade): boolean { if (c.temOficina || !pagar(c, { quanto: OFICINA.preco, moeda: 'sucata' })) return false; return (c.temOficina = true); }

/** O brinquedo já chegou à oficina? */
export function chegou(c: Cidade, t: Tipo): boolean {
  switch (PERSONAGENS[t].chega) {
    case 'inicio': return true;
    case 'quartel': return quantos(c, 'quartel') > 0 || c.tropa.length > 0;
    case 'sapato': return !!c.areas.sapato || c.prefeitura > 1;
    case 'prefeitura2': return c.prefeitura >= 2;
    case 'prefeitura3': return c.prefeitura >= 3;
  }
}
export const quandoChega = (t: Tipo): string => CHEGADAS[PERSONAGENS[t].chega];
/** Só se fabrica quem trabalha. Os outros aparecem na porta. */
export const catalogo = (c: Cidade): { tipo: Tipo; chegou: boolean }[] => TIPOS.filter(ehTrabalhador).map((tipo) => ({ tipo, chegou: chegou(c, tipo) }));
/** Quem está pronto ou quase pronto, à espera de casa. Quem já morou aqui e voltou não ocupa lugar no banco, e soldado não precisa de casa. */
/** Chegou pela porta e ainda está na vaga da oficina: quebrado, ou já inteiro e sem casa. */
export const daVaga = (m: Pick<Morador, 'tipo' | 'guardado'>): boolean => !m.guardado && !ehTrabalhador(m.tipo);
export const noBanco = (c: Cidade): number => c.esperando.filter((m) => !m.guardado && !daVaga(m)).length + c.oficina.filter((s) => s.origem === 'fabrica' && s.quem.tipo !== 'soldado').length;
export type Impedimento = 'oficina' | 'chega' | 'quartel' | 'banco' | 'sucata';
export function impedimento(c: Cidade, t: Tipo): Impedimento | null {
  return !c.temOficina ? 'oficina' : !chegou(c, t) ? 'chega' : t === 'soldado' && (!cabeSoldado(c) || c.oficina.some((s) => s.origem === 'fabrica' && s.quem.tipo === t)) ? 'quartel' : t !== 'soldado' && noBanco(c) >= BANCO ? 'banco' : !temReceita(c, PERSONAGENS[t].receita) ? 'sucata' : null;
}
export const falta = (c: Cidade, t: Tipo): Receita => faltaDaReceita(c, PERSONAGENS[t].receita);
/** Paga a sucata e põe o brinquedo na bancada, faltando só o último gesto. Se o jogador sair no meio, ele continua lá. */
export function fabricar(c: Cidade, t: Tipo): Servico | null {
  if (!ehTrabalhador(t) || impedimento(c, t) || !gastar(c, PERSONAGENS[t].receita)) return null;
  const quem = criarBoneco(c, t), primeiro = !quantosDe(c, t);
  // o primeiro de cada tipo sai com a cor de fábrica
  if (primeiro) Object.assign(quem, { cores: {}, enfeite: 'nenhum', tom: 0 });
  const s: Servico = { id: c.proximo++, origem: 'fabrica', quem, estragos: ['desmontado'], feitos: [] };
  c.oficina.push(s);
  return s;
}
export const nomesDe = (t: Tipo): readonly string[] => BRINQUEDOS[t].nomes;
