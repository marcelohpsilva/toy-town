// O correio e as missões: quem reclama, quem agradece e o que a cidade ainda quer provar.
import { useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { casaDe, type Carta, type Cidade } from '../regras/cidade';
import { LISTA_DE_MISSOES, MISSOES, NOME_DA_AREA } from '../regras/conteudo';
import { dica, emRelogio, pressa } from '../regras/correio';
import { faltaPagar, meta, type Meta } from '../regras/guia';
import { CARTAS_NUMEROS as NUMEROS } from '../regras/precos';
import { andamento, feita } from '../regras/missoes';
import { principal, saidas, type Saida as UmaSaida, type SaidaId } from '../regras/saidas';
import { Fazer } from './Comum';
import { CaraDe, FIGURA_DA_MOEDA, Figura, numero, Valor } from './Figura';
import { nomeDoLote } from './Obras';

type Props = { jogo: Jogo; c: Cidade };
const remetente = (c: Cidade, k: Carta): string => { const m = c.moradores.find((x) => x.id === k.de), x = casaDe(c, k.de); return `${m?.nome ?? 'Alguém'}${x ? `, ${nomeDoLote(x, c.aberta).toLowerCase()}` : ''}`; };

/** Quanto falta para a greve. Amarelo na metade, vermelho no fim, e a palavra junto da cor. */
export function Relogio({ k, curto = false }: { k: Carta; curto?: boolean }) {
  if (k.resta === null) return null;
  if (k.treino) return <span className="relogio-da-carta calmo"><Figura nome="relogio" tam={20} /><b>{emRelogio(k.resta)}</b>{!curto && <small>de treino: esta não vira greve</small>}</span>;
  if (!k.resta) return <span className="relogio-da-carta vencida"><Figura nome="greve" tam={20} /><b>Em greve</b>{!curto && <small>não paga nada até resolver</small>}</span>;
  return <span className={`relogio-da-carta ${pressa(k)}`}><Figura nome="relogio" tam={20} /><b>{emRelogio(k.resta)}</b><small>{curto ? 'até a greve' : 'depois, greve'}</small></span>;
}
export function Cartas({ jogo, c }: Props) {
  // o que vence primeiro fica em cima
  const l = [...c.cartas].sort((a, b) => (a.resta ?? 1e12) - (b.resta ?? 1e12) || Number(a.lida) - Number(b.lida) || b.desde - a.desde);
  if (!l.length) return <><h2>Cartas</h2><p>Nenhuma carta. Ou está tudo bem, ou alguém comeu o papel.</p></>;
  return (
    <>
      <h2>Cartas</h2>
      <ul className="fila cartas">{l.map((k) => {
        const m = c.moradores.find((x) => x.id === k.de);
        return m && <li key={k.id}><button className={k.lida && k.resta === null ? 'envelope lida' : 'envelope'} onClick={() => { jogo.motor.tocar('papelCai'); jogo.abrirFicha({ tipo: 'carta', id: k.id }); }}><CaraDe tipo={m.tipo} humor={k.elogio ? 'feliz' : 'bravo'} /><span><b>{m.nome}</b><small>{k.texto}</small><Relogio k={k} curto /></span>{!k.lida && <i aria-label="Não lida" />}</button></li>;
      })}</ul>
      <p className="miudo">Toda queixa tem saída grátis ou quase. O relógio só anda com o jogo aberto, e para enquanto você lê.</p>
    </>
  );
}

const FIGURA_DA_SAIDA: Record<SaidaId, NomeDaFigura> = { baixar: 'imposto', cozinha: 'cozinha', mediar: 'prefeitura', presente: 'presente', aparelho: 'coracao', cerca: 'cerca', mudar: 'mala', consertar: 'martelo', mecanico: 'blocos', enfeite: 'estrela', reformar: 'sala', desligar: 'karaoke', tapaOuvidos: 'tapaOuvidos', limpar: 'esponja', varal: 'varal', atender: 'sugestoes' };
/** Uma saída: o nome, o que ela faz e quanto custa. Sem sucata, o toque leva ao monte. */
function Saida({ jogo, c, id, s, principal }: Props & { id: number; s: UmaSaida; principal: boolean }) {
  const porque = s.trava ? { texto: s.trava, leva: null } : faltaPagar(c, ...s.preco);
  return <Fazer jogo={jogo} porque={porque} figura={FIGURA_DA_SAIDA[s.id]} nome={s.nome} depois={<>{s.efeito}{s.dura && <em className="dura">dura</em>}</>} preco={s.preco} gratis principal={principal} aoTocar={() => jogo.resolverCarta(id, s)} />;
}
/** A carta: culpa o vizinho, mostra o relógio, conta a verdade no P.S. e termina no botão que resolve. */
export function DaCarta({ jogo, c, id }: Props & { id: number }) {
  const k = c.cartas.find((x) => x.id === id), m = k && c.moradores.find((x) => x.id === k.de), casa = m && casaDe(c, m.id), [todas, setTodas] = useState(false), fim = jogo.resolvida;
  if (fim?.id === id) return (
    <div className="resolvida" role="status">
      <CaraDe tipo={fim.tipo} humor="feliz" /><h2>Resolvido!</h2><p className="mania">“{fim.frase}”</p>
      <small>{fim.greve ? `A greve de ${fim.nome} acabou agora. A felicidade volta aos poucos.` : `${fim.nome} guardou a caneta. A felicidade volta aos poucos.`}</small>
    </div>
  );
  if (!k || !m) return <><h2>Carta rasgada</h2><p>O problema acabou antes de você ler. Melhor assim.</p></>;
  const ps = dica(c, k), l = saidas(c, k), um = principal(c, k);
  return (
    <>
      <Relogio k={k} />
      <div className="quem"><CaraDe tipo={m.tipo} humor={k.elogio ? 'feliz' : 'bravo'} /><small>De: <b>{remetente(c, k)}</b></small></div>
      <p className="texto-da-carta">{k.texto}</p>
      {ps && <p className="ps"><b>P.S.:</b> {ps}</p>}
      {k.elogio && <p className="sobra">Veio um presente dentro: <Valor n={NUMEROS.presente} moeda="sucata" mais /></p>}
      {um && <Saida jogo={jogo} c={c} id={id} s={um} principal />}
      {l.length > 1 && !todas && <button className="tecla outras" onClick={() => { jogo.motor.tocar('clique'); setTodas(true); }}>Ver outras saídas</button>}
      {todas && <div className="saidas">{l.filter((s) => s !== um && s.id !== um?.id).map((s) => <Saida key={s.id} jogo={jogo} c={c} id={id} s={s} principal={false} />)}</div>}
      {!k.problema && <div className="acoes">
        {casa ? <button className="tecla" onClick={() => jogo.entrarNaCasa(casa)}><Figura nome="casa" />Ver a casa</button> : null}
        <button className="tecla principal" onClick={() => { jogo.motor.tocar('rasga'); jogo.partida.jogarFora(k.id); jogo.abrirFicha(null); }}>Guardar na gaveta</button>
      </div>}
    </>
  );
}

const nomeDaMeta = (m: Meta, c: Cidade): string => (m.que === 'caixa' ? 'Encha a caixa' : m.que === 'abrir' && m.abre ? `Abra a ${NOME_DA_AREA[m.abre]}` : `Chegue à prefeitura ${c.prefeitura + 1}`);
export function Missoes({ jogo, c }: Props) {
  // o que ainda voa não conta: a barra e o contador andam juntos
  const m = meta(c), tem = m.moeda === 'lotes' ? m.tem : jogo[m.moeda], falta = Math.max(0, m.preco - tem), ir = () => { jogo.motor.tocar('clique'); if (m.que === 'abrir' && m.abre) jogo.abrirFicha({ tipo: 'caixa', area: m.abre }); else if (m.que === 'caixa') jogo.abrirFicha({ tipo: 'construir', onde: null }); else jogo.levar({ a: 'prefeitura' }); };
  return (
    <>
      <h2>Missões</h2>
      <button className={!falta && m.pronta ? 'meta pronta' : 'meta'} onClick={ir}>
        <span><Figura nome={m.que === 'prefeitura' ? 'prefeitura' : 'caixa'} tam={24} />{nomeDaMeta(m, c)}</span>
        <i><u style={{ width: `${Math.max(3, Math.min(100, (100 * tem) / Math.max(1, m.preco)))}%` }} /><small>{m.moeda === 'lotes' ? `${m.tem} de ${m.preco} lotes` : falta ? `faltam ${numero(falta)}` : m.pronta ? 'já dá!' : 'falta melhorar'}{m.moeda !== 'lotes' && falta > 0 && <Figura nome={FIGURA_DA_MOEDA[m.moeda]} tam={14} />}</small></i>
      </button>
      <ul className="fila missoes">{LISTA_DE_MISSOES.map((id) => {
        const q = MISSOES[id], a = andamento(c, id), ok = feita(c, id);
        return (
          <li key={id} className={ok ? 'feita' : ''}>
            <span className="figurinha">{q.figurinha.quem.map((t) => <CaraDe key={t} tipo={t} sombra={!ok} />)}</span>
            <span><b>{q.nome}</b><small>{ok ? q.feito : q.faz}</small>{ok ? <small className="ganhou">Figurinha: {q.figurinha.nome}</small> : <i className="barra" aria-label={`${a.tem} de ${a.de} ${a.unidade}`}><i style={{ width: `${(100 * a.tem) / a.de}%` }} /><small>{a.tem} de {a.de} {a.unidade}</small></i>}</span>
          </li>
        );
      })}</ul>
      <p className="miudo">Missão não expira e não paga nada. Só dá figurinha e assunto.</p>
    </>
  );
}
