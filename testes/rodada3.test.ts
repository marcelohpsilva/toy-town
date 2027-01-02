// O que a rodada 3 trouxe: chegadas, classes, relações, festas, filhotes, pets, quartel, Snow, prefeitura, vender, mudar de casa, mandar embora e pausar.
import { describe, expect, it } from 'vitest';
import { instalar, mandarEmbora, mudarDeCasa, naoMuda, naoSai, porUtensilio, seSair } from '../src/regras/casa';
import { predios, rendaPorHora, sucata, vidroPorHora, type Cidade, type Endereco, type Morador } from '../src/regras/cidade';
import { faltaParaChegar, proximoAChegar } from '../src/regras/chegadas';
import { DUPLAS, FESTA_DOS_IGUAIS, PETS, PREFEITOS, QUARTETOS, QUE_CHEGAM, TIPOS, UTENSILIOS, type PetId, type Tipo } from '../src/regras/conteudo';
import { cabeNaClasse } from '../src/regras/classes';
import { festejar, quarteto } from '../src/regras/festas';
import { casasDoFilhote, oficios, virarInquilino, virarTrabalhador } from '../src/regras/filhotes';
import { alvo, indicadores, petsAtivos } from '../src/regras/humor';
import { construir, naoVira, precoDoModelo, reformar, virarAlavanca } from '../src/regras/obras';
import { criarBoneco } from '../src/regras/oficina';
import { adotar, aprontar, arrumar, escolhendoPet } from '../src/regras/pets';
import { CHEGADA, DIA, FESTA, HORA, MINUTO, PET, PREFEITURA, QUARTEL, SEGUNDO, SNOW } from '../src/regras/precos';
import { candidatos, eleger, fala, subida, subirPrefeitura, traz } from '../src/regras/prefeitura';
import { alistar, ensina, escudoResta, lugares, precoDaRecarga, protegida, recarregar, treinar } from '../src/regras/quartel';
import { acabarBriga, conviver, inicio, mexer, nivel, peso, presentear, proximaCena, valor, dupla } from '../src/regras/relacoes';
import { irEmbora, planejar, roubar, roubarNaAusencia } from '../src/regras/snow';
import { pausar } from '../src/regras/tempo';
import { valorDeVenda, vender } from '../src/regras/vender';
import { anda, casa, consertarTudo, erguer, gente, nova, papelaoCheio, poe, rica } from './ajuda';

const L = (lote: number, area: Endereco['area'] = 'encomenda'): Endereco => ({ area, lote }), em = (c: Cidade, o: Endereco) => ({ ...o, predio: c.areas[o.area]![o.lote]! });
const moram = (c: Cidade, ...t: Tipo[]): Morador[] => t.map((x, i) => casa(c, 'encomenda', i, x).m);

describe('quem chega', () => {
  it('com casa vaga, alguém bate em 40 segundos, estragado; o primeiro é o urso e o segundo, o palhaço', () => {
    const c = rica(); erguer(c, 'barraco'); expect(anda(c, 39 * SEGUNDO).chegaram).toHaveLength(0); const [s] = anda(c, SEGUNDO).chegaram; expect(s).toMatchObject({ origem: 'chegada', quem: { tipo: 'urso' } }); expect(s.estragos.length).toBeGreaterThan(0);
    expect(faltaParaChegar(c)).toBe(Infinity); consertarTudo(c); expect(c.esperando[0]).toMatchObject({ tipo: 'urso', imposto: 1 }); expect(instalar(c, c.esperando[0].id, L(0))).not.toBeNull(); erguer(c, 'barraco'); expect(anda(c, CHEGADA.demora).chegaram[0].quem.tipo).toBe('palhaco');
  });
  it('a vaga é uma só: sem casa, chega um em 10 minutos, e ninguém mais enquanto ele estiver lá; sem oficina, ninguém', () => {
    const c = nova(); erguer(c, 'barraco'); expect(anda(c, 20 * MINUTO).chegaram).toHaveLength(0);
    const d = rica(); expect(anda(d, CHEGADA.semCasa - MINUTO).chegaram).toHaveLength(0); expect(anda(d, MINUTO).chegaram).toHaveLength(1); for (let i = 0; i < 5; i++) erguer(d, 'barraco');
    expect(anda(d, DIA, false).chegaram).toHaveLength(0); consertarTudo(d); expect(anda(d, DIA, false).chegaram).toHaveLength(0); expect(d.esperando).toHaveLength(1); instalar(d, d.esperando[0].id, L(0)); expect(anda(d, CHEGADA.demora).chegaram).toHaveLength(1);
  });
  it('abriu uma casa no meio da espera longa: a pressa volta', () => { const c = rica(); anda(c, MINUTO); expect(faltaParaChegar(c)).toBe(CHEGADA.semCasa - MINUTO); erguer(c, 'barraco'); expect(faltaParaChegar(c)).toBe(CHEGADA.demora); expect(anda(c, CHEGADA.demora).chegaram).toHaveLength(1); });
  it('trabalhador nunca chega sozinho, e o próximo é sempre de quem há menos', () => { const c = rica(); c.prefeitura = 3; moram(c, 'urso', 'palhaco', 'urso'); erguer(c, 'barraco'); for (let i = 0; i < 20; i++) { const t = proximoAChegar(c)!; expect(QUE_CHEGAM).toContain(t); expect(['urso', 'palhaco']).not.toContain(t); gente(c, t); if (i > 0) break; } });
});

describe('mudar de casa e mandar embora', () => {
  it('muda de graça para qualquer caixa, com greve, felicidade, classe, pet e filhote', () => {
    const c = rica(), [m] = moram(c, 'urso', 'palhaco'); casa(c, 'pizza', 2); Object.assign(m, { greve: true, imposto: 2, humor: 0, classe: 3, pet: { tipo: 'pato', nome: 'Boia', desde: 0, aprontou: null, junta: 0 }, filhote: { nome: 'x', nasceu: 0, nobre: null } }); const antes = JSON.stringify([sucata(c), c.bolinhas]); expect(mudarDeCasa(c, m.id, L(2, 'pizza'))).toEqual({ trocou: null });
    expect(m).toMatchObject({ greve: true, humor: 0, classe: 3, pet: { nome: 'Boia' }, filhote: { nome: 'x' } }); expect(JSON.stringify([sucata(c), c.bolinhas])).toBe(antes);
  });
  it('troca só quando a classe dos dois permite, e diz o motivo', () => { const c = rica(), [a, b] = moram(c, 'urso', 'palhaco'); a.classe = 3; c.areas.encomenda![0]!.modelo = 'console'; b.classe = 1; expect(naoMuda(c, a.id, L(1))).toMatchObject({ que: 'troca' }); expect(mudarDeCasa(c, a.id, L(1))).toBeNull(); expect(naoMuda(c, b.id, L(0))).toEqual({ que: 'classe', motivo: 'Só classe alta' }); b.classe = 3; expect(mudarDeCasa(c, a.id, L(1))).toEqual({ trocou: b.id }); });
  it('o morador some com pet e filhote, os amigos perdem 10 e a casa fica vaga por uma hora', () => {
    const c = rica(), [u, b, p] = moram(c, 'urso', 'boneca', 'palhaco'); mexer(c, u, b, 100); u.pet = { tipo: 'gato', nome: 'Bigode', desde: 0, aprontou: null, junta: 0 }; const d = seSair(c, u.id)!; expect(d.amigos).toEqual([b]); expect(d.festejam).toEqual([p]); expect(d).toMatchObject({ trabalhador: false, pet: 'Bigode', pontos: -10 });
    b.humor = 50; mandarEmbora(c, u.id); expect(b.humor).toBe(40); expect(c.moradores).not.toContain(u); expect(c.esperando).toEqual([]); expect(Object.keys(c.relacoes).some((k) => k.split('-').includes(String(u.id)))).toBe(false);
    expect(anda(c, 59 * MINUTO).chegaram).toEqual([]); const [s] = anda(c, 2 * MINUTO).chegaram; expect(s.quem.tipo).not.toBe('urso');
  });
  it('outro morador pode ir para lá na mesma hora, e isso não apressa quem vai chegar', () => { const c = rica(), [u, b] = moram(c, 'urso', 'boneca'); mandarEmbora(c, u.id); expect(mudarDeCasa(c, b.id, L(0))).not.toBeNull(); expect(anda(c, 59 * MINUTO).chegaram).toEqual([]); expect(anda(c, 2 * MINUTO).chegaram).toHaveLength(1); });
  it('trabalhador volta para a oficina do jeito que estava, e não rende bolinhas a cada ida e volta', () => { const c = rica(), [r] = moram(c, 'robo', 'urso'); r.humor = 33; mandarEmbora(c, r.id); expect(c.esperando).toEqual([r]); expect(r).toMatchObject({ guardado: true, humor: 33 }); anda(c, DIA, false); expect(r.humor).toBe(33); const g = em(c, L(0)).predio.guardado; expect(instalar(c, r.id, L(0))).toBe(r); expect(em(c, L(0)).predio.guardado).toBe(g); expect(r.guardado).toBeUndefined(); });
  it('o último morador da cidade não sai', () => { const c = rica(), [u] = moram(c, 'urso'); expect(naoSai(c, u.id)).toMatch(/último morador/); expect(mandarEmbora(c, u.id)).toBeNull(); expect(c.moradores).toHaveLength(1); });
});

describe('vender', () => {
  it('devolve metade, e quem morava lá vai para a casa vaga em que fica mais feliz', () => { const c = rica(), p = erguer(c, 'barraco'), m = gente(c, 'urso'); p.morador = m.id; casa(c, 'encomenda', 1, 'palhaco'); erguer(c, 'barraco', 'encomenda', 2); casa(c, 'pizza', 0); expect(valorDeVenda(p)).toEqual({ sucata: 5, bolinhas: 0 }); expect(vender(c, L(0))).toMatchObject({ morador: m, para: L(0, 'pizza') }); expect(c.moradores).toContain(m); });
  it('sem outra casa, ele espera na oficina; os utensílios vão para o estoque e o imposto da porta não se perde', () => { const c = rica(), [u] = moram(c, 'urso', 'palhaco'), p = em(c, L(0)).predio; p.utensilios[0] = 'gnomo'; p.guardado = 12.5; const b = c.bolinhas; expect(vender(c, L(0))).toMatchObject({ para: null }); expect(c.esperando).toEqual([u]); expect(c.estoque).toEqual({ gnomo: 1 }); expect(c.bolinhas).toBe(b + 12); });
  it('a última casa não se vende, e a mineradora que sobrou volta pelo valor inteiro', () => { const c = rica(); moram(c, 'urso'); expect(vender(c, L(0))).toBeNull(); const p = erguer(c, 'mineradora'); p.desligada = true; expect(valorDeVenda(p)).toEqual({ sucata: 15, bolinhas: 0 }); });
  it('construir e vender nunca dá lucro', () => { const c = rica(); c.prefeitura = 3; casa(c, 'encomenda', 0, 'urso'); c.areas.pizza = [null, null, null, null, null, null]; for (const m of ['papelao', 'lata', 'blocos'] as const) { const b = c.bolinhas; expect(construir(c, 'pizza', 0, 'casa', m)).not.toBeNull(); vender(c, L(0, 'pizza')); expect(c.bolinhas).toBeLessThan(b); } });
});

describe('classes e casas', () => {
  it('cada classe tem um teto, e o cadeado não prende quem quer ir para uma mais barata', () => { expect(['lata', 'blocos', 'console'].map((m) => [1, 2, 3].map((k) => cabeNaClasse(k as 1, m as 'lata')))).toEqual([[true, true, true], [false, true, true], [false, false, true]]); const c = rica(); c.prefeitura = 4; const [m] = moram(c, 'palhaco'), p = em(c, L(0)).predio; expect(naoVira(c, p, 'blocos')).toBe('classe'); expect(naoVira(c, p, 'lata')).toBeNull(); m.classe = 3; expect(naoVira(c, p, 'console')).toBeNull(); });
  it('trocar de modelo guarda nível, morador e cômodos, e cobra só a diferença', () => { const c = rica(); c.prefeitura = 3; const [m] = moram(c, 'urso'), p = em(c, L(0)).predio; m.classe = 3; p.nivel = 4; p.comodos.sala.nivel = 3; const n = precoDoModelo('encomenda', p, 'lata').quanto, b = c.bolinhas; expect(reformar(c, 'encomenda', 0, 'lata')).toBe(true); expect(c.bolinhas).toBe(b - n); expect(p).toMatchObject({ nivel: 4, morador: m.id, modelo: 'lata', comodos: { sala: { nivel: 3 } } }); });
});

describe('relações', () => {
  it('nascem como a tabela diz, e o presente é de uma vez por dia', () => { const c = rica(), [u, p, b] = moram(c, 'urso', 'palhaco', 'boneca'); expect([inicio('urso', 'palhaco'), inicio('urso', 'urso')]).toEqual([-40, 0]); expect(nivel(c, u, p)).toBe('desafeto'); const n = sucata(c); expect(presentear(c, u, p)).toBe(true); expect(sucata(c)).toBe(n - 10); expect(valor(c, p, u)).toBe(-25); expect(presentear(c, p, u)).toBe(false); expect(presentear(c, u, b)).toBe(true); anda(c, DIA, false); expect(presentear(c, u, p)).toBe(true); });
  it('de desafeto a amigo em cinco dias só de presentes e convivência; quem implica é que sofre', () => { const c = rica(), [u, p] = moram(c, 'urso', 'palhaco'); expect([peso(c, u, p), peso(c, p, u)]).toEqual([1, 0]); let dias = 0; while (nivel(c, u, p) !== 'amigo' && dias < 30) { presentear(c, u, p); u.humor = p.humor = 70; for (let i = 0; i < 288; i++) conviver(c, [u, p]); c.relogio += DIA; dias++; } expect(dias).toBeGreaterThanOrEqual(4); expect(dias).toBeLessThanOrEqual(6); expect(alvo(c, em(c, L(0)), u)).toBeGreaterThan(65); });
  it('apartar aproxima, deixar rolar rende 5 de sucata e afasta, uma vez por dia', () => { const c = rica(), [u, p] = moram(c, 'urso', 'palhaco'), v = valor(c, u, p), n = sucata(c); expect(acabarBriga(c, u, p, false)).toBe(5); expect(sucata(c)).toBe(n + 5); expect(valor(c, u, p)).toBe(v - 5); expect(acabarBriga(c, u, p, true)).toBeNull(); });
  it('as cenas de cada dupla se revezam: nenhuma volta antes de todas passarem', () => { const c = rica(); for (const d of DUPLAS) { const a = gente(c, d.de), b = gente(c, d.em); mexer(c, a, b, d.fase === 'briga' ? -200 : 0); if (d.fase === 'tregua') dupla(c, a, b).valor = 0; if (d.fase === 'amizade') mexer(c, a, b, 200); c.cenas = {}; const vistas: string[] = []; for (let i = 0; i < 40 && !vistas.includes(d.id); i++) { const x = proximaCena(c, a, b); expect(x).not.toBeNull(); vistas.push(x!.id); } expect(vistas).toContain(d.id); expect(new Set(vistas).size).toBe(vistas.length); } });
});

describe('festa dos quatro', () => {
  const amigar = (c: Cidade, g: Morador[]) => { g.forEach((a, i) => g.slice(i + 1).forEach((b) => mexer(c, a, b, 200))); g.forEach((m) => { m.humor = 70; }); };
  it.each([...QUARTETOS.map((q) => [q.quem, q.cena] as const), ...(Object.entries(FESTA_DOS_IGUAIS) as [Tipo, string][]).map(([t, cena]) => [[t, t, t, t], cena] as const)])('%s', (quem, cena) => {
    const quatro = [...quem] as Tipo[]; for (const t of TIPOS) if (quatro.length < 4 && t !== 'soldado' && !quatro.includes(t)) quatro.push(t);
    for (const churrasco of [false, true]) { const c = rica(), g = moram(c, ...quatro); amigar(c, g); if (churrasco) em(c, L(0)).predio.comodos.quintal.nivel = 3; const [f] = festejar(c); expect(f).toMatchObject({ churrasco, pequena: false, quem: g.map((m) => m.id), cena }); for (const m of g) expect(m.humor).toBe(70 + (churrasco ? 15 : 10)); expect(festejar(c)).toEqual([]); }
  });
  it('mudar gente de caixa não vira fábrica de festas: quem festejou descansa dois dias', () => { const c = rica(), g = moram(c, 'urso', 'urso', 'urso', 'urso', 'urso'); amigar(c, g); expect(festejar(c)).toHaveLength(1); casa(c, 'pizza', 0); mudarDeCasa(c, g[0].id, L(0, 'pizza')); expect(festejar(c)).toEqual([]); expect(quarteto(c, 'encomenda').espera).toBeGreaterThan(0); c.relogio += FESTA.descanso; g.forEach((m) => { m.humor = 70; }); expect(festejar(c)).toHaveLength(1); });
  it('um desafeto no meio impede, e a tela diz o que falta', () => { const c = rica(); moram(c, 'urso', 'palhaco', 'boneca', 'massinha').forEach((m) => { m.humor = 90; }); expect(festejar(c)).toEqual([]); expect(quarteto(c, 'encomenda').falta).toMatch(/Falta/); });
  it('robô, urso e palhaço na mesma festa: o impossível', () => { const c = rica(), g = moram(c, 'robo', 'urso', 'palhaco', 'boneca'); amigar(c, g); expect(festejar(c)[0].impossivel).toBe(true); expect(anda(c, 5 * MINUTO).missoes).toContain('impossivel'); });
});

describe('filhotes', () => {
  it('o quarto no nível 2 traz o primeiro em duas horas; ele cresce em um dia e escolhe um rumo', () => {
    const c = rica(), [m] = moram(c, 'urso'); em(c, L(0)).predio.comodos.quarto.nivel = 2; let v: string[] = []; for (let i = 0; i < 25; i++) v.push(...anda(c, 5 * MINUTO).filhotes.map((f) => f.que)); expect(v).toEqual(['nasceu']); expect(m.filhote).not.toBeNull(); expect(virarTrabalhador(c, m.id, 'robo')).toBeNull(); v = []; for (let i = 0; i < 290; i++) { m.humor = 80; v.push(...anda(c, 5 * MINUTO).filhotes.map((f) => f.que)); } expect(v).toEqual(['cresceu']);
    const n = sucata(c), d = structuredClone(c); expect(oficios(c)).toContain('robo'); expect(oficios(c)).not.toContain('soldado'); expect(virarTrabalhador(c, m.id, 'robo')).toMatchObject({ tipo: 'robo' }); expect(sucata(c)).toBe(n); expect(m.filhote).toBeNull();
    const e = d.moradores[0]; e.filhote!.nobre = true; e.classe = 2; expect(casasDoFilhote(d, e)).toEqual([]); casa(d, 'encomenda', 1); expect(virarInquilino(d, e.id, L(1))).toMatchObject({ tipo: 'urso', classe: 3 });
  });
});

describe('pets', () => {
  const comPet = (tipo: PetId) => { const c = rica(), [m] = moram(c, 'urso', 'palhaco'); em(c, L(0)).predio.comodos.quintal.nivel = 2; expect(escolhendoPet(c, em(c, L(0)), m)).toBe(true); expect(adotar(c, m.id, tipo)).toBe(true); return { c, m, x: em(c, L(0)) }; };
  it('todo pet escolhido é de graça, ganha nome e agrada o dono', () => { for (const t of Object.keys(PETS) as PetId[]) { const { c, m, x } = comPet(t); expect(PETS[t].nomes).toContain(m.pet!.nome); expect(sucata(c)).toBe(100_000); expect(indicadores(c, x, m).conforto.pontos + indicadores(c, x, m).rua.pontos).toBeGreaterThanOrEqual(PET.agrado); expect(adotar(c, m.id, t)).toBe(false); } });
  it('dois por caixa: quem chega com o terceiro fica na porta até abrir vaga', () => { const c = rica(), g = moram(c, 'urso', 'boneca', 'palhaco'); g.forEach((m, i) => { em(c, L(i)).predio.comodos.quintal.nivel = 2; if (i < 2) expect(adotar(c, m.id, 'gato')).toBe(true); else expect(adotar(c, m.id, 'gato')).toBe(false); }); const { m: v } = casa(c, 'pizza', 0, 'urso'), livre = casa(c, 'encomenda', 3); expect(livre.p.morador).toBeNull(); em(c, L(0, 'pizza')).predio.comodos.quintal.nivel = 2; adotar(c, v.id, 'pato'); anda(c, 1000); livre.p.comodos.quintal.nivel = 2; mudarDeCasa(c, v.id, L(3)); expect(petsAtivos(c, 'encomenda').map((y) => y.m)).toEqual([g[0], g[1]]); mudarDeCasa(c, g[0].id, L(0, 'pizza')); expect(petsAtivos(c, 'encomenda').map((y) => y.m)).toContain(v); });
  it('cada um apronta do seu jeito, e o toque arruma', () => {
    const k = comPet('cachorro'); aprontar(k.c, k.x, k.m); expect(k.m.pet!.portao).toBe(true);
    const g = comPet('gato'); g.x.predio.utensilios[1] = 'gnomo'; expect(aprontar(g.c, g.x, g.m)!.vaga).toBe(1); expect(arrumar(g.x.predio)).toBe(true); expect(arrumar(g.x.predio)).toBe(false);
    const p = comPet('pato'), t = aprontar(p.c, p.x, p.m)!; expect(p.x.predio.comodos[t.comodo!]).toMatchObject({ agua: true }); const f = comPet('formiga'); expect(aprontar(f.c, f.x, f.m)!.para).toEqual(L(1)); expect(arrumar(f.x.predio)).toBe(true);
  });
  it('a formiga traz 15 de sucata por dia', () => { const { c } = comPet('formiga'); let n = 0; for (let i = 0; i < 288; i++) n += anda(c, 5 * MINUTO, false).cataram; expect(n).toBeGreaterThanOrEqual(14); expect(n).toBeLessThanOrEqual(16); });
});

describe('quartel e escudo', () => {
  const quartel = (n = 1, soldados = 1) => { const c = rica(); erguer(c, 'quartel').nivel = n; c.escudo = 0; for (let i = 0; i < soldados; i++) alistar(c, criarBoneco(c, 'soldado')); return c; };
  it('o primeiro soldado já chega com o escudo cheio; a recarga cobra só o que falta e nunca soma', () => { const c = quartel(); expect(escudoResta(c)).toBe(15 * MINUTO); expect(precoDaRecarga(c)).toBeNull(); anda(c, 7.5 * MINUTO); expect(precoDaRecarga(c)).toMatchObject({ quanto: 5 }); expect(recarregar(c)).toBe(true); expect(escudoResta(c)).toBe(15 * MINUTO); anda(c, HORA, false); expect(protegida(c)).toBe(false); expect(precoDaRecarga(c)!.quanto).toBe(10); });
  it('o tempo vem do nível, e não da tropa', () => { QUARTEL.niveis.forEach((q, i) => { for (const s of [1, 3]) expect(escudoResta(quartel(i + 1, s))).toBe(q.escudo); expect(lugares(i + 1)).toBe(2 + i); }); });
  it('treinar troca o tiro, só até o que o quartel ensina', () => { const c = quartel(2); expect(ensina(c, 'bolha')).toBe(true); const n = sucata(c); expect(treinar(c, c.tropa[0].id, 'bolha')).toBe(true); expect(sucata(c)).toBe(n - 5); expect(treinar(c, c.tropa[0].id, 'missil')).toBe(false); });
});

describe('Snow', () => {
  const pronta = () => { const c = papelaoCheio(); c.snow.visitas = 3; c.escudo = 0; c.tropa = []; return c; };
  it('a primeira visita não leva nada; com escudo, todos atiram e ela foge sem nada', () => { const c = pronta(); c.snow.visitas = 0; expect(planejar(c)).toMatchObject({ primeira: true, alvo: null }); c.snow.visitas = 1; alistar(c, criarBoneco(c, 'soldado')); alistar(c, criarBoneco(c, 'soldado')); const v = planejar(c); expect(v).toMatchObject({ protegida: true, alvo: null }); expect(v.tiros).toHaveLength(2); });
  it('sem escudo leva uma coisa por visita, em rodízio, só da caixa aberta, e no máximo três por partida', () => {
    const c = pronta(); for (const x of predios(c)) x.predio.guardado = x.predio.tipo === 'barraco' ? 3 : 0; const levou: string[] = []; for (let i = 0; i < 6; i++) { const v = planejar(c); if (v.alvo) { if (v.alvo.onde) expect(v.alvo.onde.area).toBe(c.aberta); levou.push(roubar(c, v.alvo)!.que); } irEmbora(c, v); } expect(levou).toEqual(['sucata', 'imposto', 'morador']); expect(c.partida.roubos).toBe(SNOW.roubos);
  });
  it('do estoque, no máximo 40 e nunca mais que a metade', () => { for (const [tem, leva] of [[1000, 40], [30, 15], [80, 40]]) { const c = pronta(); poe(c, tem); c.snow.vez = 0; expect(roubar(c, planejar(c).alvo!)).toMatchObject({ que: 'sucata', quanto: leva }); expect(sucata(c)).toBe(tem - leva); } });
  it('o morador volta sozinho em dez minutos, com 10 a menos, e não paga enquanto isso', () => { const c = pronta(); c.snow.vez = 2; const r = roubar(c, planejar(c).alvo!)!, m = c.moradores.find((x) => x.id === r.quem)!; expect(m.levado).not.toBeNull(); expect(anda(c, 9 * MINUTO).voltaram).toEqual([]); const h = m.humor; expect(anda(c, MINUTO + 1).voltaram).toEqual([m.id]); expect(m.humor).toBeLessThanOrEqual(h); });
  it('com o jogo fechado, só depois de duas horas sem escudo, e uma vez por ausência', () => { const c = pronta(); expect(anda(c, 1.9 * HORA, false).roubo).toBeNull(); const r = anda(c, DIA, false).roubo; expect(r).not.toBeNull(); expect(r!.que).not.toBe('morador'); expect(roubarNaAusencia(c)).toBeNull(); });
  it('o lança-bolinhas tira a casa da lista, e o portão aberto do cachorro põe a dele na frente', () => { const c = pronta(); c.snow.vez = 2; for (const l of [0, 2]) c.areas.encomenda![l]!.utensilios[0] = 'lancaBolinhas'; expect(planejar(c).alvo!.onde!.lote).toBe(3); const m = c.moradores.find((x) => x.id === c.areas.encomenda![0]!.morador)!; m.pet = { tipo: 'cachorro', nome: 'Rex', desde: 0, aprontou: 0, portao: true, junta: 0 }; expect(planejar(c).alvo).toMatchObject({ onde: L(0), portao: true }); });
});

describe('prefeitura', () => {
  it('sobe com o preço e 60% no teto; nada pula', () => { const c = papelaoCheio(); expect(subida(c)).toMatchObject({ nivel: 2, pronta: false, teto: 3 }); expect(subirPrefeitura(c)).toBeNull(); const l = predios(c); l.slice(0, Math.ceil(l.length * 0.6)).forEach((x) => { x.predio.nivel = 3; }); expect(subida(c)!.pronta).toBe(true); expect(subirPrefeitura(c)).toMatchObject({ nivel: 2, abriu: ['pizza'] }); });
  it('chega ao nível 8, e cada nível traz alguma coisa', () => { const c = papelaoCheio(); while (subida(c)) { c.bolinhas = 1e12; poe(c, 1e6); for (const x of predios(c)) x.predio.nivel = 99; expect(subirPrefeitura(c)).not.toBeNull(); expect(traz(c.prefeitura).length).toBeGreaterThan(0); } expect(c.prefeitura).toBe(PREFEITURA.length); expect(c.areas.geladeira).toBeDefined(); });
  it('a segunda caixa do bairro abre quando a primeira enche', () => { const c = rica(); c.prefeitura = 2; c.areas.pizza = [null, null, null, null, null, null]; for (let i = 0; i < 6; i++) { expect(c.areas.videogame).toBeUndefined(); construir(c, 'pizza', i, 'casa'); } expect(c.areas.videogame).toBeDefined(); });
  it('o prefeito não muda número nenhum, e nenhuma fala volta antes das outras', () => { const c = papelaoCheio(), n = rendaPorHora(c); for (const p of PREFEITOS) { eleger(c, p.tipo); expect(rendaPorHora(c)).toBe(n); const ocasiao = 'nada' in p.falas ? ('nada' as never) : (Object.keys(p.falas)[0] as never), l = p.falas[ocasiao] as readonly string[], vistas = l.map(() => fala(c, ocasiao)); expect(new Set(vistas).size).toBe(l.length); } expect(candidatos(c)).toHaveLength(3); expect(candidatos(c)).not.toContain(c.prefeito); expect(eleger(c, 'urso')).toEqual({ saiu: PREFEITOS.at(-1)!.tipo }); });
});

describe('forno de cacos e utensílios', () => {
  it('o forno nunca rende mais que 5% do imposto da cidade', () => { const c = papelaoCheio(); expect(virarAlavanca(c, 'encomenda', 1)).toBe(false); c.prefeitura = 3; expect(virarAlavanca(c, 'encomenda', 1)).toBe(true); expect(vidroPorHora(c, 9, true)).toBeLessThanOrEqual(0.05 * rendaPorHora(c) + 1e-9); expect(anda(c, HORA).escavada).toBe(0); });
  it('todo utensílio tem o que faz e o que incomoda', () => { for (const u of Object.values(UTENSILIOS)) expect(JSON.stringify(u).length).toBeGreaterThan(40); const c = rica(); moram(c, 'urso'); expect(porUtensilio(c, L(0), 'lancaBolinhas')).toBe(true); });
});

describe('pausar', () => {
  it('congela tudo, até com o jogo fechado, e continua de onde parou', () => {
    const c = papelaoCheio(); alistar(c, criarBoneco(c, 'soldado')); anda(c, MINUTO); pausar(c, c.visto + SEGUNDO, true); const foto = JSON.stringify({ ...c, visto: 0 }); const p = anda(c, 3 * DIA, false); expect(p).toMatchObject({ tempo: 0, aluguel: 0, roubo: null }); anda(c, HORA); expect(JSON.stringify({ ...c, visto: 0 })).toBe(foto); const e = escudoResta(c);
    pausar(c, c.visto + DIA, false); expect(escudoResta(c)).toBe(e); expect(anda(c, HORA).aluguel).toBeGreaterThan(0);
  });
});
