// O correio e as missões: quem reclama, quem agradece e o que a cidade ainda quer provar.
import type { Jogo } from '../jogo';
import { abasAbertas, casaDe, type Carta, type Cidade } from '../regras/cidade';
import { LISTA_DE_MISSOES, MISSOES } from '../regras/conteudo';
import { meta, type Meta } from '../regras/guia';
import { CARTAS_NUMEROS as NUMEROS } from '../regras/precos';
import { andamento, feita } from '../regras/missoes';
import { CaraDe, FIGURA_DA_MOEDA, Figura, numero, Valor } from './Figura';
import { nomeDoLote } from './Obras';

type Props = { jogo: Jogo; c: Cidade };
const remetente = (c: Cidade, k: Carta): string => { const m = c.moradores.find((x) => x.id === k.de), x = casaDe(c, k.de); return `${m?.nome ?? 'Alguém'}${x ? `, ${nomeDoLote(x).toLowerCase()}` : ''}`; };

export function Cartas({ jogo, c }: Props) {
  const l = [...c.cartas].sort((a, b) => Number(a.lida) - Number(b.lida) || b.desde - a.desde);
  if (!l.length) return <><h2>Cartas</h2><p>Nenhuma carta. Ou está tudo bem, ou alguém comeu o papel.</p></>;
  return (
    <>
      <h2>Cartas</h2>
      <ul className="fila cartas">{l.map((k) => {
        const m = c.moradores.find((x) => x.id === k.de);
        return m && <li key={k.id}><button className={k.lida ? 'envelope lida' : 'envelope'} onClick={() => { jogo.motor.tocar('papelCai'); jogo.abrirFicha({ tipo: 'carta', id: k.id }); }}><CaraDe tipo={m.tipo} humor={k.elogio ? 'feliz' : 'bravo'} /><span><b>{m.nome}</b><small>{k.texto}</small></span>{!k.lida && <i aria-label="Não lida" />}</button></li>;
      })}</ul>
      <p className="miudo">Ler não resolve. A carta some sozinha quando o motivo acaba.</p>
    </>
  );
}
/** Uma carta curta, assinada, quase sempre pondo a culpa em alguém. */
export function DaCarta({ jogo, c, id }: Props & { id: number }) {
  const k = c.cartas.find((x) => x.id === id), m = k && c.moradores.find((x) => x.id === k.de), casa = m && casaDe(c, m.id);
  if (!k || !m) return <><h2>Carta rasgada</h2><p>O problema acabou antes de você ler. Melhor assim.</p></>;
  return (
    <>
      <div className="quem"><CaraDe tipo={m.tipo} humor={k.elogio ? 'feliz' : 'bravo'} /><small>De: <b>{remetente(c, k)}</b></small></div>
      <p className="texto-da-carta">{k.texto}</p>
      {k.elogio && <p className="sobra">Veio um presente dentro: <Valor n={NUMEROS.presente} moeda="sucata" mais /></p>}
      <div className="acoes">
        {casa ? <button className="tecla principal" onClick={() => jogo.entrarNaCasa(casa)}><Figura nome="casa" />Entrar na casa</button> : null}
        {(k.elogio || k.snow) && <button className="tecla" onClick={() => { jogo.motor.tocar('rasga'); jogo.partida.jogarFora(k.id); jogo.abrirFicha(null); }}>Guardar na gaveta</button>}
      </div>
    </>
  );
}

const nomeDaMeta = (m: Meta, c: Cidade): string => (m.que === 'caixa' ? 'Encha a caixa' : m.que === 'aba' ? (abasAbertas(c) ? 'Derrube outra parede' : 'Derrube uma parede') : m.abre === 'varanda' ? 'Abra a varanda' : `Chegue à prefeitura ${c.prefeitura + 1}`);
export function Missoes({ jogo, c }: Props) {
  // o que ainda voa não conta: a barra e o contador andam juntos
  const m = meta(c), tem = m.moeda === 'lotes' ? m.tem : jogo[m.moeda], falta = Math.max(0, m.preco - tem), ir = () => { jogo.motor.tocar('clique'); if (m.que === 'aba' && m.abre) jogo.abrirFicha({ tipo: 'aba', area: m.abre }); else jogo.abrirFicha(m.que === 'caixa' ? { tipo: 'construir', onde: null } : { tipo: 'portao' }); };
  return (
    <>
      <h2>Missões</h2>
      <button className={!falta && m.pronta ? 'meta pronta' : 'meta'} onClick={ir}>
        <span><Figura nome={m.que === 'caixa' ? 'caixa' : m.que === 'aba' ? 'parede' : 'portao'} tam={24} />{nomeDaMeta(m, c)}</span>
        <i><u style={{ width: `${Math.max(3, Math.min(100, (100 * tem) / Math.max(1, m.preco)))}%` }} /><small>{m.moeda === 'lotes' ? `${m.tem} de ${m.preco} lotes` : falta ? `faltam ${numero(falta)}` : m.pronta ? 'já dá!' : 'em obras'}{m.moeda !== 'lotes' && falta > 0 && <Figura nome={FIGURA_DA_MOEDA[m.moeda]} tam={14} />}</small></i>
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
