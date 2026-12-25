// Mesa de sons: um botão por som e três votos. Quem decide o que tem graça é gente, não o código.
import { useState } from 'react';
import type { Jogo } from '../jogo';
import { VOTOS, type Voto } from '../nucleo/caderno';
import { NOMES, receita, type Dono, type NomeSom } from '../som/receitas';
import { Cara, IconeTocar } from './icones';

const DONOS: Dono[] = ['Palhaço de mola', 'Bolinhas', 'Quintal'];
const VISIVEIS = NOMES.filter((n) => !receita(n).oculto);
export const NOME_DO_VOTO: Record<Voto, string> = { engracado: 'engraçado', semgraca: 'sem graça', irritante: 'irritante' };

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

export function MesaDeSons({ jogo }: { jogo: Jogo }) {
  const [ouvida, setOuvida] = useState<Partial<Record<NomeSom, number>>>({});
  const [ultimo, setUltimo] = useState<NomeSom | null>(null);
  const [aviso, setAviso] = useState('');
  const { votos, onde } = jogo.caderno, feitos = VISIVEIS.filter((n) => votos[n]).length;
  const tocar = (n: NomeSom) => {
    const v = jogo.provar(n);
    setUltimo(n);
    if (v) setOuvida((o) => ({ ...o, [n]: v }));
    else setAviso(jogo.estado.sonsProntos < jogo.estado.sonsTotal ? 'Esse som ainda está sendo feito. Tente de novo em um instante.' : 'O som não saiu. Toque de novo.');
    if (v && aviso) setAviso('');
  };
  return (
    <section className="mesa" aria-label="Mesa de sons">
      <header>
        <div><h2>Mesa de sons</h2><p>{feitos} de {VISIVEIS.length} com voto</p></div>
        <button className="tecla pequena" onClick={async () => { setAviso((await copiar(resumo(jogo))) ? 'Copiado. Agora é só colar na conversa.' : resumo(jogo)); }}>Copiar votos</button>
      </header>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
      <div className="lista">
        <p className="dica">Toque no som para ouvir. Cada toque traz outra variação. {onde === 'nuvem' ? 'Os votos já chegam para o Claude.' : 'Os votos ficam neste aparelho: no fim, copie e cole na conversa.'}</p>
        <div className="colunas" aria-hidden><span />{VOTOS.map((v) => <span key={v}>{NOME_DO_VOTO[v]}</span>)}</div>
        {DONOS.map((d) => (
          <div key={d}>
            <h3>{d}</h3>
            <ul>
              {VISIVEIS.filter((n) => receita(n).dono === d).map((n) => {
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
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
