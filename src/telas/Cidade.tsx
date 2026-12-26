// O que fica por cima da cidade: os recursos no alto, cinco botões embaixo e mais nada. Só símbolos; segurar o dedo mostra o nome.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Ficha } from '../partida';
import { abasAbertas, lotesLivres, predios, semComeco, type Cidade } from '../regras/cidade';
import { MATERIAIS, NOME_DO_MATERIAL } from '../regras/conteudo';
import { porLer } from '../regras/correio';
import { sugestao, type Passo } from '../regras/guia';
import { podeAbrirAba } from '../regras/obras';
import { ABAS, type Moeda } from '../regras/precos';
import { Figura, numero, quantia } from './Figura';

/** Um número do contador. Pula quando chega alguma coisa. */
function Conta({ figura, n, nome }: { figura: NomeDaFigura; n: number; nome: string }) {
  const ref = useRef<HTMLElement>(null), antes = useRef(n);
  useEffect(() => {
    const el = ref.current, subiu = n > antes.current;
    antes.current = n;
    if (el && subiu) el.animate([{ transform: 'none' }, { transform: 'scale(1.36,.76)' }, { transform: 'scale(.9,1.14)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }, [n]);
  return <span aria-label={`${numero(n)} de ${nome}`}><i ref={ref}><Figura nome={figura} tam={21} /></i><b>{n < 10000 ? numero(n) : `${numero(n / 1000)}\u00a0mil`}</b></span>;
}
/** Os três tipos de sucata e as bolinhas. O toque conta de onde vem cada coisa. A cena pergunta daqui para onde voa o que o dedo pega. */
export function Contador({ jogo }: { jogo: Jogo }) {
  const lixo = useRef<HTMLSpanElement>(null), gude = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const medir = () => { for (const [moeda, el] of [['sucata', lixo.current], ['bolinhas', gude.current]] as [Moeda, HTMLElement | null][]) { const r = el?.getBoundingClientRect(); if (r) Object.assign(jogo.mundo.contadores[moeda], { x: r.left + r.width / 2, y: r.top + r.height / 2 }); } }, o = new ResizeObserver(medir);
    medir(); addEventListener('resize', medir); if (lixo.current) o.observe(lixo.current);
    return () => { removeEventListener('resize', medir); o.disconnect(); };
  }, [jogo]);
  return (
    <button className="contador" aria-label={`${quantia(jogo.sucata, 'sucata')} e ${quantia(jogo.bolinhas, 'bolinhas')} de gude. Toque para saber de onde vêm.`} onClick={() => { jogo.motor.tocar('clique'); if (jogo.estado.lugar === 'cidade') jogo.abrirFicha(jogo.estado.ficha?.tipo === 'cofre' ? null : { tipo: 'cofre' }); }}>
      <span className="grupo" ref={lixo}>{MATERIAIS.map((m) => <Conta key={m} figura={m} n={jogo.material(m)} nome={NOME_DO_MATERIAL[m]} />)}</span>
      <span className="grupo" ref={gude}><Conta figura="gude" n={jogo.bolinhas} nome="bolinhas de gude" /></span>
    </button>
  );
}
export function TopoDaCidade({ jogo }: { jogo: Jogo }) {
  if (!jogo.cidadeNaTela) return <span />;
  return <><Contador jogo={jogo} /><Simbolo jogo={jogo} nome="Como se joga" figura="duvida" canto="baixo" aoTocar={() => jogo.verTutorial()} /></>;
}

/** Um botão só de símbolo. Meio segundo de dedo mostra o nome, e aí soltar não aciona nada. */
export function Simbolo({ jogo, nome, figura, selo, aceso = false, chama = false, canto = '', aoTocar }: { jogo: Jogo; nome: string; figura: NomeDaFigura; selo?: number | string | null; aceso?: boolean; chama?: boolean; canto?: '' | 'baixo' | 'lado'; aoTocar: () => void }) {
  const [mostra, setMostra] = useState(false), espera = useRef(0), leu = useRef(false), solta = () => { clearTimeout(espera.current); if (mostra) setTimeout(() => setMostra(false), 500); };
  useEffect(() => () => clearTimeout(espera.current), []);
  return (
    <button className={`tecla simbolo${chama ? ' chama' : ''}`} aria-label={selo ? `${nome}, ${selo}` : nome} aria-pressed={aceso || undefined} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={() => { leu.current = false; clearTimeout(espera.current); espera.current = window.setTimeout(() => { leu.current = true; setMostra(true); jogo.motor.tocar('toco', { vol: 0.4 }); }, 500); }} onPointerUp={solta} onPointerLeave={solta} onPointerCancel={solta}
      onClick={() => { if (leu.current) { leu.current = false; return; } jogo.motor.tocar('clique'); aoTocar(); }}>
      <Figura nome={figura} tam={34} />{selo ? <em>{selo}</em> : null}{mostra && <span className={`nome ${canto}`}>{nome}</span>}
    </button>
  );
}

/** Frase curta que cai do topo. */
export const Recado = ({ jogo }: { jogo: Jogo }) => { const r = jogo.estado.recado; return r && <p key={r.id} className="recado" role="status">{r.figura && <Figura nome={r.figura} tam={24} />}{r.texto}</p>; };

/** O que o jogador ainda não sabe. Depois que ele faz uma vez, basta a seta na cena. */
const nunca = (m: string) => (c: Cidade) => !c.marcos.includes(m);
const ENSINA: Partial<Record<Passo, [frase: (c: Cidade) => string, falta: (c: Cidade) => boolean]>> = {
  oficina: [() => 'Comece pela oficina. Toque na mesa vazia da frente.', (c) => !c.temOficina],
  catar: [() => 'Toque nos montes de sucata da grama.', nunca('catou')],
  construir: [(c) => (predios(c).length ? 'Que tal uma mineradora agora? Ela cava sozinha.' : 'Agora um barraco. Toque num lote vago.'), (c) => predios(c).length < 1 || (sugestao(c) === 'mineradora' && predios(c).length === 1)],
  fabricar: [(c) => (c.moradores.length ? 'Dá para fabricar mais um brinquedo. Toque na oficina.' : 'Barraco sem ninguém é só papelão. Fabrique um morador na oficina.'), (c) => c.moradores.length < 3],
  terminar: [() => 'O brinquedo está quase pronto. Falta só um gesto seu.', (c) => c.moradores.length < 2],
  morar: [(c) => `${c.esperando[0]?.nome ?? 'Alguém'} espera no banco. Toque nele e escolha uma casa.`, (c) => c.moradores.length < 3],
  carta: [() => 'Tem gente brava na rua. Toque para ouvir.', nunca('leu')],
  comodo: [() => 'Um cômodo quebrou. Entre na casa e conserte com um toque.', nunca('comodo')],
  cavar: [() => 'Toque no monte grande. Tem coisa boa aí embaixo.', (c) => c.monte.cavados < 2],
  consertar: [() => 'Alguém quebrado na fila. Toque nele.', (c) => c.consertos < 1],
  recolher: [() => 'O imposto fica na porta. Toque nas bolinhas.', nunca('recolheu')],
  esvaziar: [() => 'A mineradora juntou sucata. Toque nela.', nunca('esvaziou')],
  aba: [() => 'A caixa encheu. Toque numa parede para ganhar terreno.', (c) => !abasAbertas(c)],
  prefeitura: [() => 'Já dá para abrir a varanda. Toque no portão.', (c) => c.prefeitura === 1],
  corda: [() => 'O Trambolho busca sucata, se tiver corda. Toque nele.', nunca('corda')],
  remendar: [() => 'Quebrou. Toque nele até endireitar.', nunca('remendou')],
  reformar: [() => 'Com 60 bolinhas, um barraco vira casa. Toque nele.', (c) => !predios(c).some((x) => x.predio.tipo === 'casa')],
  melhorar: [() => 'Dá para melhorar uma construção. Toque nela.', (c) => !predios(c).some((x) => x.predio.nivel > 1)],
};
/** O que o botão de construir abre: um lote, uma parede ou o portão, conforme o que falta à cidade. */
export function obraDaVez(c: Cidade): Ficha {
  if (lotesLivres(c).length) return { tipo: 'construir', onde: null };
  const aba = ABAS.find((a) => podeAbrirAba(c, a));
  return aba ? { tipo: 'aba', area: aba } : { tipo: 'portao' };
}
export function BaseDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade, passo = jogo.passo, ensina = passo && ENSINA[passo];
  // o tutorial vem antes dos botões
  if (!c || semComeco(c)) return null;
  const cartas = porLer(c), fila = c.oficina.length + c.esperando.length, abrir = (f: Ficha) => () => jogo.abrirFicha(f);
  return (
    <>
      {ensina && ensina[1](c) && !jogo.estado.recado && <p className="balao">{ensina[0](c)}</p>}
      <div className="cinco">
        <Simbolo jogo={jogo} nome="Construir" figura="barraco" chama={passo === 'construir' || passo === 'aba' || passo === 'prefeitura'} aoTocar={abrir(obraDaVez(c))} />
        <Simbolo jogo={jogo} nome="Oficina" figura="chave" selo={fila} chama={passo === 'fabricar' || passo === 'terminar' || passo === 'morar' || passo === 'oficina'} aoTocar={abrir({ tipo: 'oficina' })} />
        <Simbolo jogo={jogo} nome="Cartas" figura="envelope" selo={cartas} chama={passo === 'carta'} aoTocar={abrir({ tipo: 'cartas' })} />
        <Simbolo jogo={jogo} nome="Missões" figura="missoes" aoTocar={abrir({ tipo: 'missoes' })} />
        <Simbolo jogo={jogo} nome="Cidade" figura="cidade" aoTocar={abrir({ tipo: 'cidades' })} />
      </div>
    </>
  );
}
