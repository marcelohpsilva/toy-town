// De vez em quando a Snow atravessa a calçada com lixo na boca. Ela é um gigante aqui: pula o monte e não vê ninguém. Quem toca nela ganha o que cair.
import * as THREE from 'three';
import { TAU, limitar, suave } from '../../nucleo/matematica';
import { malha, verniz } from '../../nucleo/pecas';
import { PASSADA } from '../../bonecos/snow/modelo';
import type { Mundo } from '../mundo';
import { CORES_DE_SUCATA, ENTULHO, pecinha, type Entulho } from './pecinhas';
import { MONTE_EM } from './planta';

const ESCALA = 0.72, VELOCIDADE = 1.75, LONGE = 3.7, Z = 3.78, SUSTO = 0.75, FIM = 3.4;

export class VisitaDaSnow {
  passando = false;
  /** Instante em que ela largou o lixo. Negativo: ainda está com ele. */
  private largou = -1; private t = 0; private x = 0; private lado: 1 | -1 = -1; private galopou = 0;
  private lixo: THREE.Mesh | null = null; private forma: Entulho = 'carretel';
  private boca = new THREE.Vector3();
  constructor(private readonly m: Mundo) {}

  get comLixo(): boolean { return this.passando && this.largou < 0; }
  comecar(): void {
    const b = this.m.snow;
    if (this.passando || !b.pronta) return;
    this.passando = true; this.largou = -1; this.t = 0; this.lado = this.lado > 0 ? -1 : 1; this.x = -LONGE * this.lado; this.galopou = 0;
    this.forma = ENTULHO[Math.floor(Math.random() * ENTULHO.length)];
    this.lixo ??= malha(new THREE.BufferGeometry(), verniz(this.m.reflexo));
    this.lixo.geometry.dispose(); this.lixo.geometry = pecinha(this.forma, CORES_DE_SUCATA[Math.floor(Math.random() * CORES_DE_SUCATA.length)]);
    this.lixo.position.set(0.06, -0.04, 0); this.lixo.rotation.set(0.3, Math.PI / 2, 0); this.lixo.scale.setScalar(1.35); this.lixo.visible = true;
    b.mordida.add(this.lixo);
    b.raiz.scale.setScalar(ESCALA); b.raiz.visible = true;
  }
  /** Levou um susto: abre a boca, olha para os lados e vai embora sem o lixo. Devolve de onde a coisa cai. */
  derrubar(): { de: THREE.Vector3; forma: Entulho } | null {
    if (!this.comLixo) return null;
    this.largou = this.t; this.m.snow.cutucar();
    this.lixo!.getWorldPosition(this.boca); this.lixo!.visible = false;
    return { de: this.boca, forma: this.forma };
  }
  parar(): void {
    const b = this.m.snow;
    if (this.lixo) b.mordida.remove(this.lixo);
    this.passando = false; b.raiz.visible = false; b.raiz.scale.setScalar(1); b.raiz.userData.giro = 0; b.raiz.position.set(0, 0, 0);
  }
  avancar(dt: number): void {
    if (!this.passando) return;
    const { snow: b, palco } = this.m, v = this.largou < 0 ? -1 : this.t - this.largou, assustada = v >= 0 && v < SUSTO;
    this.t += dt;
    if (!assustada) this.x += this.lado * VELOCIDADE * (v >= 0 ? 1.6 : 1) * dt;
    const pulo = limitar(1 - Math.abs(this.x - MONTE_EM.x) / 1.05, 0, 1), y = 0.85 * suave(pulo * 1.25) * (assustada ? 0.2 : 1);
    b.raiz.position.set(this.x, y, Z); b.raiz.userData.giro = this.lado > 0 ? 0 : Math.PI;
    if (v >= 0 && v < FIM) b.atualizar(dt, { anim: 'resgate', t: v, camera: palco.camera.position }); else b.atualizar(dt, { anim: 'correr', t: this.t, camera: palco.camera.position });
    for (const k of b.mordida.children) if (k !== this.lixo) k.visible = false;
    // patas no chão, uma batida por meio galope
    const passo = Math.floor(this.t / (TAU / PASSADA / 2));
    if (passo !== this.galopou && !assustada && y < 0.1) { this.galopou = passo; this.m.dizer('patinha', { vol: 0.5, tom: passo % 2 ? -3 : 0 }); }
    if (Math.abs(this.x) > LONGE + 0.1) this.parar();
  }
}
