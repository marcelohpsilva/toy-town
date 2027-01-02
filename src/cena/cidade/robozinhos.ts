// Os robozinhos que trabalham na rua. O catador vem com cada caixa e junta sucata de verdade. Os outros quatro são só vida: carteiro, pintor de faixas, jardineiro e guarda de trânsito.
// Todos moram na conta da cidade, e não na da tela. Cada serviço é um roteiro que anda um pouco por quadro: dá para ler de cima para baixo o que acontece.
import * as THREE from 'three';
import { TAU, janela, limitar, misturar, suave } from '../../nucleo/matematica';
import { ACO, BORRACHA, Cola, PANO, PAPEL, TINTA, encaixe, grupo, malha } from '../../nucleo/pecas';
import { caixasAbertas, type Cidade } from '../../regras/cidade';
import { lugarDaCaixa } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import type { Mundo } from '../mundo';
import { Rota } from './andar';
import { guardar, tintaDaCidade } from './construcao';
import { pecinha } from './pecinhas';
import { CAIXA, RUA, caminho, noLote, type Ponto } from './planta';
import { PLASTICO, entre, estrela, tampa } from './retalhos';

// ---------- corpos ----------
/** Corpo de lata, duas rodas e antena. Olha para +X, como todo mundo. */
function lataria(cor: string, risco: string): Cola {
  const c = new Cola();
  for (const s of [1, -1]) for (const x of [0.05, -0.05]) c.por(new THREE.CylinderGeometry(0.046, 0.046, 0.034, 14), '#2b3142', encaixe(x, 0.046, s * 0.083, Math.PI / 2), BORRACHA).por(new THREE.CylinderGeometry(0.02, 0.02, 0.038, 10), '#ffc629', encaixe(x, 0.046, s * 0.083, Math.PI / 2), PLASTICO);
  c.por(new THREE.CapsuleGeometry(0.066, 0.07, 5, 14), cor, encaixe(0, 0.13, 0, Math.PI / 2, 0, 0, 1, 1, 1.05), TINTA).por(new THREE.CylinderGeometry(0.069, 0.069, 0.022, 20), risco, encaixe(0, 0.13, 0, Math.PI / 2), TINTA);
  return c.por(new THREE.CylinderGeometry(0.02, 0.024, 0.05, 10), '#9aa7b5', [0, 0.2, 0], ACO);
}
/** A cabeça, com a base no pescoço: assim ela vira e balança no lugar certo. */
function cabecinha(cor: string): Cola {
  const c = new Cola().por(new THREE.CapsuleGeometry(0.056, 0.075, 5, 14), cor, encaixe(0, 0.06, 0, Math.PI / 2, 0, 0, 1, 1, 1.02), TINTA);
  c.por(new THREE.CapsuleGeometry(0.036, 0.075, 4, 12), '#16233f', encaixe(0.03, 0.06, 0, Math.PI / 2, 0, 0, 0.95, 1, 1), [0, 0.2]);
  return c;
}
const LUZ = '#8ff4ff';
/** Os olhos são luz na tela: trocar de cara é trocar de desenho. */
const OLHOS = {
  normal: (c: Cola, s: number) => c.por(new THREE.SphereGeometry(0.0155, 10, 8), LUZ, encaixe(0.063, 0.062, s * 0.034, 0, 0, 0, 0.4, 1.25, 1), TINTA),
  feliz: (c: Cola, s: number) => c.por(new THREE.TorusGeometry(0.014, 0.0052, 6, 12, Math.PI), LUZ, encaixe(0.065, 0.056, s * 0.034, 0, Math.PI / 2), TINTA),
  susto: (c: Cola, s: number) => c.por(new THREE.TorusGeometry(0.0165, 0.005, 6, 16), LUZ, encaixe(0.065, 0.064, s * 0.036, 0, Math.PI / 2), TINTA),
  farto: (c: Cola, s: number) => c.por(new THREE.BoxGeometry(0.006, 0.009, 0.032), LUZ, encaixe(0.065, 0.06, s * 0.034, s * 0.22), TINTA),
} as const;
type Olho = keyof typeof OLHOS;
const olhos = (n: Olho): THREE.BufferGeometry => guardar(`robozinho|${n}`, () => { const c = new Cola(); for (const s of [1, -1]) OLHOS[n](c, s); return c.geometria(); });
/** Braço pendurado no ombro, com uma luva na ponta. */
const braco = (cor: string, luva = '#fff4dd'): Cola => new Cola().por(new THREE.CapsuleGeometry(0.0125, 0.075, 3, 8), cor, [0, -0.045, 0], TINTA).por(new THREE.SphereGeometry(0.024, 10, 8), luva, [0, -0.1, 0], TINTA);
const folhaDePapel = (c: Cola, x: number, y: number, z: number, rz = 0) => c.por(new THREE.BoxGeometry(0.008, 0.1, 0.075), '#ffffff', encaixe(x, y, z, 0, 0, rz), PAPEL).por(new THREE.BoxGeometry(0.01, 0.012, 0.05), '#d7263d', encaixe(x, y + 0.026, z, 0, 0, rz), PAPEL).por(new THREE.BoxGeometry(0.01, 0.006, 0.05), '#8a93a5', encaixe(x, y - 0.004, z, 0, 0, rz), PAPEL).por(new THREE.BoxGeometry(0.01, 0.006, 0.05), '#8a93a5', encaixe(x, y - 0.024, z, 0, 0, rz), PAPEL);

export type Oficio = 'carteiro' | 'pintor' | 'jardineiro' | 'guarda';
const MOLDE: Record<Oficio, { cor: string; risco: string; veste: (corpo: Cola, cabeca: Cola) => void; na: (direita: Cola) => void }> = {
  carteiro: { cor: '#2f7de1', risco: '#ffc629', veste(c, k) {
    c.por(new THREE.BoxGeometry(0.1, 0.085, 0.04), '#b3702c', encaixe(-0.01, 0.12, 0.13), PANO).por(new THREE.BoxGeometry(0.104, 0.04, 0.046), '#8f5620', encaixe(-0.01, 0.15, 0.13), PANO).por(new THREE.BoxGeometry(0.07, 0.05, 0.02), '#ffffff', encaixe(-0.005, 0.175, 0.128, 0, 0, 0.15), PAPEL);
    k.por(new THREE.CylinderGeometry(0.058, 0.066, 0.04, 18), '#1f4fa8', encaixe(-0.006, 0.128, 0, 0, 0, 0, 1, 1, 1.25), PANO).por(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 18, 1, false, 0, Math.PI), '#14233f', encaixe(0.045, 0.112, 0, 0, 0, 0, 1, 1, 1.3), PANO).por(estrela(0.018, 0.006), '#ffc629', encaixe(0.056, 0.13, 0, 0, Math.PI / 2), ACO);
  }, na: (d) => { folhaDePapel(d, 0.02, -0.12, 0, 0.1); } },
  pintor: { cor: '#f4f1ea', risco: '#e3202c', veste(c, k) {
    c.por(new THREE.CylinderGeometry(0.036, 0.03, 0.06, 14), '#cfd8e1', [-0.1, 0.1, 0], ACO).por(new THREE.CylinderGeometry(0.033, 0.033, 0.006, 14), '#ffffff', [-0.1, 0.13, 0], TINTA);
    for (const [x, y, z] of [[0.052, 0.15, 0.05], [0.04, 0.11, -0.06], [0.06, 0.12, 0.01]]) c.por(new THREE.SphereGeometry(0.014, 8, 6), ['#2f7de1', '#43b649', '#ffc629'][Math.round(y * 100) % 3], encaixe(x, y, z, 0, 0, 0, 0.5, 1, 1), TINTA);
    // chapéu de jornal
    k.por(new THREE.ConeGeometry(0.075, 0.075, 4), '#f7f2e4', encaixe(-0.005, 0.145, 0, 0, Math.PI / 4, 0, 0.62, 1, 1.05), PAPEL); for (const y of [0.13, 0.145]) k.por(new THREE.BoxGeometry(0.06, 0.004, 0.07), '#9aa0ab', [0.002, y, 0], PAPEL);
  }, na: (d) => { d.por(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 8), '#ffc629', encaixe(0.05, -0.13, 0, 0, 0, 0.9), PLASTICO).por(new THREE.CylinderGeometry(0.022, 0.022, 0.095, 14), '#ffffff', encaixe(0.115, -0.178, 0, Math.PI / 2), PANO); } },
  jardineiro: { cor: '#43b649', risco: '#ffc629', veste(c, k) {
    // cortador de grama na frente
    c.por(new THREE.BoxGeometry(0.11, 0.045, 0.16), '#e3202c', [0.15, 0.045, 0], TINTA).por(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14), '#2b3142', [0.15, 0.08, 0], PLASTICO).por(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 12), '#cfd8e1', encaixe(0.21, 0.025, 0, Math.PI / 2), ACO);
    for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.009, 1, 0.009), '#9aa7b5', entre([0.12, 0.06, s * 0.06], [0.03, 0.17, s * 0.075]), ACO);
    k.por(new THREE.CylinderGeometry(0.115, 0.12, 0.01, 22), '#eccb72', [0, 0.112, 0], PANO).por(new THREE.SphereGeometry(0.062, 16, 9, 0, TAU, 0, Math.PI / 2), '#eccb72', [0, 0.112, 0], PANO).por(new THREE.CylinderGeometry(0.063, 0.065, 0.018, 18), '#d7263d', [0, 0.124, 0], PANO);
  }, na: () => {} },
  guarda: { cor: '#22315c', risco: '#ffffff', veste(c, k) {
    c.por(estrela(0.022, 0.006), '#ffc629', encaixe(0.066, 0.15, 0.035, 0, Math.PI / 2), ACO);
    k.por(new THREE.CylinderGeometry(0.072, 0.056, 0.04, 20), '#ffffff', encaixe(-0.004, 0.132, 0, 0, 0, 0, 1, 1, 1.12), TINTA).por(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 20), '#14233f', encaixe(-0.004, 0.112, 0, 0, 0, 0, 1, 1, 1.15), PANO).por(new THREE.CylinderGeometry(0.046, 0.046, 0.007, 18, 1, false, 0, Math.PI), '#14233f', encaixe(0.045, 0.106, 0, 0, 0, 0.12, 1, 1, 1.25), PLASTICO).por(new THREE.SphereGeometry(0.014, 8, 6), '#ffc629', [0.06, 0.13, 0], ACO);
    k.por(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), '#e3202c', encaixe(0.085, 0.026, 0, 0, 0, Math.PI / 2), PLASTICO);
  }, na: () => {} },
};
/** O catador leva um cesto nas costas, já com alguma coisa dentro, e usa uma lâmpada de obra no lugar do chapéu. */
const catador = (): THREE.BufferGeometry => {
  const c = lataria('#ff7a24', '#ffe07a'); c.por(cabecinha('#ff9a3d').geometria(), 0xffffff, encaixe(0, 0.215, 0)).por(olhos('feliz').clone(), 0xffffff, encaixe(0, 0.215, 0));
  c.por(new THREE.CylinderGeometry(0.03, 0.034, 0.016, 14), '#2b3142', [0, 0.335, 0], PLASTICO).por(new THREE.SphereGeometry(0.027, 12, 7, 0, TAU, 0, Math.PI / 2), '#ffd23c', [0, 0.342, 0], [0, 0.15]);
  // carrinho de feira, puxado por trás
  c.por(new THREE.BoxGeometry(0.17, 0.016, 0.17), '#7c8894', [-0.19, 0.07, 0], ACO); for (const s of [1, -1]) { c.por(new THREE.BoxGeometry(0.17, 0.09, 0.012), '#2f9a35', [-0.19, 0.115, s * 0.084], TINTA).por(new THREE.BoxGeometry(0.012, 0.09, 0.17), '#2f9a35', [-0.19 + s * 0.084, 0.115, 0], TINTA).por(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 12), '#2b3142', encaixe(-0.2, 0.036, s * 0.1, Math.PI / 2), BORRACHA); }
  c.por(new THREE.BoxGeometry(0.06, 0.012, 0.02), '#7c8894', [-0.085, 0.08, 0], ACO);
  return c.por(pecinha('engrenagem', '#c3ced8'), 0xffffff, encaixe(-0.21, 0.13, 0.03, 0.4, 0, 0.3, 0.9)).por(pecinha('tampinha', '#e3202c'), 0xffffff, encaixe(-0.15, 0.13, -0.03, 0.2, 0, -0.5, 0.9)).por(pecinha('bloco', '#2f7de1'), 0xffffff, encaixe(-0.2, 0.14, -0.04, 0.3, 0.5, 0, 0.8)).geometria();
};
const caracol = (): THREE.BufferGeometry => {
  const c = new Cola().por(new THREE.CapsuleGeometry(0.026, 0.13, 4, 10), '#d9b98a', encaixe(0, 0.024, 0, 0, 0, Math.PI / 2, 0.85, 1, 1.1), TINTA).por(new THREE.SphereGeometry(0.03, 10, 8), '#d9b98a', [0.085, 0.045, 0], TINTA);
  c.por(new THREE.SphereGeometry(0.06, 16, 12), '#b3702c', encaixe(-0.015, 0.085, 0, 0, 0, 0, 1, 1, 0.66), TINTA); for (const [r, x] of [[0.042, 0], [0.026, 0.008], [0.011, 0.012]]) for (const s of [1, -1]) c.por(new THREE.TorusGeometry(r, 0.006, 6, 18), '#ffdf9a', [-0.015 - x, 0.085, s * (0.039 - 0.3 * (r - 0.02))], TINTA);
  for (const s of [1, -1]) c.por(new THREE.BoxGeometry(0.006, 1, 0.006), '#d9b98a', entre([0.095, 0.06, s * 0.012], [0.11, 0.115, s * 0.024]), TINTA).por(new THREE.SphereGeometry(0.0125, 8, 7), '#ffffff', [0.11, 0.12, s * 0.024], TINTA).por(new THREE.SphereGeometry(0.0065, 6, 5), '#14233f', [0.12, 0.121, s * 0.024], TINTA);
  return c.geometria();
};

// ---------- um robozinho ----------
const TAM = 1.2;
class Robozinho {
  readonly raiz = grupo(); private cabeca: THREE.Group; private cara: THREE.Mesh; private bracos: THREE.Mesh[];
  x = 0; z = 0; y = 0; giro = 0; vira = 0; olho: Olho = 'normal'; cabY = 0; cabP = 0; cabT = 0; /** Quanto cada braço sobe, em voltas: 0 pendurado, 0.25 para a frente, 0.5 para cima. */ b = [0, 0]; /** E quanto abre para o lado. */ a = [0, 0]; rodou = 0; pulo = 9;
  private q = { cabY: 0, cabP: 0, cabT: 0, b: [0, 0], a: [0, 0] };
  constructor(readonly que: Oficio, env: THREE.Texture | null) {
    const m = tintaDaCidade(env), q = MOLDE[que], [corpo, cabeca] = guardar(`robozinho|${que}`, () => { const c = lataria(q.cor, q.risco), k = cabecinha(q.cor); k.por(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), '#9aa7b5', [-0.045, 0.125, 0.045], ACO).por(new THREE.SphereGeometry(0.012, 8, 7), '#ff5a4a', [-0.045, 0.155, 0.045], [0, 0.2]); q.veste(c, k); return [c.geometria(), k.geometria()]; });
    this.cara = malha(olhos('normal'), m); this.cabeca = grupo(0, 0.215, 0, malha(cabeca, m), this.cara);
    this.bracos = [1, -1].map((s) => { const b = malha(guardar(`robozinho|${que}|${s}`, () => { const c = braco(q.cor); if (s === 1) q.na(c); return c.geometria(); }), m, 0.01, 0.165, s * 0.088); b.rotation.order = 'YXZ'; return b; });
    this.raiz.add(malha(corpo, m), this.cabeca, ...this.bracos); this.raiz.scale.setScalar(TAM); this.raiz.visible = false; this.raiz.traverse((o) => { o.raycast = () => {}; });
  }
  mostrar(dt: number): void {
    const k = 1 - Math.exp(-11 * dt), v = Math.atan2(Math.sin(this.vira - this.giro), Math.cos(this.vira - this.giro)), { q } = this; this.giro += v * k; this.pulo += dt;
    for (const n of ['cabY', 'cabP', 'cabT'] as const) q[n] += (this[n] - q[n]) * k; for (const i of [0, 1]) { q.b[i] += (this.b[i] - q.b[i]) * k; q.a[i] += (this.a[i] - q.a[i]) * k; this.bracos[i].rotation.set((i ? 1 : -1) * q.a[i] * TAU, 0, q.b[i] * TAU); }
    const s = this.pulo < 0.4 ? Math.sin((this.pulo / 0.4) * Math.PI) : 0, treme = 0.004 * Math.abs(Math.sin(this.rodou * 46));
    this.raiz.position.set(this.x, this.y + treme + 0.14 * s, this.z); this.raiz.rotation.set(0, this.giro, 0.02 * Math.sin(this.rodou * 23)); this.cabeca.rotation.set(q.cabT, q.cabY, -q.cabP, 'YXZ'); this.cara.geometry = olhos(this.pulo < 0.9 ? 'feliz' : this.olho);
  }
  solta(): void { this.cabY = this.cabP = this.cabT = 0; this.b = [0, 0]; this.a = [0, 0]; }
}
type Roteiro = Generator<void, void, number>;
/** Dura `s` segundos. `f` recebe de 0 a 1 e o tempo que já passou. */
function* dura(s: number, f: (u: number, t: number) => void = () => {}): Roteiro { for (let t = 0; t < s; ) { f(t / s, t); t += yield; } f(1, s); }
const chao = (p: Ponto, o: Ponto): number => (Math.abs(p.x - o.x) < CAIXA.x && p.z - o.z < CAIXA.z1 && p.z - o.z > CAIXA.z0 ? CAIXA.chao : 0.014);
/** Os quatro serviços cabem na caixa da tela e na rua dela. `o` é onde a caixa fica na cidade. */
const BEIRA = 4.7, CRUZ = 3, MATO = 14, FELPA = 30, ESPERA = [14, 30] as const;
const LISTRAS = 9;

export class Robozinhos {
  /** Na conta da cidade. */
  readonly grupo = grupo();
  private gente: Record<Oficio, Robozinho>; private fazendo: Partial<Record<Oficio, Roteiro>> = {}; private folga: Record<Oficio, number> = { guarda: 3, pintor: 9, jardineiro: 16, carteiro: 0 };
  private o: Ponto = { x: 0, z: 0 }; private tela: AreaId = 'encomenda'; private entregues = new Set<number>(); private malote: { id: number; lote: number }[] = [];
  private tintaNova: THREE.InstancedMesh; private anel: THREE.Mesh; private ponte: THREE.Mesh; private mato: THREE.InstancedMesh; private alto = new Float32Array(MATO + FELPA); private tapete: THREE.Mesh; private lesma: THREE.Mesh; private multa: THREE.Mesh; private podio: THREE.Mesh;
  /** O braço do guarda está erguido: carro que chega perto do cruzamento espera. */
  private pare = false;
  private cestos: THREE.InstancedMesh; private garras: THREE.InstancedMesh; private achados: THREE.InstancedMesh; private caixas: AreaId[] = []; private t = 0; private bip: { a: AreaId; t: number } | null = null; private volta: Rota;
  constructor(private readonly m: Mundo) {
    const env = m.reflexo, tinta = tintaDaCidade(env), im = (g: THREE.BufferGeometry, n: number, sombra = true) => { const a = new THREE.InstancedMesh(g, tinta, n); a.castShadow = sombra; a.frustumCulled = false; a.count = 0; a.raycast = () => {}; this.grupo.add(a); return a; };
    this.gente = { carteiro: new Robozinho('carteiro', env), pintor: new Robozinho('pintor', env), jardineiro: new Robozinho('jardineiro', env), guarda: new Robozinho('guarda', env) }; for (const r of Object.values(this.gente)) this.grupo.add(r.raiz);
    const branca = (g: THREE.BufferGeometry) => { const a = malha(new Cola().por(g, '#ffffff', encaixe(0, 0, 0, -Math.PI / 2), TINTA).geometria(), tinta); a.castShadow = false; a.visible = false; a.raycast = () => {}; this.grupo.add(a); return a; };
    this.tintaNova = im(new Cola().por(new THREE.PlaneGeometry(0.058, 0.45), '#ffffff', encaixe(0, 0, 0, -Math.PI / 2), TINTA).geometria(), LISTRAS, false);
    this.anel = branca(new THREE.RingGeometry(0.235, 0.305, 48)); this.ponte = branca(new THREE.PlaneGeometry(0.16, 0.085));
    const fios = new Cola(); for (const [x, z, a] of [[0, 0, 0], [0.018, 0.012, 0.3], [-0.016, 0.01, -0.3], [0.004, -0.017, 0.1]]) fios.por(new THREE.ConeGeometry(0.011, 0.09, 4), '#ffffff', encaixe(x, 0.045, z, a * 0.5, 0, -a), PANO);
    this.mato = im(fios.geometria(), MATO + FELPA, false); const cor = new THREE.Color(); for (let i = 0; i < MATO + FELPA; i++) this.mato.setColorAt(i, cor.set(i < MATO ? ['#5aa330', '#7cc648', '#4c9a2e'][i % 3] : ['#d7263d', '#c21f35', '#e8485a'][i % 3]));
    const peca = (g: THREE.BufferGeometry) => { const a = malha(g, tinta); a.visible = false; a.raycast = () => {}; this.grupo.add(a); return a; };
    this.tapete = peca(new Cola().por(new THREE.BoxGeometry(0.46, 0.014, 0.25), '#a81b2e', [0, 0.007, 0], PANO).por(new THREE.BoxGeometry(0.5, 0.008, 0.2), '#ffe3a8', [0, 0.005, 0], PANO).geometria());
    this.lesma = peca(guardar('caracol', caracol)); const papel = new Cola(); folhaDePapel(papel, 0, 0, 0); this.multa = peca(papel.geometria()); this.podio = peca(tampa(new Cola(), '#ffc629', encaixe(0, 0, 0, 0, 0, 0, 1.6, 1.3, 1.6), '#fff4dd').geometria());
    this.cestos = im(guardar('catador', catador), 16); this.garras = im(new Cola().por(new THREE.CapsuleGeometry(0.011, 0.1, 3, 8), '#9aa7b5', [0, -0.055, 0], ACO).por(new THREE.TorusGeometry(0.022, 0.008, 6, 12, Math.PI * 1.4), '#ffd23c', encaixe(0, -0.13, 0, 0, Math.PI / 2, -0.6), ACO).geometria(), 16); this.achados = im(pecinha('tampinha', '#ffffff'), 16);
    for (let i = 0; i < 16; i++) this.achados.setColorAt(i, cor.set(['#2f7de1', '#e3202c', '#ffc629', '#43b649'][i % 4]));
    const f = 0.38, [a, b] = [0.62, -1.33]; this.volta = new Rota([{ x: -f, z: b }, { x: -2.05, z: b }, { x: -2.05, z: b + 0.1 }, { x: -f, z: b + 0.1 }, { x: -f, z: a }, { x: -2.1, z: a }, { x: -2.1, z: a + 0.1 }, { x: f, z: a + 0.1 }, { x: 2.1, z: a + 0.1 }, { x: 2.1, z: a }, { x: f, z: a }, { x: f, z: b + 0.1 }, { x: 2.05, z: b + 0.1 }, { x: 2.05, z: b }, { x: -f, z: b }], 0.09);
  }

  ajustar(c: Cidade | null, tela: AreaId): void {
    this.caixas = c ? caixasAbertas(c) : []; this.cestos.count = this.garras.count = this.achados.count = this.caixas.length; this.cestos.visible = this.garras.visible = this.achados.visible = !!this.caixas.length;
    if (tela !== this.tela) { this.tela = tela; this.recolher(); } this.o = lugarDaCaixa(tela);
  }
  /** Cartas novas desta caixa: uma viagem para cada. `lote` é a casa onde ela tem que chegar. */
  cartas(l: readonly { id: number; lote: number }[]): void { for (const k of l) if (!this.entregues.has(k.id)) { this.entregues.add(k.id); this.malote.push(k); } if (this.malote.length > 2) this.malote.splice(0, this.malote.length - 2); }
  /** Todo mundo some da rua: a tela mudou de caixa, e cada um vai entrar de novo pela esquina. */
  private recolher(): void { this.fazendo = {}; this.malote = []; this.pare = false; for (const r of Object.values(this.gente)) { r.raiz.visible = false; r.solta(); } for (const x of [this.anel, this.ponte, this.tapete, this.lesma, this.multa, this.podio]) x.visible = false; this.tintaNova.count = this.mato.count = 0; this.folga = { guarda: 2, pintor: 7, jardineiro: 13, carteiro: 0 }; }
  /** Há um robozinho no caminho, ou o guarda mandou parar? Os carrinhos obedecem. */
  ocupa(x: number, z: number): boolean { if (this.pare && Math.hypot(x - this.o.x - CRUZ, z - this.o.z - RUA.z) < 0.85 && Math.hypot(x - this.o.x - CRUZ, z - this.o.z - RUA.z) > 0.45) return true; return Object.values(this.gente).some((r) => r.raiz.visible && Math.abs(r.x - x) < 0.3 && Math.abs(r.z - z) < 0.3); }
  /** Quem está debaixo do dedo. */
  perto(px: number, py: number, origem: Ponto, naTela: (p: THREE.Vector3) => [number, number]): string | null {
    const d = (x: number, y: number, z: number) => { const [a, b] = naTela(P.set(x - origem.x, y + 0.2, z - origem.z)); return Math.hypot(a - px, b - py); };
    for (const [k, r] of Object.entries(this.gente)) if (r.raiz.visible && d(r.x, r.y, r.z) < 24) return k;
    const q = this.onde(this.tela); return this.caixas.includes(this.tela) && d(q.x, CAIXA.chao, q.z) < 24 ? 'catador' : null;
  }
  cumprimentar(quem: string): void { if (quem === 'catador') this.bip = { a: this.tela, t: 0 }; else this.gente[quem as Oficio].pulo = 0; this.m.dizer('bipOi', { vol: 0.5, tom: 5 }); }

  // ---------- os roteiros ----------
  private som(n: Parameters<Mundo['dizer']>[0], vol = 0.3, tom = 0): void { this.m.dizer(n, { vol, tom }); }
  private *ir(r: Robozinho, l: readonly Ponto[], v = 0.55): Roteiro {
    const rota = new Rota([{ x: r.x, z: r.z }, ...l], 0.12);
    for (let s = 0; s < rota.comprimento; ) { const dt = yield; s = Math.min(rota.comprimento, s + v * dt); const p = rota.em(s); r.x = p.x; r.z = p.z; r.y = chao(p, this.o); r.vira = p.giro; r.rodou += v * dt; }
  }
  private de(x: number, z: number): Ponto { return { x: this.o.x + x, z: this.o.z + z }; }
  private entrar(r: Robozinho, lado: 1 | -1, z: number = RUA.z): void { const p = this.de(lado * BEIRA, z); r.x = p.x; r.z = p.z; r.y = 0.014; r.giro = r.vira = lado > 0 ? Math.PI : 0; r.olho = 'normal'; r.solta(); r.raiz.visible = true; }
  private folhas(x: number, z: number, cor: string): void { const o = this.m.palco.origem; this.m.sopros.soltar('folha', P.set(x - o.x, 0.08, z - o.z), D.set(Math.random() - 0.5, 1.2, Math.random() - 0.3), 0.55, cor); }

  /** Refaz a faixa, listra por listra. Depois pinta uma em volta de si, e não sai mais. */
  private *pintor(r: Robozinho): Roteiro {
    const { o } = this, y = 0.0165, feito = new Float32Array(LISTRAS), por = () => { for (let i = 0; i < LISTRAS; i++) this.tintaNova.setMatrixAt(i, M.makeScale(1, 1, Math.max(0.001, feito[i])).setPosition(o.x + (i - 4) * 0.095, y, o.z + RUA.z - 0.225 * (i % 2 ? -1 : 1) * (1 - feito[i]))); this.tintaNova.instanceMatrix.needsUpdate = true; };
    this.entrar(r, -1, RUA.z - 0.16); yield* this.ir(r, [this.de(-0.5, RUA.z - 0.3)]); r.b[0] = 0.06; this.tintaNova.count = LISTRAS; por();
    for (let i = 0; i < LISTRAS; i++) {
      const s = i % 2 ? -1 : 1, x = (i - 4) * 0.095; r.vira = -s * Math.PI / 2; yield* this.ir(r, [this.de(x, RUA.z - s * 0.36)], 0.4); r.vira = -s * Math.PI / 2; this.som('esfrega', 0.16, i % 3);
      yield* dura(0.7, (u) => { feito[i] = suave(u); por(); r.z = o.z + RUA.z + s * misturar(-0.36, 0.1, suave(u)); r.rodou += 0.008; });
    }
    yield* this.ir(r, [this.de(-1.2, RUA.z)]); r.olho = 'feliz'; r.vira = -Math.PI / 2; yield* dura(1.1, (_, t) => { r.cabT = 0.25 * Math.sin(t * 5); });
    // capricho demais
    r.olho = 'normal'; r.cabT = 0; const a = this.anel, giro = r.vira; a.position.set(r.x, y + 0.001, r.z); a.visible = true; r.b[0] = 0.1; this.som('esfrega', 0.25);
    const pinta = (u: number) => { a.geometry.setDrawRange(0, 6 * Math.round(48 * u)); }; yield* dura(2.6, (u) => { pinta(u); r.vira = r.giro = giro + TAU * u; r.cabP = 0.35; }); r.b[0] = 0.02; r.cabP = 0;
    yield* dura(0.8); r.olho = 'susto'; this.som('bipDuvida', 0.35, 6); yield* dura(1.6, (u) => { r.cabY = 1.1 * Math.sin(u * TAU); r.cabP = 0.3; });
    for (const [g, s] of [[-Math.PI / 2, 0.9], [0, 0.7], [Math.PI, 0.7]] as const) { r.vira = g; r.cabY = 0; yield* dura(0.5); const x = r.x, z = r.z; yield* dura(s, (u) => { const k = 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.15)); r.x = x + Math.cos(g) * k; r.z = z - Math.sin(g) * k; r.rodou += 0.01; }); r.x = x; r.z = z; this.som('freada', 0.1, 9); }
    r.olho = 'farto'; r.vira = -Math.PI / 2; r.cabP = 0.25; this.som('bipSuspiro', 0.35, 6); yield* dura(9, (_, t) => { r.cabY = t % 4 < 2 ? 0.5 : -0.5; r.b[1] = 0.04 + 0.04 * Math.max(0, Math.sin(t * 6)); });
    // a saída é pintar uma faixa para atravessar a faixa
    r.olho = 'feliz'; r.cabP = r.cabY = 0; r.b = [0.1, 0]; r.vira = Math.PI; this.som('bipContente', 0.3, 6); yield* dura(0.6); const p = this.ponte; p.visible = true; p.position.set(r.x - 0.31, y + 0.002, r.z); p.rotation.y = 0; this.som('esfrega', 0.25, 3); yield* dura(0.9, (u) => { p.scale.set(Math.max(0.01, u), 1, 1); });
    yield* dura(1.3, (u) => { r.cabY = 1 * Math.sin(u * TAU); }); r.cabY = 0; r.b[0] = 0.02; yield* this.ir(r, [this.de(-BEIRA, RUA.z)], 0.6); r.raiz.visible = false;
    yield* dura(12); a.visible = p.visible = false; this.tintaNova.count = 0;
  }
  /** Apara o mato do pé do muro. No fim da linha há um tapete felpudo. */
  private *jardineiro(r: Robozinho): Roteiro {
    const z = 2.76, { o, alto } = this, x0 = 2.45, tx = 1.02, lugar = (i: number): [number, number, number] => (i < MATO ? [x0 - (i * (x0 - tx - 0.42)) / (MATO - 1), z + 0.035 * ((i * 7) % 3 - 1), 1 + 0.3 * ((i * 5) % 3)] : [tx - 0.2 + 0.08 * ((i - MATO) % 6), z - 0.09 + 0.045 * Math.floor((i - MATO) / 6), 0.62]);
    const por = () => { for (let i = 0; i < MATO + FELPA; i++) { const [x, q, k] = lugar(i); this.mato.setMatrixAt(i, M.makeScale(k, Math.max(0.001, k * alto[i]), k).setPosition(o.x + x, i < MATO ? 0.012 : 0.022 + this.tapete.position.y, o.z + q)); } this.mato.instanceMatrix.needsUpdate = true; };
    // o mato cresce antes, devagar; o tapete alguém sacudiu pela janela
    const t = this.tapete; alto.fill(0); this.mato.count = MATO + FELPA; yield* dura(3, (u) => { for (let i = 0; i < MATO; i++) alto[i] = suave(limitar(u * 2 - i * 0.07, 0, 1)); por(); });
    t.visible = true; for (let i = MATO; i < MATO + FELPA; i++) alto[i] = 1; yield* dura(0.5, (u) => { t.position.set(o.x + tx, 2.4 * (1 - u * u) + 0.002, o.z + z); t.rotation.y = 0; por(); }); this.som('papelCai', 0.3);
    this.entrar(r, 1, z); r.b = [0.16, 0.16]; yield* this.ir(r, [this.de(x0 + 0.35, z)]); this.som('patina', 0.1, 7); const corta = (v: number) => { for (let i = 0; i < MATO + FELPA; i++) if (alto[i] === 1 && o.x + lugar(i)[0] > r.x - v) { alto[i] = i < MATO ? 0.22 : 0.05; this.folhas(o.x + lugar(i)[0], o.z + z, i < MATO ? '#7cc648' : '#e8485a'); } por(); };
    const anda = function* (ate: number, v: number): Roteiro { while (r.x > ate) { const dt = yield; r.x -= v * dt; r.rodou += v * dt * 2; r.vira = Math.PI; corta(0.26); } };
    for (let i = 0; i < 4; i++) { yield* anda(o.x + misturar(x0, tx + 0.46, (i + 1) / 4), 0.24); this.som('patina', 0.08, 7 + i); }
    yield* dura(0.7, () => { r.olho = 'feliz'; }); r.olho = 'normal'; yield* anda(o.x + tx - 0.06, 0.24);
    r.b = [0, 0]; yield* dura(0.7); r.olho = 'susto'; r.cabP = 0.4; this.som('bipSusto', 0.35, 6); yield* dura(1.6); r.cabP = 0; yield* dura(1.8, (u) => { r.cabY = 1.2 * Math.sin(u * TAU); });
    // disfarça: planta um tufo no meio do tapete
    r.cabY = 0; yield* this.ir(r, [this.de(tx + 0.02, z + 0.3), this.de(tx - 0.1, z + 0.34)], 0.4); r.vira = Math.PI / 2; r.b[0] = 0.2; yield* dura(0.8); const k = MATO - 1, [kx, kz] = [o.x + tx, o.z + z]; this.som('ploc', 0.3);
    yield* dura(0.4, (u) => { this.mato.setMatrixAt(k, M.makeScale(1.5, 1.5 * suave(u), 1.5).setPosition(kx, 0.02, kz)); this.mato.instanceMatrix.needsUpdate = true; }); r.olho = 'feliz'; r.b[0] = 0; this.som('bipContente', 0.3, 6); yield* dura(1.5, (_, q) => { r.cabT = 0.3 * Math.sin(q * 6); }); r.cabT = 0; r.b = [0.16, 0.16]; r.olho = 'normal';
    yield* this.ir(r, [this.de(1.6, RUA.z + 0.1), this.de(2.5, RUA.z - 0.25), this.de(BEIRA, RUA.z - 0.25)], 0.6); r.raiz.visible = false; yield* dura(10);
    yield* dura(0.5, (u) => { t.scale.setScalar(1 - u * 0.999); this.mato.count = 0; }); t.visible = false; t.scale.setScalar(1);
  }
  /** Manda parar e manda seguir. Depois multa um caracol. */
  private *guarda(r: Robozinho): Roteiro {
    const { o, lesma: l, multa: p } = this; this.entrar(r, 1); yield* this.ir(r, [this.de(CRUZ, RUA.z)]); this.podio.position.set(r.x, 0.012, r.z); this.podio.visible = true; r.pulo = 0.2; r.y = 0.075; this.som('toco', 0.25, 5); r.vira = -Math.PI / 2; yield* dura(0.6);
    const sinal = function* (self: Robozinhos, vezes: number): Roteiro { for (let i = 0; i < vezes; i++) { self.pare = true; self.som('apito', 0.16, 4); r.vira = i % 2 ? Math.PI : -Math.PI / 2; r.b = [0.46, 0.25]; r.a = [0, 0.1]; yield* dura(2.2); self.pare = false; r.a = [0, 0]; yield* dura(2, (_, t) => { r.b = [0.25 + 0.12 * Math.sin(t * 7), 0.02]; r.cabY = 0.5; }); r.cabY = 0; } };
    l.visible = true; const z = o.z + RUA.z + 0.27, v = 0.045; let x = o.x + CRUZ + 1.15; const lesma = (k = 1) => { l.position.set(x, 0.012, z); l.rotation.y = Math.PI; l.scale.set(1.25 * (1 + 0.06 * Math.sin(x * 260)), 1.25 * k, 1.25); };
    const rasteja = function* (q: Roteiro): Roteiro { for (let n = q.next(0); !n.done; ) { const dt = yield; x -= v * dt; lesma(); n = q.next(dt); } };
    yield* rasteja(sinal(this, 4)); r.b = [0, 0]; r.vira = 0.6; r.cabP = 0.35; yield* rasteja(dura(0.9)); r.olho = 'susto'; this.som('apito', 0.45, 2); r.b[0] = 0.27; this.pare = true;
    yield* dura(0.25, (u) => { lesma(1 - 0.3 * u); }); yield* dura(1.2, () => { lesma(0.7); }); r.olho = 'farto'; r.y = 0.014; yield* this.ir(r, [{ x: x - 0.24, z: z - 0.12 }], 0.5); r.vira = -0.5; r.cabP = 0.4; r.b = [0.2, 0.2];
    // anota a velocidade, com calma
    for (let i = 0; i < 4; i++) { this.som('tique', 0.3, 3 + (i % 2)); yield* dura(0.5, (u) => { r.a[0] = 0.05 * Math.sin(u * TAU * 2); r.cabP = i % 2 ? 0.1 : 0.45; lesma(0.75); }); } r.a = [0, 0];
    this.som('rasga', 0.2, 4); p.visible = true; yield* dura(0.6, (u) => { r.b[0] = 0.24; p.position.set(misturar(r.x + 0.1, x, suave(u)), 0.15 + 0.08 * Math.sin(Math.PI * u), misturar(r.z, z, suave(u))); p.rotation.set(0, u * 5, 0.2); }); this.som('carimbada', 0.2, 6); r.b = [0, 0]; const cola = () => { p.position.set(x + 0.02, 0.2, z); p.rotation.set(0, 0.5, 0.15); }; cola(); yield* dura(1, () => { lesma(0.75); });
    yield* dura(0.3, (u) => { lesma(misturar(0.75, 1, u)); }); this.pare = false; r.olho = 'normal'; r.b[0] = 0.4; r.a[0] = 0.04; r.cabP = 0;
    const foge = function* (q: Roteiro): Roteiro { for (let n = q.next(0); !n.done; ) { const dt = yield; x -= v * dt; lesma(); cola(); n = q.next(dt); } };
    yield* foge(dura(1.5)); r.b = [0, 0]; r.a = [0, 0]; yield* foge(this.ir(r, [this.de(CRUZ, RUA.z)], 0.5)); r.y = 0.075; r.pulo = 0.2; yield* foge(sinal(this, 4)); r.b = [0, 0]; r.y = 0.014; this.podio.visible = false; yield* foge(this.ir(r, [this.de(CRUZ, RUA.z - 0.14), this.de(BEIRA, RUA.z - 0.14)])); r.raiz.visible = false;
    // o caracol continua fugindo, na mesma velocidade, até a beira da rua
    yield* foge(dura(18)); yield* dura(0.4, (u) => { l.scale.multiplyScalar(1 - u * 0.5); p.scale.setScalar(1 - u); }); l.visible = p.visible = false; p.scale.setScalar(1);
  }
  /** Leva a carta. Lê no caminho. Chega balançando a cabeça. */
  private *carteiro(r: Robozinho): Roteiro {
    const k = this.malote.shift(); if (!k) return; const { o } = this, porta = noLote(k.lote, 'frente'), ida = caminho({ x: -BEIRA, z: RUA.z - 0.14 }, porta).map((p) => this.de(p.x, p.z)), rota = new Rota(ida, 0.12);
    this.entrar(r, -1, RUA.z - 0.14); r.b[0] = 0.12; const meio = Math.max(3.4, rota.comprimento * 0.62); let le = false;
    for (let s = 0; s < rota.comprimento; ) {
      const dt = yield, v = le ? 0.4 : 0.62; s = Math.min(rota.comprimento, s + v * dt); const p = rota.em(s); r.x = p.x; r.z = p.z; r.y = chao(p, o); r.vira = p.giro; r.rodou += v * dt;
      if (!le && s > meio) { le = true; this.som('abreCarta', 0.3, 3); r.b[0] = 0.3; r.cabP = 0.25; yield* dura(2.6, (_, t) => { r.cabY = 0.22 * Math.sin(t * 5); }); r.olho = 'susto'; this.som('bipSusto', 0.3, 6); yield* dura(1); r.olho = 'farto'; r.b[0] = 0.12; r.cabP = 0.1; }
      if (le) r.cabY = 0.55 * Math.sin(s * 15);
    }
    this.som('bipReclama', 0.3, 6); yield* dura(1.6, (_, t) => { r.cabY = 0.6 * Math.sin(t * 8); }); r.cabY = 0; r.b[0] = 0.28; this.som('tocToc', 0.25, 4); yield* dura(0.8); r.b[0] = 0;
    r.olho = 'normal'; yield* this.ir(r, [...ida].reverse().slice(1), 0.6); r.raiz.visible = false;
  }
  private *fuga(r: Robozinho): Roteiro { r.olho = 'susto'; r.solta(); r.b = [0.45, 0.45]; this.pare = false; const s = r.x - this.o.x < 0 ? -1 : 1; yield* this.ir(r, [...(r.z - this.o.z < CAIXA.z1 ? caminho({ x: r.x - this.o.x, z: r.z - this.o.z }, { x: s * BEIRA, z: RUA.z + 0.1 }).map((p) => this.de(p.x, p.z)) : [this.de(s * BEIRA, RUA.z + 0.1)])], 1.9); r.raiz.visible = false; }
  private fugindo = false;

  // ---------- os catadores ----------
  private onde(a: AreaId): { x: number; z: number; giro: number; para: number } {
    const o = lugarDaCaixa(a), V = 0.3, N = 7, PAUSA = 4, L = this.volta.comprimento, passo = L / N / V + PAUSA, t = this.t + this.caixas.indexOf(a) * 7.3 + 2, i = Math.floor(t / passo), u = t - i * passo, anda = Math.min(1, u / (passo - PAUSA)), p = this.volta.em((((i % N) + anda) * L) / N);
    return { x: o.x + p.x, z: o.z + p.z, giro: p.giro, para: u > passo - PAUSA ? (u - passo + PAUSA) / PAUSA : 0 };
  }
  /** Onde está o catador da caixa da tela, para a sucata dele sair do lugar certo. */
  get aqui(): Ponto { return this.onde(this.tela); }
  private catar(dt: number): void {
    this.t += dt; if (this.bip && (this.bip.t += dt) > 0.5) this.bip = null;
    this.caixas.forEach((a, i) => {
      const q = this.onde(a), p = q.para, desce = p ? suave(p / 0.18) * (1 - suave((p - 0.3) / 0.16)) : 0, joga = p ? janela(p, 0.46, 0.82, 0.12) : 0, pula = this.bip?.a === a ? 0.13 * Math.sin((this.bip.t / 0.5) * Math.PI) : 0, mexe = p ? 0 : 0.005 * Math.abs(Math.sin(this.t * 17 + i));
      M.compose(P.set(q.x, CAIXA.chao + mexe + pula, q.z), Q.setFromEuler(E.set(0, q.giro, -0.16 * desce + 0.05 * joga, 'YXZ')), S.setScalar(TAM)); this.cestos.setMatrixAt(i, M);
      const g = p ? misturar(0.35 + 0.75 * desce, 3.6, joga) : 0.35; L.compose(D.set(0.045, 0.165, 0), Q.setFromEuler(E.set(0, 0, g)), S.setScalar(1)); N.multiplyMatrices(M, L); this.garras.setMatrixAt(i, N);
      // a peça sai do chão na garra, sobe e cai no cesto
      const na = p > 0.18 && p < 0.72; if (na) { L.makeTranslation(0, -0.135, 0); N.multiply(L); this.achados.setMatrixAt(i, N); } else if (p > 0 && p <= 0.18) { L.makeTranslation(0.16, 0.005, 0); this.achados.setMatrixAt(i, N.multiplyMatrices(M, L).scale(S.setScalar(suave(p / 0.1)))); } else if (p >= 0.72 && p < 0.84) { L.makeTranslation(-0.17, misturar(0.24, 0.13, (p - 0.72) / 0.12), 0); this.achados.setMatrixAt(i, N.multiplyMatrices(M, L)); } else this.achados.setMatrixAt(i, M.makeScale(0, 0, 0));
    });
    for (const x of [this.cestos, this.garras, this.achados]) x.instanceMatrix.needsUpdate = true;
  }
  /** `vivo`: dá para ver que andam. `perto`: dá para ver o que fazem. `snow`: ela passou, e ninguém é pago para isso. */
  avancar(dt: number, vivo: boolean, perto: boolean, snow: boolean, calmo: boolean): void {
    if (vivo || this.t === 0) this.catar(Math.max(dt, 1e-4));
    if (!perto) return;
    if (snow && !this.fugindo) for (const [k, r] of Object.entries(this.gente) as [Oficio, Robozinho][]) if (r.raiz.visible) { this.fazendo[k] = this.fuga(r); this.folga[k] = 16 + 9 * Math.random(); }
    if (this.fugindo && !snow) { this.anel.visible = this.ponte.visible = this.tapete.visible = this.lesma.visible = this.multa.visible = this.podio.visible = false; this.mato.count = this.tintaNova.count = 0; } this.fugindo = snow;
    for (const [k, r] of Object.entries(this.gente) as [Oficio, Robozinho][]) {
      let f = this.fazendo[k];
      if (!f) { if (snow || !calmo || (k === 'carteiro' ? !this.malote.length : (this.folga[k] -= dt) > 0)) continue; f = this.fazendo[k] = this[k](r); }
      if (f.next(dt).done) { delete this.fazendo[k]; this.folga[k] = ESPERA[0] + (ESPERA[1] - ESPERA[0]) * Math.random(); }
      if (r.raiz.visible) r.mostrar(dt);
    }
  }
  /** Só para as provas: chama um deles agora. */
  chamar(k: Oficio, lote = 0): void { if (k === 'carteiro') this.malote.push({ id: -Date.now(), lote }); this.folga[k] = 0; delete this.fazendo[k]; }
}
const P = new THREE.Vector3(), D = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
