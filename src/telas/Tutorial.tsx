// O tutorial: cartões curtos. Cada um fala de uma coisa enquanto a maquete, atrás, faz essa mesma coisa numa cidade de mentira. Voltar nunca desfaz nada: a cidade de verdade nem fica sabendo.
import { useRef } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { DE_SUCATA, LOTES_POR_CAIXA, OFICINA } from '../regras/precos';
import { CaraDe, Figura } from './Figura';

const Seta = () => <Figura nome="voltar" tam={16} />;
const LICOES: readonly { figura: NomeDaFigura; titulo: string; texto: string; mostra?: () => React.JSX.Element }[] = [
  { figura: 'caixa', titulo: 'A cidade começa aqui', texto: `Cada caixa de papelão é um quarteirão com ${LOTES_POR_CAIXA} lotes. Quem mora na mesma caixa é vizinho, para o bem e para o mal.` },
  { figura: 'sucata', titulo: 'Cate sucata', texto: `Toque nos montes da grama: sempre aparece mais. A oficina custa ${OFICINA.preco}, e um barraco, ${DE_SUCATA.barraco.preco}.` },
  { figura: 'maos', titulo: 'Conserte quem chega', texto: 'Com casa vaga, alguém aparece em pedaços na porta da oficina. Conserte, e ele pede uma casa. Quem trabalha, como o robô, se fabrica ali mesmo.' },
  { figura: 'barraco', titulo: 'Escolha a casa dele', texto: 'As casas vazias acendem. A carinha conta como vai ser a vizinhança: brava é briga na certa, e briga também tem graça.' },
  { figura: 'casa', titulo: 'Entre na casa', texto: 'Toque na casa para ver o que acontece lá dentro. As cinco luzes dizem o que agrada e o que incomoda. Cada cômodo faz uma coisa, escrita embaixo dele.', mostra: () => <span className="farois exemplo"><i className="farol verde"><Figura nome="imposto" tam={22} /></i><i className="farol vermelho"><Figura nome="vizinhos" tam={22} /></i><i className="farol verde"><Figura nome="casa" tam={22} /></i><i className="farol amarelo"><Figura nome="conforto" tam={22} /></i><i className="farol verde"><Figura nome="rua" tam={22} /></i></span> },
  { figura: 'imposto', titulo: 'Cuidado com o imposto', texto: 'Acima do recomendado, a felicidade cai na hora, e o morador pode entrar em greve. Voltar ao recomendado resolve na hora.', mostra: () => <span className="exemplo trocas"><Figura nome="menos" tam={26} /><Seta /><CaraDe tipo="urso" humor="feliz" /><Figura nome="mais" tam={26} /><Seta /><CaraDe tipo="urso" humor="bravo" /></span> },
  { figura: 'envelope', titulo: 'Ouça quem reclama', texto: 'Morador bravo escreve carta. A culpa é sempre do vizinho, diz ele. A verdade está dentro da casa, piscando em vermelho.' },
  { figura: 'escudo', titulo: 'Encha a caixa e abra outra', texto: 'Com os lotes cheios, abra a caixa ao lado e deslize o dedo para passar de uma a outra. E construa um quartel: sem escudo, a poodle Snow rouba.' },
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
