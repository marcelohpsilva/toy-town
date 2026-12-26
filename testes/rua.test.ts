// A cidade viva por alguns minutos: Snow de verdade, briga, passeio, carta e mecânico ao mesmo tempo, com as regras andando junto.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gerarSnow } from '../src/bonecos/snow/gerador';
import { Snow } from '../src/bonecos/snow/modelo';
import type { VisitaDaSnow } from '../src/cena/cidade/visita-da-snow';
import type { Rua } from '../src/cena/cidade/rua';
import { LOTES } from '../src/cena/cidade/planta';
import { moradias, type Cidade } from '../src/regras/cidade';
import { TIPOS } from '../src/regras/conteudo';
import type { Arte } from '../src/regras/snow';
import { casa, papelaoCheio, rica } from './ajuda';
import { montar } from './palco-falso';

type Dentro = { rua: Rua; visita: VisitaDaSnow; obras: ({ raiz: THREE.Object3D } | null)[] };
function abrir(c: Cidade, snow = true) {
  const x = montar(); if (snow) (x.m as { snow: unknown }).snow = Object.defineProperty(new Snow(gerarSnow(1)), 'pronta', { value: true });
  c.marcos.push('tutorial'); c.visto = x.hora.agora; c.catada = 50; x.partida.carregar({ ...x.partida.salvo, cidade: c }); x.cena.entrar('parado', true); x.roda(0.2);
  return { ...x, c: x.partida.cidade!, dentro: x.cena as unknown as Dentro };
}
/** Os dez brinquedos, um de cada, em lotes com desafeto do lado. */
function osDez(): Cidade {
  const c = rica(); c.prefeitura = 2; const l = ['robo', 'urso', 'palhaco', 'boneca', 'soldado', 'mecanico'] as const, r = ['articulado', 'carrinho', 'massinha', 'dinossauro'] as const;
  l.forEach((t, i) => casa(c, 'caixa', i, t, i % 2 ? 'casa' : 'barraco')); r.forEach((t, i) => casa(c, 'direita', i, t)); return c;
}

describe('a rua por alguns minutos', () => {
  it('os dez passeiam, brigam e fogem da Snow sem ninguém quebrar, sumir ou afundar', () => {
    const { cena, roda, c, dentro, partida, m, fichas } = abrir(osDez()), P = new THREE.Vector3(), saiu = new Set<string>(), cenas = new Set<string>(), artes = new Set<string>(), visitas: number[] = []; let vinha = false;
    expect(cena.elenco.gente.map((a) => a.tipo).sort()).toEqual([...TIPOS].sort());
    for (let s = 0; s < 420; s += 0.5) {
      roda(0.5, true); if (fichas.at(-1)) m.abrirFicha(null); // quem joga fecha a carta e segue
      if (dentro.visita.passando && !vinha) visitas.push(s); vinha = dentro.visita.passando;
      for (const a of cena.elenco.gente) {
        a.b.raiz.updateMatrixWorld(true); a.b.raiz.getWorldPosition(P);
        if (!P.toArray().every(Number.isFinite)) throw new Error(`${a.tipo} quebrou aos ${s} s`);
        if (P.y > -2 && P.y < -0.3) throw new Error(`${a.tipo} afundou aos ${s} s: ${P.y.toFixed(2)}`);
        if (a.papel === 'mora' && !a.atua && !a.boca && Math.hypot(a.x - LOTES[a.vaga].x, a.z - LOTES[a.vaga].z) > 0.9) saiu.add(a.tipo);
      }
      for (const x of dentro.rua.encenando) cenas.add(x.que);
      if (dentro.visita.passando) for (const r of dentro.visita.roteiro) artes.add(r);
    }
    // a Snow vem nos primeiros dois minutos, com folga para esperar a rua esvaziar, e volta a cada dois ou três
    expect(visitas[0], `visitas: ${visitas}`).toBeLessThan(150); expect(visitas.length, `visitas: ${visitas}`).toBeGreaterThanOrEqual(2);
    expect(c.moradores).toHaveLength(10); expect(partida.cidade).toBe(c);
    expect(saiu.size, `passearam: ${[...saiu]}`).toBeGreaterThanOrEqual(6);
    expect(cenas.size, `cenas: ${[...cenas]}`).toBeGreaterThanOrEqual(2);
    expect(['lixo', 'cerca', 'rola', 'late', 'leva'].filter((x) => artes.has(x)).length, `artes: ${[...artes]}`).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it('as cinco artes da Snow terminam, e todo mundo volta a ficar em pé no chão', () => {
    const { cena, roda, dentro, c } = abrir(osDez());
    for (const que of ['lixo', 'cerca', 'rola', 'late', 'leva'] as const) {
      const casas = moradias(c), a = casas[que.length % casas.length], onde = { area: a.area, lote: a.lote }, arte: Arte = que === 'lixo' ? { que } : que === 'leva' ? { que, onde, quem: a.predio.morador! } : { que, onde };
      expect(dentro.visita.comecar([arte]), que).toBe(true);
      let s = 0; while (dentro.visita.passando && s++ < 60) roda(0.5);
      expect(dentro.visita.passando, `${que} não acabou`).toBe(false); roda(12);
      for (const x of cena.elenco.gente) { expect(x.boca, `${x.tipo} preso depois de ${que}`).toBeFalsy(); x.b.raiz.updateMatrixWorld(true); expect(new THREE.Vector3(0, 1, 0).applyQuaternion(x.b.raiz.getWorldQuaternion(new THREE.Quaternion())).y, `${x.tipo} deitado depois de ${que}`).toBeGreaterThan(0.98); }
    }
  }, 60_000);
  it('palhaço ao lado do urso: bóing, a carta vai para a rua e se abre sozinha', () => {
    const c = rica(); casa(c, 'caixa', 0, 'urso', 'barraco'); casa(c, 'caixa', 1, 'palhaco', 'barraco');
    const { roda, dentro, fichas, c: cidade } = abrir(c, false); let boing = false, s = 0;
    for (; s < 600 && !fichas.some((f) => f?.tipo === 'carta'); s++) { roda(0.5, true); boing ||= dentro.rua.encenando.some((x) => x.que === 'boing'); }
    expect(boing).toBe(true); expect(fichas.find((f) => f?.tipo === 'carta'), `depois de ${s / 2} s, cartas: ${cidade.cartas.length}`).toBeDefined();
    const k = cidade.cartas.find((x) => x.id === (fichas.find((f) => f?.tipo === 'carta') as { id: number }).id)!; expect(cidade.moradores.find((m) => m.id === k.de)!.tipo).toBe('urso');
  }, 60_000);
  it('todo morador tem casa de pé na tela, inclusive o terceiro robô', () => {
    const c = papelaoCheio(); moradias(c).slice(0, 3).forEach((x) => { const m = c.moradores.find((q) => q.id === x.predio.morador)!; m.tipo = 'robo'; });
    const { cena, dentro } = abrir(c, false);
    for (const a of cena.elenco.gente) { expect(a.papel).toBe('mora'); expect(dentro.obras[a.vaga], `${a.tipo} no lote ${a.vaga}`).toBeTruthy(); }
    expect(cena.elenco.gente.filter((a) => a.tipo === 'robo')).toHaveLength(3);
  });
});
