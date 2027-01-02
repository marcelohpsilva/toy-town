// Dar corda: o dedo gira a manivela e a caixinha toca no ritmo dele. A hora do susto nunca é a mesma duas vezes seguidas.
// O palhaço fica inteiro na tela o tempo todo: começa murcho, escorrido para fora da caixa, e cada nota aperta a mola debaixo dele até o BÓING.
import * as THREE from 'three';
import { ALTURA } from '../../../bonecos/palhaco/partes';
import { DURACAO_PALHACO, REPOUSO, maoNaBorda, type Contexto } from '../../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../../bonecos/palhaco/rosto';
import { TAU, janela, limitar, misturar, suave } from '../../../nucleo/matematica';
import { CAIXINHA } from '../../../som/musica';
import type { Alvo } from '../cena';
import { Gesto, voltaCurta } from './gesto';

type Susto = 'certo' | 'cedo' | 'tarde' | 'escapa';
/** Um quarto de volta toca uma nota. Na décima sexta, que nunca vem, a tampa abre. */
const FIM = 16, RECOLHE = 7, EIXO = new THREE.Vector3(0.02, 0.5, 0.692), CEDO = [8, 9, 10, 11];
const ORDEM: Susto[] = ['certo', 'cedo', 'tarde', 'escapa'];
const plano = new THREE.Plane(), n = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
/** Altura da mola sem corda nenhuma e no último aperto. Mais baixo que isto, a caixa engoliria o corpo. */
const ALTO_DA_LUVA = ALTURA + 0.055, MURCHO = 1.06, APERTADO = 0.86;
const PERTO = { x: 0.01, y: 0.42, z: 0, meiaLargura: 0.36, meiaAltura: 0.46, elevacao: 0.14 }, LONGE = { x: 0.02, y: 0.66, z: 0, meiaLargura: 0.45, meiaAltura: 0.74, elevacao: 0.14 }, FORA = { x: 0.01, y: 0.45, z: 0, meiaLargura: 0.35, meiaAltura: 0.48, elevacao: 0.14 };

export class Corda extends Gesto {
  get dica(): string { return this.fase === 'fora' ? (this.tf > 2.4 ? 'Gire de novo para apertar a mola outra vez' : 'Bóing!') : this.fase === 'volta' ? 'Ele não quer entrar' : 'Gire a manivela no sentido do relógio'; }
  readonly enquadro = PERTO;
  private fase: 'dentro' | 'fora' | 'volta' = 'dentro';
  /** Ângulo da manivela e quartos de volta já dados. */
  private angulo = 0; private v = 0; private giroMedio = 0; private anguloAntes = 0; private notas = 0; private marca = 0;
  private segura = false; private a0 = 0; private folga = 0; private mexe = 0; private tf = 0; private agora = 0; private tNota = -9;
  private recuou = false;
  private susto: Susto = 'certo'; private vezes = 0; private nota = FIM;
  /** Instantes das surpresas em andamento: a espera do atrasado e a corda que escapa. */
  private espera = -1; private escapa = -1; private forca = 0; private espiando = false; private queixou = false;

  entrar(): void {
    const { palhaco: p } = this.m;
    p.raiz.visible = true; p.prender(null); p.escala = 0.33;
    p.casa.x = p.casa.z = 0; p.casa.giro = -0.72;
    p.reiniciar();
    this.vezes = 0; this.guardar();
  }
  sair(): void { this.m.palhaco.raiz.visible = false; }

  /** Volta para a caixa e escolhe o próximo susto. */
  private guardar(): void {
    this.fase = 'dentro'; this.recuou = false; this.tf = 0; this.v = 0; this.notas = 0; this.espera = this.escapa = -1; this.forca = 0; this.espiando = false; this.quieto = 0;
    const antes = this.susto;
    this.susto = this.vezes < ORDEM.length ? ORDEM[this.vezes] : ORDEM.filter((s) => s !== antes)[Math.floor(Math.random() * 3)];
    this.nota = this.susto === 'cedo' ? CEDO[Math.floor(Math.random() * CEDO.length)] : this.susto === 'escapa' ? 12 : FIM;
    this.vezes++;
    this.m.palco.enquadrar(PERTO, false);
  }

  // ---------- dedo ----------
  /** Ângulo do dedo em volta do eixo, medido no plano da manivela. Zero é embaixo. */
  private anguloDe(x: number, y: number): number {
    const c = this.m.palhaco.caixa, p = c.localToWorld(v.copy(EIXO)); n.set(0, 0, 1).transformDirection(c.matrixWorld);
    plano.setFromNormalAndCoplanarPoint(n, p);
    if (!this.m.raio(x, y).ray.intersectPlane(plano, w)) return this.a0;
    c.worldToLocal(w);
    return Math.atan2(EIXO.x - w.x, EIXO.y - w.y);
  }
  override pegar(x: number, y: number): void {
    // basta girar em volta: não precisa acertar o puxador
    this.segura = true; this.a0 = this.anguloDe(x, y); this.folga = voltaCurta(this.angulo - this.a0);
  }
  override soltar(): void { this.segura = false; }
  override arrastar(x: number, y: number): void {
    if (!this.segura) return;
    const a = this.anguloDe(x, y), d = voltaCurta(a - this.a0);
    this.a0 = a;
    if (Math.abs(d) < 1e-4) return;
    // catraca: para trás o dedo anda, a manivela não
    if (d < 0) { this.folga -= d; if (this.folga > 0.5) this.folga -= TAU / 12, this.m.dizer('catraca', { vol: 0.8, tom: -5 }); return; }
    this.quieto = 0;
    if (this.escapa >= 0) { this.forca += d; this.mexe = 1; return; }
    const puxa = limitar(d, 0, 1.1), alcanca = limitar(this.folga, -0.5, 0.5) * Math.min(1, puxa * 0.8);
    this.folga -= alcanca;
    this.girar(Math.max(0, puxa - alcanca));
  }
  private girar(d: number): void {
    const { m } = this;
    this.mexe = 1; this.angulo += d;
    const passo = Math.floor(this.angulo / (TAU / 12));
    if (passo !== this.marca) { this.marca = passo; m.dizer('catraca', { vol: 0.8 + 0.3 * (passo % 2), tom: this.fase === 'dentro' ? (5 * this.v) / FIM : -3 }); }
    if (this.fase === 'fora') { if (this.tf < 1.1) return; this.comecarVolta(); }
    this.v += (d / TAU) * 4;
    // perto do susto a câmera já recua: no alto do pulo ele continua inteiro na tela
    if (this.fase === 'dentro' && !this.recuou && this.v > this.nota * 0.7) { this.recuou = true; m.palco.enquadrar(LONGE, false); }
    if (this.fase === 'volta') { this.recolher(); return; }
    this.espiando = false;
    // o susto atrasado: a corda acabou e a manivela gira solta
    if (this.espera >= 0) { if (this.v > FIM + 5.5) this.pular(); return; }
    while (this.notas < Math.floor(this.v)) {
      if (this.notas + 1 >= this.nota) { this.v = this.nota; this.chegou(); return; }
      if (this.notas < CAIXINHA.length) { m.dizer('caixinha', { tom: CAIXINHA[this.notas] - 72 }); this.tNota = this.agora; }
      this.notas++;
    }
  }
  private chegou(): void {
    const { m } = this;
    if (this.susto === 'tarde') { this.espera = 0; m.dizer('trava', { vol: 0.5, tom: 6 }); return; }
    if (this.susto === 'escapa') { this.escapa = 0; this.forca = 0; m.dizer('trava'); m.palco.tremer(0.4); return; }
    this.pular();
  }
  private pular(): void {
    const { m } = this, cedo = this.susto === 'cedo';
    this.fase = 'fora'; this.tf = 0; this.v = 0; this.espera = this.escapa = -1; this.espiando = false; this.queixou = false; this.pronto = true; this.quieto = 0;
    m.dizer('boingGrande'); m.dizer(cedo ? 'grito' : 'tada', { vol: cedo ? 0.8 : 1.1 }, 0.06); m.dizer('chapeuCai', { vol: 0.8 }, 0.76);
    m.palco.tremer(1.6); m.palco.enquadrar(LONGE, false);
  }
  private comecarVolta(): void {
    this.fase = 'volta'; this.tf = 0; this.v = 0; this.notas = 0;
    this.m.dizer(this.m.sortear(['ai', 'opa', 'grito']), { vol: 0.8 });
  }
  /** A corda puxa a mola para dentro. Ele se agarra na borda e reclama de quem está girando. */
  private recolher(): void {
    const { m } = this;
    while (this.notas < Math.floor(this.v)) {
      this.notas++;
      m.dizer('rangido', { tom: -this.notas }); m.palhaco.empurrar(0, -3, this.notas % 2 ? 2 : -2);
      if (this.notas === 2) m.dizer('resmungo', { vol: 0.9 }, 0.1); else if (this.notas === 5) m.dizer(m.sortear(['ue', 'ai', 'opa']), { tom: 2 }, 0.08);
    }
    if (this.v < RECOLHE) return;
    m.dizer('trava'); m.dizer('dica', { vol: 1.1 }, 0.5); m.palco.tremer(0.5);
    this.guardar();
  }
  override tocar(a: Alvo): boolean { return a.quem === 'palhaco' && a.parte === 'manivela'; }

  // ---------- quadro a quadro ----------
  avancar(dt: number, t: number): void {
    const { palhaco: p, palco, quintal: q } = this.m;
    this.agora = t; this.giroMedio += (Math.abs(this.angulo - this.anguloAntes) / Math.max(dt, 1e-3) - this.giroMedio) * (1 - Math.exp(-dt * 6)); this.anguloAntes = this.angulo; this.quieto += dt; this.tf += dt; this.mexe = Math.max(0, this.mexe - dt * 3);
    if (this.fase === 'dentro') this.esperar(dt);
    if (this.fase === 'fora' && this.tf >= 1.5 && this.tf - dt < 1.5) palco.enquadrar(FORA, false);
    // sem ninguém girando, a mola ganha: ele sobe de novo
    if (this.fase === 'volta' && this.quieto > 1) { this.v -= dt * 5; if (this.v <= 0) { this.fase = 'fora'; this.tf = 3.4; this.v = 0; this.m.dizer('boing', { tom: -2 }); this.m.dizer('risadinha', {}, 0.15); } else this.notas = Math.min(this.notas, Math.ceil(this.v)); }
    if (this.fase === 'fora' && this.tf < DURACAO_PALHACO.surpresa) p.atualizar(dt, { anim: 'surpresa', t: this.tf, camera: palco.camera.position, ajuste: (x) => this.noSusto(x) });
    else p.atualizar(dt, { anim: 'solto', t, camera: palco.camera.position, ajuste: (x) => { x.p.manivela = this.angulo; if (this.fase === 'dentro') this.escondido(x, t); else this.foraDaCaixa(x, t); } });
    q.animar(dt, t, false);
  }
  private esperar(dt: number): void {
    const { m } = this;
    if (this.espera >= 0) {
      const e = this.espera; this.espera += dt;
      const passou = (x: number) => e < x && this.espera >= x;
      if (passou(1.75)) m.dizer('ue');
      if (passou(3)) m.dizer('hunf', { vol: 0.8 });
      if (passou(3.9)) this.pular();
      return;
    }
    if (this.escapa >= 0) {
      if (this.escapa === 0 && this.forca < 5 && this.quieto < 0.9) { if (this.mexe > 0.9) m.palco.tremer(0.12 + 0.05 * this.forca); return; }
      const e = this.escapa; this.escapa += dt;
      const passou = (x: number) => e <= x && this.escapa > x;
      if (passou(0)) m.dizer('salta', { tom: -3 });
      // a música inteira de trás para a frente, num segundo
      for (let i = 0; i < 11; i++) if (passou(0.02 + i * 0.06)) { m.dizer('caixinha', { tom: CAIXINHA[11 - i] - 66 + i, vol: 0.9 }); m.dizer('catraca', { tom: 6 }); }
      if (this.escapa < 0.7) this.angulo -= dt * TAU * 4.6;
      if (passou(1.05)) this.pular();
      return;
    }
    if (!this.espiando && this.quieto > 1.5 && this.v > 1.5) { this.espiando = true; m.dizer(m.sortear(['ue', 'dica', 'opa']), { vol: 0.9 }, 0.3); }
  }

  /** Sem corda ele escorre por cima da borda. Cada volta aperta a mola, e ele acorda achando que isso não vai acabar bem. */
  private escondido(x: Contexto, t: number): void {
    const { p, m, olhoY, olhoP } = x, k = limitar(this.v / FIM, 0, 1), g = this.mexe, acorda = suave(this.v / 3.2), bate = Math.exp(-(this.agora - this.tNota) * 9);
    p.tampa = 1; p.freio = 0.75; p.alt = misturar(MURCHO, APERTADO, k) - 0.05 * bate * acorda; p.lx = 0.2 * (1 - acorda) + 0.02 * g * Math.sin(t * 31) * k; p.lz = 0.16 * (1 - acorda) + 0.025 * Math.sin(t * 1.7) * (1 - k);
    p.cabT = 0.34 * (1 - acorda) + 0.05 * Math.sin(t * 1.3) * (1 - k); p.cabP = misturar(-0.28, olhoP * 0.5, acorda); p.cabY = olhoY * 0.6 * acorda; p.chY = 0.04 * bate; p.cabAperta = 1 - 0.05 * bate * k;
    fazerCara(p, CARAS.cansado, 1 - acorda); fazerCara(p, CARAS.desconfiado, acorda * (1 - suave((k - 0.45) / 0.2))); fazerCara(p, CARAS.panico, suave((k - 0.5) / 0.35));
    // de olho na manivela enquanto o dedo gira
    p.olhoX = misturar(limitar(olhoY * 0.6, -1, 1), 0.9, g * acorda); p.olhoY = misturar(limitar(olhoP * 0.7, -1, 1), -0.7, g * acorda); p.boca = Math.max(p.boca, 0.25 * bate * acorda);
    // as luvas agarram a borda da frente, bem à vista, e apertam mais a cada nota
    const aperta = k * k * g;
    for (const i of [0, 1]) { const toca = bate * (this.notas % 2 === i ? 1 : 0); m[i] = { ...maoNaBorda(i ? -1 : 1), dobra: misturar(0.35 - 0.3 * toca, 0.85, aperta), abre: 0.3 + 0.3 * toca, y: ALTO_DA_LUVA + 0.05 * toca }; }
    p.bRola = 0.014 * Math.sin(this.angulo) * g + 0.02 * k * k * g * Math.sin(t * 34); p.bAperta = 1 + (0.02 + 0.03 * k) * bate;
    const pe = 0.26 / (1 + (this.giroMedio / 7) ** 2), s = Math.sin(this.angulo); p.s1r = pe * g * Math.max(0, s) ** 2; p.s2r = pe * g * Math.max(0, -s) ** 2;
    if (this.espera >= 0) {
      // a corda acabou e nada: ele abre um olho, confere a mola e sobe para olhar o jogador de perto
      const e = this.espera, olha = suave((e - 1.2) / 0.2), baixo = janela(e, 1.5, 2.4, 0.15), sobe = suave((e - 2.6) / 0.4);
      p.alt += 0.18 * sobe; fazerCara(p, CARAS.desconfiado, olha); p.cabP = misturar(p.cabP, 0.5, baixo); p.olhoY = misturar(p.olhoY, -0.9, baixo); p.cabY = misturar(p.cabY, olhoY * 0.75, sobe);
      return;
    }
    if (this.escapa >= 0) { const f = this.escapa > 0 ? 1 : limitar(this.forca / 4, 0, 1); p.bAperta = 1 - 0.08 * f; p.bRola = 0.03 * f * Math.sin(t * 36); fazerCara(p, CARAS.panico, f); p.vib = 0.5 * f; for (const i of [0, 1]) m[i].dobra = misturar(m[i].dobra, 0.9, f); return; }
    // parou de girar no meio: ele encara quem parou
    if (this.espiando) { const q = suave((this.quieto - 1.5) / 0.2); fazerCara(p, CARAS.desconfiado, q); p.cabY = misturar(p.cabY, olhoY * 0.8, q); p.olhoX = misturar(p.olhoX, limitar(olhoY * 1.15, -1, 1), q); p.olhoY = misturar(p.olhoY, 0, q); p.cabT += 0.14 * q; }
    // ninguém deu corda ainda: a manivela se oferece, e a luva do lado dela aponta
    if (this.v < 0.5 && this.quieto > 2.2) { const u = (this.quieto - 2.2) % 2.4; p.manivela += 0.42 * janela(u, 0.05, 0.5, 0.18) * (0.8 + 0.2 * Math.sin(u * 26));
      const mostra = janela(u, 0, 1.5, 0.2); m[0] = { ...m[0], y: m[0].y + 0.05 * mostra, dobra: misturar(m[0].dobra, 1, mostra), aponta: mostra };
      p.s1r = 0.35 * (janela(u, 0.9, 0.95, 0.07) + janela(u, 1.2, 1.25, 0.07)); }
  }
  private noSusto(x: Contexto): void {
    const { p } = x, u = this.tf;
    p.manivela = this.angulo + 0.5 * Math.exp(-u * 3) * Math.sin(u * 19);
    // a tampa já estava aberta: ele sai do aperto direto para o alto, sem sumir na caixa
    p.tampa = 1; p.alt = Math.min(p.alt, 1.55); if (x.passou(0.02)) x.b.empurrar(0, -12.5, 0);
    // saiu antes da hora: o susto também foi dele
    if (this.susto === 'cedo') { const k = 1 - suave((u - 1.4) / 0.25); fazerCara(p, CARAS.panico, k); p.chY *= 1.35; p.cabY = misturar(p.cabY, 0.9, janela(u, 1.0, 1.7, 0.12)); p.olhoY = misturar(p.olhoY, -0.8, janela(u, 1.0, 1.7, 0.12)); }
  }
  private foraDaCaixa(x: Contexto, t: number): void {
    const { p, m, olhoY, olhoP } = x, puxado = this.fase === 'volta' ? suave(this.v / RECOLHE) : 0, solto = 1 - puxado;
    p.lz = 0.085 * Math.sin(t * 2.1) * solto; p.lx = 0.05 * Math.sin(t * 4.2 + 0.6) * solto; p.cabT = 0.1 * Math.sin(t * 2.1 - 0.5) * solto;
    p.alt = misturar(REPOUSO, MURCHO, puxado); p.boca = 0.05; p.riso = 0.75; p.freio = 0.5 * puxado;
    p.cabY = olhoY * 0.7; p.cabP = olhoP * 0.5; p.olhoX = limitar(olhoY * 0.6, -1, 1); p.olhoY = limitar(olhoP * 0.7, -1, 1);
    if (this.fase === 'volta') {
      const n = Math.exp(-this.mexe * 3), baixo = suave((puxado - 0.78) / 0.2);
      fazerCara(p, CARAS.panico, 1 - puxado * 0.4); fazerCara(p, CARAS.semgraca, suave((puxado - 0.55) / 0.3)); p.vib = 0.5 * (1 - n) * solto; p.raiva = 0.3 * puxado; p.sobE = 0.9; p.sobD = 0.9;
      // agarra a borda com as duas mãos; no fim sobra um dedo pedindo calma
      for (const i of [0, 1]) m[i] = { ...maoNaBorda(i ? -1 : 1), dobra: 0.75, x: 0.47, y: 0.98 + 0.02 * Math.sin(t * 40 + i) * this.mexe };
      if (baixo > 0) { m[1] = { ...m[1], x: 0.5, y: 1.2 + 0.04 * Math.sin(t * 20), z: -0.42, rx: 0.12, rz: 0, dobra: 1, aponta: 1, polegar: 1 }; }
      return;
    }
    // de tempos em tempos olha a manivela, olha o jogador e faz que não com o dedo
    const c = (this.tf - 3.2) % 6.4, viu = janela(c, 1.4, 2.4, 0.16), nao = janela(c, 2.6, 4.2, 0.16);
    p.cabY = misturar(p.cabY, 1.15, viu); p.cabP = misturar(p.cabP, -0.3, viu); p.olhoX = misturar(p.olhoX, 0.9, viu); p.olhoY = misturar(p.olhoY, -0.8, viu); fazerCara(p, CARAS.susto, 0.7 * viu);
    if (nao > 0) {
      const f = Math.sin(c * 15); fazerCara(p, CARAS.desconfiado, nao); p.cabY += 0.16 * f * nao;
      m[0] = { ...m[0], esp: 'corpo', x: 0.42, y: misturar(0, 0.42, nao), z: 0.42 + 0.09 * f, rx: 0.3 * f, ry: 0, rz: 0.05, dobra: 1, aponta: 1, abre: 0, polegar: 1 };
      if (!this.queixou && nao > 0.5) { this.queixou = true; this.m.dizer('resmungo', { vol: 0.9 }); }
    } else if (c < 1) this.queixou = false;
  }
}
