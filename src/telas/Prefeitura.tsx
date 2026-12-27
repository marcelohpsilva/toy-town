// A prefeitura: quem manda, o que falta para subir, a eleição e o mapa da cidade inteira.
import { useState } from 'react';
import type { Jogo } from '../jogo';
import { AREAS, BAIRROS, CAIXAS } from '../regras/precos';
import { noTeto, promessa, subida, traz } from '../regras/prefeitura';
import { moradorDe, predios, rendaDoPredio, type Cidade } from '../regras/cidade';
import { BRINQUEDOS, CASAS, NOME_DO_BAIRRO, PREDIOS, PREFEITOS, prefeitoDe, TEXTO_DA_CAIXA, type Tipo } from '../regras/conteudo';
import { faltaPagar } from '../regras/guia';
import { petsAtivos } from '../regras/humor';
import { podeAbrirCaixa, precoDaCaixa } from '../regras/obras';
import { Cabeca, Fazer } from './Comum';
import { CaraDe, Figura, quantia, ritmo, Valor } from './Figura';
import { Caixinha } from './Obras';

type Props = { jogo: Jogo; c: Cidade };

/** "Quem manda aqui?" A primeira escolha tem os sete; as outras, três candidatos com promessas ruins. */
export function Eleicao({ jogo, c }: Props) {
  const primeira = !c.prefeito, lista: readonly Tipo[] = primeira ? PREFEITOS.map((p) => p.tipo) : c.eleicao ?? [], [t, setT] = useState<Tipo>(lista[0] ?? 'robo'), p = prefeitoDe(t);
  if (!lista.length || !p) return <><h2>Sem eleição</h2><p>A próxima vem quando a prefeitura subir de nível.</p></>;
  const atual = prefeitoDe(c.prefeito);
  return (
    <div className="quem-manda">
      <h2>{primeira ? 'Quem manda aqui?' : `Eleição da prefeitura ${c.prefeitura}`}</h2>
      <div className="candidato"><CaraDe tipo={t} /><h3>{BRINQUEDOS[t].nome}</h3><p className="mania">“{primeira ? p.frase : promessa(c, t)}”</p><p>{p.jeito}</p><p className="miudo">No gabinete: {p.gabinete.charAt(0).toLowerCase() + p.gabinete.slice(1)}</p></div>
      <div className="cabecas">{lista.map((k) => <button key={k} aria-pressed={k === t} aria-label={BRINQUEDOS[k].nome} onClick={() => { jogo.motor.tocar('clique'); setT(k); }}><CaraDe tipo={k} /></button>)}</div>
      <p className="miudo">O prefeito não muda os números do jogo. Só fala.</p>
      <button className="tecla eleger" onClick={() => jogo.eleger(t)}>Eleger</button>
      {atual && <button className="elo" onClick={() => jogo.eleger(null)}>Ficar com {BRINQUEDOS[atual.tipo].nome.toLowerCase()}</button>}
    </div>
  );
}

/** O nível, a lista do que falta, com o que já está marcado, e o que o próximo abre. */
export function DaPrefeitura({ jogo, c }: Props) {
  const s = subida(c), p = prefeitoDe(c.prefeito), atraso = s ? predios(c).filter((x) => !noTeto(c, x) && !x.predio.desligada).sort((a, b) => b.predio.nivel - a.predio.nivel) : [], certo = (sim: boolean) => <Figura nome={sim ? 'certo' : 'proibido'} tam={24} />;
  return (
    <>
      <Cabeca cara={<span className="cara"><Figura nome="prefeitura" tam={42} /></span>} titulo={`Prefeitura ${c.prefeitura}`} abaixo={p ? `Quem manda: ${BRINQUEDOS[p.tipo].nome.toLowerCase()}` : 'Sem prefeito'} />
      {p && <p className="mania">{p.gabinete}</p>}
      {!s ? <p>Não há mais para onde subir. O prefeito mandou fazer uma placa dizendo isso.</p> : (
        <>
          <h3>Para chegar ao nível {s.nivel}</h3>
          <ul className="checagem">
            <li className={s.podePagar ? 'ok' : ''}>{certo(s.podePagar)}<span><b>{quantia(s.preco.quanto, s.preco.moeda)}</b><small>{s.podePagar ? 'Já está no cofre.' : faltaPagar(c, s.preco)?.texto}</small></span></li>
            <li className={s.tem >= s.precisa ? 'ok' : ''}>{certo(s.tem >= s.precisa)}<span><b>{s.precisa} de {s.total} construções no nível {s.teto}</b><small>{s.tem >= s.precisa ? 'Tudo no lugar.' : `Hoje são ${s.tem}. Barraco, mineradora e torre param no 3, e já contam nele.`}</small></span></li>
          </ul>
          {s.tem < s.precisa && atraso.length > 0 && <div className="fichas">{atraso.slice(0, s.precisa - s.tem + 1).map((x) => <button key={`${x.area}${x.lote}`} className="tecla pequena" onClick={() => jogo.levar({ a: 'predio', onde: { area: x.area, lote: x.lote } })}><Figura nome={x.predio.tipo === 'casa' ? x.predio.modelo : x.predio.tipo} tam={24} />{x.predio.tipo === 'casa' ? CASAS[x.predio.modelo].nome : PREDIOS[x.predio.tipo].nome}, nível {x.predio.nivel}</button>)}</div>}
          <h3>O nível {s.nivel} abre</h3>
          <ul className="abre">{traz(s.nivel).map((l) => <li key={l}>{l}</li>)}</ul>
          <Fazer jogo={jogo} porque={s.tem < s.precisa ? { texto: s.precisa - s.tem === 1 ? 'Falta 1 construção no teto' : `Faltam ${s.precisa - s.tem} construções no teto`, leva: atraso[0] ? { a: 'predio', onde: { area: atraso[0].area, lote: atraso[0].lote } } : null } : faltaPagar(c, s.preco)} figura="prefeitura" nome={`Subir para o nível ${s.nivel}`} depois="E tem eleição" preco={s.preco} aoTocar={() => jogo.subirPrefeitura()} />
        </>
      )}
      {c.eleicao && <button className="tecla principal sobe" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'eleicao' }); }}><Figura nome="missoes" tam={28} /><span><b>Votar agora</b><small>Três candidatos, nenhuma promessa boa</small></span></button>}
      <p className="miudo">A prefeitura e a oficina não se vendem.</p>
    </>
  );
}

/** A cidade inteira: todas as caixas, abertas e por abrir. Tocar numa entra nela. */
export function CidadeInteira({ jogo, c }: Props) {
  const lista = CAIXAS, abertas = lista.filter((a) => c.areas[a]).length, minhas = <button className="tecla pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'cidades' }); }}><Figura nome="prateleira" tam={22} />Minhas cidades</button>;
  return (
    <>
      <h2>{c.nome}<small>{abertas} {abertas === 1 ? 'caixa aberta' : 'caixas abertas'}, {c.moradores.length} {c.moradores.length === 1 ? 'morador' : 'moradores'}</small></h2>
      <div className="mapa">{lista.map((a) => {
        const t = TEXTO_DA_CAIXA[a], lotes = c.areas[a], preco = precoDaCaixa(c, a), pode = podeAbrirCaixa(c, a), b = AREAS[a].bairro;
        if (!lotes) return (
          <button key={a} className={`quadra fechada${pode ? ' avenda' : ''}`} aria-label={`${t.nome}, fechada`} onClick={() => { if (preco) { jogo.motor.tocar('clique'); jogo.abrirFicha({ tipo: 'caixa', area: a }); } else jogo.levar({ a: 'prefeitura' }); }}>
            <Caixinha area={a} fechada /><b>{t.nome}</b>{preco ? <Valor n={preco.quanto} moeda={preco.moeda} /> : <small>{AREAS[a].abre === null && c.areas[lista.find((x) => AREAS[x].bairro === b)!] ? 'Grátis quando a vizinha encher' : `${NOME_DO_BAIRRO[b]}, prefeitura ${BAIRROS[b].desde}`}</small>}
          </button>
        );
        const gente = lotes.flatMap((p) => moradorDe(c, p) ?? []), cheios = lotes.filter(Boolean).length, greve = gente.some((m) => m.greve), renda = lotes.reduce((s, p) => s + (p ? rendaDoPredio(c, a, p) : 0), 0);
        return (
          <button key={a} className={`quadra${a === c.aberta ? ' aqui' : ''}`} style={{ '--papel': t.papel, '--detalhe': t.detalhe } as React.CSSProperties} aria-label={`${t.nome}, ${cheios} de 6 lotes`} onClick={() => jogo.irParaCaixa(a)}>
            <b>{t.nome}</b><span className="moradores">{gente.slice(0, 6).map((m) => <CaraDe key={m.id} tipo={m.tipo} />)}{!gente.length && <small>ninguém ainda</small>}</span>
            <small>{cheios} de 6 lotes{renda > 0 && `, ${ritmo(renda)} por hora`}</small>
            {greve && <em><Figura nome="greve" tam={18} /></em>}{!greve && petsAtivos(c, a).length > 0 && <em className="bom"><Figura nome={petsAtivos(c, a)[0].m.pet!.tipo} tam={18} /></em>}
          </button>
        );
      })}</div>
      <p className="miudo">A segunda caixa de cada bairro abre de graça quando a primeira enche.</p>
      <div className="acoes pe">{minhas}<button className="tecla pequena" onClick={() => { jogo.motor.tocar('clique'); jogo.verTutorial(); }}><Figura nome="duvida" tam={22} />Como se joga</button></div>
    </>
  );
}
