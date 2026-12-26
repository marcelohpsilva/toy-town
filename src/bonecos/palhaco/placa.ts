// Placa de loja pendurada na caixa: de um lado fechado, do outro aberto.
import * as THREE from 'three';
import { TAU } from '../../nucleo/matematica';
import { tela } from '../../nucleo/desenho';
import { grupo, malha, material } from '../../nucleo/pecas';

const L = 0.74, A = 0.46;
function face(aberta: boolean): THREE.CanvasTexture {
  return tela(592, 368, (x) => {
    x.fillStyle = aberta ? '#fff3cf' : '#e23b3b'; x.fillRect(0, 0, 592, 368);
    x.strokeStyle = aberta ? '#1f9e64' : '#fff3e0'; x.lineWidth = 16; x.beginPath(); x.roundRect(22, 22, 548, 324, 34); x.stroke();
    x.fillStyle = aberta ? '#1f9e64' : '#fff7ea'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `104px 'Lilita One', 'Arial Rounded MT Bold', sans-serif`; x.fillText(aberta ? 'ABERTO' : 'FECHADO', 296, 112);
    x.save(); x.translate(296, 252);
    // a mesma cara nos dois lados: de olho fechado não atende, de olho aberto pode chegar
    const tinta = aberta ? '#22304f' : '#fff7ea';
    x.fillStyle = aberta ? '#e3202c' : '#fff7ea'; x.beginPath(); x.arc(0, -14, 38, 0, TAU); x.fill(); x.fillStyle = aberta ? 'rgba(255,255,255,.85)' : 'rgba(226,59,59,.35)'; x.beginPath(); x.ellipse(-13, -29, 11, 8, -0.6, 0, TAU); x.fill();
    x.strokeStyle = x.fillStyle = tinta; x.lineWidth = 15; x.lineCap = 'round';
    x.beginPath(); if (aberta) x.arc(0, -42, 104, 0.28 * Math.PI, 0.72 * Math.PI); else x.arc(0, 134, 88, 1.3 * Math.PI, 1.7 * Math.PI); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); if (aberta) { x.ellipse(s * 86, -34, 13, 20, 0, 0, TAU); x.fill(); } else { x.arc(s * 92, -44, 26, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); } }
    x.restore();
  }, true);
}
/** O prego fica na origem; a placa pende dele e gira em volta do eixo vertical. */
export function aviso(): THREE.Group {
  const tabua = malha(new THREE.BoxGeometry(0.03, A, L), [material(0xffffff, 0.6, { map: face(false) }), material(0xffffff, 0.6, { map: face(true) }), ...Array.from({ length: 4 }, () => material('#c98d4b', 0.7))], 0, -0.13 - A / 2, 0), corda = material('#8a5a2b', 0.9), g = grupo(0, 0, 0, tabua);
  for (const s of [1, -1]) { const c = Math.hypot(0.13, L * 0.4), f = malha(new THREE.CylinderGeometry(0.009, 0.009, c, 6), corda, 0, -0.065, s * L * 0.2); f.rotation.x = s * Math.atan2(L * 0.4, -0.13) * -1; g.add(f); }
  g.add(malha(new THREE.SphereGeometry(0.026, 12, 9), material('#ffcf3a', 0.3), 0.012, 0.004, 0));
  g.traverse((o) => { o.userData.parte = 'caixa'; });
  g.visible = false;
  return g;
}
