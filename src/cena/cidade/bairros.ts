// A cidade inteira, colada: todas as caixas no lugar delas, com ruas entre elas. Só a caixa da tela é de verdade; as outras são retratos leves, refeitos quando algo muda.
import * as THREE from 'three';
import { tela } from '../../nucleo/desenho';
import { Cola, PAPEL, encaixe, grupo, malha, material } from '../../nucleo/pecas';
import { abriga, type Cidade } from '../../regras/cidade';
import { NO_MURO, TEXTO_DA_CAIXA } from '../../regras/conteudo';
import { caixaFechada, faltaParaAbrir, lugarDaCaixa } from '../../regras/mapa';
import { CAIXAS, type AreaId } from '../../regras/precos';
import { assar, deLonge, juntar } from './assar';
import { Plaquinha } from './casas';
import { guardar } from './construcao';
import { assentar, retrato } from './erguer';
import { Maquete, chaoDoPatio } from './maquete';
import { CAIXA, LOTES, noLote, type Ponto } from './planta';
import { Povo } from './povo';
import { Ruas } from './ruas';
import { doTerreno } from './terreno';

/** Quantas vezes a distância de um bairro a câmera pode recuar antes de a cidade virar mapa. */
export const LONGE = { meio: 1.5, longe: 2.35 } as const;
const sombraRedonda = (): THREE.MeshBasicMaterial => guardar('sombraRedonda', () => new THREE.MeshBasicMaterial({ map: tela(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(30,24,40,.5)'); g.addColorStop(0.6, 'rgba(30,24,40,.28)'); g.addColorStop(1, 'rgba(30,24,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, fog: false }));
/** O nome de um bairro, que só aparece de longe. */
function plaqueta(nome: string, papel: string, tinta: string): THREE.Sprite {
  const w = Math.max(190, Math.min(420, 52 + 31 * nome.length)), m = new THREE.SpriteMaterial({ map: tela(w, 84, (x) => { x.clearRect(0, 0, w, 84); x.beginPath(); x.roundRect?.(5, 5, w - 10, 74, 26); x.fillStyle = papel; x.fill(); x.lineWidth = 7; x.strokeStyle = '#3a2413'; x.stroke(); x.font = '400 48px "Lilita One","Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#3a2413'; x.strokeText(nome, w / 2, 45, w - 36); x.fillStyle = tinta; x.fillText(nome, w / 2, 45, w - 36); }, true), depthTest: false, depthWrite: false, fog: false, toneMapped: false, transparent: true });
  const s = new THREE.Sprite(m); s.userData.forma = w / 84; s.center.set(0.5, 0.5); s.renderOrder = 7; s.raycast = () => {}; return s;
}

export class Bairros {
  readonly grupo = grupo();
  readonly ruas: Ruas; readonly povo: Povo;
  private caixas = new Map<AreaId, { maquete: Maquete; casas: THREE.Mesh; chave: string; nome: THREE.Sprite; texto: string }>();
  private fechada: { area: AreaId; malha: THREE.Group; chave: string } | null = null;
  private sombras: THREE.InstancedMesh; private paradas: { x: number; z: number; r: number; area: AreaId }[] = [];
  private tela: AreaId = 'encomenda'; private devem: AreaId[] = []; private mostra = -1;
  constructor(private readonly env: THREE.Texture | null) {
    this.ruas = new Ruas(env); this.povo = new Povo(env);
    this.sombras = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sombraRedonda(), 260); this.sombras.count = 0; this.sombras.frustumCulled = false; this.sombras.raycast = () => {}; this.sombras.renderOrder = 1;
    this.grupo.add(this.ruas.grupo, chaoDoPatio(), this.povo.grupo, this.sombras);
  }
  maquete(a: AreaId): Maquete {
    let q = this.caixas.get(a); if (q) return q.maquete;
    const m = new Maquete(this.env, a), o = lugarDaCaixa(a), casas = new THREE.Mesh(new THREE.BufferGeometry(), deLonge), nome = plaqueta(NO_MURO[a], a === 'encomenda' ? '#fff4dd' : TEXTO_DA_CAIXA[a].papel, a === 'encomenda' ? '#e3202c' : TEXTO_DA_CAIXA[a].tinta === '#d7263d' ? '#d7263d' : '#ffffff');
    const g = grupo(o.x, 0, o.z); g.userData.area = a; casas.userData.parte = 'retrato'; nome.position.set(0, 0.2, CAIXA.z1 - 0.1); nome.visible = false; g.add(m.grupo, casas, nome); this.grupo.add(g);
    this.caixas.set(a, { maquete: m, casas, chave: '', nome, texto: NO_MURO[a] }); return m;
  }
  /** O nome da cidade no muro e no mapa. */
  batizar(nome: string): void { this.maquete('encomenda').batizar(nome); const q = this.caixas.get('encomenda')!, t = nome.toUpperCase() || NO_MURO.encomenda; if (q.texto === t) return; q.texto = t; const novo = plaqueta(t, '#fff4dd', '#e3202c'); novo.position.copy(q.nome.position); novo.visible = q.nome.visible; q.nome.parent!.add(novo); q.nome.parent!.remove(q.nome); q.nome.material.map?.dispose(); q.nome.material.dispose(); q.nome = novo; }

  /** Confere tudo o que existe. O que mudou é refeito um pouco por quadro; a caixa que acabou de sair da tela, na hora. */
  ajustar(c: Cidade | null, tela: AreaId, de?: ReadonlyMap<number, Ponto>): void {
    const saiu = this.tela !== tela ? this.tela : null; this.tela = tela; this.grupo.visible = true;
    const abertas = CAIXAS.filter((a) => a === 'encomenda' || c?.areas[a]), proxima = c ? caixaFechada(c) : null; this.ruas.ajustar(proxima ? [...abertas, proxima] : abertas);
    for (const a of abertas) this.maquete(a);
    this.devem = []; this.paradas = [];
    for (const [a, q] of this.caixas) {
      const existe = abertas.includes(a), l = c?.areas[a]; q.casas.parent!.visible = existe; q.casas.visible = a !== tela; if (!existe || !l) continue;
      const o = lugarDaCaixa(a); l.forEach((p, i) => { if (p) { const e = noLote(i, 'casa'); this.paradas.push({ x: o.x + e.x, z: o.z + e.z + 0.06, r: 1.5, area: a }); } });
      const chave = l.map((p, i) => (p ? `${p.tipo}${p.modelo}${p.nivel}${p.quebrado ? 'q' : ''}${abriga(p) ? `${p.comodos.cerca.nivel}${p.comodos.quintal.nivel}` : ''}` : `v${i}`)).join(); if (chave === q.chave) continue;
      if (a === saiu) this.fotografar(a, c!, chave); else this.devem.push(a);
    }
    this.cidade = c; this.povo.ajustar(c, tela, de); this.fechar(c, proxima);
  }
  private cidade: Cidade | null = null;
  private fotografar(a: AreaId, c: Cidade, chave?: string): void {
    const q = this.caixas.get(a)!, l = c.areas[a]; if (!l) return; const M: { g: THREE.BufferGeometry; em: THREE.Matrix4 }[] = [], O = new THREE.Object3D();
    l.forEach((p, i) => {
      const t = LOTES[i]; if (!p) { const e = noLote(i, 'placa'); O.position.set(e.x, t.y, e.z); O.rotation.set(0, -t.lado * 0.1, 0); O.scale.setScalar(1.25); O.updateMatrix(); M.push({ g: guardar('retrato|placa', () => assar(new Plaquinha(this.env).raiz, 0)), em: O.matrix.clone() }); return; }
      assentar(O, i); O.updateMatrix(); M.push({ g: retrato(p, i, this.env), em: O.matrix.clone() });
      const g = doTerreno(p, i); if (g) { O.position.set(t.x, t.y, t.z); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); M.push({ g: guardar(`retrato|${g.chave}`, () => assar(malha(g.geometria, material('#ffffff', 1, { vertexColors: true })), 0.045)), em: O.matrix.clone() }); }
    });
    q.casas.geometry.dispose(); q.casas.geometry = M.length ? juntar(M) : new THREE.BufferGeometry(); q.chave = chave ?? l.map((p, i) => (p ? `${p.tipo}${p.modelo}${p.nivel}${p.quebrado ? 'q' : ''}${abriga(p) ? `${p.comodos.cerca.nivel}${p.comodos.quintal.nivel}` : ''}` : `v${i}`)).join();
  }
  /** A próxima caixa, fechada com fita no lugar onde vai abrir, dizendo o que falta. */
  private fechar(c: Cidade | null, a: AreaId | null): void {
    const f = c && a ? faltaParaAbrir(c, a) : null, k = a && f ? `${a}|${f.join()}` : ''; if (k === (this.fechada?.chave ?? '')) return;
    if (this.fechada) this.grupo.remove(this.fechada.malha); this.fechada = null; if (!a || !f) return;
    const t = TEXTO_DA_CAIXA[a], o = lugarDaCaixa(a), w = CAIXA.x * 2, p = CAIXA.z1 - CAIXA.z0, h = 0.5, z = (CAIXA.z0 + CAIXA.z1) / 2, g = grupo(o.x, 0, o.z); g.userData.area = a;
    const caixa = malha(new Cola().por(new THREE.BoxGeometry(w, h, p), t.papel, [0, h / 2, z], PAPEL).por(new THREE.BoxGeometry(w + 0.03, 0.03, 0.05), '#8a6238', encaixe(0, h, z), PAPEL).geometria(), material('#ffffff', 0.95, { vertexColors: true }));
    const tampa = malha(new THREE.PlaneGeometry(w, p), material('#ffffff', 0.95, { map: tela(Math.round(w * 110), Math.round(p * 110), (x, W, H) => {
      x.fillStyle = t.papel; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, H / 2 - 3, W, 6); x.fillStyle = 'rgba(255,240,205,.55)'; x.fillRect(0, H / 2 - 42, W, 84); x.strokeStyle = 'rgba(120,90,50,.35)'; x.lineWidth = 2; x.strokeRect(-4, H / 2 - 42, W + 8, 84);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const linha = (s: string, y: number, c0: number, cor: string) => { x.font = `400 ${c0}px "Lilita One","Arial Black",sans-serif`; x.lineWidth = c0 * 0.16; x.strokeStyle = '#3a2413'; x.strokeText(s, W / 2, y, W * 0.86); x.fillStyle = cor; x.fillText(s, W / 2, y, W * 0.86); };
      linha(NO_MURO[a], H * 0.2, 78, '#ffffff'); linha(f[0], H * 0.67, 54, '#ffe07a'); linha(f[1], H * 0.8, 62, '#ffe07a');
    }, true) }), 0, h + 0.006, z); tampa.rotation.x = -Math.PI / 2; for (const m of [caixa, tampa]) { m.userData.parte = 'fechada'; m.castShadow = false; } g.add(caixa, tampa); this.grupo.add(g); this.fechada = { area: a, malha: g, chave: k };
  }
  /** Esconde a caixa fechada enquanto a de verdade cai no lugar dela. */
  get proxima(): AreaId | null { return this.fechada?.area ?? null; }

  /** `d`: quanto a câmera está mais longe do que no zoom de um bairro. `porPonto`: tamanho, na cidade, de um ponto da tela àquela distância. */
  avancar(dt: number, t: number, d: number, camera: THREE.Vector3, porPonto: (longe: number) => number, perto: (x: number, z: number) => boolean): void {
    // primeiro o que está mais perto da tela: um retrato ou um chão por quadro
    const o = lugarDaCaixa(this.tela), longe = (a: AreaId) => { const q = lugarDaCaixa(a); return Math.hypot(q.x - o.x, q.z - o.z); };
    const lisa = [...this.caixas].filter(([, q]) => !q.maquete.desenhada && q.casas.parent!.visible).map(([a]) => a).sort((a, b) => longe(a) - longe(b))[0];
    if (lisa) this.caixas.get(lisa)!.maquete.desenhar(); else if (this.devem.length && this.cidade) { this.devem.sort((a, b) => longe(a) - longe(b)); this.fotografar(this.devem.shift()!, this.cidade); }
    const vivo = d < LONGE.longe; this.povo.avancar(dt, t, vivo); if (vivo || this.mostra !== 2) this.ruas.avancar(dt, perto);
    this.mostra = vivo ? (d < LONGE.meio ? 0 : 1) : 2;
    for (const q of this.caixas.values()) { q.maquete.avancar(dt); const s = q.nome, quer = d > LONGE.meio * 1.3; s.visible = quer; if (!quer) continue; s.getWorldPosition(P); const k = porPonto(P.distanceTo(camera)), a = Math.min(30 * k, 5.2 / (s.userData.forma as number)); s.scale.set(a * (s.userData.forma as number), a, 1); }
    let n = 0; const por = (x: number, z: number, r: number, y: number) => { if (n < 260) this.sombras.setMatrixAt(n++, M4.makeScale(r, 1, r * 0.9).setPosition(x + 0.06, y, z + 0.03)); };
    for (const q of this.paradas) if (q.area !== this.tela) por(q.x, q.z, q.r, 0.056); for (const f of this.povo.gente.values()) por(f.x, f.z, 0.42 * f.tam, 0.06);
    this.sombras.count = n; this.sombras.visible = n > 0; this.sombras.instanceMatrix.needsUpdate = true;
  }
}
const P = new THREE.Vector3(), M4 = new THREE.Matrix4();
