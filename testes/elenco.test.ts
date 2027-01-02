import './tela-falsa';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Figura } from '../src/bonecos/novos/figura';
import { Palhaco } from '../src/bonecos/palhaco/modelo';
import { Robo } from '../src/bonecos/robo/modelo';
import { Urso } from '../src/bonecos/urso/modelo';
import { Elenco } from '../src/cena/cidade/moradores';
import type { Mundo } from '../src/cena/mundo';
import type { Corpo } from '../src/bonecos/roupas';
import { nasceMorador } from '../src/regras/casa';
import { comodosNovos, type Boneco, type Cidade, type Predio } from '../src/regras/cidade';
import { BRINQUEDOS, TIPOS, type Estrago, type Tipo } from '../src/regras/conteudo';
import { novaCidade } from '../src/regras/nova';

const CORPO = (t: Tipo) => (t === 'robo' ? Robo : t === 'urso' ? Urso : t === 'palhaco' ? Palhaco : Figura);
const mundo = () => ({ reflexo: new THREE.Texture(), anim: 'parado', quieto: true, som: null, sopros: { soltar() {} }, palco: { camera: new THREE.PerspectiveCamera() }, naTela: () => [0, 0] }) as unknown as Mundo;
const quem = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: `N${id}`, mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira', menina: false, crianca: false });
const casa = (morador: number): Predio => ({ tipo: 'casa', modelo: 'papelao', nivel: 1, morador, guardado: 0, uso: 0, quebrado: false, gasto: { sucata: 0, bolinhas: 0 }, comodos: comodosNovos(), utensilios: [null, null], abalo: null });
/** Cidade com um morador e um brinquedo na fila. */
const cidade = (id: string, mora: Boneco, quebrado: Boneco, estragos: Estrago[]): Cidade => {
  const c = novaCidade(id, id, 0);
  c.moradores.push(nasceMorador(c, mora, 65)); c.areas.encomenda![0] = casa(mora.id);
  c.oficina.push({ id: 90, origem: 'monte', quem: quebrado, estragos, feitos: [] });
  return c;
};
const roda = (e: Elenco, segundos: number, t0 = 0) => { for (let i = 0; i < segundos * 30; i++) e.avancar(1 / 30, t0 + i / 30, 'parado'); };

describe('elenco da cidade', () => {
  it('duas cidades repetem os números, mas cada uma mostra os próprios brinquedos', () => {
    const e = new Elenco(mundo());
    e.sincronizar(cidade('a', quem(1, 'urso'), quem(2, 'robo'), ['amassado']), true); roda(e, 0.3);
    e.sincronizar(cidade('b', quem(1, 'robo'), quem(2, 'palhaco'), ['emperrado']), true); roda(e, 0.3, 1);
    for (const a of e.gente) { expect(a.tipo).toBe(a.quem.tipo); expect(a.b).toBeInstanceOf(CORPO(a.quem.tipo)); }
    expect(e.gente.map((a) => `${a.quem.id} ${a.tipo}`).sort()).toEqual(['1 robo', '2 palhaco']);
  });
  it('todo brinquedo aguenta todos os defeitos que pode ter', () => {
    const e = new Elenco(mundo());
    for (const tipo of TIPOS) for (const x of BRINQUEDOS[tipo].estragos) { e.sincronizar(cidade('a', quem(1, 'urso'), quem(2, tipo), [x]), true); roda(e, 0.2); expect(e.ator(2)!.b).toBeInstanceOf(CORPO(tipo)); }
  });
  it('quem estava de mudança não fica com a mala esquecida ao lado quando a cidade volta pronta', () => {
    const e = new Elenco(mundo()), c = cidade('a', quem(1, 'urso'), quem(2, 'robo'), ['sujo']);
    c.oficina = []; c.esperando = [nasceMorador(c, quem(3, 'palhaco'), 65)];
    e.sincronizar(c, true); roda(e, 0.2);
    expect(e.ator(3)!.mala).not.toBeNull();
    c.moradores.push(nasceMorador(c, c.esperando.pop()!, 65)); c.areas.encomenda![1] = casa(3);
    e.sincronizar(c); roda(e, 0.2);
    expect(e.ator(3)!.mala).not.toBeNull();
    e.sincronizar(c, true);
    expect(e.ator(3)!.mala).toBeNull();
  });
});

// ---------- em pé ----------
const T = new THREE.Vector3(), Q = new THREE.Quaternion();
const tronco = (b: Corpo): THREE.Object3D => (b instanceof Palhaco ? b.caixa : b instanceof Figura ? b.tronco : (b as unknown as { tronco: { grupo: THREE.Object3D } }).tronco.grupo);
/** Quanto o corpo está em pé: 1 é reto, 0 é deitado. */
const emPe = (o: THREE.Object3D): number => { o.updateWorldMatrix(true, false); return T.set(0, 1, 0).applyQuaternion(o.getWorldQuaternion(Q)).y; };
/** De onde ele vem antes de andar. */
const VINDO_DE: Record<string, (e: Elenco, a: Elenco['gente'][number], c: Cidade, t: number) => number> = {
  'do sono ou de qualquer ponto da rotina': (e, a, _c, t) => { a.ato = a.quem.id % 4; a.t = 3 + (a.quem.id % 7); roda(e, 0.5, t); return 0.5; },
  'do monte, de cambalhota': (e, a, _c, t) => { a.voo = { de: new THREE.Vector3(-1, 0.6, 3), t: 0, dura: 0.78, alto: 1.25 }; roda(e, 1.1, t); return 1.1; },
  'do monte, com a cambalhota cortada no meio': (e, a, _c, t) => { a.voo = { de: new THREE.Vector3(-1, 0.6, 3), t: 0, dura: 0.78, alto: 1.25 }; roda(e, 0.4, t); a.voo = null; return 0.4; },
  'de um susto': (e, a, _c, t) => { e.assustar(a); roda(e, 0.2, t); return 0.2; },
  'da tontura': (e, _a, _c, t) => { for (let i = 0; i < 60; i++) e.avancar(1 / 30, i / 30, 'tonto'); return t * 0; },
  'da bronca em coro': (e, _a, _c, t) => { e.comecarCoro(); for (let i = 0; i < 90; i++) e.avancar(1 / 30, i / 30, 'coro'); return t * 0; },
  'da briga, interrompida no meio': (e, a, _c, t) => { a.atua = (g) => { g.p.tomba = -1.4; g.p.y = 0.2; }; roda(e, 0.7, t); a.atua = null; return 0.7; },
  'da boca da Snow': (e, a, _c, t) => { const b = new THREE.Vector3(0.5, 0.6, 3.6); e.naBocaDela(a, b, (g) => { g.p.tomba = 1.2; }); roda(e, 0.7, t); e.naBocaDela(a, null); roda(e, 0.6, t + 0.7); return 1.3; },
  'de um passeio pelo jardim': (e, a, _c, t) => { e.sairAPasseio(a); roda(e, 0.8, t); return 0.8; },
  'do conserto': (e, a, c, t) => { c.oficina.push({ id: 91, origem: 'morador', quem: a.quem, estragos: ['sujo'], feitos: [] }); e.sincronizar(c); roda(e, 0.6, t); c.oficina = c.oficina.filter((s) => s.id !== 91); e.sincronizar(c); return 0.6; },
};
describe('ninguém anda deitado', () => {
  for (const tipo of TIPOS) for (const [de, vem] of Object.entries(VINDO_DE)) it(`${tipo} começa a andar vindo ${de}`, () => {
    for (let vez = 0; vez < 6; vez++) {
      const e = new Elenco(mundo()), c = cidade('a', quem(10 + vez, tipo), quem(40, 'urso'), ['sujo']); c.moradores.push(nasceMorador(c, quem(30, 'urso'), 65)); c.areas.encomenda![3] = casa(30);
      e.sincronizar(c, true); roda(e, 0.4);
      const a = e.ator(10 + vez)!; let t = 1 + vem(e, a, c, 1);
      if (!a.anda) e.visitar(a, e.ator(30)!);
      expect(a.anda ?? a.voo).toBeTruthy();
      for (let i = 0; i < 60 && a.anda; i++) { e.avancar(1 / 30, (t += 1 / 30), 'parado'); expect(emPe(a.b.raiz), 'corpo inteiro').toBeGreaterThan(0.999); if (i > 10) expect(emPe(tronco(a.b)), 'tronco').toBeGreaterThan(0.86); }
    }
  });
});
