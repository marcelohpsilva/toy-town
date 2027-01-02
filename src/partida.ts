// A partida: relógio, ações do jogador e o que cada uma provoca. Não desenha nem grava. Avisa quem faz isso.
import { caixasAbertas, casaDe, marcar, moradias, precoDaPrefeitura, precoDeConstruir, precoDoRemendo, type Boneco, type Carta, type Cidade, type Endereco, type Exposto, type Montinho, type Morador, type Predio, type Preco, type Servico } from './regras/cidade';
import { cobrar, consertarComodo, instalar, mandarEmbora, mudarDeCasa, porUtensilio, reagir, reformarComodo, tirarUtensilio, type Despejo, type PrecoDaReforma } from './regras/casa';
import type { Rumo } from './regras/cidade';
import { escolherRumo } from './regras/trabalho';
import { promover } from './regras/classes';
import { LISTA_DE_COMODOS, LISTA_DE_PETS, type ArmaId, type ComodoId, type Estrago, type FerramentaId, type ModeloDeCasa, type PetId, type TarefaId, type Tipo, type UtensilioId } from './regras/conteudo';
import { conferir, jogarFora, ler } from './regras/correio';
import { construirOficina, fabricar } from './regras/fabrica';
import { ninar, virarInquilino, virarTrabalhador } from './regras/filhotes';
import { andamento, conferirMissoes } from './regras/missoes';
import { abrirCaixa, construir, melhorar, precoDaCaixa, precoDaMelhoria, precoDoModelo, recolher, reformar, remendar, virarAlavanca } from './regras/obras';
import { adotar, aprontar, arrumar } from './regras/pets';
import { eleger, subirPrefeitura } from './regras/prefeitura';
import { erguerPosto, mandar, precoDaRecarga, recarregar, treinar } from './regras/quartel';
import { acabarBriga, mexer } from './regras/relacoes';
import { aparelhar, desligar, julgarBriga, limparCasa, presentearVizinho, resolver, tarefaJuntos, type Resolvido, type SaidaId } from './regras/saidas';
import { irEmbora, planejar, revirar, roubar, type Roubo, type Visita } from './regras/snow';
import { cavar, comprar, consertar, darCorda, entregar, pintar, type Achado, type Entrega } from './regras/oficina';
import { CASA, DE_UTENSILIO, DIA, FERRAMENTAS, FILHOTE, FESTA, MINUTO, OFICINA, PREFEITURA, QUARTEL, type AreaId, type PredioId } from './regras/precos';
import { catar } from './regras/quintal';
import { abrirCopia, comecar, copiar, desfazerTroca, juntarBackup, novoSalvo, renomear, type Copia, type Salvo } from './regras/salvo';
import { abrir, passar, pausar, type Passagem } from './regras/tempo';
import { rua } from './regras/humor';
import { vender, type Venda } from './regras/vender';
import { forcar, quebrarComodo } from './regras/vida';

export type Acontecimento =
  /** Outra cidade na mesa, ou a mesma depois de um tempo fora. */
  | { que: 'abriu' }
  | { que: 'passou'; passagem: Passagem } | { que: 'cavou'; achado: Achado | null } | { que: 'catou'; montinho: Montinho } | { que: 'recolheu'; onde: Endereco; veio: Preco }
  | { que: 'construiu'; onde: Endereco; tipo: PredioId; modelo: ModeloDeCasa; custou: Preco } | { que: 'melhorou' | 'reformou' | 'remendou'; onde: Endereco; custou: Preco }
  | { que: 'caixa'; area: AreaId; /** Null: abriu de graça. */ custou: Preco | null } | { que: 'olhou'; area: AreaId; de: AreaId } | { que: 'prefeitura'; nivel: number; custou: Preco } | { que: 'elegeu'; quem: Tipo; saiu: Tipo | null }
  | { que: 'vendeu'; onde: Endereco; predio: Predio; venda: Venda } | { que: 'despejou'; onde: Endereco; despejo: Despejo } | { que: 'rumo'; id: number; rumo: Rumo }
  | { que: 'greve'; pararam: number[]; voltaram: number[] } | { que: 'pausou'; sim: boolean }
  | { que: 'adotou'; id: number; pet: PetId; nome: string } | { que: 'arrumou'; onde: Endereco; sofa: boolean } | { que: 'cresceu'; pais: number; novo: Morador; onde: Endereco | null }
  /** Cartas que acabaram agora, por uma saída ou porque o motivo sumiu. */
  | { que: 'resolveu'; cartas: Carta[]; como: Resolvido | null } | { que: 'mediou'; certo: number; outro: number } | { que: 'aparelho'; de: number; em: number } | { que: 'juntos'; exposto: Exposto } | { que: 'limpou'; onde: Endereco }
  | { que: 'presente'; de: number; em: number } | { que: 'briga'; de: number; em: number; apartou: boolean; /** Null: a dupla já brigou hoje, e esta não contou. */ sucata: number | null }
  | { que: 'escudo'; custou: Preco } | { que: 'treinou'; id: number; arma: ArmaId } | { que: 'posto'; area: AreaId; custou: Preco } | { que: 'mandou'; id: number; area: AreaId } | { que: 'alavanca'; onde: Endereco; forno: boolean } | { que: 'comprou'; ferramenta: FerramentaId; custou: number }
  | { que: 'consertou'; servico: number; estrago: Estrago } | { que: 'entregou'; servico: Servico; entrega: Entrega }
  | { que: 'oficina'; custou: Preco } | { que: 'fabricou'; servico: Servico } | { que: 'mudouDeCasa'; id: number; onde: Endereco; de: Endereco | null; trocou: number | null }
  | { que: 'imposto'; id: number; quanto: number } | { que: 'comodo'; onde: Endereco; comodo: ComodoId; fez: 'reformou' | 'consertou'; custou: PrecoDaReforma } | { que: 'utensilio'; onde: Endereco; utensilio: UtensilioId | null; vaga: number }
  | { que: 'leu'; carta: Carta } | { que: 'corda'; tempo: number } | { que: 'roubou'; roubo: Roubo } | { que: 'revirou'; montinhos: Montinho[] } | { que: 'mudou' };

/** Papéis que a interface abre por cima da cidade. A cena pede; o jogo mostra. */
export type Ficha =
  | { tipo: 'batizar' } | { tipo: 'tutorial'; passo: number } | { tipo: 'construir'; onde: Endereco | null } | { tipo: 'predio'; onde: Endereco } | { tipo: 'caixa'; area: AreaId } | { tipo: 'cidadeInteira' } | { tipo: 'prefeitura'; ver?: 'lista' } | { tipo: 'eleicao' } | { tipo: 'embora'; id: number } | { tipo: 'vender'; onde: Endereco } | { tipo: 'pet'; id: number } | { tipo: 'filhote'; id: number } | { tipo: 'relacoes'; id: number } | { tipo: 'pets'; area: AreaId } | { tipo: 'soldado'; id: number } | { tipo: 'recursos' } | { tipo: 'notas' } | { tipo: 'quarteto'; area: AreaId } | { tipo: 'cofre' } | { tipo: 'fabrica'; brinquedo?: Tipo } | { tipo: 'cartas' } | { tipo: 'carta'; id: number } | { tipo: 'mediacao'; de: number; em: number } | { tipo: 'vizinho'; id: number; com: number } | { tipo: 'missoes' } | { tipo: 'utensilios'; onde: Endereco; vaga: number } | { tipo: 'morar'; id: number; onde: Endereco | null } | { tipo: 'rumo'; id: number } | { tipo: 'mandar'; area: AreaId }
  | { tipo: 'oficina' } | { tipo: 'maquina' } | { tipo: 'volta'; passagem: Passagem } | { tipo: 'pronto'; servico: Servico; entrega: Entrega }
  | { tipo: 'cidades' } | { tipo: 'backup' } | { tipo: 'ausencia' } | { tipo: 'som' };

/** Menos que isto fora do jogo não conta como uma visita nova. */
const VISITA = 5 * MINUTO;

const ehResolvido = (r: unknown): r is Resolvido => typeof r === 'object' && r !== null && 'saida' in r && 'carta' in r;

export class Partida {
  salvo: Salvo = novoSalvo();
  private ouvintes = new Set<(a: Acontecimento) => void>();
  /** Chamado quando algo que vale a pena guardar mudou. */
  aoMudar: () => void = () => {};
  /** Há uma carta aberta na tela: o relógio de todas espera. */
  lendo = false;
  /** Hora do aparelho. Os testes trocam por um relógio de mentira. */
  agora: () => number = Date.now;

  get cidade(): Cidade | null { return this.salvo.cidade; }
  ouvir(f: (a: Acontecimento) => void): () => void { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }
  private avisar(a: Acontecimento, guarda = true): void { for (const f of this.ouvintes) f(a); if (guarda) this.aoMudar(); }

  /** Uma ação do jogador: fecha a conta até agora, faz, e avisa também quem entrou ou saiu de greve por causa dela e que caixa abriu de graça. */
  private agir<T>(faz: (c: Cidade) => T, conta: (r: NonNullable<T>, c: Cidade) => Acontecimento | null): T | null {
    const c = this.cidade;
    if (!c) return null;
    this.passar();
    const abertas = c.cartas.filter((k) => k.problema !== null), greve = new Set(c.moradores.filter((m) => m.greve).map((m) => m.id)), caixas = new Set(Object.keys(c.areas)), r = faz(c);
    if (r === null || r === undefined || r === false) return null;
    const a = conta(r as NonNullable<T>, c); if (a) this.avisar(a);
    for (const area of caixasAbertas(c)) if (!caixas.has(area) && !(a?.que === 'caixa' && a.area === area)) this.avisar({ que: 'caixa', area, custou: null });
    const fora = abertas.filter((k) => !c.cartas.includes(k) && c.moradores.some((m) => m.id === k.de)); if (fora.length) this.avisar({ que: 'resolveu', cartas: fora, como: ehResolvido(r) ? r : null });
    const pararam = c.moradores.filter((m) => m.greve && !greve.has(m.id)).map((m) => m.id), voltaram = c.moradores.filter((m) => !m.greve && greve.has(m.id)).map((m) => m.id);
    if (pararam.length || voltaram.length) this.avisar({ que: 'greve', pararam, voltaram });
    return r;
  }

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
    const p = passar(c, this.agora(), true, this.lendo || c.notas.length > 0);
    if (p.tempo) this.avisar({ que: 'passou', passagem: p }, !!(p.punhados || p.parou || p.enguicou || p.quebraram.length || p.quebraramComodos.length || p.consertaram.length || p.pirracas.length || p.cartas.length || p.resolvidas.length || p.venceram.length || p.missoes.length || p.grevistas.length || p.chegaram.length || p.voltaram.length || p.festas.length || p.filhotes.length || p.subiram.length || p.travessuras.length));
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
  get pausada(): boolean { return !!this.cidade?.pausada; }
  /** Para a cidade inteira, até com o jogo fechado, ou solta. */
  pausar(sim: boolean): void {
    const c = this.cidade;
    if (!c || c.pausada === sim) return;
    const p = pausar(c, this.agora(), sim);
    if (p.tempo) this.avisar({ que: 'passou', passagem: p });
    this.avisar({ que: 'pausou', sim });
  }
  /** Modo de teste: faz de conta que o jogador sumiu por este tempo. */
  faltar(tempo: number): Passagem | null { const c = this.cidade; if (!c) return null; this.passar(); c.visto -= tempo; return this.voltar(); }

  // ---------- sucata e obras ----------
  cavar(): Achado | null { const c = this.cidade, achado = c && cavar(c); if (c) this.avisar({ que: 'cavou', achado }, !!achado); return achado; }
  catar(id: number): number { const c = this.cidade, montinho = c && catar(c, id); if (montinho) this.avisar({ que: 'catou', montinho }); return montinho?.vale ?? 0; }
  recolher(onde: Endereco): Preco | null { const c = this.cidade, veio = c && recolher(c, onde.area, onde.lote); if (veio) this.avisar({ que: 'recolheu', onde, veio }); return veio; }
  construir(onde: Endereco, tipo: PredioId, modelo: ModeloDeCasa = 'papelao'): boolean { let custou!: Preco; return !!this.agir((c) => { custou = precoDeConstruir(c, tipo, onde.area, modelo); return construir(c, onde.area, onde.lote, tipo, modelo); }, () => ({ que: 'construiu', onde, tipo, modelo, custou })); }
  /** Melhoria, reforma e remendo: a mesma conta, com o preço visto antes de pagar. */
  private obra(que: 'melhorou' | 'reformou' | 'remendou', onde: Endereco, custa: (c: Cidade, p: Predio) => Preco | null, faz: (c: Cidade) => boolean): boolean { let custou: Preco | null = null; return !!this.agir((c) => { const p = c.areas[onde.area]?.[onde.lote]; custou = p ? custa(c, p) : null; return !!custou && faz(c); }, () => ({ que, onde, custou: custou! })); }
  melhorar(onde: Endereco): boolean { return this.obra('melhorou', onde, (c, p) => precoDaMelhoria(c, onde.area, p), (c) => melhorar(c, onde.area, onde.lote)); }
  reformar(onde: Endereco, modelo: ModeloDeCasa): boolean { return this.obra('reformou', onde, (_, p) => precoDoModelo(onde.area, p, modelo), (c) => { const foi = reformar(c, onde.area, onde.lote, modelo); if (foi) reagir(c); return foi; }); }
  remendar(onde: Endereco): boolean { return this.obra('remendou', onde, (_, p) => precoDoRemendo(p), (c) => remendar(c, onde.area, onde.lote)); }
  vender(onde: Endereco): Venda | null { let predio!: Predio; return this.agir((c) => { predio = c.areas[onde.area]![onde.lote]!; return vender(c, onde); }, (venda) => ({ que: 'vendeu', onde, predio, venda })); }
  virarAlavanca(onde: Endereco): boolean { return !!this.agir((c) => virarAlavanca(c, onde.area, onde.lote), (_, c) => ({ que: 'alavanca', onde, forno: !!c.areas[onde.area]![onde.lote]!.forno })); }

  // ---------- caixas e prefeitura ----------
  abrirCaixa(area: AreaId): boolean { let custou: Preco | null = null; return !!this.agir((c) => { custou = precoDaCaixa(c, area); return abrirCaixa(c, area); }, () => ({ que: 'caixa', area, custou })); }
  /** Troca a caixa que está na tela. A Snow e as cenas acontecem nela. */
  olhar(area: AreaId): boolean { const c = this.cidade; if (!c || !c.areas[area] || c.aberta === area) return false; const de = c.aberta; c.aberta = area; this.avisar({ que: 'olhou', area, de }); return true; }
  subirPrefeitura(): number | null { let custou: Preco | null = null; return this.agir((c) => { custou = precoDaPrefeitura(c.prefeitura + 1); return subirPrefeitura(c); }, (r) => ({ que: 'prefeitura', nivel: r.nivel, custou: custou! }))?.nivel ?? null; }
  /** Escolhe quem manda. Null mantém o atual. */
  eleger(quem: Tipo | null): boolean { return !!this.agir((c) => eleger(c, quem), (r) => (quem ? { que: 'elegeu', quem, saiu: r.saiu } : { que: 'mudou' })); }

  // ---------- moradores ----------
  construirOficina(): boolean { const c = this.cidade, foi = !!c && construirOficina(c); if (foi) this.avisar({ que: 'oficina', custou: { quanto: OFICINA.preco, moeda: 'sucata' } }); return foi; }
  fabricar(t: Tipo): Servico | null { const c = this.cidade, servico = c && fabricar(c, t); if (servico) this.avisar({ que: 'fabricou', servico }); return servico; }
  /** Do banco para uma casa vazia, ou de uma casa para outra. Com gente nas duas, trocam. */
  morar(id: number, onde: Endereco): boolean {
    let de: Endereco | null = null, trocou: number | null = null;
    return !!this.agir((c) => {
      if (c.esperando.some((b) => b.id === id)) { if (!instalar(c, id, onde)) return false; conferirMissoes(c); return true; }
      const x = casaDe(c, id), r = mudarDeCasa(c, id, onde);
      de = x ? { area: x.area, lote: x.lote } : null; trocou = r?.trocou ?? null; return !!r;
    }, () => ({ que: 'mudouDeCasa', id, onde, de, trocou }));
  }
  mandarEmbora(id: number): Despejo | null { let onde!: Endereco; return this.agir((c) => { const x = casaDe(c, id); if (!x) return null; onde = { area: x.area, lote: x.lote }; return mandarEmbora(c, id); }, (despejo) => ({ que: 'despejou', onde, despejo })); }
  /** Morador ou trabalhador: a escolha de quem chegou pela porta. */
  escolherRumo(id: number, rumo: Rumo): boolean { return this.agir((c) => escolherRumo(c, id, rumo), () => ({ que: 'rumo', id, rumo })) === true; }
  /** O imposto muda na hora, e a conta até aqui fecha com o valor antigo: ninguém ganha nada baixando e subindo. */
  cobrar(id: number, quanto: number): number | null { let n: number | null = null; this.agir((c) => { n = cobrar(c, id, quanto); return n !== null; }, () => ({ que: 'imposto', id, quanto: n! })); return n; }
  reformarComodo(onde: Endereco, comodo: ComodoId): boolean { return !!this.agir((c) => reformarComodo(c, onde, comodo), (custou) => ({ que: 'comodo', onde, comodo, fez: 'reformou', custou })); }
  consertarComodo(onde: Endereco, comodo: ComodoId): boolean { return !!this.agir((c) => consertarComodo(c, onde, comodo), () => ({ que: 'comodo', onde, comodo, fez: 'consertou', custou: { sucata: CASA.conserto, bolinhas: 0, nivel: 1 } })); }
  porUtensilio(onde: Endereco, utensilio: UtensilioId, vaga: number): boolean { return !!DE_UTENSILIO[utensilio] && !!this.agir((c) => porUtensilio(c, onde, utensilio, vaga), () => ({ que: 'utensilio', onde, utensilio, vaga })); }
  tirarUtensilio(onde: Endereco, vaga: number): boolean { return !!this.agir((c) => tirarUtensilio(c, onde, vaga), () => ({ que: 'utensilio', onde, utensilio: null, vaga })); }
  /** O toque que resolve a arte do gato ou da formiga. */
  arrumar(onde: Endereco): boolean { let sofa = false; return !!this.agir((c) => { const p = c.areas[onde.area]?.[onde.lote]; sofa = !!p?.sofa; return !!p && arrumar(p); }, () => ({ que: 'arrumou', onde, sofa })); }
  adotar(id: number, pet: PetId): boolean { return !!this.agir((c) => adotar(c, id, pet), (_, c) => ({ que: 'adotou', id, pet, nome: c.moradores.find((m) => m.id === id)!.pet!.nome })); }
  /** O filhote cresceu: aprende um ofício ou muda para uma casa vaga. */
  encaminhar(id: number, para: Tipo | Endereco): boolean { return !!this.agir((c) => (typeof para === 'string' ? virarTrabalhador(c, id, para) : virarInquilino(c, id, para)), (novo) => ({ que: 'cresceu', pais: id, novo, onde: typeof para === 'string' ? null : para })); }
  presentear(de: number, em: number): boolean { return !!this.agir((c) => presentearVizinho(c, de, em), () => ({ que: 'presente', de, em })); }
  /** O aparelho da dupla, feito e entregue na hora. */
  aparelhar(de: number, em: number): boolean { return !!this.agir((c) => aparelhar(c, de, em), () => ({ que: 'aparelho', de, em })); }
  /** O prefeito decidiu a briga. Só existe com carta aberta entre os dois. */
  mediar(certo: number, outro: number): boolean { return !!this.agir((c) => julgarBriga(c, certo, outro), () => ({ que: 'mediou', certo, outro })); }
  tarefaJuntos(de: number, em: number, que: TarefaId): Exposto | null { return this.agir((c) => tarefaJuntos(c, de, em, que), ({ exposto }) => ({ que: 'juntos', exposto }))?.exposto ?? null; }
  /** Uma saída da carta: paga, faz e fecha. */
  resolver(carta: number, saida: SaidaId): Resolvido | null { return this.agir((c) => resolver(c, carta, saida), () => ({ que: 'mudou' })); }
  /** O toque que tira o presente da Snow da porta ou as formigas do quintal. */
  limpar(onde: Endereco): boolean { return !!this.agir((c) => limparCasa(c, onde), () => ({ que: 'limpou', onde })); }
  ligar(onde: Endereco, u: UtensilioId, sim: boolean): boolean { return !!this.agir((c) => { const p = c.areas[onde.area]?.[onde.lote]; if (!p?.utensilios.includes(u)) return false; desligar(p, u, !sim); reagir(c); return true; }, () => ({ que: 'mudou' })); }
  /** A briga da rua terminou: o jogador apartou ou deixou rolar. */
  acabarBriga(de: number, em: number, apartou: boolean): number | null { let n: number | null = null; this.agir((c) => { const a = c.moradores.find((m) => m.id === de), b = c.moradores.find((m) => m.id === em); if (a && b) n = acabarBriga(c, a, b, apartou); return true; }, () => ({ que: 'briga', de, em, apartou, sucata: n })); return n; }
  erguerPosto(area: AreaId): boolean { return !!this.agir((c) => erguerPosto(c, area), () => ({ que: 'posto', area, custou: { quanto: QUARTEL.posto, moeda: 'sucata' } })); }
  mandar(id: number, area: AreaId): boolean { return !!this.agir((c) => mandar(c, id, area), () => ({ que: 'mandou', id, area })); }
  recarregar(): boolean { let custou: Preco | null = null; return !!this.agir((c) => { custou = precoDaRecarga(c); return recarregar(c); }, () => ({ que: 'escudo', custou: custou! })); }
  treinar(id: number, arma: ArmaId): boolean { return !!this.agir((c) => treinar(c, id, arma), () => ({ que: 'treinou', id, arma })); }
  ler(id: number): Carta | null { const c = this.cidade, carta = c && ler(c, id); if (carta) this.avisar({ que: 'leu', carta }); return carta; }
  jogarFora(id: number): void { const c = this.cidade; if (c) { jogarFora(c, id); this.avisar({ que: 'mudou' }); } }
  andamento(id: Parameters<typeof andamento>[1]): ReturnType<typeof andamento> | null { return this.cidade ? andamento(this.cidade, id) : null; }
  /** Modo de teste: põe a cidade na situação pedida, sem esperar dias. */
  forcar(que: Parameters<typeof forcar>[1] | 'quebrar' | 'cena' | 'filhote' | 'festa4' | 'amigos' | 'brigados' | 'pet' | 'classe' | 'nivel' | 'escudo' | 'semEscudo' | 'rica'): void {
    const c = this.cidade;
    if (!c) return;
    this.passar();
    const daqui = rua(c).casas.filter((x) => x.area === c.aberta).flatMap((x) => { const m = c.moradores.find((y) => y.id === x.predio.morador); return m ? [{ x, m }] : []; }), pares = (v: number) => daqui.forEach(({ m: a }, i) => daqui.slice(i + 1).forEach(({ m: b }) => mexer(c, a, b, v)));
    if (que === 'cena') { c.partida.proxima = 0; c.partida.pares = []; c.partida.elogios = 0; for (const m of c.moradores) m.sofreu = null; }
    else if (que === 'quebrar') { for (const x of moradias(c)) if (x.predio.morador !== null) { const l = LISTA_DE_COMODOS.filter((k) => x.predio.comodos[k].quebrou === null); if (l.length) quebrarComodo(c, x, l[Math.floor(Math.random() * l.length)]); } conferir(c, true); }
    else if (que === 'filhote') { const pronto = daqui.find(({ m }) => m.filhote && m.filhote.nobre === null), novo = daqui.find(({ m }) => !m.filhote); if (pronto) { pronto.m.filhote!.nasceu = c.relogio - FILHOTE.cresce; ninar(c, pronto.x, pronto.m); } else if (novo) { novo.x.predio.comodos.quarto.nivel = 2; novo.m.berco = 30 * DIA; ninar(c, novo.x, novo.m); } }
    else if (que === 'festa4') { pares(200); for (const { m } of daqui) { m.humor = 80; m.greve = false; m.imposto = Math.min(1, m.imposto); m.festejou = m.grelha = null; } }
    else if (que === 'amigos' || que === 'brigados') pares(que === 'amigos' ? 200 : -200);
    else if (que === 'pet') { // a primeira vez adota, a segunda apronta, a terceira adota mais um; daí em diante, um apronta de cada vez
      const donos = daqui.filter(({ m }) => m.pet).sort((a, b) => (a.m.pet!.aprontou ?? -1) - (b.m.pet!.aprontou ?? -1)), sem = daqui.filter(({ m }) => !m.pet), novo = !donos.length || (donos.length === 1 && donos[0].m.pet!.aprontou !== null) ? sem.find(({ x, m }) => { if (x.predio.comodos.quintal.nivel < 2) x.predio.comodos.quintal.nivel = 2; return adotar(c, m.id, LISTA_DE_PETS[m.id % LISTA_DE_PETS.length]); }) : undefined;
      if (novo) this.avisar({ que: 'adotou', id: novo.m.id, pet: novo.m.pet!.tipo, nome: novo.m.pet!.nome }); else for (const { x, m } of donos) { const t = aprontar(c, x, m); if (t) { m.pet!.aprontou = c.relogio; this.avisar({ que: 'passou', passagem: { ...passar(c, this.agora(), true), travessuras: [t] } }); break; } }
    }
    else if (que === 'classe') for (const { m } of daqui) promover(m);
    else if (que === 'nivel') { if (c.prefeitura < PREFEITURA.length) { const teto = PREFEITURA[c.prefeitura - 1].maximo; for (const l of Object.values(c.areas)) for (const p of l) if (p && !p.desligada) p.nivel = Math.max(p.nivel, p.tipo === 'casa' ? teto : p.tipo === 'quartel' ? Math.min(c.prefeitura, QUARTEL.niveis.length) : Math.min(3, teto)); } this.enriquecer(); }
    else if (que === 'escudo') c.escudo = c.relogio + 15 * MINUTO; else if (que === 'semEscudo') c.escudo = 0; else if (que === 'rica') this.enriquecer();
    else forcar(c, que);
    if (que === 'festa4') for (const m of c.moradores) if (m.festejou !== null && c.relogio - m.festejou < FESTA.descanso) m.festejou = null;
    this.avisar({ que: 'mudou' });
  }
  private enriquecer(): void { const c = this.cidade!; for (const m of ['metal', 'pano', 'plastico'] as const) c.recursos[m] += 500; c.bolinhas += Math.max(5000, PREFEITURA[Math.min(PREFEITURA.length - 1, c.prefeitura)].preco); }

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
  /** A Snow chegou: o roteiro desta visita. Quem mostra é a cena, e o roubo só vale quando acontece. */
  snowChega(): Visita | null { const c = this.cidade; return c && planejar(c); }
  snowRouba(alvo: NonNullable<Visita['alvo']>): Roubo | null { return this.agir((c) => roubar(c, alvo), (roubo) => ({ que: 'roubou', roubo })); }
  snowVai(v: Visita): Carta | null { const c = this.cidade; if (!c) return null; if (v.protegida || v.primeira || v.artes.some((a) => a.que === 'lixo')) this.avisar({ que: 'revirou', montinhos: revirar(c) }); const k = irEmbora(c, v, v.alvo?.quem ?? null); this.avisar({ que: 'mudou' }); return k; }
  pintar(b: Boneco, pedaco: string, cor: string | null): void { pintar(b, pedaco, cor); this.avisar({ que: 'mudou' }); }
  /** As novidades da atualização já foram lidas. */
  lerNotas(): void { const c = this.cidade; if (c?.notas.length) { c.notas = []; this.aoMudar(); } }
  mudou(): void { this.avisar({ que: 'mudou' }); }
  /** Primeira vez que algo acontece nesta cidade. */
  marcar(m: string): boolean { const c = this.cidade, foi = !!c && marcar(c, m); if (foi) this.aoMudar(); return foi; }
  /** Acha um brinquedo onde quer que ele esteja. */
  achar(id: number): Boneco | null { const c = this.cidade; return c ? c.moradores.find((b) => b.id === id) ?? c.esperando.find((b) => b.id === id) ?? c.tropa.find((b) => b.id === id) ?? c.oficina.find((s) => s.quem.id === id)?.quem ?? (c.maquina?.quem.id === id ? c.maquina.quem : null) : null; }
}
