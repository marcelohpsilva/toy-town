// O que fica por cima da oficina: quem está na bancada, o que falta consertar, os potes de tinta e a corda do Trambolho.
import { ORIGINAL } from '../bonecos/roupas';
import type { Pintar } from '../cena/cenas/consertos/pintar';
import type { Jogo } from '../jogo';
import { ESTRAGOS, NOME_DO_POTE, POTES, type Tipo } from '../regras/conteudo';
import { CORDA } from '../regras/precos';
import { Contador } from './Cidade';
import { CaraDe, duracao, Figura } from './Figura';

export function TopoDaOficina({ jogo }: { jogo: Jogo }) {
  const o = jogo.oficinaEmCena, c = jogo.partida.cidade, { quem, servico: s } = o;
  return (
    <>
      <button className="tecla redonda" aria-label="Voltar para a cidade" onClick={() => { jogo.motor.tocar('clique'); jogo.sairDaOficina(); }}><Figura nome="voltar" tam={24} /></button>
      {quem && (
        <div className="etiqueta">
          <CaraDe tipo={quem.tipo} />
          <span><b>{quem.nome}</b>
            {s && s.estragos.length > 0
              ? <ol>{s.estragos.map((e) => { const feito = s.feitos.includes(e); return <li key={e} className={feito ? 'feito' : e === o.atual ? 'agora' : ''} aria-label={`${ESTRAGOS[e].nome}${feito ? ': pronto' : ''}`}><Figura nome={ESTRAGOS[e].ferramenta} tam={21} /></li>; })}</ol>
              : <small>{o.trabalho?.que === 'corda' ? 'Movido a corda' : 'Cor nova'}</small>}
          </span>
        </div>
      )}
      {c && <Contador jogo={jogo} />}
    </>
  );
}

/** Oito potes, a cor de fábrica e um dado para quem não consegue escolher. */
export function Potes({ jogo, p, tipo, aoAcabar }: { jogo: Jogo; p: Pintar; tipo: Tipo; aoAcabar?: () => void }) {
  const pega = (cor: string) => (e: React.MouseEvent) => { const r = e.currentTarget.getBoundingClientRect(); p.escolher(cor, ((r.left + r.width / 2) / innerWidth) * 2 - 1); jogo.redesenhar(); };
  const fabrica = Object.values(ORIGINAL[tipo]).filter((c, i, l) => l.indexOf(c) === i).slice(0, 4);
  return (
    <div className="potes">
      {POTES.map((c) => <button key={c} className={`pote${NOME_DO_POTE[c] === 'Branco' ? ' branca' : ''}`} aria-label={NOME_DO_POTE[c]} aria-pressed={p.cor === c} style={{ '--cor': c } as React.CSSProperties} onClick={pega(c)} />)}
      <button className="pote fabrica" aria-label="Cor de fábrica" aria-pressed={p.cor === ''} style={{ '--cor': `conic-gradient(${fabrica.map((c, i) => `${c} ${(i / fabrica.length) * 360}deg ${((i + 1) / fabrica.length) * 360}deg`).join(',')})` } as React.CSSProperties} onClick={pega('')} />
      <button className="pote sorte" aria-label="Pintar tudo no dado" onClick={() => { p.surpreender(); jogo.redesenhar(); }}><Figura nome="dado" tam={34} /></button>
      {aoAcabar && <button className="tecla principal" disabled={!p.pronto} onClick={() => { jogo.motor.tocar('clique'); aoAcabar(); }}>Pronto</button>}
    </div>
  );
}

export function BaseDaOficina({ jogo }: { jogo: Jogo }) {
  const o = jogo.oficinaEmCena, { pintura, corda, dica } = o, m = jogo.partida.cidade?.maquina;
  return (
    <>
      {dica && <p className="balao">{dica}</p>}
      {pintura && <Potes jogo={jogo} p={pintura} tipo={o.tipo} aoAcabar={() => (o.trabalho?.que === 'pintura' ? jogo.sairDaOficina() : o.aprovar())} />}
      {corda && m && (
        <div className="corda">
          <span><Figura nome="corda" tam={30} /><b>{m.corda > 0 ? duracao(Math.round(m.corda / 60000) * 60000) : 'Sem corda'}</b><i className="barra"><i style={{ width: `${(100 * m.corda) / CORDA.cheia}%` }} /></i></span>
          <button className="tecla principal" disabled={m.corda <= 0 || corda.saindo} onClick={() => { jogo.motor.tocar('clique'); corda.partir(); }}>Soltar</button>
        </div>
      )}
    </>
  );
}
