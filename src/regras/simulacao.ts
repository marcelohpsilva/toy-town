// Joga sozinho para conferir o ritmo antes de um preço ir para a cidade de alguém.
// `simularComeco` usa as regras de verdade, ação por ação. `simularJogo` faz a conta grossa dos 180 dias, com as áreas que ainda não existem.
import { AREAS, CONSERTO, DIA, FERRAMENTAS, HORA, MINUTO, PREFEITURA, RENDA, SEGUNDO, SUBIR, type AreaId } from './precos.ts';
import { abrir, casas, cavar, comprar, consertar, construir, darCorda, derrubar, entregar, faltaConsertar, filaCheia, novaCidade, passar, precoDaCasa, recolher, rendaDoNivel, rendaPorHora, snowPronta, type Cidade } from './cidade.ts';
import type { FerramentaId } from './conteudo.ts';

export interface Visita { dia: number; hora: number; minutos: number; antes: number; bolinhas: number; casas: number; moradores: number; consertos: number; aluguel: number; daOficina: number; doMonte: number; comprou: string[] }
export interface Comeco { visitas: Visita[]; varandaEm: number | null; cidade: Cidade }
/** Segundos que cada ação toma do jogador, medidos com folga. */
const DEMORA = { cavar: 1.6, estrago: 16, conserto: 9, recolher: 1.2, construir: 7, corda: 7, comprar: 6, olhar: 25 };

/** Três dias (ou quantos forem) com partidas nas horas pedidas. */
export function simularComeco({ dias = 4, horas = [8, 19.5] as readonly number[], semente = 7, compra = true, conserta = true, corda = true } = {}): Comeco {
  const zero = 1_700_000_000_000, c = novaCidade('teste', 'Teste', zero + horas[0] * HORA, semente), visitas: Visita[] = [];
  let varandaEm: number | null = null;
  for (let d = 0; d < dias; d++) for (const h of horas) {
    const inicio = zero + d * DIA + h * HORA, v: Visita = { dia: d + 1, hora: h, minutos: 0, antes: 0, bolinhas: 0, casas: 0, moradores: 0, consertos: 0, aluguel: 0, daOficina: 0, doMonte: 0, comprou: [] };
    let agora = inicio;
    passar(c, agora, false); abrir(c);
    v.antes = c.bolinhas;
    const gastar = (s: number) => { agora += s * SEGUNDO; passar(c, agora, true); };
    gastar(DEMORA.olhar);
    for (let mexeu = true, k = 0; mexeu && k < 60; k++) {
      mexeu = false;
      for (const { area, lote, casa } of casas(c)) if (casa.guardado >= 3) { v.aluguel += recolher(c, area, lote); gastar(DEMORA.recolher); mexeu = true; }
      const vazio = c.areas.caixa!.findIndex((x) => !x);
      if (vazio >= 0 && (c.esperando.length || c.maquina?.pronta) && c.bolinhas >= precoDaCasa('caixa')) { construir(c, 'caixa', vazio, vazio % 2 ? 'carretel' : 'papelao'); gastar(DEMORA.construir); mexeu = true; }
      if (compra && vazio < 0) for (const f of Object.keys(FERRAMENTAS) as FerramentaId[]) if (!c.ferramentas.includes(f) && comprar(c, f)) { v.comprou.push(f); gastar(DEMORA.comprar); mexeu = true; }
      if (corda && c.maquina?.pronta && c.maquina.corda < 7 * HORA) { darCorda(c, 4); gastar(DEMORA.corda); mexeu = true; }
      if (snowPronta(c)) { v.doMonte += derrubar(c); gastar(3); mexeu = true; }
      const s = conserta ? c.oficina[0] : undefined;
      if (s) { for (const e of faltaConsertar(s)) { consertar(c, s.id, e); gastar(DEMORA.estrago); } const r = entregar(c, s.id); v.daOficina += r?.bolinhas ?? 0; v.consertos++; gastar(DEMORA.conserto); mexeu = true; continue; }
      if (c.monte.punhados > 0 && (!filaCheia(c) || !conserta)) { const a = cavar(c)!; if (a.que === 'bolinhas') v.doMonte += a.quantas; gastar(DEMORA.cavar); mexeu = true; }
    }
    v.minutos = (agora - inicio) / MINUTO; v.bolinhas = c.bolinhas; v.casas = casas(c).length; v.moradores = c.moradores.length;
    visitas.push(v);
    if (varandaEm === null && c.bolinhas >= PREFEITURA[1].preco) varandaEm = (agora - zero) / DIA;
  }
  return { visitas, varandaEm, cidade: c };
}

export interface Marco { prefeitura: number; dia: number; esperado: number }
/** A conta dos 180 dias: melhorias, áreas, manutenção, salários, missões, forno e um quinto da renda fechada perdido em catástrofes. */
export function simularJogo({ dias = 260, visitasPorDia = 2, perda = 0.2, salarios = 0.6 * RENDA.salarios, paciencia = 1.35 } = {}): { marcos: Marco[]; rendaFinal: number } {
  const niveis: Partial<Record<AreaId, number[]>> = { caixa: [] }, marcos: Marco[] = [{ prefeitura: 1, dia: 1, esperado: 1 }], passo = 24 / visitasPorDia;
  let b = 60, pref = 1;
  const todas = () => (Object.keys(niveis) as AreaId[]).flatMap((a) => niveis[a]!.map((n, i) => ({ a, n, i })));
  const renda = () => { const l = todas(); return l.reduce((s, x) => s + rendaDoNivel(x.a, x.n), 0) * Math.max(0, 1 - (pref > 1 ? RENDA.manutencao * l.length + salarios : 0)); };
  for (let v = 0; v < dias * visitasPorDia; v++) {
    const r = renda(), dia = 1 + (v * passo) / 24;
    // metade fechado, menos o que os perigos levam; três horas de missões; e o forno, que gira até seis horas de renda
    b += r * RENDA.fechado * passo * (pref >= 4 ? 1 - perda : pref >= 2 ? 1 - perda / 2 : 1) + r * CONSERTO.fila * 1.05 + (pref >= 3 ? Math.min(b, 6 * r) * 0.08 : 0);
    for (let k = 0; k < 400; k++) {
      const { maximo } = PREFEITURA[pref - 1], prox = PREFEITURA[pref], l = todas(), faltam = Math.ceil(SUBIR * l.length) - l.filter((x) => x.n >= maximo).length, cheias = (Object.keys(niveis) as AreaId[]).every((a) => niveis[a]!.length >= AREAS[a].lotes);
      if (prox && faltam <= 0 && l.length && b >= prox.preco) { b -= prox.preco; pref++; if (prox.abre) niveis[prox.abre] = []; marcos.push({ prefeitura: pref, dia, esperado: prox.dia }); continue; }
      // o que se paga mais depressa vem primeiro; o que demora mais que a próxima prefeitura fica para depois
      const op: { preco: number; ganho: number; faz: () => void }[] = [];
      for (const a of Object.keys(niveis) as AreaId[]) {
        if (niveis[a]!.length < AREAS[a].lotes) op.push({ preco: AREAS[a].preco, ganho: rendaDoNivel(a, 1), faz: () => niveis[a]!.push(1) });
        const i = niveis[a]!.reduce((m, n, j, t) => (n < maximo && (m < 0 || n < t[m]) ? j : m), -1);
        if (i >= 0) { const n = niveis[a]![i]; op.push({ preco: precoDaCasa(a, n + 1), ganho: rendaDoNivel(a, n + 1) - rendaDoNivel(a, n), faz: () => { niveis[a]![i] = n + 1; } }); }
      }
      op.sort((x, y) => x.preco / x.ganho - y.preco / y.ganho);
      const melhor = op[0];
      if (!melhor || melhor.preco > b) break;
      const horasAteSubir = prox ? Math.max(0, prox.preco - b) / Math.max(1, renda() * 0.6) : Infinity;
      if (cheias && faltam <= 0 && melhor.preco / melhor.ganho > horasAteSubir * paciencia + 24) break;
      b -= melhor.preco; melhor.faz();
    }
  }
  return { marcos, rendaFinal: renda() };
}
export { rendaPorHora };
