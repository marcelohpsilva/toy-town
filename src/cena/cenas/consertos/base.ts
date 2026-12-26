// O que os bastidores e a oficina do jogo têm em comum: guardam o dedo para a peça e separam toque de arrasto.
import type { Tipo } from '../../../regras/conteudo';
import type { AnimConserto } from '../../mundo';
import { Cena, type Alvo } from '../cena';
import type { Gesto } from './gesto';

export abstract class CenaDeGestos extends Cena {
  protected gesto: Gesto | null = null;
  /** O dedo está na tela agora. */
  protected segurando = false;
  private desceu = 0; private x0 = 0; private y0 = 0; private andou = 0;
  /** Frase curta do gesto atual. */
  get dica(): string { return this.gesto?.dica ?? ''; }

  /** Sai de um conserto e começa outro. `antes` ajusta o gesto novo antes de ele entrar. */
  protected trocar(a: AnimConserto, tipo?: Tipo, repete = true, antes?: (g: Gesto) => void): Gesto {
    this.gesto?.sair();
    const g = (this.gesto = this.m.gesto(a));
    if (tipo) g.tipo = tipo;
    g.repete = repete;
    antes?.(g);
    g.entrar();
    return g;
  }
  override sair(): void { this.gesto?.sair(); this.gesto = null; this.segurando = false; }
  duracao(): number { return Infinity; }
  override voltas(): number { return Infinity; }

  // aqui o dedo nunca gira a câmera: ele é a ferramenta
  override pegar(x: number, y: number): boolean { this.desceu = performance.now(); this.x0 = x; this.y0 = y; this.andou = 0; this.segurando = true; this.gesto?.pegar(x, y); return true; }
  override arrastar(x: number, y: number): void { this.andou = Math.max(this.andou, Math.hypot(x - this.x0, y - this.y0)); this.gesto?.arrastar(x, y); }
  override soltar(x: number, y: number): void {
    this.segurando = false;
    this.gesto?.soltar(x, y);
    if (this.andou < 9 && performance.now() - this.desceu < 420) this.m.cutucar(x, y);
  }
  override tocar(a: Alvo): boolean { return this.gesto?.tocar(a) ?? false; }
}
