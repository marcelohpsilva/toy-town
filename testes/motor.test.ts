import { beforeEach, describe, expect, it, vi } from 'vitest';

// Um tocador de mentira, só para contar o que seria tocado.
class No { gain = param(); frequency = param(); Q = param(); threshold = param(); knee = param(); ratio = param(); attack = param(); release = param(); playbackRate = param(); type = ''; buffer: { duration: number } | null = null; loop = false; onended: (() => void) | null = null; parou = Infinity; connect(n: unknown) { return n; } disconnect() {} start() {} stop(t: number) { this.parou = t; } }
const param = () => ({ value: 1, setTargetAtTime(v: number) { this.value = v; }, setValueAtTime(v: number) { this.value = v; }, linearRampToValueAtTime(v: number) { this.value = v; }, cancelScheduledValues() {} });
class Contexto {
  currentTime = 0; state = 'suspended'; destination = {}; fontes: No[] = [];
  createGain() { return new No(); } createDynamicsCompressor() { return new No(); } createBiquadFilter() { return new No(); }
  createBufferSource() { const n = new No(); this.fontes.push(n); return n; }
  createBuffer(_c: number, n: number, taxa: number) { return { duration: n / taxa, copyToChannel() {} }; }
  async resume() { this.state = 'running'; } async suspend() { this.state = 'suspended'; }
}
vi.stubGlobal('AudioContext', Contexto);
vi.stubGlobal('document', { hidden: false });
const { MAXIMO, Motor, ordemDeFabricacao } = await import('../src/som/motor');

let m: InstanceType<typeof Motor>;
beforeEach(async () => { m = new Motor(); for (const n of ['boing', 'sapato', 'musica'] as const) for (let v = 1; v <= 8; v++) m.guardar(n, v, new Float32Array(44100)); await m.ligar(); });

describe('tocador', () => {
  it('não toca nada antes do primeiro toque na tela', () => { const mudo = new Motor(); mudo.guardar('boing', 1, new Float32Array(10)); expect(mudo.tocar('boing')).toBeNull(); });
  it('nunca passa de oito sons ao mesmo tempo, contando a música', () => {
    m.musica(true);
    for (let i = 0; i < 30; i++) { m.tocar(i % 3 ? 'boing' : 'sapato'); expect(m.quantos).toBeLessThanOrEqual(MAXIMO); }
    expect(m.quantos).toBe(MAXIMO);
  });
  it('som de fundo não derruba som importante', () => {
    for (let i = 0; i < MAXIMO; i++) m.tocar('boing');
    expect(m.tocar('sapato')).toBeNull();
    expect(m.tocar('boing')).not.toBeNull();
  });
  it('não repete a mesma variação em seguida', () => { let antes = 0; for (let i = 0; i < 200; i++) { m.calar(0); const t = m.tocar('boing')!; expect(t.variacao).not.toBe(antes); antes = t.variacao; } });
  it('cala os sons mas deixa a música, e a música liga e desliga', () => {
    m.musica(true); m.tocar('boing'); m.calar();
    expect(m.quantos).toBe(1); expect(m.tocandoMusica).toBe(true);
    m.musica(false); expect(m.tocandoMusica).toBe(false);
  });
  it('fabrica todas as variações, uma de cada som primeiro', () => {
    const o = ordemDeFabricacao(), nomes = new Set(o.map(([n]) => n));
    expect(new Set(o.map((x) => x.join())).size).toBe(o.length);
    expect(new Set(o.slice(0, nomes.size).map(([n]) => n)).size).toBe(nomes.size);
  });
});
