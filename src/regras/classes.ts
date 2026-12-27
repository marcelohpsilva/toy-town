// As três classes de inquilino: quanto cada um paga e até onde pode morar. Sobe quem passa três dias feliz; nunca desce.
import { CLASSES, HUMOR, MODELOS } from './precos.ts';
import { NOME_DA_CLASSE, PERSONAGENS, type Classe, type ModeloDeCasa } from './conteudo/index.ts';
import type { Cidade, Morador, Predio } from './cidade.ts';

const ORDEM = Object.keys(MODELOS) as ModeloDeCasa[];
export const cabeNaClasse = (classe: Classe, modelo: ModeloDeCasa): boolean => ORDEM.indexOf(modelo) <= ORDEM.indexOf(CLASSES.ate[classe]);
/** A classe mais baixa que pode morar neste modelo. */
export const classeDe = (modelo: ModeloDeCasa): Classe => ([1, 2, 3] as const).find((k) => cabeNaClasse(k, modelo))!;
export const podeMorar = (m: Pick<Morador, 'classe'>, p: Pick<Predio, 'tipo' | 'modelo'>): boolean => p.tipo === 'barraco' || cabeNaClasse(m.classe, p.modelo);
/** O que o cadeado diz: "Só classe alta". */
export const soClasse = (p: Pick<Predio, 'modelo'>): string => { const k = classeDe(p.modelo); return k === 3 ? 'Só classe alta' : `Só classe ${NOME_DA_CLASSE[k]} ou alta`; };
/** Um passo do relógio: feliz, a conta anda; bravo, recomeça; no meio, só espera. Verdadeiro quando subiu. */
export function subir(m: Morador): boolean {
  if (m.classe >= 3) return false;
  if (m.humor < HUMOR.normal) { m.alegre = 0; return false; }
  if (m.humor < HUMOR.festa || m.greve) return false;
  if ((m.alegre += HUMOR.passo) < CLASSES.sobe) return false;
  promover(m); return true;
}
export function promover(m: Morador): void { m.classe = Math.min(3, m.classe + 1) as Classe; m.alegre = 0; }
export const classeInicial = (t: Morador['tipo']): Classe => PERSONAGENS[t].classe;
export const faltaParaSubir = (m: Morador): number => CLASSES.sobe - m.alegre;
export const daClasse = (c: Cidade, k: Classe): Morador[] => c.moradores.filter((m) => m.classe === k);
