// A cidade viva por alguns minutos: Snow de verdade, briga, passeio, carta e mecânico ao mesmo tempo, com as regras andando junto.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gerarSnow } from '../src/bonecos/snow/gerador';
import { Snow } from '../src/bonecos/snow/modelo';
import type { VisitaDaSnow } from '../src/cena/cidade/visita-da-snow';
import type { Rua } from '../src/cena/cidade/rua';
import { LOTES } from '../src/cena/cidade/planta';
import { moradias, type Cidade } from '../src/regras/cidade';
import { LISTA_DE_ARMAS } from '../src/regras/conteudo';
import type { Visita } from '../src/regras/snow';
import { predioNovo } from '../src/regras/obras';
import { criarBoneco } from '../src/regras/oficina';
import { alistar } from '../src/regras/quartel';
import { casa, papelaoCheio, rica } from './ajuda';
import { montar } from './palco-falso';

type Dentro = { rua: Rua; visita: VisitaDaSnow; obras: ({ raiz: THREE.Object3D } | null)[] };
function abrir(c: Cidade, snow = true) {
  const x = montar(); if (snow) (x.m as { snow: unknown }).snow = Object.defineProperty(new Snow(gerarSnow(1)), 'pronta', { value: true });
  c.marcos.push('tutorial'); c.prefeito = 'boneca'; c.visto = x.hora.agora; c.catada = 50; x.partida.carregar({ ...x.partida.salvo, cidade: c }); x.cena.entrar('parado', true); x.roda(0.2);
  return { ...x, c: x.partida.cidade!, dentro: x.cena as unknown as Dentro };
}
/** Seis brinquedos na caixa aberta, com desafeto do lado, e os outros três na caixa seguinte. O soldado fica no quartel. */
function osDez(aqui: 'primeiros' | 'outros' = 'primeiros'): Cidade {
  const c = rica(); c.prefeitura = 2; const A = ['robo', 'urso', 'palhaco', 'boneca', 'mecanico'] as const, B = ['articulado', 'carrinho', 'massinha', 'dinossauro'] as const, [um, dois] = aqui === 'primeiros' ? [A, B] : [B, A];
  um.forEach((t, i) => casa(c, 'encomenda', i, t, i % 2 ? 'casa' : 'barraco')); dois.forEach((t, i) => casa(c, 'sapato', i, t)); c.areas.encomenda![5] = predioNovo('quartel'); alistar(c, criarBoneco(c, 'soldado')); return c;
}

describe('a rua por alguns minutos', () => {
  it.each(['primeiros', 'outros'] as const)('os dez passeiam, brigam e fogem da Snow sem ninguém quebrar, sumir ou afundar: %s', (quais) => {
    const { cena, roda, c, dentro, partida, m, fichas } = abrir(osDez(quais)), P = new THREE.Vector3(), saiu = new Set<string>(), cenas = new Set<string>(), artes = new Set<string>(), visitas: number[] = []; let vinha = false;
    c.snow.espera = 0; const naCaixa = cena.elenco.gente.length; expect(naCaixa).toBe(quais === 'primeiros' ? 5 : 4);
    for (let s = 0; s < 480; s += 0.5) {
      roda(0.5, true); const aberta = fichas.at(-1); if (aberta) { if (aberta.tipo === 'carta') partida.ler(aberta.id); m.abrirFicha(null); } // quem joga lê, fecha a carta e segue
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
    // a Snow vem logo que a rua esvazia, e volta
    expect(visitas[0], `visitas: ${visitas}`).toBeLessThan(90); expect(visitas.length, `visitas: ${visitas}`).toBeGreaterThanOrEqual(2);
    expect(c.moradores).toHaveLength(9); expect(partida.cidade).toBe(c);
    expect(saiu.size, `passearam: ${[...saiu]}`).toBeGreaterThanOrEqual(naCaixa - 1);
    expect(cenas.size, `cenas: ${[...cenas]}`).toBeGreaterThanOrEqual(2);
    expect(['lixo', 'cerca', 'rola', 'late', 'rouba'].filter((x) => artes.has(x)).length, `artes: ${[...artes]}`).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it('as artes, os três roubos e os quatro tiros da Snow terminam, e todo mundo volta a ficar em pé no chão', () => {
    const { cena, roda, dentro, c, partida } = abrir(osDez()), base = { primeira: false, protegida: false, artes: [], alvo: null, tiros: [], aviso: null, correndo: false, maosVazias: [] }, onde = { area: 'encomenda', lote: 1 } as const, quem = c.areas.encomenda![1]!.morador, [s0, s1] = [c.tropa[0].id, c.tropa[1]?.id ?? c.tropa[0].id];
    const cenas: [string, Visita][] = [...(['lixo', 'cerca', 'rola', 'late'] as const).map((que): [string, Visita] => [que, { ...base, artes: [que === 'lixo' ? { que } : { que, onde }] }]), ...(['sucata', 'imposto', 'morador'] as const).map((que): [string, Visita] => [`leva ${que}`, { ...base, alvo: { que, onde: que === 'sucata' ? null : onde, quem: que === 'sucata' ? null : quem, portao: false } }]), ...LISTA_DE_ARMAS.flatMap((arma) => [false, true].map((errado): [string, Visita] => [`${arma} ${errado}`, { ...base, protegida: true, correndo: errado, tiros: [{ soldado: s0, arma, errado: false }, ...(s1 === s0 ? [] : [{ soldado: s1, arma, errado }])] }])), ['sem munição', { ...base, maosVazias: [s0], alvo: { que: 'imposto', onde, quem, portao: false } }]];
    for (const [nome, v] of cenas) {
      for (const m of c.moradores) m.levado = null; cena.elenco.sincronizar(c); roda(0.5);
      expect(dentro.visita.comecar(v), nome).toBe(true);
      let s = 0; while (dentro.visita.passando && s++ < 80) roda(0.5);
      expect(dentro.visita.passando, `${nome} não acabou`).toBe(false); roda(8); expect(partida.cidade).toBe(c);
      for (const x of cena.elenco.gente) { expect(x.boca, `${x.tipo} preso depois de ${nome}`).toBeFalsy(); x.b.raiz.updateMatrixWorld(true); expect(new THREE.Vector3(0, 1, 0).applyQuaternion(x.b.raiz.getWorldQuaternion(new THREE.Quaternion())).y, `${x.tipo} deitado depois de ${nome}`).toBeGreaterThan(0.98); }
    }
  }, 60_000);
  it('palhaço ao lado do urso: bóing, a carta vai para a rua e se abre sozinha', () => {
    const c = rica(); casa(c, 'encomenda', 0, 'urso', 'barraco'); casa(c, 'encomenda', 1, 'palhaco', 'barraco');
    const { roda, dentro, fichas, c: cidade } = abrir(c, false); let boing = false, s = 0;
    for (; s < 600 && !fichas.some((f) => f?.tipo === 'carta'); s++) { roda(0.5, true); boing ||= dentro.rua.encenando.some((x) => x.que === 'boing'); }
    expect(boing).toBe(true); expect(fichas.find((f) => f?.tipo === 'carta'), `depois de ${s / 2} s, cartas: ${cidade.cartas.length}`).toBeDefined();
    const k = cidade.cartas.find((x) => x.id === (fichas.find((f) => f?.tipo === 'carta') as { id: number }).id)!; expect(cidade.moradores.find((m) => m.id === k.de)!.tipo).toBe('urso');
  }, 60_000);
  it('todo morador da caixa tem casa de pé na tela, inclusive o terceiro robô', () => {
    const c = papelaoCheio(); moradias(c).slice(0, 3).forEach((x) => { const m = c.moradores.find((q) => q.id === x.predio.morador)!; m.tipo = 'robo'; });
    const { cena, dentro } = abrir(c, false);
    for (const a of cena.elenco.gente) { expect(a.papel).toBe('mora'); expect(dentro.obras[a.vaga], `${a.tipo} no lote ${a.vaga}`).toBeTruthy(); }
    expect(cena.elenco.gente.filter((a) => a.tipo === 'robo')).toHaveLength(3);
  });
});
