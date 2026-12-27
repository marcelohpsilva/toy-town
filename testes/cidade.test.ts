import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Construcao } from '../src/cena/cidade/construcao';
import { LOTES, indice } from '../src/cena/cidade/planta';
import { marteladas, sucata, type Cidade, type Endereco } from '../src/regras/cidade';
import { HORA, QUEBRA, TORRE, type AreaId } from '../src/regras/precos';
import { montar } from './palco-falso';
import { loteNovo } from '../src/regras/obras';
import { caixaPronta, papelaoCheio, poe } from './ajuda';

/** Cidade pronta em cena, como quem abriu o jogo com ela. */
function abrir(c: Cidade) {
  const x = montar(); c.marcos.push('tutorial'); c.visto = x.hora.agora;
  x.partida.carregar({ ...x.partida.salvo, cidade: c }); x.cena.entrar('parado', true); x.roda(0.2);
  const dentro = x.cena as unknown as { obras: (Construcao | null)[]; placas: { raiz: THREE.Object3D }[]; tropa: { grupo: THREE.Object3D } };
  const bater = (o: Endereco) => { const objeto = new THREE.Object3D(); objeto.userData.lote = indice(o); x.cena.tocar({ quem: 'lugar', parte: 'casinha', ponto: null, objeto }); };
  return { ...x, c: x.partida.cidade!, dentro, bater };
}
const em = (area: AreaId, lote: number): Endereco => ({ area, lote });

describe('cidade de sucata em cena', () => {
  it('mostra só a caixa aberta: o que está de pé e uma placa em cada lote vago', () => {
    const c = papelaoCheio(); c.areas.sapato![2] = null; const { dentro, partida, roda } = abrir(c), ve = () => LOTES.map((_, i) => (dentro.obras[i] ? 'obra' : dentro.placas[i].raiz.visible ? 'placa' : 'nada'));
    expect(ve()).toEqual(Array(6).fill('obra')); expect(dentro.obras.map((v) => v!.tipo)).toEqual(partida.cidade!.areas.encomenda!.map((p) => p!.tipo));
    expect(partida.olhar('sapato')).toBe(true); roda(0.3); expect(ve()).toEqual(['obra', 'obra', 'placa', 'obra', 'obra', 'obra']); expect(dentro.obras[0]!.tipo).toBe('barraco');
  });
  it('quem mora em outra caixa sai de cena com ela, e volta igual', () => {
    const { cena, partida, roda } = abrir(papelaoCheio()), gente = () => cena.elenco.gente.filter((a) => a.papel === 'mora').map((a) => `${a.quem.id} ${a.vaga}`).sort(), antes = gente();
    partida.olhar('sapato'); roda(0.3); expect(gente()).toHaveLength(6); expect(gente().some((x) => antes.includes(x))).toBe(false); partida.olhar('encomenda'); roda(0.3); expect(gente()).toEqual(antes);
  });
  it('construir, melhorar e reformar trocam o modelo pelo que as regras dizem', () => {
    const c = caixaPronta(); c.areas.sapato = loteNovo(); c.aberta = 'sapato';
    const { partida, dentro, roda, sons } = abrir(c), o = em('sapato', 0), i = indice(o), qual = () => { const v = dentro.obras[i]; return v && `${v.tipo} ${v.nivel}`; };
    expect(partida.construir(o, 'barraco')).toBe(true); expect(qual()).toBeNull(); expect(dentro.placas[i].raiz.visible).toBe(false);
    roda(2.5); expect(qual()).toBe('barraco 1'); expect(sons).toContain('obraBarraco');
    expect(partida.melhorar(o)).toBe(true); roda(1); expect(qual()).toBe('barraco 2'); expect(sons).toContain('nivel');
    expect(partida.reformar(o, 'carretel')).toBe(true); roda(3); expect(qual()).toBe('casa 2'); expect(sons).toContain('reforma');
  });
  it('vender tira a casa de cena e deixa a placa', () => { const { partida, dentro, roda } = abrir(papelaoCheio()), i = 0; expect(partida.vender(em('encomenda', i))).not.toBeNull(); roda(4); expect(dentro.obras[i]).toBeNull(); expect(dentro.placas[i].raiz.visible).toBe(true); });
  it('abrir a segunda caixa leva a câmera até ela, com seis lotes vagos', () => {
    const { partida, dentro, roda, c } = abrir(caixaPronta()); expect(partida.abrirCaixa('sapato')).toBe(true); roda(5);
    expect(c.areas.sapato).toHaveLength(6); expect(c.aberta).toBe('sapato'); expect(dentro.placas.every((p) => p.raiz.visible)).toBe(true);
  });
  it('construção quebra em cena, avisa, e só as marteladas certas põem tudo no lugar', () => {
    const c = caixaPronta(), p = c.areas.encomenda![1]!; p.uso = QUEBRA.dura - 500; c.respiro = 0;
    const { roda, sons, recados, bater, c: cidade } = abrir(c), x = cidade.areas.encomenda![1]!;
    roda(2, true);
    expect(x.quebrado).toBe(true); expect(sons).toContain('quebrou'); expect(recados.at(-1)).toMatch(/3 marteladas/);
    const tinha = sucata(cidade);
    for (let n = 1; n < marteladas(x); n++) { bater(em('encomenda', 1)); roda(0.3); expect(x.quebrado).toBe(true); expect(sucata(cidade)).toBeGreaterThanOrEqual(tinha); }
    bater(em('encomenda', 1)); expect(x.quebrado).toBe(false); expect(sons.filter((s) => s === 'martelada')).toHaveLength(marteladas(x));
  });
  it('sem sucata para o conserto, martelar explica o que falta em vez de gastar o braço', () => {
    const c = caixaPronta(); c.areas.encomenda![1]!.quebrado = true; poe(c, 1);
    const { fichas, sons, bater, c: cidade } = abrir(c);
    bater(em('encomenda', 1));
    expect(sons).not.toContain('martelada'); expect(fichas.at(-1)).toEqual({ tipo: 'predio', onde: em('encomenda', 1) }); expect(cidade.areas.encomenda![1]!.quebrado).toBe(true);
  });
  it('a torre avista um monte escondido e um toque leva tudo', () => {
    const { cena, c, roda, sons } = abrir(caixaPronta());
    for (let i = 0; i < 12 && !c.quintal.montinhos.some((m) => m.oculto); i++) roda(TORRE.acada[0] / 10_000, true);
    const m = c.quintal.montinhos.find((x) => x.oculto)!; expect(m).toBeDefined(); expect(sons).toContain('avista');
    const tinha = Math.floor(sucata(c)); cena.tocar({ quem: 'lugar', parte: 'montinho', ponto: null, objeto: null, dado: m.id });
    expect(Math.floor(sucata(c)) - tinha).toBeGreaterThanOrEqual(TORRE.vale[0]); expect(c.quintal.montinhos.some((x) => x.id === m.id)).toBe(false);
  });
  it('cinco horas fora: cavou, rendeu, e a cidade reaparece igual às regras', () => {
    const { partida, c, dentro, hora, roda, m } = abrir(papelaoCheio());
    hora.agora += 5 * HORA; const p = partida.voltar()!; roda(0.3);
    expect(p.escavada).toBeGreaterThan(90); expect(p.aluguel).toBeGreaterThan(20);
    for (const i of LOTES.keys()) { const x = c.areas.encomenda![i], v = dentro.obras[i]; expect(v?.tipo ?? null).toBe(x?.tipo ?? null); if (x?.tipo === 'mineradora') expect(m.sucata.naPilha(`c${i}`)).toBeGreaterThan(0); }
  });
});
