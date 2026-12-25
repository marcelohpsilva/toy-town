import * as THREE from 'three';
import { aproximar, misturar } from '../../nucleo/matematica';
import { DURACAO_ROBO, PILHA, type AnimRobo } from '../../bonecos/robo/tempos';
import type { Anim } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena } from './cena';

const BASE: Enquadro = { x: 0.02, y: 0.47, z: 0, meiaLargura: 0.52, meiaAltura: 0.6, elevacao: 0.16 };
const ENQUADRO: Partial<Record<Anim, Partial<Enquadro>>> = {
  andando: { x: 0.1, y: 0.4, meiaLargura: 0.66, elevacao: 0.2 },
  trabalhando: { x: 0.12, y: 0.42, z: 0.1, meiaLargura: 0.62, elevacao: 0.34 },
  reclamando: { y: 0.55, meiaAltura: 0.68, meiaLargura: 0.56 },
  piada: { x: 0.03, y: 0.42, meiaLargura: 0.62 },
  multa: { y: 0.5, meiaLargura: 0.5, meiaAltura: 0.62 },
};
/** De lado quando o corpo inteiro conta a história; de frente quando é a cara. */
const GIRO: Partial<Record<Anim, number>> = { andando: -0.6, trabalhando: -1.05, piada: -1.25 };

export class CenaRobo extends Cena {
  private giro = -0.98;
  private perto = false;
  private meio = new THREE.Vector3();
  entrar(anim: Anim, trocou: boolean): void {
    const { robo: r, quintal: q, palco } = this.m;
    r.raiz.visible = r.cenario.visible = true;
    r.escala = 0.42;
    r.casa.x = r.casa.z = 0;
    this.giro = GIRO[anim] ?? -0.98;
    palco.enquadrar({ ...BASE, ...ENQUADRO[anim] });
    q.focarSombra(0, 0, 1.7);
    if (trocou) { r.reiniciar(); r.casa.giro = this.giro; }
    this.perto = false;
  }
  override sair(): void { const { robo: r } = this.m; r.raiz.visible = r.cenario.visible = false; }
  duracao(anim: Anim): number { return DURACAO_ROBO[anim as AnimRobo] ?? DURACAO_ROBO.parado; }
  override queixa(motivo: Motivo): Anim | null { return motivo === 'giro' ? 'tonto' : motivo === 'abandono' ? 'chamando' : 'multa'; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { robo: r, quintal: q, palco } = this.m, m = r.centro(this.meio);
    r.casa.giro = misturar(r.casa.giro, this.giro, aproximar(9, dt));
    // acompanha quem anda, se curva ou cai, sem tirar o cenário da tela
    palco.passo.x = m.x * 0.75; palco.passo.z = m.z * 0.45;
    if (anim === 'piada' && t > PILHA.blem + 0.35) {
      // chega perto: a graça agora é o espaço entre a garra e a pilha
      if (!this.perto) { this.perto = true; palco.enquadrar({ x: 0.62, y: 0.2, z: 0, meiaLargura: 0.37, meiaAltura: 0.36, elevacao: 0.2 }, false); }
      palco.passo.x = palco.passo.z = 0;
    }
    r.atualizar(dt, { anim: anim as AnimRobo, t, vez: this.m.vez, camera: palco.camera.position });
    q.animar(dt, t, false);
  }
}
