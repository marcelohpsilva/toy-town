import * as THREE from 'three';
import { DURACAO_PALHACO } from '../../bonecos/palhaco/modelo';
import { ENCONTRO as E, ESCALA_NO_ENCONTRO, LUGAR } from '../encontro';
import type { Anim } from '../mundo';
import type { Enquadro } from '../palco';
import { Cena } from './cena';

/** Câmera da cena: a partir de cada instante, para onde olhar. */
const CORTES: [number, Enquadro][] = [
  [0, { x: -0.32, y: 0.84, z: 0, meiaLargura: 1.42, meiaAltura: 1.15, elevacao: 0.14 }],
  [3.35, { x: 0.22, y: 0.7, z: 0, meiaLargura: 0.92, meiaAltura: 0.9, elevacao: 0.12 }],
  [E.bu, { x: 0.08, y: 1.06, z: 0, meiaLargura: 1.15, meiaAltura: 1.42, elevacao: 0.13 }],
  [E.latidos[0] - 0.3, { x: 0.08, y: 0.98, z: 0, meiaLargura: 1.27, meiaAltura: 1.2, elevacao: 0.14 }],
  [8.1, { x: -0.32, y: 0.84, z: 0, meiaLargura: 1.44, meiaAltura: 1, elevacao: 0.12 }],
  [E.aproxima, { x: 0.1, y: 0.8, z: 0, meiaLargura: 0.98, meiaAltura: 0.95, elevacao: 0.12 }],
  [E.solta + 0.12, { x: -0.22, y: 0.88, z: 0, meiaLargura: 1.12, meiaAltura: 1.05, elevacao: 0.13 }],
  [E.procura - 0.15, { x: LUGAR.caixa - 0.02, y: 0.72, z: 0, meiaLargura: 0.62, meiaAltura: 0.7, elevacao: 0.12 }],
];

export class CenaJuntos extends Cena {
  private corte = 0;
  private boca = new THREE.Vector3();
  private cabeca = new THREE.Vector3();
  entrar(anim: Anim, trocou: boolean): void {
    const { palhaco: p, bolinhas: b, quintal: q, palco } = this.m, cena = anim === 'encontro';
    b.raiz.visible = b.pronta && cena;
    p.raiz.visible = true;
    p.prender(null);
    p.escala = ESCALA_NO_ENCONTRO;
    p.casa.x = LUGAR.caixa; p.casa.z = 0; p.casa.giro = -2.3;
    b.raiz.position.set(LUGAR.longe, 0, 0);
    b.raiz.rotation.y = 0;
    b.raiz.userData.giro = 0;
    palco.enquadrar(cena ? CORTES[0][1] : CORTES[CORTES.length - 1][1]);
    q.focarSombra(-0.4, 0, 3.4);
    if (cena || trocou) p.reiniciar();
    this.corte = 0;
  }
  override sair(): void { const { palhaco: p, bolinhas: b } = this.m; p.prender(null); p.raiz.visible = b.raiz.visible = false; }
  duracao(anim: Anim): number { return anim === 'encontro' ? E.fim : DURACAO_PALHACO.parado; }
  avancar(dt: number, t: number, anim: Anim): void {
    const { palhaco: p, bolinhas: b, quintal: q, palco } = this.m, cena = anim === 'encontro', camera = palco.camera.position;
    if (cena && this.corte < CORTES.length && t >= CORTES[this.corte][0]) palco.enquadrar(CORTES[this.corte++][1], false);
    if (cena) { b.atualizar(dt, { anim: 'encontro', t, camera }); b.raiz.updateMatrixWorld(true); b.mordida.localToWorld(this.boca.set(0.045, 0, 0)); b.mordida.localToWorld(this.cabeca.set(-0.45, 0.2, 0)); p.prender(t >= E.morde && t < E.solta ? this.boca : null); }
    p.atualizar(dt, { anim: cena ? 'encontro' : 'parado', t, camera, outro: cena ? this.cabeca : null });
    q.animar(dt, t, false);
  }
}
