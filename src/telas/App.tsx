// A interface: tela de entrada, barra de baixo com as cenas, botões das animações e painéis.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Anim } from '../cena/mundo';
import type { Aba, Jogo } from '../jogo';
import { Motor } from '../som/motor';
import { IconeBolinhas, IconeJuntos, IconePalhaco, IconeSons, IconeVolume } from './icones';
import { MesaDeSons } from './MesaDeSons';
import { Chave, Fps, PainelDeDesempenho, PainelDeSom } from './Paineis';

const ABAS: [Aba, string, () => React.JSX.Element][] = [['bolinhas', 'Bolinhas', IconeBolinhas], ['palhaco', 'Palhaço', IconePalhaco], ['juntos', 'O susto', IconeJuntos], ['sons', 'Sons', IconeSons]];
const ATOS: Record<Exclude<Aba, 'sons'>, [Anim, string][]> = {
  bolinhas: [['parado', 'Parada'], ['correr', 'Correr'], ['latir', 'Latir'], ['coco', 'Cocô'], ['petisco', 'Petisco'], ['roubo', 'Roubar']],
  palhaco: [['parado', 'Parado'], ['andando', 'Andar'], ['trabalhando', 'Trabalhar'], ['reclamando', 'Reclamar'], ['piada', 'A piada']],
  robo: [['parado', 'Parado'], ['andando', 'Andar'], ['trabalhando', 'Trabalhar'], ['reclamando', 'Reclamar'], ['piada', 'A piada']],
  urso: [['parado', 'Parado'], ['andando', 'Andar'], ['trabalhando', 'Trabalhar'], ['reclamando', 'Reclamar'], ['piada', 'A piada']],
  juntos: [['encontro', 'O susto']],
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
  const { aba, anim, vez, duracao } = jogo.estado;
  if (aba === 'sons') return null;
  return (
    <div className={ATOS[aba].length > 1 ? 'atos' : 'atos um'}>
      {ATOS[aba].map(([a, nome]) => {
        const sim = a === anim;
        return <button key={a} className="tecla ato" aria-pressed={sim} onClick={() => jogo.atuar(a)}>{sim && a !== 'parado' && <i key={vez} style={{ animationDuration: `${duracao}s` }} />}<span>{a === 'encontro' && !sim ? 'Ver de novo' : nome}</span></button>;
      })}
    </div>
  );
}

export function App({ jogo }: { jogo: Jogo }) {
  const e = useSyncExternalStore(jogo.ouvir, () => jogo.estado);
  const [painel, setPainel] = useState<'som' | 'fps' | null>(null);
  const [dica, setDica] = useState(true);
  const jogando = e.fase === 'jogo', topo = useMargem(jogo, 'topo', jogando), base = useMargem(jogo, 'base', jogando);
  useEffect(() => { document.body.classList.toggle('jogando', jogando); }, [jogando]);
  useEffect(() => {
    if (!jogando) return;
    const cena = document.querySelector('.cena'), some = () => { setDica(false); setPainel(null); }, t = setTimeout(() => setDica(false), 9000);
    cena?.addEventListener('pointerdown', some);
    return () => { clearTimeout(t); cena?.removeEventListener('pointerdown', some); };
  }, [jogando]);
  if (!jogando) return <Entrada jogo={jogo} />;
  const alternar = (p: 'som' | 'fps') => setPainel((x) => (x === p ? null : p)), clique = () => jogo.motor.tocar('clique');
  return (
    <>
      <div className="topo" ref={topo}>
        <Fps jogo={jogo} aberto={painel === 'fps'} aoTocar={() => { clique(); alternar('fps'); }} />
        <button className="tecla redonda" aria-expanded={painel === 'som'} aria-label="Volumes" onClick={() => { clique(); alternar('som'); }}><IconeVolume mudo={jogo.caderno.pref.mudo} /></button>
      </div>
      {painel === 'fps' && <PainelDeDesempenho jogo={jogo} />}
      {painel === 'som' && <PainelDeSom jogo={jogo} />}
      <div className={e.aba === 'sons' ? 'base aberta' : 'base'} ref={base}>
        {dica && e.aba !== 'sons' && <p className="balao">Toque nos bonecos. Arraste para girar.</p>}
        {e.aba === 'sons' ? <MesaDeSons jogo={jogo} /> : <Atos jogo={jogo} />}
        <nav aria-label="Cenas">
          {ABAS.map(([a, nome, Icone]) => <button key={a} aria-current={e.aba === a ? 'page' : undefined} onClick={() => { clique(); setPainel(null); jogo.abrirAba(a); }}><Icone /><span>{nome}</span></button>)}
        </nav>
      </div>
    </>
  );
}
