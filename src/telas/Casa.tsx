// O que fica por cima da casa por dentro: quem mora, como está o humor e por quê, o imposto e os seis cômodos. A cena mostra; aqui se mexe.
import { useEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { NomeDaFigura } from '../nucleo/figuras';
import { baseDoImposto, clima, impostoCobrado, recomendado, type Cidade, type Clima, type Erguido, type IndicadorId, type Morador } from '../regras/cidade';
import { casaEm, daParaReformar, naOficina, precoDoComodo } from '../regras/casa';
import { COMODOS, LISTA_DE_COMODOS, LISTA_DE_UTENSILIOS, UTENSILIOS, type ComodoId } from '../regras/conteudo';
import { alvo, causa, farol, indicadores, LISTA_DE_INDICADORES, NOME_DO_INDICADOR, rumo } from '../regras/humor';
import { CASA, DE_UTENSILIO, HUMOR, IMPOSTO } from '../regras/precos';
import { Contador, Simbolo } from './Cidade';
import { CaraDe, Figura, ritmo, Valor } from './Figura';

const CLIMA: Record<Clima, { nome: string; figura: NomeDaFigura }> = { festa: { nome: 'em festa', figura: 'festa' }, normal: { nome: 'normal', figura: 'normal' }, quebra: { nome: 'quebra-pau', figura: 'bravo' }, greve: { nome: 'em greve', figura: 'greve' } };
interface Aqui { c: Cidade; x: Erguido; m: Morador }
function aqui(jogo: Jogo): Aqui | null { const c = jogo.partida.cidade, o = jogo.casaEmCena.onde, x = c && o && casaEm(c, o), m = c && x && c.moradores.find((q) => q.id === x.predio.morador); return c && x && m ? { c, x, m } : null; }

/** Voltar, quem mora aqui e o humor dele: a barra tem uma marca em cada mudança de cena, e a seta diz para onde vai. */
export function TopoDaCasa({ jogo }: { jogo: Jogo }) {
  const a = aqui(jogo);
  if (!a) return <span />;
  const { c, x, m } = a, para = rumo(m.humor, alvo(c, x, m)), k = CLIMA[clima(m)];
  return (
    <>
      <button className="tecla redonda" aria-label="Voltar para a rua" onClick={() => { jogo.motor.tocar('clique'); jogo.sairDaCasa(); }}><Figura nome="voltar" tam={26} /></button>
      <div className={`etiqueta humor ${clima(m)}`}>
        <CaraDe tipo={m.tipo} />
        <span><b>{m.nome}<small>{k.nome}</small></b>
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

function Imposto({ jogo, a: { c, x, m } }: { jogo: Jogo; a: Aqui }) {
  const agora = impostoCobrado(x.area, x.predio, m), certo = recomendado(x.area, x.predio, m.tipo), base = baseDoImposto(x.area, x.predio, m.tipo), d = m.imposto - (certo ? 1 : 0);
  const dar = (dir: -1 | 1): boolean => { const antes = c.moradores.find((q) => q.id === m.id)?.imposto; const n = jogo.mudarImposto(m.id, (antes ?? m.imposto) + dir * IMPOSTO.passo); return n !== null && Math.abs(n - (antes ?? 0)) > 1e-6; };
  return (
    <div className="imposto">
      <Degrau dir={-1} nome="Cobrar menos" parou={m.imposto <= 1e-6} dar={dar} />
      <span role="status"><b className={d > 0.05 ? 'caro' : d < -0.05 ? 'barato' : ''}><Figura nome="gude" tam={22} />{ritmo(agora)}</b><small>por hora, recomendado {ritmo(certo)}</small></span>
      <Degrau dir={1} nome="Cobrar mais" parou={m.imposto >= IMPOSTO.teto - 1e-6 || base <= 0} dar={dar} />
    </div>
  );
}

/** A tira do cômodo escolhido: o que existe nele hoje, o que vem depois e quanto custa. */
function DoComodo({ jogo, a: { c, x }, k }: { jogo: Jogo; a: Aqui; k: ComodoId }) {
  const q = x.predio.comodos[k], t = COMODOS[k], preco = precoDoComodo(c, x, k), troca = !!preco && preco.nivel === q.nivel;
  return (
    <div className="do-comodo">
      <span><b>{t.niveis[q.nivel - 1]}</b><small>{q.quebrou !== null ? `${t.quebrado}. Faltam ${Math.ceil(Math.max(0, CASA.conserto - jogo.sucata))} de sucata.` : preco ? (troca ? 'Tirar os blocos do mecânico' : `Depois: ${t.niveis[preco.nivel - 1].toLowerCase()}`) : q.nivel < 3 ? 'O nível 3 pede uma casa de verdade' : 'Não tem como ficar mais absurdo'}</small></span>
      {preco && <button className="tecla principal" disabled={!daParaReformar(c, preco)} aria-label={`${troca ? 'Trocar' : 'Reformar'} por ${preco.sucata} de sucata${preco.bolinhas ? ` e ${preco.bolinhas} bolinhas` : ''}`} onClick={() => jogo.reformarComodo(k)}><b>{troca ? 'Trocar' : 'Reformar'}</b><span><Valor n={preco.sucata} moeda="sucata" />{preco.bolinhas > 0 && <Valor n={preco.bolinhas} />}</span></button>}
    </div>
  );
}

export function BaseDaCasa({ jogo }: { jogo: Jogo }) {
  const a = aqui(jogo), [olhado, setOlhado] = useState<IndicadorId | null>(null), foco = jogo.casaEmCena.foco;
  if (!a) return null;
  const { c, x, m } = a, i = indicadores(c, x, m), real = causa(i), doi = i[real].pontos < 0, qual = olhado ?? (doi && !foco ? real : null), pedido = m.desejo && 'utensilio' in m.desejo.quer, clique = () => jogo.motor.tocar('clique');
  return (
    <>
      <div className="lados">
        <Simbolo jogo={jogo} canto="lado" nome="Utensílios" figura="gnomo" chama={!!pedido} aoTocar={() => jogo.abrirFicha({ tipo: 'utensilios', onde: { area: x.area, lote: x.lote }, vaga: Math.max(0, x.predio.utensilios.indexOf(null)) })} />
        <Simbolo jogo={jogo} canto="lado" nome="Mudar de casa" figura="mala" aoTocar={() => jogo.sairDaCasa({ tipo: 'morar', id: m.id, onde: null })} />
        <Simbolo jogo={jogo} canto="lado" nome="Tamanho da casa" figura="tamanho" aoTocar={() => jogo.abrirFicha({ tipo: 'predio', onde: { area: x.area, lote: x.lote } })} />
        {c.ferramentas.includes('tintas') && <Simbolo jogo={jogo} canto="lado" nome={`Pintar ${m.nome}`} figura="tintas" aoTocar={() => jogo.pintar(m.id)} />}
      </div>
      {qual && <p className="porque" role="status"><b>{NOME_DO_INDICADOR[qual]}</b>{i[qual].frase}</p>}
      <div className="painel-da-casa">
        <div className="farois">{LISTA_DE_INDICADORES.map((k) => { const f = farol(i[k].pontos); return <button key={k} className={`farol ${f}${doi && k === real ? ' culpado' : ''}`} aria-pressed={qual === k} aria-label={`${NOME_DO_INDICADOR[k]}: ${ESTADO[f]}`} onClick={() => { clique(); jogo.olharComodo(null); setOlhado(olhado === k ? null : k); }}><Figura nome={FIGURA_DO_INDICADOR[k]} tam={27} /></button>; })}</div>
        <Imposto jogo={jogo} a={a} />
        <div className="comodos">{LISTA_DE_COMODOS.map((k) => { const q = x.predio.comodos[k], ruim = q.quebrou !== null, quer = m.desejo && 'comodo' in m.desejo.quer && m.desejo.quer.comodo === k; return (
          <button key={k} className={`tecla${ruim ? ' quebrado' : ''}${quer ? ' pedido' : ''}`} aria-pressed={foco === k} aria-label={`${COMODOS[k].nome}, ${ruim ? `quebrada. Consertar por ${CASA.conserto} de sucata` : `nível ${q.nivel}`}`} onClick={() => { setOlhado(null); jogo.tocarNoComodo(k); }}>
            <Figura nome={k} tam={30} /><span>{ruim ? '!' : [1, 2, 3].map((n) => <i key={n} className={n <= q.nivel ? 'tem' : ''} />)}</span>
          </button>
        ); })}</div>
        {foco && <DoComodo jogo={jogo} a={a} k={foco} />}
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
      <h2>Utensílios<small>Cabem dois. Quase todos resolvem um problema e criam outro.</small></h2>
      <div className="vagas">{utensilios.map((u, i) => <button key={i} className="tecla" aria-pressed={i === vaga} aria-label={u ? `Lugar ${i + 1}: ${UTENSILIOS[u].nome}` : `Lugar ${i + 1}: vazio`} onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'utensilios', onde, vaga: i }); }}>{u ? <><Figura nome={u} tam={34} /><small>{UTENSILIOS[u].nome}</small></> : <small>vazio</small>}</button>)}
        {atual && <button className="apagar" onClick={() => jogo.partida.tirarUtensilio(onde, vaga)}>Tirar</button>}</div>
      <div className="obras">{[...LISTA_DE_UTENSILIOS].sort((a, b) => Number(b === quer) - Number(a === quer) || Number(naOficina(c, b)) - Number(naOficina(c, a))).map((u) => {
        const t = UTENSILIOS[u], pode = naOficina(c, u), tem = utensilios.includes(u), falta = Math.max(0, DE_UTENSILIO[u].preco - jogo.sucata);
        return (
          <button key={u} className={u === quer ? 'obra boa' : 'obra'} disabled={!pode || tem || falta > 0} onClick={() => jogo.partida.porUtensilio(onde, u, vaga)}>
            <span className="cara"><Figura nome={u} tam={40} /></span>
            <span><b>{t.nome}{u === quer && <em>Ele pediu</em>}</b><small>{t.faz}</small><small className="troco">{t.troco}</small></span>
            {tem ? <span className="custo"><small className="ok">na casa</small></span> : !pode ? <span className="custo"><small className="ok">{t.falta ? 'em breve' : `prefeitura ${DE_UTENSILIO[u].desde}`}</small></span> : <span className="custo"><Valor n={DE_UTENSILIO[u].preco} moeda="sucata" />{falta > 0 && <small>{falta === 1 ? 'falta 1' : `faltam ${falta}`}</small>}</span>}
          </button>
        );
      })}</div>
    </>
  );
}
