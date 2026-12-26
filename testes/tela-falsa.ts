// Os bonecos desenham texturas num canvas. Nos testes não há tela, então este objeto aceita qualquer comando e não faz nada.
const contexto: unknown = new Proxy({}, {
  get: (_, k) => (k === 'measureText' ? () => ({ width: 100 }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'canvas' ? { width: 1, height: 1 } : () => ({ addColorStop() {} })),
  set: () => true,
});
Object.assign(globalThis, { Path2D: class {}, document: { hidden: false, createElement: () => ({ width: 1, height: 1, getContext: () => contexto }) } });
