// A interface: tela de entrada, barra de baixo com moradores e lugares, botões das animações e painéis.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Anim, Tela } from '../cena/mundo';
import type { Aba, Estado, Jogo, Morador } from '../jogo';
import { Motor } from '../som/motor';
import { IconeBolinhas, IconeCenas, IconeOficina, IconePalhaco, IconeRobo, IconeSons, IconeUrso, IconeVolume } from './icones';
import { MesaDeSons } from './MesaDeSons';
import { Chave, Fps, PainelDeDesempenho, PainelDeSom, Placar } from './Paineis';

const ABAS: [Aba, string, () => React.JSX.Element][] = [
  ['bolinhas', 'Bolinhas', IconeBolinhas], ['palhaco', 'Palhaço', IconePalhaco], ['robo', 'Robô', IconeRobo], ['urso', 'Urso', IconeUrso],
  ['cenas', 'Cenas', IconeCenas], ['oficina', 'Oficina', IconeOficina], ['sons', 'Sons', IconeSons],
];
interface Ato { nome: string; faz: (j: Jogo) => void; sim: (e: Estado, j: Jogo) => boolean }
const ato = (tela: Tela, anim: Anim, nome: string): Ato => ({ nome, faz: (j) => j.atuar(tela, anim), sim: (e) => e.tela === tela && e.anim === anim });
const cena = (tela: Tela, nome: string): Ato => ({ nome, faz: (j) => j.atuar(tela), sim: (e) => e.tela === tela });
const BRONCA: Ato = { nome: 'Dar bronca', faz: (j) => j.darBronca(), sim: (_, j) => j.ehBronca() };
const deTodos = (t: Tela): Ato[] => [ato(t, 'andando', 'Andar'), ato(t, 'trabalhando', 'Trabalhar'), ato(t, 'reclamando', 'Reclamar'), ato(t, 'piada', 'A piada'), BRONCA];
const ATOS: Record<Exclude<Aba, 'sons'>, Ato[]> = {
  bolinhas: [
    { nome: 'Correr', faz: (j) => j.atuar('bolinhas', j.estado.anim === 'correr' ? 'parado' : 'correr'), sim: (e) => e.anim === 'correr' },
    ato('bolinhas', 'latir', 'Latir'), ato('bolinhas', 'coco', 'Cocô'), ato('bolinhas', 'petisco', 'Petisco'), ato('bolinhas', 'roubo', 'Roubar'), BRONCA,
  ],
  palhaco: deTodos('palhaco'), robo: deTodos('robo'), urso: deTodos('urso'),
  cenas: [cena('juntos', 'O susto'), cena('caixa', 'A caixa'), cena('multidao', '40 bonecos'), cena('adivinha', 'Quem falou?')],
  oficina: [ato('consertos', 'encaixar', 'Encaixar'), ato('consertos', 'parafusar', 'Parafusar'), ato('consertos', 'costurar', 'Costurar'), ato('consertos', 'corda', 'Dar corda')],
};
const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ehIPhone = () => /iPhone|iPad/.test(navigator.userAgent);

/** Avisa a câmera de quanto espaço os botões ocupam. */
function useMargem(jogo: Jogo, qual: 'topo' | 'base', depende: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => { jogo.mundo.palco.margem[qual] = el.offsetHeight; };
    const o = new ResizeObserver(medir);
    o.observe(el); medir();
    return () => o.disconnect();
  }, [jogo, qual, depende]);
  return ref;
}

function Entrada({ jogo }: { jogo: Jogo }) {
  const { fase } = jogo.estado, { pref } = jogo.caderno, pe = useMargem(jogo, 'base', fase);
  useLayoutEffect(() => {
    const l = document.getElementById('letreiro'), medir = () => { jogo.mundo.palco.margem.topo = l ? l.getBoundingClientRect().bottom : 0; };
    medir();
    addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [jogo]);
  return (
    <div className="entrada" ref={pe}>
      <button className="tecla enorme" disabled={fase === 'carregando'} onClick={() => jogo.entrar()}>{fase === 'carregando' ? 'Montando…' : 'Entrar'}</button>
      {Motor.temSessao
        ? <div className="cartao"><Chave ligada={pref.mesmoNoSilencioso} aoMudar={(v) => jogo.caderno.preferir({ mesmoNoSilencioso: v })}>Tocar som mesmo com o iPhone no silencioso</Chave></div>
        : <p className="nota">Aumente o som: metade da graça está nele.</p>}
      {!__ARTEFATO__ && ehIPhone() && !instalado() && <p className="nota">Para instalar: Compartilhar, depois “Adicionar à Tela de Início”.</p>}
    </div>
  );
}

function Atos({ jogo }: { jogo: Jogo }) {
  const e = jogo.estado;
  if (e.aba === 'sons') return null;
  return (
    <div className="atos">
      {ATOS[e.aba].map((a) => {
        const sim = a.sim(e, jogo), para = sim && a.nome === 'Correr';
        return <button key={a.nome} className="tecla ato" aria-pressed={sim} onClick={() => a.faz(jogo)}>{sim && e.duracao > 0 && e.anim !== 'parado' && <i key={e.vez} style={{ animationDuration: `${e.duracao}s` }} />}<span>{para ? 'Parar' : a.nome}</span></button>;
      })}
    </div>
  );
}

const NOMES: Record<Morador, string> = { bolinhas: 'a Bolinhas', palhaco: 'o palhaço', robo: 'o robô', urso: 'o urso' };
/** Quatro caras e uma voz: quem está dentro da caixa? */
function Palpite({ jogo }: { jogo: Jogo }) {
  const c = jogo.adivinha, { anim } = jogo.estado, [certas, total] = c.total;
  return (
    <div className="palpite">
      <p role="status">{anim === 'acertou' ? `Isso, era ${NOMES[c.quem]}!` : anim === 'errou' ? `Era ${NOMES[c.quem]}. E não gostou.` : 'De quem é essa voz?'}{total > 0 && <small>{certas} de {total}</small>}</p>
      <div>
        {(['bolinhas', 'palhaco', 'robo', 'urso'] as const).map((q) => {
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

export function App({ jogo }: { jogo: Jogo }) {
  const e = useSyncExternalStore(jogo.ouvir, () => jogo.estado);
  const [painel, setPainel] = useState<'som' | 'fps' | null>(null);
  const jogando = e.fase === 'jogo', topo = useMargem(jogo, 'topo', jogando), base = useMargem(jogo, 'base', jogando);
  useEffect(() => { document.body.classList.toggle('jogando', jogando); }, [jogando]);
  useEffect(() => {
    if (!jogando) return;
    const palco = document.querySelector('.cena'), fecha = () => setPainel(null);
    palco?.addEventListener('pointerdown', fecha);
    return () => palco?.removeEventListener('pointerdown', fecha);
  }, [jogando]);
  if (!jogando) return <Entrada jogo={jogo} />;
  const alternar = (p: 'som' | 'fps') => setPainel((x) => (x === p ? null : p)), clique = () => jogo.motor.tocar('clique'), abrirFps = () => { clique(); alternar('fps'); };
  return (
    <>
      <div className="topo" ref={topo}>
        {e.tela === 'multidao' ? <Placar jogo={jogo} aberto={painel === 'fps'} aoTocar={abrirFps} /> : <Fps jogo={jogo} aberto={painel === 'fps'} aoTocar={abrirFps} />}
        <button className="tecla redonda" aria-expanded={painel === 'som'} aria-label="Volumes" onClick={() => { clique(); alternar('som'); }}><IconeVolume mudo={jogo.caderno.pref.mudo} /></button>
      </div>
      {painel === 'fps' && <PainelDeDesempenho jogo={jogo} />}
      {painel === 'som' && <PainelDeSom jogo={jogo} />}
      <div className={e.aba === 'sons' ? 'base aberta' : 'base'} ref={base}>
        <Dica jogo={jogo} />
        {e.tela === 'adivinha' && e.aba === 'cenas' && <Palpite jogo={jogo} />}
        {e.aba === 'sons' ? <MesaDeSons jogo={jogo} /> : <Atos jogo={jogo} />}
        <nav aria-label="Moradores e lugares">
          {ABAS.map(([a, nome, Icone]) => <button key={a} aria-current={e.aba === a ? 'page' : undefined} onClick={() => { clique(); setPainel(null); jogo.abrirAba(a); }}><Icone /><span>{nome}</span></button>)}
        </nav>
      </div>
    </>
  );
}
