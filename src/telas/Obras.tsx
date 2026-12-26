// As fichas da cidade que cresce: construir, melhorar, reformar, abrir uma aba do papelão, abrir o portão e o que há no cofre.
import { useEffect } from 'react';
import type { Jogo } from '../jogo';
import { cacamba, doNivel, escavaPorHora, lotesLivres, marteladas, moradorDe, nivelMaximo, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, predios, rendaDoNivel, rendaPorHora, terraDeSucata, type Cidade, type Endereco, type Preco, type Predio } from '../regras/cidade';
import { CASAS, NOME_DA_AREA, PREDIOS, type ModeloDeCasa } from '../regras/conteudo';
import { sugestao } from '../regras/guia';
import { noLimite, podeAbrirAba, precoDaMelhoria, prefeituraPronta } from '../regras/obras';
import { ABAS, AREAS, DE_SUCATA, FAIXAS, MINUTO, NIVEL, PREFEITURA, QUARTEL, REFORMA, SEGUNDO, TORRE, type AreaId, type DeSucata } from '../regras/precos';
import { soldados } from '../regras/quintal';
import { Figura, numero, quantia, ritmo, Valor } from './Figura';

type Props = { jogo: Jogo; c: Cidade };
const mesmo = (a: Endereco, b: Endereco | null) => a.area === b?.area && a.lote === b.lote;
/** "Lote 3" na caixa; fora dela, o lugar vem junto. */
export const nomeDoLote = ({ area, lote }: Endereco): string => (area === 'caixa' ? `Lote ${lote + 1}` : `${NOME_DA_AREA[area]}, lote ${lote + 1}`);
const falta = (c: Cidade, p: Preco): number => Math.max(0, Math.ceil(p.quanto - c[p.moeda]));
const DE_ONDE = { sucata: 'Cate na grama, cave o monte ou esvazie as mineradoras.', bolinhas: 'Elas vêm do aluguel. Toque nas casas para recolher.' };
const Falta = ({ c, preco }: { c: Cidade; preco: Preco }) => { const n = falta(c, preco); return n > 0 ? <p className="falta">{n === 1 ? 'Falta' : 'Faltam'} {quantia(n, preco.moeda)}. <span>{DE_ONDE[preco.moeda]}</span></p> : null; };

/** Título com setas para passear entre lugares parecidos. */
function ComSetas<T>({ jogo, lista, atual, titulo, abaixo, ir }: { jogo: Jogo; lista: readonly T[]; atual: number; titulo: string; abaixo?: string; ir: (x: T) => void }) {
  const andar = (d: number) => { jogo.motor.tocar('clique'); ir(lista[(atual + d + lista.length) % lista.length]); }, so = lista.length < 2;
  return (
    <div className="setas"><button className="tecla redonda" aria-label="Anterior" disabled={so} onClick={() => andar(-1)}><Figura nome="voltar" tam={22} /></button>
      <h2>{titulo}{abaixo && <small>{abaixo}</small>}</h2>
      <button className="tecla redonda vira" aria-label="Próximo" disabled={so} onClick={() => andar(1)}><Figura nome="voltar" tam={22} /></button></div>
  );
}

/** O que a lista diz quando a cidade já tem todas as que cabem. */
const CHEIO: Record<DeSucata, string> = { barraco: '', mineradora: `Já são ${DE_SUCATA.mineradora.limite}. A terra pediu uma folga.`, torre: 'Você já tem a sua. Só cabe uma.', quartel: 'Você já tem o seu. Só cabe um.' };
export function Construir({ jogo, c, onde }: Props & { onde: Endereco | null }) {
  const livres = lotesLivres(c), dica = sugestao(c), i = livres.findIndex((x) => mesmo(x, onde)), em = livres[i] ?? livres.find((x) => terraDeSucata(x.area) === !!dica) ?? livres[0], quem = c.esperando[0];
  // a câmera mostra o lote que está em discussão
  useEffect(() => { if (em && !mesmo(em, onde)) jogo.abrirFicha({ tipo: 'construir', onde: em }); }, [em, onde, jogo]);
  if (!em) return <><h2>Não cabe mais nada</h2><p>Os lotes acabaram. A cidade cresce quando você abre terreno novo.</p></>;
  const setas = <ComSetas jogo={jogo} lista={livres} atual={livres.indexOf(em)} titulo={`Lote ${em.lote + 1}`} abaixo={NOME_DA_AREA[em.area]} ir={(x) => jogo.abrirFicha({ tipo: 'construir', onde: x })} />, espera = quem && <p>{quem.nome} está na calçada, de mala pronta.</p>;
  if (!terraDeSucata(em.area)) {
    const preco = precoDeConstruir('casa', em.area);
    return (
      <>
        {setas}{espera}
        <Modelos preco={preco} c={c} escolher={(m) => jogo.construir(em, 'casa', m)} />
        {falta(c, preco) ? <Falta c={c} preco={preco} /> : <p>As duas rendem {ritmo(rendaDoNivel(em.area, 1))} por hora. A diferença é o gosto.</p>}
      </>
    );
  }
  return (
    <>
      {setas}{espera}
      <div className="obras">
        {(Object.keys(DE_SUCATA) as DeSucata[]).map((t) => {
          const preco = precoDeConstruir(t, em.area), cheio = noLimite(c, t), n = falta(c, preco);
          return (
            <button key={t} className={t === dica ? 'obra boa' : 'obra'} disabled={cheio || n > 0} onClick={() => jogo.construir(em, t)}>
              <span className="cara"><Figura nome={t} tam={40} /></span>
              <span><b>{PREDIOS[t].nome}{t === dica && <em>Sugestão</em>}</b><small>{cheio ? CHEIO[t] : PREDIOS[t].faz}</small></span>
              {!cheio && <span className="custo"><Valor n={preco.quanto} moeda={preco.moeda} />{n > 0 && <small>{n === 1 ? 'falta 1' : `faltam ${n}`}</small>}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
/** Os dois jeitos de casa, na varanda e na reforma. */
const Modelos = ({ preco, c, escolher, curto = false }: { preco: Preco; c: Cidade; escolher: (m: ModeloDeCasa) => void; curto?: boolean }) => (
  <div className={curto ? 'casas curtas' : 'casas'}>
    {(Object.keys(CASAS) as ModeloDeCasa[]).map((m) => (
      <button key={m} className="tecla casa" disabled={falta(c, preco) > 0} onClick={() => escolher(m)}><Figura nome={m} tam={curto ? 44 : 58} />{curto ? <span><b>{CASAS[m].nome}</b><Valor n={preco.quanto} moeda={preco.moeda} /></span> : <><b>{CASAS[m].nome}</b><small>{CASAS[m].frase}</small><Valor n={preco.quanto} moeda={preco.moeda} /></>}</button>
    ))}
  </div>
);

/** O que a construção faz em cada nível, em uma linha. */
function rende(area: AreaId, p: Pick<Predio, 'tipo'>, nivel: number): string {
  if (p.tipo === 'mineradora') return `${ritmo(escavaPorHora(nivel, true))} de sucata por hora`;
  if (p.tipo === 'torre') return `${doNivel(TORRE.vale, nivel)} a cada ${doNivel(TORRE.acada, nivel) / SEGUNDO}\u00a0s`;
  if (p.tipo === 'quartel') return `${doNivel(QUARTEL.soldados, nivel)} soldados`;
  return `${ritmo(rendaDoNivel(area, nivel, p.tipo))} bolinhas por hora`;
}
export function DoPredio({ jogo, c, onde }: Props & { onde: Endereco }) {
  const p = c.areas[onde.area]?.[onde.lote];
  if (!p) return null;
  const { nome, frase } = PREDIOS[p.tipo], maximo = nivelMaximo(c, p.tipo), sobe = precoDaMelhoria(c, onde.area, p), dono = moradorDe(c, p), remendo = precoDoRemendo(p), titulo = p.tipo === 'casa' ? CASAS[p.modelo].nome : nome;
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome={p.tipo === 'casa' ? p.modelo : p.tipo} tam={42} /></span><span><h2>{titulo}</h2><small>{nomeDoLote(onde)}, nível {p.nivel}{p.nivel < maximo && ` de ${maximo}`}</small></span></div>
      {p.quebrado ? <p><b>Em pedaços, trabalha pela metade.</b> Toque na construção: {marteladas(p)} marteladas e {numero(remendo.quanto)} de sucata resolvem.</p> : <p className="mania">{frase}</p>}
      <dl>
        {(p.tipo === 'barraco' || p.tipo === 'casa') && <><dt>Morador</dt><dd>{dono ? <button className="elo" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'morador', id: dono.id }); }}>{dono.nome}</button> : 'vazio'}</dd><dt>Aluguel</dt><dd>{dono ? rende(onde.area, p, p.nivel) : 'só com morador'}</dd></>}
        {p.tipo === 'mineradora' && <><dt>Cava</dt><dd>{rende(onde.area, p, p.nivel)}</dd><dt>Com o jogo fechado</dt><dd>{ritmo(escavaPorHora(p.nivel, false))} por hora, até {numero(cacamba(p.nivel))}</dd></>}
        {p.tipo === 'torre' && <><dt>Sucata que avista</dt><dd>{rende(onde.area, p, p.nivel)}</dd><dt>Perigos</dt><dd>nenhum por enquanto</dd></>}
        {p.tipo === 'quartel' && <><dt>Tropa</dt><dd>{rende(onde.area, p, p.nivel)}</dd><dt>Trazem, com o jogo aberto</dt><dd>{ritmo((soldados({ ...p, quebrado: false }) * QUARTEL.traz * MINUTO) / QUARTEL.volta)} por minuto</dd></>}
      </dl>
      {p.quebrado && <Falta c={c} preco={remendo} />}
      {!p.quebrado && sobe && (
        <button className="tecla principal sobe" disabled={falta(c, sobe) > 0} onClick={() => jogo.melhorar(onde)}><Figura nome="subir" tam={30} /><span><b>Melhorar</b><small>Nível {p.nivel + 1}: {rende(onde.area, p, p.nivel + 1)}</small></span><Valor n={sobe.quanto} moeda={sobe.moeda} /></button>
      )}
      {!p.quebrado && sobe && <Falta c={c} preco={sobe} />}
      {!sobe && p.tipo === 'casa' && <p className="miudo">Nível máximo por enquanto. A prefeitura {c.prefeitura + 1} libera mais.</p>}
      {!sobe && p.tipo !== 'casa' && p.tipo !== 'barraco' && <p className="miudo">Nível máximo: a sucata não aguenta mais que isso.</p>}
      {p.tipo === 'barraco' && <><h3>Virar casa</h3><p>Rende {ritmo(rendaDoNivel(onde.area, p.nivel))} por hora, aguenta o dobro do tempo e passa do nível {NIVEL.sucata}.</p><Modelos curto preco={{ quanto: REFORMA, moeda: 'bolinhas' }} c={c} escolher={(m) => jogo.reformar(onde, m)} /><Falta c={c} preco={{ quanto: REFORMA, moeda: 'bolinhas' }} /></>}
    </>
  );
}

export function DaAba({ jogo, c, area }: Props & { area: AreaId }) {
  const fechadas = ABAS.filter((a) => podeAbrirAba(c, a)), preco = precoDaAba(c);
  if (!preco || !fechadas.includes(area as (typeof ABAS)[number])) return null;
  return (
    <>
      <ComSetas jogo={jogo} lista={fechadas} atual={fechadas.findIndex((a) => a === area)} titulo={NOME_DA_AREA[area]} abaixo="Mais quatro lotes, na grama" ir={(a) => jogo.abrirFicha({ tipo: 'aba', area: a })} />
      <p>A parede cai para fora e vira chão. Escolha o lado: as três abas custam {FAIXAS.slice(0, -1).join(', ')} e {FAIXAS.at(-1)} de sucata, na ordem em que você abrir.</p>
      <button className="tecla principal sobe" disabled={falta(c, preco) > 0} onClick={() => jogo.abrirAbaDaCaixa(area)}><Figura nome="parede" tam={32} /><span><b>Derrubar a parede</b></span><Valor n={preco.quanto} moeda={preco.moeda} /></button>
      <Falta c={c} preco={preco} />
    </>
  );
}

export function DoPortao({ jogo, c }: Props) {
  const nivel = c.prefeitura + 1, preco = precoDaPrefeitura(nivel), alvo = PREFEITURA[c.prefeitura];
  if (!preco || !alvo) return <><h2>Prefeitura no topo</h2><p>Não há mais para onde subir.</p></>;
  const pronta = prefeituraPronta(c), n = c[preco.moeda], area = alvo.abre, nome = area ? NOME_DA_AREA[area] : `Prefeitura ${nivel}`;
  return (
    <>
      <div className="quem"><span className="cara"><Figura nome="portao" tam={40} /></span><span><h2>{nome}</h2><small>Prefeitura {nivel}{area && `, mais ${AREAS[area].lotes} lotes`}</small></span></div>
      <div className="barra"><i style={{ width: `${Math.min(100, (100 * n) / preco.quanto)}%` }} /></div>
      {pronta ? <p>Do outro lado do portão cabem casas de verdade: rendem {ritmo(rendaDoNivel(area!, 1))} bolinhas por hora cada uma, e tudo passa a chegar ao nível {alvo.maximo}.</p>
        : falta(c, preco) ? <p>Sobe com {quantia(preco.quanto, preco.moeda)}. Faltam <b>{numero(falta(c, preco))}</b>.</p> : <p><b>Você já tem as {numero(preco.quanto)}.</b> Este terreno está em obras e abre na próxima etapa do jogo. O que você juntou espera com você.</p>}
      {pronta && <button className="tecla principal sobe" disabled={falta(c, preco) > 0} onClick={() => jogo.subirPrefeitura()}><Figura nome="abrir" tam={28} /><span><b>Abrir o portão</b></span><Valor n={preco.quanto} moeda={preco.moeda} /></button>}
      {pronta && <Falta c={c} preco={preco} />}
    </>
  );
}

/** O que há na mão, de onde vem e para que serve. */
export function Cofre({ jogo, c }: Props) {
  const l = predios(c).map((x) => x.predio), cava = l.filter((p) => p.tipo === 'mineradora').reduce((s, p) => s + escavaPorHora(p.nivel, true), 0), renda = rendaPorHora(c);
  return (
    <>
      <h2>No cofre</h2>
      <ul className="fila">
        <li><span className="cara"><Figura nome="sucata" tam={36} /></span><span><b>{numero(jogo.sucata)} de sucata</b><small>Constrói, melhora e conserta. {cava ? `As mineradoras cavam ${ritmo(cava)} por hora; o resto é com o seu dedo.` : 'Está na grama, no monte e nos brinquedos que você conserta.'}</small></span></li>
        <li><span className="cara"><Figura nome="gude" tam={36} /></span><span><b>{quantia(jogo.bolinhas, 'bolinhas')}</b><small>{renda ? `O aluguel rende ${ritmo(renda)} por hora. ` : 'Vêm do aluguel dos moradores. '}Reforma barraco, compra ferramenta e sustenta a varanda.</small></span></li>
      </ul>
      <p className="miudo">Uma não vira a outra: sucata é trabalho, bolinha é aluguel.</p>
    </>
  );
}
