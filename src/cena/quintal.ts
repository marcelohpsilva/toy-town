// O quintal: gramado, cerca, nuvens de algodão, casinhas e robozinhos. Mesma luz da arte aprovada.
import * as THREE from 'three';
import { TAU, sorteio } from '../nucleo/matematica';
import { Cola, encaixe, malha, material, paraGeometria } from '../nucleo/pecas';
import { tufo } from '../bonecos/snow/gerador';
import { casinha, geometriaDaCasa, robozinho, type Robozinho } from '../bonecos/snow/objetos';

const PAREDES = ['#ffc21a', '#3fa7e0', '#f08a24', '#e9e2d0', '#59b86a'];
const TELHADOS = ['#d7263d', '#2a4f9e', '#8a4fbf', '#d7263d', '#f0b41c'];

export class Quintal {
  readonly cena = new THREE.Scene();
  readonly sol = new THREE.DirectionalLight('#fff6e8', 2.3);
  /** Casinhas em volta, na ordem em que aparecem na cena do roubo. */
  readonly robos: Robozinho[] = [];
  /** A casa que a Snow rouba. */
  readonly vitima = casinha();
  private cidade = new THREE.Group();
  private capim: { m: THREE.InstancedMesh; inteiro: Float32Array }[] = [];
  private nevoa = new THREE.Fog('#a9def5', 14, 42);

  constructor() {
    const { cena, sol } = this;
    cena.background = this.ceu();
    cena.fog = this.nevoa;
    cena.add(new THREE.HemisphereLight('#e8f3ff', '#b5c48f', 1.9));
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    cena.add(sol, sol.target);
    this.focarSombra(0, 0, 6);
    const R = sorteio(5);
    this.capim = [this.folhas(R), this.margaridas(R)].map((m) => ({ m, inteiro: (m.instanceMatrix.array as Float32Array).slice() }));
    this.verde = this.gramado(); this.jardim = [...this.capim.map((c) => c.m), this.cerca(), this.nuvens()];
    cena.add(this.verde, ...this.jardim, this.cidade);
    this.montarCidade(R);
    this.tufoSolto.visible = false;
    this.tufoSolto.frustumCulled = false;
    cena.add(this.tufoSolto);
  }

  private ceu(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#4fb4ef'); g.addColorStop(0.45, '#8fd3f5'); g.addColorStop(1, '#c9ecfa');
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private gramado(): THREE.Mesh {
    // manchas claras e escuras, para o verde não ficar chapado
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d')!, R = sorteio(31);
    x.fillStyle = '#6cb63d'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const u = R() * 512, v = R() * 512, r = 18 + R() * 60, claro = R() < 0.5;
      for (const du of [-512, 0, 512]) for (const dv of [-512, 0, 512]) {
        if (u + du < -80 || u + du > 592 || v + dv < -80 || v + dv > 592) continue;
        const g = x.createRadialGradient(u + du, v + dv, 0, u + du, v + dv, r);
        g.addColorStop(0, claro ? 'rgba(150,214,86,.16)' : 'rgba(58,128,38,.13)'); g.addColorStop(1, 'rgba(108,182,61,0)');
        x.fillStyle = g; x.fillRect(u + du - r, v + dv - r, r * 2, r * 2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(16, 16);
    t.anisotropy = 4;
    const m = malha(new THREE.CircleGeometry(60, 48), material('#ffffff', 1, { map: t }));
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
    m.userData.parte = 'grama';
    return m;
  }

  private folhas(R: () => number): THREE.InstancedMesh {
    const n = 1700, g = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.15, 3), material('#ffffff', 1), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      // mais folhas perto do centro, sem pisar no palco dos bonecos
      const a = R() * TAU, r = i < 420 ? 0.62 + 1.6 * R() : 1.1 + 9.4 * R(), x = Math.cos(a) * r, z = Math.sin(a) * r;
      // na frente do palco a grama abre mais: é onde as coisas caem e rolam
      const abre = z > -0.35 && (x / 1.02) ** 2 + (z / 0.8) ** 2 < 1 ? 1 / Math.sqrt((x / 1.02) ** 2 + (z / 0.8) ** 2) : 1;
      o.position.set(x * abre, 0.05, z * abre);
      o.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7);
      o.scale.setScalar((i < 420 ? 0.4 : 0.6) + R() * (i < 420 ? 0.35 : 0.8));
      o.updateMatrix();
      g.setMatrixAt(i, o.matrix);
      g.setColorAt(i, c.set(['#5aa330', '#7cc648', '#8fd255'][i % 3]));
    }
    g.receiveShadow = true;
    return g;
  }

  private margaridas(R: () => number): THREE.InstancedMesh {
    const flor = new Cola();
    flor.por(new THREE.CylinderGeometry(0.006, 0.008, 0.2, 5), '#4c9a2e', [0, 0.1, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; flor.por(new THREE.SphereGeometry(1, 8, 5), '#ffffff', encaixe(Math.cos(a) * 0.036, 0.205, Math.sin(a) * 0.036, 0, -a, 0, 0.026, 0.008, 0.014)); }
    flor.por(new THREE.SphereGeometry(1, 10, 7), '#ffc21a', encaixe(0, 0.211, 0, 0, 0, 0, 0.022, 0.014, 0.022));
    const n = 60, g = new THREE.InstancedMesh(flor.geometria(), material('#ffffff', 0.8, { vertexColors: true }), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const grupo = Math.floor(i / 6), a0 = grupo * 2.399 + 0.6, r0 = 3.4 + (grupo % 5) * 1.35, a = a0 + (R() - 0.5) * 0.35, r = r0 + (R() - 0.5) * 1.1;
      o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      o.rotation.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4);
      o.scale.setScalar(0.8 + R() * 0.6);
      o.updateMatrix();
      g.setMatrixAt(i, o.matrix);
    }
    g.castShadow = g.receiveShadow = true;
    return g;
  }

  private cerca(): THREE.Group {
    // estacas de ponta triangular, como cerca de casinha de boneca
    const s = new THREE.Shape([[-0.36, 0], [0.36, 0], [0.36, 1.75], [0, 2.15], [-0.36, 1.75]].map(([a, b]) => new THREE.Vector2(a, b)));
    const estaca = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 });
    const n = 108, R = 14.4, p = new THREE.InstancedMesh(estaca, material('#fff8e6', 0.8), n), o = new THREE.Object3D(), g = new THREE.Group(), c = new THREE.Color(), S = sorteio(8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      o.position.set(Math.sin(a) * R, -0.08 + S() * 0.07, Math.cos(a) * R);
      o.rotation.set(0, a, (S() - 0.5) * 0.025);
      o.updateMatrix();
      p.setMatrixAt(i, o.matrix);
      p.setColorAt(i, c.set(['#ffffff', '#fbf4e2', '#f6eed9'][i % 3]));
    }
    p.receiveShadow = false;
    g.add(p);
    for (const y of [0.55, 1.4]) {
      const r = malha(new THREE.TorusGeometry(R + 0.16, 0.09, 6, 108), material('#efe5cc', 0.85), 0, y, 0);
      r.rotation.x = Math.PI / 2;
      r.scale.z = 1.6;
      r.castShadow = r.receiveShadow = false;
      g.add(r);
    }
    return g;
  }

  private nuvens(): THREE.Group {
    // nuvens de algodão, da mesma família da Snow
    const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, vertexColors: true, emissive: '#dff1fb', emissiveIntensity: 0.35, fog: false });
    const geo = paraGeometria(tufo([[0, 0, 0, 1], [1.15, -0.2, 0, 0.78], [-1.15, -0.22, 0.1, 0.72], [0.45, 0.45, 0, 0.7]], 90, 0.42, 11, 3));
    ([[-7, 8.6, -21, 1.5], [6.5, 10.6, -24, 1.9], [16, 7.6, -16, 1.4], [-18, 9.4, -12, 1.7], [-14, 9, 16, 1.6], [13, 10, 17, 1.8], [0, 9, 25, 1.7]] as const).forEach(([x, y, z, s]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.set(s * 1.25, s * 0.72, s * 0.8);
      m.lookAt(0, y, 0);
      g.add(m);
    });
    return g;
  }

  /** Tira de cena as casinhas e os robozinhos de enfeite, quando o quintal vai receber uma cidade de verdade. */
  esconderCidade(sim: boolean): void { this.cidade.visible = !sim; }
  /** A cidade colada traz a própria cerca e as próprias flores: daqui ficam só o gramado, o céu e o sol. */
  emprestar(sim: boolean): void { for (const o of this.jardim) o.visible = !sim; if (!sim) this.deslizar(0, 0); }
  private jardim: THREE.Object3D[] = []; private verde!: THREE.Mesh;
  /** O gramado acompanha a origem da cena, sem as manchas saírem do lugar. */
  deslizar(x: number, z: number): void { const p = 120 / 16; this.verde.position.set(-(((x % p) + p) % p), 0, -(((z % p) + p) % p)); }
  /** Abaixa o capim e as margaridas onde `dentro` disser. Com null, tudo cresce de volta. */
  cortarGrama(dentro: ((x: number, z: number) => boolean) | null): void {
    for (const { m, inteiro } of this.capim) {
      const a = m.instanceMatrix.array as Float32Array;
      a.set(inteiro);
      if (dentro) for (let i = 0; i < a.length; i += 16) if (dentro(a[i + 12], a[i + 14])) a.fill(0, i, i + 12);
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // casinhas: uma malha só, mas cada uma sabe quais pontos são seus, para balançar quando alguém toca
  private casas!: THREE.BufferAttribute;
  private repouso!: Float32Array;
  private lotes: { x: number; z: number; de: number; ate: number; idade: number }[] = [];

  private montarCidade(R: () => number): void {
    const casas = new Cola();
    ([[-2.3, -2.4], [-1.1, -2.7], [0.2, -2.4], [1.4, -2.75], [2.6, -2.4], [-1.8, -3.9], [-0.4, -4], [1, -4.1], [2.3, -3.9], [-3.3, -3.4], [3.6, -3.5]] as const).forEach(([x, z], i) => {
      const g = geometriaDaCasa(PAREDES[i % 5], TELHADOS[(i * 2) % 5]);
      const n = g.getAttribute('position').count, de = this.lotes.length ? this.lotes[this.lotes.length - 1].ate : 0;
      casas.por(g, 0xffffff, encaixe(x, 0, z, 0, (R() - 0.5) * 0.5, 0, 1.35));
      this.lotes.push({ x, z, de, ate: de + n, idade: 9 });
      g.dispose();
    });
    const geo = casas.geometria(), m = malha(geo, material(0xffffff, 0.4, { vertexColors: true }));
    this.casas = geo.getAttribute('position') as THREE.BufferAttribute;
    this.casas.setUsage(THREE.DynamicDrawUsage);
    this.repouso = (this.casas.array as Float32Array).slice();
    m.userData.parte = 'casa';
    this.cidade.add(m);
    ([[-2.7, -1.7], [-0.6, -1.65], [0.9, -1.6], [2, -1.75], [-1.6, 1.7], [1.6, 1.6]] as const).forEach(([x, z], i) => {
      const r = robozinho(['#2f7de1', '#d7263d', '#59b86a'][i % 3]);
      r.position.set(x, 0.2, z);
      r.rotation.y = R() * 6;
      r.scale.setScalar(1.1);
      this.cidade.add(r);
      this.robos.push(r);
    });
    this.vitima.position.set(0.02, 0, 0);
    this.vitima.rotation.y = 0.3;
    this.vitima.scale.setScalar(1.2);
    this.vitima.visible = false;
    this.cidade.add(this.vitima);
  }

  // ---------- o quintal também reage ----------
  /** Balança a casinha mais perto do ponto tocado. */
  balancar(_objeto: THREE.Object3D, ponto: THREE.Vector3): void {
    const l = [...this.lotes].sort((a, b) => Math.hypot(a.x - ponto.x, a.z - ponto.z) - Math.hypot(b.x - ponto.x, b.z - ponto.z))[0];
    if (l) l.idade = 0;
  }
  private moverCasas(dt: number): void {
    for (const l of this.lotes) {
      if (l.idade > 1.2) continue;
      l.idade += dt;
      const u = Math.min(1.2, l.idade), k = u >= 1.2 ? 0 : Math.exp(-u * 4), aperta = 1 - 0.3 * k * Math.cos(u * 24), lado = 1 / Math.sqrt(aperta), pulo = 0.16 * Math.abs(Math.sin(u * 13)) * k, r = 0.16 * k * Math.sin(u * 19);
      for (let i = l.de; i < l.ate; i++) {
        const x = (this.repouso[i * 3] - l.x) * lado, y = this.repouso[i * 3 + 1] * aperta, z = (this.repouso[i * 3 + 2] - l.z) * lado;
        this.casas.setXYZ(i, l.x + x * Math.cos(r) - y * Math.sin(r), pulo + y * Math.cos(r) + x * Math.sin(r), l.z + z);
      }
      this.casas.addUpdateRange(l.de * 3, (l.ate - l.de) * 3);
      this.casas.needsUpdate = true;
    }
  }

  private tufoSolto = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.09, 3), material('#7cc648', 1), 18);
  private idadeTufo = 9;
  private origemTufo = new THREE.Vector3();
  /** Um punhado de grama pula do chão. */
  soltarFolhas(ponto: THREE.Vector3): void { this.origemTufo.copy(ponto); this.idadeTufo = 0; this.tufoSolto.visible = true; }
  private moverFolhas(dt: number): void {
    if (this.idadeTufo > 0.9) { this.tufoSolto.visible = false; return; }
    this.idadeTufo += dt;
    const u = this.idadeTufo, o = new THREE.Object3D(), R = sorteio(77), e = Math.min(1, Math.max(0.35, this.origemTufo.length() * 0.4));
    for (let i = 0; i < 18; i++) {
      const a = R() * TAU, v = (0.3 + R() * 0.7) * e, sobe = (1.1 + R() * 1.1) * e;
      o.position.set(this.origemTufo.x + Math.cos(a) * v * u, Math.max(0.01, sobe * u - 3 * u * u * e), this.origemTufo.z + Math.sin(a) * v * u);
      o.rotation.set(u * 9 * R(), a, u * 7 * R());
      o.scale.setScalar(Math.max(0.001, (1 - u / 0.9) * 1.2 * e));
      o.updateMatrix();
      this.tufoSolto.setMatrixAt(i, o.matrix);
    }
    this.tufoSolto.instanceMatrix.needsUpdate = true;
  }

  animar(dt: number, t: number, medo: boolean): void {
    this.moverCasas(dt);
    this.moverFolhas(dt);
    const k = medo ? 1 : 0;
    this.robos.forEach((r, i) => { if (!r.visible) return; r.espernear(t + i, k * 0.9); r.position.y = 0.2 + k * 0.14 * Math.abs(Math.sin(t * 9 + i)); });
  }

  /** Concentra a sombra na área que aparece: quanto menor, mais nítida. */
  focarSombra(x: number, z: number, meio: number): void {
    const { sol } = this, c = sol.shadow.camera;
    sol.position.set(x + 4, 7, z + 5);
    sol.target.position.set(x, 0, z);
    c.left = c.bottom = -meio;
    c.right = c.top = meio;
    c.near = 1; c.far = 30;
    c.updateProjectionMatrix();
    sol.shadow.normalBias = 0.005 * meio;
    sol.shadow.needsUpdate = true;
  }

  /** `larga`: a cidade inteira cabe na tela, e a névoa não pode comer o fundo dela. */
  ajustarNevoa(distancia: number, larga = false): void {
    this.nevoa.near = larga ? distancia * 1.2 + 9 : distancia + 5;
    this.nevoa.far = larga ? distancia * 1.6 + 52 : distancia + 34;
  }
}

/** Reflexo de quintal para a tinta e o metal do palhaço: céu claro em cima, verde embaixo e uma janela de luz. */
export function reflexo(ren: THREE.WebGLRenderer): THREE.Texture {
  const s = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 24, 16), p = geo.getAttribute('position'), cor = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color('#a8bd98'), h = new THREE.Color('#dcecf2'), z = new THREE.Color('#7fc6ee');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    if (y < 0) c.copy(h).lerp(a, Math.min(1, -y * 5)); else c.copy(h).lerp(z, Math.min(1, y * 1.6));
    c.toArray(cor, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const luz = (x: number, y: number, zz: number, w: number, hh: number, f: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(f, f, f * 0.96), side: THREE.DoubleSide }));
    m.position.set(x, y, zz);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  luz(4, 6, 5, 3.2, 3.2, 7); luz(-6, 4, 3, 2, 4, 2.4); luz(0, 7, -5, 5, 1.6, 2);
  const pm = new THREE.PMREMGenerator(ren), t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}


