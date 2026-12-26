// `npm run simular`: mostra o ritmo do começo e dos 180 dias. Rode sempre que mudar um preço.
import { simularComeco, simularJogo, type Ritmo } from '../src/regras/simulacao.ts';

const n = (x: number) => Math.round(x).toLocaleString('pt-BR'), col = (x: string | number, t: number) => String(x).padStart(t), min = (x?: number) => (x === undefined ? '   -' : x.toFixed(1)).padStart(5);
const meio = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const ESPERADO: [keyof Ritmo, string, string][] = [['oficina', 'Oficina', '1'], ['robo', 'Robô em casa', '3'], ['mina', 'Mineradora', '5'], ['urso', 'Urso', '9'], ['palhaco', 'Palhaço', '9'], ['carta', 'Primeira carta', '10'], ['quartel', 'Quartel', '13'], ['mecanico', 'Mecânico', '15'], ['caixa', 'Caixa cheia', '13'], ['aba1', 'Primeira aba', '15'], ['aba2', 'Segunda aba', ''], ['aba3', 'Terceira aba', ''], ['doze', '12 lotes ocupados', '30'], ['varanda', 'Varanda', '40']];
console.log('Minutos de jogo até cada marco (meio de 25 cidades)\n');
console.log(col('', 20), col('pedido', 7), col('referência', 11), col('apressado', 10), col('distraído', 10), col('sem melhorar', 13), col('em 3 partidas', 14));
const direto = { dias: 1, horas: [9], primeira: 60 };
const casos = [direto, { ...direto, mansa: 0 }, { ...direto, mansa: 0.7 }, { ...direto, melhora: false }, { dias: 1, horas: [9, 13, 20], primeira: 15, limite: 15 }].map((o) => Array.from({ length: 25 }, (_, i) => simularComeco({ ...o, semente: 3 + i * 101 })));
for (const [k, nome, pedido] of ESPERADO) console.log(nome.padEnd(20), col(pedido, 7), ...casos.map((l, i) => min(meio(l.map((r) => r.ritmo[k] ?? NaN))).padStart([11, 10, 10, 13, 14][i])));
console.log(`\nMaior tempo sem nada para fazer antes da varanda: ${Math.max(...casos.flat().map((r) => r.vazio))} s`);
for (const [nome, o] of [['Duas partidas por dia', { dias: 6 }], ['Uma partida por dia', { horas: [19.5], dias: 9 }], ['Três partidas por dia', { horas: [7.5, 13, 20], dias: 5 }]] as const) {
  const l = Array.from({ length: 9 }, (_, i) => simularComeco({ ...o, semente: 3 + i * 101 })), r = l[0], dias = l.map((x) => x.prefeitura3 ?? Infinity);
  console.log(`\n${nome}: junta as 20.000 bolinhas da prefeitura 3 no dia ${meio(dias).toFixed(1)}`);
  console.log('dia  hora  min  sucata  bolinhas  obras  mora  consertos  remendos  catou  ganhou  fez');
  for (const v of r.visitas) { const conta = new Map<string, number>(); for (const f of v.fez) conta.set(f, (conta.get(f) ?? 0) + 1); console.log(col(v.dia, 3), col(v.hora, 5), col(v.minutos.toFixed(0), 4), col(n(v.sucata), 7), col(n(v.bolinhas), 9), col(v.predios, 6), col(v.moradores, 5), col(v.consertos, 10), col(v.remendos, 9), col(n(v.catada), 6), col(n(v.ganhas), 7), ' ', [...conta].map(([f, q]) => (q > 1 ? `${q}× ${f}` : f)).join(', ')); }
}
const j = simularJogo();
console.log('\n180 dias, conta grossa\nprefeitura  dia  esperado');
for (const m of j.marcos) console.log(col(m.prefeitura, 10), col(m.dia.toFixed(0), 4), col(m.esperado, 9));
console.log(`renda no fim: ${n(j.rendaFinal)} por hora`);
