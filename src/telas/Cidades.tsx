// Minhas cidades: a que está aberta, as três cópias e a cidade nova. Nada aqui apaga uma cidade sem perguntar antes, com a foto dela na frente.
import { useState } from 'react';
import type { Jogo } from '../jogo';
import type { Ficha } from '../partida';
import type { Cidade } from '../regras/cidade';
import { CIDADES } from '../regras/conteudo';
import { mudou, todas, vagaLivre, type Copia } from '../regras/salvo';
import { Figura } from './Figura';
import { IconeVolume } from './icones';

const dia = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }), hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
/** Quando a cópia foi feita, do jeito que se fala. */
const quando = (t: number): string => (new Date(t).toDateString() === new Date().toDateString() ? `hoje, ${hora(t)}` : `${dia(t)}, ${hora(t)}`);
const gente = (c: Cidade): string => (c.moradores.length === 1 ? '1 morador' : `${c.moradores.length} moradores`);
const Foto = ({ c }: { c: Cidade }) => <span className="retrato" style={c.foto ? { backgroundImage: `url(${c.foto})` } : undefined}>{!c.foto && <Figura nome="caixa" tam={44} />}</span>;

/** O nome escrito a giz, com três ideias prontas. Serve para a primeira cidade e para as outras. */
export function Batizar({ jogo, outra = false, aoVoltar }: { jogo: Jogo; outra?: boolean; aoVoltar?: () => void }) {
  const usados = todas(jogo.partida.salvo).map((c) => c.nome), sortear = () => [...CIDADES].filter((n) => !usados.includes(n)).sort(() => Math.random() - 0.5).slice(0, 3);
  const [ideias, setIdeias] = useState(sortear), [nome, setNome] = useState(ideias[0] ?? 'Toy Town'), pode = nome.trim().length > 0, escrever = () => { if (!pode) return; if (outra) jogo.comecarOutra(nome); else jogo.comecarCidade(nome); };
  // sem <form>: a página de testes roda numa moldura que proíbe enviar formulários
  return (
    <div className="nomear">
      <h2>Toda cidade séria tem nome</h2>
      <p>A sua também merece um. Vai escrito a giz no papelão.</p>
      <div className="campo"><input value={nome} maxLength={18} aria-label="Nome da cidade" autoComplete="off" autoCorrect="off" enterKeyHint="done" onChange={(e) => setNome(e.target.value)} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); escrever(); } }} />
        <button type="button" className="tecla redonda" aria-label="Sortear outros nomes" onClick={() => { jogo.motor.tocar('toco'); const l = sortear(); setIdeias(l); setNome(l[0] ?? nome); }}><Figura nome="dado" /></button></div>
      <div className="ideias">{ideias.map((n) => <button type="button" key={n} aria-pressed={n === nome} onClick={() => { jogo.motor.tocar('clique'); setNome(n); }}>{n}</button>)}</div>
      <div className="acoes">{aoVoltar && <button type="button" className="tecla" onClick={aoVoltar}>Voltar</button>}<button className="tecla principal" disabled={!pode} onClick={escrever}>Escrever no papelão</button></div>
    </div>
  );
}

type Passo = null | { que: 'qual'; depois: 'copia' | 'nova' | { abrir: string } } | { que: 'abrir'; k: Copia } | { que: 'semCopia' } | { que: 'nome' };
export function MinhasCidades({ jogo }: { jogo: Jogo }) {
  const { salvo, cidade: c } = jogo.partida, [passo, setPasso] = useState<Passo>(null), [nome, setNome] = useState<string | null>(null), clique = () => jogo.motor.tocar('clique'), ir = (f: Ficha) => () => { clique(); jogo.abrirFicha(f); }, voltar = () => { clique(); setPasso(null); };
  const g = jogo.guarda, renomear = () => { if (nome !== null && nome.trim() && nome.trim() !== c?.nome) jogo.renomearCidade(nome); setNome(null); };
  /** Guarda a cidade aberta e segue para o que o jogador queria. Sem vaga, pergunta qual sai. */
  const guardar = (depois: 'copia' | 'nova' | { abrir: string }, vaga?: number) => {
    if (vaga === undefined && vagaLivre(salvo) < 0) { clique(); setPasso({ que: 'qual', depois }); return; }
    if (!jogo.guardarCidade(vaga)) return;
    if (depois === 'nova') setPasso({ que: 'nome' }); else { setPasso(null); if (typeof depois === 'object') jogo.abrirCopia(depois.abrir); }
  };
  if (passo?.que === 'nome') return <Batizar jogo={jogo} outra aoVoltar={voltar} />;
  if (passo?.que === 'qual') { const { depois } = passo; return (
    <>
      <h2>Qual cópia sai?</h2>
      <p>As três vagas estão cheias. A escolhida dá lugar a {c?.nome}.</p>
      <div className="tres-fotos">{salvo.copias.map((k, i) => k && <button key={k.id} disabled={typeof depois === 'object' && depois.abrir === k.id} onClick={() => guardar(depois, i)}><Foto c={k.cidade} /><b>{k.cidade.nome}</b><small>{quando(k.feita)}</small></button>)}</div>
      <div className="acoes"><button className="tecla" onClick={voltar}>Desistir</button>{depois === 'nova' && <button className="tecla" onClick={() => { clique(); setPasso({ que: 'semCopia' }); }}>Não guardar</button>}</div>
    </>
  ); }
  if (passo?.que === 'semCopia') return (
    <>
      <h2>Começar sem guardar?</h2>
      <p>{c?.nome} sai da mesa sem virar cópia. Dá para desfazer a troca aqui mesmo, até a próxima.</p>
      <div className="acoes"><button className="tecla principal" onClick={voltar}>Desistir</button><button className="tecla" onClick={() => { clique(); setPasso({ que: 'nome' }); }}>Começar assim</button></div>
    </>
  );
  if (passo?.que === 'abrir') { const { k } = passo; return (
    <>
      <h2>Guardar {c?.nome} antes?</h2>
      <p>Você mexeu nela desde a última cópia. {k.cidade.nome} abre como estava: {quando(k.feita)}.</p>
      <div className="acoes"><button className="tecla" onClick={() => { clique(); jogo.abrirCopia(k.id); }}>Só abrir</button><button className="tecla principal" onClick={() => guardar({ abrir: k.id })}>Guardar e abrir</button></div>
      <button className="apagar" onClick={voltar}>Voltar</button>
    </>
  ); }
  return (
    <>
      <h2>Minhas cidades</h2>
      {c && <div className="tampa posta"><Foto c={c} />
        <span>{nome === null ? <b>{c.nome}<button className="lapis" aria-label={`Mudar o nome de ${c.nome}`} onClick={() => { clique(); setNome(c.nome); }}><Figura nome="lapis" tam={20} /></button></b>
          : <input value={nome} maxLength={18} autoFocus aria-label="Novo nome" autoComplete="off" enterKeyHint="done" onChange={(e) => setNome(e.target.value)} onFocus={(e) => e.target.select()} onBlur={renomear} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setNome(null); }} />}
          <small>Aberta agora. Salva sozinha.</small><small>{gente(c)}</small></span></div>}
      {c && <div className="acoes"><button className="tecla principal" onClick={() => guardar('copia')}><Figura nome="copia" />Guardar uma cópia</button></div>}
      <ul className="copias">{salvo.copias.map((k, i) => (k ? (
        <li key={k.id}><Foto c={k.cidade} /><span><b>{k.cidade.nome}</b><small>{quando(k.feita)}</small><small>{gente(k.cidade)}</small></span><button className="tecla pequena" onClick={() => { if (c && mudou(salvo)) { clique(); setPasso({ que: 'abrir', k }); } else jogo.abrirCopia(k.id); }}>Abrir</button></li>
      ) : <li key={i} className="vazia"><span className="retrato" /><small>Vaga livre</small></li>))}</ul>
      {salvo.anterior && <p className="miudo">A última troca tirou <b>{salvo.anterior.cidade.nome}</b> da mesa. <button className="elo" onClick={() => jogo.desfazerTroca()}>Desfazer</button></p>}
      <div className="acoes"><button className="tecla" onClick={() => { if (c && mudou(salvo)) guardar('nova'); else { clique(); setPasso({ que: 'nome' }); } }}><Figura nome="caixa" />Começar cidade nova</button></div>
      <div className="ajustes">
        <button onClick={ir({ tipo: 'som' })}><IconeVolume mudo={jogo.caderno.pref.mudo} />Sons</button>
        <button onClick={ir({ tipo: 'backup' })}><Figura nome="guardar" tam={24} />Arquivo</button>
        <button onClick={ir({ tipo: 'ausencia' })}><Figura nome="relogio" tam={24} />Modo de teste</button>
        <button onClick={() => { clique(); jogo.verBastidores(); }}><Figura nome="palco" tam={24} />Bastidores</button>
      </div>
      <p className="miudo">{g.travada ? 'Esta cidade foi guardada por uma versão mais nova do jogo. Feche e abra de novo para atualizar.' : g.onde === 'memoria' ? 'Este aparelho não deixou guardar o progresso. Leve um arquivo antes de fechar.' : g.guardadoEm ? `Guardado às ${hora(g.guardadoEm)}${g.onde === 'nuvem' ? ', nesta página' : ', neste aparelho'}.` : 'O progresso se guarda sozinho.'} Versão {__VERSAO__}.</p>
    </>
  );
}
