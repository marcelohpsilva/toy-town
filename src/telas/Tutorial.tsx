// O tutorial: quatro cartões curtos. Cada um fala de uma coisa enquanto a maquete, atrás, faz essa mesma coisa numa cidade de mentira.
import { useRef } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { AREAS, DE_SUCATA } from '../regras/precos';
import { Figura } from './Figura';

const LICOES: readonly { figura: NomeDaFigura; titulo: string; texto: string }[] = [
  { figura: 'caixa', titulo: 'A cidade começa aqui', texto: 'Por enquanto, ela cabe numa caixa de papelão. O objetivo é crescer até tomar o quintal inteiro.' },
  { figura: 'sucata', titulo: 'Cate sucata', texto: `Toque nos montes da grama: sempre aparece mais. No começo, tudo se constrói com sucata. ${DE_SUCATA.barraco.preco} peças já viram um barraco.` },
  { figura: 'maos', titulo: 'Cave e conserte', texto: 'Do monte grande saem brinquedos quebrados. Conserte com o dedo: cada um se muda para um barraco e paga aluguel em bolinhas de gude.' },
  { figura: 'parede', titulo: 'Encha a caixa', texto: `Com os ${AREAS.caixa.lotes} lotes cheios, você derruba uma parede e a cidade toma a grama. A meta da vez fica no alto da tela.` },
];

/** O último passo fala da meta: é nele que ela aparece no topo. Os contadores chegam antes, junto com a sucata. */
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
