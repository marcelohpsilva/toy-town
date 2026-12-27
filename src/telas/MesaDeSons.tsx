// Mesa de sons: um botão por som e três votos. Quem decide o que tem graça é gente, não o código.
import { useEffect, useState } from 'react';
import type { Jogo } from '../jogo';
import { VOTOS, type Voto } from '../nucleo/caderno';
import { NOMES, receita, type Dono, type NomeSom } from '../som/receitas';
import { Cara, IconeTocar } from './icones';

const DONOS: Dono[] = ['Palhaço de mola', 'Robô de lata', 'Urso de pelúcia', 'Soldado', 'Mecânico', 'Boneca', 'Carrinho', 'Articulado', 'Massinha', 'Dinossauro', 'Vizinhança', 'Pets', 'Quartel', 'Prefeitura', 'Snow', 'Cidade', 'Consertos', 'Todo mundo', 'Quintal'];
const VISIVEIS = NOMES.filter((n) => !receita(n).oculto);
export const NOME_DO_VOTO: Record<Voto, string> = { engracado: 'engraçado', semgraca: 'sem graça', irritante: 'irritante' };
const RODADA = 10;

/** Próximos sons sem voto. Vozes primeiro, que é onde mora a graça, e nunca dois seguidos do mesmo dono enquanto der. */
export function sortearRodada(comVoto: (n: NomeSom) => boolean, sorte: () => number = Math.random): NomeSom[] {
  const filas = DONOS.map((d) => VISIVEIS.filter((n) => n !== 'musica' && receita(n).dono === d && !comVoto(n)).map((n) => ({ n, p: (receita(n).canal === 'vozes' ? 0 : 1) + (receita(n).baixo ? 1 : 0) + sorte() * 0.9 })).sort((x, y) => x.p - y.p).map((x) => x.n));
  const saida: NomeSom[] = [];
  while (saida.length < RODADA && filas.some((f) => f.length)) for (const f of filas) { const n = f.shift(); if (n && saida.length < RODADA) saida.push(n); }
  return saida;
}

/** Resumo em texto, para colar na conversa. */
export function resumo(jogo: Jogo): string {
  const { votos } = jogo.caderno, linhas = ['Mesa de sons do Toy Town'];
  for (const v of ['irritante', 'semgraca', 'engracado'] as Voto[]) {
    const l = VISIVEIS.filter((n) => votos[n]?.voto === v).map((n) => `${receita(n).nome}${votos[n].variacao ? ` (variação ${votos[n].variacao})` : ''}`);
    linhas.push(`${NOME_DO_VOTO[v]}: ${l.length ? l.join('; ') : 'nenhum'}`);
  }
  const faltam = VISIVEIS.filter((n) => !votos[n]).length;
  if (faltam) linhas.push(`sem voto: ${faltam}`);
  return linhas.join('\n');
}

async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* sem permissão: tenta do jeito antigo */ }
  const t = document.createElement('textarea');
  t.value = texto; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(t); t.select(); t.setSelectionRange(0, texto.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* nada a fazer */ }
  t.remove();
  return ok;
}

/** Um som por vez, com botões grandes. Votar já toca o próximo. */
function Rodada({ jogo, lista, aoTocar, aoFechar }: { jogo: Jogo; lista: NomeSom[]; aoTocar: (n: NomeSom) => number; aoFechar: () => void }) {
  const [i, setI] = useState(0), [v, setV] = useState(0), n = lista[i];
  // cada som novo já entra tocando
  useEffect(() => { if (lista[i]) setV(aoTocar(lista[i])); }, [i]);
  const ir = setI;
  if (!n) return (
    <div className="rodada fim"><b>Pronto, {lista.length} sons julgados.</b><button className="tecla pequena" onClick={aoFechar}>Voltar para a lista</button></div>
  );
  const r = receita(n), voto = (x: Voto) => { if (jogo.caderno.votos[n]?.voto !== x) jogo.caderno.votar(n, x, v); ir(i + 1); };
  return (
    <div className="rodada">
      <p>{i + 1} de {lista.length} · {r.dono}</p>
      <button className="tocar grande" onClick={() => setV(aoTocar(n))}><i><IconeTocar /></i><b>{r.nome}</b></button>
      <div className="urna">{VOTOS.map((x) => <button key={x} className={`tecla opcao ${x}`} onClick={() => voto(x)}><Cara voto={x} /><span>{NOME_DO_VOTO[x]}</span></button>)}</div>
      <div className="saida"><button onClick={() => ir(i + 1)}>Pular</button><button onClick={aoFechar}>Parar aqui</button></div>
    </div>
  );
}

export function MesaDeSons({ jogo }: { jogo: Jogo }) {
  const [ouvida, setOuvida] = useState<Partial<Record<NomeSom, number>>>({});
  const [ultimo, setUltimo] = useState<NomeSom | null>(null);
  const [aviso, setAviso] = useState('');
  const [rodada, setRodada] = useState<NomeSom[] | null>(null);
  const [aberto, setAberto] = useState<Dono | null>(null);
  const { votos, onde } = jogo.caderno, feitos = VISIVEIS.filter((n) => votos[n]).length;
  const tocar = (n: NomeSom): number => {
    const v = jogo.provar(n);
    setUltimo(n);
    if (v) setOuvida((o) => ({ ...o, [n]: v }));
    else setAviso(jogo.estado.sonsProntos < jogo.estado.sonsTotal ? 'Esse som ainda está sendo feito. Tente de novo em um instante.' : 'O som não saiu. Toque de novo.');
    if (v && aviso) setAviso('');
    return v;
  };
  return (
    <section className="mesa" aria-label="Mesa de sons">
      <header>
        <div><h2>Mesa de sons</h2><p>{feitos} de {VISIVEIS.length} com voto</p></div>
        {!rodada && <button className="tecla pequena" onClick={async () => { setAviso((await copiar(resumo(jogo))) ? 'Copiado. Agora é só colar na conversa.' : resumo(jogo)); }}>Copiar votos</button>}
      </header>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
      {rodada ? <Rodada jogo={jogo} lista={rodada} aoTocar={tocar} aoFechar={() => setRodada(null)} /> : (
        <div className="lista">
          {feitos < VISIVEIS.length - 1 && <button className="tecla convite" onClick={() => { const l = sortearRodada((n) => !!votos[n]); if (l.length) setRodada(l); }}>Votar rapidinho<small>{RODADA} sons, um de cada vez</small></button>}
          <p className="dica">Cada toque num som traz outra variação. {onde === 'nuvem' ? 'Os votos já chegam para o Claude.' : 'Os votos ficam neste aparelho: no fim, copie e cole na conversa.'}</p>
          {DONOS.map((d) => {
            const sons = VISIVEIS.filter((n) => receita(n).dono === d), sim = aberto === d;
            return (
              <div key={d}>
                <h3><button aria-expanded={sim} onClick={() => setAberto(sim ? null : d)}><span>{d}</span><small>{sons.filter((n) => votos[n]).length} de {sons.length}</small></button></h3>
                {sim && <div className="colunas" aria-hidden><span />{VOTOS.map((v) => <span key={v}>{NOME_DO_VOTO[v]}</span>)}</div>}
                {sim && <ul>
                  {sons.map((n) => {
                    const r = receita(n), v = ouvida[n], musica = n === 'musica', tocando = musica && jogo.motor.tocandoMusica;
                    return (
                      <li key={n} className={ultimo === n ? 'som atual' : 'som'}>
                        <button className="tocar" onClick={() => tocar(n)}>
                          <i><IconeTocar parar={tocando} /></i>
                          <span><b>{r.nome}</b><small>{musica ? (tocando ? 'tocando, toque para parar' : 'música de fundo') : v ? `variação ${v} de ${r.variacoes}` : `${r.variacoes} variações`}</small></span>
                        </button>
                        {VOTOS.map((x) => (
                          <button key={x} className={`voto ${x}`} aria-pressed={votos[n]?.voto === x} aria-label={`${r.nome}: ${NOME_DO_VOTO[x]}`} onClick={() => jogo.caderno.votar(n, x, v ?? votos[n]?.variacao ?? 0)}><Cara voto={x} /></button>
                        ))}
                      </li>
                    );
                  })}
                </ul>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
