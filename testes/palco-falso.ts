// A cena da cidade de verdade num mundo de mentira: sem tela, sem som e com o relógio parado.
import './tela-falsa';
import * as THREE from 'three';
import { Bolinhas } from '../src/cena/cidade/bolinhas';
import { Sucata } from '../src/cena/cidade/sucata';
import { CenaCidade } from '../src/cena/cenas/cidade';
import { Mapa } from '../src/cena/mapa';
import type { Mundo } from '../src/cena/mundo';
import { Partida, type Ficha } from '../src/partida';
import type { Moeda } from '../src/regras/precos';

const nada = () => {};
export function montar() {
  const partida = new Partida(), fichas: (Ficha | null)[] = [], recados: string[] = [], sons: string[] = [], hora = { agora: 1e9 }, ponto = () => new THREE.Vector3();
  partida.agora = () => hora.agora;
  const gudes = new Bolinhas(null), sucata = new Sucata(null), aCaminho: Record<Moeda, number> = { sucata: 0, bolinhas: 0 }, junta = (moeda: Moeda) => (moeda === 'sucata' ? sucata : gudes);
  const m = {
    partida, anim: 'parado', quieto: true, som: null, reflexo: null, aCaminho, gudes, sucata, junta, snow: { raiz: new THREE.Group(), pronta: false },
    dizer: (nome: string) => { sons.push(nome); return null; }, aoNotar: nada, recado: (texto: string) => { recados.push(texto); }, pedirOficina: nada, pontoDoContador: { sucata: ponto, bolinhas: ponto }, naTela: () => [0, 0], creditar: () => nada, estourar: nada,
    levar: (moeda: Moeda, chave: string, de: THREE.Vector3, quantas: number) => { if (!junta(moeda).recolher(chave, ponto)) junta(moeda).entregar(de, quantas, ponto); },
    recolherTudo: () => { gudes.esvaziarTudo(); sucata.esvaziarTudo(); aCaminho.sucata = aCaminho.bolinhas = 0; },
    abrirFicha: (f: Ficha | null) => { fichas.push(f); cena.mostrarFicha(f); },
    sopros: { soltar: nada }, vidro: { noMundo: nada },
    quintal: { cena: new THREE.Scene(), robos: [], esconderCidade: nada, cortarGrama: nada, focarSombra: nada, animar: nada, emprestar: nada, deslizar: nada, soltarFolhas: nada },
    palco: { camera: new THREE.PerspectiveCamera(), distancia: 10, passo: { x: 0, z: 0 }, enquadrar: nada, tremer: nada, mapa: new Mapa(), origem: { x: 0, z: 0 }, naCidade: false },
  };
  const cena: CenaCidade = new CenaCidade(m as unknown as Mundo);
  let t = 0;
  /** Anda a cena. `jogo`: as regras andam junto, como no aparelho. */
  const roda = (segundos: number, jogo = false) => { for (let i = 0; i < segundos * 30; i++) { if (jogo) { hora.agora += 1000 / 30; if (i % 8 === 0) partida.passar(); } cena.avancar(1 / 30, (t += 1 / 30), 'parado'); } };
  return { cena, partida, fichas, recados, sons, hora, m, roda, abrir: (passo: number) => cena.mostrarFicha({ tipo: 'tutorial', passo }) };
}
