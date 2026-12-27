// As sete missões: a conta de cada uma, quanto já andou e quando fica pronta.
import { DIA, HORA, MISSAO } from './precos.ts';
import { LISTA_DE_COMODOS, LISTA_DE_MISSOES, TIPOS, type MissaoId } from './conteudo/index.ts';
import { clima, quebradosDaCasa, type Cidade } from './cidade.ts';
import { vizinhas } from './mapa.ts';
import { rua, type Rua } from './humor.ts';

/** Quanto já andou. Nas que pedem tempo, `vale` diz se a condição está de pé agora. */
export interface Andamento { tem: number; de: number; unidade: 'horas' | 'casas' | 'cartas' | 'cômodos' | 'dias' | 'brinquedos' | 'festas'; vale: boolean }
const DURA: Partial<Record<MissaoId, number>> = { pazArmada: MISSAO.paz.dura, bonzinho: MISSAO.bonzinho, casaDeFerreiro: MISSAO.ferreiro };

function vale(c: Cidade, id: MissaoId, r: Rua): boolean {
  switch (id) {
    case 'pazArmada': return r.casas.some((x) => { const m = r.quem.get(x.predio); return m?.tipo === 'urso' && m.humor > MISSAO.paz.humor && vizinhas(c, x, r.casas).some((v) => { const q = r.quem.get(v.predio); return q?.tipo === 'palhaco' && q.humor > MISSAO.paz.humor; }); });
    case 'bonzinho': return c.moradores.length >= 3 && c.moradores.every((m) => m.imposto === 0);
    case 'casaDeFerreiro': return r.casas.some((x) => r.quem.get(x.predio)?.tipo === 'mecanico' && !quebradosDaCasa(x.predio).length);
    default: return false;
  }
}
/** O maior grupo de casas em festa que se encostam. */
function festaJunta(c: Cidade, r: Rua): number {
  const festa = r.casas.filter((x) => { const m = r.quem.get(x.predio); return m && clima(m) === 'festa'; }), vistas = new Set<unknown>();
  let maior = 0;
  for (const x of festa) {
    if (vistas.has(x.predio)) continue;
    const fila = [x]; vistas.add(x.predio); let n = 0;
    for (let y = fila.pop(); y; y = fila.pop()) { n++; for (const v of vizinhas(c, y, r.casas)) if (!vistas.has(v.predio) && festa.some((f) => f.predio === v.predio)) { vistas.add(v.predio); fila.push(v); } }
    maior = Math.max(maior, n);
  }
  return maior;
}
export function andamento(c: Cidade, id: MissaoId, r: Rua = rua(c)): Andamento {
  const dura = DURA[id];
  if (dura) { const desde = c.missoes.desde[id], tempo = desde === undefined ? 0 : Math.min(dura, c.relogio - desde), dias = dura > DIA; return { tem: Math.floor(tempo / (dias ? DIA : HORA)), de: dura / (dias ? DIA : HORA), unidade: dias ? 'dias' : 'horas', vale: vale(c, id, r) }; }
  if (id === 'impossivel') { const ha = c.marcos.includes('impossivel') ? 1 : 0; return { tem: ha, de: 1, unidade: 'festas', vale: !!ha }; }
  const [tem, de, unidade]: [number, number, Andamento['unidade']] = id === 'ruaEmFesta' ? [festaJunta(c, r), MISSAO.festa, 'casas'] : id === 'detetive' ? [c.missoes.injustas, MISSAO.detetive, 'cartas'] : id === 'casaDosSonhos' ? [Math.max(0, ...r.casas.map((x) => LISTA_DE_COMODOS.filter((k) => x.predio.comodos[k].nivel === 3).length)), LISTA_DE_COMODOS.length, 'cômodos'] : [new Set([...c.moradores, ...c.tropa].map((m) => m.tipo)).size, TIPOS.length, 'brinquedos'];
  return { tem: Math.min(tem, de), de, unidade, vale: tem > 0 };
}
export const feita = (c: Cidade, id: MissaoId): boolean => c.missoes.feitas[id] !== undefined;
/** Confere tudo e devolve as que ficaram prontas agora. */
export function conferirMissoes(c: Cidade, r: Rua = rua(c)): MissaoId[] {
  const prontas: MissaoId[] = [];
  for (const id of LISTA_DE_MISSOES) {
    if (feita(c, id)) continue;
    const dura = DURA[id];
    if (dura) {
      if (!vale(c, id, r)) { delete c.missoes.desde[id]; continue; }
      if (c.relogio - (c.missoes.desde[id] ??= c.relogio) < dura) continue;
    } else { const a = andamento(c, id, r); if (a.tem < a.de) continue; }
    c.missoes.feitas[id] = c.relogio; prontas.push(id);
  }
  return prontas;
}
