// Junta quintal, bonecos, câmera e sons, e decide quem aparece em cada tela.
import * as THREE from 'three';
import { Bolinhas, DURACAO_BOLINHAS, PASSADA, type AnimBolinhas } from '../bonecos/bolinhas/modelo';
import type { MalhasBolinhas, Nivel } from '../bonecos/bolinhas/gerador';
import { DURACAO_PALHACO, Palhaco, type AnimPalhaco } from '../bonecos/palhaco/modelo';
import { TAU } from '../nucleo/matematica';
import { planejarFala } from '../som/fala';
import type { Motor } from '../som/motor';
import { partitura, type Evento } from '../som/partituras';
import { receita, type NomeSom } from '../som/receitas';
import { ENCONTRO as E, ESCALA_NO_ENCONTRO, LUGAR } from './encontro';
import { Palco, type Enquadro } from './palco';
import { Quintal, reflexo } from './quintal';

export type Tela = 'bolinhas' | 'palhaco' | 'juntos';
export type Anim = AnimBolinhas | AnimPalhaco;

const ENQUADRO_PALHACO: Partial<Record<Anim, Partial<Enquadro>>> = {
  andando: { x: -0.04, y: 0.42, meiaLargura: 0.64, elevacao: 0.24 },
  piada: { y: 0.56, meiaAltura: 0.66 },
  reclamando: { y: 0.52, meiaAltura: 0.62 },
};
/** Câmera do encontro: a partir de cada instante, para onde olhar. */
const CORTES: [number, Enquadro][] = [
  [0, { x: -0.32, y: 0.84, z: 0, meiaLargura: 1.42, meiaAltura: 1.15, elevacao: 0.14 }],
  [3.35, { x: 0.22, y: 0.7, z: 0, meiaLargura: 0.92, meiaAltura: 0.9, elevacao: 0.12 }],
  [E.bu, { x: 0.08, y: 1.06, z: 0, meiaLargura: 1.15, meiaAltura: 1.42, elevacao: 0.13 }],
  [E.latidos[0] - 0.3, { x: 0.08, y: 0.98, z: 0, meiaLargura: 1.27, meiaAltura: 1.2, elevacao: 0.14 }],
  [8.1, { x: -0.32, y: 0.84, z: 0, meiaLargura: 1.44, meiaAltura: 1, elevacao: 0.12 }],
  [E.aproxima, { x: 0.1, y: 0.8, z: 0, meiaLargura: 0.98, meiaAltura: 0.95, elevacao: 0.12 }],
  [E.solta + 0.12, { x: -0.22, y: 0.88, z: 0, meiaLargura: 1.12, meiaAltura: 1.05, elevacao: 0.13 }],
  [E.procura - 0.15, { x: LUGAR.caixa - 0.02, y: 0.72, z: 0, meiaLargura: 0.62, meiaAltura: 0.7, elevacao: 0.12 }],
];
/** Quanto tempo cada animação fica antes de voltar ao parado. A corrida é um ciclo curto e repete. */
const VOLTAS_DA_CORRIDA = 12;

export class Mundo {
  readonly palco: Palco;
  readonly quintal = new Quintal();
  readonly bolinhas: Bolinhas;
  readonly palhaco: Palhaco;
  tela: Tela = 'palhaco';
  anim: Anim = 'parado';
  t = 0;
  som: Motor | null = null;
  /** Bandinha ligada pelo jogador. As cenas cortam e devolvem. */
  comMusica = true;
  /** Na mesa de sons os bonecos atuam em silêncio, para não atrapalhar quem está ouvindo. */
  quieto = false;
  aoMudar: (tela: Tela, anim: Anim) => void = () => {};
  private roteiro: Evento[] = [];
  private volta = 0;
  private prox = 0;
  private corte = -1;
  private boca = new THREE.Vector3();
  private cabeca = new THREE.Vector3();

  constructor(caixa: HTMLElement, malhas?: MalhasBolinhas | null) {
    this.palco = new Palco(caixa);
    this.palhaco = new Palhaco(reflexo(this.palco.ren));
    this.bolinhas = new Bolinhas(malhas);
    this.quintal.cena.add(this.bolinhas.raiz, this.palhaco.raiz);
    // o iPhone às vezes descarta a cena em segundo plano; na volta, só o reflexo precisa ser refeito
    this.palco.ren.domElement.addEventListener('webglcontextrestored', () => {
      const novo = reflexo(this.palco.ren);
      this.palhaco.raiz.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.envMap) m.envMap = novo; });
    });
    this.escolher('palhaco', 'parado');
  }

  receberNivel(n: Nivel, m: MalhasBolinhas): void {
    this.bolinhas.receber(n, m);
    this.acertarDetalhe();
    if (n !== 0) return;
    // prepara os materiais dela agora, para a primeira troca de tela não engasgar
    const v = this.bolinhas.raiz.visible;
    this.bolinhas.raiz.visible = true;
    this.palco.ren.compile(this.quintal.cena, this.palco.camera);
    this.bolinhas.raiz.visible = v || this.tela === 'bolinhas' || this.anim === 'encontro';
  }

  escolher(tela: Tela, anim: Anim): void {
    const trocou = tela !== this.tela;
    this.tela = tela;
    this.anim = anim;
    this.t = 0;
    const { bolinhas: b, palhaco: p, quintal: q, palco } = this, alta = palco.camera.aspect < 1.15, roubo = tela === 'bolinhas' && anim === 'roubo', dupla = tela === 'juntos';
    b.raiz.visible = b.pronta && (tela === 'bolinhas' || (dupla && anim === 'encontro'));
    p.raiz.visible = tela !== 'bolinhas';
    p.prender(null);
    p.escala = dupla ? ESCALA_NO_ENCONTRO : 0.33;
    if (tela === 'bolinhas') {
      b.raiz.position.set(0, 0, 0);
      b.raiz.userData.giro = roubo ? 0 : -0.45;
      palco.enquadrar(roubo
        ? { x: -0.55, y: 0.75, z: 0, meiaLargura: alta ? 2.3 : 3.7, meiaAltura: 1.7, elevacao: 0.5 }
        : { x: 0, y: 0.92, z: 0, meiaLargura: 1.62, meiaAltura: 1.35, elevacao: 0.16 });
      q.focarSombra(0, 0, 6);
    } else if (dupla) {
      p.casa.x = LUGAR.caixa; p.casa.z = 0; p.casa.giro = -2.3;
      b.raiz.position.set(LUGAR.longe, 0, 0);
      b.raiz.userData.giro = 0;
      palco.enquadrar(anim === 'encontro' ? CORTES[0][1] : CORTES[CORTES.length - 1][1]);
      q.focarSombra(-0.4, 0, 3.4);
      if (anim === 'encontro' || trocou) p.reiniciar();
    } else {
      p.casa.x = p.casa.z = 0; p.casa.giro = -0.98;
      palco.enquadrar({ x: 0.03, y: 0.5, z: 0, meiaLargura: 0.5, meiaAltura: 0.6, elevacao: 0.17, ...ENQUADRO_PALHACO[anim] });
      q.focarSombra(0, 0, 1.7);
      if (trocou) p.reiniciar();
    }
    this.corte = 0;
    this.acertarDetalhe();
    q.robos.forEach((r, i) => (r.visible = tela === 'bolinhas' && (roubo || (anim !== 'correr' && i < 4))));
    palco.zerarMedida();
    this.abrirRoteiro(0);
    if (trocou) this.som?.calar(0.12);
    this.aoMudar(tela, anim);
  }

  /** 0 escolhe sozinho: malha completa de perto, leve quando a câmera se afasta. */
  detalhe: 'auto' | 'completa' | 'leve' = 'auto';
  acertarDetalhe(): void {
    const longe = this.tela === 'bolinhas' && this.anim === 'roubo';
    this.bolinhas.trocarNivel(this.detalhe === 'leve' || (this.detalhe === 'auto' && longe) ? 1 : 0);
  }

  duracao(): number {
    if (this.tela === 'bolinhas') return DURACAO_BOLINHAS[this.anim as AnimBolinhas];
    return this.anim === 'encontro' ? E.fim : DURACAO_PALHACO[this.anim as AnimPalhaco];
  }

  // ---------- sons ----------
  private abrirRoteiro(volta: number): void {
    this.volta = volta;
    this.prox = 0;
    this.roteiro = partitura(this.tela, this.anim, volta);
  }

  /** Toca o que cai entre agora e o próximo quadro, no instante exato. */
  private reger(dt: number): void {
    const som = this.som, c = this.t - this.volta * this.duracao(), adiante = Math.min(0.05, dt) + 0.004;
    while (this.prox < this.roteiro.length && this.roteiro[this.prox].t <= c + adiante) {
      const e = this.roteiro[this.prox++], falta = e.t - c;
      if (falta < -0.25) continue; // o jogo voltou do segundo plano: não despeja sons atrasados
      if (e.treme) this.palco.tremer(e.treme);
      if (!som || this.quieto) continue;
      if (e.cala) som.calar(0.05, e.cala);
      if (e.musica !== undefined) som.musica(e.musica && this.comMusica);
      if (e.som) this.dizer(e.som, e, Math.max(0, falta) + (e.depois ?? 0));
    }
  }

  /** Toca um som; se for fala do palhaço, a boca acompanha. */
  dizer(nome: NomeSom, { vol = 1, tom = 0, abafado = false }: Partial<Evento> = {}, quando = 0): void {
    const q = this.som?.tocar(nome, { vol, tom, abafado, quando }), fala = receita(nome).fala;
    if (q && fala && receita(nome).dono === 'Palhaço de mola' && this.palhaco.raiz.visible) this.palhaco.falar(planejarFala(fala, q.variacao), quando, 2 ** (tom / 12));
  }

  // ---------- quadro a quadro ----------
  avancar(dt: number): void {
    this.t += dt;
    const { bolinhas: b, palhaco: p, quintal: q, palco } = this, dur = this.duracao(), corrida = this.tela === 'bolinhas' && this.anim === 'correr';
    let volta = Math.floor(this.t / dur);
    if (volta !== this.volta) {
      if (this.anim !== 'parado' && volta >= (corrida ? VOLTAS_DA_CORRIDA : 1)) { this.escolher(this.tela, 'parado'); volta = 0; } else this.abrirRoteiro(volta);
    }
    const { t } = this;
    this.reger(dt);
    if (this.tela === 'juntos' && this.anim === 'encontro' && this.corte < CORTES.length && t >= CORTES[this.corte][0]) palco.enquadrar(CORTES[this.corte++][1], false);
    const segue = this.tela === 'palhaco' && this.anim === 'andando' ? 0.75 : 0;
    palco.passo.x = p.raiz.position.x * segue; palco.passo.z = p.raiz.position.z * segue * 0.6;
    palco.moverCamera(dt);
    q.ajustarNevoa(palco.distancia);
    const camera = palco.camera.position;
    if (this.tela === 'bolinhas') b.atualizar(dt, { anim: this.anim as AnimBolinhas, t, camera });
    if (this.tela === 'palhaco') p.atualizar(dt, { anim: this.anim as AnimPalhaco, t, camera });
    if (this.tela === 'juntos') {
      const cena = this.anim === 'encontro';
      if (cena) { b.atualizar(dt, { anim: 'encontro', t, camera }); b.raiz.updateMatrixWorld(true); b.mordida.localToWorld(this.boca.set(0.045, 0, 0)); b.mordida.localToWorld(this.cabeca.set(-0.45, 0.2, 0)); p.prender(t >= E.morde && t < E.solta ? this.boca : null); }
      p.atualizar(dt, { anim: cena ? 'encontro' : 'parado', t, camera, outro: cena ? this.cabeca : null });
    }
    const roubo = this.tela === 'bolinhas' && this.anim === 'roubo';
    q.vitima.visible = roubo && t < 2.25;
    q.animar(dt, t, roubo && t > 1.3);
  }

  desenhar(): void { this.palco.desenhar(this.quintal.cena); }
  /** Prepara os materiais sem travar a página, enquanto o letreiro cai. */
  async preparar(): Promise<void> { this.palco.moverCamera(0); await this.palco.ren.compileAsync(this.quintal.cena, this.palco.camera); }

  // ---------- toque ----------
  /** O que está embaixo do dedo. */
  tocarEm(px: number, py: number): { quem: 'bolinhas' | 'palhaco' | 'casa' | 'grama' | null; parte: string; ponto: THREE.Vector3 | null; objeto: THREE.Object3D | null } {
    const { palco, quintal } = this, r = palco.ren.domElement.getBoundingClientRect(), raio = new THREE.Raycaster();
    raio.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2), palco.camera);
    for (const a of raio.intersectObjects(quintal.cena.children, true)) {
      let o: THREE.Object3D | null = a.object, parte = '', visivel = true;
      for (let k: THREE.Object3D | null = o; k; k = k.parent) if (!k.visible) visivel = false;
      if (!visivel) continue;
      for (; o; o = o.parent) {
        if (!parte && o.userData.parte) parte = o.userData.parte;
        if (o === this.palhaco.raiz) {
          // o nariz é menor que um dedo: um toque pertinho também vale
          if (parte !== 'mao' && this.palhaco.pontaDoNariz(this.boca)) {
            const n = this.boca.project(palco.camera), dx = ((n.x + 1) / 2) * r.width + r.left - px, dy = ((1 - n.y) / 2) * r.height + r.top - py;
            if (Math.hypot(dx, dy) < 21) parte = 'nariz';
          }
          return { quem: 'palhaco', parte: parte || 'corpo', ponto: a.point, objeto: a.object };
        }
        if (o === this.bolinhas.raiz) return { quem: 'bolinhas', parte: parte || 'pelo', ponto: a.point, objeto: a.object };
      }
      if (parte === 'casa' || parte === 'grama') return { quem: parte, parte, ponto: a.point, objeto: a.object };
    }
    return { quem: null, parte: '', ponto: null, objeto: null };
  }

  private carinhos: number[] = [];
  private ultimaFala: NomeSom | '' = '';
  private sortear(l: NomeSom[]): NomeSom { const o = l.filter((x) => x !== this.ultimaFala); return (this.ultimaFala = o[Math.floor(Math.random() * o.length)]) as NomeSom; }

  /** Um toque curto: tudo responde com movimento e som. */
  cutucar(px: number, py: number): string {
    const { quem, parte, ponto, objeto } = this.tocarEm(px, py), { palhaco: p, bolinhas: b, quintal: q } = this;
    if (quem === 'palhaco') {
      if (p.escondido && parte !== 'sapato' && parte !== 'manivela') { p.cutucar('caixa'); this.dizer('tampaFecha', { vol: 0.4, tom: 4 }); this.dizer(this.sortear(['ue', 'dica', 'opa']), { vol: 0.9, abafado: true }, 0.12); return parte; }
      p.cutucar(parte);
      if (parte === 'nariz') { this.dizer('buzina'); if (Math.random() < 0.45) this.dizer(this.sortear(['ai', 'opa', 'ue']), {}, 0.24); }
      else if (parte === 'sapato') { this.dizer('sapato', { vol: 1.2 }); this.dizer('sapato', { vol: 1.1, tom: -4 }, 0.13); }
      else if (parte === 'caixa' || parte === 'tampa') { this.dizer('tampaFecha', { vol: 0.45, tom: 3 }); this.dizer('boing', { vol: 0.4, tom: 3 }, 0.03); }
      else if (parte === 'manivela') { for (let i = 0; i < 3; i++) this.dizer('catraca', { vol: 1.3 }, i * 0.07); this.dizer('caixinha', { tom: [0, 4, 7, 12][Math.floor(Math.random() * 4)] }, 0.05); }
      else if (parte === 'mao') { this.dizer('luva', { vol: 1.5 }); this.dizer('risadinha', {}, 0.08); }
      else { this.dizer('boing'); this.dizer(this.sortear(['risadinha', 'opa', 'ue', 'ai', 'risada', 'soluco']), {}, 0.1); }
    } else if (quem === 'bolinhas') {
      b.cutucar();
      this.dizer('aperto', { tom: parte === 'nariz' ? 4 : 0 });
      const agora = performance.now();
      this.carinhos = [...this.carinhos.filter((x) => agora - x < 2500), agora];
      // muito aperto seguido: ela responde
      if (this.carinhos.length >= 4 && this.tela === 'bolinhas' && this.anim === 'parado') { this.carinhos = []; this.escolher('bolinhas', 'latir'); }
    } else if (quem === 'casa' && ponto && objeto) {
      q.balancar(objeto, ponto);
      this.dizer('petiscoCai', { tom: -4 }); this.dizer('panico', { vol: 0.8 }, 0.12);
    } else if (quem === 'grama' && ponto) { q.soltarFolhas(ponto); this.dizer('chuteDeGrama', { vol: 0.7, tom: 2 }); }
    return quem ? parte : '';
  }
}
export const CICLO_DA_CORRIDA = TAU / PASSADA;
