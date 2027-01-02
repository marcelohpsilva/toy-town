// O que toda ficha repete: o botão que nunca fica mudo, a piada com o efeito embaixo e o agora e depois.
import type { ReactNode } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Preco } from '../regras/cidade';
import type { Leva, Porque } from '../regras/guia';
import { Figura, Valor } from './Figura';

/** Para onde o toque num botão travado leva. */
const DICA: Record<Leva['a'], string> = {
  imposto: 'Toque para ver a casa com mais imposto a recolher', sucata: 'Toque para ver onde catar', bolinhas: 'Toque para ver de onde elas vêm', prefeitura: 'Toque para ver a lista do que falta', oficina: 'Toque para abrir a oficina',
  comodo: 'Toque para ver o cômodo', predio: 'Toque para ver a construção', classe: 'Toque para ver a classe do morador', pets: 'Toque para ver os dois', quartel: 'Toque para ir ao quartel', construir: 'Toque para construir',
};
/** O botão de fazer. Quando não dá, fica cinza, com cadeado e o motivo escrito, e o toque leva ao que falta. */
export function Fazer({ jogo, porque, figura, nome, depois, preco, aoTocar, principal = true, gratis = false }: { jogo: Jogo; porque: Porque | null; figura: NomeDaFigura; nome: string; /** O que muda, embaixo do nome. */ depois?: ReactNode; preco?: Preco | readonly Preco[] | null; aoTocar: () => void; principal?: boolean; /** Sem preço, escreve "grátis" no lugar dele. */ gratis?: boolean }) {
  const contas = ([] as Preco[]).concat(preco ? (preco as Preco | Preco[]) : []).filter((p) => p.quanto > 0);
  if (porque) return (
    <button className="tecla sobe travado" onClick={() => jogo.levar(porque.leva)}><Figura nome="cadeado" tam={26} /><span><b>{porque.texto}</b><small>{porque.leva ? DICA[porque.leva.a] : nome}</small></span>{contas.length > 0 && <span className="contas">{contas.map((p) => <Valor key={p.moeda} n={p.quanto} moeda={p.moeda} />)}</span>}</button>
  );
  return (
    <button className={`tecla sobe${principal ? ' principal' : ''}`} onClick={aoTocar}><Figura nome={figura} tam={30} /><span><b>{nome}</b>{depois && <small>{depois}</small>}</span>{contas.length > 0 ? <span className="contas">{contas.map((p) => <Valor key={p.moeda} n={p.quanto} moeda={p.moeda} />)}</span> : gratis && <span className="contas"><small className="ok">grátis</small></span>}</button>
  );
}
/** Piada em cima, efeito embaixo. */
export const Efeito = ({ frase, faz, figura }: { frase: string; faz: ReactNode; figura?: NomeDaFigura }) => <div className="efeito"><p className="mania">“{frase}”</p><p>{figura && <Figura nome={figura} tam={22} />}<span>{faz}</span></p></div>;
/** O que há agora e o que haverá depois. */
export const AgoraEDepois = ({ agora, depois }: { agora: ReactNode; depois: ReactNode }) => <div className="antes-depois"><span><small>Agora</small><b>{agora}</b></span><Figura nome="voltar" tam={20} /><span><small>Depois</small><b>{depois}</b></span></div>;
/** "Barraco", "Barraco e torre", "Barraco, torre e quartel". */
export const juntas = (l: readonly string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
/** Um cabeçalho de ficha: figura, título e uma linha embaixo. */
export const Cabeca = ({ cara, titulo, abaixo }: { cara: ReactNode; titulo: ReactNode; abaixo?: ReactNode }) => <div className="quem">{cara}<span><h2>{titulo}</h2>{abaixo && <small>{abaixo}</small>}</span></div>;
/** A hora em que algo acaba, pelo relógio do aparelho: "14h20", "amanhã, 14h20". */
export function horaDe(t: number, agora = Date.now()): string {
  const d = new Date(t), h = `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`, dia = (x: number) => new Date(x).setHours(0, 0, 0, 0), dias = Math.round((dia(t) - dia(agora)) / 86_400_000);
  return dias === 0 ? h : dias === 1 ? `amanhã, ${h}` : `${d.toLocaleDateString('pt-BR', { weekday: 'long' })}, ${h}`;
}
