// Balões de pensamento: dizem, com um desenho, do que cada brinquedo precisa. E a seta que mostra o próximo passo.
import * as THREE from 'three';
import { tela } from '../../nucleo/desenho';
import { TRACO, desenharFigura, type NomeDaFigura } from '../../nucleo/figuras';
import { suave } from '../../nucleo/matematica';

const L = 160, A = 184;
function desenhar(x: CanvasRenderingContext2D, figura: NomeDaFigura | null, cor: string, vazio = false): void {
  x.lineJoin = 'round'; x.strokeStyle = TRACO; x.lineWidth = 10; x.fillStyle = cor;
  if (!figura) { x.beginPath(); x.moveTo(56, 14); x.lineTo(104, 14); x.lineTo(104, 92); x.lineTo(142, 92); x.lineTo(80, 172); x.lineTo(18, 92); x.lineTo(56, 92); x.closePath(); x.stroke(); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(66, 24, 10, 62); return; }
  // corpo arredondado e o bico, numa linha só
  x.beginPath(); x.moveTo(94, 150); x.lineTo(80, 176); x.lineTo(66, 150); x.lineTo(44, 150); x.quadraticCurveTo(8, 150, 8, 114); x.lineTo(8, 46); x.quadraticCurveTo(8, 9, 44, 9); x.lineTo(116, 9); x.quadraticCurveTo(152, 9, 152, 46); x.lineTo(152, 114); x.quadraticCurveTo(152, 150, 116, 150); x.closePath(); x.stroke(); x.fill();
  if (!vazio) desenharFigura(x, figura, 80, 80, 116);
}
/** O balão da carta: o envelope em cima e o relógio embaixo, grande o bastante para ler de longe. */
function desenharRelogio(x: CanvasRenderingContext2D, figura: NomeDaFigura, cor: string, texto: string): void {
  x.clearRect(0, 0, L, A); desenhar(x, 'casa', cor, true); desenharFigura(x, figura, 80, 55, 88);
  x.font = '400 46px "Lilita One","Arial Rounded MT Bold",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TRACO; x.fillText(texto, 80, 121, 134);
}
const prontos = new Map<string, THREE.SpriteMaterial>();
function papel(figura: NomeDaFigura | null, cor: string): THREE.SpriteMaterial {
  const k = `${figura ?? 'seta'}|${cor}`;
  let m = prontos.get(k);
  if (!m) prontos.set(k, (m = new THREE.SpriteMaterial({ map: tela(L, A, (x) => desenhar(x, figura, cor)), depthTest: false, depthWrite: false, fog: false, toneMapped: false })));
  return m;
}

/** Quanto mede um ponto da tela na cidade, por unidade de distância. Com isto um balão nunca fica menor que o dedo. Zero: fora da cidade, cada um tem o tamanho que pediu. */
export const lente = { k: 0, olho: new THREE.Vector3() };

export class Balao {
  readonly sprite: THREE.Sprite;
  private idade = 0; private quer: string | null = null; private some = 9;
  /** `minimo`: menor largura na tela, em pontos. */
  constructor(private readonly tam = 0.46, public minimo = 34) {
    this.sprite = new THREE.Sprite(papel('casa', '#fff8e7'));
    this.sprite.center.set(0.5, 0.04); this.sprite.renderOrder = 8; this.sprite.visible = false; this.sprite.raycast = () => {};
  }
  /** O papel só deste balão, redesenhado a cada segundo. Os outros dividem os deles. */
  private meu: { x: CanvasRenderingContext2D; material: THREE.SpriteMaterial; texto: string } | null = null;
  private escrever(figura: NomeDaFigura, cor: string, texto: string): void {
    if (!this.meu) { const q = document.createElement('canvas'); q.width = L; q.height = A; const map = new THREE.CanvasTexture(q); map.colorSpace = THREE.SRGBColorSpace; this.meu = { x: q.getContext('2d')!, texto: '', material: new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, fog: false, toneMapped: false }) }; }
    const t = `${figura}|${cor}|${texto}`; if (this.meu.texto !== t) { this.meu.texto = t; desenharRelogio(this.meu.x, figura, cor, texto); this.meu.material.map!.needsUpdate = true; }
    if (this.sprite.material !== this.meu.material) this.sprite.material = this.meu.material;
  }
  largar(): void { this.meu?.material.map?.dispose(); this.meu?.material.dispose(); this.meu = null; }
  /** Que desenho mostrar. Null esconde; `'seta'` aponta para baixo. Com `texto`, um relógio vai escrito embaixo, e mudar a hora ou a cor não faz o balão nascer de novo. */
  mostrar(figura: NomeDaFigura | 'seta' | null, cor = '#fff8e7', texto?: string): void {
    const k = figura && (texto === undefined ? `${figura}|${cor}` : `${figura}|relogio`);
    if (figura && figura !== 'seta' && texto !== undefined) { this.escrever(figura, cor, texto); if (k === this.quer) return; this.quer = k; this.idade = 0; this.some = 9; this.sprite.visible = true; return; }
    if (k === this.quer) return;
    this.quer = k;
    if (!figura) { this.some = 0; return; }
    this.sprite.material = papel(figura === 'seta' ? null : figura, cor); this.idade = 0; this.some = 9; this.sprite.visible = true;
  }
  /** Largura na tela, em pontos. */
  largura = 46;
  get aberto(): boolean { return this.quer !== null; }
  /** `chama` de 0 a 1 faz o balão pular para ser visto. */
  avancar(dt: number, x: number, y: number, z: number, chama = 0): void {
    if (!this.sprite.visible) return;
    const u = (this.idade += dt), v = (this.some += dt), nasce = u < 0.42 ? suave(u / 0.16) * (1 + 0.28 * Math.sin((u / 0.42) * Math.PI)) : 1, k = this.quer ? nasce : 1 - suave(v / 0.14);
    if (k <= 0.001 && !this.quer) { this.sprite.visible = false; return; }
    const pula = chama * Math.abs(Math.sin(u * 4.2)), um = lente.k * Math.hypot(x - lente.olho.x, y - lente.olho.y, z - lente.olho.z), cheio = Math.max(this.tam, this.minimo * um), s = cheio * Math.max(0.001, k); this.largura = um ? cheio / um : 46;
    this.sprite.position.set(x, y + 0.02 * Math.sin(u * 2.3) + 0.31 * cheio * pula, z);
    this.sprite.scale.set(s * (1 - 0.06 * chama * Math.cos(u * 8.4)), s * (A / L) * (1 + 0.06 * chama * Math.cos(u * 8.4)), 1);
  }
}
