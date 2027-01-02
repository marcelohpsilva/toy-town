// A mediação: dois balões, duas versões, e o prefeito no meio. Menos de vinte segundos, e um toque pula qualquer parte.
import { useEffect, useRef, useState } from 'react';
import type { Jogo } from '../jogo';
import type { Cidade } from '../regras/cidade';
import { DECISOES, PERSONAGENS, prefeitoDe, RESMUNGA } from '../regras/conteudo';
import { RELACAO } from '../regras/precos';
import { versoes } from '../regras/relacoes';
import { cartasDaBriga } from '../regras/saidas';
import { CaraDe, Figura } from './Figura';

/** Quanto dura cada parte, em milissegundos: a primeira fala, a segunda, a decisão e o resmungo. */
const PARTE = { primeira: 1500, decisao: 4200, resmungo: 3200 } as const;
type Cena = { a: { id: number; nome: string; tipo: Parameters<typeof CaraDe>[0]['tipo'] }; b: Cena['a']; falas: readonly [string, string]; quem: Parameters<typeof CaraDe>[0]['tipo']; decide: string | null; vez: number };

export function Mediacao({ jogo, c, de, em }: { jogo: Jogo; c: Cidade; de: number; em: number }) {
  // a cena fica guardada: depois da decisão a carta some, e a conversa ainda precisa terminar
  const cena = useRef<Cena | null>(null), [parte, setParte] = useState<'ouve' | 'escolhe' | 'decide' | 'fim'>('ouve'), [certo, setCerto] = useState<number | null>(null);
  if (!cena.current) {
    const a = c.moradores.find((m) => m.id === de), b = c.moradores.find((m) => m.id === em);
    if (a && b && cartasDaBriga(c, de, em).length) { const v = versoes(c, a, b), cara = (x: typeof v.de) => ({ id: x.id, nome: x.nome, tipo: x.tipo }); cena.current = { a: cara(v.de), b: cara(v.em), falas: v.falas, quem: c.prefeito ?? 'robo', decide: v.decide, vez: Math.floor(c.relogio / 1000) }; }
  }
  const x = cena.current, fechar = () => jogo.abrirFicha(null);
  useEffect(() => { if (x) { jogo.motor.tocar('papelCai'); jogo.falar(x.a.tipo, 'bravo'); } }, [jogo, x]);
  useEffect(() => {
    const segue = parte === 'ouve' ? () => setParte('escolhe') : parte === 'decide' ? () => setParte('fim') : parte === 'fim' ? fechar : null;
    if (!segue) return; const t = setTimeout(segue, parte === 'ouve' ? PARTE.primeira : parte === 'decide' ? PARTE.decisao : PARTE.resmungo); return () => clearTimeout(t);
  }, [parte]);
  useEffect(() => { if (!x) return; if (parte === 'escolhe') jogo.falar(x.b.tipo, 'bravo'); else if (parte === 'decide') jogo.falar(x.quem, 'feliz'); else if (parte === 'fim') jogo.falar(certo === x.a.id ? x.b.tipo : x.a.tipo, 'bravo'); }, [parte]);
  if (!x) return <><h2>Já passou</h2><p>Os dois fizeram as pazes no corredor. Ninguém sabe como.</p></>;
  const dar = (quem: Cena['a']) => { if (certo !== null) return; setCerto(quem.id); setParte('decide'); jogo.motor.tocar('martelada'); jogo.partida.mediar(quem.id, quem === x.a ? x.b.id : x.a.id); };
  const ganhou = certo === x.a.id ? x.a : x.b, perdeu = ganhou === x.a ? x.b : x.a, l = DECISOES[x.quem] ?? ['{certo} tem razão. Próximo!'], decisao = (x.decide ?? l[x.vez % l.length]).replaceAll('{certo}', ganhou.nome).replaceAll('{outro}', perdeu.nome);
  const pular = () => { if (parte === 'ouve') setParte('escolhe'); else if (parte === 'decide') setParte('fim'); else if (parte === 'fim') fechar(); };
  return (
    <div className="mediacao" onClick={pular}>
      <h2>Quem tem razão?<small>{x.a.nome} e {x.b.nome}, diante do prefeito</small></h2>
      <div className="versoes">
        {[x.a, x.b].map((q, i) => (
          <div key={q.id} className={i ? 'versao direita' : 'versao'} hidden={i === 1 && parte === 'ouve'}>
            <p>“{parte === 'fim' && q === perdeu ? RESMUNGA[q.tipo] : x.falas[i]}”</p>
            <span><CaraDe tipo={q.tipo} humor={certo === null ? 'bravo' : q === ganhou ? 'feliz' : 'bravo'} /><b>{q.nome}</b></span>
          </div>
        ))}
      </div>
      {certo === null
        ? <div className="acoes razoes">{[x.a, x.b].map((q) => <button key={q.id} className="tecla principal" onClick={(e) => { e.stopPropagation(); dar(q); }} aria-label={`${q.nome} tem razão`}><CaraDe tipo={q.tipo} /><span>{PERSONAGENS[q.tipo].artigo === 'a' ? 'Ela' : 'Ele'} tem razão</span></button>)}</div>
        : <div className="decisao" role="status"><CaraDe tipo={x.quem} /><span><small>{prefeitoDe(x.quem) ? 'O prefeito decide' : 'A prefeitura decide'}</small>{decisao}</span></div>}
      <p className="miudo">{certo === null ? 'Qualquer resposta fecha a carta e vale a mesma coisa. Quem perde só resmunga.' : <><Figura nome="coracao" tam={18} /> Relação dos dois: +{RELACAO.mediacao}. Carta fechada.</>}</p>
    </div>
  );
}
