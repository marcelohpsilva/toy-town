import * as THREE from 'three';
import { bolhaDeSono } from '../../bonecos/urso/rosto';
import { aproximar, misturar, suave, trilha } from '../../nucleo/matematica';
import { malha } from '../../nucleo/pecas';
import type { NomeSom } from '../../som/receitas';
import { Caixa } from '../caixa';
import type { Anim, Mundo } from '../mundo';
import type { Enquadro } from '../palco';
import { ESCALA_NA_CAIXA, MULTA_NO_VIDRO, NA_CAIXA, SEQUESTRO as S, carregando, naBoca, rotaDaBolinhas, rotaDoRobo } from '../sequestro';
import { Cena, type Alvo } from './cena';

const PAR: Enquadro = { x: -0.19, y: 0.54, z: 0.15, meiaLargura: 0.7, meiaAltura: 0.62, elevacao: 0.12 }, LARGO: Enquadro = { x: 0.2, y: 0.84, z: -0.4, meiaLargura: 1.1, meiaAltura: 1, elevacao: 0.13 };
/** Câmera: a partir de cada instante, para onde olhar. */
const CORTES: [number, Enquadro][] = [
  [0, LARGO], [S.chega - 0.1, PAR], [S.vira + 0.1, { ...LARGO, x: 0.16, y: 1.0, meiaLargura: 1.02 }],
  [S.entra - 0.05, { x: -0.5, y: 0.92, z: 0, meiaLargura: 1.06, meiaAltura: 1.0, elevacao: 0.1 }], [S.morde - 0.3, { x: -0.56, y: 0.86, z: 0, meiaLargura: 0.96, meiaAltura: 0.9, elevacao: 0.09 }],
  [S.segue + 0.3, { x: -0.5, y: 0.86, z: 0, meiaLargura: 1.06, meiaAltura: 0.95, elevacao: 0.11 }], [S.fim, PAR],
  [S.acusa, { x: 0.12, y: 0.66, z: 0.26, meiaLargura: 0.6, meiaAltura: 0.66, elevacao: 0.09 }], [S.bronca + 0.4, { x: -0.04, y: 0.98, z: -0.1, meiaLargura: 1.12, meiaAltura: 1.0, elevacao: 0.11 }],
  [S.freia - 0.15, { x: -0.42, y: 0.98, z: -0.1, meiaLargura: 1.1, meiaAltura: 1.0, elevacao: 0.11 }], [S.sumiu, PAR],
];
const LADO = -1.35, CAMERA = -Math.PI / 2;

/** Gira pelo caminho mais curto. */
const virar = (de: number, para: number, k: number): number => { const d = para - de; return de + (d - Math.PI * 2 * Math.round(d / (Math.PI * 2))) * k; };

export class CenaCaixa extends Cena {
  readonly caixa = new Caixa();
  private corte = 0;
  private boca = new THREE.Vector3(); private olho = new THREE.Vector3(); private onde = new THREE.Vector3();
  private bolha = malha(new THREE.SphereGeometry(0.105, 24, 18), bolhaDeSono());
  private solta = { x: 0, y: 0, giro: 0, sai: -1, robo: { x: 0, z: 0, giro: 0 }, urso: new THREE.Vector3(), cai: 0, lado: 1 };
  private queda = 0;

  constructor(m: Mundo) { super(m); this.bolha.castShadow = this.bolha.visible = this.caixa.raiz.visible = false; this.caixa.raiz.position.set(NA_CAIXA.caixa[0], 0, NA_CAIXA.caixa[1]); this.caixa.raiz.rotation.y = -0.1; m.quintal.cena.add(this.caixa.raiz, this.bolha); }
  entrar(anim: Anim, trocou: boolean): void {
    const { urso: u, robo: r, bolinhas: b, quintal: q, palco } = this.m;
    this.caixa.raiz.visible = u.raiz.visible = r.raiz.visible = r.cenario.visible = true;
    b.raiz.visible = anim !== 'parado' && b.pronta; b.raiz.userData.giro = 0;
    u.escala = r.escala = ESCALA_NA_CAIXA;
    this.corte = 0; this.queda = 0; this.bolha.visible = false; this.caixa.porta = anim === 'caixa' ? 0 : 0.35;
    palco.enquadrar(anim === 'resgate' ? { x: this.solta.lado < 0 ? -0.3 : 0.28, y: 0.9, z: 0, meiaLargura: 1.25, meiaAltura: 1, elevacao: 0.13 } : anim === 'parado' ? { ...LARGO, x: 0.08, meiaLargura: 1.02 } : LARGO);
    q.focarSombra(-0.1, -0.4, 3.2);
    if (trocou || anim === 'caixa') { u.reiniciar(); r.reiniciar(); }
    if (anim !== 'resgate') { u.pendurar(null); if (trocou || anim === 'caixa') this.colocar(anim === 'caixa' ? 0 : S.olha + 0.3); }
  }
  override sair(): void {
    const { urso: u, robo: r, bolinhas: b } = this.m;
    u.pendurar(null); this.caixa.raiz.visible = this.bolha.visible = u.raiz.visible = r.raiz.visible = r.cenario.visible = b.raiz.visible = false;
  }
  duracao(anim: Anim): number { return anim === 'caixa' ? S.acaba : anim === 'resgate' ? 4.6 : 11.4; }

  private colocar(c: number): void {
    const { urso: u, robo: r } = this.m, k = rotaDoRobo(c);
    u.casa.x = NA_CAIXA.urso[0]; u.casa.z = NA_CAIXA.urso[1]; u.casa.giro = LADO;
    r.casa.x = k.x; r.casa.z = k.z; r.casa.giro = k.giro;
  }

  override tocar(a: Alvo): boolean {
    const { m } = this;
    if (a.quem === 'caixa') {
      this.caixa.sacudir(0.9); m.dizer('papelao');
      if (a.parte === 'porta') this.caixa.porta = this.caixa.porta > 0.5 ? 0.1 : 1;
      // tem mais gente morando ali
      if (Math.random() < 0.5) m.dizer(m.sortear(['ue', 'dica', 'risadinha', 'panico', 'ai'] as NomeSom[]), { abafado: true, vol: 0.8 }, 0.18);
      return true;
    }
    // tocar nela a tempo faz com que solte
    if (m.anim === 'caixa' && (a.quem === 'bolinhas' || a.quem === 'urso') && carregando(m.t)) { this.resgatar(); return true; }
    return false;
  }
  private resgatar(): void {
    const { m } = this, k = rotaDaBolinhas(m.t), s = this.solta;
    s.x = k.x; s.y = k.z; s.giro = Math.abs(k.giro) > 1 ? Math.PI : 0; s.robo = rotaDoRobo(m.t); s.urso.copy(m.urso.raiz.position); this.queda = 0;
    // cai ao lado do robô, com a cabeça para longe dos pés dele
    s.lado = s.urso.x < s.robo.x ? -1 : 1; s.cai = s.robo.x + 0.34 * s.lado;
    // foge para o lado que estiver mais perto
    s.sai = k.x > 0.3 ? 1 : -1;
    m.som?.calar(0.05);
    m.bolinhas.cutucar();
    m.escolher('caixa', 'resgate');
  }

  avancar(dt: number, t: number, anim: Anim): void {
    const { robo: r, urso: u, bolinhas: b, quintal: q, palco, sopros } = this.m, camera = palco.camera.position;
    if (anim === 'caixa') {
      const c = t % S.acaba;
      if (this.corte < CORTES.length && c >= CORTES[this.corte][0]) palco.enquadrar(CORTES[this.corte++][1], false);
      this.colocar(c);
      this.caixa.porta = trilha(c, S.porta, 0, S.porta + 0.12, 1, S.sai + 1.2, 1, S.sai + 1.5, 0.3);
      b.atualizar(dt, { anim: 'caixa', t, camera });
      b.raiz.updateMatrixWorld(true);
      if (naBoca(c)) {
        b.mordida.localToWorld(this.boca.set(0.05, -0.02, 0));
        const k = suave((c - S.morde) / 0.32) * (1 - suave((c - S.solta + 0.12) / 0.12));
        u.pendurar(this.boca, LADO + (CAMERA - LADO) * k, k, dt);
      } else u.pendurar(null);
      u.raiz.visible = c < S.some || c > S.passa1 ? !naBoca(c) || b.raiz.visible : false;
      // a bolha de sono ficou no ar, no lugar dele
      if (c >= S.segue + 0.12 && !this.bolha.visible && c < S.ploc) { this.bolha.visible = true; this.onde.copy(u.ventas); }
      if (this.bolha.visible) {
        const v = c - S.segue - 0.12, desce = suave(v / 1.8);
        this.bolha.position.set(THREE.MathUtils.lerp(this.onde.x, NA_CAIXA.urso[0] + 0.04, desce), THREE.MathUtils.lerp(this.onde.y, 0.53, desce) + 0.02 * Math.sin(c * 3.1), THREE.MathUtils.lerp(this.onde.z, NA_CAIXA.urso[1] + 0.12, desce));
        this.bolha.scale.setScalar((0.85 + 0.08 * Math.sin(c * 2.3)) * (1 + 0.12 * Math.sin(c * 9) * suave((c - S.ploc + 0.3) / 0.1)));
        if (c >= S.ploc) { this.bolha.visible = false; for (let i = 0; i < 2; i++) sopros.soltar('gota', this.bolha.position, new THREE.Vector3(i ? 0.6 : -0.6, 0.7, 0.4), 0.8); }
      }
      if (c >= S.vidro && c - dt < S.vidro) this.m.vidro.por('bilhete', ...MULTA_NO_VIDRO, 5, { motivo: 'olho', tamanho: 0.5, dura: 6.6 });
      b.mordida.localToWorld(this.olho.set(0, 0.3, 0));
      r.atualizar(dt, { anim: 'caixa', t, camera, outro: b.raiz.visible ? this.olho : null });
      u.atualizar(dt, { anim: 'caixa', t, camera });
    } else if (anim === 'resgate') {
      const s = this.solta, foge = Math.max(0, t - 0.75);
      b.raiz.position.set(s.x - 0.12 * suave(t / 0.3) * Math.cos(s.giro) + s.sai * 4.6 * suave(foge / 1.1) ** 1.5, 0, s.y);
      const alvo = s.sai > 0 ? 0 : Math.PI;
      b.raiz.userData.giro = s.giro + (alvo - s.giro) * suave((t - 0.66) / 0.22);
      b.raiz.visible = b.pronta && foge < 1.15;
      b.atualizar(dt, { anim: 'resgate', t, camera });
      // cai mole, e nem assim acorda
      const cai = Math.min(1, t / 0.34) ** 2;
      const reto = Math.min(1, t / 0.34);
      u.pendurar(null); u.casa.x = misturar(s.urso.x, s.cai, reto); u.casa.z = misturar(s.urso.z, 0.36, reto); u.casa.giro = CAMERA; this.queda = (s.urso.y * (1 - cai) + 1.1 * Math.abs(s.cai - s.urso.x) * reto * (1 - reto)) / u.escala;
      u.atualizar(dt, { anim: 'solto', t, camera, ajuste: (x) => { u.passeio.y = this.queda; if (s.lado < 0) x.p.tomboZ *= -1; } });
      r.casa.x = s.robo.x; r.casa.z = s.robo.z;
      r.casa.giro = virar(s.robo.giro, s.lado < 0 ? -2.3 : -0.84, suave((t - 0.1) / 0.16));
      r.atualizar(dt, { anim: 'festa', t, camera });
      if (t > 1.8 && t - dt <= 1.8) palco.enquadrar({ x: s.robo.x + 0.38 * s.lado, y: 0.62, z: 0.3, meiaLargura: 0.86, meiaAltura: 0.7, elevacao: 0.13 }, false);
    } else {
      // volta para o posto sem pular de lugar
      const k = dt ? aproximar(4, dt) : 1, a = { ...u.casa }, b = { ...r.casa };
      this.colocar(S.olha + 0.3);
      for (const [q, de] of [[u.casa, a], [r.casa, b]] as const) { q.x = misturar(de.x, q.x, k); q.z = misturar(de.z, q.z, k); q.giro = virar(de.giro, q.giro, k); }
      r.atualizar(dt, { anim: 'parado', t, vez: 1 + (this.m.vez % 2), camera });
      u.atualizar(dt, { anim: 'guarda', t, camera });
    }
    this.caixa.avancar(dt);
    q.animar(dt, t, false);
  }
}
