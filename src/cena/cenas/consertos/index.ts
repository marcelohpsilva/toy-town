// Tela de treino dos consertos, nos bastidores: qualquer gesto, quantas vezes quiser.
import type { Anim, AnimConserto, Mundo } from '../../mundo';
import { CenaDeGestos } from './base';
import { ChaveGrande } from './chave';
import { Corda } from './corda';
import { Costurar } from './costurar';
import { Encaixar } from './encaixar';
import type { Gesto } from './gesto';
import { Limpar } from './limpar';
import { Martelar } from './martelar';
import { Parafusar } from './parafusar';
import { Pintar } from './pintar';

const GESTOS = { encaixar: Encaixar, parafusar: Parafusar, costurar: Costurar, corda: Corda, limpar: Limpar, martelar: Martelar, pintar: Pintar, chave: ChaveGrande };
/** Monta um gesto. O mundo guarda cada um: a oficina do jogo e os bastidores usam as mesmas peças. */
export const fazerGesto = (a: AnimConserto, m: Mundo): Gesto => new GESTOS[a](m);

export class CenaConsertos extends CenaDeGestos {
  entrar(anim: Anim): void {
    const a = (anim in GESTOS ? anim : 'encaixar') as AnimConserto;
    this.m.quintal.focarSombra(0, 0, 1.7);
    this.trocar(a, { limpar: 'urso', pintar: 'palhaco' }[a as string] as 'urso' | 'palhaco' | undefined);
    this.m.palco.enquadrar(this.gesto!.enquadro);
  }
  override sair(): void { super.sair(); this.m.despir(); }
  avancar(dt: number, t: number): void { this.gesto?.avancar(dt, t); }
}
