// Nuvenzinhas, faíscas, estrelas e Zs que os bonecos soltam. Bolinhas de algodão que crescem e somem: sem transparência, que pesa no iPhone.
import * as THREE from 'three';
import { TAU, misturar, suave } from '../nucleo/matematica';
import { formaEstrela } from '../nucleo/desenho';
import { Cola } from '../nucleo/pecas';
import type { Sopro } from '../bonecos/boneco';

interface Tipo {
  forma: 'bola' | 'tufo' | 'folha' | 'estrela' | 'ze' | 'nota';
  cores: string[]; n: number; dur: number;
  /** Tamanho ao nascer e no auge, em unidades da cena. */
  de: number; ate: number;
  vel: number; abre: number; peso: number; ar: number;
}
const TIPOS: Record<Sopro, Tipo> = {
  vapor: { forma: 'tufo', cores: ['#ffffff', '#eef6fb'], n: 1, dur: 0.62, de: 0.012, ate: 0.05, vel: 1.15, abre: 0.22, peso: -0.7, ar: 3.4 },
  poeira: { forma: 'tufo', cores: ['#efe3bf', '#dccb9c'], n: 5, dur: 0.55, de: 0.016, ate: 0.045, vel: 0.55, abre: 0.9, peso: -0.25, ar: 4 },
  algodao: { forma: 'tufo', cores: ['#ffffff', '#fdf3e4'], n: 4, dur: 2.1, de: 0.022, ate: 0.032, vel: 1.1, abre: 0.7, peso: 0.4, ar: 2.8 },
  faisca: { forma: 'estrela', cores: ['#ffe14d', '#ffffff', '#ffb11f'], n: 6, dur: 0.4, de: 0.034, ate: 0.02, vel: 1.7, abre: 1.1, peso: 3.4, ar: 0.8 },
  pum: { forma: 'tufo', cores: ['#c9d978', '#b6c95e', '#dbe79b'], n: 1, dur: 1.05, de: 0.018, ate: 0.062, vel: 0.75, abre: 0.35, peso: -0.22, ar: 3.2 },
  folha: { forma: 'folha', cores: ['#e2a233', '#d9762b', '#a9b83c', '#c94f2d'], n: 1, dur: 1.9, de: 0.05, ate: 0.055, vel: 1.5, abre: 0.5, peso: 1.1, ar: 1.5 },
  estrela: { forma: 'estrela', cores: ['#ffd84a', '#fff3c4', '#ff9b2f'], n: 5, dur: 0.7, de: 0.05, ate: 0.04, vel: 1.25, abre: 1, peso: 1.6, ar: 1.6 },
  ze: { forma: 'ze', cores: ['#ffffff'], n: 1, dur: 1.9, de: 0.012, ate: 0.075, vel: 0.2, abre: 0.1, peso: -0.14, ar: 0.7 },
  nota: { forma: 'nota', cores: ['#ffffff', '#ffd84a', '#ff7fb0'], n: 1, dur: 1.2, de: 0.012, ate: 0.06, vel: 0.42, abre: 0.4, peso: -0.3, ar: 1.2 },
  gota: { forma: 'bola', cores: ['#bfe9ff', '#e6f7ff'], n: 3, dur: 0.6, de: 0.017, ate: 0.013, vel: 1.5, abre: 0.4, peso: 3.2, ar: 0.6 },
};
interface Grao { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; tipo: Tipo; cor: THREE.Color; giro: number; vg: number; k: number }

const POR_FORMA = 90, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), lado = new THREE.Vector3(), alto = new THREE.Vector3(), dir = new THREE.Vector3();

function extrudar(s: THREE.Shape): THREE.BufferGeometry { const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -0.17); return g; }
function ze(): THREE.Shape { return new THREE.Shape(([[-0.8, 0.95], [0.8, 0.95], [0.8, 0.55], [-0.22, -0.5], [0.8, -0.5], [0.8, -0.95], [-0.8, -0.95], [-0.8, -0.55], [0.22, 0.5], [-0.8, 0.5]] as const).map(([a, b]) => new THREE.Vector2(a, b))); }
/** Tufo de algodão: quatro bolinhas grudadas, cada uma de um tamanho. */
function tufo(): THREE.BufferGeometry {
  const c = new Cola();
  for (const [x, y, z, r] of [[0, 0, 0, 0.82], [0.62, 0.22, 0.1, 0.6], [-0.5, 0.36, 0.28, 0.58], [-0.12, -0.42, 0.52, 0.56], [0.1, 0.3, -0.55, 0.55]]) c.por(new THREE.IcosahedronGeometry(r, 2), 0xffffff, [x, y, z]);
  return c.geometria();
}
function folha(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.9, 0); s.quadraticCurveTo(-0.5, 0.62, 0.2, 0.52); s.quadraticCurveTo(0.75, 0.4, 1.15, 0); s.quadraticCurveTo(0.75, -0.4, 0.2, -0.52); s.quadraticCurveTo(-0.5, -0.62, -0.9, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 5 }), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.25 * p.getX(i) ** 2 + 0.5 * p.getY(i) ** 2);
  g.computeVertexNormals();
  return g;
}
function nota(): THREE.Shape {
  const s = new THREE.Shape();
  s.absellipse(-0.35, -0.7, 0.42, 0.32, -0.25, TAU - 0.25, false, 0.3);
  s.lineTo(0.06, 0.95); s.quadraticCurveTo(0.7, 0.75, 0.62, 0.1); s.quadraticCurveTo(0.45, 0.42, 0.22, 0.4); s.lineTo(0.22, -0.7);
  return s;
}

export class Particulas {
  readonly grupo = new THREE.Group();
  private formas: Record<Tipo['forma'], { m: THREE.InstancedMesh; g: Grao[] }>;
  private sorte = 0.5;

  constructor() {
    const mat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.12 });
    const fazer = (g: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(g, mat(), POR_FORMA);
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.count = 0; m.frustumCulled = false; m.visible = false;
      m.raycast = () => {};
      this.grupo.add(m);
      return { m, g: [] as Grao[] };
    };
    this.formas = { bola: fazer(new THREE.IcosahedronGeometry(1, 2)), tufo: fazer(tufo()), folha: fazer(folha()), estrela: fazer(extrudar(formaEstrela(1))), ze: fazer(extrudar(ze())), nota: fazer(extrudar(nota())) };
  }

  private r(): number { this.sorte = (this.sorte * 9301 + 0.49297) % 1; return this.sorte; }

  /** `cor` troca a cor de costume, para pingo de tinta. */
  soltar(tipo: Sopro, ponto: THREE.Vector3, direcao: THREE.Vector3, forca = 1, cor?: string): void {
    const T = TIPOS[tipo], f = this.formas[T.forma], n = Math.max(1, Math.round(T.n * Math.min(1.6, Math.max(0.6, forca))));
    dir.copy(direcao).normalize();
    lado.set(dir.z, 0, -dir.x); if (lado.lengthSq() < 0.01) lado.set(1, 0, 0); lado.normalize(); alto.crossVectors(lado, dir);
    for (let i = 0; i < n; i++) {
      if (f.g.length >= POR_FORMA) f.g.shift();
      const a = this.r() * TAU, q = T.abre * Math.sqrt(this.r()), v = T.vel * forca * (0.6 + 0.6 * this.r()), c = Math.cos(a) * q, s = Math.sin(a) * q;
      f.g.push({
        x: ponto.x, y: ponto.y, z: ponto.z,
        vx: v * (dir.x + lado.x * c + alto.x * s), vy: v * (dir.y + lado.y * c + alto.y * s), vz: v * (dir.z + lado.z * c + alto.z * s),
        t: 0, tipo: T, cor: new THREE.Color(cor ?? T.cores[Math.floor(this.r() * T.cores.length)]), giro: this.r() * TAU, vg: (this.r() - 0.5) * 9, k: (0.75 + 0.5 * this.r()) * Math.sqrt(forca),
      });
    }
  }
  limpar(): void { for (const f of Object.values(this.formas)) f.g.length = 0; }

  avancar(dt: number, camera: THREE.Camera): void {
    for (const nome in this.formas) {
      const f = this.formas[nome as Tipo['forma']];
      let n = 0;
      for (let i = 0; i < f.g.length; i++) {
        const g = f.g[i], T = g.tipo;
        g.t += dt;
        if (g.t >= T.dur) continue;
        const freio = Math.exp(-T.ar * dt), u = g.t / T.dur;
        g.vx *= freio; g.vz *= freio; g.vy = g.vy * freio - T.peso * dt;
        g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.giro += g.vg * dt;
        if (g.y < 0.012 && T.peso > 0) { g.y = 0.012; g.vy *= -0.3; g.vx *= 0.7; g.vz *= 0.7; }
        f.g[n] = g;
        // cresce, segura e encolhe até sumir
        const cresce = suave(u / 0.35), some = 1 - suave((u - 0.62) / 0.38), r = misturar(T.de, T.ate, cresce) * some * g.k;
        if (T.forma === 'bola' || T.forma === 'tufo' || T.forma === 'folha') { E.set(g.giro, g.giro * 0.7, 0); Q.setFromEuler(E); }
        else { Q.copy(camera.quaternion); Q.multiply(new THREE.Quaternion().setFromAxisAngle(P.set(0, 0, 1), T.forma === 'estrela' ? g.giro : 0.22 * Math.sin(g.giro))); }
        M.compose(P.set(g.x + (T.forma === 'ze' ? 0.03 * Math.sin(g.t * 4) : 0), g.y, g.z), Q, S.set(r, r, r));
        f.m.setMatrixAt(n, M);
        f.m.setColorAt(n, g.cor);
        n++;
      }
      f.g.length = n;
      f.m.count = n;
      f.m.visible = n > 0;
      if (n) { f.m.instanceMatrix.needsUpdate = true; f.m.instanceColor!.needsUpdate = true; }
    }
  }
  get vivas(): number { return Object.values(this.formas).reduce((s, f) => s + f.g.length, 0); }
}
export const TIPOS_DE_SOPRO = Object.keys(TIPOS) as Sopro[];
