// Cartas, mecânico, pirraças, desejos, utensílios e missões.
import { describe, expect, it } from 'vitest';
import { consertarComodo, daParaReformar, instalar, mudarDeCasa, porUtensilio, precoDoComodo, reformarComodo } from '../src/regras/casa';
import { recomendado, sucata, type Cidade, type Endereco } from '../src/regras/cidade';
import { CARTAS, LISTA_DE_COMODOS, PERSONAGENS, TIPOS, UTENSILIOS, type Tipo } from '../src/regras/conteudo';
import { conferir, frase, ler } from '../src/regras/correio';
import { catalogo, construirOficina, fabricar, falta, impedimento } from '../src/regras/fabrica';
import { alvo, indicadores } from '../src/regras/humor';
import { casasPerto, distancia, vizinhas } from '../src/regras/mapa';
import { andamento } from '../src/regras/missoes';
import { entregar, faltaConsertar } from '../src/regras/oficina';
import { CARTAS_NUMEROS, DIA, FUNCAO, HORA, MINUTO, SEGUNDO } from '../src/regras/precos';
import { alcanceDoMecanico, quebrarComodo } from '../src/regras/vida';
import { anda, casa, consertarTudo, erguer, nova, papelaoCheio, poe, rica } from './ajuda';

const L = (lote: number, area: Endereco['area'] = 'encomenda'): Endereco => ({ area, lote }), em = (c: Cidade, o: Endereco) => ({ ...o, predio: c.areas[o.area]![o.lote]! });

describe('mapa', () => {
  it('vizinhança vale para os dois lados, com no máximo quatro casas', () => { const c = papelaoCheio(); for (const [a, l] of Object.entries(c.areas)) for (const [i, p] of l.entries()) if (p?.tipo === 'barraco') { const v = vizinhas(c, L(i, a as 'encomenda')); expect(v.length).toBeLessThanOrEqual(4); for (const x of v) expect(vizinhas(c, x).some((y) => y.predio === p)).toBe(true); } });
});

describe('oficina da aba', () => {
  it('custa 10 de qualquer sucata, e o começo paga a oficina, o barraco e o robô', () => {
    const c = nova(); expect(sucata(c)).toBe(40); expect(impedimento(c, 'robo')).toBe('oficina'); expect(construirOficina(c)).toBe(true); expect(construirOficina(c)).toBe(false); erguer(c, 'barraco'); expect(sucata(c)).toBe(20);
    // a construção não leva o metal que o robô vai precisar
    expect(impedimento(c, 'robo')).toBeNull(); const s = fabricar(c, 'robo')!; expect(sucata(c)).toBe(8); expect(s).toMatchObject({ origem: 'fabrica', quem: { cores: {}, enfeite: 'nenhum' } }); expect(faltaConsertar(s)).toHaveLength(1);
    consertarTudo(c); expect(c.esperando.map((b) => b.tipo)).toEqual(['robo']); expect(c.bolinhas).toBe(0); const m = instalar(c, c.esperando[0].id, L(0))!; expect(m).toMatchObject({ tipo: 'robo', humor: 65, imposto: 1 }); expect(c.esperando).toEqual([]);
  });
  it('a ficha diz quanto falta de cada tipo', () => { const c = nova(); c.temOficina = true; Object.assign(c.recursos, { metal: 4, pano: 0, plastico: 9 }); expect(falta(c, 'robo')).toEqual({ metal: 6 }); expect(impedimento(c, 'robo')).toBe('sucata'); expect(fabricar(c, 'robo')).toBeNull(); expect(c.recursos.metal).toBe(4); });
  it('cada um chega na sua hora', () => {
    const c = rica(), quem = () => catalogo(c).filter((x) => x.chegou).map((x) => x.tipo); expect(quem()).toEqual(['robo', 'urso', 'palhaco']); erguer(c, 'quartel'); expect(quem()).toContain('soldado'); expect(quem()).not.toContain('mecanico');
    c.areas.fundos = [null, null, null, null]; expect(quem()).toContain('mecanico'); c.prefeitura = 2; expect(quem()).toHaveLength(8); c.prefeitura = 3; expect(quem()).toHaveLength(10);
  });
  it('no banco cabem três, contando quem está na bancada', () => { const c = rica(); for (let i = 0; i < 3; i++) expect(fabricar(c, 'urso')).not.toBeNull(); expect(impedimento(c, 'urso')).toBe('banco'); consertarTudo(c); expect(impedimento(c, 'urso')).toBe('banco'); erguer(c, 'barraco'); instalar(c, c.esperando[0].id, L(0)); expect(impedimento(c, 'urso')).toBeNull(); });
  it('sair no meio do gesto não perde o brinquedo', () => { const c = rica(), s = fabricar(c, 'palhaco')!; expect(entregar(c, s.id)).toBeNull(); expect(c.oficina).toHaveLength(1); });
});

describe('cartas', () => {
  it('chega com humor baixo e só some acima de 55; ler não resolve', () => {
    const c = nova(), { m } = casa(c, 'encomenda', 0, 'urso'); m.humor = 44; const [k] = conferir(c, true); expect(k).toMatchObject({ de: m.id, motivos: ['humor'], chamou: true }); ler(c, k.id); expect(c.cartas).toHaveLength(1);
    m.humor = 54; conferir(c, true); expect(c.cartas).toHaveLength(1); m.humor = 55.1; conferir(c, true); expect(c.cartas).toHaveLength(0);
  });
  it('a de cômodo some com o conserto, a de pirraça em um dia', () => {
    const c = rica(), { m } = casa(c, 'encomenda', 0, 'boneca'), x = em(c, L(0)); quebrarComodo(c, x, 'telhado'); conferir(c, true); expect(c.cartas).toHaveLength(1); expect(consertarComodo(c, L(0), 'telhado')).toBe(true); expect(c.cartas).toHaveLength(0);
    m.sofreu = { de: 'massinha', quando: c.relogio }; conferir(c, true); expect(CARTAS.boneca.contra.massinha).toContain(c.cartas[0].texto); m.sofreu.quando -= CARTAS_NUMEROS.pirraca; conferir(c, true); expect(c.cartas).toHaveLength(0);
  });
  it('no máximo três interrompem por partida, e os mais bravos primeiro', () => { const c = papelaoCheio(); for (const [i, m] of c.moradores.entries()) m.humor = 20 + i; const n = conferir(c, true); expect(n).toHaveLength(c.moradores.length); expect(n.filter((k) => k.chamou).map((k) => k.de)).toEqual(c.moradores.slice(0, 3).map((m) => m.id)); });
  it('com o desafeto ao lado, perto de 7 em cada 10 culpam o desafeto, seja qual for o motivo', () => {
    let culpou = 0; const total = 400;
    for (let i = 0; i < total; i++) { const c = nova(i + 1); c.id = `c${i}`; const { m, p } = casa(c, 'encomenda', 0, 'urso'); casa(c, 'encomenda', vizinho(c), 'palhaco'); p.comodos.telhado.quebrou = 0; m.imposto = 2; c.relogio = i * HORA; const k = conferir(c, true).find((x) => x.de === m.id)!; expect(k.causa).toBe('imposto'); if (k.culpa === 'palhaco') { culpou++; expect(k.injusta).toBe(true); } }
    expect(culpou / total).toBeGreaterThan(0.62); expect(culpou / total).toBeLessThan(0.78);
  });
  it('sem desafeto por perto, a carta fala do problema de verdade', () => { for (const t of TIPOS) { const c = nova(), { m } = casa(c, 'encomenda', 0, t); m.imposto = 2; m.humor = 40; const k = conferir(c, true)[0]; expect(k.culpa).toBeNull(); expect(k.causa).toBe('imposto'); expect(CARTAS[t].imposto).toContain(k.texto); } });
  it('a mesma frase só volta depois que as outras daquele brinquedo tiverem saído', () => {
    const c = nova(), k = CARTAS.robo, todas = [...Object.values(k.contra).flat(), ...k.imposto, ...k.casa], saiu: string[] = []; for (let i = 0; i < todas.length; i++) saiu.push(frase(c, 'robo', k.imposto, (i * 0.37) % 1, todas)); expect(new Set(saiu).size).toBe(todas.length); expect(saiu).toContain(frase(c, 'robo', k.imposto, 0.5, todas));
  });
  it('na primeira partida o palhaço faz bóing, o urso acorda e escreve a carta combinada', () => {
    const c = rica(), a = casa(c, 'encomenda', 0, 'urso').m; casa(c, 'encomenda', 5, 'palhaco'); instalarDeNovo(c); let k; for (let s = 0; s < 40 && !k; s++) k = anda(c, SEGUNDO).cartas[0]; expect(k).toMatchObject({ de: a.id, culpa: 'palhaco', chamou: true }); expect(k!.texto).toMatch(/^BÓING às 3 da manhã/); expect(c.marcos).toContain('primeiraCarta');
  });
  it('quem está em festa às vezes manda um elogio com presente, no máximo um por partida', () => {
    const c = nova(), { m } = casa(c, 'encomenda', 0, 'boneca'); m.humor = 95; m.imposto = 0; const l = []; for (let s = 0; s < 900; s++) l.push(...anda(c, SEGUNDO).cartas.filter((k) => k.elogio)); expect(l).toHaveLength(1); const n = sucata(c); ler(c, l[0].id); ler(c, l[0].id); expect(sucata(c)).toBe(n + CARTAS_NUMEROS.presente);
  });
  it('dez cartas ou mais para cada um, todas curtas, e um segredo de estilo: ninguém escreve igual a outro', () => {
    const vistas = new Set<string>(); for (const t of TIPOS) { const k = CARTAS[t], l = [...Object.values(k.contra).flat(), ...k.imposto, ...k.casa, ...Object.values(k.comodo).flat(), ...k.desejos.map((d) => d.frase), ...k.rua, ...k.elogio, ...k.surdo]; expect(l.length).toBeGreaterThanOrEqual(10); expect(Object.keys(k.contra)).toEqual([PERSONAGENS[t].desafeto, PERSONAGENS[t].implica]); for (const f of l) { expect(f!.length).toBeLessThanOrEqual(95); expect(vistas.has(f!)).toBe(false); vistas.add(f!); } }
  });
});
function vizinho(c: Cidade): number { for (let l = 1; l < 6; l++) { const d = structuredClone(c); casa(d, 'encomenda', l, 'urso'); if (vizinhas(d, L(0)).length) return l; } throw new Error(); }
const instalarDeNovo = (c: Cidade) => { c.partida.proxima = CARTAS_NUMEROS.estreia; };

describe('o mecânico de blocos', () => {
  const rua = (quem: Tipo = 'boneca') => { const c = papelaoCheio(); c.moradores.forEach((m, i) => { m.tipo = i ? quem : 'mecanico'; m.imposto = PERSONAGENS[m.tipo].imposto === 'zero' ? 0 : 1; }); const casaDele = Object.entries(c.areas).flatMap(([a, l]) => l.map((p, i) => ({ ...L(i, a as 'encomenda'), predio: p! }))).find((x) => x.predio?.morador === c.moradores[0].id)!; return { c, casaDele, perto: alcanceDoMecanico(c, casaDele) }; };
  it('atende as oito casas mais próximas e nunca a própria', () => {
    const { c, casaDele, perto } = rua(); expect(perto).toHaveLength(8); expect(perto.some((x) => x.predio === casaDele.predio)).toBe(false); const longe = Math.max(...perto.map((x) => distancia(x, casaDele)));
    for (const x of casasPerto(c, casaDele, 99).slice(8)) expect(distancia(x, casaDele)).toBeGreaterThanOrEqual(longe);
    quebrarComodo(c, casaDele, 'cerca'); for (const x of perto) quebrarComodo(c, x, 'telhado'); const antes = sucata(c); let fez = 0; for (let i = 0; i < 24; i++) fez += anda(c, 5 * MINUTO, false).consertaram.filter((y) => y.comodo === 'telhado').length;
    expect(fez).toBe(8); expect(casaDele.predio.comodos.cerca.quebrou).not.toBeNull(); for (const x of perto) expect(x.predio.comodos.telhado).toMatchObject({ quebrou: null, remendo: 1 }); expect(sucata(c)).toBeLessThan(antes);
  });
  it('dez minutos por cômodo; na casa do desafeto, o dobro, e o remendo sai feio', () => {
    for (const [quem, minutos, remendo] of [['boneca', 10, 1], ['dinossauro', 20, 2]] as const) { const { c, perto } = rua(quem); if (quem === 'dinossauro') c.moradores.forEach((m) => { if (m.tipo === 'dinossauro') m.greve = true, m.humor = 5; }); quebrarComodo(c, perto[3], 'sala'); let t = 0; while (perto[3].predio.comodos.sala.quebrou !== null && t < 60) { anda(c, 5 * MINUTO); t += 5; } expect(t).toBe(minutos); expect(perto[3].predio.comodos.sala.remendo).toBe(remendo); }
  });
  it('sem sucata ele senta e espera; com sucata, volta', () => { const { c, perto } = rua(); poe(c, 0); quebrarComodo(c, perto[0], 'sala'); anda(c, 30 * MINUTO, false); expect(perto[0].predio.comodos.sala.quebrou).not.toBeNull(); poe(c, 5); anda(c, 10 * MINUTO); expect(perto[0].predio.comodos.sala.quebrou).toBeNull(); });
  it('o remendo colorido fica até o jogador reformar o cômodo', () => { const { c, perto } = rua(), o = { area: perto[0].area, lote: perto[0].lote }; perto[0].predio.comodos.sala.remendo = 1; anda(c, 3 * HORA); expect(perto[0].predio.comodos.sala.remendo).toBe(1); expect(reformarComodo(c, o, 'sala')).toMatchObject({ sucata: 10, bolinhas: 0, nivel: 2 }); expect(perto[0].predio.comodos.sala).toMatchObject({ nivel: 2, remendo: 0 }); });
  it('o dinossauro apressa a obra', () => { const { c, perto } = rua(); c.moradores.at(-1)!.tipo = 'dinossauro'; for (const x of perto) quebrarComodo(c, x, 'sala'); let n = 0; for (let i = 0; i < 8; i++) n += anda(c, 5 * MINUTO).consertaram.length; expect(n).toBeGreaterThan(4); expect(FUNCAO.dinossauro.acelera).toBe(0.25); });
});

describe('dentro da casa', () => {
  it('barraco reforma até o 2 só com sucata; casa vai até o 3 e pede horas de imposto', () => {
    const c = rica(); casa(c, 'encomenda', 0, 'boneca', 'barraco'); casa(c, 'encomenda', 1, 'boneca'); expect(reformarComodo(c, L(0), 'sala')).toEqual({ sucata: 10, bolinhas: 0, nivel: 2 }); expect(precoDoComodo(c, em(c, L(0)), 'sala')).toBeNull();
    expect(precoDoComodo(c, em(c, L(1)), 'sala')).toEqual({ sucata: 10, bolinhas: Math.round(2 * recomendado('encomenda', em(c, L(1)).predio, 'boneca')), nivel: 2 }); reformarComodo(c, L(1), 'sala'); expect(precoDoComodo(c, em(c, L(1)), 'sala')).toEqual({ sucata: 30, bolinhas: Math.round(8 * recomendado('encomenda', em(c, L(1)).predio, 'boneca')), nivel: 3 });
    c.bolinhas = 0; expect(daParaReformar(c, precoDoComodo(c, em(c, L(1)), 'sala')!)).toBe(false); expect(reformarComodo(c, L(1), 'sala')).toBeNull();
  });
  it('conserto na hora por 5 de sucata, e nunca pede bolinhas', () => { const c = nova(); casa(c, 'encomenda', 0, 'urso'); quebrarComodo(c, em(c, L(0)), 'quarto'); poe(c, 5); c.bolinhas = 0; expect(consertarComodo(c, L(0), 'quarto')).toBe(true); expect(sucata(c)).toBe(0); expect(consertarComodo(c, L(0), 'quarto')).toBe(false); });
  it('bravo, quebra um cômodo por dia; calmo, um a cada quatro, em média', () => {
    const conta = (humor: number, imposto: number) => { let n = 0; for (let k = 0; k < 6; k++) { const c = nova(k + 2); c.id = `q${k}`; const { m, p } = casa(c, 'encomenda', 0, 'urso'); m.imposto = imposto; for (let i = 0; i < 12 * 24 * 10; i++) { m.humor = humor; m.desejo = null; n += anda(c, 5 * MINUTO).quebraramComodos.length; for (const q of LISTA_DE_COMODOS) p.comodos[q].quebrou = null; } } return n / 60; };
    expect(conta(30, 1)).toBeCloseTo(1, 1); const calmo = conta(65, 1); expect(calmo).toBeGreaterThan(0.12); expect(calmo).toBeLessThan(0.32);
  });
  it('mudar é de graça, e com gente nas duas casas os dois trocam', () => { const c = rica(), a = casa(c, 'encomenda', 0, 'urso').m, b = casa(c, 'encomenda', 1, 'palhaco').m, antes = sucata(c); expect(mudarDeCasa(c, a.id, L(1))).toEqual({ trocou: b.id }); expect([em(c, L(0)).predio.morador, em(c, L(1)).predio.morador]).toEqual([b.id, a.id]); erguer(c, 'barraco', 'encomenda', 2); expect(mudarDeCasa(c, a.id, L(2))).toEqual({ trocou: null }); expect(em(c, L(1)).predio.morador).toBeNull(); expect(mudarDeCasa(c, a.id, L(2))).toBeNull(); expect(sucata(c)).toBeLessThan(antes); });
  it('separar os brigões levanta o alvo na mesma hora', () => { const c = rica(), { m } = casa(c, 'encomenda', 0, 'urso'); casa(c, 'encomenda', vizinho(c), 'palhaco'); const antes = alvo(c, em(c, L(0)), m); c.areas.varanda = Array.from({ length: 8 }, () => null); casa(c, 'varanda', 7); mudarDeCasa(c, m.id, L(7, 'varanda')); expect(alvo(c, em(c, L(7, 'varanda')), m)).toBe(antes + 15); });
});

describe('utensílios', () => {
  it('resolvem um problema criando outro', () => {
    const c = rica(), { m } = casa(c, 'encomenda', 0, 'urso'), v = casa(c, 'encomenda', vizinho(c), 'palhaco').m, meu = () => indicadores(c, em(c, L(0)), m), dele = () => indicadores(c, em(c, L(c.areas.encomenda!.findIndex((p) => p?.morador === v.id))), v);
    expect(porUtensilio(c, L(0), 'tapaOuvidos')).toBe(true); expect(meu().vizinhos.pontos).toBe(-7.5); expect(porUtensilio(c, L(0), 'gnomo')).toBe(true); expect(meu().rua.pontos).toBe(8); expect(dele().rua.pontos).toBe(-4); expect(porUtensilio(c, L(0), 'balde')).toBe(false); expect(porUtensilio(c, L(0), 'balde', 1)).toBe(true); expect(em(c, L(0)).predio.utensilios).toEqual(['tapaOuvidos', 'balde']);
    quebrarComodo(c, em(c, L(0)), 'telhado'); expect(meu().casa.pontos).toBe(0); c.relogio += DIA; expect(meu().casa.pontos).toBe(-8);
  });
  it('o que depende de coisa que ainda não existe não se fabrica', () => { const c = rica(); c.prefeitura = 3; casa(c, 'encomenda', 0, 'urso'); for (const u of ['placaSolar'] as const) { expect(UTENSILIOS[u].falta).toBeTruthy(); expect(porUtensilio(c, L(0), u)).toBe(false); } });
  it('atender o desejo alegra por dois dias; ignorar pesa depois de um', () => {
    const c = rica(), { m } = casa(c, 'encomenda', 0, 'urso'), conforto = () => indicadores(c, em(c, L(0)), m).conforto.pontos; m.desejo = { quer: { utensilio: 'tapaOuvidos' }, desde: c.relogio, inveja: null }; expect(conforto()).toBe(0); c.relogio += DIA; expect(conforto()).toBe(-10); porUtensilio(c, L(0), 'tapaOuvidos'); expect(m.desejo).toBeNull(); expect(conforto()).toBe(10); c.relogio += 2 * DIA; expect(conforto()).toBe(0);
  });
});

describe('missões', () => {
  it('paz armada: urso e palhaço vizinhos, os dois acima de 50 por um dia', () => { const c = nova(), a = casa(c, 'encomenda', 0, 'urso').m, b = casa(c, 'encomenda', vizinho(c), 'palhaco').m; let feita = false; for (let i = 0; i < 26 && !feita; i++) { a.humor = b.humor = 80; feita = anda(c, HORA).missoes.includes('pazArmada'); a.desejo = b.desejo = null; } expect(feita).toBe(true); expect(c.missoes.feitas.pazArmada).toBeDefined(); });
  it('coleção completa conta os tipos que moram na cidade', () => { const c = nova(); c.areas.varanda = Array.from({ length: 8 }, () => null); TIPOS.forEach((t, i) => casa(c, i < 6 ? 'encomenda' : 'varanda', i % 6, t)); expect(andamento(c, 'turmaCompleta')).toMatchObject({ tem: 10, de: 10 }); });
});
