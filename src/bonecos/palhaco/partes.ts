// Peças do palhaço de mola: caixa de madeira pintada, tampa, manivela, sapatos, roupa, gola e mãos.
// Medidas em "palmos": a caixa tem 1 de lado. A cena é que encolhe o boneco para o tamanho do mundo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TAU, sorteio } from '../../nucleo/matematica';
import { Cola, encaixe, grupo, malha, material, paraGeometria } from '../../nucleo/pecas';
import { bolota, tufo } from '../snow/gerador';

export type Brilho = THREE.MeshStandardMaterialParameters;

export const CORES = { azul: '#2a63d6', azulEscuro: '#1c3f96', amarelo: '#ffc629', vermelho: '#dd2b36', creme: '#fff4dd', cabelo: '#8a4be0', verde: '#17b0a0', madeira: '#d9a566' };

/** Altura da parede da caixa e espessura das tábuas. */
export const ALTURA = 0.92, TABUA = 0.055;

function tela(w: number, h: number, desenhar: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  desenhar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function estrela(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, pontas = 5, dentro = 0.46, giro = -Math.PI / 2): void {
  x.beginPath();
  for (let i = 0; i < pontas * 2; i++) {
    const a = giro + (i / (pontas * 2)) * TAU, q = i % 2 ? r * dentro : r;
    x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  x.closePath();
}

/** Veios e lascas de tinta: brinquedo usado, não de vitrine. */
function usado(x: CanvasRenderingContext2D, w: number, h: number, semente: number, lascas = 9): void {
  const R = sorteio(semente);
  x.globalAlpha = 0.07;
  x.strokeStyle = '#000';
  for (let i = 0; i < 26; i++) {
    x.lineWidth = 1 + R() * 2;
    x.beginPath();
    const y = R() * h, f = R() * 6;
    for (let u = 0; u <= w; u += 16) x.lineTo(u, y + 4 * Math.sin(u * 0.02 + f));
    x.stroke();
  }
  x.globalAlpha = 1;
  for (let i = 0; i < lascas; i++) {
    // as lascas ficam perto das bordas, onde o brinquedo bate
    const borda = R() < 0.5, u = borda ? (R() < 0.5 ? R() * 0.08 : 1 - R() * 0.08) : R(), v = borda ? R() : R() < 0.5 ? R() * 0.07 : 1 - R() * 0.07;
    x.fillStyle = i % 3 ? CORES.madeira : '#c58d50';
    x.beginPath();
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, r = 5 + R() * 11; x.lineTo(u * w + Math.cos(a) * r * 1.5, v * h + Math.sin(a) * r * 0.7); }
    x.fill();
  }
}

function painel(tipo: 'estrela' | 'bolas' | 'losango'): THREE.CanvasTexture {
  return tela(384, 384, (x) => {
    x.fillStyle = CORES.azul; x.fillRect(0, 0, 384, 384);
    x.strokeStyle = CORES.creme; x.lineWidth = 9; x.beginPath(); x.roundRect(26, 26, 332, 332, 26); x.stroke();
    if (tipo === 'estrela') {
      x.fillStyle = CORES.creme; estrela(x, 192, 204, 142); x.fill();
      x.fillStyle = CORES.amarelo; estrela(x, 192, 203, 118); x.fill();
      x.fillStyle = CORES.vermelho; x.beginPath(); x.arc(192, 204, 30, 0, TAU); x.fill();
    } else if (tipo === 'losango') {
      x.save(); x.beginPath(); x.roundRect(40, 40, 304, 304, 18); x.clip();
      for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) {
        const cx = 40 + i * 76 + 38, cy = 40 + j * 101 + 50;
        x.fillStyle = (i + j) % 2 ? CORES.amarelo : CORES.vermelho;
        x.beginPath(); x.moveTo(cx, cy - 50); x.lineTo(cx + 38, cy); x.lineTo(cx, cy + 50); x.lineTo(cx - 38, cy); x.fill();
      }
      x.restore();
    } else {
      [[110, 110, CORES.vermelho], [274, 110, CORES.amarelo], [192, 192, CORES.creme], [110, 274, CORES.amarelo], [274, 274, CORES.vermelho]].forEach(([a, b, c]) => {
        x.fillStyle = c as string; x.beginPath(); x.arc(a as number, b as number, 40, 0, TAU); x.fill();
      });
    }
    usado(x, 384, 384, tipo.length * 97, 10);
  });
}

/** Caixa sem tampa. A frente é +X e a base fica em y = 0. */
export function caixa(brilho: Brilho): THREE.Group {
  const g = grupo(), H = ALTURA, e = TABUA;
  const quadro = new Cola(), canto = new RoundedBoxGeometry(0.115, H, 0.115, 2, 0.03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) quadro.por(canto, CORES.amarelo, [x * 0.455, H / 2, z * 0.455]);
  const barraX = new RoundedBoxGeometry(0.9, 0.085, 0.08, 2, 0.025), barraZ = new RoundedBoxGeometry(0.08, 0.085, 0.9, 2, 0.025);
  for (const y of [0.045, H - 0.045]) for (const s of [-1, 1]) { quadro.por(barraX, CORES.amarelo, [0, y, s * 0.465]); quadro.por(barraZ, CORES.amarelo, [s * 0.465, y, 0]); }
  // tábuas por dentro e fundo, na cor da madeira
  const dentro = new THREE.BoxGeometry(e, H - 0.02, 0.86), dentroZ = new THREE.BoxGeometry(0.86, H - 0.02, e);
  for (const s of [-1, 1]) { quadro.por(dentro, '#b98245', [s * 0.425, H / 2, 0]); quadro.por(dentroZ, '#b98245', [0, H / 2, s * 0.425]); }
  quadro.por(new THREE.BoxGeometry(0.86, 0.05, 0.86), '#8d5f30', [0, 0.03, 0]);
  // pregos de lata nos cantos
  const prego = new THREE.SphereGeometry(0.016, 8, 6);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.09, H - 0.09]) { quadro.por(prego, '#e8edf2', [x * 0.512, y, z * 0.455]); quadro.por(prego, '#e8edf2', [x * 0.455, y, z * 0.512]); }
  g.add(malha(quadro.geometria(), material(0xffffff, 0.38, { vertexColors: true, ...brilho })));
  const chapa = new THREE.PlaneGeometry(0.82, H - 0.1);
  const lado = (t: THREE.Texture, x: number, z: number, giro: number) => {
    const m = malha(chapa, material(0xffffff, 0.4, { map: t, ...brilho }), x, H / 2, z);
    m.rotation.y = giro;
    m.castShadow = false;
    g.add(m);
  };
  const st = painel('estrela'), lo = painel('losango');
  lado(st, 0.462, 0, Math.PI / 2);
  lado(lo, 0, 0.462, 0);
  lado(painel('bolas'), 0, -0.462, Math.PI);
  lado(st, -0.462, 0, -Math.PI / 2);
  g.traverse((o) => (o.userData.parte = 'caixa'));
  return g;
}

/** Tampa com dobradiça em x = 0; ela se estende para +X. Por dentro, a contagem de sustos a giz. */
export function tampa(brilho: Brilho): THREE.Group {
  const g = grupo(), q = new Cola();
  q.por(new RoundedBoxGeometry(1.06, 0.075, 1.06, 2, 0.03), CORES.amarelo, [0.53, 0.03, 0]);
  for (const s of [-1, 1]) q.por(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 10), '#dfe6ec', encaixe(0, -0.004, s * 0.27, Math.PI / 2));
  g.add(malha(q.geometria(), material(0xffffff, 0.36, { vertexColors: true, ...brilho })));
  const espiral = tela(384, 384, (x) => {
    x.fillStyle = CORES.vermelho; x.fillRect(0, 0, 384, 384);
    x.lineCap = 'round'; x.strokeStyle = CORES.creme; x.lineWidth = 25;
    x.beginPath();
    for (let a = 0; a < TAU * 3.15; a += 0.08) x.lineTo(192 + Math.cos(a) * a * 8.1, 192 + Math.sin(a) * a * 8.1);
    x.stroke();
    usado(x, 384, 384, 41, 12);
  });
  const lousa = tela(384, 384, (x) => {
    x.fillStyle = '#20493f'; x.fillRect(0, 0, 384, 384);
    x.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(60 + i * 37, 90 + ((i * 131) % 230), 80, 22, i, 0, TAU); x.fill(); }
    x.strokeStyle = x.fillStyle = '#f4f7ee'; x.lineCap = 'round';
    x.font = '400 66px "Lilita One","Arial Black",sans-serif'; x.textAlign = 'center';
    x.fillText('SUSTOS', 192, 96);
    x.lineWidth = 7; x.beginPath(); x.moveTo(74, 116); x.quadraticCurveTo(200, 128, 312, 112); x.stroke();
    x.lineWidth = 9;
    const R = sorteio(12);
    for (let k = 0; k < 7; k++) {
      const cx = 66 + (k % 4) * 78, cy = 158 + Math.floor(k / 4) * 98, n = k === 6 ? 3 : 4;
      for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(cx + i * 13 + R() * 4 - 2, cy); x.lineTo(cx + i * 13 + R() * 5 - 2, cy + 62); x.stroke(); }
      if (n === 4) { x.beginPath(); x.moveTo(cx - 10, cy + 50); x.lineTo(cx + 50, cy + 10); x.stroke(); }
    }
  });
  const placa = new THREE.PlaneGeometry(0.9, 0.9);
  const cima = malha(placa, material(0xffffff, 0.36, { map: espiral, ...brilho }), 0.53, 0.069, 0);
  cima.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const baixo = malha(placa, material(0xffffff, 0.8, { map: lousa }), 0.53, -0.009, 0);
  baixo.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  cima.castShadow = baixo.castShadow = false;
  g.add(cima, baixo);
  g.traverse((o) => (o.userData.parte = 'tampa'));
  return g;
}

/** Manivela na lateral +Z. Gira em torno do próprio eixo Z. */
export function manivela(brilho: Brilho): { grupo: THREE.Group; punho: THREE.Object3D } {
  const g = grupo(), q = new Cola(), ferro = '#dbe3ea';
  q.por(new THREE.CylinderGeometry(0.075, 0.09, 0.03, 20), CORES.vermelho, encaixe(0, 0, 0, Math.PI / 2));
  q.por(new THREE.CylinderGeometry(0.023, 0.023, 0.12, 10), ferro, encaixe(0, 0, 0.06, Math.PI / 2));
  q.por(new THREE.CylinderGeometry(0.023, 0.023, 0.21, 10), ferro, encaixe(0, -0.1, 0.115));
  q.por(new THREE.SphereGeometry(0.026, 10, 8), ferro, [0, 0, 0.115]);
  q.por(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10), ferro, encaixe(0, -0.2, 0.15, Math.PI / 2));
  q.por(new THREE.SphereGeometry(0.066, 18, 14), CORES.amarelo, encaixe(0, -0.2, 0.225, 0, 0, 0, 1, 1, 1.1));
  g.add(malha(q.geometria(), material(0xffffff, 0.3, { vertexColors: true, ...brilho })));
  const punho = grupo(0, -0.2, 0.225);
  g.add(punho);
  g.traverse((o) => (o.userData.parte = 'manivela'));
  return { grupo: g, punho };
}

/** Sapatão com o calcanhar em x = 0 e o bico em +X. */
export function sapato(lado: number, brilho: Brilho): THREE.Group {
  const couro = paraGeometria(bolota([[0.36, 0.115, lado * 0.02, 0.17, 0.115, 0.15], [0.16, 0.1, 0, 0.17, 0.09, 0.105], [-0.02, 0.115, 0, 0.11, 0.105, 0.1]], 11));
  // a sola de baixo fica reta no chão
  const p = couro.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.018) p.setY(i, 0.018);
  const c = new Cola().por(couro, (x) => (x > 0.47 ? '#ffffff' : x < 0.4 ? CORES.verde : `#${new THREE.Color(CORES.verde).lerp(new THREE.Color('#ffffff'), (x - 0.4) / 0.07).getHexString()}`));
  const contorno = new THREE.Shape(), pts: THREE.Vector2[] = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU, x = Math.cos(a), z = Math.sin(a), larg = 0.118 + 0.05 * Math.max(0, x);
    pts.push(new THREE.Vector2(0.2 + x * 0.345, z * larg + lado * 0.012 * Math.max(0, x)));
  }
  contorno.setFromPoints(pts);
  const sola = new THREE.ExtrudeGeometry(contorno, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
  sola.rotateX(Math.PI / 2);
  c.por(sola, CORES.amarelo, [0, 0.052, 0]);
  // cadarço em laço
  for (const s of [1, -1]) c.por(new THREE.TorusGeometry(0.043, 0.012, 6, 14), '#ffffff', encaixe(0.17, 0.215, s * 0.045, 0.5 * s, 0.5 * s, 0.5, 1, 0.8, 1));
  c.por(new THREE.SphereGeometry(0.019, 8, 6), '#ffffff', [0.17, 0.205, 0]);
  const g = grupo(0, 0, 0, malha(c.geometria(), material(0xffffff, 0.24, { vertexColors: true, ...brilho })));
  g.traverse((o) => (o.userData.parte = 'sapato'));
  return g;
}

/** Roupa em forma de sino, com bolinhas. Base em y = 0, topo em y = 0.3. */
export function roupa(brilho: Brilho): THREE.Group {
  const tecido = tela(256, 128, (x) => {
    x.fillStyle = CORES.vermelho; x.fillRect(0, 0, 256, 128);
    x.fillStyle = CORES.creme;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.ellipse(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 7.5, 8.5, 0, 0, TAU); x.fill(); }
  });
  tecido.wrapS = THREE.RepeatWrapping;
  const perfil = [[0.001, 0], [0.18, 0], [0.225, 0.02], [0.235, 0.06], [0.215, 0.14], [0.175, 0.22], [0.13, 0.29], [0.001, 0.3]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = grupo(0, 0, 0, malha(new THREE.LatheGeometry(perfil, 28), material(0xffffff, 0.85, { map: tecido })));
  const c = new Cola();
  for (const [y, x] of [[0.09, 0.232], [0.185, 0.196]]) c.por(paraGeometria(tufo([[0, 0, 0, 0.038]], 26, 0.018, 5, 5)), CORES.amarelo, [x, y, 0]);
  g.add(malha(c.geometria(), material(0xffffff, 0.9, { vertexColors: true, ...brilho })));
  g.traverse((o) => (o.userData.parte = 'corpo'));
  return g;
}

/** Gola de babados: dois discos ondulados de pano branco com barra colorida. */
export function gola(): THREE.Group {
  const babado = (r0: number, r1: number, dobras: number, alt: number, y: number, cor: string, fase: number) => {
    const A = dobras * 8, B = 6, pos: number[] = [], cores: number[] = [], idx: number[] = [], c = new THREE.Color();
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const u = j / B, a = (i / A) * TAU, w = Math.sin(a * dobras + fase), r = r0 + (r1 - r0) * u + 0.018 * u * Math.cos(a * dobras + fase);
      pos.push(Math.cos(a) * r, y + alt * u * w - 0.05 * u * u, Math.sin(a) * r);
      c.set(j === B ? cor : '#ffffff').multiplyScalar(j === B ? 1 : 0.86 + 0.14 * (w * 0.5 + 0.5));
      cores.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return malha(g, material(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide }));
  };
  const g = grupo(0, 0, 0, babado(0.1, 0.4, 11, 0.05, 0, CORES.amarelo, 0), babado(0.08, 0.3, 11, 0.042, 0.045, CORES.verde, 1.6));
  g.traverse((o) => (o.userData.parte = 'corpo'));
  return g;
}

/** Tufo de lã de um lado da cabeça. */
export function cabelo(lado: number): THREE.Mesh {
  const b = [[0, 0, 0, 0.15], [-0.05, 0.12, -lado * 0.015, 0.115], [0.015, -0.12, lado * 0.01, 0.12], [-0.09, -0.03, 0, 0.12]];
  const m = malha(paraGeometria(tufo(b, 95, 0.058, 13, 23 + lado * 6)), material(CORES.cabelo, 0.95, { vertexColors: true }));
  m.userData.parte = 'cabelo';
  return m;
}

export interface Mao { grupo: THREE.Group; dedos: THREE.Object3D[]; polegar: THREE.Object3D }

/** Luva de quatro dedos. O punho fica na origem, os dedos apontam para +Y e a palma olha para +X. */
export function mao(lado: number, brilho: Brilho): Mao {
  const pano = material(0xffffff, 0.55, { vertexColors: true, ...brilho });
  const c = new Cola()
    .por(new THREE.TorusGeometry(0.062, 0.027, 8, 18), CORES.amarelo, encaixe(0, 0.0, 0, Math.PI / 2))
    .por(new THREE.SphereGeometry(1, 18, 14), '#ffffff', encaixe(0, 0.1, 0, 0, 0, 0, 0.056, 0.088, 0.083));
  for (const z of [-0.035, 0, 0.035]) c.por(new THREE.CapsuleGeometry(0.006, 0.05, 3, 6), '#7d8aa8', encaixe(-0.053, 0.115, z, 0, 0, -0.12));
  const g = grupo(0, 0, 0, malha(c.geometria(), pano));
  const gomo = new Cola().por(new THREE.CapsuleGeometry(0.0305, 0.075, 5, 10), '#ffffff', [0, 0.042, 0]).geometria();
  const dedos = [-1, 0, 1].map((i) => {
    const d = grupo(0, 0.165 - Math.abs(i) * 0.012, i * 0.053, malha(gomo, pano));
    g.add(d);
    return d;
  });
  const polegar = grupo(0.012, 0.085, lado * 0.068, malha(gomo, pano));
  g.add(polegar);
  g.traverse((o) => (o.userData.parte = 'mao'));
  return { grupo: g, dedos, polegar };
}
