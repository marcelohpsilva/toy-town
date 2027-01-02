// O que fica por cima da cidade: os recursos, o escudo e a pausa no alto, a faixa da caixa e cinco botões com nome embaixo.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import type { Ficha } from '../partida';
import { achar, caixasAbertas, lotesLivres, predios, semComeco, type Cidade } from '../regras/cidade';
import { NOME_DA_AREA } from '../regras/conteudo';
import { porResolver } from '../regras/correio';
import { quarteto } from '../regras/festas';
import { sugestao, type Passo } from '../regras/guia';
import { proximaCaixa } from '../regras/obras';
import { QUARTEL, type Moeda } from '../regras/precos';
import { escudoResta } from '../regras/quartel';
import { horaDe } from './Comum';
import { CaraDe, Figura, numero, quantia } from './Figura';

/** Números grandes encolhem, para caber no alto: 12 mil, 3,4 mi. */
const curto = (n: number): string => (n < 1e6 ? `${numero(n / 1000)}\u00a0mil` : `${(Math.floor(n / 1e5) / 10).toLocaleString('pt-BR')}\u00a0mi`);
/** Um número do contador. Pula quando chega alguma coisa. */
function Conta({ figura, n, nome }: { figura: NomeDaFigura; n: number; nome: string }) {
  const ref = useRef<HTMLElement>(null), antes = useRef(n);
  useEffect(() => {
    const el = ref.current, subiu = n > antes.current;
    antes.current = n;
    if (el && subiu) el.animate([{ transform: 'none' }, { transform: 'scale(1.36,.76)' }, { transform: 'scale(.9,1.14)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }, [n]);
  return <span aria-label={`${numero(n)} de ${nome}`}><i ref={ref}><Figura nome={figura} tam={24} /></i><b>{n < 10000 ? numero(n) : curto(n)}</b></span>;
}
/** Sucata e bolinhas, lado a lado e do mesmo tamanho. O toque conta de onde vem cada uma. A cena pergunta daqui para onde voa o que o dedo pega. */
export function Contador({ jogo }: { jogo: Jogo }) {
  const lixo = useRef<HTMLButtonElement>(null), gude = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const medir = () => { for (const [moeda, el] of [['sucata', lixo.current], ['bolinhas', gude.current]] as [Moeda, HTMLElement | null][]) { const r = el?.getBoundingClientRect(); if (r) Object.assign(jogo.mundo.contadores[moeda], { x: r.left + 20, y: r.top + r.height / 2 }); } }, o = new ResizeObserver(medir);
    medir(); addEventListener('resize', medir); for (const el of [lixo.current, gude.current]) if (el) o.observe(el);
    return () => { removeEventListener('resize', medir); o.disconnect(); };
  }, [jogo]);
  const abrir = (tipo: 'recursos' | 'cofre') => () => { jogo.motor.tocar('clique'); jogo.abrirFicha(jogo.estado.ficha?.tipo === tipo ? null : { tipo }); };
  return (
    <>
      <button className="contador" ref={lixo} aria-label={`${quantia(jogo.sucata, 'sucata')}. Toque para ver metal, pano e plástico.`} onClick={abrir('recursos')}><Conta figura="sucata" n={jogo.sucata} nome="sucata" /></button>
      <button className="contador" ref={gude} aria-label={`${quantia(jogo.bolinhas, 'bolinhas')} de gude. Toque para saber de onde vêm.`} onClick={abrir('cofre')}><Conta figura="gude" n={jogo.bolinhas} nome="bolinhas de gude" /></button>
    </>
  );
}
/** Até que horas a Snow não leva nada. Some enquanto não há quartel. */
function Escudo({ jogo, c }: { jogo: Jogo; c: Cidade }) {
  const q = achar(c, 'quartel'); if (!q) return null;
  const resta = escudoResta(c), fim = horaDe(Date.now() + resta), acaba = resta > 0 && resta <= QUARTEL.avisa;
  return (
    <button className={`contador escudo${resta ? acaba ? ' acaba' : '' : ' caiu'}`} aria-label={resta ? `Protegida até ${fim}` : 'Sem escudo. A Snow pode roubar.'} onClick={() => { jogo.motor.tocar('clique'); jogo.levar({ a: 'quartel' }); }}>
      <Figura nome={resta ? 'escudo' : 'escudoRachado'} tam={24} /><b>{resta ? fim.replace('amanhã, ', '').replace(/^.*, /, '') : 'caiu'}</b>
    </button>
  );
}
const Pausar = ({ jogo }: { jogo: Jogo }) => <button className="tecla redonda pausar" aria-label="Pausar o jogo" onClick={() => jogo.pausar(true)}><Figura nome="pausa" tam={24} /></button>;
export function TopoDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.cidadeNaTela;
  if (!c) return <span />;
  return <><Contador jogo={jogo} /><Escudo jogo={jogo} c={c} /><Pausar jogo={jogo} /></>;
}
/** O nome da caixa, as vizinhas dos lados e os quatro rostos da festa. O lugar vazio explica quem falta. */
export function FaixaDaCaixa({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade; if (!c) return null;
  const l = caixasAbertas(c), i = l.indexOf(c.aberta), q = quarteto(c, c.aberta), ir = (d: number) => l[i + d], tem = c.moradores.length > 0;
  const Seta = ({ d }: { d: -1 | 1 }) => (l.length > 1 ? <button className={d > 0 ? 'vira' : ''} disabled={!ir(d)} aria-label={d < 0 ? 'Caixa anterior' : 'Próxima caixa'} onClick={() => jogo.irParaCaixa(ir(d))}><Figura nome="voltar" tam={20} /></button> : null);
  return (
    <div className="faixa-da-caixa">
      {Seta({ d: -1 })}<button className="nome-da-caixa" aria-label={`${NOME_DA_AREA[c.aberta]}. Ver a cidade inteira`} onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'cidadeInteira' }); }}><b>{l.length > 1 ? NOME_DA_AREA[c.aberta].replace('Caixa de ', '') : NOME_DA_AREA[c.aberta]}</b>{l.length > 1 && <small>{i + 1} de {l.length}</small>}</button>{Seta({ d: 1 })}
      {tem && <button className={q.falta ? 'rostos' : 'rostos cheio'} aria-label={q.falta || 'Os quatro se dão bem. Vai ter festa!'} onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'quarteto', area: c.aberta }); }}>{[0, 1, 2, 3].map((k) => (q.quem[k] ? <CaraDe key={k} tipo={q.quem[k].tipo} /> : <span key={k} className="cara falta-um">?</span>))}</button>}
    </div>
  );
}

/** Um botão só de símbolo. Meio segundo de dedo mostra o nome, e aí soltar não aciona nada. */
export function Simbolo({ jogo, nome, figura, selo, aceso = false, chama = false, canto = '', curto, aoTocar }: { jogo: Jogo; nome: string; /** O nome que fica escrito no botão. */ curto?: string; figura: NomeDaFigura; selo?: number | string | null; aceso?: boolean; chama?: boolean; canto?: '' | 'baixo' | 'lado'; aoTocar: () => void }) {
  const [mostra, setMostra] = useState(false), espera = useRef(0), leu = useRef(false), solta = () => { clearTimeout(espera.current); if (mostra) setTimeout(() => setMostra(false), 500); };
  useEffect(() => () => clearTimeout(espera.current), []);
  return (
    <button className={`tecla simbolo${chama ? ' chama' : ''}`} aria-label={selo ? `${nome}, ${selo}` : nome} aria-pressed={aceso || undefined} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={() => { leu.current = false; clearTimeout(espera.current); espera.current = window.setTimeout(() => { leu.current = true; setMostra(true); jogo.motor.tocar('toco', { vol: 0.4 }); }, 500); }} onPointerUp={solta} onPointerLeave={solta} onPointerCancel={solta}
      onClick={() => { if (leu.current) { leu.current = false; return; } jogo.motor.tocar('clique'); aoTocar(); }}>
      <Figura nome={figura} tam={34} />{curto && <small>{curto}</small>}{selo ? <em>{selo}</em> : null}{mostra && <span className={`nome ${canto}`}>{nome}</span>}
    </button>
  );
}

/** O que cai do alto, um embaixo do outro: o prefeito, os recados e a dica da vez. */
export function Avisos({ jogo }: { jogo: Jogo }) {
  const { recado: r, prefeito: p, lugar, ficha } = jogo.estado, c = jogo.partida.cidade, passo = jogo.passo, ensina = lugar === 'cidade' && c && !semComeco(c) && !ficha && !p && !r && passo ? ENSINA[passo] : undefined;
  return (
    <div className={`avisos em-${lugar}`}>
      {p && lugar === 'cidade' && <button key={p.id} className="prefeito" onClick={() => jogo.ouvirPrefeito()}><CaraDe tipo={p.quem} /><span><small>O prefeito diz{p.de > 1 && `, ${p.vez + 1} de ${p.de}`}</small>{p.texto}</span>{p.de > 0 && <em>{p.vez + 1 < p.de ? 'Próximo' : 'Entendi'}</em>}</button>}
      {r && <p key={r.id} className="recado" role="status">{r.figura && <Figura nome={r.figura} tam={24} />}{r.texto}</p>}
      {ensina && ensina[1](c!) && <p className="balao">{ensina[0](c!)}</p>}
    </div>
  );
}

/** O que o jogador ainda não sabe. Depois que ele faz uma vez, basta a seta na cena. */
const nunca = (m: string) => (c: Cidade) => !c.marcos.includes(m);
const ENSINA: Partial<Record<Passo, [frase: (c: Cidade) => string, falta: (c: Cidade) => boolean]>> = {
  oficina: [() => 'Comece pela oficina. Toque na mesa vazia da frente.', (c) => !c.temOficina],
  catar: [() => 'Toque nos montes de sucata da grama.', nunca('catou')],
  construir: [(c) => (predios(c).length ? 'Que tal uma mineradora agora? Ela cava sozinha.' : 'Agora um barraco. Toque num lote vago.'), (c) => predios(c).length < 1 || (sugestao(c) === 'mineradora' && predios(c).length === 1)],
  receber: [() => 'Tem alguém em pedaços na porta da oficina. Toque nele e conserte.', (c) => c.moradores.length < 3],
  fabricar: [(c) => (c.moradores.length ? 'Dá para fabricar quem trabalha. Toque na oficina.' : 'Barraco sem ninguém é só papelão. Fabrique um morador na oficina.'), (c) => c.moradores.length < 3],
  terminar: [() => 'O brinquedo está quase pronto. Falta só um gesto seu.', (c) => c.moradores.length < 2],
  morar: [(c) => `${c.esperando.find((m) => !m.guardado)?.nome ?? 'Alguém'} espera no banco. Toque nele e escolha uma casa.`, (c) => c.moradores.length < 3],
  carta: [() => 'Tem gente brava na rua. Toque para ouvir.', nunca('leu')],
  comodo: [() => 'Um cômodo quebrou. Entre na casa e conserte com um toque.', nunca('comodo')],
  cavar: [() => 'Toque no monte grande. Tem coisa boa aí embaixo.', (c) => c.monte.cavados < 2],
  consertar: [() => 'Alguém quebrado na fila. Toque nele.', (c) => c.consertos < 1],
  recolher: [() => 'O imposto fica na porta. Toque nas bolinhas.', nunca('recolheu')],
  esvaziar: [() => 'A mineradora juntou sucata. Toque nela.', nunca('esvaziou')],
  abrir: [() => 'A caixa encheu. Toque em Construir para abrir a próxima.', (c) => caixasAbertas(c).length < 2],
  prefeitura: [() => 'Já dá para subir a prefeitura. Toque nela.', (c) => c.prefeitura === 1],
  escudo: [() => 'O escudo caiu. Toque no quartel e recarregue.', (c) => c.prefeitura === 1],
  corda: [() => 'O Trambolho busca sucata, se tiver corda. Toque nele.', nunca('corda')],
  remendar: [() => 'Quebrou. Toque nele até endireitar.', nunca('remendou')],
  reformar: [() => 'Com 60 bolinhas, um barraco vira casa. Toque nele.', (c) => !predios(c).some((x) => x.predio.tipo === 'casa')],
  melhorar: [() => 'Dá para melhorar uma construção. Toque nela.', (c) => !predios(c).some((x) => x.predio.nivel > 1)],
};
/** O que o botão de construir abre: um lote ou, com tudo ocupado, a próxima caixa. Sem caixa à venda, a prefeitura. */
export function obraDaVez(c: Cidade): Ficha {
  if (lotesLivres(c).length) return { tipo: 'construir', onde: null };
  const a = proximaCaixa(c);
  return a ? { tipo: 'caixa', area: a } : { tipo: 'prefeitura' };
}
/** Os cinco botões, com o nome escrito: só o símbolo não basta. */
const Botao = ({ jogo, nome, figura, selo, chama = false, aoTocar }: { jogo: Jogo; nome: string; figura: NomeDaFigura; selo?: number; chama?: boolean; aoTocar: () => void }) => <button className={`tecla botao${chama ? ' chama' : ''}`} aria-label={selo ? `${nome}, ${selo}` : nome} onClick={() => { jogo.motor.tocar('clique'); aoTocar(); }}><Figura nome={figura} tam={32} /><span>{nome}</span>{selo ? <em>{selo}</em> : null}</button>;
export function BaseDaCidade({ jogo }: { jogo: Jogo }) {
  const c = jogo.partida.cidade, passo = jogo.passo;
  // o prefeito e o tutorial vêm antes dos botões
  if (!c || semComeco(c) || !c.prefeito) return null;
  const cartas = porResolver(c), fila = c.oficina.length + c.esperando.filter((m) => !m.guardado).length, abrir = (f: Ficha) => () => { if (f.tipo === 'prefeitura') jogo.levar({ a: 'prefeitura' }); else jogo.abrirFicha(f); };
  return (
    <>
      {jogo.briga && <button className="tecla principal sobe apartar" onClick={() => jogo.apartar()}><Figura nome="proibido" tam={26} /><span><b>Apartar a briga</b><small>Relação +3. Se deixar, cai 5 e sobram 5 de sucata</small></span></button>}
      <div className="cinco">
        <Botao jogo={jogo} nome="Construir" figura="construir" chama={passo === 'construir' || passo === 'abrir'} aoTocar={abrir(obraDaVez(c))} />
        <Botao jogo={jogo} nome="Oficina" figura="chave" selo={fila} chama={passo === 'fabricar' || passo === 'terminar' || passo === 'receber' || passo === 'morar' || passo === 'oficina'} aoTocar={abrir({ tipo: 'oficina' })} />
        <Botao jogo={jogo} nome="Cartas" figura="envelope" selo={cartas} chama={passo === 'carta'} aoTocar={abrir({ tipo: 'cartas' })} />
        <Botao jogo={jogo} nome="Missões" figura="missoes" aoTocar={abrir({ tipo: 'missoes' })} />
        <Botao jogo={jogo} nome="Cidade" figura="cidade" aoTocar={abrir({ tipo: 'cidadeInteira' })} />
      </div>
    </>
  );
}
/** Tudo parado. A cidade só volta a andar quando ele mandar, mesmo que feche o jogo antes. */
export const Pausa = ({ jogo }: { jogo: Jogo }) => (
  <div className="pausa" role="dialog" aria-modal="true" aria-label="Jogo pausado">
    <div><Figura nome="pausa" tam={64} /><h2>Jogo pausado</h2><p>A cidade inteira parou. Nada rende, nada quebra, ninguém chega e a Snow não vem. O escudo também espera.</p>
      <button className="tecla enorme" onClick={() => jogo.pausar(false)}>Continuar</button><small>Pode fechar o jogo. Ele fica parado até você voltar aqui.</small></div>
  </div>
);
