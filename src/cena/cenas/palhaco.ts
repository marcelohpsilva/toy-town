import { DURACAO_PALHACO, type AnimPalhaco } from '../../bonecos/palhaco/modelo';
import type { Anim } from '../mundo';
import type { Enquadro } from '../palco';
import { Cena } from './cena';

const ENQUADRO: Partial<Record<Anim, Partial<Enquadro>>> = {
  andando: { x: -0.04, y: 0.42, meiaLargura: 0.64, elevacao: 0.24 },
  piada: { y: 0.56, meiaAltura: 0.66 },
  reclamando: { y: 0.52, meiaAltura: 0.62 },
};

export class CenaPalhaco extends Cena {
  entrar(anim: Anim, trocou: boolean): void {
    const { palhaco: p, quintal: q, palco } = this.m;
    p.raiz.visible = true;
    p.prender(null);
    p.escala = 0.33;
    p.casa.x = p.casa.z = 0; p.casa.giro = -0.98;
    palco.enquadrar({ x: 0.03, y: 0.5, z: 0, meiaLargura: 0.5, meiaAltura: 0.6, elevacao: 0.17, ...ENQUADRO[anim] });
    q.focarSombra(0, 0, 1.7);
    if (trocou) p.reiniciar();
  }
  override sair(): void { this.m.palhaco.raiz.visible = false; }
  duracao(anim: Anim): number { return DURACAO_PALHACO[anim as AnimPalhaco] ?? DURACAO_PALHACO.parado; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { palhaco: p, quintal: q, palco } = this.m, segue = anim === 'andando' ? 0.75 : 0;
    palco.passo.x = p.raiz.position.x * segue; palco.passo.z = p.raiz.position.z * segue * 0.6;
    p.atualizar(dt, { anim: anim as AnimPalhaco, t, camera: palco.camera.position });
    q.animar(dt, t, false);
  }
}
