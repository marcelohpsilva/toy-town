// O tutorial: cartões curtos. Cada um fala de uma coisa enquanto a maquete, atrás, faz essa mesma coisa numa cidade de mentira. Voltar nunca desfaz nada: a cidade de verdade nem fica sabendo.
import { useRef } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { AREAS, DE_SUCATA, OFICINA } from '../regras/precos';
import { CaraDe, Figura } from './Figura';

const Seta = () => <Figura nome="voltar" tam={16} />;
const LICOES: readonly { figura: NomeDaFigura; titulo: string; texto: string; mostra?: () => React.JSX.Element }[] = [
  { figura: 'caixa', titulo: 'A cidade começa aqui', texto: 'Por enquanto, ela cabe numa caixa de papelão. O objetivo é crescer até tomar o quintal inteiro.' },
  { figura: 'sucata', titulo: 'Cate sucata', texto: `Toque nos montes da grama: sempre aparece mais. Com ${OFICINA.preco} peças você monta a oficina, e um barraco custa ${DE_SUCATA.barraco.preco}.` },
  { figura: 'chave', titulo: 'Fabrique um morador', texto: 'Na oficina, cada brinquedo tem uma ficha: o que faz, quanto paga e com quem briga. Você dá o último gesto, e ele senta no banco.' },
  { figura: 'barraco', titulo: 'Escolha a casa dele', texto: 'As casas vazias acendem. A carinha conta como vai ser a vizinhança: brava é briga na certa, e briga também tem graça.' },
  { figura: 'casa', titulo: 'Entre na casa', texto: 'Toque na casa para ver o que está acontecendo lá dentro. As cinco luzes dizem o que agrada e o que incomoda.', mostra: () => <span className="farois exemplo"><i className="farol verde"><Figura nome="imposto" tam={22} /></i><i className="farol vermelho"><Figura nome="vizinhos" tam={22} /></i><i className="farol verde"><Figura nome="casa" tam={22} /></i><i className="farol amarelo"><Figura nome="conforto" tam={22} /></i><i className="farol verde"><Figura nome="rua" tam={22} /></i></span> },
  { figura: 'imposto', titulo: 'Mexa no imposto', texto: 'Cobrar menos deixa feliz. Cobrar mais enche o cofre e esvazia a paciência. A cara dele responde na hora.', mostra: () => <span className="exemplo trocas"><Figura nome="menos" tam={26} /><Seta /><CaraDe tipo="urso" humor="feliz" /><Figura nome="mais" tam={26} /><Seta /><CaraDe tipo="urso" humor="bravo" /></span> },
  { figura: 'envelope', titulo: 'Ouça quem reclama', texto: 'Morador bravo vai para a rua e escreve carta. A culpa é sempre do vizinho, diz ele. A verdade está dentro da casa, piscando em vermelho.' },
  { figura: 'parede', titulo: 'Encha a caixa', texto: `Com os ${AREAS.caixa.lotes} lotes cheios, você derruba uma parede e a cidade toma a grama. A meta da vez fica em Missões.` },
];
export const LICOES_AO_TODO = LICOES.length;

export function Tutorial({ jogo, passo }: { jogo: Jogo; passo: number }) {
  const { figura, titulo, texto, mostra } = LICOES[passo], ultimo = passo === LICOES.length - 1, virou = useRef(0);
  // dois toques seguidos no mesmo lugar não podem comer um cartão
  const ir = (d: number) => () => { const t = performance.now(); if (t - virou.current < 400) return; virou.current = t; jogo.motor.tocar('clique'); if (ultimo && d > 0) jogo.fecharTutorial(); else jogo.abrirFicha({ tipo: 'tutorial', passo: passo + d }); };
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome={figura} tam={38} /></span><h2>{titulo}</h2></div>
      <p>{texto}</p>
      {mostra?.()}
      <div className="passos" role="img" aria-label={`Passo ${passo + 1} de ${LICOES.length}`}>{LICOES.map((l, i) => <i key={l.titulo} className={i === passo ? 'agora' : i < passo ? 'dado' : ''} />)}</div>
      <div className="acoes">
        {passo > 0 && <button className="tecla volta" aria-label="Voltar um passo" onClick={ir(-1)}><Figura nome="voltar" tam={24} /></button>}
        {!ultimo && <button className="tecla" onClick={() => { jogo.motor.tocar('clique'); jogo.fecharTutorial(); }}>Skip Tutorial</button>}
        <button className="tecla principal" onClick={ir(1)}>{ultimo ? 'Jogar' : 'Próximo'}</button>
      </div>
    </>
  );
}
