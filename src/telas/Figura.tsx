// Desenhos pequenos e jeito de escrever números e tempos, iguais em toda a interface.
import { FIGURAS, TRACO, type NomeDaFigura, type Pedaco } from '../nucleo/figuras';
import type { Tipo } from '../regras/conteudo';
import { DIA, HORA, MINUTO, type Moeda } from '../regras/precos';
import { IconePalhaco, IconeRobo, IconeUrso } from './icones';

export const Figura = ({ nome, tam = 28 }: { nome: NomeDaFigura; tam?: number }) => (
  <svg className="figura" width={tam} height={tam} viewBox="0 0 32 32" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {(FIGURAS[nome] as readonly Pedaco[]).map((p, i) => <path key={i} d={p.d} fill={p.cor ?? 'none'} stroke={p.esp === 0 ? 'none' : p.linha ?? TRACO} strokeWidth={p.esp ?? 2} />)}
  </svg>
);
const CARAS = { urso: IconeUrso, palhaco: IconePalhaco, robo: IconeRobo };
export const CaraDe = ({ tipo }: { tipo: Tipo }) => { const I = CARAS[tipo]; return <span className="cara"><I /></span>; };

export const numero = (n: number): string => Math.floor(n).toLocaleString('pt-BR');
export const bolinhas = (n: number): string => `${numero(n)} ${Math.floor(n) === 1 ? 'bolinha' : 'bolinhas'}`;
export const quantia = (n: number, moeda: Moeda): string => (moeda === 'sucata' ? `${numero(n)} de sucata` : bolinhas(n));
/** Ganho por hora ou por minuto: com uma casa depois da vírgula enquanto ela faz diferença. */
export const ritmo = (n: number): string => (n < 100 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('pt-BR');
export const FIGURA_DA_MOEDA: Record<Moeda, NomeDaFigura> = { sucata: 'sucata', bolinhas: 'gude' };
/** Preço ou ganho com a figura da moeda na frente. */
export const Valor = ({ n, moeda = 'bolinhas', mais = false }: { n: number; moeda?: Moeda; mais?: boolean }) => <span className="valor" aria-label={quantia(n, moeda)}><Figura nome={FIGURA_DA_MOEDA[moeda]} tam={22} />{mais && '+'}{numero(n)}</span>;
export function duracao(ms: number): string {
  const d = Math.floor(ms / DIA), h = Math.floor((ms % DIA) / HORA), m = Math.floor((ms % HORA) / MINUTO), dias = `${d} ${d === 1 ? 'dia' : 'dias'}`;
  if (d) return h ? `${dias} e ${h} h` : dias;
  if (h) return m ? `${h} h ${m} min` : `${h} h`;
  return m ? `${m} min` : 'menos de um minuto';
}
