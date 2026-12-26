import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Palco } from '../src/cena/palco';

/** Tela e documento de mentira, novos a cada prova: recebem os eventos de toque e nada desenham. */
const falso = vi.hoisted(() => ({ tela: new EventTarget(), documento: new EventTarget() as EventTarget & { hidden: boolean } }));
vi.mock('three', async (original) => ({ ...(await original<typeof import('three')>()), WebGLRenderer: class { shadowMap = {}; domElement = falso.tela; } }));

let palco: Palco, disse: string[], pega: boolean;
beforeEach(() => {
  falso.tela = Object.assign(new EventTarget(), { className: '', setAttribute() {}, setPointerCapture() {} });
  falso.documento = Object.assign(new EventTarget(), { hidden: false });
  Object.assign(globalThis, { devicePixelRatio: 3, document: falso.documento, ResizeObserver: class { observe() {} } });
  palco = new Palco({ clientWidth: 390, clientHeight: 844, prepend() {} } as unknown as HTMLElement);
  disse = []; pega = false;
  palco.aoPegar = () => pega;
  palco.aoTocar = (x, y) => disse.push(`tocou ${x},${y}`); palco.aoArrastar = (x, y) => disse.push(`arrastou ${x},${y}`); palco.aoSoltar = (x, y) => disse.push(`soltou ${x},${y}`);
});
const toque = (tipo: string, pointerId: number, x: number, y: number, isPrimary = true) => falso.tela.dispatchEvent(Object.assign(new Event(`pointer${tipo}`), { pointerId, clientX: x, clientY: y, isPrimary }));
const camera = () => { palco.moverCamera(9); return palco.camera.position.toArray().map((v) => v.toFixed(3)).join(); };

// o iPhone sorteia o primeiro número a cada abertura: metade das vezes ele é negativo
describe.each([['positivos', 7], ['zero', 0], ['negativos', -1_500_000_000], ['menos um', -1]])('dedos com números %s', (_, id) => {
  it('o que a cena pegou não fica preso, e o toque seguinte funciona', () => {
    pega = true;
    toque('down', id, 10, 10); toque('move', id, 60, 90); toque('up', id, 70, 95);
    toque('down', id + 9, 20, 20); toque('move', id + 9, 30, 40); toque('up', id + 9, 30, 40);
    expect(disse).toEqual(['arrastou 60,90', 'soltou 70,95', 'arrastou 30,40', 'soltou 30,40']);
    pega = false; toque('down', id + 20, 100, 200); toque('up', id + 20, 101, 200);
    expect(disse.at(-1)).toBe('tocou 101,200');
  });
  it('arrastar o que a cena pegou não mexe na câmera', () => {
    palco.enquadrar({ x: 0, y: 1, z: 0, meiaLargura: 1, meiaAltura: 1, elevacao: 0.2 }); const antes = camera(); pega = true;
    for (let i = 0; i < 3; i++) { toque('down', id + i, 10, 10); for (let k = 1; k < 9; k++) toque('move', id + i, 10 + 20 * k, 10 + 30 * k); toque('up', id + i, 170, 250); }
    expect(camera()).toBe(antes);
  });
});

describe('dedo que saiu sem avisar', () => {
  it('é esquecido no próximo toque', () => { toque('down', 5, 10, 10); toque('down', 6, 50, 60); toque('up', 6, 50, 60); expect(disse).toEqual(['tocou 50,60']); });
  it('o que a cena segurava é solto onde estava', () => { pega = true; toque('down', 5, 10, 10); toque('move', 5, 33, 44); pega = false; toque('down', 6, 50, 60); expect(disse).toEqual(['arrastou 33,44', 'soltou 33,44']); });
  it('também quando o aplicativo sai da frente ou o toque é cancelado sem dizer onde', () => {
    pega = true;
    toque('down', 5, 10, 10); falso.documento.hidden = true; falso.documento.dispatchEvent(new Event('visibilitychange')); falso.documento.hidden = false;
    toque('down', 6, 20, 20); toque('cancel', 6, 0, 0);
    expect(disse).toEqual(['soltou 10,10', 'soltou 20,20']);
  });
  it('dois dedos de verdade continuam aproximando a cena', () => {
    palco.enquadrar({ x: 0, y: 1, z: 0, meiaLargura: 1, meiaAltura: 1, elevacao: 0.2 }); palco.moverCamera(9); const longe = palco.distancia;
    toque('down', -9, 150, 300); toque('down', -8, 200, 300, false); toque('move', -8, 300, 300, false); palco.moverCamera(9);
    expect(palco.distancia).toBeLessThan(longe * 0.7); expect(disse).toEqual([]);
    toque('up', -9, 150, 300); toque('up', -8, 300, 300, false); expect(disse).toEqual([]);
  });
});
