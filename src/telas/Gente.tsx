// As fichas de quem mora na cidade: escolher a casa, mudar, mandar embora, classe, amizades, presentes, pets, filhotes e a festa dos quatro.
import { useState } from 'react';
import type { Jogo } from '../jogo';
import { casaDe, impostoCobrado, melhorias, moradias, moradorDe, nivelInteiro, type Cidade, type Endereco, type Erguido, type Morador } from '../regras/cidade';
import { naoMuda, naoSai, seSair, trava } from '../regras/casa';
import { FUNCOES } from '../regras/conteudo/pessoas';
import { esperaDoRumo, podeEscolher, trabalha } from '../regras/trabalho';
import { faltaParaSubir } from '../regras/classes';
import { aparelhoDe, BRINQUEDOS, LISTA_DE_TAREFAS, TAREFAS, CASAS, comArtigo, LISTA_DE_PETS, NOME_DA_AREA, NOME_DA_CLASSE, PERSONAGENS, PETS, PREDIOS, PREFERIDO, VISITA_DOS_PETS, type Tipo } from '../regras/conteudo';
import { casasDoFilhote, classeDoFilhote, cresceu, oficios } from '../regras/filhotes';
import { quarteto } from '../regras/festas';
import { faltaPagar } from '../regras/guia';
import { agradoDoPet, carinha, daCaixa, petAtivo, petsAtivos, pronome } from '../regras/humor';
import { mesmo } from '../regras/mapa';
import { cabePet, escolhendoPet } from '../regras/pets';
import { BANCO, CHEGADA, CLASSES, EXIGENTE, FILHOTE, HUMOR, MODELOS, PET, DIA, RELACAO, VIZINHOS, type AreaId } from '../regras/precos';
import { nivelDe, nomeDaRelacao, podePresentear, podeTarefa, proximoDegrau, temAparelho, valor } from '../regras/relacoes';
import { cartasDaBriga } from '../regras/saidas';
import { alcanceDoMecanico } from '../regras/vida';
import { Cabeca, Efeito, Fazer, juntas } from './Comum';
import type { NomeDaFigura } from '../nucleo/figuras';
import { CaraDe, duracao, Figura, ritmo } from './Figura';
import { nomeDoLote } from './Obras';

type Props = { jogo: Jogo; c: Cidade };
const FIGURA_DA_TAREFA = { plantar: 'quintal', consertar: 'cerca', pintar: 'tintas' } as const;
type DoMorador = Props & { id: number };
const HUMOR_DA = { brava: 'bravo', feliz: 'feliz', neutra: undefined } as const;
const nomeDaCasa = (x: Erguido): string => (x.predio.tipo === 'casa' ? CASAS[x.predio.modelo].nome : PREDIOS[x.predio.tipo].nome);

/** Uma casa da lista: a carinha que ele faria, o porquê e, se não puder, o cadeado com o motivo. */
function Opcao({ jogo, c, b, x, escolhida, motivo, aoTocar }: Props & { b: Morador; x: Erguido; escolhida: boolean; motivo: string | null; aoTocar: () => void }) {
  const outro = moradorDe(c, x.predio), k = carinha(c, b, x, b.id);
  return (
    <button className={`obra opcao-de-casa${escolhida ? ' escolhida' : ''}`} aria-pressed={escolhida} disabled={!!motivo} onClick={() => { jogo.motor.tocar('toco', { vol: 0.7, tom: 4 }); aoTocar(); }}>
      <span className={`carinha ${k.cara}`}><Figura nome={motivo ? 'cadeado' : k.cara === 'brava' ? 'bravo' : k.cara === 'feliz' ? 'feliz' : 'normal'} tam={34} /></span>
      <span><b>{nomeDaCasa(x)}<i>lote {x.lote + 1}</i></b><small>{motivo ?? k.porque}</small></span>
      {outro && !motivo && <span className="troca"><Figura nome="replay" tam={16} /><CaraDe tipo={outro.tipo} /></span>}
    </button>
  );
}
/** Onde ele vai morar: casa nova, mudança ou troca. Mudar é grátis, e a carinha aparece antes de confirmar. */
export function Morar({ jogo, c, id, onde }: DoMorador & { onde: Endereco | null }) {
  const b = (c.moradores.find((m) => m.id === id) ?? c.esperando.find((m) => m.id === id)), de = casaDe(c, id);
  if (!b) return <><h2>Já não está aqui</h2><p>Mudou de ideia no caminho.</p></>;
  const casas = moradias(c).filter((x) => x.predio.morador !== id && (de || x.predio.morador === null)), nao = (x: Erguido): string | null => { if (!de) return trava(b, x.predio); const n = naoMuda(c, id, x); return n && 'motivo' in n ? n.motivo : null; };
  const x = casas.find((y) => onde && mesmo(y, onde)), outro = x && moradorDe(c, x.predio), caixas = [...new Set(casas.map((y) => y.area))].sort((p, q) => Number(q === c.aberta) - Number(p === c.aberta)), nota = (y: Erguido) => (nao(y) ? 9 : { feliz: 0, neutra: 1, brava: 2 }[carinha(c, b, y, id).cara]) + (y.predio.morador === null ? 0 : 3);
  const cuida = b.tipo === 'mecanico' && x ? alcanceDoMecanico(c, x).filter((y) => y.predio.morador !== null && y.predio.morador !== id).length : 0, pede = x ? Math.max(0, (x.predio.tipo === 'casa' ? MODELOS[x.predio.modelo].espera : 0) - melhorias(x.predio)) : 0;
  const bichoFora = x && b.pet && (x.area !== de?.area && !cabePet(c, x) ? `Esta caixa já tem 2 pets. ${b.pet.nome} vai junto, mas dorme na porta, sem efeito, até abrir uma vaga.` : nivelInteiro(x.predio, 'quintal') < 2 ? `${b.pet.nome} vai junto, mas dorme na porta, sem efeito, até o quintal ser reformado.` : null);
  if (!casas.length) return (
    <>
      <Cabeca cara={<CaraDe tipo={b.tipo} />} titulo={b.nome} abaixo={de ? 'Não há outra casa' : 'Sem casa vaga na cidade'} />
      <p>{de ? 'Construa mais uma, e ele pode mudar de graça.' : podeEscolher(b.tipo) ? 'Ele mora na vaga da oficina até haver casa. Não paga imposto, não vai embora, e ninguém mais chega enquanto isso.' : `Fica no banco até haver casa. Cabem ${BANCO}, e ninguém no banco paga imposto.`}</p>
      <div className="acoes"><button className="tecla principal" onClick={() => { jogo.motor.tocar('clique'); jogo.irConstruir(); }}><Figura nome="construir" />Construir uma casa</button></div>
    </>
  );
  return (
    <>
      <Cabeca cara={<CaraDe tipo={b.tipo} humor={x ? HUMOR_DA[carinha(c, b, x, id).cara] : undefined} />} titulo={de ? `Mudar ${b.nome}` : `Onde ${b.nome} vai morar?`} abaixo={de ? 'É grátis. Felicidade, greve, classe, pet e filhote vão junto' : 'A carinha mostra como seria a vizinhança'} />
      {b.greve && <p className="miudo">Mudar não acaba com a greve. Só o imposto recomendado acaba.</p>}
      <div className="lista-de-casas">{caixas.map((a) => <div key={a} className="obras"><h3>{NOME_DA_AREA[a]}</h3>{casas.filter((y) => y.area === a).sort((p, q) => nota(p) - nota(q)).map((y) => <Opcao key={y.lote} jogo={jogo} c={c} b={b} x={y} escolhida={y === x} motivo={nao(y)} aoTocar={() => { jogo.cidadeEmCena.irPara(y.area); jogo.abrirFicha({ tipo: 'morar', id, onde: { area: y.area, lote: y.lote } }); }} />)}</div>)}</div>
      {x && <div className="confirma">
        {(outro || pede > 0 || bichoFora || b.tipo === 'mecanico') && <p className="miudo">{outro && `${outro.nome} vai para ${nomeDoLote(de!, c.aberta).toLowerCase()}. `}{pede > 0 && `Casa exigente: faltam ${pede} melhorias, −${pede * -EXIGENTE} de felicidade. `}{b.tipo === 'mecanico' && `Daqui ele cuida de ${cuida === 1 ? 'uma casa' : `${cuida} casas`} desta caixa. `}{bichoFora}</p>}
        <div className="acoes"><button className="tecla principal" onClick={() => jogo.morar(id, { area: x.area, lote: x.lote })}><Figura nome={outro ? 'replay' : 'casa'} />{outro ? `Trocar com ${outro.nome}` : de ? 'Mudar para cá' : 'Morar aqui'}</button></div>
      </div>}
    </>
  );
}

/** Morador ou trabalhador, lado a lado, com o imposto e a função de cada um. Serve à chegada e à troca, que é grátis uma vez por dia. */
export function Rumo({ jogo, c, id }: DoMorador) {
  const b = c.moradores.find((m) => m.id === id) ?? c.esperando.find((m) => m.id === id), f = b && FUNCOES[b.tipo];
  if (!b || !f) return null;
  const x = casaDe(c, id), falta = x ? esperaDoRumo(c, b) : 0, agora = x || b.rumo ? (trabalha(b) ? 'trabalhador' : 'morador') : null, modelo = x ?? moradias(c).find((y) => y.predio.morador === null && !trava(b, y.predio)) ?? null, paga = (rumo: 'morador' | 'trabalhador') => (modelo ? `${ritmo(impostoCobrado(modelo.area, modelo.predio, { ...b, rumo }))} por hora${x ? '' : ', na casa vaga'}` : rumo === 'morador' ? 'Imposto inteiro' : 'Metade do imposto');
  const Lado = (rumo: 'morador' | 'trabalhador', nome: string, figura: NomeDaFigura, faz: string, jeito: string) => <button key={rumo} className={`tecla rumo${agora === rumo ? ' atual' : ''}`} disabled={agora === rumo && !!x} aria-pressed={agora === rumo} onClick={() => jogo.escolherRumo(id, rumo)}><i>{rumo === 'morador' ? 'Só mora' : 'Mora e trabalha'}</i><Figura nome={figura} tam={34} /><b>{nome}</b><span className="paga"><Figura nome="gude" tam={17} />{paga(rumo)}</span><small>{faz}</small><small className="mania">{jeito}</small>{agora === rumo && x && <em>Agora</em>}</button>;
  return (
    <>
      <Cabeca cara={<CaraDe tipo={b.tipo} humor="feliz" />} titulo={x ? `O rumo de ${b.nome}` : `O que ${b.nome} vai ser?`} abaixo={falta > 0 ? `Já trocou hoje. Pode trocar de novo em ${duracao(falta)}` : 'Dá para trocar depois, de graça, uma vez por dia'} />
      <div className={`rumos${falta > 0 ? ' travados' : ''}`}>{Lado('morador', 'Morador', 'casa', b.tipo === 'palhaco' ? 'Paga o imposto inteiro e alegra os vizinhos' : 'Paga o imposto inteiro', 'Não faz nada. Faz isso muito bem.')}{Lado('trabalhador', f.nome, 'chave', f.efeito, f.jeito)}</div>
      <p className="miudo">{x ? 'A ajuda vale na caixa onde ele mora e não soma com outro igual.' : 'Os dois precisam de uma casa. A ajuda vale na caixa onde ele morar.'}</p>
    </>
  );
}
/** As consequências vêm antes do sim. */
export function Embora({ jogo, c, id }: DoMorador) {
  const nao = naoSai(c, id), d = seSair(c, id), m = c.moradores.find((x) => x.id === id);
  if (!m || !d) return null;
  if (nao) return <><Cabeca cara={<CaraDe tipo={m.tipo} />} titulo={`${m.nome} fica`} /><p>{nao}</p></>;
  const junto = [d.pet, d.filhote].filter((x): x is string => !!x);
  return (
    <>
      <Cabeca cara={<CaraDe tipo={m.tipo} humor="bravo" />} titulo={`Mandar ${m.nome} embora?`} abaixo={BRINQUEDOS[m.tipo].nome} />
      <ul className="fila contas-do-despejo">
        <li><span className="cara"><Figura nome={d.trabalhador ? 'chave' : 'mala'} tam={32} /></span><span><b>{d.trabalhador ? 'Volta para a oficina' : 'Sai da cidade de vez'}</b><small>{d.trabalhador ? 'Fica guardado, com a mesma felicidade. Pode receber outra casa depois, sem custo.' : junto.length ? `${juntas(junto)} ${junto.length > 1 ? 'vão' : 'vai'} junto.` : `Leva a trouxinha e a mágoa.`}</small></span></li>
        {d.trabalhador && junto.length > 0 && <li><span className="cara"><Figura nome="coracao" tam={32} /></span><span><b>{juntas(junto)}</b><small>Continua com ele na oficina.</small></span></li>}
        {d.amigos.length > 0 && <li><span className="cara"><Figura nome="bravo" tam={32} /></span><span><b>{juntas(d.amigos.map((x) => x.nome))}</b><small>{d.amigos.length > 1 ? 'São amigos dele e perdem' : 'É amigo dele e perde'} {Math.abs(d.pontos)} de felicidade.</small></span></li>}
        {d.festejam.length > 0 && <li><span className="cara"><Figura nome="festa" tam={32} /></span><span><b>{juntas(d.festejam.map((x) => x.nome))}</b><small>{d.festejam.length > 1 ? 'Vão' : 'Vai'} comemorar na janela.</small></span></li>}
        <li><span className="cara"><Figura nome="casa" tam={32} /></span><span><b>A casa fica vaga por {duracao(CHEGADA.fama)}</b><small>A fama do prefeito se espalha, e ninguém chega sozinho antes disso. Mudar outro morador para lá pode ser na hora.</small></span></li>
      </ul>
      <div className="acoes"><button className="tecla principal" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha(null); }}>Deixar ficar</button><button className="tecla perigo" onClick={() => jogo.mandarEmbora(id)}><Figura nome="tchau" />Mandar embora</button></div>
    </>
  );
}

const sinal = (v: number): string => (v > 0 ? `+${v}` : String(v).replace('-', '−'));
const nivelCss = (v: number) => (v >= RELACAO.melhor ? 'melhor' : nivelDe(v));
/** A régua da dupla, com uma marca em cada degrau. */
const Regua = ({ v }: { v: number }) => <i className="regua" role="img" aria-label={`Relação ${sinal(v)}, de −100 a 100`}>{[RELACAO.desafeto, RELACAO.amigo, RELACAO.melhor].map((n) => <s key={n} style={{ left: `${(n + 100) / 2}%` }} />)}<i style={{ left: `${(v + 100) / 2}%` }} /></i>;
/** Vizinhos de quem: como ele anda com cada um, e o botão que leva às formas de melhorar. */
export function Relacoes({ jogo, c, id }: DoMorador) {
  const m = c.moradores.find((x) => x.id === id), x = casaDe(c, id);
  if (!m || !x) return null;
  const viz = daCaixa(c, x.area).map((y) => y.m).filter((q) => q.id !== id).sort((a, b) => valor(c, m, a) - valor(c, m, b)), teto = m.classe === 3;
  return (
    <>
      <Cabeca cara={<CaraDe tipo={m.tipo} />} titulo={`Vizinhos de ${m.nome}`} abaixo={PERSONAGENS[m.tipo].jeito} />
      {!viz.length && <p>Mora sozinho nesta caixa. Paz absoluta, tédio também.</p>}
      <ul className="fila relacoes">{viz.map((q) => {
        const v = Math.round(valor(c, m, q)), n = nivelCss(v), ruim = v < RELACAO.amigo;
        return <li key={q.id}><CaraDe tipo={q.tipo} humor={v >= RELACAO.amigo ? 'feliz' : v <= RELACAO.desafeto ? 'bravo' : undefined} /><span><b>{q.nome}</b><small className={n}>{nomeDaRelacao(v)}, {sinal(v)}</small><Regua v={v} /></span>
          <button className={`tecla pequena${ruim ? ' principal' : ''}`} aria-label={`${ruim ? 'Melhorar' : 'Ver'} a relação com ${q.nome}`} onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'vizinho', id, com: q.id }); }}>{ruim ? 'Melhorar' : 'Ver'}</button></li>;
      })}</ul>
      <div className="classe-dele"><Figura nome="classe" tam={30} /><span><b>Classe {NOME_DA_CLASSE[m.classe]}</b>{!teto && <i className="barra"><i style={{ width: `${(100 * m.alegre) / CLASSES.sobe}%` }} /></i>}<small>{teto ? 'A mais alta. Mora em qualquer casa e nunca desce.' : m.humor >= HUMOR.festa ? `Sobe em ${duracao(faltaParaSubir(m))} se continuar em festa. A próxima mora em casa melhor e paga mais.` : `Sobe depois de 3 dias com ${HUMOR.festa} de felicidade ou mais. ${m.humor < HUMOR.normal ? 'Bravo, a contagem recomeça.' : 'Agora a contagem está parada.'}`}</small></span></div>
    </>
  );
}
/** Uma dupla: onde está, quanto falta, por que mudou e tudo o que dá para fazer hoje. */
export function DoVizinho({ jogo, c, id, com }: DoMorador & { com: number }) {
  const a = c.moradores.find((m) => m.id === id), b = c.moradores.find((m) => m.id === com), [tarefa, setTarefa] = useState(false);
  if (!a || !b) return <><h2>Mudou-se</h2><p>Um dos dois já não mora aqui. Problema resolvido, de certa forma.</p></>;
  const v = Math.round(valor(c, a, b)), d = c.relacoes[`${Math.min(id, com)}-${Math.max(id, com)}`], degrau = proximoDegrau(v), ap = aparelhoDe(a.tipo, b.tipo), briga = cartasDaBriga(c, id, com).length > 0, hoje = d?.mudou && c.relogio - d.mudou.quando < DIA ? d.mudou : null, clique = () => jogo.motor.tocar('clique');
  const presente = { quanto: RELACAO.precoDoPresente, moeda: 'sucata' } as const, aparelho = { quanto: RELACAO.aparelho.preco, moeda: 'sucata' } as const, amanha = (t: string) => ({ texto: t, leva: null });
  return (
    <>
      <button className="elo volta-vizinhos" onClick={() => { clique(); jogo.abrirFicha({ tipo: 'relacoes', id }); }}>Todos os vizinhos de {a.nome}</button>
      <div className="dupla"><CaraDe tipo={a.tipo} /><span><b className={nivelCss(v)}>{nomeDaRelacao(v)}</b><Regua v={v} /><small>{degrau ? `${sinal(v)}. Faltam ${degrau.falta} para virarem ${degrau.vira}.` : `${sinal(v)}. Não dá para ficar melhor. Dá para ficar barulhento.`}</small></span><CaraDe tipo={b.tipo} /></div>
      {hoje && <p className="mudou-hoje"><b>{sinal(Math.round(hoje.quanto))}:</b> {hoje.porque}</p>}
      <h3>Com {b.nome}, hoje</h3>
      {briga && <Fazer jogo={jogo} porque={null} figura="prefeitura" nome="Mediação do prefeito" depois={`+${RELACAO.mediacao}. Você escolhe quem tem razão`} gratis aoTocar={() => { clique(); jogo.abrirFicha({ tipo: 'mediacao', de: id, em: com }); }} />}
      <Fazer jogo={jogo} porque={podePresentear(c, a, b) ? faltaPagar(c, presente) : amanha('Presente de hoje já foi')} figura="presente" nome="Presente" depois={`+${RELACAO.presente}. Vai ser o presente errado`} preco={presente} principal={!briga} aoTocar={() => jogo.presentear(id, com)} />
      {tarefa && podeTarefa(c, a, b) ? <div className="tarefas">{LISTA_DE_TAREFAS.map((t) => <button key={t} className="tecla" onClick={() => jogo.fazerJuntos(id, com, t)}><Figura nome={FIGURA_DA_TAREFA[t]} tam={34} /><b>{TAREFAS[t].nome}</b><small>{TAREFAS[t].faz}</small></button>)}</div>
        : <Fazer jogo={jogo} porque={podeTarefa(c, a, b) ? null : amanha('Tarefa de hoje já foi')} figura="lapis" nome="Tarefa juntos" depois={`+${RELACAO.tarefa}. Começa em briga e termina torta`} gratis principal={!briga} aoTocar={() => { clique(); setTarefa(true); }} />}
      {temAparelho(c, a, b) ? <p className="tem-aparelho"><Figura nome="certo" tam={22} /><span><b>{ap.nome}</b><small>“{ap.frase}” {ap.efeito}. +{RELACAO.aparelho.dia} por dia.</small></span></p>
        : <Fazer jogo={jogo} porque={faltaPagar(c, aparelho)} figura="chave" nome={ap.nome} depois={<>“{ap.frase}” {ap.efeito}. +{RELACAO.aparelho.dia} por dia</>} preco={aparelho} principal={false} aoTocar={() => jogo.aparelhar(id, com)} />}
      <p className="miudo">{v >= RELACAO.amigo ? 'Amigo não volta a ser inimigo. Nem precisa cuidar: eles cuidam.' : `Desafeto na mesma caixa tira ${-VIZINHOS.desafeto} de felicidade de quem implica. Amigo dá +${VIZINHOS.amigo}, melhor amigo, +${VIZINHOS.melhor}.`}</p>
    </>
  );
}

/** Quatro malinhas na cerca, ou o bicho que já mora aqui. */
export function DoPet({ jogo, c, id }: DoMorador) {
  const m = c.moradores.find((x) => x.id === id), x = casaDe(c, id), [olha, setOlha] = useState<(typeof LISTA_DE_PETS)[number]>((m && PREFERIDO[m.tipo]?.pet) ?? 'cachorro');
  if (!m || !x) return null;
  if (m.pet) {
    const t = PETS[m.pet.tipo], ativo = petAtivo(c, x, m), pref = PREFERIDO[m.tipo]?.pet === m.pet.tipo;
    return (
      <>
        <Cabeca cara={<span className="cara"><Figura nome={m.pet.tipo} tam={40} /></span>} titulo={m.pet.nome} abaixo={`${t.nome} de ${m.nome}`} />
        <Efeito frase={t.frase} faz={<>+{agradoDoPet(m)} de felicidade{pref && ', porque é o preferido'}. {t.ajuda}</>} figura="coracao" />
        <p>{t.apronta} {t.resolve}</p>
        {pref && <p className="miudo">{PREFERIDO[m.tipo]!.cena}</p>}
        {!ativo && <p className="falta">Está dormindo na porta, sem efeito. <span>{nivelInteiro(x.predio, 'quintal') < 2 ? 'Reforme o quintal, e ele volta ao trabalho.' : 'Esta caixa já tem dois pets em atividade.'}</span></p>}
        {nivelInteiro(x.predio, 'quintal') < 2 && <Fazer jogo={jogo} porque={{ texto: 'Precisa do quintal reformado', leva: { a: 'comodo', onde: x, comodo: 'quintal' } }} figura="quintal" nome="Quintal" aoTocar={() => {}} />}
      </>
    );
  }
  if (!escolhendoPet(c, x, m)) return <><Cabeca cara={<CaraDe tipo={m.tipo} />} titulo="Sem pet por enquanto" /><p>{cabePet(c, x) ? 'Um quintal no nível 2 atrai quatro candidatos, de malinha.' : 'Esta caixa já tem 2 pets, e esse é o limite.'}</p></>;
  const t = PETS[olha], pref = PREFERIDO[m.tipo]?.pet === olha;
  return (
    <>
      <Cabeca cara={<CaraDe tipo={m.tipo} />} titulo={`Um pet para ${m.nome}`} abaixo={VISITA_DOS_PETS} />
      <div className="malinhas">{LISTA_DE_PETS.map((p) => <button key={p} className="tecla" aria-pressed={p === olha} aria-label={PETS[p].nome} onClick={() => { jogo.motor.tocar('clique'); setOlha(p); }}><Figura nome={p} tam={44} /><small>{PETS[p].nome}</small>{PREFERIDO[m.tipo]?.pet === p && <em><Figura nome="coracao" tam={16} /></em>}</button>)}</div>
      <Efeito frase={t.frase} faz={<>+{pref ? PET.preferido : PET.agrado} de felicidade{pref && `: é o preferido d${PERSONAGENS[m.tipo].artigo} ${PERSONAGENS[m.tipo].curto}`}. {t.ajuda}</>} figura="coracao" />
      <p className="miudo">{t.apronta} {t.resolve}</p>
      <button className="tecla principal sobe" onClick={() => jogo.adotar(id, olha)}><Figura nome={olha} tam={30} /><span><b>Ficar com {t.artigo} {t.nome.toLowerCase()}</b><small>É de graça e não come. Só apronta</small></span></button>
    </>
  );
}
/** Os dois que já moram nesta caixa. */
export function OsPets({ c, area }: Props & { area: AreaId }) {
  return (
    <>
      <h2>Pets da {NOME_DA_AREA[area]}</h2>
      <ul className="fila">{petsAtivos(c, area).map(({ x, m }) => <li key={m.id}><span className="cara"><Figura nome={m.pet!.tipo} tam={36} /></span><span><b>{m.pet!.nome}</b><small>De {m.nome}, no lote {x.lote + 1}. {PETS[m.pet!.tipo].ajuda}</small></span></li>)}</ul>
      <p className="miudo">Cabem dois em atividade por caixa. Dá para reformar o quintal mesmo assim: no nível 3 ele ganha churrasqueira.</p>
    </>
  );
}

/** O filhote de um dia, e depois a escolha do futuro dele. */
export function DoFilhote({ jogo, c, id }: DoMorador) {
  const m = c.moradores.find((x) => x.id === id), f = m?.filhote, [t, setT] = useState<Tipo | null>(null);
  if (!m || !f) return <><h2>Ninguém no berço</h2><p>Um quarto no nível 2 traz um filhote pelo correio, numa caixinha com furos.</p></>;
  if (!cresceu(c, m)) return (
    <>
      <Cabeca cara={<CaraDe tipo={m.tipo} />} titulo={f.nome} abaixo={`Filhote de ${m.nome}`} />
      <p>Apronta por um dia. Cresce em <b>{duracao(FILHOTE.cresce - (c.relogio - f.nasceu))}</b>, e aí você escolhe o futuro dele.</p>
      <p className="miudo">Se {m.nome} estiver com {HUMOR.festa} de felicidade nessa hora, o inquilino nasce uma classe acima.</p>
    </>
  );
  const casas = casasDoFilhote(c, m), lista = oficios(c);
  return (
    <>
      <Cabeca cara={<CaraDe tipo={m.tipo} />} titulo={`${f.nome} cresceu`} abaixo="Trabalhador ou inquilino? Os dois são de graça" />
      <h3>Inquilino, {comArtigo(m.tipo)} de classe {NOME_DA_CLASSE[classeDoFilhote(m)]}</h3>
      {casas.length ? <div className="fichas">{casas.map((x) => <button key={`${x.area}${x.lote}`} className="tecla pequena" onClick={() => jogo.encaminhar(id, { area: x.area, lote: x.lote })}><Figura nome={x.predio.tipo === 'casa' ? x.predio.modelo : 'barraco'} tam={24} />{nomeDoLote(x, c.aberta)}</button>)}</div> : <p>Sem casa vaga, vira o filho adulto que não sai do sofá. Reclama do wi-fi, não paga e não atrapalha. Enquanto isso, não vem outro filhote.</p>}
      <h3>Trabalhador da oficina</h3>
      <div className="fita">{lista.map((k) => <button key={k} aria-pressed={k === t} aria-label={BRINQUEDOS[k].nome} onClick={() => { jogo.motor.tocar('clique'); setT(k); }}><CaraDe tipo={k} /></button>)}</div>
      {t && <><Efeito frase={PERSONAGENS[t].jeito} faz={PERSONAGENS[t].faz} /><button className="tecla principal sobe" onClick={() => jogo.encaminhar(id, t)}><Figura nome="chave" tam={28} /><span><b>Virar {PERSONAGENS[t].curto}</b><small>Sem gastar sucata. Espera uma casa na oficina</small></span></button></>}
    </>
  );
}

/** Quatro que se dão bem fazem festa. A lista mostra quem já conta e quem atrapalha. */
export function Quarteto({ jogo, c, area }: Props & { area: AreaId }) {
  const q = quarteto(c, area), gente = daCaixa(c, area).map((y) => y.m), fora = gente.filter((m) => !q.quem.includes(m));
  return (
    <>
      <h2>A festa dos quatro<small>{NOME_DA_AREA[area]}</small></h2>
      <div className="mesa-de-quatro">{[0, 1, 2, 3].map((i) => { const m = q.quem[i]; return m ? <span key={i}><CaraDe tipo={m.tipo} humor={m.humor >= 40 ? 'feliz' : 'bravo'} /><small>{m.nome}</small></span> : <span key={i}><span className="cara falta-um">?</span><small>vago</small></span>; })}</div>
      <p><b>{q.falta}</b>{q.espera ? ` A próxima pode ser em ${duracao(q.espera)}.` : ''}</p>
      <p>Quatro da mesma caixa, com 40 ou mais de felicidade e sem desafeto entre eles: festa de +10 por um dia. Com churrasqueira em casa, +15 por dois dias, e os vizinhos ganham +5.</p>
      {fora.length > 0 && q.quem.length < 4 && <ul className="fila">{fora.map((m) => { const pior = q.quem.map((k) => ({ k, v: valor(c, m, k) })).sort((a, b) => a.v - b.v)[0], ruim = pior && pior.v <= RELACAO.paz; return <li key={m.id}><CaraDe tipo={m.tipo} /><span><b>{m.nome}</b><small>{ruim ? `Não se dá com ${pior.k.nome}. Presente e tarefa juntos ajudam.` : `Precisa que ${pronome(m)} fique mais feliz.`}</small></span><button className="tecla pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'relacoes', id: m.id }); }}>Ver</button></li>; })}</ul>}
    </>
  );
}
