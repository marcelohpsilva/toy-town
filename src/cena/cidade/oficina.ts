// A oficina na aba da frente: bancada de palitos, toldo de pano e ferramentas penduradas. Antes dela, só o risco de giz e uma placa. O banco de régua ao lado é de quem espera casa.
import * as THREE from 'three';
import { desenharFigura } from '../../nucleo/figuras';
import { tela } from '../../nucleo/desenho';
import { TAU, limitar, suave } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { alcance, guardar, tintaDaCidade } from './construcao';
import { CALCADA_DE_ESPERA, OFICINA_EM } from './planta';
import { LATA, MADEIRA, PLASTICO, fosforo, lapis, palito, tampa } from './retalhos';

/** Altura do assento do banco: quem espera fica de pé em cima dele, para ser visto. */
export const BANCO_ALTO = 0.13;
const L = 0.98, F = 0.3, A = 0.27;
function bancada(): THREE.BufferGeometry {
  const c = new Cola();
  // tampo de palitos sobre dois carretéis
  for (let i = 0; i < 5; i++) c.por(new THREE.BoxGeometry(L - 0.02 * (i % 2), 0.028, F / 5 - 0.006), ['#e6c48f', '#d9a866', '#e9d9a6', '#c98f55', '#e6c48f'][i], encaixe(0.01 * (i % 2), A, -F / 2 + (F / 5) * (i + 0.5)), MADEIRA);
  for (const s of [-1, 1]) { c.por(new THREE.CylinderGeometry(0.062, 0.062, 0.2, 18), s < 0 ? '#d7263d' : '#2f7de1', encaixe(s * 0.36, 0.13, 0), PANO); for (const y of [0.02, 0.245]) c.por(new THREE.CylinderGeometry(0.095, 0.095, 0.035, 20), '#d9a866', encaixe(s * 0.36, y, 0), MADEIRA); }
  // torno, tampinha com parafusos e um martelo de palito
  c.por(new THREE.BoxGeometry(0.12, 0.05, 0.1), '#2f7de1', encaixe(-0.35, A + 0.04, 0.03), TINTA).por(new THREE.BoxGeometry(0.035, 0.075, 0.1), '#2f7de1', encaixe(-0.41, A + 0.09, 0.03), TINTA).por(new THREE.BoxGeometry(0.035, 0.075, 0.1), '#8fa0ad', encaixe(-0.32, A + 0.09, 0.03), ACO).por(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 8), '#c4ccd4', encaixe(-0.26, A + 0.085, 0.03, 0, 0, Math.PI / 2), ACO);
  tampa(c, '#2f9a35', encaixe(0.3, A + 0.05, 0.05, Math.PI), '#1b2747');
  for (let i = 0; i < 5; i++) c.por(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 7), '#c4ccd4', encaixe(0.27 + 0.02 * i, A + 0.05, 0.04 + 0.014 * (i % 3), 0.5 * i, 0, 1.1 + 0.4 * i), ACO);
  c.por(new THREE.CapsuleGeometry(0.014, 0.17, 4, 8), '#d9a866', encaixe(0.03, A + 0.032, 0.05, 0, 0.5, Math.PI / 2), MADEIRA).por(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 14), '#6b7883', encaixe(0.105, A + 0.045, 0.01, Math.PI / 2, 0, 0.5), ACO);
  // o fundo: três lápis, um varal de ferramentas e o toldo
  lapis(c, [-0.46, 0, -0.17], [-0.46, 0.7, -0.17], '#ffc629', 0.024); lapis(c, [0.46, 0, -0.17], [0.46, 0.7, -0.17], '#43b649', 0.024);
  for (let i = 0; i < 9; i++) palito(c, -0.38 + 0.095 * i, 0.3, -0.18, 0.34 + 0.02 * (i % 2), ['#c98f55', '#d9a866', '#e6c48f'][i % 3], { larg: 0.092, esp: 0.018 });
  c.por(new THREE.TorusGeometry(0.045, 0.013, 7, 16, 4.6), '#c4ccd4', encaixe(-0.24, 0.53, -0.155, 0, 0, 2), ACO).por(new THREE.CapsuleGeometry(0.014, 0.1, 3, 8), '#c4ccd4', encaixe(-0.24, 0.44, -0.155), ACO);
  c.por(new THREE.TorusGeometry(0.032, 0.01, 7, 14), '#d7263d', encaixe(0.21, 0.42, -0.155), PLASTICO).por(new THREE.TorusGeometry(0.032, 0.01, 7, 14), '#d7263d', encaixe(0.285, 0.42, -0.155), PLASTICO).por(new THREE.BoxGeometry(0.016, 0.15, 0.008), '#c4ccd4', encaixe(0.235, 0.52, -0.153, 0, 0, -0.2), ACO).por(new THREE.BoxGeometry(0.016, 0.15, 0.008), '#c4ccd4', encaixe(0.262, 0.52, -0.149, 0, 0, 0.2), ACO);
  for (let i = 0; i < 8; i++) { const x = -0.49 + 0.14 * i; c.por(new THREE.BoxGeometry(0.14, 0.012, 0.36), i % 2 ? '#fff8e7' : '#d7263d', encaixe(x, 0.67, 0, 0.34), PANO).por(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 14, 1, false, -Math.PI / 2, Math.PI), i % 2 ? '#fff8e7' : '#d7263d', encaixe(x, 0.608, 0.172, Math.PI / 2), PANO); }
  return c.geometria();
}
/** Régua sobre duas bobinas: três lugares marcados em centímetros. */
function banco(): THREE.BufferGeometry {
  const c = new Cola(), l = 1.44;
  c.por(new THREE.BoxGeometry(l, 0.022, 0.17), '#ffd23c', encaixe(0, BANCO_ALTO - 0.011, 0), PLASTICO);
  for (let i = 0; i < 29; i++) c.por(new THREE.BoxGeometry(0.007, 0.004, i % 4 ? 0.03 : 0.055), '#1b2747', encaixe(-l / 2 + 0.02 + i * 0.05, BANCO_ALTO + 0.001, 0.085 - (i % 4 ? 0.015 : 0.0275)), TINTA);
  for (const s of [-1, 1]) c.por(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 16), '#8a4be0', encaixe(s * 0.58, 0.055, 0), LATA).por(new THREE.CylinderGeometry(0.066, 0.066, 0.014, 18), '#2b2f3a', encaixe(s * 0.58, 0.007, 0), BORRACHA);
  fosforo(c, [-0.71, 0, -0.08], [-0.71, 0.3, -0.08]); fosforo(c, [0.71, 0, -0.08], [0.71, 0.3, -0.08]); fosforo(c, [-0.72, 0.24, -0.08], [0.72, 0.24, -0.08], 0.011);
  return c.geometria();
}

export class OficinaDaAba {
  readonly raiz = grupo(OFICINA_EM.x, OFICINA_EM.y, OFICINA_EM.z);
  readonly banco: THREE.Group;
  private feita = grupo(); private risco: THREE.Mesh; private placa: THREE.Group;
  private aberta = false; private nasce = 9; private tranco = 9;
  constructor(env: THREE.Texture | null) {
    const b = CALCADA_DE_ESPERA, m = tintaDaCidade(env), semDedo = (o: THREE.Object3D) => { o.traverse((q) => { q.raycast = () => {}; }); return o; };
    this.feita.add(semDedo(malha(guardar('oficina', bancada), m)));
    this.banco = grupo(b[1].x, 0.012, b[1].z - 0.02); this.banco.add(semDedo(malha(guardar('banco', banco), m)));
    this.risco = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela(232, 100, (x) => { x.strokeStyle = '#fff8e7'; x.lineWidth = 7; x.setLineDash([20, 13]); x.lineCap = 'round'; x.strokeRect(9, 9, 214, 82); }) }));
    this.risco.position.y = 0.008; semDedo(this.risco);
    // a placa da obra que falta: um palito e o desenho da chave
    const chapa = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, map: tela(160, 160, (x) => { x.fillStyle = '#ffd23c'; x.strokeStyle = '#1b2747'; x.lineWidth = 9; x.beginPath(); x.roundRect(7, 7, 146, 146, 30); x.fill(); x.stroke(); desenharFigura(x, 'chave', 80, 80, 112); }) }));
    chapa.position.set(0, 0.44, 0.02); chapa.castShadow = true;
    this.placa = grupo(); this.placa.add(malha(guardar('pauDaOficina', () => palito(new Cola(), 0, 0, 0, 0.5, '#e9c893', { larg: 0.06 }).geometria()), m), chapa); this.placa.rotation.x = -0.14; semDedo(this.placa);
    this.raiz.add(this.feita, this.risco, this.placa, alcance(1.2, 0.86, 0.6, 'oficina')); this.raiz.userData.parte = 'oficina';
    this.ajustar(false);
  }
  /** `ja`: aparece pronta, sem cerimônia. */
  ajustar(tem: boolean, ja = true): void { if (tem === this.aberta && ja && this.nasce > 1) return; this.aberta = tem; this.feita.visible = this.banco.visible = tem; this.risco.visible = this.placa.visible = !tem; this.nasce = ja || !tem ? 9 : 0; }
  balancar(): void { this.tranco = 0; }
  get topo(): THREE.Vector3 { return new THREE.Vector3(this.raiz.position.x, this.raiz.position.y + (this.aberta ? 0.76 : 0.66), this.raiz.position.z); }
  avancar(dt: number, t: number, chama = 0): void {
    this.nasce += dt; this.tranco += dt;
    const u = this.nasce, k = Math.exp(-this.tranco * 5), cai = u < 1.1 ? 1 - suave(limitar(u / 0.32, 0, 1)) : 0, q = u >= 0.32 && u < 1.6 ? Math.exp(-(u - 0.32) * 6) * Math.cos((u - 0.32) * 24) : 0;
    this.feita.position.y = 1.4 * cai; this.feita.scale.set(1 + 0.1 * q + 0.04 * k * Math.cos(this.tranco * 24), 1 - 0.2 * q - 0.1 * k * Math.cos(this.tranco * 24), 1 + 0.1 * q); this.feita.rotation.z = 0.05 * k * Math.sin(this.tranco * 20);
    const b = u < 1.4 ? suave(limitar((u - 0.5) / 0.3, 0, 1)) : 1; this.banco.scale.setScalar(Math.max(0.001, b));
    this.placa.rotation.z = 0.05 * Math.sin(t * 1.3) + 0.16 * k * Math.sin(this.tranco * 20); this.placa.position.y = 0.09 * chama * Math.abs(Math.sin(t * 4.5)); (this.risco.material as THREE.MeshBasicMaterial).opacity = 0.65 + 0.35 * Math.sin((t * TAU) / 1.6);
  }
}
