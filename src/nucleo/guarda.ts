// Guarda o progresso no aparelho e, quando o jogo roda dentro do Claude, também no banco da página.
// Duas regras: nunca gravar por cima do que não deu para ler, e sempre manter a cópia anterior.
import { lerSalvo, unir, type Salvo } from '../regras/salvo';

interface Registro { texto: string; quando: number; vez: number }
interface Foto { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
interface Banco { doc(c: string): { get(): Promise<Foto>; set(d: object): Promise<unknown> } }
type ComClaude = Window & { claude?: { use?: (n: string) => Promise<unknown> } };

const LOJA = 'salvo', SOCORRO = 'toy-town:1:socorro', NUVEM = 'partidas/atual', ANTES = 'antes-da-v5', ANTES_DA_RODADA_3 = 'antes-da-v4';
/** De quanto em quanto tempo a cópia anterior é renovada. */
const RODIZIO = 10 * 60_000;
const prazo = <T,>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<never>((_, nao) => setTimeout(() => nao(new Error('demorou')), ms))]);

export class Guarda {
  /** 'lendo' até saber o que já existia. 'do futuro': gravado por uma versão mais nova; nada é escrito. */
  situacao: 'lendo' | 'pronta' | 'do futuro' = 'lendo';
  /** Onde o progresso está ficando. 'memoria' some ao fechar, e a interface avisa. */
  onde: 'aparelho' | 'nuvem' | 'memoria' = 'memoria';
  /** O aparelho prometeu não apagar os dados sozinho. */
  firme: boolean | null = null;
  /** Alguma coisa gravada não pôde ser lida e ficou separada, intacta. */
  separou = false;
  guardadoEm = 0;
  /** Outra janela gravou depois desta: fica valendo o que ela gravou. */
  aoMudarFora: (s: Salvo) => void = () => {};
  private banco: IDBDatabase | null = null;
  private nuvem: Banco | null = null;
  private vez = 0;
  private rodizio = 0;
  private relogio: ReturnType<typeof setTimeout> | null = null;
  private espera: Salvo | null = null;
  private fila: Promise<unknown> = Promise.resolve();

  // ---------- ler ----------
  /** Devolve o progresso mais recente que der para ler, ou null se nunca houve nenhum. */
  async abrir(): Promise<Salvo | null> {
    const achados: { salvo: Salvo; quando: number }[] = [];
    const avaliar = async (r: { texto: string; quando: number } | null | undefined, separar: boolean): Promise<void> => {
      if (!r?.texto) return;
      const l = lerSalvo(r.texto);
      if (l.ok) { if (l.atualizado) await this.guardarAntiga(r); achados.push({ salvo: l.salvo, quando: r.quando }); return; }
      if (l.motivo === 'do futuro') { this.situacao = 'do futuro'; return; }
      if (separar) { this.separou = true; await this.por(`ilegivel-${r.quando}`, { ...r, vez: 0 }).catch(() => {}); }
    };
    try {
      this.banco = await abrirComCalma();
      const [atual, anterior] = await prazo(Promise.all([this.ler('atual'), this.ler('anterior')]), 9000);
      this.vez = atual?.vez ?? 0; this.onde = 'aparelho';
      await avaliar(atual, true);
      // a cópia anterior só vale quando a atual não serve
      if (!achados.length && !this.travada) await avaliar(anterior, false);
    } catch { this.banco = null; }
    // o que foi salvo às pressas, na hora de fechar
    try { const r = JSON.parse(localStorage.getItem(SOCORRO) ?? 'null') as Registro | null; await avaliar(r, false); if (!this.banco) { localStorage.setItem(SOCORRO + ':teste', '1'); localStorage.removeItem(SOCORRO + ':teste'); this.onde = 'aparelho'; } } catch { /* sem localStorage */ }
    if (this.travada) return null;
    this.situacao = 'pronta';
    const [novo, ...outros] = achados.sort((a, b) => b.quando - a.quando);
    for (const o of outros) { const sobra = unir(novo.salvo, o.salvo); if (sobra.length) await this.por(`sobra-${o.quando}`, { texto: JSON.stringify(o.salvo), quando: o.quando, vez: 0 }).catch(() => {}); }
    return novo?.salvo ?? null;
  }
  get travada(): boolean { return this.situacao === 'do futuro'; }
  /** Dentro do Claude, a página tem um banco só dela, que pode demorar. O jogo não espera: quando ele chega, devolve o que estava lá. */
  async abrirNuvem(): Promise<Salvo | null> {
    try {
      const b = (await prazo(Promise.resolve((window as ComClaude).claude?.use?.('db')), 90_000)) as Banco | null | undefined;
      if (!b) return null;
      const f = await prazo(b.doc(NUVEM).get(), 30_000), d = f.exists ? f.data() : undefined, l = d ? lerSalvo(d.texto) : null;
      // sem certeza do que está lá, não escreve por cima
      if ((!d && f.metadata?.fromCache) || (l && !l.ok) || this.travada) return null;
      if (l?.ok && l.atualizado && d) await this.guardarAntiga({ texto: String(d.texto), quando: Number(d.quando) || 0 });
      this.nuvem = b; this.onde = 'nuvem';
      return l?.ok ? l.salvo : null;
    } catch { return null; }
  }
  /** Antes de uma mudança de formato, o texto original fica guardado à parte, sem ninguém mexer nele. Vale o primeiro: é o que existia antes de qualquer mudança. */
  private async guardarAntiga(r: { texto: string; quando: number }): Promise<void> {
    if (await this.acharAntiga(ANTES)) return;
    try { if (this.banco) await this.por(ANTES, { ...r, vez: 0 }); else localStorage.setItem(`${SOCORRO}:${ANTES}`, r.texto); } catch { /* sem espaço: a cidade nova é gravada do mesmo jeito, e a anterior continua no rodízio */ }
  }
  /** As cidades como estavam antes da última mudança de formato, para baixar. */
  async antiga(): Promise<string | null> { return (await this.acharAntiga(ANTES)) ?? this.acharAntiga(ANTES_DA_RODADA_3); }
  private async acharAntiga(qual: string): Promise<string | null> {
    try { return (this.banco ? (await this.ler(qual))?.texto : null) ?? localStorage.getItem(`${SOCORRO}:${qual}`); } catch { return null; }
  }
  private ler(chave: string): Promise<Registro | undefined> {
    return new Promise((ok, nao) => { const r = this.banco!.transaction(LOJA).objectStore(LOJA).get(chave) as IDBRequest<Registro | undefined>; r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error); });
  }
  private por(chave: string, valor: Registro): Promise<void> {
    return new Promise((ok, nao) => { if (!this.banco) { ok(); return; } const t = this.banco.transaction(LOJA, 'readwrite'); t.objectStore(LOJA).put(valor, chave); t.oncomplete = () => ok(); t.onerror = t.onabort = () => nao(t.error); });
  }

  // ---------- gravar ----------
  /** Junta mudanças próximas numa gravação só. */
  gravar(s: Salvo): void {
    this.espera = s;
    this.relogio ??= setTimeout(() => this.gravarJa(), 700);
  }
  /** Grava o que estiver esperando. `correndo`: a página está fechando e só dá tempo do que é imediato. */
  gravarJa(correndo = false): void {
    if (this.relogio) clearTimeout(this.relogio);
    this.relogio = null;
    const s = this.espera;
    if (!s || this.situacao !== 'pronta') return;
    this.espera = null;
    const quando = (s.quando = Math.max(Date.now(), s.quando + 1)), texto = JSON.stringify(s);
    if (correndo || !this.banco) try { localStorage.setItem(SOCORRO, JSON.stringify({ texto, quando, vez: 0 } satisfies Registro)); } catch { /* sem espaço: a gravação normal resolve */ }
    this.fila = this.fila.then(() => this.escrever(texto, quando)).then(() => { this.guardadoEm = quando; }, () => {});
    // o banco da página recebe tudo menos as fotos
    if (this.nuvem) { const leve = JSON.stringify({ ...s, cidade: s.cidade && { ...s.cidade, foto: '' }, copias: s.copias.map((k) => k && { ...k, cidade: { ...k.cidade, foto: '' } }), anterior: s.anterior && { ...s.anterior, cidade: { ...s.anterior.cidade, foto: '' } } }), n = this.nuvem; this.fila = this.fila.then(() => n.doc(NUVEM).set({ texto: leve, quando })).catch(() => {}); }
  }
  private escrever(texto: string, quando: number): Promise<void> {
    const b = this.banco;
    if (!b) return Promise.resolve();
    return new Promise((ok, nao) => {
      const t = b.transaction(LOJA, 'readwrite'), l = t.objectStore(LOJA), r = l.get('atual') as IDBRequest<Registro | undefined>;
      let fora: Salvo | null = null;
      r.onsuccess = () => {
        const velho = r.result;
        if (velho && velho.vez !== this.vez) { const x = lerSalvo(velho.texto); this.vez = velho.vez; if (x.ok) { fora = x.salvo; return; } }
        if (velho && Date.now() - this.rodizio > RODIZIO) { this.rodizio = Date.now(); l.put(velho, 'anterior'); }
        l.put({ texto, quando, vez: ++this.vez } satisfies Registro, 'atual');
      };
      t.oncomplete = () => { if (fora) this.aoMudarFora(fora); ok(); };
      t.onerror = t.onabort = () => nao(t.error);
    });
  }
  /** Pede ao aparelho que não apague os dados para ganhar espaço. */
  async firmar(): Promise<void> {
    try { this.firme = (await navigator.storage?.persisted?.()) || ((await navigator.storage?.persist?.()) ?? null); } catch { this.firme = null; }
  }
}

/** O aparelho pode estar ocupado, e o Safari às vezes se perde na primeira tentativa. */
async function abrirComCalma(): Promise<IDBDatabase> {
  for (let i = 0; ; i++) try { return await prazo(abrirBanco(), 5000 + 3000 * i); } catch (e) { if (i > 1) throw e; }
}
function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((ok, nao) => {
    const r = indexedDB.open('toy-town', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(LOJA)) r.result.createObjectStore(LOJA); };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = r.onblocked = () => nao(r.error ?? new Error('banco ocupado'));
  });
}
