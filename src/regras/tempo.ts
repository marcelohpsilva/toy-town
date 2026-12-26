// O relógio da cidade: o que rende, chega, cansa e quebra enquanto o tempo passa, com o jogo aberto ou fechado.
import { CONSERTO, CORDA, HORA, HUMOR, MONTE, PIRRACA, RENDA, SNOW } from './precos.ts';
import { cacamba, escavaPorHora, forca, moradias, predios, rendaDoPredio, type Boneco, type Cidade, type Erguido, type Endereco } from './cidade.ts';
import { cansar, proximaQuebra, quebrar } from './obras.ts';
import { enguicar, quebrarMaquina } from './oficina.ts';
import { passarQuintal } from './quintal.ts';
import { chamarOsBravos } from './correio.ts';
import { encenar, nadaVivido, viver, type Vivido } from './vida.ts';

export interface Passagem extends Vivido {
  /** Tempo que passou, bolinhas que chegaram às portas, sucata que caiu nas caçambas e a que os soldados puseram no bolso. */
  tempo: number; aluguel: number; escavada: number; trouxeram: number;
  /** Punhados que chegaram ao monte e se a corda acabou no caminho. */
  punhados: number; parou: boolean;
  enguicou: Boneco | null; quebraram: Endereco[];
}
/** Leva a cidade até `agora`. Imposto, humor e consertos andam igual com o jogo fechado; a mineradora rende menos, e os soldados de tampinha descansam. */
export function passar(c: Cidade, agora: number, aberto: boolean): Passagem {
  const tempo = Math.max(0, agora - c.visto), saida: Passagem = { tempo, aluguel: 0, escavada: 0, trouxeram: 0, punhados: 0, parou: false, enguicou: null, quebraram: [], ...nadaVivido() };
  c.visto = agora;
  if (!tempo) return saida;
  c.fora = aberto ? { tempo: 0, quebras: 0 } : { ...c.fora };
  // construção quebrada rende menos: o tempo anda de quebra em quebra, e passar de uma vez dá o mesmo que passar aos pedaços
  for (let resta = tempo; resta > 0; ) {
    const quebra: { quando: number; quem: Erguido | null } = proximaQuebra(c), ate = HUMOR.passo - (c.relogio % HUMOR.passo), passo = Math.min(resta, quebra.quando, ate);
    render(c, passo, aberto, saida);
    cansar(c, passo);
    c.relogio += passo;
    if (!aberto) c.fora.tempo += passo;
    if (passo === ate) viver(c, aberto, saida);
    if (quebra.quem && quebra.quando <= resta) { quebrar(c, quebra.quem); saida.quebraram.push({ area: quebra.quem.area, lote: quebra.quem.lote }); }
    resta -= passo;
  }
  if (aberto) encenar(c, tempo, saida);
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
  c.snow.espera = Math.max(0, c.snow.espera - tempo);
  return saida;
}
function render(c: Cidade, tempo: number, aberto: boolean, saida: Passagem): void {
  const h = tempo / HORA, n = predios(c).length;
  for (const { area, predio } of moradias(c)) { const veio = rendaDoPredio(c, area, predio, n) * h * (aberto ? 1 : RENDA.fechado); predio.guardado += veio; saida.aluguel += veio; }
  for (const { predio } of predios(c)) if (predio.tipo === 'mineradora') { const antes = predio.guardado; predio.guardado = Math.max(antes, Math.min(cacamba(predio.nivel), antes + escavaPorHora(predio.nivel, aberto) * forca(predio) * h)); saida.escavada += predio.guardado - antes; }
  saida.trouxeram += passarQuintal(c, tempo, aberto);
}
/** Começo de uma visita: a Snow volta a ter o que carregar. */
export function abrir(c: Cidade): void {
  c.partida = { cartas: 0, elogios: 0, pares: [], aberta: 0, proxima: PIRRACA.primeira };
  chamarOsBravos(c);
  c.snow.restam = SNOW.porVisita; c.snow.espera = Math.min(c.snow.espera, SNOW.espera * 0.4);
}
