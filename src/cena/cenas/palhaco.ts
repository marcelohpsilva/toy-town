import { DURACAO_PALHACO, type AnimPalhaco } from '../../bonecos/palhaco/modelo';
import { BRONCA, PLACA } from '../../bonecos/palhaco/tempos';
import type { Anim } from '../mundo';
import type { Motivo } from '../paciencia';
import type { Enquadro } from '../palco';
import { Cena } from './cena';

const BASE: Enquadro = { x: 0.03, y: 0.5, z: 0, meiaLargura: 0.5, meiaAltura: 0.6, elevacao: 0.17 };
const ENQUADRO: Partial<Record<Anim, Partial<Enquadro>>> = {
  andando: { x: -0.04, y: 0.42, meiaLargura: 0.64, elevacao: 0.24 },
  piada: { y: 0.56, meiaAltura: 0.66 },
  tonto: { y: 0.53, meiaLargura: 0.54 },
  reclamando: { y: 0.52, meiaAltura: 0.62 },
};

export class CenaPalhaco extends Cena {
  entrar(anim: Anim, trocou: boolean): void {
    const { palhaco: p, quintal: q, palco } = this.m;
    p.raiz.visible = true;
    p.prender(null);
    p.escala = 0.33;
    p.casa.x = p.casa.z = 0; p.casa.giro = -0.98;
    palco.enquadrar({ ...BASE, ...ENQUADRO[anim] });
    q.focarSombra(0, 0, 1.7);
    if (trocou) p.reiniciar();
  }
  override sair(): void { this.m.palhaco.raiz.visible = false; }
  private bravo = false;
  /** Alterna: ou vai até o vidro dar bronca, ou fecha a caixa para o público. */
  override queixa(motivo: Motivo): Anim | null { if (motivo === 'giro') return 'tonto'; if (motivo === 'abandono') return 'reclamando'; this.bravo = !this.bravo; return this.bravo || motivo === 'volta' ? 'bronca' : 'placa'; }
  duracao(anim: Anim): number { return DURACAO_PALHACO[anim as AnimPalhaco] ?? DURACAO_PALHACO.parado; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { palhaco: p, quintal: q, palco } = this.m, segue = anim === 'andando' ? 0.75 : 0;
    palco.passo.x = p.raiz.position.x * segue; palco.passo.z = p.raiz.position.z * segue * 0.6;
    p.atualizar(dt, { anim: anim as AnimPalhaco, t, camera: palco.camera.position });
    if (anim === 'bronca' && t >= BRONCA.vidro && t - dt < BRONCA.vidro) { this.m.vidro.por('toc', 0, 0.02); palco.tremer(1.4); }
    if (anim === 'bronca') for (const k of BRONCA.toques) if (t >= k && t - dt < k) { this.m.vidro.por('toc', -0.6, -0.12, 5, { tamanho: 0.5 }); palco.tremer(0.25); }
    if (anim === 'bronca' && t >= BRONCA.solta && t - dt < BRONCA.solta) this.m.vidro.por('nariz', 0, 0, 5, { tamanho: 0.75 });
    // a placa pede câmera perto; o bóing pede distância
    if (anim === 'placa') { if (t >= PLACA.fecha + 0.2 && t - dt < PLACA.fecha + 0.2) palco.enquadrar({ x: 0.05, y: 0.3, z: 0, meiaLargura: 0.31, meiaAltura: 0.36, elevacao: 0.15 }, false); if (t >= PLACA.abre && t - dt < PLACA.abre) palco.enquadrar(BASE, false); }
    q.animar(dt, t, false);
  }
}
