// Joga sozinho para conferir o ritmo antes de um preço ir para a cidade de alguém.
// `simularComeco` usa as regras de verdade, ação por ação. `simularJogo` faz a conta grossa dos meses seguintes, com as caixas de todos os bairros.
import { AREAS, BAIRROS, CAIXAS, CONSERTO, DIA, FERRAMENTAS, FORNO, HORA, LOTES_POR_CAIXA, MINUTO, MODELOS, NIVEL, PREFEITURA, REFORMA, RENDA, SEGUNDO, SO_BOLINHAS, SUBIR, type AreaId } from './precos.ts';
import { abriga, lotesLivres, marteladas, moradias, podePagar, precoDaCasa, precoDeConstruir, precoDoNivel, precoDoRemendo, predios, rendaDoNivel, rendaPorHora, sucata, terraDeSucata, quebradosDaCasa, type Cidade, type Erguido, type Preco } from './cidade.ts';
import { abrirCaixa, caixaCheia, construir, melhorar, podeAbrirCaixa, precoDaMelhoria, proximaCaixa, quebrados, recolher, reformar, remendar, temMecanico } from './obras.ts';
import { cavar, comprar, consertar, darCorda, entregar, faltaConsertar, filaCheia } from './oficina.ts';
import { eleger, noTeto, subida, subirPrefeitura } from './prefeitura.ts';
import { precoDaRecarga, protegida, recarregar } from './quartel.ts';
import { irEmbora, planejar, revirar, roubar, snowPronta } from './snow.ts';
import { catar } from './quintal.ts';
import { abrir, passar } from './tempo.ts';
import { acoes, brinquedoSugerido, melhoriaBoa, sugestao } from './guia.ts';
import { construirOficina, fabricar, falta, impedimento } from './fabrica.ts';
import { consertarComodo, instalar, trava } from './casa.ts';
import { ler } from './correio.ts';
import { valor } from './relacoes.ts';
import { vizinhas } from './mapa.ts';
import { novaCidade } from './nova.ts';
import type { FerramentaId, Material } from './conteudo/index.ts';

export interface Visita { dia: number; hora: number; minutos: number; sucata: number; bolinhas: number; predios: number; moradores: number; consertos: number; remendos: number; catada: number; ganhas: number; fez: string[] }
/** Minutos de jogo aberto em que cada coisa aconteceu, contados desde o primeiro toque. */
export interface Ritmo { oficina?: number; robo?: number; mina?: number; urso?: number; palhaco?: number; carta?: number; quartel?: number; mecanico?: number; soldado?: number; torre?: number; caixa?: number; sapato?: number; cereal?: number; varanda?: number; snow?: number }
export interface Comeco { visitas: Visita[]; ritmo: Ritmo; /** Cada compra, com o minuto de jogo e a sucata que sobrou. */ diario: { minuto: number; nota: string; sucata: number }[]; /** Minutos em que o jogador só esperou, dois segundos cada. */ ocioso: number[]; /** Dia em que as 20.000 bolinhas da prefeitura 3 ficaram juntas. */ prefeitura3: number | null; /** O maior tempo, em segundos, sem nada para fazer antes da varanda. */ vazio: number; cidade: Cidade }
/** Segundos que cada ação toma do jogador, medidos com folga. */
const DEMORA = { catar: 2.4, cavar: 1.6, estrago: 16, conserto: 9, recolher: 1.2, construir: 9, melhorar: 5, aba: 8, corda: 7, comprar: 6, martelada: 0.7, oficina: 7, fabricar: 8, gesto: 11, escolher: 8, carta: 8, comodo: 4, olhar: 20, esperar: 2 };

/** Partidas nas horas pedidas. `primeira` é quantos minutos dura a primeira; as outras acabam quando não há mais o que valha a pena, ou no `limite`.
 *  `mansa` é a parte do tempo que se vai em ler, olhar e se distrair: 0 é um apressado, 0,35 é o jogador de referência, 0,7 é quem brinca com tudo. */
export function simularComeco({ dias = 4, horas = [8, 19.5] as readonly number[], semente = 7, primeira = 15, limite = 10, melhora = true, conserta = true, corda = true, mansa = 0.35 } = {}): Comeco {
  const zero = 1_700_000_000_000, c = novaCidade('teste', 'Teste', zero + horas[0] * HORA, semente), visitas: Visita[] = [], ritmo: Ritmo = {};
  const diario: Comeco['diario'] = [], ocioso: number[] = [];
  let prefeitura3: number | null = null, jogado = 0, vazio = 0, semNada = 0;
  for (let d = 0; d < dias; d++) for (const [i, h] of horas.entries()) {
    const inicio = zero + d * DIA + h * HORA, fim = inicio + (d || i ? limite : primeira) * MINUTO, v: Visita = { dia: d + 1, hora: h, minutos: 0, sucata: 0, bolinhas: 0, predios: 0, moradores: 0, consertos: 0, remendos: 0, catada: -c.catada, ganhas: -c.ganhas, fez: [] };
    let agora = inicio;
    passar(c, agora, false); abrir(c);
    if (!c.prefeito) eleger(c, 'robo');
    const antes = jogado, conta = (k: keyof Ritmo, foi: boolean) => { if (foi && ritmo[k] === undefined) ritmo[k] = jogado + (agora - inicio) / MINUTO; };
    const gastar = (s: number) => {
      for (let resta = s * (1 + mansa); resta > 0; resta--) { agora += Math.min(1, resta) * SEGUNDO; passar(c, agora, true); if (c.prefeitura === 1) { semNada = acoes(c).length ? 0 : semNada + 1; vazio = Math.max(vazio, semNada); } }
      const mora = (t: string) => c.moradores.some((m) => m.tipo === t), tem = (t: string) => predios(c).some((x) => x.predio.tipo === t);
      conta('oficina', c.temOficina); conta('robo', mora('robo')); conta('mina', tem('mineradora')); conta('urso', mora('urso')); conta('palhaco', mora('palhaco')); conta('carta', c.marcos.includes('primeiraCarta')); conta('quartel', tem('quartel')); conta('mecanico', mora('mecanico')); conta('soldado', c.tropa.length > 0); conta('torre', tem('torre')); conta('snow', c.snow.visitas > 0);
      conta('caixa', caixaCheia(c)); conta('sapato', !!c.areas.sapato); conta('cereal', !!c.areas.cereal); conta('varanda', c.prefeitura > 1);
    };
    const faz = (s: number, nota?: string) => { if (nota) { v.fez.push(nota); diario.push({ minuto: jogado + (agora - inicio) / MINUTO, nota, sucata: sucata(c) }); } gastar(s); };
    gastar(DEMORA.olhar);
    for (let parado = 0; agora < fim && parado < 6; ) {
      if (gente(c, faz)) { parado = 0; continue; }
      if (compras(c, melhora, faz)) { parado = 0; continue; }
      if (corda && c.maquina?.pronta && c.maquina.corda < 6 * HORA) { darCorda(c, 4); faz(DEMORA.corda); continue; }
      const porta = predios(c).find((x) => x.predio.guardado >= (abriga(x.predio) ? 3 : 8));
      if (porta) { recolher(c, porta.area, porta.lote); faz(DEMORA.recolher); continue; }
      const quebrado = quebrados(c).find((x) => podePagar(c, precoDoRemendo(x.predio)));
      if (quebrado) { const n = marteladas(quebrado.predio); remendar(c, quebrado.area, quebrado.lote); v.remendos++; faz(2 + n * DEMORA.martelada); continue; }
      const s = conserta ? c.oficina.find((x) => x.origem !== 'fabrica' && x.origem !== 'chegada') : undefined;
      if (s) { for (const e of faltaConsertar(s)) { consertar(c, s.id, e); gastar(DEMORA.estrago); } entregar(c, s.id); v.consertos++; faz(DEMORA.conserto); continue; }
      const quer = brinquedoSugerido(c), pede = quer ? falta(c, quer) : {}, vale = (x: { vale: number; feito: Material }) => x.vale + (pede[x.feito] ? 3 : 0), m = [...c.quintal.montinhos].sort((a, b) => vale(b) - vale(a))[0];
      if (m && (vale(m) > 1 || !c.monte.punhados)) { catar(c, m.id); faz(DEMORA.catar); parado = 0; continue; }
      if (snowPronta(c)) { const vem = planejar(c); if (vem.alvo) { const levou = roubar(c, vem.alvo); if (levou) v.fez.push(`snow levou ${levou.que} ${levou.quanto}`); } revirar(c); irEmbora(c, vem); faz(3); continue; }
      const tiro = precoDaRecarga(c);
      if (tiro && !protegida(c) && recarregar(c)) { faz(DEMORA.comprar); continue; }
      if (c.monte.punhados > 0 && (!filaCheia(c) || !conserta)) { cavar(c); faz(DEMORA.cavar); continue; }
      if (m) { catar(c, m.id); faz(DEMORA.catar); continue; }
      // depois da varanda, quem não tem o que fazer guarda o celular
      if (c.prefeitura > 1) parado++;
      ocioso.push(jogado + (agora - inicio) / MINUTO);
      faz(DEMORA.esperar);
    }
    jogado = antes + (agora - inicio) / MINUTO;
    Object.assign(v, { minutos: (agora - inicio) / MINUTO, sucata: sucata(c), bolinhas: c.bolinhas, predios: predios(c).length, moradores: c.moradores.length, catada: v.catada + c.catada, ganhas: v.ganhas + c.ganhas });
    visitas.push(v);
    if (prefeitura3 === null && c.bolinhas >= PREFEITURA[2].preco) prefeitura3 = 1 + (agora - zero) / DIA;
  }
  return { visitas, ritmo, diario, ocioso, prefeitura3, vazio, cidade: c };
}

/** Tudo o que é de morador: a oficina, a casa de quem espera, o último gesto, a carta e o brinquedo novo. */
function gente(c: Cidade, faz: (s: number, nota?: string) => void): boolean {
  if (!c.temOficina && construirOficina(c)) { faz(DEMORA.oficina, 'oficina'); return true; }
  if (c.eleicao) eleger(c, null);
  const b = c.esperando[0], casas = moradias(c).filter((x) => x.predio.morador === null && b && !trava(b, x.predio));
  if (b && casas.length) {
    // o jogador atento olha a carinha da casa antes de escolher
    const briga = (o: Erguido) => vizinhas(c, o).reduce((n, v) => { const q = c.moradores.find((m) => m.id === v.predio.morador); return n - (q ? valor(c, b, q) : 0); }, 0);
    // na primeira partida, o tutorial sugere pôr urso e palhaço lado a lado
    const onde = c.moradores.length < 3 ? casas[0] : casas.sort((x, y) => briga(x) - briga(y))[0];
    instalar(c, b.id, onde); faz(DEMORA.escolher); return true;
  }
  const s = c.oficina.find((x) => x.origem === 'fabrica' || x.origem === 'chegada');
  if (s) { for (const e of faltaConsertar(s)) consertar(c, s.id, e); entregar(c, s.id); faz(DEMORA.gesto); return true; }
  const k = c.cartas.find((x) => x.chamou && !x.lida);
  if (k) { ler(c, k.id); faz(DEMORA.carta); return true; }
  const t = brinquedoSugerido(c);
  if (t && !impedimento(c, t) && fabricar(c, t)) { faz(DEMORA.fabricar, t); return true; }
  for (const x of moradias(c)) for (const q of quebradosDaCasa(x.predio)) if (sucata(c) > 25 && consertarComodo(c, x, q)) { faz(DEMORA.comodo); return true; }
  return false;
}
/** Uma compra por vez, na ordem em que um jogador atento compraria. */
function compras(c: Cidade, melhora: boolean, faz: (s: number, nota?: string) => void): boolean {
  // com casa vazia e poucos moradores, a sucata é do próximo brinquedo
  if (c.moradores.length < 3 && brinquedoSugerido(c)) return false;
  const s = sugestao(c), livre = lotesLivres(c), chao = livre.find((x) => terraDeSucata(x.area)), nova = proximaCaixa(c);
  if (s && chao && construir(c, chao.area, chao.lote, s)) { faz(DEMORA.construir, s); return true; }
  if (!chao && nova && podeAbrirCaixa(c, nova) && abrirCaixa(c, nova)) { faz(DEMORA.aba, nova); return true; }
  if (subida(c)?.pronta) { const abriu = subirPrefeitura(c); if (abriu) { faz(DEMORA.aba, `prefeitura ${abriu.nivel}`); return true; } }
  if (melhora && maisVale(c, faz)) return true;
  if (c.prefeitura > 1) for (const f of Object.keys(FERRAMENTAS) as FerramentaId[]) if (c.bolinhas > FERRAMENTAS[f] * 3 && comprar(c, f)) { faz(DEMORA.comprar, f); return true; }
  return false;
}
/** Melhorias e casas novas, pelo que se paga mais depressa em cada moeda. Antes da varanda, só o que ajuda a chegar nela. */
function maisVale(c: Cidade, faz: (s: number, nota?: string) => void): boolean {
  const op: { preco: Preco; ganho: number; nota: string; faz: () => boolean }[] = [];
  const por = ({ area, lote, predio }: Erguido) => { const p = predio.quebrado ? null : precoDaMelhoria(c, area, predio); if (p) op.push({ preco: p, ganho: ganhoDaMelhoria(area, predio), nota: `${predio.tipo} ${predio.nivel + 1}`, faz: () => melhorar(c, area, lote) }); };
  if (!temMecanico(c)) return false;
  if (c.prefeitura === 1) {
    // guardar para a próxima construção vem antes: é o mesmo conselho que o jogo dá
    const x = melhoriaBoa(c); if (x) por(x);
  } else {
    for (const x of predios(c)) if (abriga(x.predio) ? x.predio.morador !== null : true) por(x);
    for (const x of moradias(c)) if (x.predio.tipo === 'barraco' && x.predio.morador !== null) op.push({ preco: { quanto: REFORMA, moeda: 'bolinhas' }, ganho: rendaDoNivel(x.area, x.predio.nivel) - rendaDoNivel(x.area, x.predio.nivel, 'barraco'), nota: 'reforma', faz: () => reformar(c, x.area, x.lote, 'papelao') });
    for (const x of lotesLivres(c)) if (!terraDeSucata(x.area)) op.push({ preco: precoDeConstruir(c, 'casa', x.area), ganho: BAIRROS[AREAS[x.area].bairro].renda, nota: 'casa', faz: () => !!construir(c, x.area, x.lote, 'casa') });
  }
  op.sort((a, b) => a.preco.quanto / a.ganho - b.preco.quanto / b.ganho);
  // dinheiro para a prefeitura já há: falta pôr construção no teto, a mais barata primeiro
  const s = subida(c);
  if (s && s.podePagar && s.tem < s.precisa) { const x = predios(c).filter((y) => !noTeto(c, y) && !y.predio.quebrado).map((y) => ({ y, p: precoDaMelhoria(c, y.area, y.predio) })).filter((y) => y.p && podePagar(c, y.p)).sort((a, b) => a.p!.quanto - b.p!.quanto)[0]?.y; if (x && melhorar(c, x.area, x.lote)) { faz(DEMORA.melhorar, `${x.predio.tipo} ${x.predio.nivel}`); return true; } }
  const alvo = PREFEITURA[2].preco, renda = Math.max(1, rendaPorHora(c));
  for (const o of op) {
    if (!podePagar(c, o.preco)) continue;
    // em bolinhas, o que demora mais para se pagar que a própria meta fica para depois
    if (o.preco.moeda === 'bolinhas' && o.preco.quanto / o.ganho > Math.max(8, ((alvo - c.bolinhas) / renda) * 1.1)) continue;
    if (o.faz()) { faz(DEMORA.melhorar, o.nota); return true; }
  }
  return false;
}
/** Quanto a melhoria acrescenta por hora, para comparar uma com a outra. */
function ganhoDaMelhoria(area: AreaId, p: Erguido['predio']): number {
  if (abriga(p)) return rendaDoNivel(area, p.nivel + 1, p.tipo) - rendaDoNivel(area, p.nivel, p.tipo);
  return p.tipo === 'mineradora' ? 40 : 20;
}

export interface Marco { prefeitura: number; dia: number; esperado: number }
/** A conta dos meses, da varanda em diante: casas, modelos, classes, melhorias, manutenção, forno e o que se perde pelo caminho.
 *  `classe` é quanto a cidade paga em média pela classe de quem mora nela; sobe com o tempo, porque quem vive feliz sobe de classe. */
export function simularJogo({ dias = 260, visitasPorDia = 2, perda = 0.2, salarios = 0.6 * RENDA.salarios, paciencia = 1.35 } = {}): { marcos: Marco[]; rendaFinal: number } {
  type Casa = { a: AreaId; n: number; m: keyof typeof MODELOS };
  const casas: Casa[] = Array.from({ length: 3 * LOTES_POR_CAIXA - 3 }, () => ({ a: 'encomenda' as AreaId, n: 3, m: 'papelao' as const })), marcos: Marco[] = [1, 2].map((p) => ({ prefeitura: p, dia: 1, esperado: PREFEITURA[p - 1].dia })), passo = 24 / visitasPorDia, modelos = Object.keys(MODELOS) as (keyof typeof MODELOS)[];
  let b = 60, pref = 2;
  const classe = (dia: number) => 0.8 + 0.5 * Math.min(1, dia / 20), cabem = () => CAIXAS.filter((a) => BAIRROS[AREAS[a].bairro].desde <= pref && !terraDeSucata(a));
  const renda = (dia: number) => casas.reduce((s, x) => s + rendaDoNivel(x.a, x.n, 'casa', x.m), 0) * classe(dia) * Math.max(0, 1 - (RENDA.manutencao * casas.length + salarios));
  for (let v = 0; v < dias * visitasPorDia; v++) {
    const dia = 1 + (v * passo) / 24, r = renda(dia);
    // metade fechado, menos o que os perigos levam; três horas de missões; e o forno de cacos
    b += r * RENDA.fechado * passo * (pref >= 4 ? 1 - perda : 1 - perda / 2) + r * CONSERTO.fila * 1.05 + (pref >= FORNO.desde ? r * FORNO.limite * 2 : 0);
    for (let k = 0; k < 600; k++) {
      const { maximo } = PREFEITURA[pref - 1], prox = PREFEITURA[pref], teto = (x: Casa) => x.n >= maximo, faltam = Math.ceil(SUBIR * (casas.length + 3)) - casas.filter(teto).length;
      if (prox && faltam <= 0 && b >= prox.preco) { b -= prox.preco; pref++; marcos.push({ prefeitura: pref, dia, esperado: prox.dia }); continue; }
      const op: { preco: number; ganho: number; faz: () => void }[] = [];
      for (const a of cabem()) if (casas.filter((x) => x.a === a).length < LOTES_POR_CAIXA) { op.push({ preco: precoDaCasa(a, 'papelao'), ganho: rendaDoNivel(a, 1), faz: () => casas.push({ a, n: 1, m: 'papelao' }) }); }
      const vistos = new Set<string>();
      for (const x of casas) {
        const id = `${AREAS[x.a].bairro}${x.n}${x.m}`; if (vistos.has(id)) continue; vistos.add(id);
        // até a prefeitura 2, a melhoria até o nível 3 sai em sucata, que a esta altura sobra
        if (!teto(x)) op.push({ preco: x.n < NIVEL.sucata && pref < SO_BOLINHAS ? 1 : precoDoNivel({ prefeitura: pref }, x.a, { tipo: 'casa', modelo: x.m }, x.n + 1).quanto, ganho: rendaDoNivel(x.a, x.n + 1, 'casa', x.m) - rendaDoNivel(x.a, x.n, 'casa', x.m), faz: () => { x.n++; } });
        // casa melhor pede morador de classe e cômodos: na conta grossa, só um terço das casas chega ao modelo mais caro
        const m = modelos[modelos.indexOf(x.m) + (x.m === 'papelao' ? 2 : 1)];
        if (m && MODELOS[m].desde <= pref && casas.filter((y) => y.m === m || modelos.indexOf(y.m) > modelos.indexOf(m)).length < casas.length * (m === 'lata' ? 0.6 : m === 'blocos' ? 0.45 : 0.3)) { let dif = precoDaCasa(x.a, m) - precoDaCasa(x.a, x.m); for (let n = 2; n <= x.n; n++) dif += precoDoNivel({ prefeitura: 9 }, x.a, { tipo: 'casa', modelo: m }, n).quanto - precoDoNivel({ prefeitura: 9 }, x.a, { tipo: 'casa', modelo: x.m }, n).quanto; op.push({ preco: dif, ganho: rendaDoNivel(x.a, x.n, 'casa', m) - rendaDoNivel(x.a, x.n, 'casa', x.m), faz: () => { x.m = m; } }); }
      }
      op.sort((x, y) => x.preco / x.ganho - y.preco / y.ganho);
      const melhor = op[0];
      if (!melhor || melhor.preco > b) break;
      const horasAteSubir = prox ? Math.max(0, prox.preco - b) / Math.max(1, renda(dia) * 0.6) : Infinity;
      if (faltam <= 0 && melhor.preco / melhor.ganho > horasAteSubir * paciencia + 24) break;
      b -= melhor.preco; melhor.faz();
    }
  }
  return { marcos, rendaFinal: renda(dias)  };
}
