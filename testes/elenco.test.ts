import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Palhaco } from '../src/bonecos/palhaco/modelo';
import { Robo } from '../src/bonecos/robo/modelo';
import { Urso } from '../src/bonecos/urso/modelo';
import { Elenco } from '../src/cena/cidade/moradores';
import type { Mundo } from '../src/cena/mundo';
import type { Boneco, Cidade, Predio } from '../src/regras/cidade';
import { BRINQUEDOS, type Estrago, type Tipo } from '../src/regras/conteudo';
import { novaCidade } from '../src/regras/nova';

const CORPO = { robo: Robo, urso: Urso, palhaco: Palhaco };
const mundo = () => ({ reflexo: new THREE.Texture(), anim: 'parado', quieto: true, som: null, sopros: { soltar() {} }, palco: { camera: new THREE.PerspectiveCamera() }, naTela: () => [0, 0] }) as unknown as Mundo;
const quem = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: `N${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira' });
const casa = (morador: number): Predio => ({ tipo: 'casa', modelo: 'papelao', nivel: 1, morador, guardado: 0, uso: 0, quebrado: false });
/** Cidade com um morador e um brinquedo na fila. */
const cidade = (id: string, mora: Boneco, quebrado: Boneco, estragos: Estrago[]): Cidade => {
  const c = novaCidade(id, id, 0);
  c.moradores.push({ ...mora, consertado: 0 }); c.areas.caixa![0] = casa(mora.id);
  c.oficina.push({ id: 90, origem: 'monte', quem: quebrado, estragos, feitos: [] });
  return c;
};
const roda = (e: Elenco, segundos: number, t0 = 0) => { for (let i = 0; i < segundos * 30; i++) e.avancar(1 / 30, t0 + i / 30, 'parado'); };

describe('elenco da cidade', () => {
  it('duas cidades repetem os números, mas cada uma mostra os próprios brinquedos', () => {
    const e = new Elenco(mundo());
    e.sincronizar(cidade('a', quem(1, 'urso'), quem(2, 'robo'), ['amassado']), true); roda(e, 0.3);
    e.sincronizar(cidade('b', quem(1, 'robo'), quem(2, 'palhaco'), ['emperrado']), true); roda(e, 0.3, 1);
    for (const a of e.gente) { expect(a.tipo).toBe(a.quem.tipo); expect(a.b).toBeInstanceOf(CORPO[a.quem.tipo]); }
    expect(e.gente.map((a) => `${a.quem.id} ${a.tipo}`).sort()).toEqual(['1 robo', '2 palhaco']);
  });
  it('todo brinquedo aguenta todos os defeitos que pode ter', () => {
    const e = new Elenco(mundo());
    for (const tipo of ['urso', 'robo', 'palhaco'] as const) for (const x of BRINQUEDOS[tipo].estragos) { e.sincronizar(cidade('a', quem(1, 'urso'), quem(2, tipo), [x]), true); roda(e, 0.2); expect(e.ator(2)!.b).toBeInstanceOf(CORPO[tipo]); }
  });
  it('quem estava de mudança não fica com a mala esquecida ao lado quando a cidade volta pronta', () => {
    const e = new Elenco(mundo()), c = cidade('a', quem(1, 'urso'), quem(2, 'robo'), ['sujo']);
    c.oficina = []; c.esperando = [quem(3, 'palhaco')];
    e.sincronizar(c, true); roda(e, 0.2);
    expect(e.ator(3)!.mala).not.toBeNull();
    c.moradores.push({ ...c.esperando.pop()!, consertado: 0 }); c.areas.caixa![1] = casa(3);
    e.sincronizar(c); roda(e, 0.2);
    expect(e.ator(3)!.mala).not.toBeNull();
    e.sincronizar(c, true);
    expect(e.ator(3)!.mala).toBeNull();
  });
});
