// O que fica por cima da cidade: contador, meta, recados, dicas e os dois botões de baixo.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import { filaCheia, rendaPorHora, semComeco, type Cidade, type Passo } from '../regras/cidade';
import { PREFEITURA } from '../regras/precos';
import { Figura, numero } from './Figura';

const META = PREFEITURA[1].preco;

/** O contador pula quando chega bolinha, e diz à cena para onde elas voam. */
export function Contador({ jogo, c }: { jogo: Jogo; c: Cidade }) {
  const n = jogo.bolinhas, ref = useRef<HTMLElement>(null), antes = useRef(n), renda = rendaPorHora(c);
  useLayoutEffect(() => {
    const medir = () => { const r = ref.current?.getBoundingClientRect(); if (r) jogo.mundo.contador = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    medir(); addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [jogo]);
  useEffect(() => {
    const el = ref.current, subiu = n > antes.current;
    antes.current = n;
    if (el && subiu) el.animate([{ transform: 'none' }, { transform: 'scale(1.32,.78)' }, { transform: 'scale(.92,1.12)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }, [n]);
  return (
    <div className="contador" aria-label={`${numero(n)} bolinhas de gude, ${numero(renda)} por hora`}>
      <i ref={ref}><Figura nome="gude" tam={34} /></i><b>{numero(n)}</b><small>{renda ? `+${numero(renda)} por hora` : 'sem aluguel'}</small>
    </div>
  );
}

export function TopoDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade, clique = () => jogo.motor.tocar('clique');
  if (!c) return <span />;
  const n = jogo.bolinhas, u = Math.min(1, n / META);
  return (
    <>
      <Contador jogo={jogo} c={c} />
      <button className="meta" aria-label={`Meta: abrir a varanda, ${numero(n)} de ${numero(META)} bolinhas`} onClick={() => { clique(); jogo.abrirFicha({ tipo: 'portao' }); }}>
        <span><Figura nome="portao" tam={20} />Varanda</span><i><u style={{ width: `${Math.max(3, u * 100)}%` }} /><small>{n >= META ? 'já dá!' : `faltam ${numero(META - n)}`}</small></i>
      </button>
      <button className="tecla redonda" aria-label="Menu" onClick={() => { clique(); jogo.abrirFicha(jogo.estado.ficha?.tipo === 'menu' ? null : { tipo: 'menu' }); }}><Figura nome="menu" tam={24} /></button>
    </>
  );
}

/** Frase curta que cai do topo e vai embora sozinha. */
export function Recado({ jogo }: { jogo: Jogo }) {
  const r = jogo.estado.recado, [visto, setVisto] = useState(0);
  useEffect(() => { if (!r) return; const t = setTimeout(() => setVisto(r.id), 1700 + r.texto.length * 45); return () => clearTimeout(t); }, [r]);
  return r && r.id !== visto ? <p key={r.id} className="recado" role="status">{r.figura && <Figura nome={r.figura} tam={24} />}{r.texto}</p> : null;
}

/** O que o jogador ainda não sabe. Depois que ele faz uma vez, basta a seta na cena. */
const ENSINA: Partial<Record<Passo, [frase: string, falta: (c: Cidade) => boolean]>> = {
  cavar: ['Toque no monte de sucata. Tem gente aí embaixo.', (c) => c.monte.cavados < 2],
  consertar: ['Alguém quebrado na fila. Toque nele.', (c) => c.consertos < 1],
  construir: ['Ele quer morar aqui. Toque num lote vago.', (c) => !c.areas.caixa!.some((x) => x)],
  recolher: ['O aluguel fica na porta. Toque na casa.', (c) => !c.marcos.includes('recolheu')],
  corda: ['O Trambolho busca sucata, se tiver corda. Toque nele.', (c) => !c.marcos.includes('corda')],
};
export function BaseDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade, passo = jogo.passo, [frase, falta] = (passo && ENSINA[passo]) || ['', () => false];
  // o tutorial vem antes dos botões
  if (!c || semComeco(c)) return null;
  const fila = c.oficina.length, espera = c.esperando.length, vagos = c.areas.caixa!.filter((x) => !x).length, abrir = (f: () => void) => () => { jogo.motor.tocar('clique'); f(); };
  return (
    <>
      {falta(c) && <p className="balao">{frase}</p>}
      <div className="duas">
        <button className="tecla larga" onClick={abrir(() => jogo.abrirFicha({ tipo: 'oficina' }))}><Figura nome="chave" />Oficina{fila > 0 && <em className={filaCheia(c) ? 'cheia' : ''}>{fila}</em>}</button>
        <button className="tecla larga" disabled={!vagos} onClick={abrir(() => jogo.abrirFicha({ tipo: 'construir', lote: null }))}><Figura nome="casa" />{vagos ? 'Construir' : 'Lotado'}{espera > 0 && vagos > 0 && <em>{espera}</em>}</button>
      </div>
    </>
  );
}
