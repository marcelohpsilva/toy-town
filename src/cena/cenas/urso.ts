import * as THREE from 'three';
import { aproximar, misturar } from '../../nucleo/matematica';
import { ABRACO, DURACAO_URSO, PENA, type AnimUrso } from '../../bonecos/urso/tempos';
import type { Anim } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena } from './cena';

const BASE: Enquadro = { x: 0.02, y: 0.42, z: 0, meiaLargura: 0.52, meiaAltura: 0.56, elevacao: 0.16 };
const ENQUADRO: Partial<Record<Anim, Partial<Enquadro>>> = {
  parado: { meiaLargura: 0.56 },
  andando: { x: 0.02, y: 0.36, meiaLargura: 0.62, elevacao: 0.26 },
  trabalhando: { x: 0.2, y: 0.4, meiaLargura: 0.68, elevacao: 0.2 },
  piada: { x: -0.02, y: 0.42, meiaLargura: 0.6, meiaAltura: 0.62, elevacao: 0.3 },
};
/** De frente quando ele tomba para o lado; de perfil quando a graça está na barriga e na vassoura. */
const GIRO: Partial<Record<Anim, number>> = { parado: -1.3, andando: -0.9, trabalhando: -0.5, piada: -0.2 };

export class CenaUrso extends Cena {
  private giro = -0.98;
  private meio = new THREE.Vector3();
  entrar(anim: Anim, trocou: boolean): void {
    const { urso: u, quintal: q, palco } = this.m;
    u.raiz.visible = u.cenario.visible = true;
    u.escala = 0.42;
    u.casa.x = u.casa.z = 0;
    this.giro = GIRO[anim] ?? -0.98;
    palco.enquadrar({ ...BASE, ...ENQUADRO[anim] });
    q.focarSombra(0, 0, 1.7);
    if (trocou) { u.reiniciar(); u.casa.giro = this.giro; }
  }
  override sair(): void { const { urso: u } = this.m; u.raiz.visible = u.cenario.visible = false; }
  duracao(anim: Anim): number { return DURACAO_URSO[anim as AnimUrso] ?? DURACAO_URSO.parado; }
  /** Urso nunca reclama: quando cutucam demais, ele abraça. */
  override queixa(motivo: Motivo): Anim | null { return motivo === 'giro' ? 'tonto' : motivo === 'abandono' ? null : 'abraco'; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { urso: u, quintal: q, palco } = this.m, m = u.centro(this.meio);
    // enquanto ele voa para fora da tela, o palco vira: ele volta de frente
    if (anim === 'piada' && t > PENA.volta - 0.4 && this.giro !== -1.05) { this.giro = u.casa.giro = -1.05; palco.enquadrar({ ...BASE, ...ENQUADRO.piada, elevacao: 0.18, y: 0.4 }, false); }
    u.casa.giro = misturar(u.casa.giro, this.giro, aproximar(9, dt));
    // quando ele voa ou gruda no vidro, a câmera fica onde está
    const foge = (anim === 'piada' && t > PENA.tchum) || (anim === 'abraco' && t < ABRACO.some + 0.2);
    palco.passo.x = foge ? 0 : m.x * 0.75; palco.passo.z = foge ? 0 : m.z * 0.45;
    u.atualizar(dt, { anim: anim as AnimUrso, t, vez: this.m.vez, camera: palco.camera.position });
    q.animar(dt, t, false);
  }
}
