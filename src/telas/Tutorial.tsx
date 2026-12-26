// O tutorial: quatro cartões curtos. Cada um fala de uma coisa enquanto a maquete, atrás, mostra essa mesma coisa.
import { useRef } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { PREFEITURA } from '../regras/precos';
import { Figura, numero } from './Figura';

const LICOES: readonly { figura: NomeDaFigura; titulo: string; texto: string }[] = [
  { figura: 'caixa', titulo: 'A cidade começa aqui', texto: 'Por enquanto, ela cabe numa caixa de papelão. O objetivo é crescer até tomar o quintal inteiro.' },
  { figura: 'pa', titulo: 'Cave e conserte', texto: 'Do monte de sucata saem bolinhas de gude, o dinheiro daqui, e brinquedos quebrados. Conserte cada um com o dedo.' },
  { figura: 'casa', titulo: 'Dê uma casa', texto: 'Brinquedo consertado vira morador e paga aluguel, até com o jogo fechado. Toque na casa para recolher.' },
  { figura: 'portao', titulo: 'Abra a varanda', texto: `Com ${numero(PREFEITURA[1].preco)} bolinhas, a cidade passa do portão. É a sua primeira meta, e ela fica no alto da tela.` },
];

/** O último passo fala da meta, e é nele que o topo da tela aparece. */
export const falaDaMeta = (passo: number): boolean => passo === LICOES.length - 1;

export function Tutorial({ jogo, passo }: { jogo: Jogo; passo: number }) {
  const { figura, titulo, texto } = LICOES[passo], ultimo = falaDaMeta(passo), virou = useRef(0);
  // dois toques seguidos no mesmo lugar não podem comer um cartão
  const seguir = () => { const t = performance.now(); if (t - virou.current < 400) return; virou.current = t; jogo.motor.tocar('clique'); if (ultimo) jogo.fecharTutorial(); else jogo.abrirFicha({ tipo: 'tutorial', passo: passo + 1 }); };
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome={figura} tam={38} /></span><h2>{titulo}</h2></div>
      <p>{texto}</p>
      <div className="passos" role="img" aria-label={`Passo ${passo + 1} de ${LICOES.length}`}>{LICOES.map((l, i) => <i key={l.titulo} className={i <= passo ? 'dado' : ''} />)}</div>
      <div className="acoes">
        {!ultimo && <button className="tecla" onClick={() => { jogo.motor.tocar('clique'); jogo.fecharTutorial(); }}>Skip Tutorial</button>}
        <button className="tecla principal" onClick={seguir}>{ultimo ? 'Jogar' : 'Próximo'}</button>
      </div>
    </>
  );
}
