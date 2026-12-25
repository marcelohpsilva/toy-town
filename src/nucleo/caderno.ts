// Guarda votos, preferências e medições no aparelho. Quando a página roda dentro do Claude, também guarda no banco dela.
export type Voto = 'engracado' | 'semgraca' | 'irritante';
export const VOTOS: Voto[] = ['engracado', 'semgraca', 'irritante'];
export interface Anotacao { voto: Voto; variacao: number; quando: string }
export interface Preferencias { efeitos: number; vozes: number; musica: number; mudo: boolean; mesmoNoSilencioso: boolean }

interface Foto { id: string; exists: boolean; data(): Record<string, unknown> | undefined }
interface Banco {
  doc(c: string): { set(d: object): Promise<unknown>; delete(): Promise<unknown> };
  collection(c: string): { get(): Promise<{ docs: Foto[]; metadata?: { fromCache?: boolean } }> };
}
type ComClaude = Window & { claude?: { use?: (n: string) => Promise<unknown> } };

const CHAVE = 'toy-town:1:';
const ler = <T,>(k: string, padrao: T): T => { try { const v = localStorage.getItem(CHAVE + k); return v ? (JSON.parse(v) as T) : padrao; } catch { return padrao; } };
const gravar = (k: string, v: unknown) => { try { localStorage.setItem(CHAVE + k, JSON.stringify(v)); } catch { /* sem espaço ou sem permissão: segue só na memória */ } };

export class Caderno {
  votos = ler<Record<string, Anotacao>>('votos', {});
  pref: Preferencias = { efeitos: 0.9, vozes: 0.9, musica: 0.8, mudo: false, mesmoNoSilencioso: false, ...ler<Partial<Preferencias>>('pref', {}) };
  private banco: Banco | null = null;
  private fila: Promise<unknown> = Promise.resolve();
  /** 'aparelho' quando só guarda aqui; 'nuvem' quando o Claude também consegue ler. */
  onde: 'aparelho' | 'nuvem' = 'aparelho';
  aoMudar: () => void = () => {};
  readonly sessao = Date.now().toString(36);

  async ligarBanco(): Promise<void> {
    try {
      const b = (await (window as ComClaude).claude?.use?.('db')) as Banco | null | undefined;
      if (!b) return;
      this.banco = b;
      this.onde = 'nuvem';
      const foto = await b.collection('votos').get();
      // o voto deste aparelho, se for mais novo, vale mais que o do banco
      for (const d of foto.docs) { const v = d.data() as unknown as Anotacao | undefined, meu = this.votos[d.id]; if (v && VOTOS.includes(v.voto) && (!meu || meu.quando < v.quando)) this.votos[d.id] = { voto: v.voto, variacao: Number(v.variacao) || 1, quando: String(v.quando) }; }
      const la = new Map(foto.docs.map((d) => [d.id, d.data() as unknown as Anotacao]));
      if (!foto.metadata?.fromCache) for (const k in this.votos) if ((la.get(k)?.quando ?? '') < this.votos[k].quando) this.mandar(`votos/${k}`, this.votos[k]);
    } catch { /* sem banco: os votos continuam no aparelho */ }
    this.aoMudar();
  }
  private mandar(caminho: string, dado: object | null): void {
    const b = this.banco;
    if (!b) return;
    this.fila = this.fila.then(() => (dado ? b.doc(caminho).set(dado) : b.doc(caminho).delete())).catch(() => {});
  }

  /** Tocar de novo no mesmo voto apaga. */
  votar(som: string, voto: Voto, variacao: number): void {
    if (this.votos[som]?.voto === voto) { delete this.votos[som]; this.mandar(`votos/${som}`, null); }
    else { this.votos[som] = { voto, variacao, quando: new Date().toISOString() }; this.mandar(`votos/${som}`, this.votos[som]); }
    this.votos = { ...this.votos };
    gravar('votos', this.votos);
    this.aoMudar();
  }
  preferir(p: Partial<Preferencias>): void { this.pref = { ...this.pref, ...p }; gravar('pref', this.pref); this.aoMudar(); }
  medir(dado: object): void { gravar('medicao', dado); this.mandar(`medicoes/${this.sessao}`, dado); }
}
