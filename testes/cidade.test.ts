import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Construcao } from '../src/cena/cidade/construcao';
import { LOTES, indice } from '../src/cena/cidade/planta';
import { marteladas, type Cidade, type Endereco } from '../src/regras/cidade';
import { HORA, QUEBRA, TORRE, type AreaId } from '../src/regras/precos';
import { montar } from './palco-falso';
import { caixaPronta, papelaoCheio } from './ajuda';

/** Cidade pronta em cena, como quem abriu o jogo com ela. */
function abrir(c: Cidade) {
  const x = montar(); c.marcos.push('tutorial'); c.visto = x.hora.agora;
  x.partida.carregar({ ...x.partida.salvo, cidades: [c], emJogo: c.id }); x.cena.entrar('parado', true); x.roda(0.2);
  const dentro = x.cena as unknown as { obras: (Construcao | null)[]; placas: { raiz: THREE.Object3D }[]; tropa: { grupo: THREE.Object3D } };
  const bater = (o: Endereco) => { const objeto = new THREE.Object3D(); objeto.userData.lote = indice(o); x.cena.tocar({ quem: 'lugar', parte: 'casinha', ponto: null, objeto }); };
  return { ...x, c: x.partida.cidade!, dentro, bater };
}
const em = (area: AreaId, lote: number): Endereco => ({ area, lote });

describe('cidade de sucata em cena', () => {
  it('mostra o que está de pé e uma placa em cada lote vago de área aberta', () => {
    const c = caixaPronta(); c.areas.direita = [null, null, null, null];
    const { dentro } = abrir(c);
    LOTES.forEach((l, i) => { expect(!!dentro.obras[i]).toBe(l.area === 'caixa'); expect(dentro.placas[i].raiz.visible).toBe(l.area === 'direita'); });
  });
  it('construir, melhorar e reformar trocam o modelo pelo que as regras dizem', () => {
    const c = caixaPronta(); c.areas.direita = [null, null, null, null];
    const { partida, dentro, roda, sons } = abrir(c), i = indice(em('direita', 0)), qual = () => { const v = dentro.obras[i]; return v && `${v.tipo} ${v.nivel}`; };
    expect(partida.construir(em('direita', 0), 'barraco')).toBe(true); expect(qual()).toBeNull(); expect(dentro.placas[i].raiz.visible).toBe(false);
    roda(2.5); expect(qual()).toBe('barraco 1'); expect(sons).toContain('obraBarraco');
    expect(partida.melhorar(em('direita', 0))).toBe(true); roda(1); expect(qual()).toBe('barraco 2'); expect(sons).toContain('nivel');
    expect(partida.reformar(em('direita', 0), 'carretel')).toBe(true); roda(3); expect(qual()).toBe('casa 2'); expect(sons).toContain('reforma');
  });
  it('uma parede cai, quatro placas brotam, e quem já construiu antes de elas nascerem não ganha placa', () => {
    const { partida, dentro, roda, sons } = abrir(caixaPronta());
    expect(partida.abrirAba('esquerda')).toBe(true); partida.construir(em('esquerda', 1), 'barraco');
    roda(4);
    expect(sons).toContain('abaCai');
    expect([0, 1, 2, 3].map((k) => dentro.placas[indice(em('esquerda', k))].raiz.visible)).toEqual([true, false, true, true]);
    expect(dentro.obras[indice(em('esquerda', 1))]?.tipo).toBe('barraco');
  });
  it('o portão da varanda abre com os oito lotes', () => {
    const { partida, dentro, roda, sons } = abrir(papelaoCheio());
    expect(partida.subirPrefeitura()).toBe('varanda'); roda(5);
    expect(sons).toContain('portaoAbre'); expect(LOTES.filter((l, i) => l.area === 'varanda' && dentro.placas[i].raiz.visible)).toHaveLength(8);
  });
  it('construção quebra em cena, avisa, e só as marteladas certas põem tudo no lugar', () => {
    const c = caixaPronta(), p = c.areas.caixa![0]!; p.uso = QUEBRA.dura - 500; c.respiro = 0;
    const { roda, sons, recados, bater, c: cidade } = abrir(c), x = cidade.areas.caixa![0]!;
    roda(2, true);
    expect(x.quebrado).toBe(true); expect(sons).toContain('quebrou'); expect(recados.at(-1)).toMatch(/3 marteladas/);
    const tinha = cidade.sucata;
    for (let n = 1; n < marteladas(x); n++) { bater(em('caixa', 0)); roda(0.3); expect(x.quebrado).toBe(true); expect(cidade.sucata).toBeGreaterThanOrEqual(tinha); }
    bater(em('caixa', 0)); expect(x.quebrado).toBe(false); expect(sons.filter((s) => s === 'martelada')).toHaveLength(marteladas(x));
  });
  it('sem sucata para o conserto, martelar explica o que falta em vez de gastar o braço', () => {
    const c = caixaPronta(); c.areas.caixa![0]!.quebrado = true; poe(c, 1);
    const { fichas, sons, bater, c: cidade } = abrir(c);
    bater(em('caixa', 0));
    expect(sons).not.toContain('martelada'); expect(fichas.at(-1)).toEqual({ tipo: 'predio', onde: em('caixa', 0) }); expect(cidade.areas.caixa![0]!.quebrado).toBe(true);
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
    for (const [i, l] of LOTES.entries()) { const x = c.areas[l.area]?.[l.lote] ?? null, v = dentro.obras[i]; expect(v?.tipo ?? null).toBe(x?.tipo ?? null); if (x?.tipo === 'mineradora') expect(sucata(m).naPilha(`c${i}`)).toBeGreaterThan(0); }
  });
});
