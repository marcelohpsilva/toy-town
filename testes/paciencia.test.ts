import { describe, expect, it } from 'vitest';
import { Paciencia } from '../src/cena/paciencia';

const comAzar = () => 0, comSorte = () => 0.99;
describe('paciência dos brinquedos', () => {
  it('estoura na sétima cutucada seguida, mesmo com sorte', () => {
    const p = new Paciencia(comSorte), r = Array.from({ length: 7 }, () => { p.passar(0.3, true); return p.tocou(); });
    expect(r).toEqual([null, null, null, null, null, null, 'toques']);
  });
  it('não liga para cutucadas espaçadas', () => {
    const p = new Paciencia(comAzar);
    for (let i = 0; i < 30; i++) { p.passar(1.2, true); expect(p.tocou()).toBeNull(); }
  });
  it('depois de reclamar, dá um tempo antes de reclamar de novo', () => {
    const p = new Paciencia(comAzar);
    const cutucar = () => { for (let i = 0; i < 5; i++) { p.passar(0.2, true); const m = p.tocou(); if (m) return m; } return null; };
    expect(cutucar()).toBe('toques');
    expect(cutucar()).toBeNull();
    p.passar(10, true);
    expect(cutucar()).toBe('toques');
  });
  it('fica tonta quem roda a câmera sem parar, não quem olha em volta', () => {
    const p = new Paciencia();
    for (let i = 0; i < 40; i++) { p.passar(0.5, true); expect(p.girou(0.05)).toBeNull(); }
    let m = null;
    for (let i = 0; i < 30 && !m; i++) { p.passar(0.1, true); m = p.girou(0.2); }
    expect(m).toBe('giro');
  });
  it('chama quem some, cada vez com mais calma, e só entre uma cena e outra', () => {
    const p = new Paciencia(), quando: number[] = [];
    for (let t = 0; t < 200; t++) if (p.passar(1, true)) quando.push(t);
    expect(quando[0]).toBeLessThan(30);
    expect(quando[1] - quando[0]).toBeGreaterThan(40);
    const q = new Paciencia();
    for (let t = 0; t < 200; t++) expect(q.passar(1, false)).toBeNull();
  });
  it('só cobra a volta de quem ficou fora mais de vinte segundos', () => {
    const p = new Paciencia();
    p.passar(10, true);
    expect(p.voltou(8)).toBeNull();
    expect(p.voltou(60)).toBe('volta');
  });
});
