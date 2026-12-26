// Oficina: roda fora da tela, num worker, e fabrica sons e a pele da Bolinhas sem travar a animação.
import { gerarBolinhas, type MalhasBolinhas, type Nivel } from '../bonecos/bolinhas/gerador';
import { encurtar, type OndaCurta } from './dsp';
import { fazer, type NomeSom } from './receitas';

export type Pedido = { tipo: 'malha'; nivel: Nivel } | { tipo: 'som'; nome: NomeSom; variacao: number };
export type Entrega = { tipo: 'malha'; nivel: Nivel; malhas: MalhasBolinhas; ms: number } | { tipo: 'som'; nome: NomeSom; variacao: number; onda: OndaCurta; ms: number };

export function fabricar(p: Pedido): Entrega {
  const a = performance.now();
  if (p.tipo === 'malha') return { ...p, malhas: gerarBolinhas(p.nivel), ms: performance.now() - a };
  return { ...p, onda: encurtar(fazer(p.nome, p.variacao)), ms: performance.now() - a };
}

/** Memória que pode ser entregue sem copiar. */
export const pacotes = (e: Entrega): ArrayBuffer[] =>
  e.tipo === 'som' ? [e.onda.buffer as ArrayBuffer] : Object.values(e.malhas).flatMap((m) => [m.pos.buffer, m.nor.buffer, m.cor.buffer, m.idx.buffer] as ArrayBuffer[]);
