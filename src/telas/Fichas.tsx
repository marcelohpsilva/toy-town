// Fichas: os papéis que sobem por cima da cidade. Cada uma trata de um assunto e fecha com um toque fora dela.
import { podeEscolher } from '../regras/trabalho';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Ficha } from '../partida';
import { moradias, type Cidade, type Servico } from '../regras/cidade';
import { BRINQUEDOS, COMODOS, NOVIDADES, PREDIOS } from '../regras/conteudo';
import type { Entrega } from '../regras/oficina';
import { CATADOR, CORDA, DIA, HORA } from '../regras/precos';
import type { Passagem } from '../regras/tempo';
import { Motor } from '../som/motor';
import { Mediacao } from './Briga';
import { Cartas, DaCarta, Missoes } from './Cartas';
import { Utensilios } from './Casa';
import { Batizar, MinhasCidades } from './Cidades';
import { juntas } from './Comum';
import { CaraDe, duracao, Figura, numero, Valor } from './Figura';
import { Oficina } from './Fabrica';
import { DoFilhote, DoPet, DoVizinho, Embora, Morar, Rumo, OsPets, Quarteto, Relacoes } from './Gente';
import { Cofre, Construir, DaCaixa, DoPredio, DoSoldado, Mandar, Recursos, Vender } from './Obras';
import { CidadeInteira, DaPrefeitura, Eleicao } from './Prefeitura';
import { Chave, Volumes } from './Paineis';
import { Tutorial } from './Tutorial';

type Props = { jogo: Jogo; c: Cidade };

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
function Volta({ jogo, p }: { jogo: Jogo; p: Passagem }) {
  const c = jogo.partida.cidade, caidos = p.quebraram.flatMap(({ area, lote }) => { const x = c?.areas[area]?.[lote]; return x ? [PREDIOS[x.tipo].nome.toLowerCase()] : []; }), frase = juntas(caidos);
  const ainda = p.quebraramComodos.filter(({ onde, comodo }) => c?.areas[onde.area]?.[onde.lote]?.comodos[comodo].quebrou != null), greve = p.grevistas.flatMap((id) => c?.moradores.find((m) => m.id === id && m.greve)?.nome ?? []), cartas = p.cartas.filter((k) => c?.cartas.includes(k)).length;
  const mec = p.consertaram.length, nome = (id: number): string => c?.moradores.find((m) => m.id === id)?.nome ?? 'Alguém', nasceu = p.filhotes.filter((f) => f.que === 'nasceu'), cresceram = p.filhotes.filter((f) => f.que === 'cresceu');
  return (
    <>
      <h2>Você sumiu por {duracao(p.tempo)}</h2>
      <ul className="fila">
        {p.escavada >= 1 && <Linha figura="sucata"><b>+{numero(p.escavada)} nas caçambas</b><small>As mineradoras cavam sozinhas, na metade do ritmo.</small></Linha>}
        {p.doCatador >= 1 && <Linha figura="sucata"><b>+{numero(p.doCatador)} dos robozinhos catadores</b><small>Um por caixa. Param depois de {CATADOR.horas} horas sem ninguém olhando.</small></Linha>}
        {p.aluguel >= 1 && <Linha figura="gude"><b>+{numero(p.aluguel)} nas portas</b><small>O imposto chega igual com o jogo fechado, até encher a porta.</small></Linha>}
        {cartas > 0 && <Linha figura="envelope"><b>{cartas === 1 ? 'Chegou uma carta' : `Chegaram ${cartas} cartas`}</b><small>{cartas === 1 ? 'A culpa é do vizinho, diz ela.' : 'Todas dizem que a culpa é do vizinho.'}</small></Linha>}
        {greve.length > 0 && <Linha figura="greve"><b>{juntas(greve)} em greve</b><small>{greve.length > 1 ? 'Não pagam' : 'Não paga'} nada até você resolver a carta ou baixar o imposto.</small></Linha>}
        {p.roubo && <Linha figura="aviso"><b>A Snow passou por aqui</b><small>{p.roubo.que === 'morador' ? 'Levou um morador pela roupa. Ele volta sozinho, enlameado.' : p.roubo.que === 'sucata' ? `Levou ${numero(p.roubo.quanto)} de sucata.` : `Levou ${numero(p.roubo.quanto)} bolinhas de uma porta.`} Com escudo, ela foge.</small></Linha>}
        {p.chegaram.length > 0 && <Linha figura="maos"><b>{p.chegaram.length === 1 ? 'Alguém espera' : `${p.chegaram.length} esperam`} na porta da oficina</b><small>Em pedaços. Conserte, e escolha a casa.</small></Linha>}
        {nasceu.length > 0 && <Linha figura="filhote"><b>Chegou filhote para {juntas(nasceu.map((f) => nome(f.quem)))}</b><small>Veio pelo correio, numa caixinha com furos.</small></Linha>}
        {cresceram.length > 0 && <Linha figura="filhote"><b>{cresceram.length === 1 ? 'Um filhote cresceu' : `${cresceram.length} filhotes cresceram`}</b><small>Toque na casa com a malinha e escolha o futuro dele.</small></Linha>}
        {p.subiram.length > 0 && <Linha figura="classe"><b>{juntas(p.subiram.map(nome))} de classe nova</b><small>Paga mais, e pode morar em casa melhor.</small></Linha>}
        {ainda.length > 0 && <Linha figura="aviso"><b>{ainda.length === 1 ? `${COMODOS[ainda[0].comodo].quebrado}` : `${ainda.length} cômodos quebrados`}</b><small>Conserta com um toque, dentro da casa. Custa só sucata.</small></Linha>}
        {mec > 0 && <Linha figura="martelo"><b>{mec === 1 ? 'Um remendo novo' : `${mec} remendos novos`}</b><small>O mecânico passou por lá. Dá para ver pela cor.</small></Linha>}
        {p.punhados > 0 && <Linha figura="pa"><b>{p.punhados === 1 ? 'Um punhado' : `${p.punhados} punhados`} no monte</b><small>Presente do Trambolho.</small></Linha>}
        {caidos.length > 0 && <Linha figura="martelo"><b>{frase.charAt(0).toUpperCase() + frase.slice(1)} em pedaços</b><small>{caidos.length > 1 ? 'Trabalham' : 'Trabalha'} pela metade até você martelar.</small></Linha>}
        {p.parou && <Linha figura="corda"><b>O Trambolho parou</b><small>A corda acabou no caminho.</small></Linha>}
        {p.enguicou && <Linha figura="maos"><b>{p.enguicou.nome} enguiçou</b><small>Jura que não foi ele.</small></Linha>}
      </ul>
      <div className="acoes"><button className="tecla principal" onClick={() => jogo.abrirFicha(null)}>Ver a cidade</button></div>
    </>
  );
}

function Backup({ jogo }: { jogo: Jogo }) {
  const entrada = useRef<HTMLInputElement>(null), [aviso, setAviso] = useState(''), [antiga, setAntiga] = useState<string | null>(null);
  useEffect(() => { void jogo.guarda.antiga().then(setAntiga); }, [jogo]);
  return (
    <>
      <h2>Cópia de segurança</h2>
      <p>Um arquivo com todas as suas cidades. Guarde fora do jogo: se o aparelho apagar tudo, ele traz de volta.</p>
      <div className="acoes"><button className="tecla principal" onClick={() => void jogo.guardarCopia().then(setAviso)}><Figura nome="guardar" />Guardar</button><button className="tecla" onClick={() => entrada.current?.click()}><Figura nome="abrir" />Trazer</button></div>
      <input ref={entrada} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then((t) => setAviso(jogo.trazerCopia(t))); e.target.value = ''; }} />
      {antiga && <button className="elo" onClick={() => void jogo.entregar(antiga, 'toy-town-antes-da-rodada-4.json').then(setAviso)}>Baixar as cidades como eram antes desta versão</button>}
      <p className="miudo" role="status">{aviso || 'Trazer uma cópia nunca apaga o que já está aqui.'}</p>
    </>
  );
}
/** O que mudou nesta cidade na chegada da versão nova: só o que o jogador precisa saber. */
function Notas({ jogo, c }: Props) {
  const l = c.notas.filter((n) => !NOVIDADES.includes(n));
  useEffect(() => () => jogo.partida.lerNotas(), [jogo]);
  return <><h2>Nada se perdeu<small>Só mudou de lugar</small></h2><ul className="abre">{l.map((n) => <li key={n}>{n}</li>)}</ul><div className="acoes"><button className="tecla principal" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha(null); }}>Entendi</button></div></>;
}

/** O modo de teste: pula o tempo e força o que a gente quer ver. Tudo volta com um toque. */
function ModoDeTeste({ jogo }: { jogo: Jogo }) {
  const forcar = (l: readonly (readonly [string, Parameters<Jogo['forcar']>[0]])[], colunas: string) => <div className={`acoes ${colunas}`}>{l.map(([nome, q]) => <button key={q} className="tecla" onClick={() => jogo.forcar(q)}>{nome}</button>)}</div>;
  return (
    <>
      <h2>Modo de teste</h2>
      <h3>Pular o tempo, com o jogo fechado</h3>
      <div className="acoes quatro">{([['1 h', HORA], ['1 dia', DIA], ['3 dias', 3 * DIA], ['10 dias', 10 * DIA]] as const).map(([nome, t]) => <button key={nome} className="tecla" onClick={() => jogo.faltar(t)}>{nome}</button>)}</div>
      <h3>Humor de todo mundo</h3>
      {forcar([['Festa', 'festa'], ['Normal', 'normal'], ['Bravo', 'quebra'], ['Greve', 'greve']], 'quatro')}
      <h3>Fazer acontecer agora</h3>
      {forcar([['Cena', 'cena'], ['Quebrar', 'quebrar'], ['Filhote', 'filhote']], 'tres')}
      {forcar([['Festa dos 4', 'festa4'], ['Todos amigos', 'amigos'], ['Todos brigados', 'brigados']], 'tres')}
      {forcar([['Pets', 'pet'], ['Subir classe', 'classe'], ['Ficar rico', 'rica']], 'tres')}
      <h3>Snow, escudo e prefeitura</h3>
      <div className="acoes tres"><button className="tecla" onClick={() => jogo.chamarSnow()}>Snow</button><button className="tecla" onClick={() => jogo.forcar('escudo')}>Escudo</button><button className="tecla" onClick={() => jogo.forcar('semEscudo')}>Sem escudo</button></div>
      {forcar([['Subir a prefeitura', 'nivel']], 'uma')}
      {jogo.faltou && <div className="acoes"><button className="tecla principal" onClick={() => { jogo.desfazerFalta(); jogo.abrirFicha(null); }}>Desfazer os testes</button></div>}
      <p className="miudo">Desfazer devolve a cidade como estava antes do primeiro teste.</p>
    </>
  );
}

function Som({ jogo }: { jogo: Jogo }) {
  const { pref } = jogo.caderno;
  return <><h2>Sons</h2><Volumes jogo={jogo} /><Chave ligada={pref.mudo} aoMudar={(mudo) => jogo.caderno.preferir({ mudo })}>Sem som</Chave>{Motor.temSessao && <Chave ligada={pref.mesmoNoSilencioso} aoMudar={(v) => jogo.caderno.preferir({ mesmoNoSilencioso: v })}>Tocar mesmo no silencioso</Chave>}</>;
}

/** O brinquedo ficou inteiro: para onde ele vai, ou quanto pagou. */
function Pronto({ jogo, servico: s, entrega: e }: { jogo: Jogo; servico: Servico; entrega: Entrega }) {
  const B = BRINQUEDOS[s.quem.tipo], c = jogo.partida.cidade, proximo = c?.oficina[0], vazia = !!c && moradias(c).some((x) => x.predio.morador === null), ir = (f: () => void) => () => { jogo.motor.tocar('clique'); f(); };
  return (
    <>
      <div className="quem"><CaraDe tipo={s.quem.tipo} /><span><h2>{s.quem.nome} está inteiro</h2><small>{B.nome}</small></span></div>
      {e.que === 'espera' && <><p className="mania">“{B.manias[s.quem.mania]}”</p><p>{podeEscolher(s.quem.tipo) ? 'Gostou daqui e quer ficar. Morador ou trabalhador: quem decide é você.' : vazia ? 'Agradeceu e pediu uma casa. Agora escolha onde ele vai morar, e ao lado de quem.' : 'Falta casa. Ele espera no banco da oficina, com a mala e um cartaz.'}</p></>}
      {e.que === 'paga' && <p>{s.origem === 'morador' ? 'Volta para casa e paga o conserto:' : 'Pagou o conserto:'} <Valor n={e.bolinhas} mais /></p>}
      {e.que === 'maquina' && <p>Agora só falta corda. Cada volta na chave vale duas horas de trabalho.</p>}
      {e.sucata > 0 && <p className="sobra">{e.sucata === 1 ? 'Sobrou uma peça' : `Sobraram ${e.sucata} peças`} na bancada: <Valor n={e.sucata} moeda="sucata" mais /></p>}
      <div className="acoes">
        {proximo && e.que !== 'maquina' && <button className="tecla" onClick={ir(() => jogo.pedirOficina(proximo.id))}>Próximo da fila</button>}
        {e.que === 'maquina' ? <button className="tecla principal" onClick={ir(() => jogo.pedirOficina('corda'))}><Figura nome="corda" />Dar corda</button>
          : e.que === 'espera' ? <button className="tecla principal" onClick={ir(() => jogo.sairDaOficina(podeEscolher(s.quem.tipo) ? { tipo: 'rumo', id: s.quem.id } : vazia ? { tipo: 'morar', id: s.quem.id, onde: null } : { tipo: 'construir', onde: null }))}>{podeEscolher(s.quem.tipo) ? 'Escolher o rumo' : vazia ? 'Escolher a casa' : 'Construir uma casa'}</button>
          : <button className="tecla principal" onClick={ir(() => jogo.sairDaOficina())}>Ver a cidade</button>}
      </div>
    </>
  );
}

function Conteudo({ jogo, f, c }: { jogo: Jogo; f: Ficha; c: Cidade | null }) {
  if (f.tipo === 'batizar') return <Batizar jogo={jogo} />;
  if (f.tipo === 'tutorial') return <Tutorial jogo={jogo} passo={f.passo} />;
  if (f.tipo === 'cidades') return <MinhasCidades jogo={jogo} />;
  if (f.tipo === 'backup') return <Backup jogo={jogo} />;
  if (f.tipo === 'ausencia') return <ModoDeTeste jogo={jogo} />;
  if (f.tipo === 'som') return <Som jogo={jogo} />;
  if (f.tipo === 'volta') return <Volta jogo={jogo} p={f.passagem} />;
  if (f.tipo === 'pronto') return <Pronto jogo={jogo} servico={f.servico} entrega={f.entrega} />;
  if (!c) return null;
  if (f.tipo === 'construir') return <Construir jogo={jogo} c={c} onde={f.onde} />;
  if (f.tipo === 'predio') return <DoPredio jogo={jogo} c={c} onde={f.onde} />;
  if (f.tipo === 'caixa') return <DaCaixa jogo={jogo} c={c} area={f.area} />;
  if (f.tipo === 'vender') return <Vender jogo={jogo} c={c} onde={f.onde} />;
  if (f.tipo === 'recursos') return <Recursos jogo={jogo} c={c} />;
  if (f.tipo === 'mandar') return <Mandar jogo={jogo} c={c} area={f.area} />;
  if (f.tipo === 'soldado') return <DoSoldado jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'cidadeInteira') return <CidadeInteira jogo={jogo} c={c} />;
  if (f.tipo === 'prefeitura') return <DaPrefeitura jogo={jogo} c={c} />;
  if (f.tipo === 'eleicao') return <Eleicao jogo={jogo} c={c} />;
  if (f.tipo === 'embora') return <Embora jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'relacoes') return <Relacoes jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'mediacao') return <Mediacao key={`${f.de}-${f.em}`} jogo={jogo} c={c} de={f.de} em={f.em} />;
  if (f.tipo === 'vizinho') return <DoVizinho jogo={jogo} c={c} id={f.id} com={f.com} />;
  if (f.tipo === 'pet') return <DoPet jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'pets') return <OsPets jogo={jogo} c={c} area={f.area} />;
  if (f.tipo === 'filhote') return <DoFilhote jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'quarteto') return <Quarteto jogo={jogo} c={c} area={f.area} />;
  if (f.tipo === 'notas') return <Notas jogo={jogo} c={c} />;
  if (f.tipo === 'cofre') return <Cofre jogo={jogo} c={c} />;
  if (f.tipo === 'oficina' || f.tipo === 'fabrica') return <Oficina jogo={jogo} c={c} brinquedo={f.tipo === 'fabrica' ? f.brinquedo : undefined} key={f.tipo === 'fabrica' ? f.brinquedo : ''} />;
  if (f.tipo === 'rumo') return <Rumo jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'morar') return <Morar jogo={jogo} c={c} id={f.id} onde={f.onde} />;
  if (f.tipo === 'cartas') return <Cartas jogo={jogo} c={c} />;
  if (f.tipo === 'carta') return <DaCarta jogo={jogo} c={c} id={f.id} />;
  if (f.tipo === 'missoes') return <Missoes jogo={jogo} c={c} />;
  if (f.tipo === 'utensilios') return <Utensilios jogo={jogo} onde={f.onde} vaga={f.vaga} />;
  if (f.tipo === 'maquina') return <DaMaquina jogo={jogo} c={c} />;
  return null;
}

/** A moldura de todas elas. Avisa a câmera de quanto espaço ocupa, para o assunto continuar à vista. */
export function PapelAberto({ jogo }: { jogo: Jogo }) {
  const f = jogo.estado.ficha, ref = useRef<HTMLDivElement>(null), tipo = f?.tipo, presa = tipo === 'batizar', semFechar = presa || tipo === 'pronto' || tipo === 'tutorial' || (tipo === 'eleicao' && !jogo.partida.cidade?.prefeito);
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
      {!semFechar && <button className="tecla redonda fecha" aria-label="Fechar" onClick={() => { jogo.motor.tocar('clique'); if (tipo === 'soldado' || tipo === 'mandar') jogo.voltarAoQuartel(); else jogo.abrirFicha(null); }}><Figura nome="fechar" tam={20} /></button>}
    </div>
  );
}
