// Tinta por cima da pintura: troca a cor de um pedaço do boneco sem mexer na malha, e cobre tudo de lama quando ele chega sujo.
// O aparelho compara a cor de cada ponto com a cor original do pedaço: só o que era dela muda. Olhos, dentes e parafusos ficam como estão.
import * as THREE from 'three';

/** Cor que entra no lugar da original (em luz linear) e quanto ela já pegou, de 0 a 1. */
export type Demao = THREE.Vector4;
const MISTURA = `
{ vec3 quente = uPuro > 0.5 ? max(diffuse, vec3(1e-3)) : vec3(1.0), puro = diffuseColor.rgb / quente;
  float forte = max(puro.r, max(puro.g, puro.b)), igual = 1.0 - smoothstep(0.3, 0.52, distance(puro / max(forte, 1e-4), uBase.rgb));
  puro = mix(puro, TINTA.rgb * min(1.25, forte * uBase.a), igual * TINTA.a);
  vec3 q = vLugar * 3.1; float mancha = sin(q.x * 2.9 + 1.7 * sin(q.y * 2.3)) * sin(q.y * 2.7 + 1.9 * sin(q.z * 2.1)) + 0.55 * sin(q.z * 4.3 + 2.0 * sin(q.x * 3.1)) * sin(q.y * 5.1);
  float barro = LAMA * smoothstep(0.34 - 1.1 * LAMA, 0.62 - 1.1 * LAMA, mancha);
  diffuseColor.rgb = mix(puro * quente, vec3(0.155, 0.083, 0.036) * (0.8 + 0.5 * forte), 0.86 * barro); }`;

export interface Pintavel extends THREE.MeshStandardMaterial { userData: { tinta: { value: Demao }; lama: { value: number }; base: { value: THREE.Vector4 } } }

const CONTORNO = `\n{ float branca = TINTA.w * smoothstep(0.62, 0.8, min(TINTA.r, min(TINTA.g, TINTA.b))), beira = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.37, 0.46), branca * smoothstep(0.42, 0.95, beira)) * mix(vec3(1.0), vec3(0.9, 0.93, 1.0), branca * 0.6); }`;
/** Cópia do material que aceita tinta. `juntos` lê a tinta de cada boneco num atributo, para os desenhados em lote. */
export function pintavel(m: THREE.MeshStandardMaterial, base: THREE.ColorRepresentation | null, juntos = false): Pintavel {
  const novo = m.clone() as Pintavel, antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m), b = new THREE.Color(base ?? 0), forte = Math.max(b.r, b.g, b.b, 1e-4);
  // a lata do robô esquenta: a cópia continua ligada à mesma cor
  novo.color = m.color;
  const u = {
    // sem cor original não há o que trocar: só a lama aparece
    base: { value: base === null ? new THREE.Vector4(9, 9, 9, 1) : new THREE.Vector4(b.r / forte, b.g / forte, b.b / forte, 1 / forte) },
    tinta: { value: new THREE.Vector4(1, 1, 1, 0) }, lama: { value: 0 }, puro: { value: m.color.getHex() === 0xffffff ? 1 : 0 },
  };
  novo.userData = { tinta: u.tinta, lama: u.lama, base: u.base };
  novo.onBeforeCompile = (s, r) => {
    antes(s, r);
    Object.assign(s.uniforms, { uBase: u.base, uTinta: u.tinta, uLama: u.lama, uPuro: u.puro });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vLugar;${juntos ? '\nattribute vec4 tinta; attribute float lama; varying vec4 vTinta; varying float vLama;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLugar = position;${juntos ? ' vTinta = tinta; vLama = lama;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLugar; uniform vec4 uBase; uniform float uPuro;${juntos ? '\nvarying vec4 vTinta; varying float vLama;' : '\nuniform vec4 uTinta; uniform float uLama;'}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${MISTURA.replaceAll('TINTA', juntos ? 'vTinta' : 'uTinta').replaceAll('LAMA', juntos ? 'vLama' : 'uLama')}`)
      // tinta branca some na tela clara: a beirada do corpo escurece de leve, como um contorno, e a sombra puxa para o azul
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${CONTORNO.replaceAll('TINTA', juntos ? 'vTinta' : 'uTinta')}`);
  };
  novo.customProgramCacheKey = () => `${chave()}|tinta${juntos ? 's' : ''}`;
  return novo;
}

/** Quanto duas cores têm o mesmo tom, ignorando claro e escuro. */
export function mesmoTom(a: THREE.Color, b: THREE.Color): boolean {
  const x = Math.max(a.r, a.g, a.b, 1e-4), y = Math.max(b.r, b.g, b.b, 1e-4);
  return Math.hypot(a.r / x - b.r / y, a.g / x - b.g / y, a.b / x - b.b / y) < 0.42;
}
/** A mesma cor depois de anos no sol. */
export function desbotar(cor: THREE.ColorRepresentation): THREE.Color { const c = new THREE.Color(cor), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return c.setHSL(h.h, h.s * 0.16, 0.66 + 0.1 * (h.l - 0.5)); }
