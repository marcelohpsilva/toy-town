// O que fica por cima da cidade: os dois contadores, a meta, recados, dicas e os dois botões de baixo.
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { abasAbertas, lotesLivres, predios, semComeco, terraDeSucata, type Cidade } from '../regras/cidade';
import { meta, sugestao, type Meta, type Passo } from '../regras/guia';
import { podeAbrirAba } from '../regras/obras';
import { filaCheia } from '../regras/oficina';
import { ABAS, type Moeda } from '../regras/precos';
import { FIGURA_DA_MOEDA, Figura, numero, quantia } from './Figura';

/** Uma linha do contador. Pula quando chega alguma coisa, e diz à cena para onde ela voa. */
function Linha({ jogo, moeda, n }: { jogo: Jogo; moeda: Moeda; n: number }) {
  const ref = useRef<HTMLElement>(null), antes = useRef(n);
  useLayoutEffect(() => {
    const medir = () => { const r = ref.current?.getBoundingClientRect(); if (r) Object.assign(jogo.mundo.contadores[moeda], { x: r.left + r.width / 2, y: r.top + r.height / 2 }); };
    medir(); addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [jogo, moeda]);
  useEffect(() => {
    const el = ref.current, subiu = n > antes.current;
    antes.current = n;
    if (el && subiu) el.animate([{ transform: 'none' }, { transform: 'scale(1.36,.76)' }, { transform: 'scale(.9,1.14)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }, [n]);
  return <span><i ref={ref}><Figura nome={FIGURA_DA_MOEDA[moeda]} tam={21} /></i><b>{numero(n)}</b></span>;
}
/** Sucata em cima, bolinhas embaixo. O toque conta de onde vem cada uma. */
export function Contador({ jogo }: { jogo: Jogo }) {
  const { sucata, bolinhas } = jogo;
  return (
    <button className="contador" aria-label={`${quantia(sucata, 'sucata')} e ${quantia(bolinhas, 'bolinhas')} de gude`} onClick={() => { jogo.motor.tocar('clique'); if (jogo.estado.lugar === 'cidade') jogo.abrirFicha(jogo.estado.ficha?.tipo === 'cofre' ? null : { tipo: 'cofre' }); }}>
      <Linha jogo={jogo} moeda="sucata" n={sucata} /><Linha jogo={jogo} moeda="bolinhas" n={bolinhas} />
    </button>
  );
}

const ALVO: Record<Meta['que'], NomeDaFigura> = { caixa: 'caixa', aba: 'parede', prefeitura: 'portao' };
const nomeDaMeta = (m: Meta, c: Cidade): string => (m.que === 'caixa' ? 'Encha a caixa' : m.que === 'aba' ? (abasAbertas(c) ? 'Outra parede' : 'Abra uma parede') : m.abre === 'varanda' ? 'Abra a varanda' : `Prefeitura ${c.prefeitura + 1}`);
/** Toca na meta e vai direto para onde ela se resolve. */
function irParaMeta(jogo: Jogo, m: Meta): void {
  if (m.que === 'aba' && m.abre) jogo.abrirFicha({ tipo: 'aba', area: m.abre });
  else jogo.abrirFicha(m.que === 'caixa' ? { tipo: 'construir', onde: null } : { tipo: 'portao' });
}
function BarraDaMeta({ jogo, c }: { jogo: Jogo; c: Cidade }) {
  // o que ainda voa não conta: a barra e o contador andam juntos
  const m = meta(c), tem = m.moeda === 'lotes' ? m.tem : jogo[m.moeda], falta = Math.max(0, m.preco - tem), u = Math.min(1, tem / Math.max(1, m.preco));
  const texto = m.moeda === 'lotes' ? `${m.tem} de ${m.preco} lotes` : falta ? `faltam ${numero(falta)}` : m.pronta ? 'já dá!' : 'em obras';
  return (
    <button className={!falta && m.pronta ? 'meta pronta' : 'meta'} aria-label={`Meta: ${nomeDaMeta(m, c)}, ${texto}`} onClick={() => { jogo.motor.tocar('clique'); irParaMeta(jogo, m); }}>
      <span><Figura nome={ALVO[m.que]} tam={20} />{nomeDaMeta(m, c)}</span><i><u style={{ width: `${Math.max(3, u * 100)}%` }} /><small>{texto}{m.moeda !== 'lotes' && falta > 0 && <Figura nome={FIGURA_DA_MOEDA[m.moeda]} tam={14} />}</small></i>
    </button>
  );
}

export function TopoDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.cidadeNaTela;
  if (!c) return <span />;
  return (
    <>
      <Contador jogo={jogo} />
      <BarraDaMeta jogo={jogo} c={c} />
      <button className="tecla redonda" aria-label="Menu" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha(jogo.estado.ficha?.tipo === 'menu' ? null : { tipo: 'menu' }); }}><Figura nome="menu" tam={24} /></button>
    </>
  );
}

/** Frase curta que cai do topo. */
export const Recado = ({ jogo }: { jogo: Jogo }) => { const r = jogo.estado.recado; return r && <p key={r.id} className="recado" role="status">{r.figura && <Figura nome={r.figura} tam={24} />}{r.texto}</p>; };

/** O que o jogador ainda não sabe. Depois que ele faz uma vez, basta a seta na cena. */
const nunca = (m: string) => (c: Cidade) => !c.marcos.includes(m);
const ENSINA: Partial<Record<Passo, [frase: (c: Cidade) => string, falta: (c: Cidade) => boolean]>> = {
  catar: [() => 'Toque nos montes de sucata da grama.', nunca('catou')],
  construir: [(c) => (c.esperando.length ? `${c.esperando[0].nome} quer morar aqui. Construa um barraco.` : predios(c).length ? 'Que tal uma mineradora agora? Ela cava sozinha.' : 'Já dá para um barraco. Toque num lote vago.'), (c) => predios(c).length < 1 || (sugestao(c) === 'mineradora' && predios(c).length === 1)],
  cavar: [() => 'Toque no monte grande. Tem gente aí embaixo.', (c) => c.monte.cavados < 2],
  consertar: [() => 'Alguém quebrado na fila. Toque nele.', (c) => c.consertos < 1],
  recolher: [() => 'O aluguel fica na porta. Toque nas bolinhas.', nunca('recolheu')],
  esvaziar: [() => 'A mineradora juntou sucata. Toque nela.', nunca('esvaziou')],
  aba: [() => 'A caixa encheu. Toque numa parede para ganhar terreno.', (c) => !abasAbertas(c)],
  prefeitura: [() => 'Já dá para abrir a varanda. Toque no portão.', (c) => c.prefeitura === 1],
  corda: [() => 'O Trambolho busca sucata, se tiver corda. Toque nele.', nunca('corda')],
  remendar: [() => 'Quebrou. Toque nele até endireitar.', nunca('remendou')],
  reformar: [() => 'Com 60 bolinhas, um barraco vira casa. Toque nele.', (c) => !predios(c).some((x) => x.predio.tipo === 'casa')],
  melhorar: [() => 'Dá para melhorar uma construção. Toque nela.', (c) => !predios(c).some((x) => x.predio.nivel > 1)],
};
export function BaseDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade, passo = jogo.passo, ensina = passo && ENSINA[passo];
  // o tutorial vem antes dos botões
  if (!c || semComeco(c)) return null;
  const fila = c.oficina.length, espera = c.esperando.length, livres = lotesLivres(c), aba = ABAS.find((a) => podeAbrirAba(c, a)), abrir = (f: () => void) => () => { jogo.motor.tocar('clique'); f(); };
  // sem lote de sucata livre, o caminho é abrir terreno
  const cresce = !livres.some((x) => terraDeSucata(x.area)) && aba;
  return (
    <>
      {ensina && ensina[1](c) && !jogo.estado.recado && <p className="balao">{ensina[0](c)}</p>}
      <div className="duas">
        <button className="tecla larga" onClick={abrir(() => jogo.abrirFicha({ tipo: 'oficina' }))}><Figura nome="chave" />Oficina{fila > 0 && <em className={filaCheia(c) ? 'cheia' : ''}>{fila}</em>}</button>
        {cresce && !livres.length ? <button className="tecla larga" onClick={abrir(() => jogo.abrirFicha({ tipo: 'aba', area: cresce }))}><Figura nome="parede" />Expandir</button>
          : livres.length ? <button className="tecla larga" onClick={abrir(() => jogo.abrirFicha({ tipo: 'construir', onde: null }))}><Figura nome="barraco" />Construir{espera > 0 && <em>{espera}</em>}</button>
          : c.prefeitura === 1 ? <button className="tecla larga" onClick={abrir(() => jogo.abrirFicha({ tipo: 'portao' }))}><Figura nome="portao" />Expandir</button>
          : <button className="tecla larga" disabled><Figura nome="casa" />Lotado</button>}
      </div>
    </>
  );
}
