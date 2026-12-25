// Às vezes os brinquedos reclamam com quem está jogando. Só às vezes: reclamação previsível perde a graça.
export type Motivo =
  /** Cutucou demais. */ 'toques'
  /** Rodou a câmera até deixar todo mundo tonto. */ | 'giro'
  /** Ficou olhando sem fazer nada. */ | 'abandono'
  /** Foi embora no meio e voltou depois. */ | 'volta';

const JANELA = 3.6;
export class Paciencia {
  private relogio = 0;
  private toques: number[] = [];
  private ultima = -99;
  private parado = 0;
  private espera = 26;
  private rodou = 0;
  /** Cutucadas seguidas até a última queixa. Vai escrito na multa. */
  conta = 0;

  constructor(private readonly sorte: () => number = Math.random) {}

  private queixar(m: Motivo): Motivo { this.ultima = this.relogio; this.toques = []; this.rodou = 0; this.parado = 0; return m; }
  /** Alguém tocou num boneco. A sétima cutucada seguida sempre estoura; a quinta e a sexta, só com azar. */
  tocou(): Motivo | null {
    this.parado = 0;
    this.toques = [...this.toques.filter((t) => this.relogio - t < JANELA), this.relogio];
    this.conta = this.toques.length;
    if (this.relogio - this.ultima < 9) return null;
    return this.conta >= 7 || (this.conta >= 5 && this.sorte() < 0.3) ? this.queixar('toques') : null;
  }
  /** `voltas` de câmera dadas desde a última chamada. */
  girou(voltas: number): Motivo | null {
    this.parado = 0;
    this.rodou += Math.abs(voltas);
    return this.rodou > 2.3 && this.relogio - this.ultima > 9 ? this.queixar('giro') : null;
  }
  /** Qualquer outro sinal de vida do jogador. */
  mexeu(): void { this.parado = 0; }
  voltou(ausencia: number): Motivo | null { this.parado = 0; return ausencia > 20 && this.relogio - this.ultima > 9 ? this.queixar('volta') : null; }
  /** `livre`: só cansa de esperar quem não está no meio de uma cena. */
  passar(dt: number, livre: boolean): Motivo | null {
    this.relogio += dt;
    this.rodou *= Math.exp(-dt * 0.45);
    this.parado = livre ? this.parado + dt : 0;
    if (this.parado < this.espera) return null;
    // cada vez espera mais: insistir demais também cansa
    this.espera = Math.min(150, this.espera * 2);
    return this.queixar('abandono');
  }
}
