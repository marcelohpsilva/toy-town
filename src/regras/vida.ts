// A vida dos moradores, em passos de cinco minutos: felicidade, funções, cômodos que quebram, o mecânico, pirraças, desejos, filhotes, festas e cartas.
// O passo é contado na idade da cidade. Assim, uma noite inteira de uma vez dá o mesmo que a noite aos pedaços, com o jogo aberto ou fechado.
import { RUMO, CARTAS_NUMEROS, CASA, COMODO, DESEJO, DIA, FUNCAO, HORA, HUMOR, MINUTO, PAGA, PASSEATA, PIRRACA, TURISTAS_DO_HOLOFOTE, type AreaId } from './precos.ts';
import { CARTAS, LISTA_DE_COMODOS, provoca, relacao, type ComodoId, type MissaoId, type Tipo } from './conteudo/index.ts';
import { ajuda } from './trabalho.ts';
import { caixasAbertas, casaDe, clima, dado, impostoCobrado, marcar, nivelInteiro, pagar, quebradosDaCasa, receber, rendimento, type Carta, type Cidade, type Endereco, type Erguido, type Morador } from './cidade.ts';
import { conferir, elogiar, frase, prazo, queixaDe, queixas, reclamar } from './correio.ts';
import { consertado, sortearDesejo } from './casa.ts';
import { subir } from './classes.ts';
import { festejar, type Festa } from './festas.ts';
import { ninar } from './filhotes.ts';
import { alvo, daCaixa, julgar, pares, petAtivo, petsAtivos, rua, tem, type Rua } from './humor.ts';
import { seguinte } from './mapa.ts';
import { conferirMissoes } from './missoes.ts';
import { carregar, travessura, type Travessura } from './pets.ts';
import { conviver, nivel, pirracou, temAparelho } from './relacoes.ts';

/** O que aconteceu e a cena pode querer mostrar. */
export interface Vivido {
  /** Sucata que os moradores trouxeram e bolinhas que o carrinho recolheu. */
  cataram: number; recolheram: number; turistas: number;
  quebraramComodos: { onde: Endereco; comodo: ComodoId; bravo: boolean }[];
  consertaram: { onde: Endereco; comodo: ComodoId; quem: number }[];
  pirracas: Pirraca[]; cartas: Carta[]; /** Cartas que acabaram porque o motivo acabou, e quem entrou em greve por uma carta vencida. */ resolvidas: Carta[]; venceram: number[]; missoes: MissaoId[];
  grevistas: number[]; subiram: number[]; filhotes: { quem: number; que: 'nasceu' | 'cresceu' }[]; festas: Festa[]; travessuras: Travessura[]; passeata: { area: AreaId; quem: number[] } | null;
}
/** `qual` 0 é a do desafeto; 1, a provocação leve de quem nem é desafeto: ninguém perde nada. `estreia` é o bóing da primeira partida. `gato`: ele encarou o vizinho, e ninguém perdeu nada. */
export interface Pirraca { de: number; em: number; qual: 0 | 1; doeu: boolean; estreia?: boolean; gato?: boolean }
export const nadaVivido = (): Vivido => ({ cataram: 0, recolheram: 0, turistas: 0, quebraramComodos: [], consertaram: [], pirracas: [], cartas: [], resolvidas: [], venceram: [], missoes: [], grevistas: [], subiram: [], filhotes: [], festas: [], travessuras: [], passeata: null });

/** Um passo. `aberto` só importa para começar greve, para o limite de estragos da ausência e para quem é chamado à rua. */
export function viver(c: Cidade, aberto: boolean, v: Vivido): void {
  const r = rua(c), h = HUMOR.passo / HORA;
  // o soldado mora no quartel e traz o dele, com o jogo aberto ou fechado
  for (const s of c.tropa) { s.junta += FUNCAO.soldado * h; const n = Math.floor(s.junta + 1e-9); s.junta = Math.max(0, s.junta - n); v.cataram += receber(c, 'sucata', n); }
  if (!r.quem.size) return;
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) { animar(c, x, m, aberto, h, r, v); if (subir(m)) v.subiram.push(m.id); } }
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) { trabalhar(c, x, m, h, r, v); v.cataram += receber(c, 'sucata', carregar(c, x, m, h, r)); } }
  consertos(c, r, v);
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (m) estragar(c, x, m, aberto, r, v); }
  for (const p of pares(c, r)) if (!temAparelho(c, p.de, p.em) && !p.de.greve && p.de.levado === null && p.em.levado === null && descansou(c, p.em) && dado(c, c.relogio, 'pirraca', p.de.id, p.em.id) < HUMOR.passo / (3 * HORA)) v.pirracas.push(pirracar(c, p.de, p.em));
  for (const a of caixasAbertas(c)) conviver(c, daCaixa(c, a, r).map((y) => y.m));
  for (const x of r.casas) { const m = r.quem.get(x.predio); if (!m) continue; desejar(c, x, m); const f = ninar(c, x, m); if (f) v.filhotes.push({ quem: m.id, que: f }); }
  v.festas.push(...festejar(c, r));
  const k = conferir(c, aberto, r); v.cartas.push(...k.novas); v.resolvidas.push(...k.resolvidas);
  v.missoes.push(...conferirMissoes(c, r));
}

/** O que é ruim derruba na hora; o que é bom sobe trinta pontos por hora. */
function animar(c: Cidade, x: Erguido, m: Morador, aberto: boolean, h: number, r: Rua, v: Vivido): void {
  const a = alvo(c, x, m, r);
  m.humor = m.humor < a ? Math.min(a, m.humor + HUMOR.sobe * h) : a;
  if (julgar(c, m, aberto) && m.greve) v.grevistas.push(m.id);
  if (m.pazes && (m.humor >= HUMOR.normal || m.humor >= a - 1e-6)) m.pazes = false;
}

function trabalhar(c: Cidade, x: Erguido, m: Morador, h: number, r: Rua, v: Vivido): void {
  const k = rendimento(m), inteiro = (porHora: number) => { m.junta += porHora * h * k; const n = Math.floor(m.junta + 1e-9); m.junta = Math.max(0, m.junta - n); return n; };
  if (m.tipo === 'robo') v.cataram += receber(c, 'sucata', inteiro(FUNCAO.robo * parteDoRobo(c, m.id)));
  // o carrinho cobra a caixa dele e a seguinte
  if (m.tipo === 'carrinho' && inteiro(1 / h)) { const outra = seguinte(c, x.area); for (const y of r.casas.filter((z) => z.area === x.area || z.area === outra)) { const n = Math.floor(y.predio.guardado + 1e-6); if (n > 0) { y.predio.guardado = Math.max(0, y.predio.guardado - n); v.recolheram += receber(c, 'bolinhas', n); } } }
  // turistas: os do articulado vão atrás dele; os do holofote, atrás da luz
  const porDia = m.levado !== null ? 0 : (m.tipo === 'articulado' ? FUNCAO.turista.porDia * Math.min(1, k) : 0) + (tem(x.predio, 'holofote') ? TURISTAS_DO_HOLOFOTE : 0);
  if (porDia && dado(c, c.relogio, 'turista', m.id) < (porDia * HUMOR.passo) / DIA) { v.turistas++; x.predio.guardado += FUNCAO.turista.horas * impostoCobrado(x.area, x.predio, m) * PAGA[clima(m)]; }
}

/** Quanto rende o robô que chegou nesta ordem: o segundo cata o que o primeiro deixou, e os outros, o que sobrou. */
export const rendeORobo = (ordem: number): number => FUNCAO.robos[Math.min(ordem, FUNCAO.robos.length - 1)];
export const parteDoRobo = (c: Cidade, id: number): number => rendeORobo(c.moradores.filter((m) => m.tipo === 'robo').findIndex((m) => m.id === id));

// ---------- o que quebra ----------
export function quebrarComodo(c: Cidade, x: Erguido, k: ComodoId): void { x.predio.comodos[k].quebrou = c.relogio; x.predio.abalo = c.relogio; }
/** De quanto em quanto tempo, em média, um cômodo desta casa se desgasta: é o telhado que manda. */
export const desgaste = (x: Erguido): number => COMODO.telhado[nivelInteiro(x.predio, 'telhado') - 1];
/** A praga de formigas não leva o almoço de quem tem varal, massinha na caixa ou uma parente em casa. */
export const semPraga = (c: Cidade, x: Erguido, r: Rua): boolean => tem(x.predio, 'varal') || daCaixa(c, x.area, r).some(({ x: y, m }) => y.predio !== x.predio && m.tipo === 'massinha' && !m.greve) || petsAtivos(c, x.area, r).some((y) => y.x.predio === x.predio && y.m.pet!.tipo === 'formiga');
function estragar(c: Cidade, x: Erguido, m: Morador, aberto: boolean, r: Rua, v: Vivido): void {
  const p = x.predio;
  if ((p.abalo !== null && c.relogio - p.abalo < CASA.respiro) || (!aberto && c.fora.quebras >= CASA.ausencia)) return;
  // em greve, ele não quebra nada: está ocupado com a placa
  const bravo = clima(m) === 'quebra', torta = m.tipo === 'mecanico' ? CASA.desgasteDoMecanico : 1;
  if (!bravo && dado(c, c.relogio, 'desgaste', m.id) >= (HUMOR.passo / desgaste(x)) * torta) return;
  const semFormiga = !bravo && semPraga(c, x, r);
  const l = LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou === null && !(semFormiga && k === 'quintal'));
  if (!l.length) return;
  const k = l[Math.floor(dado(c, c.relogio, 'qual', m.id) * l.length)];
  quebrarComodo(c, x, k);
  if (!aberto) c.fora.quebras++;
  v.quebraramComodos.push({ onde: { area: x.area, lote: x.lote }, comodo: k, bravo });
}

// ---------- o mecânico ----------
/** As casas que ele atende: todas da caixa onde mora, menos a própria. */
export const alcanceDoMecanico = (c: Cidade, casa: Endereco, r: Rua = rua(c)): Erguido[] => r.casas.filter((x) => x.area === casa.area && x.lote !== casa.lote);
/** Quantos dinossauros empurram a obra agora. */
export const pressa = (c: Cidade): number => 1 + FUNCAO.dinossauro.acelera * Math.min(FUNCAO.dinossauro.somam, c.moradores.reduce((s, m) => s + (m.tipo === 'dinossauro' ? rendimento(m) : 0), 0));
function consertos(c: Cidade, r: Rua, v: Vivido): void {
  const turma = r.casas.flatMap((x) => { const m = r.quem.get(x.predio); return m?.tipo === 'mecanico' ? [{ x, m }] : []; }), corre = turma.length ? pressa(c) : 1;
  for (const { x, m } of turma) {
    let minutos = HUMOR.passo * rendimento(m) * corre * (ajuda(c, x.area as AreaId, 'articulado') ? RUMO.carregador : 1);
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
      const y = casa(m.obra)!, dono = r.quem.get(y.predio), rancor = !!dono && nivel(c, m, dono) === 'desafeto', precisa = FUNCAO.mecanico.comodo * (rancor ? FUNCAO.mecanico.desafeto : 1), anda = Math.min(minutos, (1 - m.obra.feito) * precisa);
      m.obra.feito += anda / precisa; minutos -= anda;
      if (m.obra.feito < 1 - 1e-9) break;
      // o remendo colorido fica até o jogador reformar o cômodo
      consertado(y.predio, m.obra.comodo, rancor ? 2 : 1);
      v.consertaram.push({ onde: { area: y.area, lote: y.lote }, comodo: m.obra.comodo, quem: m.id });
      m.obra = null;
    }
  }
}
export const MINUTOS_POR_COMODO = FUNCAO.mecanico.comodo / MINUTO;

// ---------- pirraças ----------
const descansou = (c: Cidade, m: Morador): boolean => !m.sofreu || c.relogio - m.sofreu.quando >= PIRRACA.descanso;
/** Apronta. Tira felicidade no máximo uma vez por dia de cada vítima, e nunca quebra nada. O gato da casa encara, e a pirraça não dói. */
export function pirracar(c: Cidade, de: Morador, em: Morador, estreia = false, r: Rua = rua(c)): Pirraca {
  const leve = nivel(c, de, em) !== 'desafeto', casa = r.casas.find((x) => r.quem.get(x.predio) === em), gato = em.pet?.tipo === 'gato' && !!casa && petAtivo(c, casa, em, r), doeu = !leve && descansou(c, em) && !gato;
  if (doeu) { em.humor = Math.max(0, em.humor - PIRRACA.tira); em.sofreu = { de: de.tipo, quando: c.relogio }; }
  if (!leve) pirracou(c, de, em);
  const par = `${de.id}-${em.id}`; if (!c.partida.pares.includes(par)) c.partida.pares.push(par);
  return { de: de.id, em: em.id, qual: leve ? 1 : 0, doeu, ...(estreia ? { estreia } : {}), ...(gato ? { gato } : {}) };
}

// ---------- desejos ----------
function desejar(c: Cidade, x: Erguido, m: Morador): void {
  if (m.desejo && c.relogio - m.desejo.desde >= DESEJO.dura) m.desejo = null;
  if (m.desejo || m.contente > c.relogio || dado(c, c.relogio, 'desejo', m.id) >= HUMOR.passo / DESEJO.acada) return;
  const q = sortearDesejo(c, x, CARTAS[m.tipo].desejos.map((d) => d.quer), dado(c, c.relogio, 'qual desejo', m.id));
  if (q) m.desejo = { quer: q, desde: c.relogio, inveja: null };
}

// ---------- o que o jogador vê acontecer ----------
/** Com o jogo aberto, a rua não espera o relógio: uma pirraça por par de desafetos em cada partida, as cartas de tempos em tempos, uma travessura de pet e, às vezes, um elogio. */
export function encenar(c: Cidade, tempo: number, v: Vivido): void {
  const p = c.partida, r = rua(c);
  p.aberta += tempo; p.proxima -= tempo; p.carta -= tempo;
  // a festa começa na hora em que os quatro se acertam
  v.festas.push(...festejar(c, r));
  const parados = daCaixa(c, c.aberta, r).filter(({ m }) => m.greve), ultima = p.passeata[c.aberta];
  if (parados.length >= PASSEATA.quantos && (ultima === undefined || p.aberta - ultima >= PASSEATA.repete)) { p.passeata[c.aberta] = p.aberta; v.passeata = { area: c.aberta, quem: parados.map(({ m }) => m.id) }; }
  // quem tem do que reclamar espera a vez: nunca duas cartas juntas
  if (p.carta <= 0) { const k = podeReclamar(c, r) ? reclamar(c, r) : null; p.carta = k ? CARTAS_NUMEROS.intervalo : CARTAS_NUMEROS.tenta; if (k) { if (k.resta !== null && casaDe(c, k.de)?.area === c.aberta) k.chamou = true; v.cartas.push(k); } }
  if (p.proxima > 0) return;
  p.proxima = PIRRACA.intervalo;
  if (estrear(c, v, r)) return;
  // pet e vizinho se revezam: nenhum dos dois toma a partida inteira
  if (p.pets % 2 === 0) { const t = travessura(c, r); if (t) { p.pets++; v.travessuras.push(t); return; } } else p.pets++;
  const falta = pares(c, r).filter((x) => x.casaDe.area === c.aberta && !temAparelho(c, x.de, x.em) && !x.de.greve && x.de.levado === null && x.em.levado === null && !p.pares.includes(`${x.de.id}-${x.em.id}`))[0] ?? provocacoes(c, r).find((x) => !p.pares.includes(`${x.de.id}-${x.em.id}`));
  if (falta && c.marcos.includes('primeiraCarta')) { v.pirracas.push(pirracar(c, falta.de, falta.em, false, r)); return; }
  const feliz = p.elogios < CARTAS_NUMEROS.elogios ? c.moradores.filter((m) => clima(m) === 'festa' && !c.cartas.some((k) => k.de === m.id)) : [];
  const bom = feliz.length ? elogiar(c, feliz[Math.floor(dado(c, c.relogio, 'feliz') * feliz.length)]) : null; if (bom) v.cartas.push(bom);
}
/** Quem só provoca: uma cena leve entre vizinhos que não são desafetos, ou que deixaram de ser. Amigo não provoca. */
const provocacoes = (c: Cidade, r: Rua): { de: Morador; em: Morador }[] => { const l = daCaixa(c, c.aberta, r).map((y) => y.m).filter((m) => m.levado === null && !m.greve); return l.flatMap((de) => l.filter((em) => em !== de && !temAparelho(c, de, em) && (provoca(de.tipo, em.tipo) || relacao(de.tipo, em.tipo) > 0) && nivel(c, de, em) === 'neutro').map((em) => ({ de, em }))); };
/** Na primeira partida, a primeira queixa é a do urso, roteirizada. Sem os dois atores, qualquer um abre o correio depois de um tempo. */
const podeReclamar = (c: Cidade, r: Rua): boolean => c.marcos.includes('primeiraCarta') || (c.relogio > 15 * MINUTO && r.quem.size >= 3);
/** A primeira carta é roteirizada: o palhaço faz bóing, o urso acorda e escreve. Sem isso, a primeira partida acabaria sem a melhor parte. */
function estrear(c: Cidade, v: Vivido, r: Rua): boolean {
  if (c.marcos.includes('primeiraCarta')) return false;
  const gente = daCaixa(c, c.aberta, r).map((y) => y.m).filter((m) => m.levado === null), urso = gente.find((m) => m.tipo === 'urso'), palhaco = gente.find((m) => m.tipo === 'palhaco');
  if (!urso || !palhaco || queixaDe(c, urso.id) || queixas(c).length >= CARTAS_NUMEROS.abertas) return false;
  marcar(c, 'primeiraCarta');
  v.pirracas.push(pirracar(c, palhaco, urso, true, r));
  c.cartas = c.cartas.filter((k) => k.de !== urso.id || !!k.presente);
  const lista = CARTAS.urso.contra.palhaco!, k: Carta = { id: c.proximo++, de: urso.id, desde: c.relogio, texto: frase(c, 'urso', lista.slice(0, 1), 0, lista), lida: false, problema: 'vizinho', alvo: palhaco.id, comodo: null, resta: prazo(c), culpa: 'palhaco', injusta: false, chamou: true, elogio: false, presente: 0, ...(marcar(c, 'treino') ? { treino: true as const } : {}) };
  (urso.queixou ??= {}).vizinho = c.relogio; c.partida.cartas++; c.partida.carta = CARTAS_NUMEROS.intervalo; c.cartas.push(k); v.cartas.push(k);
  return true;
}
/** Força uma situação, para testar sem esperar dias. */
export function forcar(c: Cidade, que: 'festa' | 'normal' | 'quebra' | 'greve'): void { const h = { festa: 90, normal: 60, quebra: 30, greve: 10 }[que]; for (const m of c.moradores) { m.humor = h; m.pazes = false; if ((m.greve = que === 'greve')) m.imposto = Math.max(m.imposto, 1.7); } conferir(c, true); }
export const quemBriga = (a: Tipo, b: Tipo): boolean => relacao(a, b) > 0 || relacao(b, a) > 0;
