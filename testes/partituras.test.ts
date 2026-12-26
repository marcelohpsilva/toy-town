import { describe, expect, it } from 'vitest';
import { DURACAO_BOLINHAS } from '../src/bonecos/bolinhas/modelo';
import { DURACAO_PALHACO } from '../src/bonecos/palhaco/animacoes';
import { DURACAO_ROBO } from '../src/bonecos/robo/tempos';
import { DURACAO_URSO } from '../src/bonecos/urso/tempos';
import { CORO } from '../src/cena/coro';
import { SEQUESTRO } from '../src/cena/sequestro';
import { TAXA } from '../src/som/dsp';
import { MAXIMO } from '../src/som/motor';
import { partitura } from '../src/som/partituras';
import { NOMES, fazer, receita, type NomeSom } from '../src/som/receitas';

const duracoes = new Map<string, number>();
const dura = (n: NomeSom) => { if (!duracoes.has(n)) duracoes.set(n, fazer(n, 1).length / TAXA); return duracoes.get(n)!; };
const cenas = [
  ...(['parado', 'correr', 'latir', 'coco', 'petisco', 'roubo', 'desfeita'] as const).map((a) => ['bolinhas', a, DURACAO_BOLINHAS[a]] as const),
  ...(['parado', 'andando', 'trabalhando', 'reclamando', 'piada', 'surpresa', 'bronca', 'placa', 'tonto'] as const).map((a) => ['palhaco', a, DURACAO_PALHACO[a]] as const),
  ...(['parado', 'andando', 'trabalhando', 'reclamando', 'piada', 'multa', 'chamando', 'tonto'] as const).map((a) => ['robo', a, DURACAO_ROBO[a]] as const),
  ...(['parado', 'andando', 'trabalhando', 'reclamando', 'piada', 'abraco', 'tonto'] as const).map((a) => ['urso', a, DURACAO_URSO[a]] as const),
  ['juntos', 'encontro', DURACAO_PALHACO.encontro] as const,
  ['caixa', 'caixa', SEQUESTRO.acaba] as const, ['caixa', 'resgate', 4.6] as const,
  ['multidao', 'coro', CORO.fim] as const, ['multidao', 'tonto', 5] as const,
];

describe('som de cada animação', () => {
  it.each(cenas)('%s, %s', (tela, anim, dur) => {
    for (const volta of [0, 1, 2]) {
      const sons = partitura(tela, anim, volta);
      expect(sons.length).toBeGreaterThan(0);
      for (const e of sons) { expect(e.t).toBeGreaterThanOrEqual(0); expect(e.t).toBeLessThanOrEqual(dur); if (e.som) expect(NOMES).toContain(e.som); }
      // os sons que não podem ser cortados cabem no limite de oito, contando a música
      const firmes = sons.filter((e) => e.som && !receita(e.som).baixo).map((e) => [e.t + (e.depois ?? 0), e.t + (e.depois ?? 0) + dura(e.som!)]);
      for (const [t] of firmes) expect(firmes.filter(([a, b]) => a <= t && b > t).length).toBeLessThanOrEqual(MAXIMO - 1);
    }
  });
});
