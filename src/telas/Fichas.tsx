// Fichas: os papéis que sobem por cima da cidade. Cada uma trata de um assunto e fecha com um toque fora dela.
import { useLayoutEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Ficha } from '../partida';
import { moradias, rendaDoNivel, type Cidade, type Servico } from '../regras/cidade';
import { BRINQUEDOS, CIDADES, ESTRAGOS, FERRAMENTA, PREDIOS, type FerramentaId } from '../regras/conteudo';
import { faltaConsertar, podeMorar, type Entrega } from '../regras/oficina';
import { CORDA, DIA, FERRAMENTAS, HORA } from '../regras/precos';
import { CIDADES_AO_TODO, naPrateleira } from '../regras/salvo';
import type { Passagem } from '../regras/tempo';
import { Motor } from '../som/motor';
import { bolinhas, CaraDe, duracao, Figura, numero, ritmo, Valor } from './Figura';
import { IconeVolume } from './icones';
import { Cofre, Construir, DaAba, DoPortao, DoPredio, nomeDoLote } from './Obras';
import { Chave, Volumes } from './Paineis';
import { Tutorial } from './Tutorial';

type Props = { jogo: Jogo; c: Cidade };

function Batizar({ jogo }: { jogo: Jogo }) {
  const usados = jogo.partida.salvo.cidades.map((c) => c.nome), sortear = () => [...CIDADES].filter((n) => !usados.includes(n)).sort(() => Math.random() - 0.5).slice(0, 3);
  const [ideias, setIdeias] = useState(sortear), [nome, setNome] = useState(ideias[0]), pode = nome.trim().length > 0, escrever = () => { if (pode) jogo.comecarCidade(nome); };
  // sem <form>: a página de testes roda numa moldura que proíbe enviar formulários
  return (
    <div className="nomear">
      <h2>Toda cidade séria tem nome</h2>
      <p>A sua também merece um. Vai escrito a giz no papelão.</p>
      <div className="campo"><input value={nome} maxLength={18} aria-label="Nome da cidade" autoComplete="off" autoCorrect="off" enterKeyHint="done" onChange={(e) => setNome(e.target.value)} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); escrever(); } }} />
        <button type="button" className="tecla redonda" aria-label="Sortear outros nomes" onClick={() => { jogo.motor.tocar('toco'); const l = sortear(); setIdeias(l); setNome(l[0]); }}><Figura nome="dado" /></button></div>
      <div className="ideias">{ideias.map((n) => <button type="button" key={n} aria-pressed={n === nome} onClick={() => { jogo.motor.tocar('clique'); setNome(n); }}>{n}</button>)}</div>
      <div className="acoes">{jogo.partida.salvo.cidades.length > 0 && <button type="button" className="tecla" onClick={() => jogo.desistirDeComecar()}>Voltar</button>}<button className="tecla principal" disabled={!pode} onClick={escrever}>Escrever no papelão</button></div>
    </div>
  );
}

function Servicos({ jogo, c }: Props) {
  const vende = (Object.keys(FERRAMENTAS) as FerramentaId[]).filter((f) => !c.ferramentas.includes(f));
  return (
    <>
      <h2>Oficina</h2>
      {c.oficina.length ? (
        <ul className="fila">{c.oficina.map((s) => {
          const falta = faltaConsertar(s);
          return (
            <li key={s.id}><CaraDe tipo={s.quem.tipo} /><span><b>{s.quem.nome}</b><small>{falta.length ? ESTRAGOS[falta[0]].pedido : 'Pronto'}{falta.length > 1 && `, e mais ${falta.length - 1}`}</small></span>
              <button className="tecla principal pequena" onClick={() => jogo.pedirOficina(s.id)}>{s.feitos.length ? 'Continuar' : 'Consertar'}</button></li>
          );
        })}</ul>
      ) : <p>Ninguém quebrado. Que estranho. Cave o monte grande: sempre sai alguém torto.</p>}
      {vende.length > 0 && <><h3>Ferramentas à venda</h3>
        <ul className="fila">{vende.map((f) => (
          <li key={f}><span className="cara"><Figura nome={f} tam={34} /></span><span><b>{FERRAMENTA[f].nome}</b><small>{FERRAMENTA[f].serve}</small></span>
            <button className="tecla pequena" disabled={c.bolinhas < FERRAMENTAS[f]} aria-label={`Comprar ${FERRAMENTA[f].nome} por ${FERRAMENTAS[f]} bolinhas`} onClick={() => jogo.comprar(f)}><Valor n={FERRAMENTAS[f]} /></button></li>
        ))}</ul>
        <p className="miudo">Quem tem mais ferramenta conserta mais coisa, e conserto difícil paga melhor.</p></>}
    </>
  );
}

function DoMorador({ jogo, c, id }: Props & { id: number }) {
  const b = jogo.partida.achar(id), casa = moradias(c).find((x) => x.predio.morador === id);
  if (!b) return null;
  const B = BRINQUEDOS[b.tipo];
  return (
    <>
      <div className="quem"><CaraDe tipo={b.tipo} /><span><h2>{b.nome}</h2><small>{B.nome}{casa && `, ${nomeDoLote(casa).toLowerCase()}`}</small></span></div>
      <p className="mania">“{B.manias[b.mania]}”</p>
      {casa && <dl><dt>Aluguel</dt><dd>{ritmo(rendaDoNivel(casa.area, casa.predio.nivel, casa.predio.tipo))} por hora</dd><dt>Na porta agora</dt><dd>{bolinhas(casa.predio.guardado)}</dd></dl>}
      <div className="acoes">
        {casa && <button className="tecla" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'predio', onde: { area: casa.area, lote: casa.lote } }); }}><Figura nome={casa.predio.tipo === 'casa' ? casa.predio.modelo : 'barraco'} />Ver {casa.predio.tipo === 'casa' ? 'a casa' : 'o barraco'}</button>}
        {c.ferramentas.includes('tintas') && <button className="tecla principal" onClick={() => jogo.pintar(id)}><Figura nome="tintas" />Pintar</button>}
      </div>
      {!c.ferramentas.includes('tintas') && <p className="miudo">Com os potes de tinta da oficina, você escolhe as cores de cada um.</p>}
    </>
  );
}

function DaMaquina({ jogo, c }: Props) {
  const m = c.maquina;
  if (!m) return null;
  return (
    <>
      <div className="quem"><CaraDe tipo="robo" /><span><h2>Trambolho</h2><small>Busca sucata enquanto houver corda</small></span></div>
      <div className="barra" aria-label={`Corda: ${Math.round((100 * m.corda) / CORDA.cheia)}%`}><i style={{ width: `${(100 * m.corda) / CORDA.cheia}%` }} /></div>
      <p>{m.corda > 0 ? <>Tem corda para mais <b>{duracao(m.corda)}</b>. Traz um punhado a cada {duracao(CORDA.punhado)}, mesmo com o jogo fechado.</> : 'Parou no meio do pensamento. Só falta corda.'}</p>
      <div className="acoes"><button className="tecla principal" onClick={() => jogo.pedirOficina('corda')}><Figura nome="corda" />Dar corda</button></div>
    </>
  );
}

const Linha = ({ figura, children }: { figura: NomeDaFigura; children: React.ReactNode }) => <li><span className="cara"><Figura nome={figura} tam={34} /></span><span>{children}</span></li>;
/** "Barraco", "Barraco e torre", "Barraco, torre e quartel". */
const juntas = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
function Volta({ jogo, p }: { jogo: Jogo; p: Passagem }) {
  const caidos = p.quebraram.flatMap(({ area, lote }) => { const x = jogo.partida.cidade?.areas[area]?.[lote]; return x ? [PREDIOS[x.tipo].nome.toLowerCase()] : []; }), frase = juntas(caidos);
  return (
    <>
      <h2>Você sumiu por {duracao(p.tempo)}</h2>
      <ul className="fila">
        {p.escavada >= 1 && <Linha figura="sucata"><b>+{numero(p.escavada)} nas caçambas</b><small>As mineradoras cavam sozinhas, na metade do ritmo.</small></Linha>}
        {p.aluguel >= 1 && <Linha figura="gude"><b>+{numero(p.aluguel)} nas portas</b><small>Com o jogo fechado, o aluguel rende metade.</small></Linha>}
        {p.punhados > 0 && <Linha figura="pa"><b>{p.punhados === 1 ? 'Um punhado' : `${p.punhados} punhados`} no monte</b><small>Presente do Trambolho.</small></Linha>}
        {caidos.length > 0 && <Linha figura="martelo"><b>{frase.charAt(0).toUpperCase() + frase.slice(1)} em pedaços</b><small>{caidos.length > 1 ? 'Trabalham' : 'Trabalha'} pela metade até você martelar.</small></Linha>}
        {p.parou && <Linha figura="corda"><b>O Trambolho parou</b><small>A corda acabou no caminho.</small></Linha>}
        {p.enguicou && <Linha figura="maos"><b>{p.enguicou.nome} enguiçou</b><small>Jura que não foi ele.</small></Linha>}
      </ul>
      <div className="acoes"><button className="tecla principal" onClick={() => jogo.abrirFicha(null)}>Ver a cidade</button></div>
    </>
  );
}

const hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function Menu({ jogo }: { jogo: Jogo }) {
  const g = jogo.guarda, ir = (f: Ficha) => () => { jogo.motor.tocar('clique'); jogo.abrirFicha(f); };
  return (
    <>
      <h2>Menu</h2>
      <div className="lista-de-botoes">
        <button onClick={ir({ tipo: 'prateleira' })}><Figura nome="prateleira" />Prateleira de cidades</button>
        <button onClick={ir({ tipo: 'backup' })}><Figura nome="guardar" />Cópia de segurança</button>
        <button onClick={ir({ tipo: 'som' })}><IconeVolume mudo={jogo.caderno.pref.mudo} />Sons</button>
        <button onClick={() => { jogo.motor.tocar('clique'); jogo.verTutorial(); }}><Figura nome="duvida" />Tutorial</button>
        <button onClick={() => { jogo.motor.tocar('clique'); jogo.verBastidores(); }}><Figura nome="palco" />Bastidores</button>
        <button onClick={ir({ tipo: 'ausencia' })}><Figura nome="sono" />Testar uma ausência</button>
      </div>
      <p className="miudo">{g.travada ? 'Esta cidade foi guardada por uma versão mais nova do jogo. Feche e abra de novo para atualizar.' : g.onde === 'memoria' ? 'Este aparelho não deixou guardar o progresso. Faça uma cópia antes de fechar.' : g.guardadoEm ? `Progresso guardado às ${hora(g.guardadoEm)}${g.onde === 'nuvem' ? ', nesta página' : ', neste aparelho'}.` : 'O progresso se guarda sozinho.'} Versão {__VERSAO__}.</p>
    </>
  );
}

function Prateleira({ jogo }: { jogo: Jogo }) {
  const { salvo, cidade } = jogo.partida, outras = naPrateleira(salvo), livres = CIDADES_AO_TODO - salvo.cidades.length, [apagando, setApagando] = useState<{ id: string; vez: number } | null>(null);
  const alvo = apagando && salvo.cidades.find((c) => c.id === apagando.id);
  if (apagando && alvo) return (
    <>
      <h2>{apagando.vez === 1 ? `Apagar ${alvo.nome}?` : 'Última chance'}</h2>
      <p>{apagando.vez === 1 ? `Vão junto ${alvo.moradores.length === 1 ? 'um morador' : `${alvo.moradores.length} moradores`} e ${bolinhas(alvo.bolinhas)}.` : `Não dá para desfazer. ${alvo.nome} some para sempre, a não ser que você tenha uma cópia de segurança.`}</p>
      <div className="acoes"><button className="tecla principal" onClick={() => setApagando(null)}>Deixar como está</button><button className="tecla" onClick={() => { if (apagando.vez === 1) { jogo.motor.tocar('ue'); setApagando({ id: alvo.id, vez: 2 }); } else { jogo.apagarCidade(alvo.id); setApagando(null); } }}>{apagando.vez === 1 ? 'Quero apagar' : 'Apagar para sempre'}</button></div>
    </>
  );
  // função comum, e não componente: declarado aqui dentro, o React trocaria os botões a cada atualização e o toque se perderia
  const tampa = (c: Cidade, mesa = false) => (
    <li key={c.id} className={mesa ? 'tampa posta' : 'tampa'}>
      <span className="retrato" style={c.foto ? { backgroundImage: `url(${c.foto})` } : undefined}>{!c.foto && <Figura nome="caixa" tam={44} />}</span>
      <span><b>{c.nome}</b><small>{c.moradores.length === 1 ? '1 morador' : `${c.moradores.length} moradores`}, {bolinhas(c.bolinhas)}</small>
        <span className="acoes">{mesa ? <i>Na mesa</i> : <button className="tecla pequena principal" onClick={() => jogo.trocarDeCidade(c.id)}>Pôr na mesa</button>}{!mesa && <button className="apagar" onClick={() => setApagando({ id: c.id, vez: 1 })}>Apagar</button>}</span></span>
    </li>
  );
  return (
    <>
      <h2>Prateleira</h2>
      <p>Cidade guardada fica parada no tempo, do jeito que estava.</p>
      <ul className="prateleira">{cidade && tampa(cidade, true)}{outras.map((c) => tampa(c))}</ul>
      {livres > 0 ? <div className="acoes"><button className="tecla" onClick={() => jogo.comecarOutra()}><Figura nome="caixa" />Começar outra cidade</button></div> : <p className="miudo">Cabem três. Para começar outra, apague uma.</p>}
    </>
  );
}

function Backup({ jogo }: { jogo: Jogo }) {
  const entrada = useRef<HTMLInputElement>(null), [aviso, setAviso] = useState('');
  return (
    <>
      <h2>Cópia de segurança</h2>
      <p>Um arquivo com todas as suas cidades. Guarde fora do jogo: se o aparelho apagar tudo, ele traz de volta.</p>
      <div className="acoes"><button className="tecla principal" onClick={() => void jogo.guardarCopia().then(setAviso)}><Figura nome="guardar" />Guardar</button><button className="tecla" onClick={() => entrada.current?.click()}><Figura nome="abrir" />Trazer</button></div>
      <input ref={entrada} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then((t) => setAviso(jogo.trazerCopia(t))); e.target.value = ''; }} />
      <p className="miudo" role="status">{aviso || 'Trazer uma cópia nunca apaga o que já está aqui.'}</p>
    </>
  );
}

function Ausencia({ jogo }: { jogo: Jogo }) {
  return (
    <>
      <h2>Testar uma ausência</h2>
      <p>Faz de conta que você fechou o jogo e voltou depois. Serve para conferir a economia sem esperar.</p>
      <div className="acoes tres">{([['1 hora', HORA], ['2 dias', 2 * DIA], ['10 dias', 10 * DIA]] as const).map(([nome, t]) => <button key={nome} className="tecla" onClick={() => jogo.faltar(t)}>{nome}</button>)}</div>
      {jogo.faltou && <div className="acoes"><button className="tecla principal" onClick={() => { jogo.desfazerFalta(); jogo.abrirFicha(null); }}>Desfazer as ausências</button></div>}
    </>
  );
}

function Som({ jogo }: { jogo: Jogo }) {
  const { pref } = jogo.caderno;
  return <><h2>Sons</h2><Volumes jogo={jogo} /><Chave ligada={pref.mudo} aoMudar={(mudo) => jogo.caderno.preferir({ mudo })}>Sem som</Chave>{Motor.temSessao && <Chave ligada={pref.mesmoNoSilencioso} aoMudar={(v) => jogo.caderno.preferir({ mesmoNoSilencioso: v })}>Tocar mesmo no silencioso</Chave>}</>;
}

/** O brinquedo ficou inteiro: para onde ele vai, ou quanto pagou. */
function Pronto({ jogo, servico: s, entrega: e }: { jogo: Jogo; servico: Servico; entrega: Entrega }) {
  const B = BRINQUEDOS[s.quem.tipo], proximo = jogo.partida.cidade?.oficina[0], ir = (f: () => void) => () => { jogo.motor.tocar('clique'); f(); };
  return (
    <>
      <div className="quem"><CaraDe tipo={s.quem.tipo} /><span><h2>{s.quem.nome} está inteiro</h2><small>{B.nome}</small></span></div>
      {e.que === 'mora' && <><p className="mania">“{B.manias[s.quem.mania]}”</p><p>Vai morar aqui: {nomeDoLote(e).toLowerCase()}. O primeiro aluguel já está na porta.</p></>}
      {e.que === 'espera' && <><p className="mania">“{B.manias[s.quem.mania]}”</p><p>Quer morar aqui, mas falta casa. Espera na calçada, com a mala e um cartaz.</p></>}
      {e.que === 'paga' && <p>{s.origem === 'morador' ? 'Volta para casa e paga o conserto:' : B.porque && !podeMorar(jogo.partida.cidade!, s.quem.tipo) ? `Ainda não pode morar aqui. ${B.porque} Pagou e seguiu viagem:` : 'Não há lote vago. Pagou e seguiu viagem:'} <Valor n={e.bolinhas} mais /></p>}
      {e.que === 'maquina' && <p>Agora só falta corda. Cada volta na chave vale duas horas de trabalho.</p>}
      {e.sucata > 0 && <p className="sobra">{e.sucata === 1 ? 'Sobrou uma peça' : `Sobraram ${e.sucata} peças`} na bancada: <Valor n={e.sucata} moeda="sucata" mais /></p>}
      <div className="acoes">
        {proximo && e.que !== 'maquina' && <button className="tecla" onClick={ir(() => jogo.pedirOficina(proximo.id))}>Próximo da fila</button>}
        {e.que === 'maquina' ? <button className="tecla principal" onClick={ir(() => jogo.pedirOficina('corda'))}><Figura nome="corda" />Dar corda</button>
          : e.que === 'espera' ? <button className="tecla principal" onClick={ir(() => jogo.sairDaOficina({ tipo: 'construir', onde: null }))}>Escolher lote</button>
          : <button className="tecla principal" onClick={ir(() => jogo.sairDaOficina())}>{e.que === 'mora' ? 'Levar para casa' : 'Ver a cidade'}</button>}
      </div>
    </>
  );
}

function Conteudo({ jogo, f, c }: { jogo: Jogo; f: Ficha; c: Cidade | null }) {
  if (f.tipo === 'batizar') return <Batizar jogo={jogo} />;
  if (f.tipo === 'tutorial') return <Tutorial jogo={jogo} passo={f.passo} />;
  if (f.tipo === 'menu') return <Menu jogo={jogo} />;
  if (f.tipo === 'prateleira') return <Prateleira jogo={jogo} />;
  if (f.tipo === 'backup') return <Backup jogo={jogo} />;
  if (f.tipo === 'ausencia') return <Ausencia jogo={jogo} />;
  if (f.tipo === 'som') return <Som jogo={jogo} />;
  if (f.tipo === 'volta') return <Volta jogo={jogo} p={f.passagem} />;
  if (f.tipo === 'pronto') return <Pronto jogo={jogo} servico={f.servico} entrega={f.entrega} />;
  if (!c) return null;
  if (f.tipo === 'construir') return <Construir jogo={jogo} c={c} onde={f.onde} />;
  if (f.tipo === 'predio') return <DoPredio jogo={jogo} c={c} onde={f.onde} />;
  if (f.tipo === 'aba') return <DaAba jogo={jogo} c={c} area={f.area} />;
  if (f.tipo === 'cofre') return <Cofre jogo={jogo} c={c} />;
  if (f.tipo === 'oficina') return <Servicos jogo={jogo} c={c} />;
  if (f.tipo === 'morador') return <DoMorador jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'maquina') return <DaMaquina jogo={jogo} c={c} />;
  if (f.tipo === 'portao') return <DoPortao jogo={jogo} c={c} />;
  return null;
}

/** A moldura de todas elas. Avisa a câmera de quanto espaço ocupa, para o assunto continuar à vista. */
export function PapelAberto({ jogo }: { jogo: Jogo }) {
  const f = jogo.estado.ficha, ref = useRef<HTMLDivElement>(null), tipo = f?.tipo, presa = tipo === 'batizar', semFechar = presa || tipo === 'pronto' || tipo === 'tutorial';
  useLayoutEffect(() => {
    const el = ref.current, { margem } = jogo.mundo.palco;
    if (!el || presa) return;
    // com o aparelho deitado o papel fica ao lado da cena; em pé, embaixo dela
    const antes = margem.base, deitado = matchMedia('(max-height:460px)'), medir = () => { margem.base = deitado.matches ? 0 : innerHeight - el.offsetTop; margem.esquerda = deitado.matches ? el.offsetLeft + el.offsetWidth : 0; }, o = new ResizeObserver(medir);
    o.observe(el); addEventListener('resize', medir); medir();
    return () => { o.disconnect(); removeEventListener('resize', medir); margem.base = antes; margem.esquerda = 0; };
  }, [jogo, tipo, presa]);
  if (!f) return null;
  return (
    <div ref={ref} className={`papel de-${tipo}`} role="dialog" aria-modal={presa}>
      <Conteudo jogo={jogo} f={f} c={jogo.partida.cidade} />
      {!semFechar && <button className="tecla redonda fecha" aria-label="Fechar" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha(null); }}><Figura nome="fechar" tam={20} /></button>}
    </div>
  );
}
