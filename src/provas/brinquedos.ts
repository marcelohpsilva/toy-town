// Prova dos brinquedos: põe cada um em cada tela do jogo de verdade e confere se todas as peças aparecem, do tamanho certo e dentro da tela.
// As regras são as mesmas do jogo; só o relógio é andado na mão. Nada daqui entra no site.
import * as THREE from 'three';
import type { Corpo } from '../bonecos/roupas';
import { Jogo } from '../jogo';
import { nasceMorador } from '../regras/casa';
import type { Boneco, Predio } from '../regras/cidade';
import { BRINQUEDOS, type Estrago, type Tipo } from '../regras/conteudo';
import { predioNovo } from '../regras/obras';

const TIPOS = Object.keys(BRINQUEDOS) as Tipo[];
type Tela = 'conserto' | 'corda' | 'pintura' | 'pronto' | 'casa' | 'rua' | 'festa' | 'greve';
const TELAS: readonly Tela[] = ['corda', 'conserto', 'pintura', 'pronto', 'casa', 'rua', 'festa', 'greve'];
const P = new THREE.Vector3(), E = new THREE.Vector3();
interface Peca { parte: string; visivel: boolean; tamanho: number; x: number; y: number }

/** Cada pedaço do boneco, com o tamanho no mundo dividido pela escala dele, e onde cai na tela, de -1 a 1. */
function pecas(b: Corpo, camera: THREE.Camera): Peca[] {
  b.raiz.updateMatrixWorld(true); const l: Peca[] = [];
  b.raiz.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || m.userData.enfeite || m.userData.marca || m.userData.avulso) return;
    let visivel = true, parte = ''; for (let k: THREE.Object3D | null = o; k; k = k.parent) { if (!k.visible && k !== b.raiz) visivel = false; parte ||= String(k.userData.parte ?? ''); if (k === b.raiz) break; }
    if (!m.geometry.boundingSphere || !Number.isFinite(m.geometry.boundingSphere.radius)) m.geometry.computeBoundingSphere();
    const s = m.geometry.boundingSphere!; o.getWorldScale(E); P.copy(s.center).applyMatrix4(o.matrixWorld).project(camera);
    l.push({ parte: parte || 'corpo', visivel, tamanho: (s.radius * Math.max(E.x, E.y, E.z)) / b.escala, x: P.x, y: P.y });
  });
  return l;
}
interface Resumo { [parte: string]: { tamanho: number; fora: boolean; visivel: boolean } }
const resumir = (l: Peca[]): Resumo => { const r: Resumo = {}; for (const p of l) { const q = (r[p.parte] ??= { tamanho: 0, fora: true, visivel: false }); if (!p.visivel) continue; q.visivel = true; q.tamanho = Math.max(q.tamanho, Number.isFinite(p.tamanho) ? p.tamanho : 0); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) q.fora = false; } return r; };
/** O que falta agora em relação ao boneco em repouso. Pálpebra, língua e outras peças que o rosto esconde de propósito não contam: vale a parte inteira. */
function comparar(base: Resumo, agora: Resumo): string[] {
  const faltas: string[] = [];
  for (const [parte, b] of Object.entries(base)) {
    if (!b.visivel) continue; const a = agora[parte];
    if (!a?.visivel) faltas.push(`${parte} não aparece`); else if (a.tamanho < b.tamanho * 0.45 || a.tamanho > b.tamanho * 2.2) faltas.push(`${parte} com ${Math.round((100 * a.tamanho) / b.tamanho)}% do tamanho`); else if (a.fora) faltas.push(`${parte} fora da tela`);
  }
  return faltas;
}

export async function provar(palco: HTMLElement, provas: HTMLElement, total: HTMLElement, q: URLSearchParams): Promise<void> {
  const jogo = new Jogo(palco), m = jogo.mundo, g = jogo.partida, resultado: { tipo: Tipo; tela: string; faltas: string[] }[] = []; let hora = Date.now();
  Object.assign(window, { jogo, resultado }); jogo.parar(); m.acordado = true; m.quieto = true; jogo.estado.fase = 'jogo'; g.agora = () => hora;
  const desenho = m.desenhar.bind(m), anda = (s: number, passa = false) => { for (let i = 0; i < Math.round(s * 60); i++) { hora += 1000 / 60; if (passa && i % 15 === 0) g.passar(); m.avancar(1 / 60); } };
  const quem = (id: number, tipo: Tipo): Boneco => ({ id, tipo, nome: BRINQUEDOS[tipo].nomes[0], mania: 0, tom: 0, cores: {}, enfeite: 'nenhum', raridade: 'feira', menina: false, crianca: false });
  const cidade = (tipo: Tipo) => {
    jogo.comecarCidade('Prova'); g.eleger('robo'); g.marcar('tutorial'); const c = g.cidade!, feito = (id: number): Predio => ({ ...predioNovo('barraco'), morador: id }); c.temOficina = true; c.vista = undefined; c.snow.espera = 1e12; for (const x of ['palhaco', 'visita']) c.cenas[`zoom|${x}`] = ['1'];
    c.moradores = [nasceMorador(c, quem(90, tipo), 70), nasceMorador(c, quem(91, tipo === 'urso' ? 'massinha' : 'urso'), 70), nasceMorador(c, quem(92, tipo), 70), nasceMorador(c, quem(93, tipo === 'boneca' ? 'robo' : 'boneca'), 70)]; c.areas.encomenda = [feito(90), feito(91), feito(92), feito(93), null, null]; c.proximo = 200; return c;
  };
  /** O boneco de perto em repouso, para comparar; na rua, a versão leve dele. */
  const repouso = new Map<Corpo, Resumo>(), base = (b: Corpo): Resumo => { let r = repouso.get(b); if (!r) repouso.set(b, (r = resumir(pecas(b, m.palco.camera)))); return r; };
  const so = q.get('so'), tela = q.get('tela');
  for (const tipo of TIPOS.filter((t) => !so || so.split(',').includes(t))) for (const t of TELAS.filter((x) => !tela || tela.split(',').includes(x))) {
    if (t === 'corda' && tipo !== 'palhaco') continue;
    if (tipo === 'soldado' && ['casa', 'rua', 'festa', 'greve'].includes(t)) continue;
    const c = cidade(tipo), consertos: (Estrago | null)[] = t === 'conserto' ? BRINQUEDOS[tipo].estragos.filter((e) => e !== 'desbotado' && e !== 'emperrado') : [null];
    for (const e of consertos) {
      const fotos: string[] = [], faltas: string[] = [], nome = e ?? t;
      const olhar = (b: Corpo, quando: string, perdoa: string[] = tipo === 'massinha' ? ['cabeca com', 'corpo com'] : []) => { m.palco.camera.updateMatrixWorld(); desenho(); fotos.push(m.palco.ren.domElement.toDataURL('image/jpeg', 0.8)); for (const f of comparar(base(b), resumir(pecas(b, m.palco.camera)))) if (!perdoa.some((x) => f.startsWith(x))) faltas.push(`${quando}: ${f}`); };
      if (t === 'corda' || t === 'conserto' || t === 'pintura' || t === 'pronto') {
        m.palco.margem = { topo: 110, base: t === 'pintura' ? 210 : 90, esquerda: 0 };
        m.escolher('cidade', 'parado'); const b = m.corpo(tipo); if (!repouso.has(b)) { b.raiz.visible = true; b.reiniciar(); b.atualizar(0, { t: 0 } as never); b.atualizar(0.3, { t: 0.3 } as never); base(b); b.raiz.visible = false; }
        const estrago: Estrago = t === 'corda' ? 'emperrado' : t === 'pintura' ? 'desbotado' : e ?? BRINQUEDOS[tipo].estragos[0];
        c.oficina = [{ id: 900, origem: 'monte', quem: quem(901, tipo), estragos: [estrago], feitos: t === 'pronto' ? [estrago] : [] }];
        const o = jogo.oficinaEmCena; o.preparar({ que: 'servico', id: 900 }); m.escolher('oficina', 'parado'); anda(0.8);
        // no encaixe, as peças soltas esperam no chão: faltar no corpo é o próprio defeito
        const perdoa = estrago === 'desmontado' ? ['mao', 'cabeca', 'orelha', 'antena', 'nariz', 'olho', 'boca', 'cabelo', 'chapeu'] : estrago === 'descosturado' ? ['barriga com'] : [], G = (o as unknown as { gesto: { girar?: (d: number) => void; surpreender?: () => void; susto?: string } | null }).gesto;
        olhar(b, 'começo', perdoa);
        if (t === 'corda') { G!.susto = 'certo'; for (let i = 0; i < 52; i++) { G!.girar!(0.4); anda(0.05); } olhar(b, 'no aperto'); for (let i = 0; i < 12; i++) { G!.girar!(0.4); anda(0.02); } anda(0.12); olhar(b, 'no susto'); }
        else if (t === 'pintura') { G!.surpreender!(); anda(0.5); olhar(b, 'meio'); anda(2.5); olhar(b, 'fim'); }
        else { anda(1); olhar(b, 'meio', perdoa); anda(2); olhar(b, 'fim', perdoa); }
      } else if (t === 'casa') {
        m.palco.margem = { topo: 110, base: 190, esquerda: 0 }; m.escolher('cidade', 'parado'); const casa = jogo.casaEmCena; casa.preparar({ area: 'encomenda', lote: 0 }); m.escolher('casa', 'parado'); anda(1);
        const ator = (casa as unknown as { elenco: { b: Corpo }[] }).elenco[0]; if (!ator) { faltas.push('ninguém em casa'); } else { olhar(ator.b, 'começo'); anda(3); olhar(ator.b, 'meio'); anda(4); olhar(ator.b, 'fim'); }
      } else {
        m.palco.margem = { topo: 120, base: 100, esquerda: 0 }; m.escolher('snow', 'parado'); m.escolher('cidade', 'parado'); const cena = jogo.cidadeEmCena; anda(0.6, true); const mapa = m.palco.mapa, a = () => cena.elenco.ator(90)!;
        if (t === 'greve') { const x = c.moradores[0]; x.greve = true; x.humor = 10; x.imposto = 2; g.passar(); }
        if (t === 'festa') cena.eventos.festa({ area: 'encomenda', quem: [90, 91, 92, 93], grelha: null } as never);
        const siga = (s: number) => { for (let i = 0; i < s * 10; i++) { anda(0.1, t !== 'festa'); const x = a(); mapa.por({ x: x.x + (x.dx ?? 0), z: x.z + (x.dz ?? 0) - 0.2, d: mapa.dMin * 1.1, az: 0 }); } };
        for (const [quando, s] of [['começo', 1.5], ['meio', 3], ['fim', 3]] as const) { siga(s); olhar(a().b, quando); }
      }
      resultado.push({ tipo, tela: nome, faltas });
      const f = document.createElement('figure'); f.className = faltas.length ? 'ruim' : ''; f.dataset.nome = `${tipo}-${nome}`;
      const d = document.createElement('div'); for (const s of fotos) { const i = new Image(); i.src = s; d.append(i); } const l = document.createElement('figcaption'); l.textContent = `${BRINQUEDOS[tipo].nome}: ${nome}`; const s = document.createElement('small'); s.textContent = faltas.join('; ') || 'inteiro no começo, no meio e no fim'; l.append(s); f.append(d, l); provas.append(f);
      total.textContent = `${resultado.length} provas, ${resultado.filter((x) => x.faltas.length).length} com falta`; await new Promise((r) => setTimeout(r));
    }
  }
}
