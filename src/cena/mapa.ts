// A câmera da cidade: um dedo move, dois dão zoom e giram em volta do ponto entre eles. Só contas: quem desenha é o palco, e por isso dá para provar com gestos ao acaso.
// O MapControls do Three.js divide os dedos do mesmo jeito, mas gira arrastando em vez de torcer, não tem limite suave nem inclinação automática. Por isso as contas são daqui.
import { aproximar, limitar, misturar, suave } from '../nucleo/matematica';

/** Retângulo por onde o centro da tela passeia: o contorno da cidade. */
export interface Terreno { x0: number; x1: number; z0: number; z1: number }
export interface Vista { x: number; z: number; d: number; az: number }
interface Dedo { x: number; y: number; x0: number; y0: number }
/** O que a tela mede: largura, altura, e quanto os botões empurram o meio para o lado e para baixo. */
export interface Lente { L: number; H: number; dx: number; dy: number; tv: number }

export const CAMERA = {
  /** Arrastar mais que isto já não é toque. */
  toque: 8, demora: 600,
  /** Meia caixa: o quanto o centro pode sair da cidade. Com o dedo puxando, cede mais um pouco e depois volta sozinho. */
  folga: { x: 3, z: 3.25 }, cede: 1.6,
  /** Inclinação de perto, com um bairro na tela e com a cidade inteira, em radianos. */
  inclina: { perto: 0.62, bairro: 0.9, longe: 1.2 },
  /** Metade da largura que aparece com o zoom mais perto (uma casa) e no zoom de abertura (um bairro). */
  casa: 0.95, bairro: 2.78,
  /** Quanto precisa torcer até o giro começar, para a pinça não entortar a cidade sem querer. */
  torce: 0.12, volta: 0.5, chao: 0.1,
} as const;
const reto = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Mapa {
  x = 0; z = 0; d = 20; az = 0;
  terreno: Terreno = { x0: -2.6, x1: 2.6, z0: -3.2, z1: 2.6 };
  /** Onde a câmera abre e para onde o botão Centralizar volta. */
  casa = { x: 0, z: 0.35 };
  lente: Lente = { L: 390, H: 844, dx: 0, dy: 0, tv: 0.268 };
  private dedos = new Map<number, Dedo>();
  private andou = false; private desceu = 0; private torcida = 0; private torceu = false;
  private vx = 0; private vz = 0; private moveu = 0;
  /** Quanto a câmera emprestada a uma cena estava mais inclinada ou mais alta do que o mapa pediria. Some aos poucos. */
  private sobraEl = 0; sobraY = 0;
  private volta: { de: Vista; t: number } | null = null;
  aoGirar: (radianos: number) => void = () => {};
  /** O jogador mexeu de verdade: não foi só um toque. */
  aoMexer: () => void = () => {};

  // ---------- limites ----------
  private get largura(): number { return this.lente.tv * (this.lente.L / this.lente.H); }
  private para(meia: number): number { return meia / this.largura; }
  get dMin(): number { return this.para(CAMERA.casa); }
  get dBairro(): number { return this.para(CAMERA.bairro); }
  /** Longe o bastante para a cidade toda caber, com uma beirada de grama. */
  get dMax(): number { const t = this.terreno, l = (t.x1 - t.x0) / 2 + 0.9, a = (t.z1 - t.z0) / 2 + 1.1; return Math.max(this.dBairro * 1.2, this.para(l), (a * Math.sin(CAMERA.inclina.longe)) / (this.lente.tv * 0.8)); }
  inclinacao(d = this.d): number {
    const { perto, bairro, longe } = CAMERA.inclina, { dMin, dBairro, dMax } = this;
    return d < dBairro ? misturar(perto, bairro, suave(Math.log(d / dMin) / Math.log(dBairro / dMin))) : misturar(bairro, longe, suave(Math.log(d / dBairro) / Math.log(dMax / dBairro)));
  }
  get el(): number { return limitar(this.inclinacao() + this.sobraEl, 0.2, 1.45); }
  /** Um bairro enche a largura da tela, com a prefeitura de frente. */
  get comeco(): Vista { return { ...this.casa, d: this.dBairro, az: 0 }; }
  get vista(): Vista { return { x: this.x, z: this.z, d: this.d, az: this.az }; }
  /** Vai direto para uma vista guardada, sem caminho. Número estragado vira o de casa. */
  por(v: Vista): void { const n = (a: number, b: number) => (Number.isFinite(a) ? a : b), c = this.casa; this.x = n(v.x, c.x); this.z = n(v.z, c.z); this.d = limitar(n(v.d, this.dBairro), this.dMin, this.dMax); this.az = reto(n(v.az, 0)); this.sobraEl = this.sobraY = this.vx = this.vz = 0; this.volta = null; this.prender(1); }
  /** A câmera estava com uma cena. O jogador assume de onde ela parou, sem salto. */
  tomar(v: Vista & { el: number; y: number }): void { this.x = v.x; this.z = v.z; this.d = limitar(v.d, this.dMin, this.dMax); this.az = reto(v.az); this.sobraEl = v.el - this.inclinacao(); this.sobraY = v.y - CAMERA.chao; this.vx = this.vz = 0; this.volta = null; }
  /** Quanto o centro passou do limite, para cada lado. */
  private passou(): { x: number; z: number } { const t = this.terreno, f = CAMERA.folga, de = (v: number, a: number, b: number) => (v < a ? v - a : v > b ? v - b : 0); return { x: de(this.x, t.x0 - f.x, t.x1 + f.x), z: de(this.z, t.z0 - f.z, t.z1 + f.z) }; }
  private prender(k: number): void { const p = this.passou(); this.x -= p.x * k; this.z -= p.z * k; }

  // ---------- botão Centralizar ----------
  get girada(): boolean { return Math.abs(reto(this.az)) > 0.1; }
  get longe(): boolean { return this.d > this.dBairro * 1.3 || Math.hypot(this.x - this.casa.x, this.z - this.casa.z) > 3.6; }
  centralizar(): void { this.volta = { de: { ...this.vista, az: reto(this.az) }, t: 0 }; this.vx = this.vz = 0; }
  /** Leva o centro até um ponto, com o zoom que o jogador já usa, ou de mais perto se ele estiver longe. */
  ir(x: number, z: number, d = Math.min(this.d, this.dBairro)): void { this.alvo = { x, z, d }; this.volta = null; this.vx = this.vz = 0; }
  private alvo: { x: number; z: number; d: number } | null = null;
  get viajando(): boolean { return !!this.alvo || !!this.volta; }

  // ---------- onde o dedo toca o chão ----------
  chaoEm(px: number, py: number): { x: number; z: number } {
    const { L, H, dx, dy, tv } = this.lente, nx = (((px + dx) / L) * 2 - 1) * tv * (L / H), ny = (1 - ((py + dy) / H) * 2) * tv, el = this.el, se = Math.sin(el), ce = Math.cos(el), sa = Math.sin(this.az), ca = Math.cos(this.az);
    // para a frente, para a direita e para cima, na direção do olhar
    const fundo = -ce + ny * se, desce = Math.max(0.05, se - ny * ce), t = (this.d * se) / desce;
    return { x: this.x + sa * ce * this.d + t * (sa * fundo + ca * nx), z: this.z + ca * ce * this.d + t * (ca * fundo - sa * nx) };
  }
  private agarrar(de: { x: number; z: number }, para: { x: number; z: number }): { x: number; z: number } {
    let x = de.x - para.x, z = de.z - para.z; const p = this.passou();
    // fora do limite, a cidade fica pesada: quanto mais longe, menos anda, e nunca passa do que a borda cede
    if (p.x * x > 0) x *= Math.max(0, 1 - Math.abs(p.x) / CAMERA.cede) * 0.5; if (p.z * z > 0) z *= Math.max(0, 1 - Math.abs(p.z) / CAMERA.cede) * 0.5;
    this.x += x; this.z += z;
    const q = this.passou(); this.x -= Math.sign(q.x) * Math.max(0, Math.abs(q.x) - CAMERA.cede); this.z -= Math.sign(q.z) * Math.max(0, Math.abs(q.z) - CAMERA.cede);
    return { x, z };
  }

  // ---------- dedos ----------
  get comDedo(): boolean { return this.dedos.size > 0; }
  /** Já é um gesto, e não um toque que ainda pode virar seleção. */
  get mexendo(): boolean { return this.dedos.size > 0 && this.andou; }
  descer(id: number, x: number, y: number, agora: number): void {
    if (this.dedos.size >= 2 && !this.dedos.has(id)) return;
    this.dedos.set(id, { x, y, x0: x, y0: y });
    this.vx = this.vz = 0; this.volta = this.alvo = null;
    if (this.dedos.size === 1) { this.andou = false; this.desceu = agora; } else { this.andou = true; this.torcida = 0; this.torceu = false; this.aoMexer(); }
  }
  mover(id: number, x: number, y: number, agora: number): void {
    const a = this.dedos.get(id); if (!a || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (this.dedos.size === 1) {
      if (!this.andou) { if (Math.hypot(x - a.x0, y - a.y0) <= CAMERA.toque) return; this.andou = true; this.aoMexer(); a.x = x; a.y = y; this.moveu = agora; return; }
      const q = this.agarrar(this.chaoEm(a.x, a.y), this.chaoEm(x, y)), dt = Math.max(0.004, (agora - this.moveu) / 1000); a.x = x; a.y = y; this.moveu = agora;
      const k = Math.min(1, dt * 18); this.vx = misturar(this.vx, q.x / dt, k); this.vz = misturar(this.vz, q.z / dt, k);
      return;
    }
    const b = [...this.dedos.entries()].find(([k]) => k !== id)![1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l0 = Math.hypot(a.x - b.x, a.y - b.y), g0 = Math.atan2(a.y - b.y, a.x - b.x), no = this.chaoEm(mx, my);
    a.x = x; a.y = y;
    const l1 = Math.hypot(x - b.x, y - b.y), g1 = Math.atan2(y - b.y, x - b.x);
    // dedos quase juntos não dizem nem distância nem ângulo
    if (l0 > 14 && l1 > 14) {
      this.d = limitar(this.d * limitar(l0 / l1, 0.5, 2), this.dMin, this.dMax);
      const g = reto(g1 - g0); this.torcida += g;
      if (this.torceu) { this.az = reto(this.az + g); this.aoGirar(g); } else if (Math.abs(this.torcida) > CAMERA.torce) this.torceu = true;
    }
    this.agarrar(no, this.chaoEm((x + b.x) / 2, (y + b.y) / 2));
  }
  /** Devolve verdadeiro quando foi só um toque. `cancelou`: o aparelho tirou o dedo, e isso nunca é toque. */
  subir(id: number, agora: number, cancelou = false): boolean {
    if (!this.dedos.delete(id)) return false;
    if (this.dedos.size) { for (const r of this.dedos.values()) { r.x0 = r.x; r.y0 = r.y; } this.vx = this.vz = 0; this.moveu = agora; return false; }
    if (cancelou || agora - this.moveu > 70) this.vx = this.vz = 0;
    return !this.andou && !cancelou && agora - this.desceu < CAMERA.demora;
  }
  largar(): void { this.dedos.clear(); this.vx = this.vz = 0; this.andou = false; }
  /** Rodinha do mouse: zoom no ponto embaixo dele. */
  rodar(quanto: number, x: number, y: number): void { const no = this.chaoEm(x, y); this.volta = this.alvo = null; this.d = limitar(this.d * Math.exp(quanto), this.dMin, this.dMax); this.agarrar(no, this.chaoEm(x, y)); this.aoMexer(); }

  avancar(dt: number): void {
    const k = Math.exp(-dt * 3.2); this.sobraEl *= k; this.sobraY *= k;
    this.d = limitar(this.d, this.dMin, this.dMax);
    if (this.volta) { const v = this.volta, c = this.casa, u = suave((v.t += dt) / CAMERA.volta); this.x = misturar(v.de.x, c.x, u); this.z = misturar(v.de.z, c.z, u); this.d = misturar(v.de.d, this.dBairro, u); this.az = v.de.az * (1 - u); if (u >= 1) this.volta = null; return; }
    if (this.alvo) { const a = this.alvo, q = aproximar(6, dt); this.x = misturar(this.x, a.x, q); this.z = misturar(this.z, a.z, q); this.d = misturar(this.d, limitar(a.d, this.dMin, this.dMax), q); if (Math.hypot(this.x - a.x, this.z - a.z) < 0.02) this.alvo = null; return; }
    if (this.dedos.size) return;
    if (this.vx || this.vz) { this.agarrar({ x: this.vx * dt, z: this.vz * dt }, { x: 0, z: 0 }); const f = Math.exp(-dt * 4.5); this.vx *= f; this.vz *= f; if (Math.hypot(this.vx, this.vz) < 0.05) this.vx = this.vz = 0; }
    this.prender(aproximar(3.5, dt));
  }
}
