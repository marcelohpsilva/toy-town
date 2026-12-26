// O contrarregra. Uma cena é uma função do tempo: a cada quadro ela diz onde está cada objeto, e o que não foi pedido some.
// As medidas são em palmos, a partir do centro do palco: x para a direita, y para cima, z para o jogador. O giro 0 olha para o jogador.
import * as THREE from 'three';
import type { Gesto } from '../../bonecos/gesto';
import type { Sopro } from '../../bonecos/boneco';
import type { NomeDaFigura } from '../../nucleo/figuras';
import { limitar, sorteio } from '../../nucleo/matematica';
import type { Tipo } from '../../regras/conteudo';
import type { NomeSom } from '../../som/receitas';
import type { Tom } from '../gente';
import { coisa, folha, type NomeDaCoisa, type Papel } from './coisas';

export interface Bastidor {
  som(nome: NomeSom, vol: number, tom: number): void;
  voz(t: Tipo, tom: Tom, vol: number): void;
  sopro(tipo: Sopro, em: THREE.Vector3, para: THREE.Vector3, forca: number, cor?: string): void;
  tremer(forca: number): void;
  /** Luz da sala: 1 é a de sempre. Na rua, nada acontece. */
  luz(forca: number, cor?: string): void;
}
export interface Lugar { giro?: number; rx?: number; rz?: number; tam?: number; tx?: number; ty?: number; tz?: number }
/** Um papel da cena: quem é, e que tamanho tem um palmo dele no palco. */
export interface Papelada { tipo: Tipo; escala: number }

const P = new THREE.Vector3(), D = new THREE.Vector3(), ACIMA = [0, 1, 0.2] as const;
/** Ombro e braço de cada um, em palmos, para saber onde a mão está. */
const OMBRO: Record<Tipo, readonly [frente: number, alto: number, lado: number, braco: number]> = {
  robo: [0, 1.25, 0.47, 0.64], urso: [0, 1.05, 0.24, 0.53], palhaco: [0, 1.55, 0.15, 0.95], soldado: [0, 1.12, 0.32, 0.56], mecanico: [0, 1.0, 0.35, 0.58], boneca: [0, 1.36, 0.2, 0.62], carrinho: [0.02, 0.56, 0.44, 0.62], articulado: [0, 1.33, 0.36, 0.64], massinha: [0.02, 0.58, 0.5, 0.52], dinossauro: [0.24, 1.08, 0.23, 0.27],
};
export const olhos: Record<Tipo, readonly [frente: number, alto: number]> = { robo: [0.38, 1.72], urso: [0.42, 1.5], palhaco: [0.45, 2.1], soldado: [0.32, 1.6], mecanico: [0.3, 1.55], boneca: [0.32, 1.95], carrinho: [0.9, 0.75], articulado: [0.27, 1.88], massinha: [0.4, 1.1], dinossauro: [0.55, 1.75] };

export class Ensaio {
  /** Segundos desde que a cena começou, e quanto passou neste quadro. */
  t = 0; dt = 0;
  readonly grupo = new THREE.Group();
  elenco: Papelada[] = [];
  /** Sorteio que não muda enquanto a cena não recomeça. */
  semente = 1;
  /** Na rua a mesma cena serve para os dois lados: com -1, tudo se passa espelhado. */
  lado: 1 | -1 = 1;
  /** Placas e papéis maiores, para serem lidos do alto da cidade. */
  letreiro = 1;
  private antes = -1;
  private pecas = new Map<string, THREE.Object3D>(); private pedidas = new Set<string>();
  private iguais = new Map<string, number>();
  constructor(private env: THREE.Texture | null, readonly b: Bastidor, readonly palmo: number) { this.grupo.scale.setScalar(palmo); }

  comecar(elenco: Papelada[], semente = 1): void { this.t = 0; this.antes = -1; this.elenco = elenco; this.semente = semente; this.limpar(); }
  /** Abre o quadro. Chame antes de mover os bonecos, e `fecharQuadro` depois. */
  abrirQuadro(dt: number, dura = Infinity): void { this.antes = this.t; this.dt = dt; this.t += dt; if (this.t >= dura) { this.t %= dura; this.antes = -1; } this.pedidas.clear(); this.iguais.clear(); }
  fecharQuadro(): void { for (const [k, o] of this.pecas) o.visible = this.pedidas.has(k); }
  limpar(): void { for (const o of this.pecas.values()) o.visible = false; }

  /** A cena passou por este instante agora? */
  em(x: number): boolean { return this.antes < x && this.t >= x; }
  /** A cada `passo` segundos entre `a` e `b`: devolve qual volta é, ou -1. */
  cada(a: number, b: number, passo: number): number { if (this.t < a || this.t > b) return -1; const n = Math.floor((this.t - a) / passo); return this.antes < a + n * passo ? n : -1; }
  acaso(i: number): number { return sorteio(this.semente * 131 + i * 977 + 7)(); }

  // ---------- som, fumaça e luz ----------
  som(x: number, nome: NomeSom, vol = 1, tom = 0): void { if (this.em(x)) this.b.som(nome, vol, tom); }
  toca(nome: NomeSom, vol = 1, tom = 0): void { this.b.som(nome, vol, tom); }
  voz(x: number, t: Tipo, tom: Tom, vol = 1): void { if (this.em(x)) this.b.voz(t, tom, vol); }
  tremer(f: number): void { this.b.tremer(f); }
  luz(f: number, cor?: string): void { this.b.luz(f, cor); }
  private noMundo(x: number, y: number, z: number): THREE.Vector3 { return this.grupo.localToWorld(P.set(x, y, z)); }
  sopro(tipo: Sopro, x: number, y: number, z: number, para: readonly [number, number, number] = ACIMA, forca = 1, cor?: string): void { this.b.sopro(tipo, this.noMundo(x, y, z), D.set(...para).transformDirection(this.grupo.matrixWorld), forca, cor); }
  /** Nuvem redonda no chão. */
  poeira(x: number, y: number, z: number, raio = 0.4, n = 6, tipo: Sopro = 'poeira', cor?: string): void { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.sopro(tipo, x + raio * Math.cos(a), y, z + raio * Math.sin(a), [Math.cos(a), 0.6, Math.sin(a)], 1.2, cor); } }

  // ---------- objetos ----------
  private pegar(k: string, faz: () => THREE.Object3D): THREE.Object3D { const n = this.iguais.get(k) ?? 0, id = `${k}#${n}`; this.iguais.set(k, n + 1); this.pedidas.add(id); let o = this.pecas.get(id); if (!o) { o = faz(); o.traverse((q) => { q.raycast = () => {}; }); this.pecas.set(id, o); this.grupo.add(o); } o.visible = true; return o; }
  private assentar(o: THREE.Object3D, x: number, y: number, z: number, { giro = 0, rx = 0, rz = 0, tam = 1, tx = 1, ty = 1, tz = 1 }: Lugar): void { o.position.set(x, y, z); o.rotation.set(rx, giro, rz, 'YXZ'); o.scale.set(Math.max(0.001, tam * tx), Math.max(0.001, tam * ty), Math.max(0.001, tam * tz)); }
  /** Põe um objeto em cena neste quadro. Pedir o mesmo nome duas vezes põe dois. */
  poe(n: NomeDaCoisa, x: number, y: number, z: number, l: Lugar = {}): void { this.assentar(this.pegar(n, () => coisa(n, this.env)), x, y, z, l); }
  /** Uma placa, um bilhete ou um balão com desenho, pelo centro do papel. */
  mostra(papel: Papel, figura: NomeDaFigura | Tipo, x: number, y: number, z: number, l: Lugar = {}): void { this.assentar(this.pegar(`${papel}|${figura}`, () => folha(papel, figura)), x, y, z, this.letreiro === 1 ? l : { ...l, tam: (l.tam ?? 1) * this.letreiro }); }
  /** Voa em arco de um ponto a outro, com `u` de 0 a 1. */
  voa(n: NomeDaCoisa, u: number, de: readonly [number, number, number], para: readonly [number, number, number], alto: number, l: Lugar = {}, gira = 2): void { if (u <= 0 || u >= 1) return; this.poe(n, de[0] + (para[0] - de[0]) * u, de[1] + (para[1] - de[1]) * u + alto * 4 * u * (1 - u), de[2] + (para[2] - de[2]) * u, { ...l, rz: (l.rz ?? 0) - gira * Math.PI * u, rx: (l.rx ?? 0) + gira * u }); }

  // ---------- quem está em cena ----------
  /** Leva o boneco a um ponto do palco. `giro` positivo vira para a direita da tela. */
  anda(g: Gesto, i: number, x: number, z = 0, giro = 0, y = 0): void { const k = this.palmo / this.elenco[i].escala; g.p.x = z * k; g.p.z = -x * k; g.p.y = y * k; g.p.giro = giro; }
  /** Onde está a mão `i` (0 fica à esquerda da tela quando ele olha para o jogador), em palmos do palco. */
  mao(g: Gesto, quem: number, i: 0 | 1): [number, number, number] {
    const { tipo, escala } = this.elenco[quem], r = escala / this.palmo, [of, oy, ol, L] = OMBRO[tipo], h = g.m[i], l = i ? -1 : 1, f = of + h.x * L, a = (oy + h.y * L - 0.25 * g.p.abaixa) * g.p.amassa + (tipo === 'palhaco' ? g.p.mola : 0), d = l * (ol + h.z * L);
    return this.ponto(g, quem, f + 0.35 * g.p.frente * a, a, d, r);
  }
  /** Um ponto do corpo (frente, altura, lado +Z) em palmos do palco. */
  ponto(g: Gesto, quem: number, f: number, a: number, d = 0, r = this.elenco[quem].escala / this.palmo): [number, number, number] { const { p } = g, q = p.giro - p.gira * 0.8, s = Math.sin(q), c = Math.cos(q); return [(-p.z + 0) * r + r * (f * s - d * c), r * (a + p.y), p.x * r + r * (f * c + d * s)]; }
  cabeca(g: Gesto, quem: number): [number, number, number] { const [f, a] = olhos[this.elenco[quem].tipo]; return this.ponto(g, quem, f + 0.3 * g.p.frente, a * g.p.amassa * g.p.alto + (this.elenco[quem].tipo === 'palhaco' ? g.p.mola : 0) + g.p.pesc); }
  tamanho(quem: number): number { return this.elenco[quem].escala / this.palmo; }
}
/** De 0 a 1 entre dois instantes, em linha reta. */
export const entre = (t: number, a: number, b: number): number => limitar((t - a) / (b - a), 0, 1);
/** Quique que perde força: 1 no começo, 0 no fim. */
export const quica = (u: number, freio = 5, ritmo = 20): number => (u < 0 ? 0 : Math.exp(-u * freio) * Math.cos(u * ritmo));
