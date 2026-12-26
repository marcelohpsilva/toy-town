// Figuras pequenas do jogo, todas com o mesmo traço. A mesma lista serve para os botões e para os balões em 3D.
export const TRACO = '#1b2747';
/** Um pedaço da figura, numa folha de 32 por 32. Sem `cor`, só o traço; `esp` zero tira o contorno. */
export interface Pedaco { d: string; cor?: string; esp?: number; linha?: string }

const roda = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const caixote = (x: number, y: number, w: number, h: number, r: number): string => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}z`;

/** Roda dentada: `n` dentes entre o raio de dentro e o de fora. */
const dentada = (x: number, y: number, r: number, R: number, n: number): string => { let d = ''; for (let i = 0; i < n; i++) for (const [q, v] of [[-0.3, r], [-0.18, R], [0.18, R], [0.3, r]] as const) { const a = ((i + q) / n) * Math.PI * 2; d += `${d ? 'L' : 'M'}${(x + v * Math.sin(a)).toFixed(2)} ${(y - v * Math.cos(a)).toFixed(2)}`; } return `${d}z`; };

export const FIGURAS = {
  // ferramentas
  esponja: [{ d: caixote(3.5, 13, 25, 13, 4), cor: '#ffd23c' }, { d: `${roda(9, 18, 1.5)}${roda(15.5, 21.5, 1.9)}${roda(22.6, 17.6, 1.6)}${roda(9.6, 23, 0.9)}`, cor: '#d99a00', esp: 0 }, { d: roda(9, 9.6, 4.2), cor: '#e6f7ff', esp: 1.8 }, { d: roda(17.2, 7.6, 5), cor: '#ffffff', esp: 1.8 }, { d: roda(24.4, 10.4, 3.4), cor: '#e6f7ff', esp: 1.8 }],
  maos: [{ d: 'M9.4 28.6c-3-3.6-5.4-8-6.2-10.8-.5-2 2.2-2.8 3.4-1l2 3V7.4c0-2.8 4-2.8 4 0v-2c0-2.8 4.2-2.8 4.2 0v1.4c0-2.6 4-2.6 4 0v2.6c0-2.4 3.8-2.4 3.8 0v9.8c0 4-1.2 6.6-2.6 9.4z', cor: '#fff8e7' }, { d: 'M12.6 7.4v8M16.8 6.8v8.4M20.8 9.4v6.2', esp: 1.8 }],
  agulha: [{ d: 'M26.8 5.2c1.6 1.6 1 3.8-1 5.8L6.4 28.2 4 28l-.2-2.4L21 6.2c2-2 4.2-2.6 5.8-1z', cor: '#e9f0f7', esp: 1.8 }, { d: 'M24.6 7.6l-3 3', esp: 1.8 }, { d: 'M23 9.2C16 4 8 6.4 9.6 11.2s10.6 3.4 9 9-7.8 5.6-8.2 8.2', linha: '#d7263d', esp: 2.4 }],
  chave: [{ d: 'M18.4 3.8l9.8 9.8c1 1-4.2 6.6-6.2 6.2l-9.8-9.8c-.6-2 5.2-7.2 6.2-6.2z', cor: '#d7263d' }, { d: 'M17.4 8.6l6 6', linha: '#ff8f6b', esp: 1.8 }, { d: 'M14.2 14.4l3.4 3.4-9 9-1 2.2-3.4 1 .6-3.6 2.4-1.2z', cor: '#dfe7ee', esp: 1.8 }],
  martelo: [{ d: 'M13.4 12.6l4 3.2L7.6 28.4c-1.6 2-5.4-1-4-3z', cor: '#c98a4a' }, { d: 'M10.2 7.4C13.6 3 19 2.4 22.4 4.6l5.4 4.6c1 .8.6 1.6 0 2.4l-2.4 3c-.6.8-1.8.8-2.6.2l-2-1.6-2 2.6-8-6.4c-.8-.6-1.2-1.2-.6-2z', cor: '#aebccb' }],
  tintas: [{ d: 'M4 14h17v10.6c0 3-17 3-17 0z', cor: '#fff8e7' }, { d: 'M12.5 10.4c5 0 8.5 1.6 8.5 3.6s-3.5 3.4-8.5 3.4S4 16 4 14s3.5-3.6 8.5-3.6z', cor: '#2f7de1' }, { d: 'M8 17v4.4c0 1.6-2.4 1.6-2.4 0V16.4z', cor: '#2f7de1', esp: 0 }, { d: 'M28.4 3.6l-9 8.6 2.6 2.6 8.2-9.4c.8-1.4-.6-2.8-1.8-1.8z', cor: '#ffd23c', esp: 1.8 }, { d: 'M19.4 12.2c-3 .6-2.2 3.2-5 4.2 3.4 1.6 7 .8 7.6-1.6z', cor: '#d7263d', esp: 1.8 }],
  // cidade
  casa: [{ d: 'M6.4 14.6h19.2v13H6.4z', cor: '#fff4dd' }, { d: 'M16 3.4L2.8 15l2.6 2.6L16 8.4l10.6 9.2 2.6-2.6z', cor: '#d7263d' }, { d: 'M13 27.6v-6.4c0-3.4 6-3.4 6 0v6.4z', cor: '#2f62d9' }],
  papelao: [{ d: 'M5.6 14.6h20.8v13H5.6z', cor: '#d3a56c' }, { d: 'M16 4L2.6 14l2.4 3L16 8.8 27 17l2.4-3z', cor: '#d7263d' }, { d: 'M9 27.6v-5.4c0-3 5-3 5 0v5.4z', cor: '#d7263d', esp: 1.8 }, { d: 'M18 19.4h5.2v4.6H18z', cor: '#bfeaff', esp: 1.8 }, { d: 'M21.6 9V4.6h3V11', cor: '#ffffff', esp: 1.8 }],
  carretel: [{ d: 'M8.6 13h14.8v11H8.6z', cor: '#2f62d9' }, { d: 'M8.6 15.8h14.8M8.6 18.6h14.8M8.6 21.4h14.8', linha: '#8fb0ff', esp: 1.6 }, { d: caixote(5, 23.4, 22, 5, 1.8), cor: '#dfae6e' }, { d: 'M16 3.6l11.4 8.2c.8 1.4-.4 2.4-2 2.4H6.6c-1.6 0-2.8-1-2-2.4z', cor: '#fff4dd' }, { d: 'M16 3.6l-3 10.6M16 3.6l3.4 10.6', linha: '#d7263d', esp: 2.2 }, { d: roda(16, 3.8, 1.9), cor: '#e3202c', esp: 1.6 }, { d: 'M13.4 23.4v-4c0-2.8 5.2-2.8 5.2 0v4z', cor: '#f0d3a0', esp: 1.8 }],
  corda: [{ d: 'M16 13.2c-3.6 0-4-2.4-6.4-2.4a4.6 4.6 0 1 1 0-8c2.4 1.6 3.8 4 6.4 4s4-2.4 6.4-4a4.6 4.6 0 1 1 0 8c-2.4 0-2.8 2.4-6.4 2.4z', cor: '#ffd23c' }, { d: `${roda(8.4, 6.8, 1.6)}${roda(23.6, 6.8, 1.6)}`, cor: TRACO, esp: 0 }, { d: caixote(13.4, 13.4, 5.2, 13, 1.5), cor: '#f3ab00' }, { d: 'M10.4 27.8h11.2', esp: 2.8 }],
  gude: [{ d: roda(16, 16, 12.4), cor: '#8fd8ff' }, { d: 'M7 11.4c5.4-3.4 9.4 1 12.6 5.4s6 4.6 8 2.2c-1.6 6.4-7 7-11.8 1.2S7.4 13.4 4 17.6c-.2-2.4 1-5 3-6.2z', cor: '#2f62d9', esp: 0 }, { d: roda(11.4, 9.6, 2.3), cor: '#ffffff', esp: 0 }, { d: roda(16, 16, 12.4) }],
  pa: [{ d: 'M22.6 3.4l6 6-2.4 2.4-6-6z', cor: '#d7263d' }, { d: 'M22.4 8l1.6 1.6-9 9-1.6-1.6z', cor: '#c98a4a', esp: 1.8 }, { d: 'M10.6 13.4l8 8c-2 5-8.4 8-14.8 6.8C2.6 21.8 5.6 15.4 10.6 13.4z', cor: '#aebccb' }],
  portao: [{ d: 'M3.6 28V8.6L16 3.6l12.4 5V28z', cor: '#fff8e7' }, { d: 'M9.8 6.2V28M16 3.6V28M22.2 6.2V28', esp: 1.8 }, { d: 'M3.6 14.6h24.8M3.6 23h24.8', esp: 1.8 }, { d: caixote(11.4, 15.4, 9.2, 8, 2), cor: '#ffd23c' }, { d: 'M13.4 15.4v-1.8c0-3.4 5.2-3.4 5.2 0v1.8' }, { d: 'M16 18.4v2.2', esp: 2.4 }],
  caixa: [{ d: 'M5 12.4h22v15H5z', cor: '#d3a56c' }, { d: 'M5 12.4L1.8 7.2 11 6.4l5 6zM27 12.4l3.2-5.2-9.2-.8-5 6z', cor: '#e3bd8a' }, { d: 'M13.4 12.4h5.2v6.4h-5.2z', cor: '#fff4dd', esp: 1.8 }, { d: 'M9 23.4h4.4', esp: 1.8 }],
  prateleira: [{ d: caixote(4, 4.4, 10.4, 9, 1.4), cor: '#d7263d' }, { d: caixote(17.6, 5.6, 10.4, 7.8, 1.4), cor: '#2f62d9' }, { d: 'M2.6 13.4h26.8v3.4H2.6z', cor: '#dfae6e' }, { d: caixote(8.4, 19.4, 13, 7.6, 1.4), cor: '#43b649' }, { d: 'M2.6 27h26.8v2.6H2.6z', cor: '#dfae6e', esp: 1.8 }],
  // construções
  sucata: [{ d: dentada(12.8, 12.2, 8, 11, 8), cor: '#b4c1cd' }, { d: roda(12.8, 12.2, 3.3), cor: '#fff8e7' }, { d: dentada(21.6, 21.6, 7, 8.6, 12), cor: '#e3202c' }, { d: roda(21.6, 21.6, 3.6), cor: '#ff8f7d', esp: 0 }, { d: roda(7.2, 25.6, 4.4), cor: '#ffd23c' }, { d: `${roda(5.8, 25.6, 0.95)}${roda(8.6, 25.6, 0.95)}`, cor: TRACO, esp: 0 }],
  barraco: [{ d: 'M5.4 13.4L26.6 10.4V28H5.4z', cor: '#dfae6e' }, { d: 'M20.6 12v16M9.4 13.4V28M24 11.4V28', linha: '#9a6b36', esp: 1.5 }, { d: 'M2.4 12.6L29 7l.8 3.8L3.2 16.4z', cor: '#aebccb' }, { d: 'M8 11.8l.8 3.4M13.4 10.6l.8 3.4M18.8 9.5l.8 3.4M24.2 8.4l.8 3.4', esp: 1.4 }, { d: 'M11.6 28V17.6l6.8-.8V28z', cor: '#fffaf0', esp: 1.8 }, { d: 'M15 25.4c-1.8-1.4-2.4-2.2-2.4-3.2 0-1.5 1.8-1.7 2.4-.4.6-1.3 2.4-1.1 2.4.4 0 1-.6 1.8-2.4 3.2z', cor: '#e3202c', esp: 0 }],
  mineradora: [{ d: 'M2.6 28.2c1-4 5-5.4 9.4-5.4s8.4 1.4 9.4 5.4z', cor: '#8a5f38' }, { d: 'M12 5L3.4 26.4', linha: '#1b2747', esp: 5 }, { d: 'M12 5L3.4 26.4', linha: '#ffc629', esp: 2.4 }, { d: 'M12 5l9 21.4', linha: '#1b2747', esp: 5 }, { d: 'M12 5l9 21.4', linha: '#e3202c', esp: 2.4 }, { d: 'M9.8 10h4.4v11.6L12 25.4l-2.2-3.8z', cor: '#dfe7ee', esp: 1.8 }, { d: 'M9.8 14.6l4.4-1.8M9.8 18l4.4-1.8M9.8 21.4l4.4-1.8', esp: 1.4 }, { d: 'M8.4 3.6h7.2v4.2H8.4z', cor: '#fff4dd', esp: 1.8 }, { d: 'M19.4 20h10.4l-1.4 8h-7.6z', cor: '#2f62d9' }, { d: `${roda(22.4, 18.6, 2)}${roda(26.8, 18.4, 2.2)}`, cor: '#ffd23c', esp: 1.5 }],
  torre: [{ d: 'M10.4 18L7 28.6M21.6 18L25 28.6', linha: '#1b2747', esp: 5 }, { d: 'M10.4 18L7 28.6', linha: '#ffc629', esp: 2.4 }, { d: 'M21.6 18L25 28.6', linha: '#43b649', esp: 2.4 }, { d: 'M9.4 21.4l13 5M22.6 21.4l-13 5', esp: 1.6 }, { d: 'M9.6 10.4h12.8V18H9.6z', cor: '#fff4dd' }, { d: roda(16, 14, 2.6), cor: '#e3202c', esp: 1.6 }, { d: 'M6.6 16.6h18.8v3H6.6z', cor: '#ffffff', esp: 1.8 }, { d: 'M12 3h8l4.6 7.6H7.4z', cor: '#fff8e7' }, { d: 'M14.4 3h3.2l1 7.6h-5.2zM12 3l-4.6 7.6h2.9L13 3zM20 3l4.6 7.6h-2.9L19 3z', cor: '#e3202c', esp: 0 }, { d: 'M12 3h8l4.6 7.6H7.4z' }],
  quartel: [{ d: 'M3.4 28V21a11 11 0 0 1 22 0v7z', cor: '#dfe7ee' }, { d: 'M6.6 28v-7a7.8 7.8 0 0 1 15.6 0v7z', cor: '#e3202c', esp: 1.6 }, { d: 'M11.2 28v-5.2c0-3.6 6.4-3.6 6.4 0V28z', cor: '#3f7a3a', esp: 1.8 }, { d: 'M28 28V3.4', esp: 2.6 }, { d: 'M28 4.2l-8.6 1.4 1.8 2.6-1.8 2.6 8.6 1z', cor: '#ffd23c', esp: 1.8 }, { d: 'M14.4 12.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z', cor: '#ffd23c', esp: 0 }],
  parede: [{ d: 'M14 10.6h15V25H14z', cor: '#c48f55' }, { d: 'M14 10.6l-1.6-4.4 7.2-.6 2 5zM29 10.6l1.4-4.4-6.6-.6-2.2 5z', cor: '#e3bd8a', esp: 1.8 }, { d: 'M14 25H3.4L1.4 29.4h13.4L18 25z', cor: '#e3bd8a' }, { d: 'M10.4 11.6C5.8 12.4 3.8 15.6 4 20', esp: 2.6 }, { d: 'M1 17.4L4.2 21l3.6-2.8', esp: 2.6 }],
  subir: [{ d: 'M16 3.4L27.6 15h-6.4v4.4H10.8V15H4.4z', cor: '#58c04a' }, { d: 'M10.8 23h10.4v5H10.8z', cor: '#58c04a' }],
  // interface
  menu: [{ d: 'M5 8.6h22M5 16h22M5 23.4h22', esp: 4 }],
  fechar: [{ d: 'M7.4 7.4l17.2 17.2M24.6 7.4L7.4 24.6', esp: 4.2 }],
  voltar: [{ d: 'M19.6 6L9 16l10.6 10', esp: 4.4 }],
  duvida: [{ d: roda(16, 16, 12.6), cor: '#7cc7ee' }, { d: 'M11.6 12.4c.2-5.6 9.2-5.6 9 0-.2 3.4-4.6 3.4-4.6 7', linha: '#ffffff', esp: 3.6 }, { d: roda(16, 23.2, 2.1), cor: '#ffffff', esp: 0 }],
  lupa: [{ d: roda(13.4, 13.4, 8.8), cor: '#e2f6ff' }, { d: 'M20.2 20.2l7.6 7.6', esp: 4.6 }, { d: 'M9 12.4q1.2-3.2 4.6-3.6', linha: '#ffffff', esp: 2.4 }],
  lapis: [{ d: 'M22.4 3.6l6 6L11 27l-7.4 1.4L5 21z', cor: '#ffd23c' }, { d: 'M19 7l6 6', esp: 1.8 }, { d: 'M5 21l6 6-7.4 1.4z', cor: '#fff4dd', esp: 1.8 }, { d: 'M4.2 25l2.8 2.8-3.4.6z', cor: TRACO, esp: 0 }],
  estrela: [{ d: 'M16 2.8l4 8.4 9.2 1.2-6.8 6.4 1.8 9.2L16 23.4 7.8 28l1.8-9.2L2.8 12.4l9.2-1.2z', cor: '#ffd23c' }],
  relogio: [{ d: roda(16, 16.6, 11.8), cor: '#ffffff' }, { d: 'M16 9.4v7.4l5 3', esp: 2.8 }],
  dado: [{ d: caixote(4.6, 4.6, 22.8, 22.8, 5), cor: '#ffffff' }, { d: `${roda(10.8, 10.8, 2.1)}${roda(21.2, 21.2, 2.1)}${roda(21.2, 10.8, 2.1)}${roda(10.8, 21.2, 2.1)}${roda(16, 16, 2.1)}`, cor: '#d7263d', esp: 0 }],
  guardar: [{ d: 'M5 18.4v8.2h22v-8.2', esp: 3.4 }, { d: 'M16 4v14.6M10 13l6 6 6-6', esp: 3.4 }],
  abrir: [{ d: 'M5 18.4v8.2h22v-8.2', esp: 3.4 }, { d: 'M16 19V4.4M10 10l6-6 6 6', esp: 3.4 }],
  partilhar: [{ d: 'M11 12H6.4v16h19.2V12H21', esp: 2.8 }, { d: 'M16 20V3.8M10.6 9L16 3.6 21.4 9', esp: 2.8 }],
  palco: [{ d: caixote(4, 5.6, 24, 21.8, 2.4), cor: '#7fc4ee' }, { d: 'M4.2 6.6h7.6q.4 9.6-5.6 14.6H4.2zM27.8 6.6h-7.6q-.4 9.6 5.6 14.6h2z', cor: '#d7263d', esp: 1.8 }, { d: 'M4 23h24v2.4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', cor: '#58b548' }],
  coracao: [{ d: 'M16 27.6C8 21.8 3.4 17 3.4 11.6 3.4 4.4 12.8 3 16 9.6 19.2 3 28.6 4.4 28.6 11.6c0 5.4-4.6 10.2-12.6 16z', cor: '#e3202c' }],
  mala: [{ d: 'M11.6 9.4V6.6q0-1.8 1.8-1.8h5.2q1.8 0 1.8 1.8v2.8' }, { d: caixote(3.6, 9.4, 24.8, 17.6, 3), cor: '#c98a4a' }, { d: 'M9.4 9.4V27M22.6 9.4V27', linha: '#7b4a2c', esp: 2.4 }],
  sono: [{ d: 'M5 14h8.6L5 24.6h9', esp: 3 }, { d: 'M17.4 6.4h8.6L17.6 17h9', esp: 3.2 }],
} satisfies Record<string, readonly Pedaco[]>;
export type NomeDaFigura = keyof typeof FIGURAS;

/** Desenha a figura num quadrado de lado `tam`, com o centro em (cx, cy). */
export function desenharFigura(x: CanvasRenderingContext2D, nome: NomeDaFigura, cx: number, cy: number, tam: number): void {
  x.save();
  x.translate(cx - tam / 2, cy - tam / 2); x.scale(tam / 32, tam / 32);
  x.lineJoin = x.lineCap = 'round';
  for (const p of FIGURAS[nome] as readonly Pedaco[]) {
    const c = new Path2D(p.d);
    if (p.cor) { x.fillStyle = p.cor; x.fill(c); }
    if (p.esp !== 0) { x.strokeStyle = p.linha ?? TRACO; x.lineWidth = p.esp ?? 2; x.stroke(c); }
  }
  x.restore();
}
