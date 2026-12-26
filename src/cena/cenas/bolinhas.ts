import * as THREE from 'three';
import { DESFEITA, DURACAO_BOLINHAS, PASSADA, type AnimBolinhas } from '../../bonecos/bolinhas/modelo';
import { TAU } from '../../nucleo/matematica';
import type { Anim } from '../mundo';
import { VOO } from '../vidro';
import type { Enquadro } from '../palco';
import type { Motivo } from '../paciencia';
import { Cena } from './cena';

export const CICLO_DA_CORRIDA = TAU / PASSADA;
/** A corrida é um ciclo curto e repete antes de ela parar. */
export const VOLTAS_DA_CORRIDA = 12;

/** Onde cada torrão estala no vidro, de que tamanho e quanto dura. O último é o maior, cai bem no meio e escorrega antes de ela virar. */
const ONDE_GRUDA: [number, number, number, number][] = [[-0.62, 0.02, 0.85, 4.6], [0.6, 0.42, 0.75, 3.6], [-0.42, 0.62, 0.95, 3.9], [0.6, -0.22, 0.9, 2.9], [-0.14, 0.18, 1.45, 1.75]];
const BASE: Enquadro = { x: 0, y: 0.92, z: 0, meiaLargura: 1.62, meiaAltura: 1.35, elevacao: 0.16 };
const DE_COSTAS: Enquadro = { x: 0.05, y: 0.78, z: 0, meiaLargura: 1.02, meiaAltura: 1.05, elevacao: 0.13 };

export class CenaBolinhas extends Cena {
  entrar(anim: Anim): void {
    const { bolinhas: b, quintal: q, palco } = this.m, alta = palco.camera.aspect < 1.15, roubo = anim === 'roubo';
    b.raiz.visible = b.pronta;
    b.raiz.position.set(0, 0, 0);
    b.raiz.rotation.y = 0;
    b.raiz.userData.giro = roubo ? 0 : -0.45;
    palco.enquadrar(roubo
      ? { x: -0.55, y: 0.75, z: 0, meiaLargura: alta ? 2.3 : 3.7, meiaAltura: 1.7, elevacao: 0.5 }
      : BASE);
    q.focarSombra(0, 0, 6);
    q.robos.forEach((r, i) => (r.visible = roubo || (anim !== 'correr' && i < 4)));
  }
  override sair(): void { const { bolinhas: b, quintal: q } = this.m; b.raiz.visible = false; q.vitima.visible = false; q.robos.forEach((r) => (r.visible = false)); }
  duracao(anim: Anim): number { return DURACAO_BOLINHAS[anim as AnimBolinhas] ?? DURACAO_BOLINHAS.parado; }
  override voltas(anim: Anim): number { return anim === 'parado' ? Infinity : anim === 'correr' ? VOLTAS_DA_CORRIDA : 1; }
  private zangas = 0;
  private pe = new THREE.Vector3();
  /** Um latido na primeira vez; na segunda, ela vira de costas e joga grama em quem está olhando. */
  override queixa(motivo: Motivo): Anim | null { return motivo === 'toques' || motivo === 'volta' ? (this.zangas++ % 2 ? 'desfeita' : 'latir') : null; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { bolinhas: b, quintal: q, palco } = this.m, roubo = anim === 'roubo';
    b.atualizar(dt, { anim: anim as AnimBolinhas, t, camera: palco.camera.position });
    if (anim === 'desfeita') {
      const passou = (k: number) => t >= k && t - dt < k;
      if (passou(DESFEITA.vira)) palco.enquadrar(DE_COSTAS, false);
      if (passou(DESFEITA.volta - 0.1)) palco.enquadrar(BASE, false);
      DESFEITA.bate.forEach((k, i) => {
        const [x, y, tamanho, dura] = ONDE_GRUDA[i];
        if (passou(k - VOO)) this.m.vidro.por('grama', x, y, 5, { tamanho, dura, de: this.m.vidro.atras(this.pe.set(0.1 * (i % 2 ? 1 : -1), 0.12, 0.5)) });
        if (passou(k)) palco.tremer(i === 4 ? 1 : 0.4);
      });
    }
    q.vitima.visible = roubo && t < 2.25;
    q.animar(dt, t, roubo && t > 1.3);
  }
}
