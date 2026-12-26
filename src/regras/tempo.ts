// O relógio da cidade: o que rende, chega, cansa e quebra enquanto o tempo passa, com o jogo aberto ou fechado.
import { CONSERTO, CORDA, HORA, MONTE, RENDA, SNOW } from './precos.ts';
import { cacamba, escavaPorHora, forca, moradias, predios, rendaDoPredio, type Boneco, type Cidade, type Erguido, type Endereco } from './cidade.ts';
import { cansar, proximaQuebra, quebrar } from './obras.ts';
import { enguicar, quebrarMaquina } from './oficina.ts';
import { passarQuintal } from './quintal.ts';

export interface Passagem {
  /** Tempo que passou, bolinhas que chegaram às portas, sucata que caiu nas caçambas e a que os soldados puseram no bolso. */
  tempo: number; aluguel: number; escavada: number; trouxeram: number;
  /** Punhados que chegaram ao monte e se a corda acabou no caminho. */
  punhados: number; parou: boolean;
  enguicou: Boneco | null; quebraram: Endereco[];
}
/** Leva a cidade até `agora`. Com o jogo fechado, aluguel e mineradora rendem menos e os soldados descansam; a máquina só depende da corda. */
export function passar(c: Cidade, agora: number, aberto: boolean): Passagem {
  const tempo = Math.max(0, agora - c.visto), saida: Passagem = { tempo, aluguel: 0, escavada: 0, trouxeram: 0, punhados: 0, parou: false, enguicou: null, quebraram: [] };
  c.visto = agora;
  if (!tempo) return saida;
  c.relogio += tempo;
  // construção quebrada rende menos: o tempo anda de quebra em quebra, e passar de uma vez dá o mesmo que passar aos pedaços
  for (let resta = tempo; resta > 0; ) {
    const quebra: { quando: number; quem: Erguido | null } = proximaQuebra(c), passo = Math.min(resta, quebra.quando);
    render(c, passo, aberto, saida);
    cansar(c, passo);
    if (quebra.quem && quebra.quando <= resta) { quebrar(c, quebra.quem); saida.quebraram.push({ area: quebra.quem.area, lote: quebra.quem.lote }); }
    resta -= passo;
  }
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
export function abrir(c: Cidade): void { c.snow.restam = SNOW.porVisita; c.snow.espera = Math.min(c.snow.espera, SNOW.espera * 0.4); }
