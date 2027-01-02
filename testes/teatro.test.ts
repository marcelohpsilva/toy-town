// Toda cena do jogo, do primeiro ao último quadro: som e voz que existem, corpo inteiro e ninguém fora do palco.
import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fazerCorpo, mover } from '../src/bonecos/fantoche';
import type { Corpo } from '../src/bonecos/roupas';
import { NA_CIDADE } from '../src/cena/gente';
import { Ensaio } from '../src/cena/teatro/ensaio';
import { ATUACOES, type CenaDeCasa } from '../src/cena/teatro/index';
import { AMIGOS, BATE_BOCA, BOING, CARETA, PIRRACAS, nuvem } from '../src/cena/teatro/rua';
import { CENAS_JUNTOS } from '../src/cena/teatro/juntos';
import { FURIA, calma } from '../src/cena/teatro/furia';
import { atuar, cenaDeQuintal } from '../src/cena/teatro/quintal';
import { FUNCOES } from '../src/regras/conteudo/pessoas';
import { PERSONAGENS, TIPOS, type Tipo } from '../src/regras/conteudo';
import { RECEITAS } from '../src/som/receitas';

const camera = new THREE.Vector3(0, 1.1, 3.3), corpos = new Map<string, Corpo>(), P = new THREE.Vector3();
const corpo = (t: Tipo, i: number): Corpo => { const k = t + i; if (!corpos.has(k)) { const b = fazerCorpo(t, null, true); b.escala = NA_CIDADE[t]; b.casa.giro = -Math.PI / 2; corpos.set(k, b); } return corpos.get(k)!; };
/** Passa a cena inteira a 15 quadros e devolve o primeiro problema. */
function passar(c: CenaDeCasa, tipos: Tipo[], lado: 1 | -1 = 1, passo = 1 / 15): string | null {
  let ruim: string | null = null; const falha = (x: string) => { ruim ??= `${x} em ${e.t.toFixed(1)} s`; };
  const e: Ensaio = new Ensaio(null, { som: (n) => { if (!(n in RECEITAS)) falha(`som ${n} não existe`); }, voz: () => {}, sopro: (_t, em) => { if (!em.toArray().every(Number.isFinite)) falha('sopro perdido'); }, tremer: () => {}, luz: () => {} }, 0.3);
  const bs = tipos.map(corpo); bs.forEach((b) => b.reiniciar()); e.comecar(tipos.map((tipo) => ({ tipo, escala: NA_CIDADE[tipo] }))); e.lado = lado;
  for (let n = 0; e.t + passo < c.dura && !ruim; n++) {
    e.abrirQuadro(passo);
    bs.forEach((b, i) => mover(b, passo, { t: e.t, camera, outro: bs[1 - i]?.raiz.position ?? null, pose: (g) => c.faz(e, g, i) }));
    e.fecharQuadro();
    if (n % 5) continue;
    for (const [i, b] of bs.entries()) { b.raiz.updateMatrixWorld(true); b.raiz.traverse((o: THREE.Object3D) => { if (!o.matrixWorld.elements.every(Number.isFinite)) falha(`${tipos[i]} quebrado`); }); b.raiz.getWorldPosition(P);
      // quem sai voando de cena se esconde bem debaixo do chão até voltar
      if (P.y > -2 && (Math.abs(P.x) > 2 || P.y < -0.9 || P.y > 2.5)) falha(`${tipos[i]} fora do palco (${P.toArray().map((v) => v.toFixed(1))})`);
    }
    e.grupo.updateMatrixWorld(true); e.grupo.traverse((o) => { if (o.visible && !o.matrixWorld.elements.every(Number.isFinite)) falha('coisa de cena quebrada'); });
  }
  return ruim;
}

describe('dentro de casa', () => {
  it.each(TIPOS)('%s: festa, dia normal, quebra-pau, greve e segredo', (t) => {
    const a = ATUACOES[t]; expect(a.normal.length).toBeGreaterThanOrEqual(2);
    for (const [nome, c] of [['festa', a.festa], ...a.normal.map((x, i) => [`normal ${i}`, x] as const), ['quebra', a.quebra], ['greve', a.greve], ['segredo', a.segredo]] as [string, CenaDeCasa][]) expect(passar(c, [t]), `${t} ${nome}`).toBeNull();
  });
});
describe('com carta aberta', () => {
  it.each(TIPOS)('%s perde a cabeça, e se acalma quando resolvem', (t) => { expect(passar(FURIA[t], [t])).toBeNull(); expect(passar(calma(t), [t])).toBeNull(); });
});
describe('a dois', () => {
  it.each(TIPOS)('%s faz tarefa e aperto de mão com qualquer um', (t) => { for (const [nome, c] of Object.entries(CENAS_JUNTOS)) for (const l of [1, -1] as const) expect(passar(c, [t, PERSONAGENS[t].desafeto], l, 1 / 10), `${t}: ${nome}`).toBeNull(); });
});
describe('na rua', () => {
  it('cada morador tem duas pirraças próprias: a do desafeto e a de quem ele só provoca', () => {
    for (const t of TIPOS) for (const contra of [PERSONAGENS[t].desafeto, PERSONAGENS[t].provoca]) if (contra) expect(PIRRACAS[t]?.[contra], `${t} contra ${contra}`).toBeDefined();
  });
  it.each(TIPOS)('%s apronta dos dois lados da rua', (t) => { for (const [em, c] of Object.entries(PIRRACAS[t]!)) for (const l of [1, -1] as const) expect(passar(c!, [t, em as Tipo], l), `${t} contra ${em}`).toBeNull(); });
  it('bóing, amigos, careta, bate-boca e a nuvem de briga', () => {
    expect(passar(BOING, ['palhaco', 'urso'])).toBeNull();
    for (const [a, b, c] of Object.values(AMIGOS)) for (const l of [1, -1] as const) expect(passar(c, [a, b], l), `${a} e ${b}`).toBeNull();
    for (const t of TIPOS) { const em = PERSONAGENS[t].desafeto; for (const c of [CARETA, BATE_BOCA, { dura: 11, faz: (e, g, i) => nuvem(e, g, i, e.t - 8) } as CenaDeCasa]) expect(passar(c, [t, em], 1, 1 / 10), `${t} e ${em}`).toBeNull(); }
  });
});
describe('no quintal, sem ninguém pedir', () => {
  const MORADORES = TIPOS.filter((t) => t !== 'soldado');
  it.each(MORADORES)('%s: planta, rega, canta, a mania dele e o expediente, nos três humores', (t) => {
    for (const q of ['planta', 'rega', 'canta', 'propria', 'servico'] as const) { const c = cenaDeQuintal(t, q); if (!c) { expect(q === 'servico' && !FUNCOES[t], `${t} sem ${q}`).toBe(true); continue; } expect(c.dura).toBeLessThan(25); for (const h of ['bravo', 'feliz', 'normal'] as const) expect(passar({ dura: c.dura, faz: (e, g) => atuar(e, g, c, h) }, [t], 1, 1 / 12), `${t} ${q} ${h}`).toBeNull(); }
  });
});
