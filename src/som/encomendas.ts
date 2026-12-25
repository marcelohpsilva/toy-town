// Faz pedidos à oficina. Se o aparelho não deixar abrir um worker, trabalha na própria página, um pouquinho por vez.
import Trabalhador from './oficina.worker?worker&inline';
import { fabricar, type Entrega, type Pedido } from './oficina';

type Quem = (e: Entrega) => void;

export class Encomendas {
  private w: Worker | null = null;
  private fila: Pedido[] = [];
  private ocupado = false;
  /** Tempo de trabalho da oficina, em milissegundos. */
  gasto = 0;

  constructor(private readonly aoEntregar: Quem) {
    try {
      this.w = new Trabalhador();
      this.w.onmessage = (e: MessageEvent<Entrega>) => this.receber(e.data);
      this.w.onerror = () => { this.w?.terminate(); this.w = null; this.ocupado = false; this.seguir(); };
    } catch { this.w = null; }
  }

  /** Um pedido por vez: assim um pedido urgente consegue furar a fila. */
  pedir(p: Pedido, urgente = false): void {
    if (urgente) this.fila.unshift(p); else this.fila.push(p);
    this.seguir();
  }

  private atual: Pedido | null = null;
  private seguir(): void {
    if (this.ocupado) return;
    const p = this.atual ?? this.fila.shift();
    if (!p) return;
    this.ocupado = true;
    this.atual = p;
    if (this.w) this.w.postMessage(p);
    else setTimeout(() => this.receber(fabricar(p)), 12);
  }

  private receber(e: Entrega): void {
    this.gasto += e.ms;
    this.ocupado = false;
    this.atual = null;
    this.aoEntregar(e);
    this.seguir();
  }
  get faltam(): number { return this.fila.length + (this.ocupado ? 1 : 0); }
}
