import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Bolinhas } from '../src/cena/cidade/bolinhas';
import { CenaCidade } from '../src/cena/cenas/cidade';
import type { Mundo } from '../src/cena/mundo';
import { Partida, type Ficha } from '../src/partida';
import { marcar, novaCidade, semComeco, type Boneco, type Cidade } from '../src/regras/cidade';
import type { Tipo } from '../src/regras/conteudo';
import { HORA } from '../src/regras/precos';
import { lerCidade } from '../src/regras/salvo';

const quem = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: `N${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' });
const nada = () => {};
/** A cidade em cena, com o mundo em volta de mentira: sem tela, sem som e com o relógio parado. */
function montar() {
  const partida = new Partida(), fichas: (Ficha | null)[] = [];
  partida.agora = () => 1e9;
  const m = {
    partida, anim: 'parado', quieto: true, som: null, reflexo: null, aCaminho: 0, gudes: new Bolinhas(null), snow: { raiz: new THREE.Group(), pronta: false },
    dizer: () => null, aoNotar: nada, recado: nada, pedirOficina: nada, estourarGudes: nada, pontoDoContador: () => new THREE.Vector3(), naTela: () => [0, 0], creditar: () => nada,
    abrirFicha: (f: Ficha | null) => { fichas.push(f); cena.mostrarFicha(f); },
    sopros: { soltar: nada }, vidro: { noMundo: nada },
    quintal: { cena: new THREE.Scene(), robos: [], esconderCidade: nada, cortarGrama: nada, focarSombra: nada, animar: nada, soltarFolhas: nada },
    palco: { camera: new THREE.PerspectiveCamera(), distancia: 10, passo: { x: 0, z: 0 }, enquadrar: nada, tremer: nada },
  };
  const cena: CenaCidade = new CenaCidade(m as unknown as Mundo);
  let t = 0;
  const roda = (segundos: number) => { for (let i = 0; i < segundos * 30; i++) cena.avancar(1 / 30, (t += 1 / 30), 'parado'); };
  return { cena, partida, fichas, m, roda, abrir: (passo: number) => cena.mostrarFicha({ tipo: 'tutorial', passo }) };
}
/** Já tem morador, casa, fila, Trambolho e dinheiro. */
function emAndamento(p: Partida): Cidade {
  const c = p.comecar('Vila Teimosa')!;
  c.moradores.push({ ...quem(1, 'palhaco'), consertado: 0 }); c.areas.caixa![2] = { modelo: 'carretel', nivel: 1, morador: 1, guardado: 9 };
  c.oficina.push({ id: 9, origem: 'monte', quem: quem(3, 'urso'), estragos: ['sujo'], feitos: [] });
  c.maquina = { quem: quem(4, 'robo'), pronta: true, corda: HORA, rumo: 0, gasto: 0 };
  c.monte = { punhados: 4, cavados: 19, seco: 0 }; c.bolinhas = 240; c.proximo = 30;
  return c;
}
const tudoOQueDaParaTocar = ['monte', 'casinha', 'placa', 'portao', 'varanda', 'papelao', 'letreiro', 'grama'];

describe('tutorial', () => {
  it('só aparece sozinho em cidade que não começou, e só uma vez', () => {
    const c = novaCidade('a', 'Vila', 0);
    expect(semComeco(c)).toBe(true);
    marcar(c, 'tutorial');
    expect(semComeco(c)).toBe(false);
    expect(semComeco(lerCidade(JSON.parse(JSON.stringify(c)))!)).toBe(false);
    const velha = novaCidade('b', 'Vila', 0); velha.monte.cavados = 1;
    expect(semComeco(velha)).toBe(false);
  });
  it('sobe depois que o giz escreve o nome, e até lá a cena não aceita toques', () => {
    const { cena, partida, fichas, roda } = montar();
    cena.entrar('parado', true); cena.aEscrever = true; partida.comecar('Alto do Grampeador');
    roda(1);
    expect(fichas).toEqual([]);
    expect(cena.alvo(0, 0)?.quem).toBe('lugar'); expect(cena.alvo(0, 0)?.objeto).toBeNull();
    roda(2);
    expect(fichas).toEqual([{ tipo: 'tutorial', passo: 0 }]);
  });
  it('fechou o jogo no meio: volta do começo. Quem já joga, ou já viu, entra direto', () => {
    const a = montar(); a.partida.comecar('Vila'); a.cena.entrar('parado', true); a.roda(1.5);
    expect(a.fichas).toEqual([{ tipo: 'tutorial', passo: 0 }]);
    const b = montar(); emAndamento(b.partida); b.cena.entrar('parado', true); b.roda(1.5);
    expect(b.fichas).toEqual([]);
    const v = montar(); v.partida.comecar('Vila'); v.partida.marcar('tutorial'); v.cena.entrar('parado', true); v.roda(1.5);
    expect(v.fichas).toEqual([]);
  });
  it('nenhum passo mexe no progresso, nem com o dedo em tudo', () => {
    for (const comecar of [(p: Partida) => p.comecar('Nova'), emAndamento]) {
      const { cena, partida, abrir, roda } = montar();
      comecar(partida); cena.entrar('parado', true);
      const antes = JSON.stringify(partida.salvo);
      for (const passo of [0, 1, 2, 3]) for (const [i] of [0, 1, 2, 3].entries()) {
        if (!i) abrir(passo);
        roda(2);
        for (const parte of tudoOQueDaParaTocar) { const objeto = new THREE.Object3D(); objeto.userData.lote = 0; cena.tocar({ quem: parte === 'grama' ? 'grama' : 'lugar', parte, ponto: new THREE.Vector3(), objeto }); }
        for (const a of cena.elenco.gente) cena.tocar({ quem: 'morador', parte: 'corpo', ponto: null, objeto: a.b.raiz });
        expect(JSON.stringify(partida.salvo)).toBe(antes);
      }
    }
  });
  it('quem mora na cidade sai de cena durante a demonstração e volta igual no fim', () => {
    const { cena, partida, abrir, roda, m } = montar(), gente = () => cena.elenco.gente.map((a) => `${a.quem.id} ${a.tipo} ${a.papel} ${a.vaga}`).sort();
    emAndamento(partida); cena.entrar('parado', true); roda(1);
    const antes = gente();
    expect(antes).toEqual(['1 palhaco mora 2', '3 urso fila 0', '4 robo maquina 0']);
    for (const passo of [0, 1, 2, 3]) {
      abrir(passo); roda(9);
      expect(gente()).toEqual([[], ['1 urso espera 0'], ['1 urso mora 0'], ['1 urso mora 0']][passo]);
      expect(m.gudes.naPorta('c2')).toBe(0);
      cena.mostrarFicha(null); roda(0.2);
      expect(gente()).toEqual(antes);
      expect(m.gudes.naPorta('c2')).toBe(9);
    }
  });
  it('dá para adiantar ou pular em qualquer instante', () => {
    for (let q = 0; q < 7; q += 0.35) {
      const { cena, partida, abrir, roda } = montar();
      emAndamento(partida); cena.entrar('parado', true); roda(0.1);
      abrir(1); roda(q); abrir(2); roda(q); abrir(3); roda(1);
      expect(cena.elenco.gente.map((a) => [a.tipo, a.papel, a.vaga, a.anda, a.mala])).toEqual([['urso', 'mora', 0, null, null]]);
      abrir(1); roda(q); cena.mostrarFicha(null); roda(6);
      expect(cena.elenco.gente.map((a) => a.quem.id).sort()).toEqual([1, 3, 4]);
    }
  });
  it('voltar para o jogo no meio de um passo recomeça a cena dele, sem soltar a cidade de verdade', () => {
    const { cena, partida, abrir, roda } = montar();
    emAndamento(partida); cena.entrar('parado', true);
    abrir(2); roda(3); partida.voltar(); roda(9);
    expect(cena.elenco.gente.map((a) => `${a.tipo} ${a.papel}`)).toEqual(['urso mora']);
  });
  it('bolinhas que ainda voavam contam na hora, em vez de sumir do contador', () => {
    const { cena, partida, abrir, m } = montar();
    emAndamento(partida); cena.entrar('parado', true);
    m.aCaminho = 9; abrir(0);
    expect(m.aCaminho).toBe(0);
  });
  it('o saco do Trambolho não fica esquecido no gramado de quem não tem Trambolho', () => {
    const { cena, partida, abrir, roda } = montar(), solto = () => cena.elenco.trambolho.grupo.children.filter((o) => o.visible).length;
    emAndamento(partida); cena.entrar('parado', true);
    let n = 0; while (!cena.elenco.trambolho.grupo.children.every((o) => o.visible) && n++ < 200) roda(0.1);
    expect(solto()).toBe(2);
    abrir(0); roda(0.2);
    expect(solto()).toBe(0);
  });
});
