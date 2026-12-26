import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Partida } from '../src/partida';
import { marcar, semComeco, type Boneco, type Cidade } from '../src/regras/cidade';
import type { Tipo } from '../src/regras/conteudo';
import { novaCidade } from '../src/regras/nova';
import { FAIXAS, HORA } from '../src/regras/precos';
import { lerCidade } from '../src/regras/salvo';
import { montar } from './palco-falso';

const quem = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: `N${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' });
/** Já tem morador, casa, fila, Trambolho e dinheiro. */
function emAndamento(p: Partida): Cidade {
  const c = p.comecar('Vila Teimosa')!;
  c.moradores.push({ ...quem(1, 'palhaco'), consertado: 0 }); c.areas.caixa![2] = { tipo: 'casa', modelo: 'carretel', nivel: 1, morador: 1, guardado: 9, uso: 0, quebrado: false };
  c.oficina.push({ id: 9, origem: 'monte', quem: quem(3, 'urso'), estragos: ['sujo'], feitos: [] });
  c.maquina = { quem: quem(4, 'robo'), pronta: true, corda: HORA, rumo: 0, gasto: 0 };
  c.monte = { punhados: 4, cavados: 19, seco: 0 }; c.bolinhas = 240; c.proximo = 30;
  return c;
}
const tudoOQueDaParaTocar = ['monte', 'montinho', 'soldado', 'casinha', 'placa', 'portao', 'varanda', 'papelao', 'letreiro', 'grama'];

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
      expect(gente()).toEqual([[], [], ['1 urso mora 0'], ['1 urso mora 0']][passo].map((x) => x.replace(/^\d+/, String(cena.elenco.gente[0].quem.id))));
      expect(m.gudes.naPilha('c2')).toBe(0);
      cena.mostrarFicha(null); roda(0.2);
      expect(gente()).toEqual(antes);
      expect(m.gudes.naPilha('c2')).toBe(9);
    }
  });
  it('dá para adiantar ou pular em qualquer instante', () => {
    for (let q = 0; q < 7; q += 0.35) {
      const { cena, partida, abrir, roda } = montar();
      emAndamento(partida); cena.entrar('parado', true); roda(0.1);
      abrir(1); roda(q); abrir(2); roda(q); abrir(3); roda(1);
      expect(cena.elenco.gente.map((a) => [a.tipo, a.papel, a.vaga])).toEqual([['urso', 'mora', 0]]);
      // se ainda vinha pela rua de mala na mão, chega em casa enquanto a caixa enche
      roda(6);
      expect(cena.elenco.gente.map((a) => [a.anda, a.mala])).toEqual([[null, null]]);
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
    m.aCaminho.bolinhas = 9; m.aCaminho.sucata = 4; abrir(0);
    expect(m.aCaminho).toEqual({ sucata: 0, bolinhas: 0 });
  });
  it('conta a história inteira com as regras de verdade: barraco, morador, caixa cheia e uma parede no chão', () => {
    const { cena, partida, abrir, roda } = montar(), tipos = () => cena.demonstracao!.areas.caixa!.map((p) => p?.tipo ?? null);
    partida.comecar('Vila'); cena.entrar('parado', true);
    abrir(1); roda(7);
    expect(tipos()).toEqual(['barraco', null, null, null, null, null]);
    abrir(2); roda(7);
    expect(cena.demonstracao!.moradores).toHaveLength(1); expect(cena.demonstracao!.oficina).toHaveLength(0);
    abrir(3); roda(1);
    // o contador mostra o que dá para encher a caixa e abrir uma parede, e termina em zero
    expect(cena.demonstracao!.sucata).toBeGreaterThan(FAIXAS[0]);
    roda(9);
    expect(tipos()).toEqual(['barraco', 'mineradora', 'barraco', 'barraco', 'torre', 'quartel']);
    expect(cena.demonstracao!.areas.direita).toHaveLength(4); expect(Math.floor(cena.demonstracao!.sucata)).toBe(0);
    cena.mostrarFicha(null);
    expect(cena.demonstracao).toBeNull(); expect(partida.cidade!.areas.caixa!.every((p) => p === null)).toBe(true); expect(partida.cidade!.sucata).toBe(0);
  });
  it('o saco do Trambolho não fica esquecido no gramado de quem não tem Trambolho', () => {
    const { cena, partida, abrir, roda } = montar(), solto = () => cena.elenco.trambolho.grupo.children.filter((o) => o.visible).length;
    emAndamento(partida); cena.entrar('parado', true);
    let n = 0; while (!cena.elenco.trambolho.grupo.children.every((o) => o.visible) && n++ < 200) roda(0.1);
    // a chave, o saco e a lata em que ele mora
    expect(solto()).toBe(3);
    abrir(0); roda(0.2);
    expect(solto()).toBe(0);
  });
});
