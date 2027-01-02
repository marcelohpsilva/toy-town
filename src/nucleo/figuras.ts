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
  bussola: [{ d: roda(16, 16, 12), cor: '#fff8e7' }, { d: 'M16 6.6l4 9.4h-8z', cor: '#e3202c', esp: 1.8 }, { d: 'M16 25.4l4-9.4h-8z', cor: '#bfeaff', esp: 1.8 }],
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
  replay: [{ d: 'M24.6 9.6A11 11 0 1 0 27 16', esp: 3.6 }, { d: 'M26.8 3.6v7.6h-7.6', esp: 3.4 }, { d: 'M13.4 11.6l7 4.6-7 4.6z', cor: '#e3202c', esp: 1.8 }],
  mais: [{ d: 'M16 6.4v19.2M6.4 16h19.2', esp: 4.6 }],
  menos: [{ d: 'M6.4 16h19.2', esp: 4.6 }],
  cima: [{ d: 'M6.4 20.4L16 10.8l9.6 9.6', esp: 4.4 }],
  baixo: [{ d: 'M6.4 11.6L16 21.2l9.6-9.6', esp: 4.4 }],
  igual: [{ d: 'M7.4 12h17.2M7.4 20h17.2', esp: 4 }],
  certo: [{ d: 'M5.8 16.8l7 7L26.4 8.4', esp: 4.6, linha: '#3fa334' }],
  cadeado: [{ d: 'M10 14.6V10c0-8 12-8 12 0v4.6', esp: 3 }, { d: caixote(6, 14, 20, 14, 3), cor: '#aebccb' }, { d: 'M16 19v4', esp: 3 }],
  copia: [{ d: caixote(9.6, 3.6, 18, 18, 2.6), cor: '#bfe3ff' }, { d: caixote(4.4, 9.6, 18, 18.6, 2.6), cor: '#ffffff' }, { d: 'M8.4 23.6l4-5 3 3 2-2 2 2.6v2.4H8.4z', cor: '#58b548', esp: 1.5 }],
  lixo: [{ d: 'M7.6 10.6h16.8L22.6 28H9.4z', cor: '#dfe7ee' }, { d: 'M5 9.4h22M12.4 9V5h7.2v4', esp: 2.6 }, { d: 'M13.2 14.6l.6 9M18.8 14.6l-.6 9', esp: 2 }],
  proibido: [{ d: roda(16, 16, 11.6), cor: '#ffffff', linha: '#e3202c', esp: 4.4 }, { d: 'M8 8l16 16', linha: '#e3202c', esp: 4.4 }],
  // os cinco botões da cidade
  envelope: [{ d: caixote(3.4, 7.4, 25.2, 18, 2.6), cor: '#fffaf0' }, { d: 'M4.4 9l11.6 9.6L27.6 9' }, { d: roda(16, 18.6, 3.4), cor: '#e3202c', esp: 1.6 }],
  missoes: [{ d: caixote(6, 5.6, 20, 23, 2.6), cor: '#fff4dd' }, { d: caixote(11.4, 3, 9.2, 5.4, 1.8), cor: '#aebccb', esp: 1.8 }, { d: 'M16 11.6l2.4 4.8 5.2.7-3.8 3.6 1 5.2-4.8-2.6-4.8 2.6 1-5.2-3.8-3.6 5.2-.7z', cor: '#ffd23c', esp: 1.8 }],
  cidade: [{ d: 'M2.6 28V15.6l5.6-5 5.6 5V28z', cor: '#fff4dd' }, { d: 'M8.2 8.4L1.4 15l1.8 1.8 5-4.6 5 4.6L15 15z', cor: '#d7263d', esp: 1.6 }, { d: 'M12.6 28V8.4L20 3.6l7.4 4.8V28z', cor: '#bfe3ff' }, { d: caixote(16, 10.6, 3.4, 4.4, 0.8) + caixote(21, 10.6, 3.4, 4.4, 0.8), cor: '#ffd23c', esp: 1.4 }, { d: 'M17.6 28v-6.4h5V28z', cor: '#2f62d9', esp: 1.8 }, { d: 'M1.6 28.4h28.8', esp: 2.6 }],
  // humor e vizinhança
  festa: [{ d: 'M13.6 4.6L25 24.4 4.6 26.4z', cor: '#ffd23c' }, { d: 'M10.8 12.4l9.8 5M7.8 19.4l8 6', linha: '#e3202c', esp: 2.4 }, { d: roda(13.4, 5, 2.6), cor: '#ff7ac0', esp: 1.6 }, { d: `${roda(24.4, 7, 1.5)}${roda(28, 14.4, 1.4)}`, cor: '#2f7de1', esp: 0 }, { d: 'M20.4 3.6l1.6 1.6M27.4 20.4l1.8-.8', linha: '#43b649', esp: 2.4 }],
  briga: [{ d: 'M8.6 24.4c-5.4 0-7-6-2.6-8.2-2-5 4-8.4 7.4-5.2 2-5.6 10-4.4 10.4 1.2 5.6-.6 7.4 6.4 2.6 8.6 0 4-5.4 5.4-7.8 2.6-2.4 3.4-8 3.6-10 1z', cor: '#efe3cb' }, { d: 'M16 10.4l1.6 3.4 3.8.4-2.8 2.6.8 3.8L16 18.8l-3.4 1.8.8-3.8-2.8-2.6 3.8-.4z', cor: '#ffc21f', esp: 1.6 }, { d: 'M4 6l2.6 2.6M28 5.4l-2.6 2.8', linha: '#e3202c', esp: 2.6 }],
  greve: [{ d: caixote(4.6, 3.6, 22.8, 15.6, 2.2), cor: '#fff8e7' }, { d: 'M14.4 19.2h3.2v10h-3.2z', cor: '#c98a4a', esp: 1.8 }, { d: 'M11.6 7.4l8.8 8M20.4 7.4l-8.8 8', linha: '#e3202c', esp: 3.4 }],
  normal: [{ d: roda(16, 16, 12), cor: '#ffd98a' }, { d: `${roda(11.4, 13.6, 1.7)}${roda(20.6, 13.6, 1.7)}`, cor: TRACO, esp: 0 }, { d: 'M11 20.6h10', esp: 2.6 }],
  feliz: [{ d: roda(16, 16, 12), cor: '#8fdc6e' }, { d: `${roda(11.4, 13.2, 1.7)}${roda(20.6, 13.2, 1.7)}`, cor: TRACO, esp: 0 }, { d: 'M10 18.6c2 5 10 5 12 0z', cor: '#ffffff', esp: 2.2 }],
  bravo: [{ d: roda(16, 16, 12), cor: '#ff7a68' }, { d: `${roda(11.4, 15.2, 1.7)}${roda(20.6, 15.2, 1.7)}`, cor: TRACO, esp: 0 }, { d: 'M8.4 10.6l5 2.4M23.6 10.6l-5 2.4', esp: 2.6 }, { d: 'M11 22.6c2-3 8-3 10 0', esp: 2.6 }],
  imposto: [{ d: 'M3.6 21.4h5l3-1.6h6.6c3 0 3 3.4 0 3.4h-4l9.4-3.2c2.6-.8 4 1.8 1.8 3.2l-8.4 5H8.6l-5-.8z', cor: '#ffcf9e' }, { d: roda(16, 9.6, 6.4), cor: '#8fd8ff' }, { d: 'M11.4 7.4c3-1.6 5 .8 6.4 2.8s3 2 4 1c-.8 3-3.4 3.6-5.8.6s-3.6-1.6-5.2.6z', cor: '#2f62d9', esp: 0 }, { d: roda(13.6, 6.6, 1.2), cor: '#ffffff', esp: 0 }],
  vizinhos: [{ d: 'M3 26.4c0-8.4 11.4-8.4 11.4 0z', cor: '#ff8a1f' }, { d: roda(8.7, 13.4, 4.4), cor: '#ffd9b0' }, { d: 'M17.6 26.4c0-8.4 11.4-8.4 11.4 0z', cor: '#2f7de1' }, { d: roda(23.3, 13.4, 4.4), cor: '#ffd9b0' }, { d: 'M14.6 5.6l2.8 3-2.8 3M17.4 3.4', linha: '#e3202c', esp: 2.4 }],
  conforto: [{ d: 'M7 14V9.6c0-3 1.6-4.6 4.4-4.6h9.2C23.4 5 25 6.6 25 9.6V14', cor: '#ff9d5c' }, { d: 'M3 15.6c0-3.4 5.4-3.4 5.4 0v3.2h15.2v-3.2c0-3.4 5.4-3.4 5.4 0v9H3z', cor: '#f07a2a' }, { d: 'M7 25v3M25 25v3', esp: 3 }],
  rua: [{ d: 'M10.6 4h10.8L29 28H3z', cor: '#7a8796' }, { d: 'M16 6v3.6M16 13v4.4M16 21v6', linha: '#ffffff', esp: 2.6 }],
  tamanho: [{ d: 'M3.4 22.4L22.4 3.4l6.2 6.2-19 19z', cor: '#ffd23c' }, { d: 'M8 17.8l3 3M12 13.8l2 2M16 9.8l3 3M20 5.8l2 2', esp: 1.8 }],
  aviso: [{ d: 'M13.4 4h5.2L17.6 20h-3.2z', cor: '#e3202c', esp: 1.6 }, { d: roda(16, 25.6, 2.8), cor: '#e3202c', esp: 1.6 }],
  // cômodos
  sala: [{ d: 'M6 15V9.4c0-2 1-3 3-3h14c2 0 3 1 3 3V15', cor: '#2f7de1' }, { d: 'M2.8 16c0-3.4 5-3.4 5 0v3h16.4v-3c0-3.4 5-3.4 5 0v9.4H2.8z', cor: '#58a6ff' }, { d: 'M7 25.6v3M25 25.6v3', esp: 3 }],
  quarto: [{ d: 'M3.4 6.4v21M28.6 17v10.4', esp: 3.4 }, { d: 'M3.4 16.6h25.2v7H3.4z', cor: '#e3202c' }, { d: caixote(6, 11, 9.4, 6.4, 2.6), cor: '#ffffff' }],
  cozinha: [{ d: 'M5.6 13.6h20.8v8c0 4-2.4 5.8-6 5.8h-8.8c-3.6 0-6-1.8-6-5.8z', cor: '#aebccb' }, { d: 'M3.4 13.4h25.2', esp: 3.4 }, { d: 'M12 9.4c-1.6-2 1.6-3 0-5.4M19.6 9.4c-1.6-2 1.6-3 0-5.4', esp: 2.2, linha: '#7c8ea3' }],
  telhado: [{ d: 'M16 4.6L1.8 18.6l2.6 3L16 10.6l11.6 11 2.6-3z', cor: '#e3202c' }, { d: 'M7.4 19.6V28h17.2v-8.4', esp: 2.4 }, { d: 'M10 14.6l2 2.6M22 14.6l-2 2.6', esp: 1.8 }],
  cerca: [{ d: 'M3.6 27.6V10L6.8 6l3.2 4v17.6zM12.8 27.6V10L16 6l3.2 4v17.6zM22 27.6V10l3.2-4 3.2 4v17.6z', cor: '#ffd98a' }, { d: 'M2 14.6h28M2 22h28', esp: 3 }],
  quintal: [{ d: 'M2.6 27.6c3-5.4 24-5.4 26.8 0z', cor: '#58b548' }, { d: 'M14.6 24V15h3v9z', cor: '#a9703c', esp: 1.8 }, { d: 'M16 3.4c6 0 9.4 4 8.4 8.4-1 4.4-15.8 4.4-16.8 0C6.6 7.4 10 3.4 16 3.4z', cor: '#6fce5a' }, { d: `${roda(12.4, 9.4, 1.5)}${roda(19.4, 8, 1.5)}`, cor: '#e3202c', esp: 0 }],
  // recursos e peças
  metal: [{ d: dentada(16, 16, 9.4, 12.6, 9), cor: '#b4c1cd' }, { d: roda(16, 16, 4), cor: '#fff8e7' }],
  pano: [{ d: 'M4.6 8c4-3 7 2 11.4 0s7.4-3 11.4 0c-1.6 5.6 1.6 10 0 16-4 3-7-2-11.4 0s-7.4 3-11.4 0c1.6-6-1.6-10.4 0-16z', cor: '#ff8fb8' }, { d: 'M10 12.4l3 3M19 13l3 3M13.4 19l3 3', linha: '#ffffff', esp: 2.4 }],
  plastico: [{ d: caixote(3.6, 13, 24.8, 14, 2), cor: '#2f7de1' }, { d: `${caixote(7, 8, 6.4, 5, 1.4)}${caixote(18.6, 8, 6.4, 5, 1.4)}`, cor: '#58a6ff', esp: 1.8 }],
  pilha: [{ d: caixote(9, 7, 14, 21.6, 2.4), cor: '#ffc21f' }, { d: 'M13 3.8h6V7h-6z', cor: '#aebccb', esp: 1.8 }, { d: 'M17.4 11.6l-4 6.4h5l-4 6', esp: 2.4 }],
  bloco: [{ d: 'M3.6 14h24.8v13H3.6z', cor: '#e3202c' }, { d: 'M7 9.4h6V14H7zM18.6 9.4h6V14h-6z', cor: '#ff6b5c', esp: 1.8 }],
  banco: [{ d: 'M2.6 15h26.8v4.4H2.6z', cor: '#dfae6e' }, { d: 'M6 19.4V28M26 19.4V28', esp: 3.2 }, { d: roda(16, 8.6, 5), cor: '#ffd9b0' }, { d: 'M13.6 8h.2M18 8h.2', esp: 2.6 }],
  // plaquinhas e balões das pirraças
  gravando: [{ d: caixote(11, 3.4, 10, 16, 5), cor: '#e3202c' }, { d: 'M7 14.4c0 12 18 12 18 0M16 23.6v5M11.4 28.6h9.2', esp: 2.4 }],
  cauda: [{ d: 'M4 25.6c8 1.4 9-5.6 12.6-10.4 2.4-3.2 6-6 10-6.6-1.6 3-1 5-1.6 8.4C24 23.4 17 29.4 4 28.6z', cor: '#58b548' }, { d: 'M14.6 14.4l-2.4-3.8 5 .8M20 10.2l-1.4-4 4.6 2', cor: '#ff8a1f', esp: 1.6 }, { d: 'M4.4 5.6l23 22', linha: '#e3202c', esp: 3.6 }],
  gosma: [{ d: 'M5 6.4h22v7c0 4-3.4 3.4-3.4 0-1.4 0-1.4 9-3.6 9s-1.4-7-3-7-1 12-3.6 12-1.6-13-3.4-13-1.2 6-3 6S5 17 5 13.4z', cor: '#7bdc6b' }, { d: 'M8.6 9.6h6', linha: '#ffffff', esp: 2.4 }],
  multa: [{ d: 'M7 3.6h18v24.8l-3-2.4-3 2.4-3-2.4-3 2.4-3-2.4-3 2.4z', cor: '#ffffff' }, { d: 'M11 9.4h10M11 13.6h10', esp: 2 }, { d: 'M11.4 18l9 5M20.4 18l-9 5', linha: '#e3202c', esp: 2.6 }],
  grafico: [{ d: caixote(4, 4, 24, 24, 2.4), cor: '#ffffff' }, { d: 'M8 9.4l5 5 4-1 7 9', linha: '#e3202c', esp: 3 }, { d: 'M8 24h16', esp: 2 }],
  raio: [{ d: 'M18.4 2.8L6.6 18.4h7.6L12 29.2l13.4-16.4h-8z', cor: '#ffc21f' }],
  nota: [{ d: 'M11.6 23.6V6.4L26 3.6v16.6', esp: 3 }, { d: `${roda(8.2, 23.8, 3.8)}${roda(22.6, 20.4, 3.8)}`, cor: TRACO, esp: 1 }],
  // utensílios
  tapaOuvidos: [{ d: 'M6 18V14.4C6 1.6 26 1.6 26 14.4V18', esp: 3.6 }, { d: `${caixote(2.8, 15, 7.4, 12, 3)}${caixote(21.8, 15, 7.4, 12, 3)}`, cor: '#ffb300' }],
  gnomo: [{ d: 'M8.6 28.4c0-8 14.8-8 14.8 0z', cor: '#2f7de1' }, { d: 'M9.4 14.4c0 12 13.2 12 13.2 0z', cor: '#ffffff' }, { d: roda(16, 14.6, 3.6), cor: '#ffd9b0', esp: 1.6 }, { d: 'M16 2.4L24.6 14H7.4z', cor: '#e3202c' }],
  balde: [{ d: 'M5.4 12.4h21.2L24 28.4H8z', cor: '#58a6ff' }, { d: 'M6 12C8 2.6 24 2.6 26 12', esp: 2.2 }, { d: 'M9.4 11c0-5.6 13.2-5.6 13.2 0z', cor: '#ffd23c' }, { d: 'M14 7.4l-1 3.6M18 7.4l1 3.6', linha: '#e3202c', esp: 2.4 }],
  sugestoes: [{ d: caixote(4.6, 10, 22.8, 17.6, 2), cor: '#c98a4a' }, { d: 'M10.6 14.6h10.8', esp: 3.2 }, { d: 'M12 13.4V3.6h8v9.8', cor: '#ffffff', esp: 1.8 }, { d: 'M8.6 23.4l2-2 2 2 2-2 2 2 2-2 2 2 2-2', linha: '#fff4dd', esp: 1.8 }],
  muro: [{ d: caixote(2.6, 6, 26.8, 20, 1.6), cor: '#8fd8ff' }, { d: 'M3.6 18c5-3 8 1 12.4 0s8-2 12.4 0v7H3.6z', cor: '#ffe0a0', esp: 1.6 }, { d: roda(9.6, 11.6, 2.8), cor: '#ffc21f', esp: 1.4 }, { d: 'M21.6 22V12.6M21.6 12.6c-3.4-2.4-5-1-5.6.6M21.6 12.6c3.4-2.4 5-1 5.6.6', linha: '#2f8a3a', esp: 2.2 }],
  karaoke: [{ d: caixote(3, 11, 15.4, 17, 2), cor: '#aebccb' }, { d: roda(10.7, 20, 4.6), cor: '#5c6b7b' }, { d: 'M21 22l5-9', esp: 3.4 }, { d: roda(26, 9.6, 4), cor: '#e3202c' }],
  varal: [{ d: 'M1.6 8.4c8 4 20 4 28.8 0', esp: 2 }, { d: 'M6.6 10.6h5v8l4 3c1.6 2.4-1.4 4.8-4 3.4l-5-3.4z', cor: '#e3202c', esp: 1.8 }, { d: 'M19 11h5v7l4 3c1.6 2.4-1.4 4.8-4 3.4L19 21z', cor: '#58b548', esp: 1.8 }],
  holofote: [{ d: 'M13 13L29 5.4v16.2z', cor: '#fff2a8', esp: 1.4 }, { d: 'M4 10.6l9-3v13l-9-3z', cor: '#e3202c' }, { d: 'M8.4 19v9M4.4 28.4h8', esp: 2.6 }],
  alarme: [{ d: 'M8 26c-4-2-4.6-9-1-13.4L11 6c3-4 9-2 8.6 3l-.4 4c6 0 8 4 8.4 8-2 5-6 6.4-10 6.4z', cor: '#ffd23c' }, { d: 'M11.4 5.4c-1.4-3 2-3 2.4-1.4C15 1.8 18 3 17 5.4', cor: '#e3202c', esp: 1.6 }, { d: 'M8.6 9.6L4 11.4l4.4 1.4z', cor: '#ff8a1f', esp: 1.6 }, { d: roda(13, 9, 1.2), cor: TRACO, esp: 0 }],
  lancaBolinhas: [{ d: 'M5 19L22 6.4l4 5.6L9 24.6z', cor: '#2f62d9' }, { d: roda(10, 24, 4.6), cor: '#c98a4a' }, { d: roda(27.4, 5.6, 3), cor: '#8fd8ff', esp: 1.6 }],
  placaSolar: [{ d: 'M8 9h20l-4 14H3.6z', cor: '#2f62d9' }, { d: 'M14.6 9l-4 14M21.4 9l-4 14M6 16h20', linha: '#bfe3ff', esp: 1.6 }, { d: 'M14 23v5M9 28.4h10', esp: 2.4 }],
  // ---------- rodada 3 ----------
  construir: [{ d: 'M11.6 13.4l3.8 3L7 28c-1.6 2-5.2-.8-4-2.8z', cor: '#c98a4a' }, { d: 'M8.6 8C12 3.8 16.6 3 19.8 5l4.8 4.2c1 .8.6 1.6 0 2.4l-2 2.6c-.6.8-1.8.8-2.6.2l-1.8-1.4-1.8 2.2-7.4-5.6c-.8-.6-1-1-.4-1.6z', cor: '#aebccb' }, { d: roda(23.4, 23.4, 7), cor: '#43b649' }, { d: 'M23.4 19.6v7.6M19.6 23.4h7.6', linha: '#ffffff', esp: 2.8 }],
  posto: [{ d: 'M8 13h16v15.500H8z', cor: '#fff4dd' }, { d: 'M8 13h5.300v15.500H8zM18.700 13H24v15.500h-5.300z', cor: '#e3202c', esp: 0 }, { d: 'M12.400 28.500v-7.200c0-5 7.200-5 7.200 0v7.200z', cor: '#1b2747' }, { d: 'M5.500 13.400L16 4l10.500 9.400z', cor: '#2f7de1' }, { d: 'M16 4V1.800', linha: '#1b2747', esp: 2 }],
  escudo: [{ d: 'M16 3l11 3.6v8.6c0 7-4.6 11.2-11 13.8C9.6 26.4 5 22.2 5 15.200V6.600z', cor: '#57b7ff' }, { d: 'M16 6v20c4.8-2.2 8.2-5.4 8.2-10.800V8.600z', cor: '#2f7de1', esp: 0 }, { d: 'M11 15.600l3.6 3.8 6.8-7.6', linha: '#ffffff', esp: 3 }],
  escudoRachado: [{ d: 'M16 3l11 3.6v8.6c0 7-4.6 11.2-11 13.8C9.6 26.4 5 22.2 5 15.200V6.600z', cor: '#c3ccd6' }, { d: 'M17 3.400l-4.6 7.6 6.4 4-4.4 5 2 8.4', esp: 2.6 }],
  pausa: [{ d: caixote(7, 5, 6.4, 22, 2), cor: '#ffd23c' }, { d: caixote(18.6, 5, 6.4, 22, 2), cor: '#ffd23c' }],
  lata: [{ d: 'M4.6 11.600v13.600c0 4 22.8 4 22.8 0V11.600z', cor: '#2f62d9' }, { d: 'M4.6 11.600c0-4.8 22.8-4.8 22.8 0s-22.8 4.8-22.8 0z', cor: '#d9e2ea' }, { d: 'M13 26.800v-5.600c0-3 6-3 6 0v5.6', cor: '#ffd23c', esp: 1.8 }, { d: `${roda(9, 19.6, 1.8)}${roda(23, 19.6, 1.8)}`, cor: '#fff4dd', esp: 1.6 }],
  blocos: [{ d: caixote(4, 17.6, 12, 10.4, 1), cor: '#e3202c' }, { d: caixote(16, 17.6, 12, 10.4, 1), cor: '#ffd23c' }, { d: caixote(8, 8.4, 16, 9.2, 1), cor: '#2f7de1' }, { d: caixote(10, 5.4, 4.4, 3, 0.8) + caixote(17.6, 5.4, 4.4, 3, 0.8), cor: '#2f7de1', esp: 1.8 }, { d: caixote(13, 21.4, 6, 6.6, 0.8), cor: '#fff4dd', esp: 1.8 }],
  console: [{ d: caixote(3, 13, 26, 14, 3), cor: '#8b93a5' }, { d: caixote(6, 9, 20, 6, 1.6), cor: '#4b3fa8' }, { d: 'M8.2 20h6M11.2 17v6', esp: 2.6 }, { d: roda(20, 21.6, 1.9), cor: '#e3202c', esp: 1.6 }, { d: roda(24.6, 18.6, 1.9), cor: '#43b649', esp: 1.6 }],
  forno: [{ d: caixote(4, 6, 24, 22, 3), cor: '#c0563a' }, { d: 'M9 28v-7a7 7 0 0 1 14 0v7z', cor: '#4a2418' }, { d: 'M16 27.600c-5-2-3-6 0-9.6 3 3.6 5 7.6 0 9.600z', cor: '#ffb020', esp: 1.6 }, { d: 'M4 13h24', esp: 1.6 }],
  vender: [{ d: 'M4 14.600L15 3.600h11.400c1.2 0 2 .8 2 2V17L17.4 28c-.8.8-2 .8-2.8 0L4 17.400c-.8-.8-.8-2 0-2.800z', cor: '#43b649' }, { d: roda(23, 9, 2.2), cor: '#fff8e7', esp: 1.8 }, { d: 'M11 16.400l5 5M14.6 12.800l5 5', linha: '#ffffff', esp: 2.4 }],
  tchau: [{ d: 'M6 27.600L25.6 5', esp: 3.2, linha: '#9a6b36' }, { d: 'M15 5.600c5-4 13 0 13 6.6 0 5-6 7.4-10 4.400s-5.4-8-3-11z', cor: '#e3202c' }, { d: `${roda(19.6, 8.6, 1.1)}${roda(23.6, 11, 1.1)}${roda(20.2, 13, 1.1)}`, cor: '#ffffff', esp: 0 }],
  filhote: [{ d: caixote(4, 12, 24, 16, 2), cor: '#d3a56c' }, { d: 'M4 16.400h24M13 12v16h6V12', esp: 1.6, linha: '#9a6b36' }, { d: `${roda(8.4, 22, 1.5)}${roda(23.6, 22, 1.5)}${roda(16, 22, 1.5)}`, cor: TRACO, esp: 0 }, { d: 'M10.4 12c0-9 11.2-9 11.2 0z', cor: '#ffd98a' }, { d: `${roda(13.8, 9, 1.1)}${roda(18.2, 9, 1.1)}`, cor: TRACO, esp: 0 }],
  presente: [{ d: caixote(5, 13, 22, 15, 1.6), cor: '#ff6fae' }, { d: caixote(3.6, 9.6, 24.8, 5.4, 1.6), cor: '#ff9cc8' }, { d: 'M16 9.600V28', linha: '#ffffff', esp: 3 }, { d: 'M16 9.600C8 9.6 9 2 13 3.800c2 1 3 5.8 3 5.800s1-4.8 3-5.800c4-1.8 5 5.8-3 5.800z', cor: '#ffd23c', esp: 1.8 }],
  prefeitura: [{ d: 'M4 13L16 5l12 8z', cor: '#e3202c' }, { d: caixote(5, 13, 22, 14.6, 0.8), cor: '#fff4dd' }, { d: 'M9.6 14.600v11M22.4 14.600v11', esp: 2.6 }, { d: 'M13 27.600v-7c0-3 6-3 6 0v7z', cor: '#2f62d9', esp: 1.8 }, { d: 'M16 5V1.600l4.6 1.400L16 4.4', cor: '#ffd23c', esp: 1.6 }, { d: 'M3 28h26', esp: 2.6 }],
  classe: [{ d: 'M5 25L3.6 10.600l7 5L16 6l5.4 9.6 7-5L27 25z', cor: '#ffd23c' }, { d: 'M5.4 28h21.2', esp: 3 }, { d: roda(16, 19.6, 2), cor: '#e3202c', esp: 1.6 }],
  cachorro: [{ d: 'M8 8c-5-2-6.4 4-4.6 9 1 2.6 4 2.4 5 0z', cor: '#a5642f' }, { d: 'M24 8c5-2 6.4 4 4.6 9-1 2.6-4 2.4-5 0z', cor: '#a5642f' }, { d: 'M7.4 13c0-10 17.2-10 17.2 0 0 4-1 6-1.6 8.6-1.4 6-12.6 6-14 0C8.4 19 7.4 17 7.4 13z', cor: '#e0a562' }, { d: `${roda(12.4, 14, 1.5)}${roda(19.6, 14, 1.5)}`, cor: TRACO, esp: 0 }, { d: 'M13.6 18.200h4.800L16 21z', cor: TRACO, esp: 1.4 }, { d: 'M14.6 23.400c0 5 3.2 5 3.2 0', cor: '#ff8fa8', esp: 1.6 }],
  gato: [{ d: 'M6 13L6.4 3.600l6.4 4h6.400l6.4-4L26 13c2 16-22 16-20 0z', cor: '#ff9d4a' }, { d: `${roda(11.6, 14.4, 1.6)}${roda(20.4, 14.4, 1.6)}`, cor: TRACO, esp: 0 }, { d: 'M14.8 18h2.400L16 19.600z', cor: '#ff6fae', esp: 1.2 }, { d: 'M16 19.600c0 2.6-3.6 2.6-3.6.600M16 19.600c0 2.6 3.6 2.6 3.6.600M2.4 17l5 1M2.4 21.600l5-1M29.6 17l-5 1M29.6 21.600l-5-1', esp: 1.5 }],
  pato: [{ d: 'M7 13C7 1.6 23 2.6 22.6 13c0 3 6 2.6 6 7.4 0 5-5 7.6-12 7.600S5 25 5 20.600C5 17.6 7 16 7 13z', cor: '#ffd23c' }, { d: 'M8 12.600c-3-.6-6 .6-6.4 2.4 2 1.8 5 1.6 7 .400z', cor: '#ff8a1f', esp: 1.8 }, { d: roda(12.6, 9.8, 1.5), cor: TRACO, esp: 0 }, { d: 'M15 20c2 3.6 8 3.2 9-.6', esp: 2 }],
  formiga: [{ d: 'M8 21l-4 6M14 22l-1 6M20 22l2 6M11 6.400L8.6 2.400M6.6 7L3 4', esp: 1.8 }, { d: roda(24, 17.6, 5.6), cor: '#5a3524' }, { d: roda(15.6, 17.4, 4), cor: '#7a4a32' }, { d: roda(8.6, 12.4, 5.4), cor: '#5a3524' }, { d: 'M11.6 17.200l3-2.8', linha: '#2f7de1', esp: 3 }, { d: `${roda(6.6, 11.6, 1.5)}${roda(10.2, 11.6, 1.5)}`, cor: '#ffffff', esp: 0 }],
  tenis: [{ d: roda(16, 16, 11.6), cor: '#d3f03c' }, { d: 'M7.4 8.400c5 4 5 11.2 0 15.200M24.6 8.400c-5 4-5 11.2 0 15.2', linha: '#ffffff', esp: 2.6 }],
  bolha: [{ d: roda(14, 17, 10.6), cor: '#cfeeff' }, { d: 'M8.6 14c1-3 3-4.6 5.6-4.8', linha: '#ffffff', esp: 2.8 }, { d: roda(25.6, 7.4, 3.8), cor: '#ffd3ec', esp: 1.8 }],
  bexiga: [{ d: 'M16 25.600C4 21 5 4 16 4s12 17 0 21.600z', cor: '#2f7de1' }, { d: 'M13.4 28.400l2.6-3 2.6 3z', cor: '#2f7de1', esp: 1.8 }, { d: 'M10.6 11.600c.6-2 1.8-3.2 3.6-3.6', linha: '#ffffff', esp: 2.6 }],
  missil: [{ d: 'M3.6 22.600l6-1.6 1.4 1.4-1.6 6L7 25z', cor: '#ff8a1f' }, { d: 'M8 19.600L20 7.600c3-3 6-3.6 8.4-4-.4 2.4-1 5.4-4 8.400L12.4 24z', cor: '#ff6f5a' }, { d: 'M19 8.600l4.4 4.4', esp: 1.8 }, { d: roda(17, 15, 1.9), cor: '#fff8e7', esp: 1.6 }],
  soldado: [{ d: 'M7.6 17c0-14 16.8-14 16.8 0z', cor: '#3f7a3a' }, { d: 'M4.6 17h22.8', esp: 3.2 }, { d: 'M8.6 18.600c0 12 14.8 12 14.8 0z', cor: '#ffd98a' }, { d: `${roda(13, 21.4, 1.3)}${roda(19, 21.4, 1.3)}`, cor: TRACO, esp: 0 }],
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
