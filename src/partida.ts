// A partida: relógio, ações do jogador e o que cada uma provoca. Não desenha nem grava. Avisa quem faz isso.
import { marcar, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, type Boneco, type Cidade, type Endereco, type Montinho, type Preco, type Servico } from './regras/cidade';
import type { Estrago, FerramentaId, ModeloDeCasa } from './regras/conteudo';
import { abrirAba, construir, melhorar, precoDaMelhoria, recolher, reformar, remendar, subirPrefeitura } from './regras/obras';
import { cavar, comprar, consertar, darCorda, derrubar, entregar, pintar, type Achado, type Entrega } from './regras/oficina';
import { FERRAMENTAS, MINUTO, REFORMA, type AreaId, type PredioId } from './regras/precos';
import { catar } from './regras/quintal';
import { apagar, comecar, emJogo, juntarBackup, novoSalvo, trocar, type Salvo } from './regras/salvo';
import { abrir, passar, type Passagem } from './regras/tempo';

export type Acontecimento =
  /** Outra cidade na mesa, ou a mesma depois de um tempo fora. */
  | { que: 'abriu' }
  | { que: 'passou'; passagem: Passagem } | { que: 'cavou'; achado: Achado | null } | { que: 'catou'; montinho: Montinho } | { que: 'recolheu'; onde: Endereco; veio: Preco }
  | { que: 'construiu'; onde: Endereco; tipo: PredioId; modelo: ModeloDeCasa; custou: Preco } | { que: 'melhorou' | 'reformou' | 'remendou'; onde: Endereco; custou: Preco }
  | { que: 'aba'; area: AreaId; custou: Preco } | { que: 'prefeitura'; area: AreaId; custou: Preco } | { que: 'comprou'; ferramenta: FerramentaId; custou: number }
  | { que: 'consertou'; servico: number; estrago: Estrago } | { que: 'entregou'; servico: Servico; entrega: Entrega }
  | { que: 'corda'; tempo: number } | { que: 'snow'; quantas: number } | { que: 'mudou' };

/** Papéis que a interface abre por cima da cidade. A cena pede; o jogo mostra. */
export type Ficha =
  | { tipo: 'batizar' } | { tipo: 'tutorial'; passo: number } | { tipo: 'construir'; onde: Endereco | null } | { tipo: 'predio'; onde: Endereco } | { tipo: 'aba'; area: AreaId } | { tipo: 'cofre' } | { tipo: 'morador'; id: number } | { tipo: 'pintar'; id: number }
  | { tipo: 'oficina' } | { tipo: 'maquina' } | { tipo: 'portao' } | { tipo: 'volta'; passagem: Passagem } | { tipo: 'pronto'; servico: Servico; entrega: Entrega }
  | { tipo: 'menu' } | { tipo: 'prateleira' } | { tipo: 'backup' } | { tipo: 'ausencia' } | { tipo: 'som' };

/** Menos que isto fora do jogo não conta como uma visita nova. */
const VISITA = 5 * MINUTO;

export class Partida {
  salvo: Salvo = novoSalvo();
  private ouvintes = new Set<(a: Acontecimento) => void>();
  /** Chamado quando algo que vale a pena guardar mudou. */
  aoMudar: () => void = () => {};
  /** Hora do aparelho. Os testes trocam por um relógio de mentira. */
  agora: () => number = Date.now;

  get cidade(): Cidade | null { return emJogo(this.salvo); }
  ouvir(f: (a: Acontecimento) => void): () => void { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }
  private avisar(a: Acontecimento, guarda = true): void { for (const f of this.ouvintes) f(a); if (guarda) this.aoMudar(); }

  // ---------- cidades ----------
  carregar(s: Salvo): void { this.salvo = s; this.avisar({ que: 'abriu' }, false); }
  comecar(nome: string): Cidade | null { this.passar(); const c = comecar(this.salvo, nome, this.agora()); if (c) this.avisar({ que: 'abriu' }); return c; }
  trocar(id: string): boolean { this.passar(); const c = trocar(this.salvo, id, this.agora()); if (!c) return false; abrir(c); this.avisar({ que: 'abriu' }); return true; }
  /** Tira a cidade da mesa sem pôr outra no lugar: todas ficam na prateleira. */
  arrumarMesa(): void { this.passar(); this.salvo.emJogo = null; this.avisar({ que: 'abriu' }); }
  apagar(id: string): boolean { const foi = apagar(this.salvo, id); if (foi) this.avisar({ que: 'abriu' }); return foi; }
  juntar(s: Salvo): ReturnType<typeof juntarBackup> { const r = juntarBackup(this.salvo, s, this.agora()); this.avisar({ que: 'abriu' }); return r; }

  // ---------- tempo ----------
  /** O jogo está aberto: o tempo anda, o aluguel pinga e os soldados vão e voltam. */
  passar(): Passagem | null {
    const c = this.cidade;
    if (!c) return null;
    const p = passar(c, this.agora(), true);
    if (p.tempo) this.avisar({ que: 'passou', passagem: p }, !!(p.punhados || p.parou || p.enguicou || p.quebraram.length));
    return p;
  }
  /** O jogador voltou. Com o jogo fechado tudo rende menos, e a corda continua gastando. */
  voltar(): Passagem | null {
    const c = this.cidade;
    if (!c) return null;
    const p = passar(c, this.agora(), false);
    if (p.tempo >= VISITA) abrir(c);
    this.avisar({ que: 'abriu' });
    return p;
  }
  /** Modo de teste: faz de conta que o jogador sumiu por este tempo. */
  faltar(tempo: number): Passagem | null { const c = this.cidade; if (!c) return null; this.passar(); c.visto -= tempo; return this.voltar(); }

  // ---------- sucata e obras ----------
  cavar(): Achado | null { const c = this.cidade, achado = c && cavar(c); if (c) this.avisar({ que: 'cavou', achado }, !!achado); return achado; }
  catar(id: number): number { const c = this.cidade, montinho = c && catar(c, id); if (montinho) this.avisar({ que: 'catou', montinho }); return montinho?.vale ?? 0; }
  recolher(onde: Endereco): Preco | null { const c = this.cidade, veio = c && recolher(c, onde.area, onde.lote); if (veio) this.avisar({ que: 'recolheu', onde, veio }); return veio; }
  construir(onde: Endereco, tipo: PredioId, modelo: ModeloDeCasa = 'papelao'): boolean { const c = this.cidade, custou = precoDeConstruir(tipo, onde.area), p = c && construir(c, onde.area, onde.lote, tipo, modelo); if (p) this.avisar({ que: 'construiu', onde, tipo, modelo, custou }); return !!p; }
  /** Melhoria, reforma e remendo: a mesma conta, com o preço visto antes de pagar. */
  private obra(que: 'melhorou' | 'reformou' | 'remendou', onde: Endereco, custa: (c: Cidade) => Preco | null, faz: (c: Cidade) => boolean): boolean { const c = this.cidade, custou = c && custa(c), foi = !!c && !!custou && faz(c); if (foi) this.avisar({ que, onde, custou: custou! }); return foi; }
  melhorar(onde: Endereco): boolean { return this.obra('melhorou', onde, (c) => { const p = c.areas[onde.area]?.[onde.lote]; return p ? precoDaMelhoria(c, onde.area, p) : null; }, (c) => melhorar(c, onde.area, onde.lote)); }
  reformar(onde: Endereco, modelo: ModeloDeCasa): boolean { return this.obra('reformou', onde, () => ({ quanto: REFORMA, moeda: 'bolinhas' }), (c) => reformar(c, onde.area, onde.lote, modelo)); }
  remendar(onde: Endereco): boolean { return this.obra('remendou', onde, (c) => { const p = c.areas[onde.area]?.[onde.lote]; return p ? precoDoRemendo(p) : null; }, (c) => remendar(c, onde.area, onde.lote)); }
  abrirAba(area: AreaId): boolean { const c = this.cidade, custou = c && precoDaAba(c), foi = !!c && !!custou && abrirAba(c, area); if (foi) this.avisar({ que: 'aba', area, custou: custou! }); return foi; }
  subirPrefeitura(): AreaId | null { const c = this.cidade, custou = c && precoDaPrefeitura(c.prefeitura + 1), area = c && subirPrefeitura(c); if (area) this.avisar({ que: 'prefeitura', area, custou: custou! }); return area; }

  // ---------- oficina ----------
  comprar(ferramenta: FerramentaId): boolean { const c = this.cidade, foi = !!c && comprar(c, ferramenta); if (foi) this.avisar({ que: 'comprou', ferramenta, custou: FERRAMENTAS[ferramenta] }); return foi; }
  consertar(servico: number, estrago: Estrago): Estrago | null { const c = this.cidade; if (!c) return null; const r = consertar(c, servico, estrago); this.avisar({ que: 'consertou', servico, estrago }); return r; }
  entregar(id: number): { servico: Servico; entrega: Entrega } | null {
    const c = this.cidade, servico = c?.oficina.find((s) => s.id === id), entrega = c && servico ? entregar(c, id) : null;
    if (!servico || !entrega) return null;
    this.avisar({ que: 'entregou', servico, entrega });
    return { servico, entrega };
  }
  darCorda(voltas: number): number { const c = this.cidade, tempo = c ? darCorda(c, voltas) : 0; if (tempo) this.avisar({ que: 'corda', tempo }); return tempo; }
  derrubar(): number { const c = this.cidade, quantas = c ? derrubar(c) : 0; if (quantas) this.avisar({ que: 'snow', quantas }); return quantas; }
  pintar(b: Boneco, pedaco: string, cor: string | null): void { pintar(b, pedaco, cor); this.avisar({ que: 'mudou' }); }
  mudou(): void { this.avisar({ que: 'mudou' }); }
  /** Primeira vez que algo acontece nesta cidade. */
  marcar(m: string): boolean { const c = this.cidade, foi = !!c && marcar(c, m); if (foi) this.aoMudar(); return foi; }
  /** Acha um brinquedo onde quer que ele esteja. */
  achar(id: number): Boneco | null { const c = this.cidade; return c ? c.moradores.find((b) => b.id === id) ?? c.esperando.find((b) => b.id === id) ?? c.oficina.find((s) => s.quem.id === id)?.quem ?? (c.maquina?.quem.id === id ? c.maquina.quem : null) : null; }
}
