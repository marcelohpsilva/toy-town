// As fichas da cidade que cresce: construir, melhorar, trocar de modelo, vender, abrir outra caixa e o que há no cofre.
import { useEffect } from 'react';
import type { Jogo } from '../jogo';
import { caixasAbertas, abriga, achar, cacamba, doNivel, escavaPorHora, lotesLivres, marteladas, melhorias, moradorDe, nivelMaximo, precoDeConstruir, precoDoRemendo, predios, recomendado, rendaDoNivel, rendaPorHora, terraDeSucata, vidroPorHora, type Cidade, type Endereco, type Morador, type Preco, type Predio } from '../regras/cidade';
import { ARMAS, CASAS, LISTA_DE_ARMAS, MATERIAIS, NOME_DA_AREA, NOME_DO_MATERIAL, PREDIOS, TEXTO_DA_CAIXA, type ModeloDeCasa } from '../regras/conteudo';
import { faltaPagar, naoMelhora, naoTroca, sugestao, type Porque } from '../regras/guia';
import { mesmo } from '../regras/mapa';
import { caixaCheia, modeloLiberado, noLimite, podeAbrirCaixa, precoDaCaixa, precoDaMelhoria, precoDoModelo, proximaCaixa, temForno } from '../regras/obras';
import { DE_SUCATA, EXIGENTE, MODELOS, QUARTEL, SEGUNDO, TORRE, type AreaId, type DeSucata } from '../regras/precos';
import type { Ficha } from '../partida';
import { daGuarda, ensina, escudoInteiro, escudoResta, lotacao, precoDaRecarga } from '../regras/quartel';
import { naoVende, valorDeVenda } from '../regras/vender';
import { AgoraEDepois, Cabeca, Efeito, Fazer, horaDe } from './Comum';
import { CaraDe, duracao, Figura, numero, quantia, ritmo, Valor } from './Figura';

type Props = { jogo: Jogo; c: Cidade };
/** "Lote 3" na caixa que está na tela; nas outras, o nome dela vem junto. */
export const nomeDoLote = ({ area, lote }: Endereco, aberta?: AreaId): string => (area === aberta ? `Lote ${lote + 1}` : `${NOME_DA_AREA[area]}, lote ${lote + 1}`);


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
const CHEIO: Record<DeSucata, string> = { barraco: '', mineradora: 'Você já tem a sua. Só cabe uma por cidade.', torre: 'Você já tem a sua. Só cabe uma por cidade.', quartel: 'Você já tem o seu. Ele vale para a cidade inteira.' };
/** Uma linha da lista de obras. Sem dinheiro, o toque leva ao que falta. */
export function Obra({ jogo, figura, nome, frase, faz, preco, porque, cheio, dica = false, aoTocar }: { jogo: Jogo; figura: React.ReactNode; nome: string; frase: string; faz: React.ReactNode; preco: Preco | null; porque: Porque | null; /** Não há mais o que fazer aqui. */ cheio?: string; dica?: boolean; aoTocar: () => void }) {
  return (
    <button className={`obra${dica && !porque ? ' boa' : ''}${porque ? ' travada' : ''}`} disabled={!!cheio} onClick={() => (porque ? jogo.levar(porque.leva) : aoTocar())}>
      <span className="cara">{figura}</span>
      <span><b>{nome}{dica && !cheio && <em>Sugestão</em>}</b><small className="piada">“{frase}”</small><small>{cheio ?? faz}</small>{porque && !cheio && <small className="motivo"><Figura nome="cadeado" tam={14} />{porque.texto}</small>}</span>
      {!cheio && preco && <span className="custo"><Valor n={preco.quanto} moeda={preco.moeda} /></span>}
    </button>
  );
}
/** O que um modelo rende e cobra de reforma. */
const doModelo = (area: AreaId, m: ModeloDeCasa, nivel: number): React.ReactNode => <>{ritmo(rendaDoNivel(area, nivel, 'casa', m))} por hora para classe média.{MODELOS[m].espera > 0 && ` Pede ${MODELOS[m].espera} melhorias.`}</>;
const LISTA_DE_MODELOS = Object.keys(CASAS) as ModeloDeCasa[];
export function Construir({ jogo, c, onde }: Props & { onde: Endereco | null }) {
  const livres = lotesLivres(c), dica = sugestao(c), i = livres.findIndex((x) => onde && mesmo(x, onde)), em = livres[i] ?? livres.find((x) => x.area === c.aberta) ?? livres.find((x) => terraDeSucata(x.area) === !!dica) ?? livres[0], quem = c.esperando.find((m) => !m.guardado);
  // a câmera mostra o lote que está em discussão, mesmo que ele fique em outra caixa
  useEffect(() => { if (em && !(onde && mesmo(em, onde))) { jogo.cidadeEmCena.irPara(em.area); jogo.abrirFicha({ tipo: 'construir', onde: em }); } }, [em, onde, jogo]);
  if (!em) return <><h2>Não cabe mais nada</h2><p>Os lotes acabaram. A cidade cresce quando você abre outra caixa.</p><button className="tecla sobe" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'cidadeInteira' }); }}><Figura nome="caixa" tam={34} /><span><b>Ver as caixas</b><small>O mapa mostra quais dão para abrir</small></span></button></>;
  const ir = (x: Endereco) => { jogo.cidadeEmCena.irPara(x.area); jogo.abrirFicha({ tipo: 'construir', onde: x }); }, outra = proximaCaixa(c);
  const casas = !terraDeSucata(em.area);
  return (
    <>
      <ComSetas jogo={jogo} lista={livres} atual={livres.indexOf(em)} titulo={`Lote ${em.lote + 1}`} abaixo={NOME_DA_AREA[em.area]} ir={ir} />
      {quem && <p>{quem.nome} está no banco, de mala pronta.</p>}
      <div className="obras">
        {casas ? LISTA_DE_MODELOS.map((m) => { const preco = precoDeConstruir(c, 'casa', em.area, m), livre = modeloLiberado(c, m), porque: Porque | null = livre ? faltaPagar(c, preco) : { texto: `Precisa da prefeitura ${MODELOS[m].desde}`, leva: { a: 'prefeitura' } }; return <Obra key={m} jogo={jogo} figura={<Figura nome={m} tam={40} />} nome={CASAS[m].nome} frase={CASAS[m].frase} faz={doModelo(em.area, m, 1)} preco={preco} porque={porque} aoTocar={() => jogo.construir(em, 'casa', m)} />; })
          : (Object.keys(DE_SUCATA) as DeSucata[]).map((t) => { const preco = precoDeConstruir(c, t, em.area); return <Obra key={t} jogo={jogo} figura={<Figura nome={t} tam={40} />} nome={PREDIOS[t].nome} frase={PREDIOS[t].frase} faz={PREDIOS[t].faz} preco={preco} porque={faltaPagar(c, preco)} cheio={noLimite(c, t) ? CHEIO[t] : undefined} dica={t === dica} aoTocar={() => jogo.construir(em, t)} />; })}
      </div>
      {outra && podeAbrirCaixa(c, outra) && <button className="elo" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'caixa', area: outra }); }}>Abrir outra caixa</button>}
    </>
  );
}

/** O que a construção faz em cada nível, em uma linha. */
function rende(c: Cidade, area: AreaId, p: Pick<Predio, 'tipo' | 'modelo'>, nivel: number, dono?: Morador): string {
  if (p.tipo === 'mineradora') return `${ritmo(escavaPorHora(nivel, true))} de sucata por hora`;
  if (p.tipo === 'torre') return `${doNivel(TORRE.vale, nivel)} de sucata a cada ${doNivel(TORRE.acada, nivel) / SEGUNDO}\u00a0s`;
  if (p.tipo === 'quartel') { const q = QUARTEL.niveis[nivel - 1]; return `escudo de ${duracao(q.escudo)}`; }
  const x = c.areas[area]!.find((y) => y === p) as Predio | undefined;
  return `imposto de ${ritmo(dono && x ? recomendado(area, { ...x, nivel }, dono) : rendaDoNivel(area, nivel, p.tipo, p.modelo))} por hora`;
}
/** Trocar de modelo: paga só a diferença, e nada do que já foi feito se perde. */
function Modelos({ jogo, c, onde, p, dono }: Props & { onde: Endereco; p: Predio; dono?: Morador }) {
  return (
    <div className="obras">{LISTA_DE_MODELOS.filter((m) => p.tipo === 'barraco' || p.modelo !== m).map((m) => {
      const porque = naoTroca(c, { ...onde, predio: p }, m, dono ?? null), pede = Math.max(0, MODELOS[m].espera - melhorias(p));
      return <Obra key={m} jogo={jogo} figura={<Figura nome={m} tam={40} />} nome={CASAS[m].nome} frase={CASAS[m].frase} faz={<>{dono ? `Imposto de ${ritmo(recomendado(onde.area, { ...p, tipo: 'casa', modelo: m }, dono))} por hora` : doModelo(onde.area, m, p.nivel)}{dono && pede > 0 && `. Faltariam ${pede} ${pede === 1 ? 'melhoria' : 'melhorias'}: −${pede * -EXIGENTE} de felicidade`}</>} preco={precoDoModelo(onde.area, p, m)} porque={porque} aoTocar={() => jogo.reformar(onde, m)} />;
    })}</div>
  );
}
export function DoPredio({ jogo, c, onde }: Props & { onde: Endereco }) {
  const p = c.areas[onde.area]?.[onde.lote];
  if (!p) return null;
  const { nome, frase, faz } = PREDIOS[p.tipo], maximo = nivelMaximo(c, p.tipo), sobe = precoDaMelhoria(c, onde.area, p), dono = moradorDe(c, p), remendo = precoDoRemendo(p), mora = abriga(p), titulo = p.tipo === 'casa' ? CASAS[p.modelo].nome : nome, semVenda = naoVende(c, p);
  return (
    <>
      <Cabeca cara={<span className="cara"><Figura nome={p.tipo === 'casa' ? p.modelo : p.tipo} tam={42} /></span>} titulo={titulo} abaixo={`${nomeDoLote(onde, c.aberta)}, nível ${p.nivel}${p.nivel < maximo ? ` de ${maximo}` : ''}`} />
      {p.quebrado ? <p><b>Em pedaços, trabalha pela metade.</b> Toque na construção: {marteladas(p)} marteladas e {numero(remendo.quanto)} de sucata resolvem.</p>
        : p.desligada ? <p><b>Desligada.</b> Agora só cabe uma mineradora por cidade. Esta pode ser vendida pelo valor inteiro.</p>
        : <Efeito frase={p.tipo === 'casa' ? CASAS[p.modelo].frase : frase} faz={p.tipo === 'mineradora' ? `${ritmo(escavaPorHora(p.nivel, true))} de sucata por hora, ${ritmo(escavaPorHora(p.nivel, false))} com o jogo fechado, até ${numero(cacamba(p.nivel))}.` : p.tipo === 'torre' ? `Acha um monte de ${rende(c, onde.area, p, p.nivel)}.` : p.tipo === 'quartel' ? `Escudo contra a Snow por ${duracao(escudoInteiro(c))}, na cidade inteira.` : dono ? `Mora ${dono.nome}. Paga ${rende(c, onde.area, p, p.nivel, dono)}.` : faz} />}
      {dono && jogo.estado.lugar !== 'casa' && <button className="tecla sobe" onClick={() => jogo.entrarNaCasa(onde)}><CaraDe tipo={dono.tipo} /><span><b>Entrar na casa</b><small>Cômodos, imposto, mudar e mandar embora</small></span></button>}
      {mora && !dono && <p className="miudo">{p.vago && p.vago > c.relogio ? `A fama do prefeito se espalhou: ninguém chega sozinho por mais ${duracao(p.vago - c.relogio)}. Mudar um morador para cá pode ser agora.` : 'Vazia. Com a oficina pronta, alguém aparece em até 1 minuto.'}</p>}
      {p.tipo === 'quartel' && !p.quebrado && <Tropa jogo={jogo} c={c} />}
      {p.tipo === 'mineradora' && !p.desligada && temForno(c) && <Alavanca jogo={jogo} c={c} onde={onde} p={p} />}
      {!p.quebrado && !p.desligada && (sobe || !(p.nivel >= maximo && p.tipo === 'barraco')) && <>
        {sobe && <AgoraEDepois agora={rende(c, onde.area, p, p.nivel, dono)} depois={rende(c, onde.area, p, p.nivel + 1, dono)} />}
        <Fazer jogo={jogo} porque={naoMelhora(c, { ...onde, predio: p })} figura="subir" nome={`Melhorar para o nível ${p.nivel + 1}`} depois={rende(c, onde.area, p, p.nivel + 1, dono)} preco={sobe} aoTocar={() => jogo.melhorar(onde)} />
      </>}
      {mora && !p.quebrado && <details open={p.tipo === 'barraco'}><summary>{p.tipo === 'barraco' ? 'Virar casa de verdade' : 'Trocar de modelo'}</summary><p className="miudo">Paga só a diferença. Nível, reformas e morador continuam.</p><Modelos jogo={jogo} c={c} onde={onde} p={p} dono={dono} /></details>}
      {semVenda ? <p className="miudo">{semVenda}</p> : <button className="elo" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'vender', onde }); }}><Figura nome="vender" tam={20} />Vender</button>}
    </>
  );
}
/** Mostra quanto volta e para onde vai cada coisa, antes de confirmar. */
export function Vender({ jogo, c, onde }: Props & { onde: Endereco }) {
  const p = c.areas[onde.area]?.[onde.lote];
  if (!p) return null;
  const v = valorDeVenda(p), dono = moradorDe(c, p), nome = p.tipo === 'casa' ? CASAS[p.modelo].nome : PREDIOS[p.tipo].nome, trastes = p.utensilios.filter(Boolean).length;
  return (
    <>
      <Cabeca cara={<span className="cara"><Figura nome="vender" tam={40} /></span>} titulo={`Vender: ${nome}`} abaixo={nomeDoLote(onde, c.aberta)} />
      <p className="sobra">Você recebe: {v.sucata > 0 && <Valor n={v.sucata} moeda="sucata" mais />}{v.bolinhas > 0 && <Valor n={v.bolinhas} mais />}{!v.sucata && !v.bolinhas && 'nada'}</p>
      <p>{p.desligada ? 'O valor inteiro, porque foi a regra que mudou.' : 'Metade do que foi gasto, contando melhorias e reformas.'}</p>
      {dono && <p>{dono.nome} não some: vai para uma casa vaga ou espera na oficina, sem pagar.{dono.pet && ` ${dono.pet.nome} vai junto.`}</p>}
      {trastes > 0 && <p>{trastes === 1 ? 'O utensílio volta' : 'Os utensílios voltam'} para o estoque.</p>}
      {p.tipo === 'quartel' && <p className="falta">Sem quartel não há escudo. Os soldados esperam o próximo.</p>}
      <div className="acoes"><button className="tecla" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'predio', onde }); }}>Desistir</button><button className="tecla principal" onClick={() => jogo.vender(onde)}><Figura nome="vender" />Vender</button></div>
    </>
  );
}

/** Mineradora com forno: dois lados, e a tela mostra o número de verdade. */
function Alavanca({ jogo, c, onde, p }: Props & { onde: Endereco; p: Predio }) {
  const vidro = vidroPorHora(c, p.nivel, true);
  return (
    <div className="alavanca" role="group" aria-label="Alavanca do forno">
      <button className="tecla" aria-pressed={!p.forno} onClick={() => p.forno && jogo.virarAlavanca(onde)}><Figura nome="sucata" tam={30} /><b>Guardar sucata</b><small>{ritmo(escavaPorHora(p.nivel, true))} por hora</small></button>
      <button className="tecla" aria-pressed={!!p.forno} onClick={() => !p.forno && jogo.virarAlavanca(onde)}><Figura nome="forno" tam={30} /><b>Derreter vidro</b><small>Rende {ritmo(vidro)} {vidro === 1 ? 'bolinha' : 'bolinhas'} por hora</small></button>
      <p className="miudo">Derretendo, não junta sucata. No máximo 5% do imposto da cidade.</p>
    </div>
  );
}
const ateAs = (t: number): string => { const h = horaDe(Date.now() + t); return h.charAt(0).toUpperCase() + h.slice(1); };
const bairro = (a: AreaId): string => NOME_DA_AREA[a];
/** O quartel numa tela só: o escudo, os soldados e os postos. Tudo volta para cá. */
function Tropa({ jogo, c }: Props) {
  const resta = escudoResta(c), inteiro = escudoInteiro(c), recarga = precoDaRecarga(c), vagas = Math.max(0, lotacao(c) - c.tropa.length), abre = (f: Ficha) => () => { jogo.motor.tocar('clique'); jogo.abrirFicha(f); }, posto: Preco = { quanto: QUARTEL.posto, moeda: 'sucata' }, falta = faltaPagar(c, posto), paga = recarga && recarga.quanto > 0 ? faltaPagar(c, recarga) : null;
  return (
    <div className="quartel">
      <h3><i>1</i>Escudo da cidade</h3>
      <div className={`escudo-grande${resta ? '' : ' caiu'}`}><Figura nome={resta ? 'escudo' : 'escudoRachado'} tam={36} /><span><b>{resta ? `Até ${ateAs(resta).replace('Às ', '')}` : c.tropa.length ? 'O escudo caiu' : 'Sem soldado, sem escudo'}</b><i className="barra"><i style={{ width: `${inteiro ? (100 * resta) / inteiro : 0}%` }} /></i></span>
        {c.tropa.length > 0 && <button className="tecla principal pequena" disabled={!recarga || !!paga} onClick={() => jogo.recarregar()}>{recarga ? <>Recarregar: {recarga.quanto}<Figura nome="sucata" tam={18} /></> : 'Cheio'}</button>}</div>
      <p className="miudo">{paga ? `${paga.texto}. ` : ''}{resta ? 'Vale na cidade inteira. A Snow vem, brinca e sai sem levar nada.' : c.tropa.length ? 'Sem munição, a Snow rouba até você recarregar.' : 'O primeiro soldado já entra com o escudo cheio.'}</p>
      <h3><i>2</i>Soldados</h3>
      <ul className="fila">
        {c.tropa.map((s) => <li key={s.id}><CaraDe tipo="soldado" /><span><b>{s.nome}</b><small><Figura nome={s.arma} tam={16} /> {ARMAS[s.arma].nome}{s.posto ? `. Guarda: ${bairro(s.posto)}` : '. No quartel, sem posto'}</small></span><button className="tecla pequena" onClick={abre({ tipo: 'soldado', id: s.id })}>{s.arma === 'tenis' ? 'Treinar' : 'Trocar'}</button></li>)}
        {vagas > 0 && <li><span className="cara falta-um">?</span><span><b>{vagas === 1 ? 'Falta um' : `Cabem mais ${vagas}`}</b><small>Dois por caixa aberta.</small></span><button className="tecla pequena principal" onClick={() => jogo.levar({ a: 'oficina', tipo: 'soldado' })}>Fabricar</button></li>}
      </ul>
      <h3><i>3</i>Postos</h3>
      <ul className="fila">
        {caixasAbertas(c).map((a) => { const tem = c.postos.includes(a), n = daGuarda(c, a).length; return (
          <li key={a}><span className="cara"><Figura nome={tem ? 'posto' : 'duvida'} tam={34} /></span><span><b>{bairro(a)}</b><small>{!tem ? falta ? falta.texto : 'Sem posto de guarda' : n ? `${n} de ${QUARTEL.porPosto} soldados` : 'Vazio'}</small></span>
            {!tem ? <button className="tecla pequena" disabled={!!falta} onClick={() => jogo.erguerPosto(a)}>Erguer: {QUARTEL.posto}<Figura nome="sucata" tam={18} /></button> : n < QUARTEL.porPosto && c.tropa.length > n ? <button className="tecla pequena principal" onClick={abre({ tipo: 'mandar', area: a })}>Mandar</button> : <button className="tecla pequena" onClick={() => jogo.verPosto(a)}>Ver</button>}</li>); })}
      </ul>
      {c.tropa.length > 0 && jogo.estado.lugar !== 'casa' && <button className="tecla sobe" onClick={() => jogo.entrarNaCasa(achar(c, 'quartel')!)}><CaraDe tipo="soldado" /><span><b>Entrar no quartel</b><small>O mapa da guerra, o beliche e o patinho com medalha</small></span></button>}
    </div>
  );
}
/** O caminho de volta ao quartel, no alto de toda tela que sai dele. */
const Volta = ({ jogo }: { jogo: Jogo }) => <button className="elo volta" onClick={() => { jogo.motor.tocar('clique'); jogo.voltarAoQuartel(); }}><Figura nome="voltar" tam={18} />Quartel</button>;
/** Quem vai para este posto. Um toque manda. */
export function Mandar({ jogo, c, area }: Props & { area: AreaId }) {
  return (
    <>
      <Volta jogo={jogo} />
      <Cabeca cara={<span className="cara"><Figura nome="posto" tam={40} /></span>} titulo={`Quem guarda: ${bairro(area)}?`} abaixo={`${daGuarda(c, area).length} de ${QUARTEL.porPosto} soldados`} />
      <ul className="fila">{[...c.tropa].filter((s) => s.posto !== area).sort((a, b) => Number(!!a.posto) - Number(!!b.posto)).map((s) => <li key={s.id}><CaraDe tipo="soldado" /><span><b>{s.nome}</b><small>{s.posto ? `Sai de: ${bairro(s.posto)}` : 'Está no quartel, polindo a tampinha'}</small></span><button className="tecla principal pequena" onClick={() => jogo.mandar(s.id, area)}>Mandar</button></li>)}</ul>
    </>
  );
}
/** Trocar o tiro de um soldado. Dá para mudar quando quiser. */
export function DoSoldado({ jogo, c, id }: Props & { id: number }) {
  const s = c.tropa.find((x) => x.id === id), preco: Preco = { quanto: QUARTEL.treino, moeda: 'sucata' };
  if (!s) return <><h2>Fugiu do treino</h2><p>Ele já não está no quartel.</p></>;
  return (
    <>
      <Volta jogo={jogo} />
      <Cabeca cara={<CaraDe tipo="soldado" />} titulo={s.nome} abaixo={`Atira ${ARMAS[s.arma].nome.toLowerCase()}`} />
      <div className="obras">{LISTA_DE_ARMAS.map((a) => <Obra key={a} jogo={jogo} figura={<Figura nome={a} tam={40} />} nome={ARMAS[a].nome} frase={ARMAS[a].frase} faz={ARMAS[a].faz} preco={preco} cheio={s.arma === a ? 'É o tiro dele agora.' : undefined} porque={ensina(c, a) ? faltaPagar(c, preco) : { texto: `Precisa do quartel no nível ${ARMAS[a].nivel}`, leva: { a: 'quartel' } }} aoTocar={() => jogo.treinar(id, a)} />)}</div>
      <p className="miudo">Todos espantam a Snow do mesmo jeito. O que muda é a cena, e o que dá errado.</p>
    </>
  );
}

/** Outra caixa ao lado: mais seis lotes. */
export function DaCaixa({ jogo, c, area }: Props & { area: AreaId }) {
  const t = TEXTO_DA_CAIXA[area], preco = precoDaCaixa(c, area), pode = podeAbrirCaixa(c, area), porque: Porque | null = pode && preco ? faltaPagar(c, preco) : area === 'sapato' && !caixaCheia(c) ? { texto: 'Encha a primeira caixa antes', leva: { a: 'construir' } } : { texto: 'Abra as caixas anteriores primeiro', leva: null };
  if (c.areas[area]) return null;
  return (
    <>
      <Cabeca cara={<Caixinha area={area} />} titulo={t.nome} abaixo={t.marca} />
      <Efeito frase={t.frase} faz="Mais 6 lotes, em outro quarteirão. Quem mora na mesma caixa é vizinho: briga, faz festa e recebe o mecânico." />
      <Fazer jogo={jogo} porque={porque} figura="caixa" nome="Abrir a caixa" depois={`A cidade passa a ter ${6 * (Object.keys(c.areas).length + 1)} lotes`} preco={preco} aoTocar={() => jogo.abrirCaixa(area)} />
    </>
  );
}
/** A caixa em miniatura, com o papelão, a tinta e o detalhe dela. */
export const Caixinha = ({ area, fechada = false }: { area: AreaId; fechada?: boolean }) => { const t = TEXTO_DA_CAIXA[area]; return <span className={`cara caixinha${fechada ? ' fechada' : ''}`} style={{ '--papel': t.papel, '--tinta-dela': t.tinta, '--detalhe': t.detalhe } as React.CSSProperties}><i /><i /></span>; };

/** As bolinhas: de onde vêm e para que servem. */
export function Cofre({ jogo, c }: Props) {
  const renda = rendaPorHora(c), greve = c.moradores.filter((m) => m.greve).length, rica = predios(c).filter((x) => abriga(x.predio) && x.predio.guardado >= 1).sort((a, b) => b.predio.guardado - a.predio.guardado)[0];
  return (
    <>
      <Cabeca cara={<span className="cara"><Figura nome="gude" tam={36} /></span>} titulo={quantia(jogo.bolinhas, 'bolinhas')} abaixo={renda ? `O imposto rende ${ritmo(renda)} por hora` : 'Vêm do imposto dos moradores'} />
      <p>{c.prefeitura >= 3 ? 'Pagam tudo o que se constrói, melhora ou reforma.' : 'Reformam barraco, compram casa melhor e, da prefeitura 3 em diante, pagam todas as obras.'}</p>
      {greve > 0 && <p className="falta">{greve === 1 ? 'Um morador está em greve e não paga' : `${greve} moradores estão em greve e não pagam`}. <span>Volte ao imposto recomendado.</span></p>}
      {rica && <button className="tecla sobe" onClick={() => jogo.levar({ a: 'imposto', onde: rica })}><Figura nome="gude" tam={28} /><span><b>Ver onde recolher</b><small>{nomeDoLote(rica, c.aberta)} tem {numero(rica.predio.guardado)} na porta</small></span></button>}
      <p className="miudo">Uma não vira a outra: sucata é trabalho, bolinha é imposto.</p>
    </>
  );
}
/** A sucata aberta nos três tipos. */
export function Recursos({ jogo, c }: Props) {
  const cava = predios(c).filter((x) => x.predio.tipo === 'mineradora' && !x.predio.desligada && !x.predio.forno).reduce((s, x) => s + escavaPorHora(x.predio.nivel, true), 0);
  return (
    <>
      <Cabeca cara={<span className="cara"><Figura nome="sucata" tam={36} /></span>} titulo={`${numero(jogo.sucata)} de sucata`} abaixo={cava ? `A mineradora cava ${ritmo(cava)} por hora` : 'Está na grama, no monte e nos consertos'} />
      <div className="tipos-de-sucata">{MATERIAIS.map((m) => <span key={m}><Figura nome={m} tam={34} /><b>{numero(jogo.material(m))}</b><small>{NOME_DO_MATERIAL[m]}</small></span>)}</div>
      <p>{c.prefeitura >= 3 ? 'Serve para consertos, brinquedos, utensílios, presentes e munição.' : 'Constrói, melhora, conserta e fabrica. Os brinquedos pedem o tipo certo; o resto aceita qualquer um.'}</p>
      <button className="tecla sobe" onClick={() => jogo.levar({ a: 'sucata' })}><Figura nome="sucata" tam={28} /><span><b>Ver onde catar</b><small>Sempre aparece mais na grama</small></span></button>
    </>
  );
}

