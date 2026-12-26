// A vida dos moradores, em passos de cinco minutos: humor, funções, cômodos que quebram, o mecânico, pirraças, desejos e cartas.
// O passo é contado na idade da cidade. Assim, uma noite inteira de uma vez dá o mesmo que a noite aos pedaços, com o jogo aberto ou fechado.
import { CARTAS_NUMEROS, CASA, DESEJO, DIA, FUNCAO, HORA, HUMOR, MINUTO, PAGA, PIRRACA, TURISTAS_DO_HOLOFOTE } from './precos.ts';
import { CARTAS, LISTA_DE_COMODOS, relacao, type ComodoId, type MissaoId, type Tipo } from './conteudo/index.ts';
import { clima, dado, impostoCobrado, marcar, pagar, quebradosDaCasa, receber, rendimento, type Carta, type Cidade, type Endereco, type Erguido, type Morador } from './cidade.ts';
import { cansouDeEsperar, conferir, elogiar, frase } from './correio.ts';
import { sortearDesejo } from './casa.ts';
import { alvo, pares, rua, tem, type Rua } from './humor.ts';
import { casasPerto } from './mapa.ts';
import { conferirMissoes } from './missoes.ts';

/** O que aconteceu e a cena pode querer mostrar. */
export interface Vivido {
  /** Sucata que os moradores trouxeram e bolinhas que o carrinho recolheu. */
  cataram: number; recolheram: number; turistas: number;
  quebraramComodos: { onde: Endereco; comodo: ComodoId; bravo: boolean }[];
  consertaram: { onde: Endereco; comodo: ComodoId; quem: number }[];
  pirracas: Pirraca[]; cartas: Carta[]; missoes: MissaoId[]; grevistas: number[];
}
/** `qual` 0 é a do desafeto; 1, a da segunda implicância. `estreia` é o bóing da primeira partida. */
export interface Pirraca { de: number; em: number; qual: 0 | 1; doeu: boolean; estreia?: boolean }
export const nadaVivido = (): Vivido => ({ cataram: 0, recolheram: 0, turistas: 0, quebraramComodos: [], consertaram: [], pirracas: [], cartas: [], missoes: [], grevistas: [] });

/** Um passo. `aberto` só importa para o chão do humor, para o limite de estragos da ausência e para quem é chamado à rua. */
export function viver(c: Cidade, aberto: boolean, v: Vivido): void {
  const r = rua(c), h = HUMOR.passo / HORA, parado = !aberto && c.fora.tempo > HUMOR.para;
  if (!r.quem.size) return;
  if (!parado) for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) animar(c, x, m, aberto, h, r, v); }
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) trabalhar(c, x, m, h, r, v); }
  consertos(c, r, v);
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) estragar(c, x, m, aberto, r, v); }
  if (!parado) for (const p of pares(c, r)) if (!p.de.greve && descansou(c, p.em) && dado(c, c.relogio, 'pirraca', p.de.id, p.em.id) < HUMOR.passo / (3 * HORA)) v.pirracas.push(pirracar(c, p.de, p.em));
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) desejar(c, x, m); }
  v.cartas.push(...conferir(c, aberto, r));
  v.missoes.push(...conferirMissoes(c, r));
}

function animar(c: Cidade, x: Erguido, m: Morador, aberto: boolean, h: number, r: Rua, v: Vivido): void {
  let a = alvo(c, x, m, r);
  // ninguém volta de viagem e encontra a cidade em greve
  if (!aberto) a = Math.max(a, Math.min(m.humor, HUMOR.piso));
  m.humor = m.humor < a ? Math.min(a, m.humor + HUMOR.sobe * h) : Math.max(a, m.humor - HUMOR.desce * h);
  const antes = m.greve;
  m.greve = m.greve ? m.humor <= HUMOR.volta : m.humor < HUMOR.greve;
  if (m.greve && !antes) v.grevistas.push(m.id);
}

function trabalhar(c: Cidade, x: Erguido, m: Morador, h: number, r: Rua, v: Vivido): void {
  const k = rendimento(m), inteiro = (porHora: number) => { m.junta += porHora * h * k; const n = Math.floor(m.junta + 1e-9); m.junta = Math.max(0, m.junta - n); return n; };
  if (m.tipo === 'robo' || m.tipo === 'soldado') v.cataram += receber(c, 'sucata', inteiro(FUNCAO[m.tipo] * (m.tipo === 'robo' ? parteDoRobo(c, m.id) : 1)));
  if (m.tipo === 'carrinho' && inteiro(1 / h)) for (const y of [x, ...casasPerto(c, x, FUNCAO.carrinho.casas, r.casas)]) { const n = Math.floor(y.predio.guardado + 1e-6); if (n > 0) { y.predio.guardado = Math.max(0, y.predio.guardado - n); v.recolheram += receber(c, 'bolinhas', n); } }
  // turistas: os do articulado vão atrás dele; os do holofote, atrás da luz. O varal espanta todos
  const porDia = tem(x.predio, 'varal') ? 0 : (m.tipo === 'articulado' ? FUNCAO.turista.porDia * Math.min(1, k) : 0) + (tem(x.predio, 'holofote') ? TURISTAS_DO_HOLOFOTE : 0);
  if (porDia && dado(c, c.relogio, 'turista', m.id) < (porDia * HUMOR.passo) / DIA) { v.turistas++; x.predio.guardado += FUNCAO.turista.horas * impostoCobrado(x.area, x.predio, m) * PAGA[clima(m)]; }
}

/** Quanto rende o robô que chegou nesta ordem: o segundo cata o que o primeiro deixou, e os outros, o que sobrou. */
export const rendeORobo = (ordem: number): number => FUNCAO.robos[Math.min(ordem, FUNCAO.robos.length - 1)];
export const parteDoRobo = (c: Cidade, id: number): number => rendeORobo(c.moradores.filter((m) => m.tipo === 'robo').findIndex((m) => m.id === id));

// ---------- o que quebra ----------
export function quebrarComodo(c: Cidade, x: Erguido, k: ComodoId): void { const q = x.predio.comodos[k]; q.quebrou = c.relogio; delete q.snow; x.predio.abalo = c.relogio; }
function estragar(c: Cidade, x: Erguido, m: Morador, aberto: boolean, r: Rua, v: Vivido): void {
  const p = x.predio;
  if ((p.abalo !== null && c.relogio - p.abalo < CASA.respiro) || (!aberto && c.fora.quebras >= CASA.ausencia)) return;
  const bravo = clima(m) === 'quebra', torta = m.tipo === 'mecanico' ? CASA.desgasteDoMecanico : 1;
  if (!bravo && dado(c, c.relogio, 'desgaste', m.id) >= (HUMOR.passo / CASA.desgaste) * torta) return;
  const semFormiga = !bravo && (tem(p, 'varal') || r.casas.some((y) => { const q = r.quem.get(y.predio); return q?.tipo === 'massinha' && !q.greve && casasPerto(c, y, FUNCAO.massinha.casas, r.casas).some((z) => z.predio === p); }));
  const l = LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou === null && !(semFormiga && k === 'quintal'));
  if (!l.length) return;
  const k = l[Math.floor(dado(c, c.relogio, 'qual', m.id) * l.length)];
  quebrarComodo(c, x, k);
  if (!aberto) c.fora.quebras++;
  v.quebraramComodos.push({ onde: { area: x.area, lote: x.lote }, comodo: k, bravo });
}

// ---------- o mecânico ----------
/** As casas que ele atende: as mais próximas da dele, e nunca a própria. */
export const alcanceDoMecanico = (c: Cidade, casa: Endereco, r: Rua = rua(c)): Erguido[] => casasPerto(c, casa, FUNCAO.mecanico.casas, r.casas);
/** Quantos dinossauros empurram a obra agora. */
export const pressa = (c: Cidade): number => 1 + FUNCAO.dinossauro.acelera * Math.min(FUNCAO.dinossauro.somam, c.moradores.reduce((s, m) => s + (m.tipo === 'dinossauro' ? rendimento(m) : 0), 0));
function consertos(c: Cidade, r: Rua, v: Vivido): void {
  const turma = r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m?.tipo === 'mecanico' ? [{ x, m }] : []; }), corre = turma.length ? pressa(c) : 1;
  for (const { x, m } of turma) {
    let minutos = HUMOR.passo * rendimento(m) * corre;
    const perto = alcanceDoMecanico(c, x, r), casa = (o: Endereco) => perto.find((y) => y.area === o.area && y.lote === o.lote);
    while (minutos > 1) {
      // a casa mudou, o jogador consertou antes ou ele mudou de rua: larga o serviço
      if (m.obra && casa(m.obra)?.predio.comodos[m.obra.comodo].quebrou == null) m.obra = null;
      if (!m.obra) {
        const livre = (y: Erguido) => quebradosDaCasa(y.predio).filter((k) => !turma.some((o) => o.m.obra?.area === y.area && o.m.obra.lote === y.lote && o.m.obra.comodo === k));
        // começa pela pior; no empate, pela mais perto
        const pior = perto.filter((y) => r.quem.has(y.predio) && livre(y).length).sort((a, b) => livre(b).length - livre(a).length)[0];
        if (!pior || !pagar(c, { quanto: CASA.conserto, moeda: 'sucata' })) break;
        m.obra = { area: pior.area, lote: pior.lote, comodo: livre(pior)[0], feito: 0 };
      }
      const y = casa(m.obra)!, dono = r.quem.get(y.predio), rancor = !!dono && relacao('mecanico', dono.tipo) > 0, precisa = FUNCAO.mecanico.comodo * (rancor ? FUNCAO.mecanico.desafeto : 1), anda = Math.min(minutos, (1 - m.obra.feito) * precisa);
      m.obra.feito += anda / precisa; minutos -= anda;
      if (m.obra.feito < 1 - 1e-9) break;
      // o remendo colorido fica até o jogador reformar o cômodo
      Object.assign(y.predio.comodos[m.obra.comodo], { quebrou: null, remendo: rancor ? 2 : 1 });
      v.consertaram.push({ onde: { area: y.area, lote: y.lote }, comodo: m.obra.comodo, quem: m.id });
      m.obra = null;
    }
  }
}
export const MINUTOS_POR_COMODO = FUNCAO.mecanico.comodo / MINUTO;

// ---------- pirraças ----------
const descansou = (c: Cidade, m: Morador): boolean => !m.sofreu || c.relogio - m.sofreu.quando >= PIRRACA.descanso;
/** Apronta. Tira humor no máximo uma vez por dia de cada vítima, e nunca quebra nada. */
export function pirracar(c: Cidade, de: Morador, em: Morador, estreia = false): Pirraca {
  const doeu = descansou(c, em);
  // com o jogo fechado vale o mesmo chão do humor
  if (doeu) { em.humor = Math.max(c.fora.tempo > 0 ? Math.min(em.humor, HUMOR.piso) : 0, em.humor - PIRRACA.tira); em.sofreu = { de: de.tipo, quando: c.relogio }; }
  const par = `${de.id}-${em.id}`; if (!c.partida.pares.includes(par)) c.partida.pares.push(par);
  return { de: de.id, em: em.id, qual: relacao(de.tipo, em.tipo) === 1 ? 1 : 0, doeu, ...(estreia ? { estreia } : {}) };
}

// ---------- desejos ----------
function desejar(c: Cidade, x: Erguido, m: Morador): void {
  if (cansouDeEsperar(c, m)) m.desejo = null;
  if (m.desejo || m.contente > c.relogio || dado(c, c.relogio, 'desejo', m.id) >= HUMOR.passo / DESEJO.acada) return;
  const q = sortearDesejo(c, x, CARTAS[m.tipo].desejos.map((d) => d.quer), dado(c, c.relogio, 'qual desejo', m.id));
  if (q) m.desejo = { quer: q, desde: c.relogio, inveja: null };
}

// ---------- o que o jogador vê acontecer ----------
/** Com o jogo aberto, a rua não espera o relógio: uma pirraça por par de desafetos em cada partida, a primeira carta com hora marcada e, às vezes, um elogio. */
export function encenar(c: Cidade, tempo: number, v: Vivido): void {
  const p = c.partida;
  p.aberta += tempo; p.proxima -= tempo;
  if (p.proxima > 0) return;
  p.proxima = PIRRACA.intervalo;
  const r = rua(c);
  if (estrear(c, v, r)) return;
  const falta = pares(c, r).filter((x) => !x.de.greve && !p.pares.includes(`${x.de.id}-${x.em.id}`)).sort((a, b) => relacao(b.de.tipo, b.em.tipo) - relacao(a.de.tipo, a.em.tipo))[0];
  if (falta && c.marcos.includes('primeiraCarta')) { v.pirracas.push(pirracar(c, falta.de, falta.em)); return; }
  const feliz = p.elogios < CARTAS_NUMEROS.elogios ? c.moradores.filter((m) => clima(m) === 'festa' && !c.cartas.some((k) => k.de === m.id)) : [];
  if (feliz.length) v.cartas.push(elogiar(c, feliz[Math.floor(dado(c, c.relogio, 'feliz') * feliz.length)]));
}
/** A primeira carta é roteirizada: o palhaço faz bóing, o urso acorda e escreve. Sem isso, a primeira partida acabaria sem a melhor parte. */
function estrear(c: Cidade, v: Vivido, r: Rua): boolean {
  if (c.marcos.includes('primeiraCarta')) return false;
  const gente = [...r.quem.values()], urso = gente.find((m) => m.tipo === 'urso'), palhaco = gente.find((m) => m.tipo === 'palhaco');
  if (!urso || !palhaco) return false;
  marcar(c, 'primeiraCarta');
  v.pirracas.push(pirracar(c, palhaco, urso, true));
  c.cartas = c.cartas.filter((k) => k.de !== urso.id);
  const lista = CARTAS.urso.contra.palhaco!, k: Carta = { id: c.proximo++, de: urso.id, elogio: false, motivos: ['pirraca'], texto: frase(c, 'urso', lista.slice(0, 1), 0, lista), culpa: 'palhaco', causa: 'vizinhos', desde: c.relogio, lida: false, chamou: true, injusta: false, presente: 0 };
  c.partida.cartas++; c.cartas.push(k); v.cartas.push(k);
  return true;
}
/** Força uma situação, para testar sem esperar dias. */
export function forcar(c: Cidade, que: 'festa' | 'normal' | 'quebra' | 'greve'): void { const h = { festa: 90, normal: 60, quebra: 30, greve: 10 }[que]; for (const m of c.moradores) { m.humor = h; m.greve = que === 'greve'; } conferir(c, true); }
export const quemBriga = (a: Tipo, b: Tipo): boolean => relacao(a, b) > 0 || relacao(b, a) > 0;
