// Quarenta moradores ao mesmo tempo, cada um com a própria vida. Serve para medir o aparelho e para mexer com todo mundo de uma vez.
import * as THREE from 'three';
import type { Boneco } from '../../bonecos/boneco';
import { aberto, cruzar, encarar, levar } from '../../bonecos/palhaco/gestos';
import { DURACAO_PALHACO, Palhaco, type AnimPalhaco, type Contexto } from '../../bonecos/palhaco/modelo';
import { CARAS, fazerCara } from '../../bonecos/palhaco/rosto';
import { fazer } from '../../bonecos/boneco';
import { olhar as olharRobo } from '../../bonecos/robo/gestos';
import { DURACAO_ROBO, Robo, type AnimRobo, type CtxRobo } from '../../bonecos/robo/modelo';
import { CARAS_ROBO } from '../../bonecos/robo/rosto';
import { olhar as olharUrso, ronco } from '../../bonecos/urso/gestos';
import { DURACAO_URSO, Urso, type AnimUrso, type CtxUrso } from '../../bonecos/urso/modelo';
import { CARAS_URSO } from '../../bonecos/urso/rosto';
import { janela, limitar, misturar, pulso, sorteio, suave, trilha } from '../../nucleo/matematica';
import { planejarFala } from '../../som/fala';
import { receita, type NomeSom } from '../../som/receitas';
import { CORO as R, QUEDA, chegada } from '../coro';
import { Turma, type Matiz } from '../multidao';
import type { Anim } from '../mundo';
import type { Motivo } from '../paciencia';
import { Cena, type Alvo } from './cena';

export const QUANTOS = 40;
type Tipo = 'robo' | 'urso' | 'palhaco';
/** Altura de cada um em palmos, para acertar o dedo. */
const ALTO: Record<Tipo, number> = { robo: 2.25, urso: 2.05, palhaco: 2.75 };
const MATIZES: Record<Tipo, Matiz[]> = {
  robo: [[0, 1, 1], [2.35, 0.95, 0.9], [-2.0, 0.85, 1.05], [0.62, 1, 1.08], [-0.62, 0.95, 0.95], [1.5, 0.8, 0.9]],
  urso: [[0, 1, 1], [-0.62, 0.75, 1.25], [2.5, 0.55, 1.2], [0.1, 0.45, 1.6], [1.35, 0.5, 1.15], [0, 0.9, 0.62]],
  palhaco: [[0, 1, 1], [2.1, 1, 1], [-2.1, 1, 1.05], [1.05, 1, 1.05], [-1.05, 1, 1]],
};
const VIDA: Record<Tipo, readonly string[]> = {
  robo: ['parado', 'parado', 'festa', 'parado', 'reclamando'],
  urso: ['parado', 'parado', 'reclamando', 'parado'],
  palhaco: ['parado', 'guardado', 'surpresa', 'parado', 'reclamando', 'tonto'],
};
const CONVERSA: Record<Tipo, NomeSom[]> = { robo: ['bipOi', 'bipDuvida', 'bipContente', 'servo', 'bipMomento'], urso: ['ronco', 'urSonho', 'urHum', 'urTudoBem'], palhaco: ['risadinha', 'cantarola', 'hunf', 'ue', 'soluco'] };
const POUSO: Record<Tipo, NomeSom> = { robo: 'passoLata', urso: 'passoFofo', palhaco: 'boing' };
const TOQUE: Record<Tipo, [NomeSom, NomeSom[]]> = { robo: ['lata', ['bipSusto', 'bipDuvida', 'bipOi', 'bipDesculpa']], urso: ['fuic', ['urRisada', 'urHum', 'urUe', 'urAcordou']], palhaco: ['boing', ['opa', 'ai', 'risadinha', 'ue', 'risada']] };

interface Morador {
  tipo: Tipo; b: Robo | Urso | Palhaco; x: number; z: number; giro: number; vira: number; chega: number; caiu: boolean;
  ato: number; t: number; vez: number; tom: number;
  /** Tempo desde o começo do pulo. Negativo: ainda vai pular. */
  pulo: number; forca: number; soou: boolean;
  /** O pulo é da onda: vai com os braços para cima. */
  ola: boolean;
  /** Para onde olha quando um vizinho leva um cutucão, e há quanto tempo. */
  olha: number; vizinho: THREE.Vector3; atraso: number;
}

const UM = new THREE.Vector3(), tmp = new THREE.Vector3();

export class CenaMultidao extends Cena {
  private turmas: Partial<Record<Tipo, Turma>> = {};
  private gente: Morador[] = [];
  private vagas: { tipo: Tipo; x: number; z: number; giro: number; tom: number; matiz: Matiz }[] = [];
  private raiz = new THREE.Group();
  private deitada = false;
  private proxima = 2;
  private ondaT = 99;
  /** O urso que não percebeu que era para virar de costas. */
  private perdido: Morador | null = null;
  private meioZ = 2.6;

  /** Todo mundo já caiu no gramado. */
  get completa(): boolean { return this.gente.length === QUANTOS && this.gente.every((g) => g.caiu); }
  get quantos(): number { return this.gente.filter((g) => g.caiu).length; }

  private marcarVagas(): void {
    const deitada = this.m.palco.camera.aspect > 1.05, colunas = deitada ? 10 : 5, linhas = QUANTOS / colunas, R = sorteio(4), dx = deitada ? 0.95 : 0.9, dz = 0.94;
    this.deitada = deitada;
    this.meioZ = -0.55 + ((linhas - 1) * dz) / 2;
    // cada cor sai de um saco que só enche de novo quando esvazia: duas iguais nunca ficam lado a lado por azar
    const sacos: Record<Tipo, Matiz[]> = { robo: [], urso: [], palhaco: [] }, cor = (t: Tipo): Matiz => { const s = sacos[t]; if (!s.length) s.push(...MATIZES[t]); return s.splice(Math.floor(R() * s.length), 1)[0]; };
    this.vagas = Array.from({ length: QUANTOS }, (_, i) => {
      const l = Math.floor(i / colunas), c = i % colunas, tipo = (['robo', 'urso', 'palhaco'] as const)[(c + l * 2 + (l > 3 ? 1 : 0)) % 3];
      // quem está perto da câmera parece maior: as fileiras da frente ficam mais juntas para ninguém sair da tela
      return { tipo, x: ((c - (colunas - 1) / 2) * dx + (l % 2 ? 0.2 : -0.2) + (R() - 0.5) * 0.1) * misturar(1.06, 0.88, l / (linhas - 1)), z: -0.55 + l * dz + (R() - 0.5) * 0.12, giro: -Math.PI / 2 + (R() - 0.5) * 0.9, tom: Math.round((R() - 0.5) * 7), matiz: cor(tipo) };
    });
  }

  entrar(anim: Anim, trocou: boolean): void {
    const { quintal: q, palco } = this.m, deitada = palco.camera.aspect > 1.05;
    if (!this.vagas.length || (trocou && deitada !== this.deitada)) {
      this.marcarVagas();
      // o aparelho virou de lado: a fila muda de forma, os bonecos são os mesmos
      this.gente.forEach((g, i) => Object.assign(g, { x: this.vagas[i].x, z: this.vagas[i].z, giro: this.vagas[i].giro }));
    }
    for (const r of q.robos) r.visible = false;
    if (!this.raiz.parent) q.cena.add(this.raiz);
    this.raiz.visible = true;
    q.focarSombra(0, this.meioZ, this.deitada ? 5.6 : 5);
    this.enquadrar();
    if (trocou) this.gente.forEach((g, i) => { g.chega = chegada(i, QUANTOS); g.caiu = false; g.b.reiniciar(); });
    if (anim === 'coro') {
      // o distraído fica na fileira da frente, onde ninguém tapa a cena dele
      this.perdido = this.gente.filter((g) => g.tipo === 'urso').sort((a, b) => Math.abs(a.x) - a.z * 3 - Math.abs(b.x) + b.z * 3)[0] ?? null;
      this.gente.forEach((g) => { g.pulo = 99; g.atraso = 0.32 * Math.min(1, UM.set(g.x, 0, g.z).distanceTo(this.ultimo) / 5); });
    }
    if (anim === 'tonto') this.gente.forEach((g) => { g.atraso = (g.x + 3) * 0.05; });
  }
  override sair(): void { this.raiz.visible = false; }
  private enquadrar(): void {
    this.m.palco.enquadrar(this.deitada ? { x: 0, y: 0.35, z: this.meioZ, meiaLargura: 4.9, meiaAltura: 2.2, elevacao: 0.6 } : { x: 0, y: 0.45, z: this.meioZ, meiaLargura: 2.32, meiaAltura: 3.3, elevacao: 0.68 });
  }
  duracao(anim: Anim): number { return anim === 'coro' ? R.fim : anim === 'tonto' ? 5 : 1e9; }
  override voltas(anim: Anim): number { return anim === 'coro' || anim === 'tonto' ? 1 : Infinity; }
  override queixa(motivo: Motivo): Anim | null {
    if (!this.completa) return null;
    if (motivo === 'abandono') { this.onda(0, this.meioZ + 4, 0.7); return null; }
    return motivo === 'giro' ? 'tonto' : 'coro';
  }

  // ---------- montagem ----------
  /** Monta um de cada tipo antes da visita, para os materiais ficarem prontos e o primeiro a cair não travar a tela. */
  adiantar(): void {
    if (this.vagas.length) return;
    this.marcarVagas();
    for (let i = 0; i < 3; i++) this.montar();
    this.raiz.visible = false;
    this.m.quintal.cena.add(this.raiz);
  }
  /** Um boneco novo por vez: montar quarenta de uma vez travaria a tela. */
  private montar(): void {
    const i = this.gente.length, v = this.vagas[i], env = this.m.reflexo, tipo = v.tipo;
    const b = tipo === 'robo' ? new Robo(env, true) : tipo === 'urso' ? new Urso(env, true) : new Palhaco(env, true);
    b.escala = tipo === 'palhaco' ? 0.35 : 0.42;
    b.raiz.userData.quem = tipo;
    let t = this.turmas[tipo];
    if (!t) {
      const grandes = ['corpo', 'cabeca', 'barriga', 'caixa', 'tampa', 'pe', 'sapato', 'orelha', 'touca'];
      // lugar para todos: se o aparelho virar no meio da chegada, a divisão entre os tipos muda
      t = this.turmas[tipo] = new Turma(b.raiz, QUANTOS, (p) => grandes.includes(p));
      this.raiz.add(t.grupo);
    }
    t.entrar(b.raiz, v.matiz);
    if (tipo !== 'palhaco') (b as Boneco).soprar = (s, ponto, dir, forca) => { if (s !== 'poeira') this.m.sopros.soltar(s, ponto, dir, forca); };
    this.gente.push({ ...v, b, vira: 0, chega: chegada(i, QUANTOS), caiu: false, ato: (i * 5) % VIDA[tipo].length, t: ((i * 0.618) % 1) * 9, vez: i, pulo: 99, forca: 1, soou: true, ola: false, olha: 99, vizinho: new THREE.Vector3(), atraso: 0 });
  }

  // ---------- sons ----------
  private dizer(g: Morador, nome: NomeSom, vol = 1, quando = 0, tom = 0): void {
    if (this.m.quieto) return;
    const n = g.tom + tom, q = this.m.som?.tocar(nome, { vol, tom: n, quando }), { fala } = receita(nome);
    if (q && fala) g.b.falar(planejarFala(fala, q.variacao), quando, 2 ** (n / 12));
  }
  private conversar(dt: number): void {
    if ((this.proxima -= dt) > 0) return;
    this.proxima = 0.45 + Math.random() * 0.9;
    const g = this.gente[Math.floor(Math.random() * this.gente.length)];
    if (g?.caiu) this.dizer(g, CONVERSA[g.tipo][Math.floor(Math.random() * CONVERSA[g.tipo].length)], 0.42);
  }

  // ---------- toque ----------
  private ultimo = new THREE.Vector3();
  /** Qual boneco está embaixo do dedo: o da frente ganha. */
  override alvo(px: number, py: number): Alvo | null {
    let melhor: Morador | null = null, frente = -Infinity;
    for (const g of this.gente) {
      if (!g.caiu) continue;
      const [x0, y0] = this.m.naTela(UM.set(g.x, 0, g.z)), [x1, y1] = this.m.naTela(UM.set(g.x, ALTO[g.tipo] * g.b.escala, g.z)), alto = Math.max(8, y0 - y1), u = limitar((y0 - py) / alto, 0, 1);
      if (Math.abs(px - misturar(x0, x1, u)) < alto * 0.36 && py > y1 - 6 && py < y0 + 8 && y0 > frente) { frente = y0; melhor = g; }
    }
    if (!melhor) return null;
    return { quem: melhor.tipo, parte: 'corpo', ponto: new THREE.Vector3(melhor.x, 0.5, melhor.z), objeto: melhor.b.raiz };
  }
  override tocar(a: Alvo): boolean {
    if (a.parte === 'grama' && a.ponto) { this.m.quintal.soltarFolhas(a.ponto); this.onda(a.ponto.x, a.ponto.z, 1); return true; }
    const g = this.gente.find((x) => x.b.raiz === a.objeto);
    if (!g) return false;
    this.ultimo.set(g.x, 0, g.z);
    if (this.m.anim !== 'parado') return true;
    g.b.cutucar(g.tipo === 'urso' ? 'barriga' : 'corpo');
    this.pular(g, 0, 1.1);
    const [bate, falas] = TOQUE[g.tipo];
    this.dizer(g, bate, 1); this.dizer(g, falas[Math.floor(Math.random() * falas.length)], 1, 0.12);
    // os vizinhos olham para quem gritou
    for (const o of this.gente) if (o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 1.75) { o.olha = -0.12 - 0.12 * Math.random(); o.vizinho.set(g.x, 0.75, g.z); }
    return true;
  }
  private pular(g: Morador, atraso: number, forca: number, soa = false, ola = false): void { g.pulo = -atraso; g.forca = forca; g.soou = !soa; g.ola = ola; }
  /** Um tranco no chão que passa por todo mundo, do lugar tocado até o fim do gramado. */
  onda(x: number, z: number, forca = 1): void {
    if (this.ondaT < 0.7 || this.m.anim !== 'parado') return;
    this.ondaT = 0;
    const fila = this.gente.filter((g) => g.caiu).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    fila.forEach((g, i) => this.pular(g, Math.hypot(g.x - x, g.z - z) / 4.6, 1.75 * forca, i % 3 === 0, true));
    this.m.dizer('olaDeTodos', { vol: 0.9 * forca });
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number, t: number, anim: Anim): void {
    const { palco, quintal: q } = this.m, livre = anim === 'parado', faltava = !this.completa;
    this.ondaT += dt;
    if (livre && this.gente.length < QUANTOS && t > chegada(this.gente.length, QUANTOS) - QUEDA - 0.05) { this.montar(); const g = this.gente[this.gente.length - 1]; g.chega = Math.max(g.chega, t + QUEDA); }
    if (livre && this.completa) this.conversar(dt);
    if (anim === 'coro' && this.perdido) this.seguirPerdido(dt, t);
    for (const g of this.gente) this.mover(g, dt, t, anim);
    if (faltava) palco.zerarMedida();
    for (const k in this.turmas) this.turmas[k as Tipo]!.atualizar();
    palco.passo.x = palco.passo.z = 0;
    q.animar(dt, t, false);
  }
  private seguirPerdido(dt: number, t: number): void {
    const p = this.perdido!, perto = t > R.chega + 0.25 && t < R.corre + 0.55, antes = t - dt > R.chega + 0.25 && t - dt < R.corre + 0.55;
    if (perto && !antes) this.m.palco.enquadrar({ x: p.x + (p.x < 0 ? 0.12 : -0.12), y: 0.52, z: p.z, meiaLargura: 0.98, meiaAltura: 1.1, elevacao: 0.36 }, false);
    if (!perto && antes) this.m.palco.enquadrar({ ...this.m.palco.enquadroAtual, x: 0, y: 0.45, z: this.meioZ, ...(this.deitada ? { meiaLargura: 4.9, meiaAltura: 2.2, elevacao: 0.6 } : { meiaLargura: 2.32, meiaAltura: 3.3, elevacao: 0.68 }) }, false);
  }

  private mover(g: Morador, dt: number, t: number, anim: Anim): void {
    const { b, tipo } = g, camera = this.m.palco.camera.position, coro = anim === 'coro', tonto = anim === 'tonto', perdido = coro && g === this.perdido, u = coro ? t - g.atraso : 0;
    // chegada: cai do céu e amassa
    const falta = g.chega - t, caindo = !g.caiu && anim === 'parado';
    let y = 0;
    if (caindo) {
      if (falta <= 0) { g.caiu = true; this.pular(g, -0.3, 0); this.dizer(g, POUSO[tipo], 0.75); this.m.sopros.soltar('poeira', UM.set(g.x, 0.05, g.z), tmp.set(0, 0.4, 1), 0.7); g.b.cutucar('pe'); g.pulo = 0.28; }
      else y = falta > QUEDA ? 9 : 5.2 * (1 - (1 - falta / QUEDA) ** 2);
    }
    b.raiz.visible = !(caindo && falta > QUEDA);
    if (!b.raiz.visible) return;
    // pulo e pouso
    g.pulo += dt;
    const p = g.pulo, sobe = p > 0 && p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : 0, pousa = p >= 0.28 ? Math.exp(-(p - 0.28) * 9) * Math.cos((p - 0.28) * 24) : 0, prepara = p > -0.09 && p <= 0 ? 1 - Math.abs(p + 0.045) / 0.045 : 0;
    y += 0.34 * g.forca * sobe;
    if (!g.soou && p > 0.29) { g.soou = true; this.dizer(g, POUSO[tipo], 0.7, 0, limitar(Math.round(g.z), -3, 5)); }
    const amassa = 1 - 0.2 * Math.max(g.forca, 0.8) * pousa * (p < 1 ? 1 : 0) - 0.12 * prepara;
    // cada um segue a própria programação; na reclamação e na tontura, todos fazem a mesma coisa
    if (!coro && !tonto) { g.t += dt; const lista = VIDA[tipo], d = this.dura(tipo, lista[g.ato]); if (g.t >= d) { g.t -= d; g.ato = (g.ato + 1) % lista.length; g.vez++; if (lista[g.ato] === 'surpresa' && g.caiu) this.dizer(g, 'boing', 0.5); } }
    g.olha += dt;
    const ergue = g.ola ? janela(p, -0.05, 0.46, 0.1) : 0, olha = janela(g.olha, 0, 1.1, 0.14), costas = coro ? suave((t - R.costas - g.atraso * 0.5) / 0.42) * (1 - suave((t - R.fim + 0.45) / 0.4)) : 0;
    const vira = perdido ? suave((t - R.corre) / 0.32) * (1 - suave((t - R.fim + 0.45) / 0.4)) : costas, girou = Math.sin(limitar(vira, 0, 1) * Math.PI);
    const frente = coro ? misturar(g.giro, -Math.PI / 2 + 0.35 * limitar(-g.x / 3, -1, 1), suave(u / 0.25) * (1 - suave((t - R.fim + 0.5) / 0.4))) : g.giro;
    b.casa.x = g.x; b.casa.z = g.z; b.casa.giro = frente + Math.PI * vira;
    y += 0.09 * Math.abs(Math.sin(vira * Math.PI * 2)) * (girou > 0 ? 1 : 0);
    // a pisada: todos saem do chão e chegam juntos
    if (coro) y += 0.26 * Math.sin(Math.PI * limitar((t - R.bate + 0.24) / 0.24, 0, 1));
    if (tipo === 'robo') (b as Robo).atualizar(dt, { anim: (coro ? 'montagem' : tonto ? 'tonto' : VIDA.robo[g.ato]) as AnimRobo, t: coro ? t : tonto ? Math.max(0, t - g.atraso) : g.t, vez: g.vez, camera, outro: g.vizinho, ajuste: (x) => { if (coro) this.bravoRobo(x, t, u, vira); if (olha) { x.p.cabY = misturar(x.p.cabY, limitar(x.outroY, -1.1, 1.1), olha); fazer(x.p, CARAS_ROBO.susto, olha * 0.7); } if (ergue) { fazer(x.p, CARAS_ROBO.gentil, ergue); x.boca = 'riso'; for (const i of [0, 1]) Object.assign(x.m[i], { esp: 'corpo', x: misturar(x.m[i].x, 0.12, ergue), y: misturar(x.m[i].y, 1.12, ergue), z: misturar(x.m[i].z, (i ? -1 : 1) * 0.78, ergue), garra: 1 }); } x.p.amassa *= amassa; } });
    else if (tipo === 'urso') (b as Urso).atualizar(dt, { anim: (coro ? 'costura' : tonto ? 'tonto' : VIDA.urso[g.ato]) as AnimUrso, t: coro ? t : tonto ? Math.max(0, t - g.atraso) : g.t, vez: g.vez, camera, outro: g.vizinho, ajuste: (x) => { if (perdido) this.dormiuNoPonto(x, t); else if (coro) this.bravoUrso(x, t, u, vira); if (olha) { x.p.cabY = misturar(x.p.cabY, limitar(x.outroY, -1.1, 1.1), olha); fazer(x.p, CARAS_URSO.acordou, olha * 0.8); } if (ergue) { fazer(x.p, CARAS_URSO.manso, ergue); x.p.boca = Math.max(x.p.boca, 0.9 * ergue); for (const i of [0, 1]) Object.assign(x.m[i], { esp: 'corpo', x: misturar(x.m[i].x, 0.14, ergue), y: misturar(x.m[i].y, 1.02, ergue), z: misturar(x.m[i].z, (i ? -1 : 1) * 0.54, ergue), dobra: misturar(x.m[i].dobra, -0.6, ergue) }); } x.p.amassa *= amassa; } });
    else (b as Palhaco).atualizar(dt, { anim: (coro ? 'solto' : tonto ? 'tonto' : VIDA.palhaco[g.ato]) as AnimPalhaco, t: coro ? t : tonto ? Math.max(0, t - g.atraso) : g.t, camera, outro: g.vizinho, ajuste: (x) => { if (coro) this.bravoPalhaco(x, t, u, vira); if (olha) { x.p.cabY = misturar(x.p.cabY, limitar(x.outroY, -1.1, 1.1), olha); fazerCara(x.p, CARAS.susto, olha * 0.8); } if (ergue) { fazerCara(x.p, CARAS.feliz, ergue); for (const i of [0, 1]) x.m[i] = levar(x.m[i], aberto(i ? -1 : 1, 0.95, 0.62), ergue); } x.p.bAperta *= amassa; } });
    b.raiz.position.y += y;
  }
  private dura(tipo: Tipo, anim: string): number { return tipo === 'robo' ? DURACAO_ROBO[anim as AnimRobo] : tipo === 'urso' ? DURACAO_URSO[anim as AnimUrso] : DURACAO_PALHACO[anim as AnimPalhaco]; }

  // ---------- a reclamação ----------
  private forcas(t: number, u: number) {
    const k = suave(u / 0.16) * (1 - suave((t - R.fim + 0.5) / 0.4)), pisca = janela(t, R.pisca, R.pisca + 0.07, 0.04), respira = trilha(t, R.respira, 0, R.bate - 0.1, 1, R.bate, 0), v = t - R.bate, bate = v > 0 ? Math.exp(-v * 7) * Math.cos(v * 24) : 0;
    return { k, pisca, respira, bate, grita: janela(t, R.bate - 0.02, R.bate + 0.4, 0.05), pe: Math.max(0, trilha(t, R.respira + 0.1, 0, R.bate - 0.06, 1, R.bate, 0)) };
  }
  private bravoRobo(x: CtxRobo, t: number, u: number, vira: number): void {
    const { p, m } = x, f = this.forcas(t, u);
    olharRobo(x, f.k * (1 - vira), 0.85); p.cabP += 0.3 * vira; p.amassa *= 1 + 0.12 * f.respira - 0.2 * f.bate; fazer(p, CARAS_ROBO.bravo, f.k); x.boca = f.grita > 0.3 ? 'riso' : f.k > 0.3 ? 'brava' : 'sorriso';
    p.palpE *= 1 - f.pisca; p.palpD *= 1 - f.pisca; p.cy += 0.05 * f.respira - 0.05 * f.bate; p.p1y += 0.2 * f.pe; p.rola -= 0.09 * f.pe; p.tampa += 0.4 * Math.max(0, f.bate); p.frente += 0.12 * f.grita - 0.08 * f.respira; p.treme = 0.5 * f.grita;
    for (const i of [0, 1]) Object.assign(m[i], { x: misturar(m[i].x, 0.12, f.k), y: misturar(m[i].y, 0.22, f.k), z: (i ? -1 : 1) * misturar(0.6, 0.56, f.k), livre: 1 });
  }
  private bravoUrso(x: CtxUrso, t: number, u: number, vira: number): void {
    const { p, m } = x, f = this.forcas(t, u);
    olharUrso(x, f.k * (1 - vira), 0.8); p.cabP += 0.3 * vira; fazer(p, CARAS_URSO.bravo, f.k); p.boca = 0.8 * f.grita;
    p.palpE *= 1 - f.pisca; p.palpD *= 1 - f.pisca; p.barriga += 0.7 * f.respira; p.cy += 0.04 * f.respira; p.p1y += 0.17 * f.pe; p.rola -= 0.1 * f.pe; p.amassa *= 1 + 0.12 * f.respira - 0.24 * f.bate; p.frente += 0.12 * f.grita;
    for (const i of [0, 1]) Object.assign(m[i], { x: misturar(m[i].x, 0.16, f.k), y: misturar(m[i].y, 0.05, f.k), z: (i ? -1 : 1) * misturar(0.5, 0.42, f.k), dobra: misturar(m[i].dobra, 0.3, f.k) });
  }
  private bravoPalhaco(x: Contexto, t: number, u: number, vira: number): void {
    const { p, m } = x, f = this.forcas(t, u);
    encarar(x, f.k * (1 - vira)); p.cabP += 0.3 * vira; fazerCara(p, CARAS.bravo, f.k); p.boca = misturar(p.boca, 0.9, f.grita); if (f.pisca > 0.5) p.palpE = p.palpD = 0;
    cruzar(m, f.k); p.alt += 0.32 * f.respira - 0.45 * f.grita; p.s1y += 0.16 * f.pe; p.s1r += 0.2 * f.pe; p.freio = 0.5 * f.k; p.chY += 0.3 * Math.max(0, f.bate); p.bAperta *= 1 - 0.16 * f.bate;
  }
  /** Todos viraram as costas. Ele dormiu em pé e só percebe depois. */
  private dormiuNoPonto(x: CtxUrso, t: number): void {
    const { p, m, c } = x, dorme = 1 - suave((t - R.acorda) / 0.12), ve = t - R.percebe;
    fazer(p, CARAS_URSO.dormindo, dorme); p.rola += 0.13 * dorme * Math.sin(c * 1.4); p.cabT += 0.26 * dorme; p.cabP -= 0.24 * dorme;
    if (t > R.ronco && t < R.acorda) ronco(x, (t - R.ronco) / 1.9);
    if (t > R.acorda) {
      fazer(p, CARAS_URSO.acordou, 1); p.cabY = trilha(ve, -0.2, 0, -0.08, 1, 0.12, 1, 0.24, -1, 0.42, -1, 0.52, 0); p.cy += 0.12 * pulso(t, R.acorda + 0.06, 0.06);
      if (ve > 0.5) { olharUrso(x, 1); fazer(p, CARAS_URSO.disfarca); p.boca = 0; }
      for (const i of [0, 1]) Object.assign(m[i], { x: 0.3, y: 0.3 + 0.1 * Math.sin(c * 30 + i * 3) * (1 - suave(ve - 0.4)), z: (i ? -1 : 1) * 0.42 });
    }
  }
}
