// A sucata que o jogador junta: montinhos na grama, caçamba da mineradora e o que voa até o contador. Seis peças, uma malha para cada.
import * as THREE from 'three';
import { verniz } from '../../nucleo/pecas';
import { CORES_DE_SUCATA, pecinha, type Entulho } from './pecinhas';
import { Revoada, enviar, type Lugar } from './revoada';

const FORMAS: readonly Entulho[] = ['tampinha', 'parafuso', 'engrenagem', 'bloco', 'botao', 'roda'], LOTACAO = 56, TAM = 1.5, R = 0.17;
/** Uma no meio, um anel em volta e o resto por cima: serve para uma peça só e para a pilha cheia. */
const PILHA: readonly Lugar[] = [
  [0, 0, 0], [R * 1.25, 0, 0.05], [-R * 1.05, 0, R * 0.8], [-R * 0.55, 0, -R * 1.15], [R * 0.75, 0, -R * 1.2], [R * 0.5, 0, R * 1.35], [-R * 1.75, 0, -R * 0.25],
  [R * 0.35, 0.085, -0.02], [-R * 0.6, 0.085, 0.03], [0.02, 0.085, R * 0.75], [R * 0.1, 0.085, -R * 0.75], [0, 0.165, 0.02],
];

export class Sucata extends Revoada {
  readonly grupo = new THREE.Group();
  private malhas: THREE.InstancedMesh[]; private n = FORMAS.map(() => 0); private cores = CORES_DE_SUCATA.map((c) => new THREE.Color(c)); private aco = new THREE.Color('#dfe6ee');

  constructor(env: THREE.Texture | null) {
    super(PILHA, 0.02);
    const m = verniz(env);
    this.malhas = FORMAS.map((f) => {
      const g = pecinha(f, '#ffffff'), a = new THREE.InstancedMesh(g, m, LOTACAO);
      // o parafuso e a pilha nascem deitados de lado: centraliza para girarem no próprio eixo
      g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-c.x, 0, -c.z);
      a.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LOTACAO * 3), 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
      a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      a.castShadow = true; a.frustumCulled = false; a.count = 0; a.raycast = () => {};
      return a;
    });
    this.grupo.add(...this.malhas);
  }
  private o = new THREE.Object3D();
  protected comecar(): void { this.n.fill(0); }
  protected por(p: THREE.Vector3, escala: number, cor: number, giro: number): void {
    const k = cor % FORMAS.length, i = this.n[k], { o } = this, m = this.malhas[k];
    if (i >= LOTACAO) return;
    this.n[k]++;
    o.position.copy(p); o.scale.setScalar(TAM * escala); o.rotation.set(giro * 1.3 + 0.1 * ((cor % 5) - 2), cor * 2.4 + giro, 0.12 * ((cor % 7) - 3)); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); m.setColorAt(i, FORMAS[k] === 'parafuso' ? this.aco : this.cores[(cor * 5 + Math.floor(cor / 6)) % this.cores.length]);
  }
  protected terminar(): void { this.malhas.forEach((m, k) => enviar(m, this.n[k])); }
}
