// A câmera da cidade nunca prende: gestos ao acaso, dedos que somem no meio e números estragados.
import { describe, expect, it } from 'vitest';
import { CAMERA, Mapa } from '../src/cena/mapa';
import { sorteio } from '../src/nucleo/matematica';

const novo = (): Mapa => { const m = new Mapa(); m.por(m.comeco); return m; };
const bom = (m: Mapa): void => {
  const t = m.terreno, f = CAMERA.folga, c = CAMERA.cede + 1e-6;
  for (const v of [m.x, m.z, m.d, m.az, m.el]) expect(Number.isFinite(v)).toBe(true);
  expect(m.x).toBeGreaterThanOrEqual(t.x0 - f.x - c); expect(m.x).toBeLessThanOrEqual(t.x1 + f.x + c);
  expect(m.z).toBeGreaterThanOrEqual(t.z0 - f.z - c); expect(m.z).toBeLessThanOrEqual(t.z1 + f.z + c);
  expect(m.d).toBeGreaterThanOrEqual(m.dMin - 1e-6); expect(m.d).toBeLessThanOrEqual(m.dMax + 1e-6);
};
describe('câmera da cidade', () => {
  it('cinco minutos de gestos ao acaso: nunca sai do lugar permitido e sempre responde', () => {
    const R = sorteio(77), m = novo(); let agora = 0; const dedos = new Map<number, [number, number]>();
    m.terreno = { x0: -8.6, x1: 8.6, z0: -16, z1: 15 };
    for (let q = 0; q < 5 * 60 * 60; q++) {
      agora += 1000 / 60; const r = R();
      if (r < 0.04 && dedos.size < 3) { const id = -7 - Math.floor(R() * 9); const p: [number, number] = [R() * 390, R() * 844]; dedos.set(id, p); m.descer(id, ...p, agora); }
      else if (r < 0.07 && dedos.size) { const id = [...dedos.keys()][Math.floor(R() * dedos.size)]; dedos.delete(id); m.subir(id, agora, R() < 0.3); }
      // ligação no meio: o aparelho tira os dedos sem avisar
      else if (r < 0.072) { dedos.clear(); m.largar(); }
      else if (r < 0.075) m.centralizar();
      for (const [id, p] of dedos) { p[0] += (R() - 0.5) * 60; p[1] += (R() - 0.5) * 60; m.mover(id, ...p, agora); }
      m.avancar(1 / 60);
      if (q % 15 === 0) bom(m);
      // de tempos em tempos tudo solto: um dedo novo tem de mover a cidade na hora
      if (q % 1800 === 1799) {
        m.largar(); dedos.clear(); for (let i = 0; i < 120; i++) m.avancar(1 / 60);
        const t = m.terreno, f = CAMERA.folga; expect(m.x).toBeGreaterThan(t.x0 - f.x - 0.02); expect(m.x).toBeLessThan(t.x1 + f.x + 0.02);
        m.centralizar(); for (let i = 0; i < 40; i++) m.avancar(1 / 60);
        expect(Math.hypot(m.x - m.casa.x, m.z - m.casa.z)).toBeLessThan(1e-6); expect(m.girada || m.longe).toBe(false);
        const x = m.x; m.descer(1, 200, 400, agora); m.mover(1, 240, 400, agora += 16); m.mover(1, 280, 400, agora += 16); m.subir(1, agora); expect(Math.abs(m.x - x)).toBeGreaterThan(0.2); m.largar();
      }
    }
  });
  it('um dedo carrega o chão junto e nunca gira', () => {
    const m = novo(); m.descer(-3, 200, 400, 0); m.mover(-3, 200, 412, 16); const no = m.chaoEm(200, 412); m.mover(-3, 260, 470, 32); const agora = m.chaoEm(260, 470);
    expect(Math.hypot(no.x - agora.x, no.z - agora.z)).toBeLessThan(0.02); expect(m.az).toBe(0);
  });
  it('a pinça aproxima o ponto entre os dedos, e torcer gira em volta dele', () => {
    const m = novo(); m.descer(1, 120, 300, 0); m.descer(2, 220, 300, 5); const no = m.chaoEm(170, 300), d = m.d; m.mover(1, 100, 300, 20); m.mover(2, 240, 300, 20);
    const la = m.chaoEm(170, 300); expect(m.d).toBeLessThan(d); expect(Math.hypot(no.x - la.x, no.z - la.z)).toBeLessThan(0.08); expect(m.az).toBe(0);
    const q = m.chaoEm(170, 300); for (let i = 1; i <= 30; i++) { const a = i * 0.03; m.mover(1, 170 - 70 * Math.cos(a), 300 - 70 * Math.sin(a), 20 + i); m.mover(2, 170 + 70 * Math.cos(a), 300 + 70 * Math.sin(a), 20 + i); }
    const r = m.chaoEm(170, 300); expect(Math.abs(m.az)).toBeGreaterThan(0.5); expect(Math.hypot(q.x - r.x, q.z - r.z)).toBeLessThan(0.15); expect(m.girada).toBe(true);
  });
  it('de dois dedos para um não há salto', () => {
    const m = novo(); m.descer(1, 120, 300, 0); m.descer(2, 260, 500, 5); m.mover(1, 90, 280, 10); m.mover(2, 290, 520, 12); const v = m.vista;
    m.subir(1, 20); expect(m.vista).toEqual(v); m.mover(2, 291, 520, 30); expect(Math.hypot(m.x - v.x, m.z - v.z)).toBeLessThan(0.3);
  });
  it('tocar escolhe; arrastar mais de 8 pontos não', () => {
    const m = novo(); m.descer(1, 100, 100, 0); m.mover(1, 105, 104, 50); expect(m.subir(1, 120)).toBe(true);
    m.descer(1, 100, 100, 200); m.mover(1, 112, 100, 250); expect(m.subir(1, 300)).toBe(false);
    m.descer(1, 100, 100, 400); expect(m.subir(1, 450, true)).toBe(false);
  });
  it('uma cena pega a câmera emprestada e o jogador assume de onde ela parou', () => {
    const m = novo(); m.tomar({ x: 1, z: 1, d: 9, az: 0.3, el: 0.5, y: 0.5 }); expect(m.el).toBeCloseTo(0.5); for (let i = 0; i < 200; i++) m.avancar(1 / 60); expect(m.el).toBeCloseTo(m.inclinacao()); expect(m.x).toBeCloseTo(1);
  });
  it('vista guardada com número estragado volta para casa', () => { const m = novo(); m.por({ x: NaN, z: Infinity, d: NaN, az: NaN }); bom(m); expect(m.d).toBeCloseTo(m.dBairro); });
});
