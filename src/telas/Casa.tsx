// O que fica por cima da casa por dentro: quem mora, como está o humor e por quê, o imposto e os seis cômodos. A cena mostra; aqui se mexe.
import { useEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { abriga, clima, impostoCobrado, recomendado, type Cidade, type Clima, type Erguido, type IndicadorId, type Morador } from '../regras/cidade';
import { casaEm, contas, naOficina, naoSai, precoDoComodo, precoDoUtensilio } from '../regras/casa';
import { COMODOS, LISTA_DE_COMODOS, LISTA_DE_UTENSILIOS, UTENSILIOS, type ComodoId } from '../regras/conteudo';
import { cresceu } from '../regras/filhotes';
import { caixaComPets, faltaPagar, naoReforma } from '../regras/guia';
import { alvo, causa, demora, farol, indicadores, LISTA_DE_INDICADORES, NOME_DO_INDICADOR, rumo } from '../regras/humor';
import { escolhendoPet } from '../regras/pets';
import { CASA, DE_UTENSILIO, HUMOR, IMPOSTO } from '../regras/precos';
import { AgoraEDepois, Fazer } from './Comum';
import { Contador, Simbolo } from './Cidade';
import { FUNCOES } from '../regras/conteudo/pessoas';
import { podeEscolher, trabalha } from '../regras/trabalho';
import { emRelogio, pressa, queixaDe } from '../regras/correio';
import { CaraDe, duracao, Figura, ritmo, Valor } from './Figura';

const CLIMA: Record<Clima, { nome: string; figura: NomeDaFigura }> = { festa: { nome: 'em festa', figura: 'festa' }, normal: { nome: 'normal', figura: 'normal' }, quebra: { nome: 'quebra-pau', figura: 'bravo' }, greve: { nome: 'em greve', figura: 'greve' } };
interface Aqui { c: Cidade; x: Erguido; m: Morador }
function aqui(jogo: Jogo): Aqui | null { const c = jogo.partida.cidade, o = jogo.casaEmCena.onde, x = c && o && casaEm(c, o), m = c && x && c.moradores.find((q) => q.id === x.predio.morador); return c && x && m ? { c, x, m } : null; }

/** Voltar, quem mora aqui e o humor dele: a barra tem uma marca em cada mudança de cena, e a seta diz para onde vai. */
export function TopoDaCasa({ jogo }: { jogo: Jogo }) {
  const a = aqui(jogo), voltar = <button className="tecla redonda" aria-label="Voltar para a rua" onClick={() => { jogo.motor.tocar('clique'); jogo.sairDaCasa(); }}><Figura nome="voltar" tam={26} /></button>;
  if (!a) return <>{voltar}{jogo.casaEmCena.quartel && <div className="etiqueta humor"><CaraDe tipo="soldado" /><span><b>{jogo.casaEmCena.morador?.nome ?? 'Quartel'}<small>de sentinela</small></b><small>Quartel por dentro. A guerra é na parede.</small></span></div>}</>;
  const { c, x, m } = a, vai = alvo(c, x, m), para = rumo(m.humor, vai), k = CLIMA[clima(m)], falta = para > 0 ? demora(m.humor, vai) : 0;
  return (
    <>
      {voltar}
      <div className={`etiqueta humor ${clima(m)}`}>
        <CaraDe tipo={m.tipo} />
        <span><b>{m.nome}<small>{falta > 0 ? `${Math.round(vai)} em ${duracao(falta)}` : `${Math.round(m.humor)}, ${k.nome}`}</small></b>
          <i className="humor" role="img" aria-label={`Humor ${Math.round(m.humor)} de 100, ${para > 0 ? 'subindo' : para < 0 ? 'descendo' : 'parado'}`}><u style={{ width: `${m.humor}%` }} />{[HUMOR.greve, HUMOR.normal, HUMOR.festa].map((n) => <s key={n} style={{ left: `${n}%` }} />)}</i></span>
        <em className={para > 0 ? 'sobe' : para < 0 ? 'desce' : 'para'}><Figura nome={para > 0 ? 'cima' : para < 0 ? 'baixo' : 'igual'} tam={22} /></em>
      </div>
    </>
  );
}

const FIGURA_DO_INDICADOR: Record<IndicadorId, NomeDaFigura> = { imposto: 'imposto', vizinhos: 'vizinhos', casa: 'casa', conforto: 'conforto', rua: 'rua' };
const ESTADO = { verde: 'bom', amarelo: 'mais ou menos', vermelho: 'ruim' } as const;

/** Menos e mais. Segurar repete, cada vez mais depressa. */
function Degrau({ dir, nome, parou, dar }: { dir: -1 | 1; nome: string; parou: boolean; dar: (d: -1 | 1) => boolean }) {
  const t = useRef(0), faz = useRef(dar), solta = () => { clearTimeout(t.current); t.current = 0; };
  faz.current = dar;
  useEffect(() => solta, []);
  const bater = (espera: number) => { if (!faz.current(dir)) { solta(); return; } t.current = window.setTimeout(() => bater(Math.max(60, espera * 0.8)), espera); };
  return <button className="tecla redonda degrau" aria-label={nome} disabled={parou} onContextMenu={(e) => e.preventDefault()}
    onPointerDown={() => { solta(); if (faz.current(dir)) t.current = window.setTimeout(() => bater(110), 350); }} onPointerUp={solta} onPointerLeave={solta} onPointerCancel={solta}
    // pelo teclado ou pelo leitor de tela não há dedo: o clique vale um passo
    onClick={(e) => { if (e.detail === 0) dar(dir); }}><Figura nome={dir > 0 ? 'mais' : 'menos'} tam={24} /></button>;
}

/** Cada toque no mais tira pontos na hora. Em greve, a tela diz que ele parou de pagar e o que resolve. */
function Imposto({ jogo, a: { x, m }, aoMexer }: { jogo: Jogo; a: Aqui; aoMexer: () => void }) {
  const agora = impostoCobrado(x.area, x.predio, m), certo = recomendado(x.area, x.predio, m), d = m.imposto - 1;
  const dar = (dir: -1 | 1): boolean => { const antes = jogo.partida.cidade?.moradores.find((q) => q.id === m.id)?.imposto ?? m.imposto, n = jogo.mudarImposto(m.id, antes + dir * IMPOSTO.passo); aoMexer(); return n !== null && Math.abs(n - antes) > 1e-6; };
  return (
    <>
      <div className="imposto">
        <Degrau dir={-1} nome="Cobrar menos" parou={m.imposto <= 1e-6} dar={dar} />
        <span role="status"><b className={d > 0.05 ? 'caro' : d < -0.05 ? 'barato' : ''}><Figura nome="gude" tam={22} />{ritmo(agora)}</b><small>por hora, recomendado {ritmo(certo)}</small></span>
        <Degrau dir={1} nome="Cobrar mais" parou={m.imposto >= IMPOSTO.teto - 1e-6 || certo <= 0} dar={dar} />
      </div>
      {d > 0.05 && <button className="tecla recomendar" onClick={() => { jogo.mudarImposto(m.id, 1); aoMexer(); }}><Figura nome="certo" tam={22} />Voltar ao recomendado</button>}
    </>
  );
}
/** O que se diz da greve: parou, quase ou resolvido. */
function Greve({ a: { c, x, m }, mexeu }: { a: Aqui; mexeu: boolean }) {
  const certo = ritmo(recomendado(x.area, x.predio, m)), falta = demora(m.humor, alvo(c, x, m));
  if (m.greve) return <p className="aviso-de-greve" role="status">{mexeu ? <><b>Quase!</b> Ele volta a pagar em {certo}.</> : <><b>Em greve: não paga nada.</b> Volta a pagar com imposto de até {certo}.</>}</p>;
  if (m.pazes) return <p className="aviso-de-paz" role="status"><b>Resolvido! Volta a pagar agora.</b> {falta > 0 ? `Felicidade completa em cerca de ${duracao(falta)}.` : 'E a felicidade já voltou.'}</p>;
  return null;
}

/** O cômodo escolhido: a piada, o que ele faz agora, o que fará depois e o botão que explica. */
function DoComodo({ jogo, a: { c, x, m }, k }: { jogo: Jogo; a: Aqui; k: ComodoId }) {
  const q = x.predio.comodos[k], t = COMODOS[k], preco = precoDoComodo(c, x, k), troca = !!preco && preco.nivel === q.nivel, cheia = k === 'quintal' && !m.pet ? caixaComPets(c, x) : null, conserto = { quanto: CASA.conserto, moeda: 'sucata' } as const;
  if (q.quebrou !== null) return <div className="do-comodo"><p><b>{t.quebrado}.</b> Quebrado, não faz efeito e tira {-CASA.quebrado} de felicidade.</p><Fazer jogo={jogo} porque={faltaPagar(c, conserto)} figura="martelo" nome="Consertar" preco={conserto} aoTocar={() => jogo.tocarNoComodo(k)} /></div>;
  return (
    <div className="do-comodo">
      <p className="mania">“{t.frase}”</p>
      {preco && !troca ? <AgoraEDepois agora={t.faz[q.nivel - 1]} depois={t.faz[preco.nivel - 1]} /> : <p className="faz-agora">{t.niveis[q.nivel - 1]}: <b>{t.faz[q.nivel - 1]}</b>.</p>}
      {cheia && q.nivel < 2 && <button className="elo" onClick={() => jogo.levar(cheia.leva)}>{cheia.texto}: este não atrai outro. Ver</button>}
      {k === 'quintal' && escolhendoPet(c, x, m) && <button className="tecla principal sobe" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'pet', id: m.id }); }}><Figura nome="gato" tam={30} /><span><b>Escolher um pet</b><small>Quatro candidatos na cerca. É de graça</small></span></button>}
      <Fazer jogo={jogo} porque={naoReforma(c, x, k)} figura={k} nome={troca ? 'Tirar os blocos do mecânico' : `Reformar para o nível ${preco?.nivel}`} depois={troca ? 'Fica com a cara de antes' : preco ? t.niveis[preco.nivel - 1] : undefined} preco={preco ? contas(preco) : null} aoTocar={() => jogo.reformarComodo(k)} />
    </div>
  );
}

/** A casa ao lado, com o nome e o humor de quem mora lá. */
function Seta({ jogo, dir }: { jogo: Jogo; dir: 1 | -1 }) {
  const v = jogo.vizinhaDe(dir), c = jogo.partida.cidade;
  if (!v || !c) return null;
  const brava = v.quem.greve || !!queixaDe(c, v.quem.id), k = CLIMA[clima(v.quem)];
  return <button className={`tecla passar ${dir > 0 ? 'proxima' : 'anterior'}`} aria-label={`Ir à casa de ${v.quem.nome}, ${brava && !v.quem.greve ? 'com uma carta aberta' : k.nome}`} onClick={() => jogo.passarDeCasa(dir)}><Figura nome="voltar" tam={22} /><CaraDe tipo={v.quem.tipo} humor={brava ? 'bravo' : clima(v.quem) === 'festa' ? 'feliz' : undefined} /><small>{v.quem.nome}</small><i className={v.quem.humor >= HUMOR.normal ? '' : 'baixo'}>{brava && !v.quem.greve ? <Figura nome="envelope" tam={15} /> : Math.round(v.quem.humor)}</i></button>;
}

export function BaseDaCasa({ jogo }: { jogo: Jogo }) {
  const a = aqui(jogo), [olhado, setOlhado] = useState<IndicadorId | null>(null), [mexeu, setMexeu] = useState(false), foco = jogo.casaEmCena.foco;
  if (!a) { const o = jogo.casaEmCena.onde; return jogo.casaEmCena.quartel && o ? <button className="tecla sobe principal arrumar" onClick={() => jogo.abrirNaRua({ tipo: 'predio', onde: o })}><Figura nome="escudo" tam={30} /><span><b>Escudo e treino</b><small>Recarregar, treinar e chamar mais soldados</small></span></button> : null; }
  const { c, x, m } = a, carta = queixaDe(c, m.id), i = indicadores(c, x, m), real = causa(i), doi = i[real].pontos < 0, qual = olhado ?? (doi && !foco && !m.greve && !m.pazes ? real : null), pedido = m.desejo && 'utensilio' in m.desejo.quer, clique = () => jogo.motor.tocar('clique'), o = { area: x.area, lote: x.lote }, caiu = x.predio.caido === undefined ? null : x.predio.utensilios[x.predio.caido], preso = naoSai(c, m.id), abrir = (f: Parameters<Jogo['abrirFicha']>[0]) => () => jogo.abrirFicha(f);
  return (
    <>
      <div className="lados">
        <Simbolo jogo={jogo} canto="lado" nome="Utensílios" curto="Utensílio" figura="gnomo" chama={!!pedido} aoTocar={abrir({ tipo: 'utensilios', onde: o, vaga: Math.max(0, x.predio.utensilios.indexOf(null)) })} />
        <Simbolo jogo={jogo} canto="lado" nome={`Vizinhos de ${m.nome}`} curto="Vizinhos" figura="vizinhos" aoTocar={abrir({ tipo: 'relacoes', id: m.id })} />
        <Simbolo jogo={jogo} canto="lado" nome="Aprimorar a casa" curto="Aprimorar" figura="subir" aoTocar={abrir({ tipo: 'predio', onde: o })} />
        {m.pet && <Simbolo jogo={jogo} canto="lado" nome={m.pet.nome} curto={m.pet.nome} figura={m.pet.tipo} aoTocar={abrir({ tipo: 'pet', id: m.id })} />}
        {m.filhote && <Simbolo jogo={jogo} canto="lado" nome={m.filhote.nome} curto="Filhote" figura="filhote" chama={cresceu(c, m)} aoTocar={abrir({ tipo: 'filhote', id: m.id })} />}
        {c.ferramentas.includes('tintas') && <Simbolo jogo={jogo} canto="lado" nome={`Pintar ${m.nome}`} curto="Pintar" figura="tintas" aoTocar={() => jogo.pintar(m.id)} />}
      </div>
      {carta && <button className={`tecla carta-da-casa ${pressa(carta)}`} aria-label={`Abrir a carta de ${m.nome}`} onClick={() => { jogo.motor.tocar('abreCarta'); jogo.abrirFicha({ tipo: 'carta', id: carta.id }); }}><Figura nome="envelope" tam={30} /><span><b>{emRelogio(carta.resta!)}</b><small>Ler a carta</small></span></button>}
      <Seta jogo={jogo} dir={-1} /><Seta jogo={jogo} dir={1} />
      {(caiu || x.predio.sofa) && <button className="tecla sobe arrumar" onClick={() => { clique(); jogo.partida.arrumar(o); }}><Figura nome={caiu ?? 'sala'} tam={28} /><span><b>{caiu ? `Levantar: ${UTENSILIOS[caiu].nome.toLowerCase()}` : 'Buscar o sofá no vizinho'}</b><small>{caiu ? 'O gato empurrou. No chão, não faz efeito' : 'A formiga levou. É de graça'}</small></span></button>}
      {(m.greve || m.pazes) && <Greve a={a} mexeu={mexeu && m.imposto > 1} />}
      {qual && <p className="porque" role="status"><b>{NOME_DO_INDICADOR[qual]}</b>{i[qual].frase}</p>}
      <div className="painel-da-casa">
        <div className="farois">{LISTA_DE_INDICADORES.map((k) => { const f = farol(i[k].pontos); return <button key={k} className={`farol ${f}${doi && k === real ? ' culpado' : ''}`} aria-pressed={qual === k} aria-label={`${NOME_DO_INDICADOR[k]}: ${ESTADO[f]}`} onClick={() => { clique(); jogo.olharComodo(null); setOlhado(olhado === k ? null : k); }}><Figura nome={FIGURA_DO_INDICADOR[k]} tam={27} /><small>{NOME_DO_INDICADOR[k]}</small></button>; })}</div>
        <Imposto jogo={jogo} a={a} aoMexer={() => setMexeu(true)} />
        <div className="comodos">{LISTA_DE_COMODOS.map((k) => { const q = x.predio.comodos[k], ruim = q.quebrou !== null, quer = m.desejo && 'comodo' in m.desejo.quer && m.desejo.quer.comodo === k; return (
          <button key={k} className={`tecla${ruim ? ' quebrado' : ''}${quer ? ' pedido' : ''}`} aria-pressed={foco === k} aria-label={`${COMODOS[k].nome}, ${ruim ? `quebrada. Consertar por ${CASA.conserto} de sucata` : `nível ${q.nivel}`}`} onClick={() => { setOlhado(null); jogo.tocarNoComodo(k); }}>
            <Figura nome={k} tam={28} /><small>{COMODOS[k].nome}</small><span>{ruim ? '!' : [1, 2, 3].map((n) => <i key={n} className={n <= q.nivel ? 'tem' : ''} />)}</span>
          </button>
        ); })}</div>
        {foco ? <DoComodo jogo={jogo} a={a} k={foco} /> : abriga(x.predio) && (
          <div className="mudancas">
            {podeEscolher(m.tipo) && <button className="tecla" onClick={() => { clique(); jogo.abrirFicha({ tipo: 'rumo', id: m.id }); }}><b><Figura nome={trabalha(m) ? 'chave' : 'casa'} tam={22} />{trabalha(m) ? FUNCOES[m.tipo]!.nome : 'Morador'}</b><small>{trabalha(m) ? 'Paga metade e ajuda a caixa. Toque para trocar' : 'Paga inteiro. Toque para virar trabalhador'}</small></button>}
            <button className="tecla" onClick={() => { clique(); jogo.abrirNaRua({ tipo: 'morar', id: m.id, onde: null }); }}><b><Figura nome="mala" tam={22} />Mudar de casa</b><small>Grátis. Vai para outra casa ou troca com alguém</small></button>
            <button className={`tecla${preso ? ' travado' : ''}`} onClick={() => { clique(); if (preso) jogo.recado(preso, 'cadeado'); else jogo.abrirNaRua({ tipo: 'embora', id: m.id }); }}><b><Figura nome={preso ? 'cadeado' : 'tchau'} tam={22} />Mandar embora</b><small>{preso ? 'Agora não. Toque para ver o motivo' : 'Sai da casa. Veja antes o que acontece'}</small></button>
          </div>
        )}
      </div>
    </>
  );
}
/** O que há na mão, visível também dentro de casa: é daqui que sai a reforma. */
export const CofreDaCasa = ({ jogo }: { jogo: Jogo }) => <div className="cofre-da-casa"><Contador jogo={jogo} /></div>;

export function Utensilios({ jogo, onde, vaga }: { jogo: Jogo; onde: { area: Erguido['area']; lote: number }; vaga: number }) {
  const c = jogo.partida.cidade, x = c && casaEm(c, onde), m = c && x && c.moradores.find((q) => q.id === x.predio.morador), quer = m?.desejo && 'utensilio' in m.desejo.quer ? m.desejo.quer.utensilio : null;
  if (!c || !x) return null;
  const { utensilios } = x.predio, atual = utensilios[vaga];
  return (
    <>
      <h2>Utensílios<small>Cabem dois por casa.</small></h2>
      <div className="vagas">{utensilios.map((u, i) => <button key={i} className="tecla" aria-pressed={i === vaga} aria-label={u ? `Lugar ${i + 1}: ${UTENSILIOS[u].nome}` : `Lugar ${i + 1}: vazio`} onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'utensilios', onde, vaga: i }); }}>{u ? <><Figura nome={u} tam={34} /><small>{UTENSILIOS[u].nome}{x.predio.desligados?.includes(u) && ', desligado'}</small></> : <small>vazio</small>}</button>)}
        {atual && x.predio.desligados?.includes(atual) && <button className="tecla pequena principal" onClick={() => { jogo.motor.tocar('clique'); jogo.partida.ligar(onde, atual, true); }}>Ligar de novo</button>}
        {atual === 'karaoke' && !x.predio.desligados?.includes('karaoke') && <button className="tecla pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.partida.ligar(onde, 'karaoke', false); }}>Desligar</button>}
        {atual && <button className="apagar" onClick={() => jogo.partida.tirarUtensilio(onde, vaga)}>Tirar</button>}</div>
      <div className="obras">{[...LISTA_DE_UTENSILIOS].sort((a, b) => Number(b === quer) - Number(a === quer) || Number(naOficina(c, b)) - Number(naOficina(c, a))).map((u) => {
        const t = UTENSILIOS[u], pode = naOficina(c, u), tem = utensilios.includes(u), quanto = precoDoUtensilio(c, u), porque = pode ? faltaPagar(c, { quanto, moeda: 'sucata' }) : { texto: `Precisa da prefeitura ${DE_UTENSILIO[u].desde}`, leva: { a: 'prefeitura' } as const };
        return (
          <button key={u} className={`obra${u === quer ? ' boa' : ''}${porque && !tem ? ' travada' : ''}`} disabled={tem} onClick={() => (porque ? jogo.levar(porque.leva) : jogo.partida.porUtensilio(onde, u, vaga))}>
            <span className="cara"><Figura nome={u} tam={40} /></span>
            <span><b>{t.nome}{u === quer && <em>Ele pediu</em>}</b><small className="piada">“{t.frase}”</small><small>{t.faz}{t.troco && ` ${t.troco}`}</small>{t.falta && <small className="miudo">Em breve: {t.falta}</small>}{porque && !tem && <small className="motivo"><Figura nome="cadeado" tam={14} />{porque.texto}</small>}</span>
            <span className="custo">{tem ? <small className="ok">na casa</small> : quanto ? <Valor n={quanto} moeda="sucata" /> : <small className="ok">no estoque</small>}</span>
          </button>
        );
      })}</div>
    </>
  );
}
