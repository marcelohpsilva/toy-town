// O relógio da cidade: o que rende, chega, cansa e quebra enquanto o tempo passa, com o jogo aberto ou fechado.
import { CARTAS_NUMEROS, CONSERTO, CORDA, HORA, HUMOR, MONTE, PIRRACA, RENDA, SNOW } from './precos.ts';
import { conferirPorta, faltaParaChegar } from './chegadas.ts';
import { cacamba, escavaPorHora, forca, moradias, predios, rendaDoPredio, vidroPorHora, type Boneco, type Cidade, type Erguido, type Endereco } from './cidade.ts';
import { cansar, proximaQuebra, quebrar } from './obras.ts';
import { enguicar, quebrarMaquina } from './oficina.ts';
import { catarSozinhos, passarQuintal } from './quintal.ts';
import { chamarOsBravos, correr, queixas } from './correio.ts';
import { protegida } from './quartel.ts';
import { devolver, roubarNaAusencia, type Roubo } from './snow.ts';
import { encenar, nadaVivido, viver, type Vivido } from './vida.ts';
import type { Servico } from './cidade.ts';

export interface Passagem extends Vivido {
  /** Tempo que passou, bolinhas que chegaram às portas, sucata que caiu nas caçambas e a que os soldados puseram no bolso. */
  tempo: number; aluguel: number; escavada: number; trouxeram: number; /** Sucata que os robozinhos catadores acharam. */ doCatador: number;
  /** Punhados que chegaram ao monte e se a corda acabou no caminho. */
  punhados: number; parou: boolean;
  enguicou: Boneco | null; quebraram: Endereco[];
  /** Vidro que o forno derreteu, quem apareceu na porta, quem a Snow devolveu e o que ela levou com o jogo fechado. */
  vidro: number; chegaram: Servico[]; voltaram: number[]; roubo: Roubo | null;
}
/** Leva a cidade até `agora`. Imposto, felicidade e consertos andam igual com o jogo fechado; a mineradora rende menos. Pausada, a cidade só acerta a hora: nada anda.
 *  `lendo`: há uma carta aberta na tela. A cidade continua, mas o relógio das cartas espera. */
export function passar(c: Cidade, agora: number, aberto: boolean, lendo = false): Passagem {
  const tempo = Math.max(0, agora - c.visto), saida: Passagem = { tempo, aluguel: 0, escavada: 0, trouxeram: 0, doCatador: 0, punhados: 0, parou: false, enguicou: null, quebraram: [], vidro: 0, chegaram: [], voltaram: [], roubo: null, ...nadaVivido() };
  c.visto = agora;
  if (!tempo || c.pausada) { if (c.pausada) saida.tempo = 0; return saida; }
  c.fora = aberto ? { tempo: 0, quebras: 0, aberto: 0, roubo: false } : { ...c.fora };
  // casa que vagou desde a última conta já chama alguém
  conferirPorta(c);
  // construção quebrada rende menos: o tempo anda de quebra em quebra, e passar de uma vez dá o mesmo que passar aos pedaços
  for (let resta = tempo; resta > 0; ) {
    const quebra: { quando: number; quem: Erguido | null } = proximaQuebra(c), ate = HUMOR.passo - (c.relogio % HUMOR.passo), volta = Math.min(...c.moradores.map((m) => (m.levado === null ? Infinity : Math.max(0, m.levado - c.relogio)))), passo = Math.min(resta, quebra.quando, ate, faltaParaChegar(c), volta);
    render(c, passo, aberto, saida);
    cansar(c, passo);
    c.relogio += passo;
    if (!aberto) { c.fora.tempo += passo; if (!protegida(c)) c.fora.aberto += passo; }
    saida.voltaram.push(...devolver(c));
    const novo = conferirPorta(c); if (novo) saida.chegaram.push(novo);
    if (passo === ate) { viver(c, aberto, saida); if (!aberto) saida.roubo ??= roubarNaAusencia(c); }
    if (quebra.quem && quebra.quando <= resta) { quebrar(c, quebra.quem); saida.quebraram.push({ area: quebra.quem.area, lote: quebra.quem.lote }); }
    resta -= passo;
  }
  if (aberto) { if (!lendo) { const g = correr(c, tempo); saida.grevistas.push(...g); saida.venceram.push(...g); } encenar(c, tempo, saida); }
  c.expostos = c.expostos.filter((e) => e.ate > c.relogio);
  const m = c.maquina;
  if (m?.pronta && m.corda > 0) {
    const anda = Math.min(tempo, m.corda);
    m.corda -= anda; m.gasto += anda; m.rumo += anda / (aberto ? CORDA.punhadoAberto : CORDA.punhado);
    const n = Math.floor(m.rumo + 1e-9);
    m.rumo = Math.max(0, m.rumo - n);
    saida.punhados = Math.min(n, Math.max(0, MONTE.cabe - c.monte.punhados));
    c.monte.punhados += saida.punhados;
    saida.parou = m.corda <= 0;
    if (saida.parou && m.gasto >= CONSERTO.maquinaACada * CORDA.cheia) quebrarMaquina(c, m);
  }
  c.enguico -= tempo;
  if (c.enguico <= 0) saida.enguicou = enguicar(c);
  if (aberto) c.snow.espera = Math.max(0, c.snow.espera - tempo);
  return saida;
}
function render(c: Cidade, tempo: number, aberto: boolean, saida: Passagem): void {
  const h = tempo / HORA, n = predios(c).length;
  for (const { area, predio } of moradias(c)) { const veio = rendaDoPredio(c, area, predio, n) * h * (aberto ? 1 : RENDA.fechado); predio.guardado += veio; saida.aluguel += veio; }
  for (const { predio } of predios(c)) if (predio.tipo === 'mineradora' && !predio.desligada) {
    if (predio.forno) { const n = vidroPorHora(c, predio.nivel, aberto) * forca(predio) * h; predio.guardado += n; saida.vidro += n; continue; }
    const antes = predio.guardado; predio.guardado = Math.max(antes, Math.min(cacamba(predio.nivel), antes + escavaPorHora(predio.nivel, aberto) * forca(predio) * h)); saida.escavada += predio.guardado - antes;
  }
  saida.trouxeram += passarQuintal(c, tempo, aberto); saida.doCatador += catarSozinhos(c, tempo, aberto);
}
/** Começo de uma visita: um sossego, os mais bravos na rua, e a Snow só depois. */
export function abrir(c: Cidade): void {
  c.partida = { carta: CARTAS_NUMEROS.primeira, cartas: queixas(c).length,  elogios: 0, pares: [], aberta: 0, proxima: PIRRACA.primeira, roubos: 0, passeata: {}, pets: 0 };
  chamarOsBravos(c);
  c.snow.cartas = 0; c.snow.espera = Math.max(c.snow.espera, SNOW.sossego);
}
/** Congela a cidade inteira, ou solta. Fecha a conta antes: o que já rendeu fica. */
export function pausar(c: Cidade, agora: number, sim: boolean): Passagem { const p = passar(c, agora, true); c.pausada = sim; return p; }
