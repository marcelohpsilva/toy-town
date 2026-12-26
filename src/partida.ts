// A partida: relógio, ações do jogador e o que cada uma provoca. Não desenha nem grava. Avisa quem faz isso.
import { casaDe, marcar, moradias, precoDaAba, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, type Boneco, type Carta, type Cidade, type Endereco, type Montinho, type Preco, type Servico } from './regras/cidade';
import { cobrar, consertarComodo, instalar, mudarDeCasa, porUtensilio, reformarComodo, tirarUtensilio, type PrecoDaReforma } from './regras/casa';
import { LISTA_DE_COMODOS, type ComodoId, type Estrago, type FerramentaId, type ModeloDeCasa, type Tipo, type UtensilioId } from './regras/conteudo';
import { conferir, jogarFora, ler } from './regras/correio';
import { construirOficina, fabricar } from './regras/fabrica';
import { andamento, conferirMissoes } from './regras/missoes';
import { abrirAba, construir, melhorar, precoDaMelhoria, recolher, reformar, remendar, subirPrefeitura } from './regras/obras';
import { aprontar, derrubar, irEmbora, planejar, soltar, type Arte, type Feito } from './regras/snow';
import { cavar, comprar, consertar, darCorda, entregar, pintar, type Achado, type Entrega } from './regras/oficina';
import { CASA, DE_UTENSILIO, FERRAMENTAS, MINUTO, OFICINA, REFORMA, type AreaId, type PredioId } from './regras/precos';
import { catar } from './regras/quintal';
import { abrirCopia, comecar, copiar, desfazerTroca, juntarBackup, novoSalvo, renomear, type Copia, type Salvo } from './regras/salvo';
import { abrir, passar, type Passagem } from './regras/tempo';
import { forcar, quebrarComodo } from './regras/vida';

export type Acontecimento =
  /** Outra cidade na mesa, ou a mesma depois de um tempo fora. */
  | { que: 'abriu' }
  | { que: 'passou'; passagem: Passagem } | { que: 'cavou'; achado: Achado | null } | { que: 'catou'; montinho: Montinho } | { que: 'recolheu'; onde: Endereco; veio: Preco }
  | { que: 'construiu'; onde: Endereco; tipo: PredioId; modelo: ModeloDeCasa; custou: Preco } | { que: 'melhorou' | 'reformou' | 'remendou'; onde: Endereco; custou: Preco }
  | { que: 'aba'; area: AreaId; custou: Preco } | { que: 'prefeitura'; area: AreaId; custou: Preco } | { que: 'comprou'; ferramenta: FerramentaId; custou: number }
  | { que: 'consertou'; servico: number; estrago: Estrago } | { que: 'entregou'; servico: Servico; entrega: Entrega }
  | { que: 'oficina'; custou: Preco } | { que: 'fabricou'; servico: Servico } | { que: 'mudouDeCasa'; id: number; onde: Endereco; de: Endereco | null; trocou: number | null }
  | { que: 'imposto'; id: number; quanto: number } | { que: 'comodo'; onde: Endereco; comodo: ComodoId; fez: 'reformou' | 'consertou'; custou: PrecoDaReforma } | { que: 'utensilio'; onde: Endereco; utensilio: UtensilioId | null; vaga: number }
  | { que: 'leu'; carta: Carta } | { que: 'corda'; tempo: number } | { que: 'snow'; quantas: number } | { que: 'aprontou'; arte: Arte; feito: Feito } | { que: 'soltou'; id: number; resgatado: boolean; sucata: number } | { que: 'mudou' };

/** Papéis que a interface abre por cima da cidade. A cena pede; o jogo mostra. */
export type Ficha =
  | { tipo: 'batizar' } | { tipo: 'tutorial'; passo: number } | { tipo: 'construir'; onde: Endereco | null } | { tipo: 'predio'; onde: Endereco } | { tipo: 'aba'; area: AreaId } | { tipo: 'cofre' } | { tipo: 'fabrica'; brinquedo?: Tipo } | { tipo: 'cartas' } | { tipo: 'carta'; id: number } | { tipo: 'missoes' } | { tipo: 'utensilios'; onde: Endereco; vaga: number } | { tipo: 'morar'; id: number; onde: Endereco | null }
  | { tipo: 'oficina' } | { tipo: 'maquina' } | { tipo: 'portao' } | { tipo: 'volta'; passagem: Passagem } | { tipo: 'pronto'; servico: Servico; entrega: Entrega }
  | { tipo: 'cidades' } | { tipo: 'backup' } | { tipo: 'ausencia' } | { tipo: 'som' };

/** Menos que isto fora do jogo não conta como uma visita nova. */
const VISITA = 5 * MINUTO;

export class Partida {
  salvo: Salvo = novoSalvo();
  private ouvintes = new Set<(a: Acontecimento) => void>();
  /** Chamado quando algo que vale a pena guardar mudou. */
  aoMudar: () => void = () => {};
  /** Hora do aparelho. Os testes trocam por um relógio de mentira. */
  agora: () => number = Date.now;

  get cidade(): Cidade | null { return this.salvo.cidade; }
  ouvir(f: (a: Acontecimento) => void): () => void { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }
  private avisar(a: Acontecimento, guarda = true): void { for (const f of this.ouvintes) f(a); if (guarda) this.aoMudar(); }

  // ---------- cidades ----------
  carregar(s: Salvo): void { this.salvo = s; this.avisar({ que: 'abriu' }, false); }
  comecar(nome: string): Cidade { this.passar(); const c = comecar(this.salvo, nome, this.agora()); this.avisar({ que: 'abriu' }); return c; }
  /** Guarda uma cópia da cidade como está. Sem vaga livre, `vaga` diz qual das três sai. */
  copiar(vaga?: number): Copia | null { this.passar(); const k = copiar(this.salvo, this.agora(), vaga); if (k) this.aoMudar(); return k; }
  private outra(c: Cidade | null): boolean { if (!c) return false; abrir(c); this.avisar({ que: 'abriu' }); return true; }
  abrirCopia(id: string): boolean { this.passar(); return this.outra(abrirCopia(this.salvo, id, this.agora())); }
  desfazerTroca(): boolean { this.passar(); return this.outra(desfazerTroca(this.salvo, this.agora())); }
  renomear(nome: string): boolean { const foi = renomear(this.salvo, nome); if (foi) this.avisar({ que: 'mudou' }); return foi; }
  juntar(s: Salvo): ReturnType<typeof juntarBackup> { const r = juntarBackup(this.salvo, s, this.agora()); this.avisar({ que: 'abriu' }); return r; }

  // ---------- tempo ----------
  /** O jogo está aberto: o tempo anda, o aluguel pinga e os soldados vão e voltam. */
  passar(): Passagem | null {
    const c = this.cidade;
    if (!c) return null;
    const p = passar(c, this.agora(), true);
    if (p.tempo) this.avisar({ que: 'passou', passagem: p }, !!(p.punhados || p.parou || p.enguicou || p.quebraram.length || p.quebraramComodos.length || p.consertaram.length || p.pirracas.length || p.cartas.length || p.missoes.length));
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

  // ---------- moradores ----------
  construirOficina(): boolean { const c = this.cidade, foi = !!c && construirOficina(c); if (foi) this.avisar({ que: 'oficina', custou: { quanto: OFICINA.preco, moeda: 'sucata' } }); return foi; }
  fabricar(t: Tipo): Servico | null { const c = this.cidade, servico = c && fabricar(c, t); if (servico) this.avisar({ que: 'fabricou', servico }); return servico; }
  /** Do banco para uma casa vazia, ou de uma casa para outra. Com gente nas duas, trocam. */
  morar(id: number, onde: Endereco): boolean {
    const c = this.cidade;
    if (!c) return false;
    this.passar();
    if (c.esperando.some((b) => b.id === id)) { if (!instalar(c, id, onde)) return false; conferirMissoes(c); this.avisar({ que: 'mudouDeCasa', id, onde, de: null, trocou: null }); return true; }
    const de = casaDe(c, id), r = mudarDeCasa(c, id, onde);
    if (r) this.avisar({ que: 'mudouDeCasa', id, onde, de: de ? { area: de.area, lote: de.lote } : null, trocou: r.trocou });
    return !!r;
  }
  /** O imposto muda na hora, e a conta até aqui fecha com o valor antigo: ninguém ganha nada baixando e subindo. */
  cobrar(id: number, quanto: number): number | null { const c = this.cidade; if (!c) return null; this.passar(); const n = cobrar(c, id, quanto); if (n !== null) this.avisar({ que: 'imposto', id, quanto: n }); return n; }
  reformarComodo(onde: Endereco, comodo: ComodoId): boolean { const c = this.cidade; if (!c) return false; this.passar(); const custou = reformarComodo(c, onde, comodo); if (custou) this.avisar({ que: 'comodo', onde, comodo, fez: 'reformou', custou }); return !!custou; }
  consertarComodo(onde: Endereco, comodo: ComodoId): boolean { const c = this.cidade; if (!c) return false; this.passar(); const foi = consertarComodo(c, onde, comodo); if (foi) this.avisar({ que: 'comodo', onde, comodo, fez: 'consertou', custou: { sucata: CASA.conserto, bolinhas: 0, nivel: 1 } }); return foi; }
  porUtensilio(onde: Endereco, utensilio: UtensilioId, vaga: number): boolean { const c = this.cidade; if (!c || !DE_UTENSILIO[utensilio]) return false; this.passar(); const foi = porUtensilio(c, onde, utensilio, vaga); if (foi) this.avisar({ que: 'utensilio', onde, utensilio, vaga }); return foi; }
  tirarUtensilio(onde: Endereco, vaga: number): boolean { const c = this.cidade, foi = !!c && tirarUtensilio(c, onde, vaga); if (foi) this.avisar({ que: 'utensilio', onde, utensilio: null, vaga }); return foi; }
  ler(id: number): Carta | null { const c = this.cidade, carta = c && ler(c, id); if (carta) this.avisar({ que: 'leu', carta }); return carta; }
  jogarFora(id: number): void { const c = this.cidade; if (c) { jogarFora(c, id); this.avisar({ que: 'mudou' }); } }
  andamento(id: Parameters<typeof andamento>[1]): ReturnType<typeof andamento> | null { return this.cidade ? andamento(this.cidade, id) : null; }
  /** Modo de teste: põe todos num humor, quebra um cômodo de cada casa ou apressa a próxima cena da rua. */
  forcar(que: Parameters<typeof forcar>[1] | 'quebrar' | 'cena'): void {
    const c = this.cidade;
    if (!c) return;
    if (que === 'cena') { c.partida.proxima = 0; c.partida.pares = []; c.partida.elogios = 0; for (const m of c.moradores) m.sofreu = null; }
    else if (que === 'quebrar') { for (const x of moradias(c)) if (x.predio.morador !== null) { const l = LISTA_DE_COMODOS.filter((k) => x.predio.comodos[k].quebrou === null); if (l.length) quebrarComodo(c, x, l[Math.floor(Math.random() * l.length)]); } conferir(c, true); }
    else forcar(c, que);
    this.avisar({ que: 'mudou' });
  }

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
  /** A Snow chegou: o que ela vai aprontar desta vez. Quem mostra é a cena, e cada arte só vale quando acontece. */
  snowChega(): Arte[] { const c = this.cidade; return c ? planejar(c) : []; }
  snowApronta(a: Arte): Feito | null { const c = this.cidade, feito = c && aprontar(c, a); if (feito) this.avisar({ que: 'aprontou', arte: a, feito }); return feito; }
  /** Soltou quem estava na boca. Com o toque do jogador, o morador agradece. */
  snowSolta(id: number, resgatado: boolean): number { const c = this.cidade; if (!c) return 0; const n = soltar(c, id, resgatado); this.avisar({ que: 'soltou', id, resgatado, sucata: n }); return n; }
  snowVai(vitima: number | null = null): Carta | null { const c = this.cidade; if (!c) return null; const k = irEmbora(c, vitima); this.avisar({ que: 'mudou' }); return k; }
  derrubar(): number { const c = this.cidade, quantas = c ? derrubar(c) : 0; if (quantas) this.avisar({ que: 'snow', quantas }); return quantas; }
  pintar(b: Boneco, pedaco: string, cor: string | null): void { pintar(b, pedaco, cor); this.avisar({ que: 'mudou' }); }
  mudou(): void { this.avisar({ que: 'mudou' }); }
  /** Primeira vez que algo acontece nesta cidade. */
  marcar(m: string): boolean { const c = this.cidade, foi = !!c && marcar(c, m); if (foi) this.aoMudar(); return foi; }
  /** Acha um brinquedo onde quer que ele esteja. */
  achar(id: number): Boneco | null { const c = this.cidade; return c ? c.moradores.find((b) => b.id === id) ?? c.esperando.find((b) => b.id === id) ?? c.oficina.find((s) => s.quem.id === id)?.quem ?? (c.maquina?.quem.id === id ? c.maquina.quem : null) : null; }
}
