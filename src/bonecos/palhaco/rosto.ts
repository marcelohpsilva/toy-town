// Rosto do palhaço: olhos de tamanhos diferentes, pálpebras, sobrancelhas grossas e uma boca que estica.
import * as THREE from 'three';
import { TAU, limitar, misturar, suave } from '../../nucleo/matematica';
import { Cola, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import { Tubo } from '../../nucleo/tubo';

/** Medidas da cabeça de madeira: frente em +X, topo em +Y. */
const RX = 0.335, RY = 0.375, RZ = 0.355;

/** Raio da cabeça na direção (x, y, z): um ovo com bochechas e queixo mais largos. */
export function forma(x: number, y: number, z: number): number {
  const elipse = 1 / Math.sqrt((x / RX) ** 2 + (y / RY) ** 2 + (z / RZ) ** 2);
  const baixo = suave((0.15 - y) / 0.75), frente = suave((x + 0.5) / 1);
  const bochecha = Math.exp(-(((Math.abs(z) - 0.62) / 0.33) ** 2) - ((y + 0.28) / 0.34) ** 2);
  return elipse * (1 + 0.045 * baixo * frente + 0.055 * bochecha * frente);
}

/** Ponto da frente do rosto na altura y e na lateral z. */
export function naFrente(y: number, z: number, folga: number, saida: THREE.Vector3): THREE.Vector3 {
  let x = 0.3;
  for (let i = 0; i < 6; i++) {
    const l = Math.sqrt(x * x + y * y + z * z), r = forma(x / l, y / l, z / l);
    x = Math.sqrt(Math.max(0.0004, r * r - y * y - z * z));
  }
  return saida.set(x + folga, y, z);
}

export function pintura(largura = 1024): THREE.CanvasTexture {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = largura; c.height = largura / 2;
  const x = c.getContext('2d')!;
  x.scale(largura / W, largura / W);
  // na textura, o meio da tela é a frente do rosto; para a direita fica o lado -Z
  const px = (lon: number) => (0.5 + lon / TAU) * W, py = (lat: number) => (0.5 - lat / Math.PI) * H;
  x.fillStyle = '#ffe9d3';
  x.fillRect(0, 0, W, H);
  // veios da madeira por baixo da tinta
  x.strokeStyle = 'rgba(190,130,80,.10)';
  for (let i = 0; i < 46; i++) {
    x.lineWidth = 1 + (i % 3);
    x.beginPath();
    const y0 = (i / 46) * H;
    for (let u = 0; u <= W; u += 32) x.lineTo(u, y0 + 5 * Math.sin(u * 0.012 + i * 1.7) + 3 * Math.sin(u * 0.03 + i));
    x.stroke();
  }
  const mancha = (lon: number, lat: number, r: number, cor: string, forca: number) => {
    const g = x.createRadialGradient(px(lon), py(lat), 0, px(lon), py(lat), r);
    g.addColorStop(0, cor); g.addColorStop(0.55, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)'));
    x.globalAlpha = forca;
    x.fillStyle = g;
    x.beginPath(); x.arc(px(lon), py(lat), r, 0, TAU); x.fill();
    x.globalAlpha = 1;
  };
  // área branca da boca e bochechas pintadas
  x.fillStyle = '#fffaf2';
  x.beginPath(); x.ellipse(px(0), py(-0.52), 122, 62, 0, 0, TAU); x.fill();
  mancha(0.86, -0.3, 36, 'rgba(255,96,96,1)', 0.85);
  mancha(-0.86, -0.3, 36, 'rgba(255,96,96,1)', 0.85);
  // losangos de palhaço nos olhos
  x.fillStyle = '#2f8fd8';
  for (const s of [1, -1]) {
    const cx = px(s * 0.4), topo = py(0.98), base = py(-0.12);
    x.beginPath(); x.moveTo(cx, topo); x.quadraticCurveTo(cx + 13, py(0.42), cx + 17, py(0.3)); x.quadraticCurveTo(cx + 9, py(0.02), cx, base);
    x.quadraticCurveTo(cx - 9, py(0.02), cx - 17, py(0.3)); x.quadraticCurveTo(cx - 13, py(0.42), cx, topo); x.fill();
  }
  // um esparadrapo: ele já foi consertado uma vez
  x.save();
  x.translate(px(-0.98), py(0.42)); x.rotate(-0.5);
  x.fillStyle = '#e8b98a'; x.beginPath(); x.roundRect(-36, -11, 72, 22, 10); x.fill();
  x.fillStyle = '#d79f6b'; x.fillRect(-12, -11, 24, 22);
  x.fillStyle = '#b9804d'; for (const i of [-6, 0, 6]) for (const j of [-5, 0, 5]) { x.beginPath(); x.arc(i, j, 1.3, 0, TAU); x.fill(); }
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface Expressao {
  /** Pupilas: -1 a 1. X positivo = lado +Z. */
  olhoX: number; olhoY: number;
  /** 1 junta as pupilas no nariz; -1 manda uma para cada lado. */
  vesgo: number;
  /** Abertura das pálpebras de cada olho: 0 fechado, 1 aberto, 1.25 esbugalhado. */
  palpE: number; palpD: number;
  /** Pálpebra de baixo: 0 solta, 1 olho sorrindo. */
  aperta: number;
  /** Tamanho da pupila. */
  pupila: number;
  /** Sobrancelhas: altura de cada uma e raiva (1) ou pena (-1). */
  sobE: number; sobD: number; raiva: number;
  /** Boca: abertura, sorriso (-1 a 1), largura, e quanto o canto sobe só de um lado. */
  boca: number; riso: number; larga: number; torta: number;
  /** Língua para fora. */
  lingua: number;
  /** Tamanho do nariz: 1 é o normal, 0 é quando alguém levou embora. */
  nariz: number;
  /** Nariz achatado contra o vidro: 0 redondo, 1 panqueca. */
  narizP: number;
}

export const NEUTRO: Expressao = {
  olhoX: 0, olhoY: 0, vesgo: 0, palpE: 0.92, palpD: 0.92, aperta: 0, pupila: 1, sobE: 0, sobD: 0, raiva: 0, boca: 0.08, riso: 0.65, larga: 1, torta: 0, lingua: 0, nariz: 1, narizP: 0,
};

/** Expressões prontas. Cada uma muda só o que precisa. */
export const CARAS: Record<string, Partial<Expressao>> = {
  feliz: { boca: 0.5, riso: 1, larga: 1.12, aperta: 0.55, palpE: 0.85, palpD: 0.85, sobE: 0.5, sobD: 0.5 },
  susto: { boca: 0.75, riso: -0.1, larga: 0.62, palpE: 1.3, palpD: 1.3, pupila: 0.55, sobE: 1.1, sobD: 1.1, raiva: -0.4 },
  panico: { boca: 1, riso: -0.35, larga: 0.95, palpE: 1.35, palpD: 1.35, pupila: 0.42, sobE: 1.25, sobD: 1.25, raiva: -0.8 },
  bravo: { boca: 0.12, riso: -0.75, larga: 0.92, palpE: 0.62, palpD: 0.62, sobE: -0.55, sobD: -0.55, raiva: 1 },
  semgraca: { boca: 0.1, riso: 0.35, larga: 0.85, torta: 0.7, palpE: 0.8, palpD: 0.95, sobE: 0.1, sobD: 0.8, raiva: -0.5 },
  tedio: { boca: 0.03, riso: -0.15, larga: 0.8, palpE: 0.45, palpD: 0.45, sobE: -0.1, sobD: -0.1 },
  cansado: { boca: 0.16, riso: -0.55, larga: 0.8, palpE: 0.35, palpD: 0.4, sobE: 0.35, sobD: 0.35, raiva: -1 },
  desconfiado: { boca: 0.02, riso: -0.2, larga: 0.7, torta: -0.5, palpE: 0.55, palpD: 0.85, aperta: 0.35, sobE: -0.35, sobD: 0.75, raiva: 0.2 },
  orgulhoso: { boca: 0.05, riso: 0.9, larga: 1.05, palpE: 0.02, palpD: 0.02, aperta: 0.6, sobE: 0.75, sobD: 0.75 },
  concentrado: { boca: 0.06, riso: 0.1, larga: 0.7, lingua: 1, torta: 0.4, palpE: 0.95, palpD: 0.95, sobE: -0.15, sobD: -0.15, raiva: 0.35 },
};

/** Mistura a expressão `cara` na pose, com força k. */
export function fazerCara(p: Expressao, cara: Partial<Expressao>, k = 1): void {
  for (const n in cara) {
    const i = n as keyof Expressao;
    p[i] = misturar(p[i], cara[i]!, k);
  }
}

const N = 22; // colunas da boca
const LINHAS_BOCA = 7, LINHAS_DENTE = 3;
const v = new THREE.Vector3();

/** Pupila: uma calota pousada no olho. Muda de tamanho sem afundar no branco. */
export class Pupila {
  readonly geometria: THREE.SphereGeometry;
  private angulo = -1;
  constructor(private r: number) { this.geometria = new THREE.SphereGeometry(r, 26, 6, 0, TAU, 0, 0.5); }
  tamanho(k: number): void {
    const a = 0.57 * k;
    if (Math.abs(a - this.angulo) < 0.004) return;
    this.angulo = a;
    const p = this.geometria.getAttribute('position'), n = this.geometria.getAttribute('normal'), r = this.r * 1.018;
    for (let j = 0, i = 0; j <= 6; j++) for (let l = 0; l <= 26; l++, i++) {
      const t = (j / 6) * a, f = (l / 26) * TAU, y = Math.sin(t) * Math.cos(f), z = Math.sin(t) * Math.sin(f);
      p.setXYZ(i, Math.cos(t) * r, y * r, z * r);
      n.setXYZ(i, Math.cos(t), y, z);
    }
    p.needsUpdate = n.needsUpdate = true;
  }
}

export class Rosto {
  readonly grupo = grupo();
  private olhos: { pupila: THREE.Group; calota: Pupila; cima: THREE.Object3D; baixo: THREE.Object3D; bola: THREE.Object3D; s: number }[] = [];
  private sobr: THREE.Object3D[] = [];
  readonly nariz: THREE.Mesh;
  private toco: THREE.Mesh;
  private labios = new Tubo(N * 2, 7, () => '#ffffff', true);
  private dentro = new THREE.BufferGeometry();
  private dentes = new THREE.BufferGeometry();
  private lingua: THREE.Mesh;
  private cantos: THREE.Mesh[];

  constructor(brilho: THREE.MeshStandardMaterialParameters) {
    const g = this.grupo;
    const esfera = new THREE.SphereGeometry(1, 48, 34), p = esfera.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = forma(x, y, z);
      p.setXYZ(i, x * r, y * r, z * r);
    }
    esfera.computeVertexNormals();
    // a emenda da esfera precisa da mesma normal dos dois lados
    const nr = esfera.getAttribute('normal');
    for (let i = 0; i <= 34; i++) {
      const k = i * 49, q = k + 48;
      v.set(nr.getX(k) + nr.getX(q), nr.getY(k) + nr.getY(q), nr.getZ(k) + nr.getZ(q)).normalize();
      nr.setXYZ(k, v.x, v.y, v.z); nr.setXYZ(q, v.x, v.y, v.z);
    }
    const cranio = malha(esfera, material(0xffffff, 0.42, { map: pintura(), ...brilho }));
    cranio.userData.parte = 'cabeca';
    g.add(cranio);

    this.nariz = malha(new THREE.SphereGeometry(0.098, 24, 18), material(0xe3202c, 0.16, brilho), 0.415, -0.03, 0);
    this.nariz.userData.parte = 'nariz';
    // o nariz é preso por uma molinha, que só aparece quando ele falta
    const N = 40, fio = new Tubo(N, 5, () => '#aebccb');
    for (let i = 0; i < N; i++) { const u = i / (N - 1), a = u * TAU * 4; fio.ponto(i, u * 0.13, Math.cos(a) * 0.03, Math.sin(a) * 0.03); }
    fio.refazer(0.0062);
    this.toco = malha(fio.geometria, material(0xffffff, 0.3, { vertexColors: true, ...brilho }), 0.335, -0.03, 0);
    g.add(this.nariz, this.toco);

    // olhos: o do lado +Z é maior
    const branco = material(0xffffff, 0.16, brilho), preto = material(0x14121a, 0.1, brilho), sombra = material(0x57b8ee, 0.4, brilho), brilhinho = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [1, -1]) {
      const r = s > 0 ? 0.122 : 0.098, o = grupo(0.262, s > 0 ? 0.118 : 0.108, s * 0.132);
      const bola = malha(new THREE.SphereGeometry(r, 26, 20), branco);
      const pupila = grupo();
      const calota = new Pupila(r), disco = malha(calota.geometria, preto);
      calota.tamanho(1);
      const luz = malha(new THREE.SphereGeometry(r * 0.17, 10, 8), brilhinho, r * 0.94, r * 0.295, r * 0.19);
      luz.scale.x = 0.27;
      luz.rotation.set(0, -0.2, 0.3);
      luz.castShadow = false;
      pupila.add(disco, luz);
      const casca = new THREE.SphereGeometry(r * 1.075, 24, 10, 0, TAU, 0, Math.PI / 2);
      const cima = grupo(0, 0, 0, malha(casca, sombra)), baixo = grupo(0, 0, 0, malha(casca, sombra));
      o.add(bola, pupila, cima, baixo);
      o.userData.parte = 'olho';
      g.add(o);
      this.olhos.push({ pupila, calota, cima, baixo, bola, s });
      // sobrancelha: um rolinho grosso e curvo
      const arco = new THREE.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((u) => new THREE.Vector3(-0.025 * u * u, -0.042 * u * u, u * (s > 0 ? 0.083 : 0.071))));
      const sob = new THREE.TubeGeometry(arco, 14, 0.027, 8), sp = sob.getAttribute('position');
      const pontas = new Cola().por(sob, 0xffffff);
      for (const k of [0, 14]) { arco.getPointAt(k / 14, v); pontas.por(new THREE.SphereGeometry(0.027, 8, 6), 0xffffff, [v.x, v.y, v.z]); }
      void sp;
      const m = malha(pontas.geometria(), material(0x1f2a4d, 0.5, brilho));
      g.add(m);
      this.sobr.push(m);
    }

    // boca
    for (const [q, linhas] of [[this.dentro, LINHAS_BOCA], [this.dentes, LINHAS_DENTE]] as const) {
      const nd = N * linhas, idx: number[] = [];
      for (let j = 0; j < linhas - 1; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; idx.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nd * 3), 3).setUsage(THREE.DynamicDrawUsage));
      q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nd * 3).map((_, i) => (i % 3 === 0 ? 1 : 0)), 3));
      q.setIndex(idx);
      q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    }
    const mb = malha(this.dentro, material(0x5a1024, 0.8, { side: THREE.DoubleSide }));
    const md = malha(this.dentes, material(0xfffdf6, 0.25, { side: THREE.DoubleSide, ...brilho }));
    const ml = malha(this.labios.geometria, material(0xd81f30, 0.22, brilho));
    this.labios.geometria.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    mb.castShadow = md.castShadow = ml.castShadow = false;
    this.lingua = malha(new THREE.SphereGeometry(1, 18, 12), material(0xf2788d, 0.35, brilho));
    this.lingua.castShadow = false;
    this.cantos = [0, 1].map(() => malha(new THREE.SphereGeometry(0.0215, 12, 9), ml.material as THREE.Material));
    for (const m of [mb, md, ml, this.lingua, ...this.cantos]) { m.userData.parte = 'cabeca'; m.castShadow = false; g.add(m); }
    this.atualizar(NEUTRO);
  }

  atualizar(e: Expressao): void {
    this.nariz.visible = e.nariz > 0.02;
    { const n = Math.max(0.02, e.nariz), a = 1 + 0.55 * e.narizP; this.nariz.scale.set(n * (1 - 0.68 * e.narizP), n * a, n * a); }
    this.toco.visible = e.nariz < 0.6;
    for (const o of this.olhos) {
      const abre = o.s > 0 ? e.palpE : e.palpD, sb = this.sobr[o.s > 0 ? 0 : 1], alt = o.s > 0 ? e.sobE : e.sobD;
      o.pupila.rotation.set(0, -limitar(e.olhoX - o.s * e.vesgo, -1.2, 1.2) * 0.62, limitar(e.olhoY, -1.1, 1.1) * 0.6, 'YZX');
      o.calota.tamanho(limitar(e.pupila, 0.25, 1.4));
      const cresce = 1 + 0.14 * Math.max(0, abre - 1) / 0.35;
      o.bola.parent!.scale.setScalar(cresce);
      // a casca gira de trás para a frente e fecha o olho
      o.cima.rotation.set(-o.s * e.raiva * 0.42, 0, misturar(-1.42, 0.95, limitar(abre, 0, 1.3)), 'XZY');
      o.baixo.rotation.set(Math.PI, 0, misturar(0.95, 0.06, limitar(e.aperta, 0, 1)), 'XZY');
      const zs = o.s * (o.s > 0 ? 0.15 : 0.143);
      naFrente(limitar(0.282 + alt * 0.055, 0.2, 0.35), zs, 0.0, v);
      sb.position.set(Math.max(v.x, 0.13) + 0.04, 0.296 + alt * 0.06, zs);
      // em repouso o arco já é um pouco caído por fora: cara de bonzinho
      sb.rotation.set(-o.s * (e.raiva * 0.6 - 0.24), -o.s * 0.45, 0);
    }
    this.fazerBoca(e);
  }

  private fazerBoca(e: Expressao): void {
    const L = 0.185 * e.larga, H = 0.225 * limitar(e.boca, 0, 1.2), y0 = -0.187, s = e.riso * 0.085;
    const P = this.dentro.attributes.position as THREE.BufferAttribute, D = this.dentes.attributes.position as THREE.BufferAttribute;
    const alturaDente = Math.min(0.058, H * 0.42);
    for (let i = 0; i < N; i++) {
      const u = (i / (N - 1)) * 2 - 1, z = u * L, meio = y0 + s * (u * u - 0.45) + e.torta * 0.035 * u, abre = H * Math.pow(Math.max(0, 1 - u * u), 0.55);
      const cima = meio + abre * 0.2, baixo = meio - abre * 0.8;
      for (let j = 0; j < LINHAS_BOCA; j++) { naFrente(misturar(cima, baixo, j / (LINHAS_BOCA - 1)), z, 0.007, v); P.setXYZ(j * N + i, v.x, v.y, v.z); }
      const dente = Math.min(alturaDente, abre * 0.45);
      for (let j = 0; j < LINHAS_DENTE; j++) { naFrente(cima - dente * (j / (LINHAS_DENTE - 1)), z, 0.014, v); D.setXYZ(j * N + i, v.x, v.y, v.z); }
      naFrente(cima, z, 0.01, v); this.labios.ponto(i, v.x, v.y, v.z);
      naFrente(baixo, z, 0.01, v); this.labios.ponto(N * 2 - 1 - i, v.x, v.y, v.z);
    }
    P.needsUpdate = D.needsUpdate = true;
    // as pontas do aro quase se encostam nos cantos: afina ali para não virar bico
    this.labios.refazer((u) => {
      const w = Math.abs(((u * (N * 2 - 1)) % N) / (N - 1) - 0.5) * 2;
      return 0.0265 - 0.006 * w * w;
    });
    this.cantos.forEach((m, i) => { const k = i ? N - 1 : 0; m.position.set(this.labios.pontos[k * 3], this.labios.pontos[k * 3 + 1], this.labios.pontos[k * 3 + 2]); });
    const fora = limitar(e.lingua, 0, 1), k = Math.max(fora, limitar((e.boca - 0.35) / 0.4, 0, 1));
    this.lingua.visible = k > 0.02;
    const ly = fora > 0.02 ? y0 - 0.03 - s * 0.3 : y0 - s * 0.35 - H * 0.6, lz = e.torta * 0.05 * fora;
    naFrente(ly, lz, 0, v);
    this.lingua.position.set(v.x - 0.012 + 0.03 * fora, ly - 0.012 * fora, lz);
    this.lingua.scale.set(0.03 + 0.03 * fora, (0.03 + 0.012 * fora) * k, (0.085 - 0.03 * fora) * k * e.larga);
  }
}

/** Chapéu-coco com uma molinha espetada: margarida ou pompom na ponta. */
export function chapeu(brilho: THREE.MeshStandardMaterialParameters): { grupo: THREE.Group; flor: THREE.Group } {
  const perfil = [[0.001, 0.2], [0.07, 0.197], [0.125, 0.172], [0.158, 0.125], [0.168, 0.07], [0.17, 0.02], [0.205, 0.004], [0.248, 0.012], [0.262, 0.026], [0.25, 0.012], [0.2, -0.012], [0.001, -0.012]].map(([a, b]) => new THREE.Vector2(a, b));
  const feltro = new THREE.LatheGeometry(perfil.reverse(), 30);
  const c = new Cola().por(feltro, 0xffc629).por(new THREE.CylinderGeometry(0.172, 0.176, 0.045, 30, 1, true), 0xdd2b36, [0, 0.042, 0]);
  const g = grupo(0, 0, 0, malha(c.geometria(), material(0xffffff, 0.55, { vertexColors: true, ...brilho })));
  g.children[0].userData.parte = 'chapeu';
  const flor = grupo(0.02, 0.06, 0.165), talo = new Tubo(26, 5, () => '#3aa24a');
  for (let i = 0; i < 26; i++) { const u = i / 25, a = u * TAU * 3.5, r = 0.017 * (1 - 0.4 * u); talo.ponto(i, Math.cos(a) * r, u * 0.15, Math.sin(a) * r + u * 0.03); }
  talo.refazer(0.0065);
  const petalas = new Cola();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; petalas.por(new THREE.SphereGeometry(1, 10, 7), 0xffffff, encaixe(0, 0.047 * Math.sin(a), 0.047 * Math.cos(a), -a, 0, 0, 0.011, 0.017, 0.032)); }
  petalas.por(new THREE.SphereGeometry(1, 12, 9), 0xffb81f, encaixe(0.006, 0, 0, 0, 0, 0, 0.02, 0.03, 0.03));
  const cabeca = malha(petalas.geometria(), material(0xffffff, 0.5, { vertexColors: true }), 0.012, 0.165, 0.032);
  cabeca.rotation.set(0.15, -0.25, 0.25);
  // margarida para elas, pompom para eles: a roupa escolhe
  const gomos = new Cola(); for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; gomos.por(new THREE.SphereGeometry(0.017, 8, 6), i % 3 ? 0xff7a24 : 0xff9a4a, encaixe(0.03 * r * Math.cos(a), 0.03 * y, 0.03 * r * Math.sin(a))); }
  const pompom = malha(gomos.geometria(), material(0xffffff, 0.8, { vertexColors: true }), 0.012, 0.17, 0.032);
  cabeca.userData.so = 'menina'; pompom.userData.so = 'menino'; cabeca.visible = false;
  flor.add(pompom, malha(talo.geometria, material(0xffffff, 0.5, { vertexColors: true })), cabeca);
  g.add(flor);
  return { grupo: g, flor };
}
