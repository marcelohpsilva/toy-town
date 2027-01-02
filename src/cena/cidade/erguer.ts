// Do que as regras guardam para o que aparece no lote: que construção é, onde ela fica e como se vê de longe.
import * as THREE from 'three';
import type { Predio } from '../../regras/cidade';
import type { DeSucata } from '../../regras/precos';
import { assar } from './assar';
import { Barraco } from './barraco';
import { Casinha } from './casas';
import { guardar, type Construcao } from './construcao';
import { Mineradora } from './mineradora';
import { CASA_GRANDE, LOTES, noLote } from './planta';
import { Quartel } from './quartel';
import { Torre } from './torre';

type Molde = new (nivel: number, cor: number, env: THREE.Texture | null) => Construcao;
const MOLDES: Record<DeSucata, Molde> = { barraco: Barraco, mineradora: Mineradora, torre: Torre, quartel: Quartel };
export const modelo = (p: Pick<Predio, 'tipo' | 'modelo' | 'nivel'>, i: number, env: THREE.Texture | null): Construcao => (p.tipo === 'casa' ? new Casinha(p.modelo, p.nivel, i, env) : new MOLDES[p.tipo](p.nivel, i, env));
/** Põe a construção no canto dela, dentro do lote. */
export function assentar(o: THREE.Object3D, i: number): void { const l = LOTES[i], q = noLote(i, 'casa'); o.position.set(q.x, l.y, q.z); o.rotation.y = -l.lado * 0.16; o.scale.setScalar(CASA_GRANDE); }
/** O retrato de uma construção, igual para todas as que têm a mesma cara. */
export function retrato(p: Pick<Predio, 'tipo' | 'modelo' | 'nivel' | 'quebrado'>, i: number, env: THREE.Texture | null): THREE.BufferGeometry {
  return guardar(`retrato|${p.tipo}|${p.tipo === 'casa' ? p.modelo : ''}|${p.nivel}|${i}|${p.quebrado ? 1 : 0}`, () => { const v = modelo(p, i, env); v.entortar(p.quebrado ? 1 : 0, true); v.avancar(0); return assar(v.raiz, 0.06); });
}
