// O posto de guarda de cada caixa: uma guarita de caixa de fósforos ao lado do portão e até dois soldados, que levam o serviço mais a sério do que ele merece.
// Na caixa da tela eles têm corpo inteiro e uma rotina: bocejam, trocam de turno errado e batem continência para um pato. Nas outras, são retratos parados.
import * as THREE from 'three';
import { fazerCorpo, mover } from '../../bonecos/fantoche';
import * as G from '../../bonecos/gesto';
import { Roupa, type Corpo } from '../../bonecos/roupas';
import { janela, limitar, misturar, suave } from '../../nucleo/matematica';
import { Cola, PANO, PAPEL, encaixe, grupo } from '../../nucleo/pecas';
import type { Cidade, Soldado } from '../../regras/cidade';
import { lugarDaCaixa } from '../../regras/mapa';
import type { AreaId } from '../../regras/precos';
import { daGuarda } from '../../regras/quartel';
import { NA_CIDADE } from '../gente';
import type { Mundo } from '../mundo';
import { Ensaio } from '../teatro/ensaio';
import { guardar, tintaDaCidade } from './construcao';
import { MADEIRA, canudo, estrela, tampa } from './retalhos';
import { CAIXA, POSTO_EM, SENTINELAS, type Ponto } from './planta';
import { FARDAS, sentinela } from './tropa';

const FRENTE = -Math.PI / 2, LOTA = 32, PALMO = 0.375;
/** Guarita estreita, listrada, com telhado de tampinha e uma cancela de canudo sempre aberta. */
function guarita(): THREE.BufferGeometry {
  const c = new Cola(), L = 0.3, A = 0.62, F = 0.17;
  for (const s of [1, -1]) { c.por(new THREE.BoxGeometry(0.018, A, F), '#fff4dd', [s * L / 2, A / 2, 0], PANO); for (let i = 0; i < 5; i++) c.por(new THREE.BoxGeometry(0.022, A / 11, F + 0.006), i % 2 ? '#2f62d9' : '#d7263d', [s * L / 2, A * (0.1 + i * 0.2), 0], PANO); }
  c.por(new THREE.BoxGeometry(L, A, 0.014), '#2b3a63', [0, A / 2, -F / 2], PANO).por(new THREE.BoxGeometry(L, 0.11, 0.02), '#ffc629', [0, A - 0.055, F / 2], PAPEL).por(estrela(0.045, 0.01), '#d7263d', [0, A - 0.055, F / 2 + 0.014], PANO).por(new THREE.BoxGeometry(L, 0.13, 0.02), '#d9a866', [0, 0.065, F / 2], MADEIRA);
  tampa(c, '#2f9a35', encaixe(0, A + 0.005, 0, 0, 0, 0, 1.9, 1.9, 1.35), '#2f9a35');
  canudo(c, [L / 2 + 0.05, 0, 0.02], [L / 2 + 0.05, 0.3, 0.02], 0.014, ['#1b2747', '#1b2747'], 2); canudo(c, [L / 2 + 0.05, 0.28, 0.02], [L / 2 + 0.13, 0.7, 0.02], 0.016, ['#e3202c', '#ffffff'], 7);
  return c.geometria();
}
interface Vivo { b: Corpo; roupa: Roupa; id: number }
/** As três cenas do posto, na ordem em que passam, e quanto duram. Entre elas, sentido. */
const ROTINA = [{ que: 'boceja', dura: 5 }, { que: 'turno', dura: 8 }, { que: 'pato', dura: 8 }] as const, DESCANSO = 7;
export class Postos {
  /** Na conta da cidade: as guaritas e os retratos. */
  readonly longe = grupo();
  /** Na conta da tela: os dois daqui. */
  readonly perto = grupo();
  private casas: THREE.InstancedMesh; private retratos: THREE.InstancedMesh[]; private vivos: Vivo[] = []; private e: Ensaio; private t = 0; private vez = 0; private salta = 9; private cai: { area: AreaId; t: number } | null = null; private areas: AreaId[] = [];
  constructor(private readonly m: Mundo) {
    const mat = tintaDaCidade(m.reflexo), im = (g: THREE.BufferGeometry, n: number) => { const a = new THREE.InstancedMesh(g, mat, n); a.castShadow = true; a.frustumCulled = false; a.count = 0; this.longe.add(a); return a; };
    this.casas = im(guardar('guarita', guarita), LOTA); this.casas.userData.parte = 'posto'; this.retratos = [0, 1].map((i) => { const a = im(guardar(`sentinela${i}`, () => sentinela(FARDAS[i])), LOTA); a.raycast = () => {}; return a; });
    this.e = new Ensaio(m.reflexo, { som: (n, vol, tom) => { m.dizer(n, { vol: vol * 0.4, tom }); }, voz: () => {}, sopro: () => {}, tremer: () => {}, luz: () => {} }, PALMO); this.e.comecar([]); this.perto.add(this.e.grupo);
  }
  ajustar(c: Cidade | null, tela: AreaId): void {
    this.areas = c ? c.postos.filter((a) => c.areas[a]) : []; this.por();
    this.retratos.forEach((r, i) => { let n = 0; for (const a of this.areas) { if (a === tela || !daGuarda(c!, a)[i]) continue; const o = lugarDaCaixa(a), p = SENTINELAS[i]; r.setMatrixAt(n++, M.makeScale(1.55, 1.55, 1.55).setPosition(o.x + p.x, CAIXA.chao, o.z + p.z)); } r.count = n; r.visible = n > 0; r.instanceMatrix.needsUpdate = true; });
    const l: Soldado[] = c && this.areas.includes(tela) ? daGuarda(c, tela).slice(0, 2) : [];
    l.forEach((s, i) => {
      const v = (this.vivos[i] ??= (() => { const b = fazerCorpo('soldado', this.m.reflexo, true); b.escala = NA_CIDADE.soldado * 0.86; b.raiz.userData.parte = 'sentinela'; this.perto.add(b.raiz); return { b, roupa: new Roupa(b, 'soldado'), id: 0 }; })());
      v.roupa.vestir(s); if (v.id !== s.id) { v.id = s.id; v.b.reiniciar(); } v.b.raiz.visible = true;
    });
    this.vivos.slice(l.length).forEach((v) => { v.id = 0; v.b.raiz.visible = false; });
  }
  /** O posto novo cai do céu, como tudo nesta cidade. */
  cair(area: AreaId): void { this.cai = { area, t: 0 }; }
  continencia(): void { this.salta = 0; }
  private por(): void {
    this.areas.forEach((a, i) => { const o = lugarDaCaixa(a), q = this.cai?.area === a ? this.cai.t : 9, y = q < 0.4 ? 3 * (1 - (q / 0.4) ** 2) : 0, k = q > 0.4 && q < 0.8 ? 1 - 0.22 * Math.sin(((q - 0.4) / 0.4) * Math.PI) : 1; this.casas.setMatrixAt(i, M.makeScale(0.92 * (2 - k), 0.92 * k, 0.92 * (2 - k)).setPosition(o.x + POSTO_EM.x, CAIXA.chao + y, o.z + POSTO_EM.z)); });
    this.casas.count = this.areas.length; this.casas.visible = this.casas.count > 0; this.casas.instanceMatrix.needsUpdate = true; this.casas.boundingSphere = null;
  }
  /** `fora`: a brincadeira com a Snow levou os dois. */
  avancar(dt: number, fora: boolean, calmo: boolean): void {
    if (this.cai) { const a = this.cai.t; this.cai.t += dt; this.por(); if (a < 0.4 && this.cai.t >= 0.4) { this.m.dizer('toco', { vol: 0.8 }); this.m.palco.tremer(0.3); } if (this.cai.t > 0.9) this.cai = null; }
    const { e } = this, l = this.vivos.filter((v) => v.id), n = l.length; e.abrirQuadro(dt); this.salta += dt;
    const ciclo = ROTINA[this.vez % ROTINA.length], passou = (q: number) => this.t >= q && this.t - dt < q; if (n && calmo) this.t += dt;
    if (this.t > DESCANSO + ciclo.dura) { this.t = 0; this.vez++; }
    const u = this.t - DESCANSO, que = u > 0 && calmo ? ciclo.que : null;
    l.forEach((v, i) => {
      v.b.raiz.visible = !fora; if (fora) return;
      const s = SENTINELAS[i], outro = SENTINELAS[1 - i]; let p: Ponto = s, giro = FRENTE, y = 0;
      // troca de turno: um vai até o outro lado, o outro também, e os dois voltam para onde estavam
      const troca = que === 'turno' ? (u < 2 ? suave(u / 2) * 0.46 : u < 4.4 ? 0.46 : misturar(0.46, 0, suave((u - 4.4) / 2))) : 0;
      if (troca > 0) { p = { x: misturar(s.x, outro.x, troca), z: s.z + (i ? 0.03 : -0.03) }; const anda = u < 2 || (u > 4.4 && u < 6.4); giro = (u < 4.4 ? 0 : Math.PI) + (i ? Math.PI : 0); y = anda ? 0.07 * Math.abs(Math.sin(u * 11)) : 0; }
      v.b.casa.x = p.x; v.b.casa.z = p.z; v.b.casa.giro = giro;
      mover(v.b, dt, { t: this.t + i * 1.7, camera: this.m.palco.camera.position, pose: (g) => {
        G.maos(g, 0.05, -0.95, 0.08); G.cara(g, 'normal'); const bate = (k: number) => G.mao(g, 0, 0.3, 0.95, -0.02, k); g.p.cabY = 0.25 * Math.sin(this.t * 0.7 + i * 2);
        if (this.salta < 1.1) { bate(janela(this.salta, 0, 1, 0.12)); G.cara(g, 'orgulho'); g.p.y = 0.1 * Math.sin(Math.PI * limitar(this.salta / 0.3, 0, 1)); return; }
        if (que === 'boceja') { const q = u - 1.5 * i, k = janela(q, 0.3, 2.3, 0.35); G.cara(g, 'sono', q > 0 ? 1 : 0); g.p.boca = 0.95 * k; g.p.larga = misturar(1, 0.8, k); g.p.cabP = 0.35 * k; g.p.palpE = g.p.palpD = misturar(0.35, 0.02, k); G.mao(g, 1, 0.35, 0.5, 0.05, janela(q, 0.7, 2, 0.25)); if (q > 2.4) { g.p.cabP = -0.3 * suave((q - 2.4) / 1); g.p.amassa = 0.95; } }
        else if (que === 'turno') { if (u > 2 && u < 4.4) { bate(janela(u, 2.1, 3.3, 0.15)); G.cara(g, u > 3.4 ? 'desconfiado' : 'orgulho'); if (u > 3.4) g.p.cabT = 0.25 * (i ? 1 : -1); } else if (u < 6.6) g.p.frente = 0.12; else G.cara(g, 'sonso'); }
        else if (que === 'pato') { bate(janela(u, 1.2, 6.6, 0.15)); G.cara(g, 'orgulho', janela(u, 1, 7, 0.2)); g.p.cabY = misturar(-0.9, 0.9, limitar((u - 0.6) / 6, 0, 1)); }
      } });
      v.b.raiz.position.y += CAIXA.chao + y;
    });
    if (n && !fora && que === 'pato') { const x = misturar(2.3, -2.1, limitar(u / 7.4, 0, 1)), q = Math.abs(Math.sin(u * 6)); e.poe('pato', x / PALMO, (0.02 + 0.03 * q) / PALMO, (CAIXA.z1 + 0.2) / PALMO, { giro: Math.PI, tam: 1, rz: 0.12 * Math.sin(u * 12) }); if (passou(DESCANSO + 1.6) || passou(DESCANSO + 4.6)) this.m.dizer('quac', { vol: 0.4 }); }
    if (n && !fora && que === 'turno' && passou(DESCANSO + 2)) this.m.dizer('toco', { vol: 0.35 });
    e.fecharQuadro();
  }
}
const M = new THREE.Matrix4();
