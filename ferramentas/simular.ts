// `npm run simular`: mostra o ritmo do começo e dos 180 dias. Rode sempre que mudar um preço.
import { simularComeco, simularJogo } from '../src/regras/simulacao.ts';

const n = (x: number) => Math.round(x).toLocaleString('pt-BR'), col = (x: string | number, t: number) => String(x).padStart(t);
for (const [nome, o] of [['Duas partidas por dia', {}], ['Uma partida por dia', { horas: [19.5], dias: 6 }], ['Três partidas por dia', { horas: [7.5, 13, 20] }], ['Sem comprar ferramenta', { compra: false }], ['Sem dar corda', { corda: false }], ['Muitas partidas curtas no primeiro dia', { horas: [18, 18.7, 19.5, 20.5, 21.5], dias: 2 }]] as const) {
  const r = simularComeco(o);
  console.log(`\n${nome}: junta 1.500 ${r.varandaEm ? `no dia ${(r.varandaEm + 1).toFixed(1)}` : 'só depois disso'}`);
  console.log('dia  hora  min  tinha   ficou  casas  mora  consertos  aluguel  oficina  monte  comprou');
  for (const v of r.visitas) console.log(col(v.dia, 3), col(v.hora, 5), col(v.minutos.toFixed(1), 4), col(n(v.antes), 6), col(n(v.bolinhas), 7), col(v.casas, 6), col(v.moradores, 5), col(v.consertos, 10), col(n(v.aluguel), 8), col(n(v.daOficina), 8), col(n(v.doMonte), 6), ' ', v.comprou.join(', '));
}
const j = simularJogo();
console.log('\n180 dias, conta grossa\nprefeitura  dia  escopo');
for (const m of j.marcos) console.log(col(m.prefeitura, 10), col(m.dia.toFixed(0), 4), col(m.esperado, 7));
console.log(`renda no fim: ${n(j.rendaFinal)} por hora`);
