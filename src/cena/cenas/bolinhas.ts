import { DURACAO_BOLINHAS, PASSADA, type AnimBolinhas } from '../../bonecos/bolinhas/modelo';
import { TAU } from '../../nucleo/matematica';
import type { Anim } from '../mundo';
import type { Motivo } from '../paciencia';
import { Cena } from './cena';

export const CICLO_DA_CORRIDA = TAU / PASSADA;
/** A corrida é um ciclo curto e repete antes de ela parar. */
export const VOLTAS_DA_CORRIDA = 12;

export class CenaBolinhas extends Cena {
  entrar(anim: Anim): void {
    const { bolinhas: b, quintal: q, palco } = this.m, alta = palco.camera.aspect < 1.15, roubo = anim === 'roubo';
    b.raiz.visible = b.pronta;
    b.raiz.position.set(0, 0, 0);
    b.raiz.rotation.y = 0;
    b.raiz.userData.giro = roubo ? 0 : -0.45;
    palco.enquadrar(roubo
      ? { x: -0.55, y: 0.75, z: 0, meiaLargura: alta ? 2.3 : 3.7, meiaAltura: 1.7, elevacao: 0.5 }
      : { x: 0, y: 0.92, z: 0, meiaLargura: 1.62, meiaAltura: 1.35, elevacao: 0.16 });
    q.focarSombra(0, 0, 6);
    q.robos.forEach((r, i) => (r.visible = roubo || (anim !== 'correr' && i < 4)));
  }
  override sair(): void { const { bolinhas: b, quintal: q } = this.m; b.raiz.visible = false; q.vitima.visible = false; q.robos.forEach((r) => (r.visible = false)); }
  duracao(anim: Anim): number { return DURACAO_BOLINHAS[anim as AnimBolinhas] ?? DURACAO_BOLINHAS.parado; }
  override voltas(anim: Anim): number { return anim === 'parado' ? Infinity : anim === 'correr' ? VOLTAS_DA_CORRIDA : 1; }
  // ela já responde latindo quando apertam demais; não precisa de outra bronca
  override queixa(motivo: Motivo): Anim | null { return motivo === 'toques' || motivo === 'volta' ? 'latir' : null; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { bolinhas: b, quintal: q, palco } = this.m, roubo = anim === 'roubo';
    b.atualizar(dt, { anim: anim as AnimBolinhas, t, camera: palco.camera.position });
    q.vitima.visible = roubo && t < 2.25;
    q.animar(dt, t, roubo && t > 1.3);
  }
}
