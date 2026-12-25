// Tela dos consertos: troca de gesto, guarda o dedo para a peça e separa toque de arrasto.
import type { Anim, AnimConserto, Mundo } from '../../mundo';
import { Cena, type Alvo } from '../cena';
import { Corda } from './corda';
import { Costurar } from './costurar';
import { Encaixar } from './encaixar';
import type { Gesto } from './gesto';
import { Parafusar } from './parafusar';

const GESTOS: Record<AnimConserto, new (m: Mundo) => Gesto> = { encaixar: Encaixar, parafusar: Parafusar, costurar: Costurar, corda: Corda };

export class CenaConsertos extends Cena {
  private feitos: Partial<Record<Anim, Gesto>> = {};
  private gesto: Gesto | null = null;
  private desceu = 0; private x0 = 0; private y0 = 0; private andou = 0;
  /** Frase curta do gesto atual. */
  get dica(): string { return this.gesto?.dica ?? ''; }

  entrar(anim: Anim): void {
    this.gesto?.sair();
    const Tipo = GESTOS[anim as AnimConserto] ?? Encaixar;
    this.gesto = this.feitos[anim] ??= new Tipo(this.m);
    this.m.palco.enquadrar(this.gesto.enquadro);
    this.m.quintal.focarSombra(0, 0, 1.7);
    this.gesto.entrar();
  }
  override sair(): void { this.gesto?.sair(); this.gesto = null; }
  duracao(): number { return Infinity; }
  override voltas(): number { return Infinity; }
  avancar(dt: number, t: number): void { this.gesto?.avancar(dt, t); }

  // aqui o dedo nunca gira a câmera: ele é a ferramenta
  override pegar(x: number, y: number): boolean { this.desceu = performance.now(); this.x0 = x; this.y0 = y; this.andou = 0; this.gesto?.pegar(x, y); return true; }
  override arrastar(x: number, y: number): void { this.andou = Math.max(this.andou, Math.hypot(x - this.x0, y - this.y0)); this.gesto?.arrastar(x, y); }
  override soltar(x: number, y: number): void {
    this.gesto?.soltar(x, y);
    if (this.andou < 9 && performance.now() - this.desceu < 420) this.m.cutucar(x, y);
  }
  override tocar(a: Alvo): boolean { return this.gesto?.tocar(a) ?? false; }
}
