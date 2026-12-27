// A oficina da aba: quem está na bancada, a ficha de cada brinquedo antes de fabricar, a escolha da casa e as ferramentas à venda.
import { useEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import { type Cidade, type Receita } from '../regras/cidade';
import { faltaParaChegar, proximoAChegar } from '../regras/chegadas';
import { BRINQUEDOS, comArtigo, ESTRAGOS, FERRAMENTA, MATERIAIS, NOME_DA_CLASSE, NOME_DO_MATERIAL, PERSONAGENS, type Classe, type FerramentaId, type Tipo } from '../regras/conteudo';
import { catalogo, falta, impedimento, quandoChega } from '../regras/fabrica';
import { brinquedoSugerido, faltaPagar, naoFabrica } from '../regras/guia';
import { faltaConsertar } from '../regras/oficina';
import { CLASSES, FERRAMENTAS, FUNCAO, OFICINA } from '../regras/precos';
import { rendeORobo } from '../regras/vida';
import { Cabeca, Efeito, Fazer } from './Comum';
import { CaraDe, DeQue, duracao, Figura, ritmo, Valor } from './Figura';

type Props = { jogo: Jogo; c: Cidade };
/** A classe com que ele começa: quanto paga e até que casa ocupa. */
const DaClasse = ({ k }: { k: Classe }) => <span className="faixa" aria-label={`Classe ${NOME_DA_CLASSE[k]}`}>{[1, 2, 3].map((i) => <i key={i} className={i <= k ? 'cheia' : ''} />)}<small>classe {NOME_DA_CLASSE[k]}, paga {String(CLASSES.imposto[k]).replace('.', ',')} vez o imposto da casa</small></span>;

/** Antes da oficina existe só a mesa vazia. É a primeira obra da cidade. */
function Erguer({ jogo, c }: Props) {
  const n = OFICINA.preco;
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome="chave" tam={38} /></span><span><h2>Oficina</h2><small>É por aqui que os moradores entram</small></span></div>
      <p>Uma mesa, três pregos e muita coragem. Sem ela, os barracos ficam vazios.</p>
      <Fazer jogo={jogo} porque={faltaPagar(c, { quanto: n, moeda: 'sucata' })} figura="martelo" nome="Montar a oficina" depois="Conserta quem chega e fabrica quem trabalha" preco={{ quanto: n, moeda: 'sucata' }} aoTocar={() => jogo.construirOficina()} />
    </>
  );
}

/** Quem espera na bancada e no banco. */
function Bancada({ jogo, c }: Props) {
  if (!c.oficina.length && !c.esperando.length) return null;
  return (
    <ul className="fila">
      {c.esperando.map((b) => <li key={b.id}><CaraDe tipo={b.tipo} /><span><b>{b.nome}</b><small>{b.guardado ? 'Guardado na prateleira, com a mesma felicidade' : 'No banco, sem pagar imposto'}</small></span><button className="tecla principal pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'morar', id: b.id, onde: null }); }}>Dar casa</button></li>)}
      {c.oficina.map((s) => {
        const l = faltaConsertar(s), novo = s.origem === 'fabrica', veio = s.origem === 'chegada';
        return <li key={s.id}><CaraDe tipo={s.quem.tipo} /><span><b>{s.quem.nome}</b><small>{veio && 'Quer morar aqui. '}{novo ? 'Falta só o último gesto' : l.length ? ESTRAGOS[l[0]].pedido : 'Pronto'}{!novo && l.length > 1 && `, e mais ${l.length - 1}`}</small></span>
          <button className="tecla principal pequena" onClick={() => jogo.pedirOficina(s.id)}>{novo ? 'Terminar' : s.feitos.length ? 'Continuar' : 'Consertar'}</button></li>;
      })}
    </ul>
  );
}

/** O que muda quando já existe um igual na cidade. */
function deNovo(c: Cidade, t: Tipo): string {
  const n = [...c.moradores, ...c.esperando, ...c.oficina.filter((s) => s.origem === 'fabrica').map((s) => s.quem)].filter((b) => b.tipo === t).length;
  if (!n) return '';
  if (t === 'robo') return `Você já tem ${n}. O próximo cata ${ritmo(FUNCAO.robo * rendeORobo(n))} por hora, ${Math.round(100 * rendeORobo(n))}% do primeiro: eles disputam a mesma sucata.`;
  return n > 1 ? `Você já tem ${n} iguais.` : 'Você já tem um igual.';
}
/** A ficha antes de fabricar: o que ele faz, quanto paga, do que é feito e com quem briga. */
export function DoBrinquedo({ jogo, c, t }: Props & { t: Tipo }) {
  const p = PERSONAGENS[t], porque = impedimento(c, t), pouco: Receita = falta(c, t), igual = deNovo(c, t), lista = MATERIAIS.filter((m) => p.receita[m]), soldado = t === 'soldado', trava = naoFabrica(c, t);
  const par = (nome: string, q: Tipo, humor?: 'bravo' | 'feliz') => <span className="par"><CaraDe tipo={q} humor={humor} /><small>{nome}<b>{PERSONAGENS[q].curto}</b></small></span>;
  if (porque === 'chega') return (
    <div className="ficha-de"><Cabeca cara={<CaraDe tipo={t} sombra />} titulo="Quem será?" abaixo={quandoChega(t)} /><p className="mania">Pela sombra, dá para adivinhar. Pelo barulho, também.</p></div>
  );
  return (
    <div className="ficha-de">
      <div className="quem"><CaraDe tipo={t} /><span><h2>{BRINQUEDOS[t].nome}</h2>{soldado ? <small>Mora no quartel, não ocupa casa</small> : <DaClasse k={p.classe} />}</span></div>
      <Efeito frase={p.jeito} faz={<>{p.faz}{p.mais && ` ${p.mais}`}{igual && ` ${igual}`}</>} />
      {p.embreve && <p className="embreve"><em>em breve</em>{p.embreve}</p>}
      {!soldado && <div className="pares">{par('briga com ', p.desafeto, 'bravo')}{par('implica com ', p.implica)}{par('amigo: ', p.amigo, 'feliz')}</div>}
      {porque ? <Fazer jogo={jogo} porque={porque === 'sucata' ? { texto: `Falta ${MATERIAIS.filter((m) => pouco[m]).map((m) => `${pouco[m]} de ${NOME_DO_MATERIAL[m]}`).join(' e ')}`, leva: { a: 'sucata' } } : { texto: trava ?? 'Agora não dá', leva: porque === 'quartel' ? { a: 'quartel' } : { a: 'construir' } }} figura="chave" nome="Fabricar" aoTocar={() => {}} />
        : <button className="tecla principal fabricar" aria-label={`Fabricar ${comArtigo(t)}: ${lista.map((m) => `${p.receita[m]} de ${NOME_DO_MATERIAL[m]}`).join(', ')}`} onClick={() => jogo.fabricar(t)}><b>Fabricar</b><span>{lista.map((m) => <DeQue key={m} m={m} n={p.receita[m]!} tem={c.recursos[m]} />)}</span></button>}
    </div>
  );
}
/** Quem vem sozinho, e quando. */
function Chegando({ c }: { c: Cidade }) {
  const t = proximoAChegar(c), em = faltaParaChegar(c);
  if (!t || em === Infinity) return <p className="miudo">Inquilinos chegam sozinhos, em pedaços, quando há casa vaga: urso, palhaço, boneca e articulado.</p>;
  return <p className="miudo">Há casa vaga. {comArtigo(t).charAt(0).toUpperCase() + comArtigo(t).slice(1)} deve aparecer em {em < 60_000 ? 'menos de um minuto' : duracao(em)}.</p>;
}
export function Oficina({ jogo, c, brinquedo }: Props & { brinquedo?: Tipo }) {
  const lista = catalogo(c), fita = useRef<HTMLDivElement>(null), [t, setT] = useState<Tipo>(() => brinquedo ?? brinquedoSugerido(c) ?? 'robo'), vende = (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !c.ferramentas.includes(f));
  useEffect(() => { const el = fita.current?.querySelector('[aria-pressed=true]') as HTMLElement | null; if (el && fita.current) fita.current.scrollLeft = el.offsetLeft - fita.current.clientWidth / 2 + el.clientWidth / 2; }, [t]);
  if (!c.temOficina) return <Erguer jogo={jogo} c={c} />;
  return (
    <>
      <h2>Oficina</h2>
      <Bancada jogo={jogo} c={c} />
      <Chegando c={c} />
      <h3>Fabricar quem trabalha</h3>
      <div className="fita" ref={fita}>{lista.map((x) => <button key={x.tipo} aria-pressed={x.tipo === t} aria-label={x.chegou ? BRINQUEDOS[x.tipo].nome : `Ainda não chegou. ${quandoChega(x.tipo)}`} onClick={() => { jogo.motor.tocar('clique'); setT(x.tipo); }}><CaraDe tipo={x.tipo} sombra={!x.chegou} /></button>)}</div>
      <DoBrinquedo jogo={jogo} c={c} t={t} />
      {vende.length > 0 && <details><summary>Ferramentas à venda</summary>
        <ul className="fila">{vende.map((f) => (
          <li key={f}><span className="cara"><Figura nome={f} tam={34} /></span><span><b>{FERRAMENTA[f].nome}</b><small>{FERRAMENTA[f].serve}</small></span>
            <button className="tecla pequena" disabled={c.bolinhas < FERRAMENTAS[f]} aria-label={`Comprar ${FERRAMENTA[f].nome} por ${FERRAMENTAS[f]} bolinhas`} onClick={() => jogo.comprar(f)}><Valor n={FERRAMENTAS[f]} /></button></li>
        ))}</ul></details>}
    </>
  );
}
