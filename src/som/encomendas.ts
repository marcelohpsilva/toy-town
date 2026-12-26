// Faz pedidos à oficina. Dois trabalhadores dividem a fila; se o aparelho não deixar abrir nenhum, a própria página trabalha, um pouquinho por vez.
import Trabalhador from './oficina.worker?worker&inline';
import { fabricar, type Entrega, type Pedido } from './oficina';

type Quem = (e: Entrega) => void;

export class Encomendas {
  private equipe: Worker[] = [];
  private livres: Worker[] = [];
  private fazendo = new Map<Worker, Pedido>();
  private fila: Pedido[] = [];
  private naPagina = false;
  /** Tempo de trabalho da oficina, em milissegundos. */
  gasto = 0;

  constructor(private readonly aoEntregar: Quem, quantos = (navigator.hardwareConcurrency ?? 2) > 2 ? 2 : 1) {
    for (let i = 0; i < quantos; i++) {
      try {
        const w = new Trabalhador();
        w.onmessage = (e: MessageEvent<Entrega>) => { this.fazendo.delete(w); this.livres.push(w); this.receber(e.data); };
        w.onerror = () => this.dispensar(w);
        this.equipe.push(w); this.livres.push(w);
      } catch { /* sem worker: a página faz */ }
    }
  }
  /** Um trabalhador quebrou: o pedido dele volta para o começo da fila. */
  private dispensar(w: Worker): void {
    const p = this.fazendo.get(w);
    w.terminate();
    this.fazendo.delete(w);
    this.equipe = this.equipe.filter((x) => x !== w); this.livres = this.livres.filter((x) => x !== w);
    if (p) this.fila.unshift(p);
    this.seguir();
  }

  /** Cada trabalhador leva um pedido por vez: assim um pedido urgente consegue furar a fila. */
  pedir(p: Pedido, urgente = false): void {
    if (urgente) this.fila.unshift(p); else this.fila.push(p);
    this.seguir();
  }

  private seguir(): void {
    if (this.equipe.length) {
      while (this.livres.length && this.fila.length) { const w = this.livres.pop()!, p = this.fila.shift()!; this.fazendo.set(w, p); w.postMessage(p); }
      return;
    }
    const p = this.naPagina ? undefined : this.fila.shift();
    if (!p) return;
    this.naPagina = true;
    setTimeout(() => { const e = fabricar(p); this.naPagina = false; this.receber(e); }, 12);
  }
  private receber(e: Entrega): void {
    this.gasto += e.ms;
    this.aoEntregar(e);
    this.seguir();
  }
  get faltam(): number { return this.fila.length + this.fazendo.size + (this.naPagina ? 1 : 0); }
}
