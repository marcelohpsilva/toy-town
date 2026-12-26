// A oficina da aba: quem está na bancada, a ficha de cada brinquedo antes de fabricar, a escolha da casa e as ferramentas à venda.
import { useEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import { casaDe, melhorias, moradias, moradorDe, type Cidade, type Endereco, type Receita } from '../regras/cidade';
import { BRINQUEDOS, comArtigo, ESTRAGOS, FERRAMENTA, MATERIAIS, NOME_DO_IMPOSTO, NOME_DO_MATERIAL, PERSONAGENS, type FaixaDeImposto, type FerramentaId, type Tipo } from '../regras/conteudo';
import { catalogo, falta, impedimento, noBanco, quandoChega } from '../regras/fabrica';
import { brinquedoSugerido } from '../regras/guia';
import { carinha } from '../regras/humor';
import { faltaConsertar } from '../regras/oficina';
import { BANCO, FERRAMENTAS, FUNCAO, OFICINA } from '../regras/precos';
import { alcanceDoMecanico, rendeORobo } from '../regras/vida';
import { CaraDe, DeQue, Figura, ritmo, Valor } from './Figura';
import { nomeDoLote } from './Obras';

type Props = { jogo: Jogo; c: Cidade };
const PESO: Record<FaixaDeImposto, number> = { zero: 0, baixo: 1, medio: 2, alto: 3 };
/** O imposto dele, em três bolinhas: dá para comparar sem ler. */
const Faixa = ({ f }: { f: FaixaDeImposto }) => <span className="faixa" aria-label={`Imposto ${NOME_DO_IMPOSTO[f]}`}>{[1, 2, 3].map((i) => <i key={i} className={i <= PESO[f] ? 'cheia' : ''} />)}<small>imposto {NOME_DO_IMPOSTO[f]}</small></span>;

/** Antes da oficina existe só a mesa vazia. É a primeira obra da cidade. */
function Erguer({ jogo, c }: Props) {
  const tem = jogo.sucata, n = OFICINA.preco;
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome="chave" tam={38} /></span><span><h2>Oficina</h2><small>É daqui que saem os moradores</small></span></div>
      <p>Uma mesa, três pregos e muita coragem. Sem ela, os barracos ficam vazios.</p>
      <button className="tecla principal sobe" disabled={tem < n || c.temOficina} onClick={() => jogo.construirOficina()}><Figura nome="martelo" tam={30} /><span><b>Montar a oficina</b></span><Valor n={n} moeda="sucata" /></button>
      {tem < n && <p className="falta">Faltam {n - tem} de sucata. <span>Tem na grama, é só tocar.</span></p>}
    </>
  );
}

/** Quem espera na bancada e no banco. */
function Bancada({ jogo, c }: Props) {
  if (!c.oficina.length && !c.esperando.length) return null;
  return (
    <ul className="fila">
      {c.esperando.map((b) => <li key={b.id}><CaraDe tipo={b.tipo} /><span><b>{b.nome}</b><small>No banco, sem pagar imposto</small></span><button className="tecla principal pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'morar', id: b.id, onde: null }); }}>Dar casa</button></li>)}
      {c.oficina.map((s) => {
        const l = faltaConsertar(s), novo = s.origem === 'fabrica';
        return <li key={s.id}><CaraDe tipo={s.quem.tipo} /><span><b>{s.quem.nome}</b><small>{novo ? 'Falta só o último gesto' : l.length ? ESTRAGOS[l[0]].pedido : 'Pronto'}{!novo && l.length > 1 && `, e mais ${l.length - 1}`}</small></span>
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
  const p = PERSONAGENS[t], porque = impedimento(c, t), pouco: Receita = falta(c, t), igual = deNovo(c, t), lista = MATERIAIS.filter((m) => p.receita[m]);
  const par = (nome: string, q: Tipo, humor?: 'bravo' | 'feliz') => <span className="par"><CaraDe tipo={q} humor={humor} /><small>{nome}<b>{PERSONAGENS[q].curto}</b></small></span>;
  if (porque === 'chega') return (
    <div className="ficha-de"><div className="quem"><CaraDe tipo={t} sombra /><span><h2>Quem será?</h2><small>{quandoChega(t)}</small></span></div><p className="mania">Pela sombra, dá para adivinhar. Pelo barulho, também.</p></div>
  );
  return (
    <div className="ficha-de">
      <div className="quem"><CaraDe tipo={t} /><span><h2>{BRINQUEDOS[t].nome}</h2><Faixa f={p.imposto} /></span></div>
      <p className="mania">{p.faz}{p.mais && <small>{p.mais}</small>}{igual && <small>{igual}</small>}</p>
      {p.embreve && <p className="embreve"><em>em breve</em>{p.embreve}</p>}
      <div className="pares">{par('briga com ', p.desafeto, 'bravo')}{par('implica com ', p.implica)}{par('amigo: ', p.amigo, 'feliz')}</div>
      <button className="tecla principal fabricar" disabled={!!porque} aria-label={`Fabricar ${comArtigo(t)}: ${lista.map((m) => `${p.receita[m]} de ${NOME_DO_MATERIAL[m]}`).join(', ')}`} onClick={() => jogo.fabricar(t)}><b>Fabricar</b><span>{lista.map((m) => <DeQue key={m} m={m} n={p.receita[m]!} tem={c.recursos[m]} />)}</span></button>
      {porque === 'banco' && <p className="falta">O banco está cheio: {BANCO} esperam casa. <span>Construa um barraco e dê um lar a alguém.</span></p>}
      {porque === 'sucata' && <p className="falta">Falta {MATERIAIS.filter((m) => pouco[m]).map((m) => `${pouco[m]} de ${NOME_DO_MATERIAL[m]}`).join(' e ')}. <span>Tem dos três tipos na grama.</span></p>}
    </div>
  );
}
export function Oficina({ jogo, c, brinquedo }: Props & { brinquedo?: Tipo }) {
  const lista = catalogo(c), fita = useRef<HTMLDivElement>(null), [t, setT] = useState<Tipo>(() => brinquedo ?? brinquedoSugerido(c) ?? 'robo'), vende = (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !c.ferramentas.includes(f));
  useEffect(() => { const el = fita.current?.querySelector('[aria-pressed=true]') as HTMLElement | null; if (el && fita.current) fita.current.scrollLeft = el.offsetLeft - fita.current.clientWidth / 2 + el.clientWidth / 2; }, [t]);
  if (!c.temOficina) return <Erguer jogo={jogo} c={c} />;
  return (
    <>
      <h2>Oficina</h2>
      <Bancada jogo={jogo} c={c} />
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

/** Onde ele vai morar. Na cena, as casas acendem com a carinha de cada vizinhança; aqui vem o porquê e o sim. */
export function Morar({ jogo, c, id, onde }: Props & { id: number; onde: Endereco | null }) {
  const b = jogo.partida.achar(id), de = casaDe(c, id), casas = moradias(c).filter((x) => x.predio.morador !== id && (de || x.predio.morador === null)), x = casas.find((y) => y.area === onde?.area && y.lote === onde?.lote);
  if (!b) return null;
  if (!casas.length) return (
    <>
      <div className="quem"><CaraDe tipo={b.tipo} /><span><h2>{b.nome}</h2><small>Sem casa vazia na cidade</small></span></div>
      <p>{de ? 'Não há outra casa para onde ir. Construa mais uma.' : `Fica no banco até haver casa. Cabem ${BANCO}, e ninguém no banco paga imposto.`}</p>
      <div className="acoes"><button className="tecla principal" onClick={() => { jogo.motor.tocar('clique'); jogo.irConstruir(); }}><Figura nome="barraco" />Construir</button></div>
    </>
  );
  const outro = x && moradorDe(c, x.predio), k = x && carinha(c, b.tipo, x, id), conserta = b.tipo === 'mecanico' && x ? alcanceDoMecanico(c, x).filter((y) => y.predio.morador !== null).length : 0;
  return (
    <>
      <div className="quem"><CaraDe tipo={b.tipo} humor={k?.cara === 'brava' ? 'bravo' : k?.cara === 'feliz' ? 'feliz' : undefined} /><span><h2>{de ? `Mudar ${b.nome}` : `Onde ${b.nome} vai morar?`}</h2><small>{x ? nomeDoLote(x) : de ? 'Mudar é grátis. Toque numa casa acesa' : 'Toque numa das casas acesas'}</small></span></div>
      {x && k && <p>{k.porque}{outro && ` ${outro.nome} sai daí e vai para ${nomeDoLote(de!).toLowerCase()}.`}{melhorias(x.predio) > 0 && ' A casa já vem melhorada.'}</p>}
      {b.tipo === 'mecanico' && <p className="miudo">{x ? `Daqui ele cuida de ${conserta === 1 ? 'uma casa' : `${conserta} casas`}, as que acenderam em verde. A própria, nunca.` : 'Ele conserta as 8 casas mais próximas. A própria, nunca.'}</p>}
      {x && <div className="acoes"><button className="tecla principal" onClick={() => jogo.morar(id, { area: x.area, lote: x.lote })}><Figura nome={outro ? 'replay' : 'casa'} />{outro ? `Trocar com ${outro.nome}` : 'Morar aqui'}</button></div>}
    </>
  );
}
export const bancoCheio = (c: Cidade): boolean => noBanco(c) >= BANCO;
