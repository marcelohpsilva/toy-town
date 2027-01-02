// A interface: tela de entrada, cidade, oficina e bastidores, onde ficam as cenas de teste.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Pintar } from '../cena/cenas/consertos/pintar';
import type { Anim, Tela } from '../cena/mundo';
import type { Aba, Estado, Jogo, Morador } from '../jogo';
import { semComeco } from '../regras/cidade';
import { Motor } from '../som/motor';
import { BaseDaCasa, CofreDaCasa, TopoDaCasa } from './Casa';
import { Avisos, BaseDaCidade, FaixaDaCaixa, Pausa, TopoDaCidade } from './Cidade';
import { PapelAberto } from './Fichas';
import { Figura } from './Figura';
import { IconeSnow, IconeCenas, IconeOficina, IconePalhaco, IconeRobo, IconeSons, IconeUrso, IconeVolume } from './icones';
import { MesaDeSons } from './MesaDeSons';
import { BaseDaOficina, Potes, TopoDaOficina } from './Oficina';
import { Chave, Fps, PainelDeDesempenho, PainelDeSom, Placar } from './Paineis';

const ABAS: [Aba, string, () => React.JSX.Element][] = [
  ['snow', 'Snow', IconeSnow], ['palhaco', 'Palhaço', IconePalhaco], ['robo', 'Robô', IconeRobo], ['urso', 'Urso', IconeUrso],
  ['cenas', 'Cenas', IconeCenas], ['oficina', 'Oficina', IconeOficina], ['sons', 'Sons', IconeSons],
];
interface Ato { nome: string; faz: (j: Jogo) => void; sim: (e: Estado, j: Jogo) => boolean }
const ato = (tela: Tela, anim: Anim, nome: string): Ato => ({ nome, faz: (j) => j.atuar(tela, anim), sim: (e) => e.tela === tela && e.anim === anim });
const cena = (tela: Tela, nome: string): Ato => ({ nome, faz: (j) => j.atuar(tela), sim: (e) => e.tela === tela });
const BRONCA: Ato = { nome: 'Dar bronca', faz: (j) => j.darBronca(), sim: (_, j) => j.ehBronca() };
const deTodos = (t: Tela): Ato[] => [ato(t, 'andando', 'Andar'), ato(t, 'trabalhando', 'Trabalhar'), ato(t, 'reclamando', 'Reclamar'), ato(t, 'piada', 'A piada'), BRONCA];
const ATOS: Record<Exclude<Aba, 'sons'>, Ato[]> = {
  snow: [
    { nome: 'Correr', faz: (j) => j.atuar('snow', j.estado.anim === 'correr' ? 'parado' : 'correr'), sim: (e) => e.anim === 'correr' },
    ato('snow', 'latir', 'Latir'), ato('snow', 'coco', 'Cocô'), ato('snow', 'petisco', 'Petisco'), ato('snow', 'roubo', 'Roubar'), BRONCA,
  ],
  palhaco: deTodos('palhaco'), robo: deTodos('robo'), urso: deTodos('urso'),
  cenas: [cena('juntos', 'O susto'), cena('caixa', 'A caixa'), cena('multidao', '40 bonecos'), cena('adivinha', 'Quem falou?')],
  oficina: ([['limpar', 'Banho'], ['encaixar', 'Encaixar'], ['martelar', 'Martelar'], ['costurar', 'Costurar'], ['parafusar', 'Parafusar'], ['corda', 'Dar corda'], ['pintar', 'Pintar'], ['chave', 'Trambolho']] as const).map(([a, nome]) => ato('consertos', a, nome)),
};
const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ehIPhone = () => /iPhone|iPad/.test(navigator.userAgent);

/** Avisa a câmera de quanto espaço os botões ocupam. Com o aparelho deitado, `canto` não toma altura nenhuma, e `lado` toma a esquerda da tela em vez da base. */
function useMargem(jogo: Jogo, qual: 'topo' | 'base', depende: unknown, deitadoVai: 'fica' | 'canto' | 'lado' = 'fica') {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // escondidos por um papel aberto, os botões não ocupam nada: quem manda na margem é o papel
    const deitado = matchMedia('(max-height:460px)'), { margem } = jogo.mundo.palco;
    const medir = () => {
      if (el.hidden) return;
      margem[qual] = deitadoVai !== 'fica' && deitado.matches ? 14 : el.offsetHeight;
      if (deitadoVai === 'lado' && qual === 'base') margem.esquerda = deitado.matches ? el.offsetLeft + el.offsetWidth : 0;
    };
    const o = new ResizeObserver(medir);
    o.observe(el); medir();
    return () => { o.disconnect(); if (deitadoVai === 'lado') margem.esquerda = 0; };
  }, [jogo, qual, depende, deitadoVai]);
  return ref;
}

/** No iPhone, o jogo de verdade começa depois da instalação: só assim o progresso fica guardado de vez. */
function Instalar({ jogo }: { jogo: Jogo }) {
  return (
    <div className="instalar">
      <h2>Falta um passo para jogar</h2>
      <ol>
        <li><Figura nome="partilhar" tam={26} /><span>Toque em <b>Compartilhar</b>, na barra do Safari.</span></li>
        <li><i>+</i><span>Escolha <b>Adicionar à Tela de Início</b>.</span></li>
        <li><Figura nome="casa" tam={26} /><span>Abra o Toy Town pelo ícone novo.</span></li>
      </ol>
      <p>Instalado, o iPhone guarda sua cidade de vez. No Safari ele pode apagar tudo depois de uma semana sem visita.</p>
      <button className="tecla pequena" disabled={jogo.estado.fase === 'carregando'} onClick={() => jogo.verBastidores()}>Só dar uma olhada nos bastidores</button>
    </div>
  );
}
function Entrada({ jogo }: { jogo: Jogo }) {
  const { fase } = jogo.estado, { pref } = jogo.caderno, pe = useMargem(jogo, 'base', fase);
  useLayoutEffect(() => {
    const l = document.getElementById('letreiro'), medir = () => { jogo.mundo.palco.margem.topo = l ? l.getBoundingClientRect().bottom : 0; };
    medir();
    addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [jogo]);
  if (!__ARTEFATO__ && ehIPhone() && !instalado()) return <div className="entrada" ref={pe}><Instalar jogo={jogo} /></div>;
  return (
    <div className="entrada" ref={pe}>
      <button className="tecla enorme" disabled={fase === 'carregando'} onClick={() => jogo.jogar()}>{fase === 'carregando' ? 'Montando…' : 'Jogar'}</button>
      {Motor.temSessao
        ? <div className="cartao"><Chave ligada={pref.mesmoNoSilencioso} aoMudar={(v) => jogo.caderno.preferir({ mesmoNoSilencioso: v })}>Tocar som mesmo com o iPhone no silencioso</Chave></div>
        : <p className="nota">Aumente o som: metade da graça está nele.</p>}
      <button className="porTras" disabled={fase === 'carregando'} onClick={() => jogo.verBastidores()}>Bastidores</button>
      {__ARTEFATO__ && <p className="nota">Página de testes. A cidade daqui não é a do jogo instalado.</p>}
    </div>
  );
}

function Atos({ jogo }: { jogo: Jogo }) {
  const e = jogo.estado;
  if (e.aba === 'sons') return null;
  return (
    <div className={ATOS[e.aba].length > 6 ? 'atos muitos' : 'atos'}>
      {ATOS[e.aba].map((a) => {
        const sim = a.sim(e, jogo), para = sim && a.nome === 'Correr';
        return <button key={a.nome} className="tecla ato" aria-pressed={sim} onClick={() => a.faz(jogo)}>{sim && e.duracao > 0 && e.anim !== 'parado' && <i key={e.vez} style={{ animationDuration: `${e.duracao}s` }} />}<span>{para ? 'Parar' : a.nome}</span></button>;
      })}
    </div>
  );
}

const NOMES: Record<Morador, string> = { snow: 'a Snow', palhaco: 'o palhaço', robo: 'o robô', urso: 'o urso' };
/** Quatro caras e uma voz: quem está dentro da caixa? */
function Palpite({ jogo }: { jogo: Jogo }) {
  const c = jogo.adivinha, { anim } = jogo.estado, [certas, total] = c.total;
  return (
    <div className="palpite">
      <p role="status">{anim === 'acertou' ? `Isso, era ${NOMES[c.quem]}!` : anim === 'errou' ? `Era ${NOMES[c.quem]}. E não gostou.` : 'De quem é essa voz?'}{total > 0 && <small>{certas} de {total}</small>}</p>
      <div>
        {(['snow', 'palhaco', 'robo', 'urso'] as const).map((q) => {
          const Icone = ABAS.find(([a]) => a === q)![2], sinal = anim === 'parado' ? '' : q === c.quem ? ' certo' : q === c.palpite ? ' errado' : ' fora';
          return <button key={q} className={`tecla${sinal}`} disabled={anim !== 'parado'} aria-label={NOMES[q]} onClick={() => jogo.palpitar(q)}><Icone /></button>;
        })}
      </div>
    </div>
  );
}

/** Balão com a dica da cena. Some sozinho ou no primeiro toque. */
function Dica({ jogo }: { jogo: Jogo }) {
  const { dica, vez } = jogo.estado, [vista, setVista] = useState(-1);
  useEffect(() => {
    if (!dica) return;
    const some = () => setVista(vez), t = setTimeout(some, 9000), palco = document.querySelector('.cena');
    palco?.addEventListener('pointerdown', some);
    return () => { clearTimeout(t); palco?.removeEventListener('pointerdown', some); };
  }, [dica, vez]);
  return dica && vista !== vez ? <p className="balao">{dica}</p> : null;
}

function NaCidade({ jogo }: { jogo: Jogo }) {
  const topo = useMargem(jogo, 'topo', 0), base = useMargem(jogo, 'base', 0, 'canto'), { ficha } = jogo.estado, c = jogo.partida.cidade;
  // no tutorial os contadores só chegam junto com a sucata
  const aula = ficha?.tipo === 'tutorial', conta = aula && ficha.passo > 0, guardado = !conta && (aula || (!!c && (semComeco(c) || !c.prefeito)));
  return (
    <>
      <div className={`topo cidade${guardado ? ' guardado' : conta ? ' so-contador' : ''}`} ref={topo} inert={aula || guardado}><TopoDaCidade jogo={jogo} />{!aula && <FaixaDaCaixa jogo={jogo} />}</div>
      <div className="base cidade lugar-cidade" ref={base} hidden={!!ficha}><BaseDaCidade jogo={jogo} /></div>
      {jogo.podeCentralizar && <button className="tecla pequena centralizar" onClick={() => jogo.centralizar()}><Figura nome="bussola" tam={22} />Centralizar</button>}
      <PapelAberto jogo={jogo} />
    </>
  );
}

function NaOficina({ jogo }: { jogo: Jogo }) {
  const topo = useMargem(jogo, 'topo', 0), base = useMargem(jogo, 'base', 0), { ficha } = jogo.estado;
  return (
    <>
      <div className="topo cidade oficina" ref={topo}><TopoDaOficina jogo={jogo} /></div>
      <div className="base cidade" ref={base} hidden={!!ficha}><BaseDaOficina jogo={jogo} /></div>
      <PapelAberto jogo={jogo} />
    </>
  );
}

function NaCasa({ jogo }: { jogo: Jogo }) {
  const topo = useMargem(jogo, 'topo', 0, 'lado'), base = useMargem(jogo, 'base', 0, 'lado'), { ficha } = jogo.estado;
  return (
    <>
      <div className="topo cidade casa" ref={topo}><TopoDaCasa jogo={jogo} /><CofreDaCasa jogo={jogo} /></div>
      <div className="base cidade casa" ref={base} hidden={!!ficha}><BaseDaCasa jogo={jogo} /></div>
      <PapelAberto jogo={jogo} />
    </>
  );
}

export function App({ jogo }: { jogo: Jogo }) {
  const e = useSyncExternalStore(jogo.ouvir, () => jogo.estado), jogando = e.fase === 'jogo';
  useEffect(() => { document.body.classList.toggle('jogando', jogando); }, [jogando]);
  if (!jogando) return <Entrada jogo={jogo} />;
  return (
    <>
      {e.lugar === 'bastidores' ? <Bastidores jogo={jogo} /> : e.tela === 'cidade' ? <NaCidade jogo={jogo} /> : e.tela === 'oficina' ? <NaOficina jogo={jogo} /> : e.tela === 'casa' ? <NaCasa jogo={jogo} /> : null}
      {e.lugar !== 'bastidores' && !e.cortina && <Avisos jogo={jogo} />}
      {jogo.partida.pausada && e.lugar !== 'bastidores' && !e.cortina && <Pausa jogo={jogo} />}
      <div className={e.cortina ? 'cortina fechada' : 'cortina'} aria-hidden="true"><i /><i /></div>
    </>
  );
}

/** As cenas de teste: cada boneco com suas animações, a mesa de sons e o medidor de desempenho. */
function Bastidores({ jogo }: { jogo: Jogo }) {
  const e = jogo.estado, [painel, setPainel] = useState<'som' | 'fps' | null>(null), topo = useMargem(jogo, 'topo', 0), base = useMargem(jogo, 'base', 0);
  useEffect(() => {
    const palco = document.querySelector('.cena'), fecha = () => setPainel(null);
    palco?.addEventListener('pointerdown', fecha);
    return () => palco?.removeEventListener('pointerdown', fecha);
  }, []);
  const alternar = (p: 'som' | 'fps') => setPainel((x) => (x === p ? null : p)), clique = () => jogo.motor.tocar('clique'), abrirFps = () => { clique(); alternar('fps'); };
  return (
    <>
      <div className="topo" ref={topo}>
        {e.tela === 'multidao' ? <Placar jogo={jogo} aberto={painel === 'fps'} aoTocar={abrirFps} /> : <Fps jogo={jogo} aberto={painel === 'fps'} aoTocar={abrirFps} />}
        <button className="tecla pequena" onClick={() => { clique(); jogo.irParaCidade(); }}><Figura nome="caixa" tam={24} />Jogar</button>
        <button className="tecla redonda" aria-expanded={painel === 'som'} aria-label="Volumes" onClick={() => { clique(); alternar('som'); }}><IconeVolume mudo={jogo.caderno.pref.mudo} /></button>
      </div>
      {painel === 'fps' && <PainelDeDesempenho jogo={jogo} />}
      {painel === 'som' && <PainelDeSom jogo={jogo} />}
      <div className={e.aba === 'sons' ? 'base aberta' : 'base'} ref={base}>
        <Dica jogo={jogo} />
        {e.tela === 'adivinha' && e.aba === 'cenas' && <Palpite jogo={jogo} />}
        {e.tela === 'consertos' && e.anim === 'pintar' && <Potes jogo={jogo} p={jogo.mundo.gesto('pintar') as Pintar} tipo="palhaco" />}
        {e.aba === 'sons' ? <MesaDeSons jogo={jogo} /> : <Atos jogo={jogo} />}
        <nav aria-label="Moradores e lugares">
          {ABAS.map(([a, nome, Icone]) => <button key={a} aria-current={e.aba === a ? 'page' : undefined} onClick={() => { clique(); setPainel(null); jogo.abrirAba(a); }}><Icone /><span>{nome}</span></button>)}
        </nav>
      </div>
    </>
  );
}
