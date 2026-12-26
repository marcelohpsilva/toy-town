// Desenhos pequenos e jeito de escrever números e tempos, iguais em toda a interface.
import { FIGURAS, TRACO, type NomeDaFigura, type Pedaco } from '../nucleo/figuras';
import { NOME_DO_MATERIAL, type Material, type Tipo } from '../regras/conteudo';
import { DIA, HORA, MINUTO, type Moeda } from '../regras/precos';
import { RETRATO } from '../nucleo/retratos';

export const Figura = ({ nome, tam = 28 }: { nome: NomeDaFigura; tam?: number }) => (
  <svg className="figura" width={tam} height={tam} viewBox="0 0 32 32" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {(FIGURAS[nome] as readonly Pedaco[]).map((p, i) => <path key={i} d={p.d} fill={p.cor ?? 'none'} stroke={p.esp === 0 ? 'none' : p.linha ?? TRACO} strokeWidth={p.esp ?? 2} />)}
  </svg>
);
/** O retrato de um brinquedo. `sombra` é para quem ainda não chegou: dá para adivinhar, mas não para ver. */
export const CaraDe = ({ tipo, humor, sombra = false }: { tipo: Tipo; humor?: 'feliz' | 'bravo'; sombra?: boolean }) => <span className={`cara retratado${sombra ? ' sombra' : ''}`}><img src={RETRATO[tipo]} alt="" draggable={false} />{humor && <i className={humor}><Figura nome={humor} tam={20} /></i>}</span>;

export const numero = (n: number): string => Math.floor(n).toLocaleString('pt-BR');
export const bolinhas = (n: number): string => `${numero(n)} ${Math.floor(n) === 1 ? 'bolinha' : 'bolinhas'}`;
export const quantia = (n: number, moeda: Moeda): string => (moeda === 'sucata' ? `${numero(n)} de sucata` : bolinhas(n));
/** Ganho por hora ou por minuto: com uma casa depois da vírgula enquanto ela faz diferença. */
export const ritmo = (n: number): string => (n < 100 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('pt-BR');
export const FIGURA_DA_MOEDA: Record<Moeda, NomeDaFigura> = { sucata: 'sucata', bolinhas: 'gude' };
/** Preço ou ganho com a figura da moeda na frente. */
export const Valor = ({ n, moeda = 'bolinhas', mais = false }: { n: number; moeda?: Moeda; mais?: boolean }) => <span className="valor" aria-label={quantia(n, moeda)}><Figura nome={FIGURA_DA_MOEDA[moeda]} tam={22} />{mais && '+'}{numero(n)}</span>;
/** Uma quantidade de um dos três tipos de sucata. Com `tem`, mostra quanto já há e fica vermelha se faltar. */
export const DeQue = ({ m, n, tem }: { m: Material; n: number; tem?: number }) => { const falta = tem !== undefined && tem < n; return <span className={falta ? 'valor pouco' : 'valor'} aria-label={`${numero(n)} de ${NOME_DO_MATERIAL[m]}${falta ? `, faltam ${numero(Math.ceil(n - tem))}` : ''}`}><Figura nome={m} tam={24} />{tem !== undefined && <small>{numero(Math.min(tem, 9999))}/</small>}{numero(n)}</span>; };
export function duracao(ms: number): string {
  const d = Math.floor(ms / DIA), h = Math.floor((ms % DIA) / HORA), m = Math.floor((ms % HORA) / MINUTO), dias = `${d} ${d === 1 ? 'dia' : 'dias'}`;
  if (d) return h ? `${dias} e ${h} h` : dias;
  if (h) return m ? `${h} h ${m} min` : `${h} h`;
  return m ? `${m} min` : 'menos de um minuto';
}
