// Ferramentas de movimento usadas por todos os bonecos.

export const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const misturar = (a: number, b: number, k: number) => a + (b - a) * k;

/** Curva em S de 0 a 1. */
export const suave = (x: number) => {
  x = limitar(x, 0, 1);
  return x * x * (3 - 2 * x);
};

/** Trilha de quadros-chave: trilha(t, tempo, valor, tempo, valor, ...), com passagem suave. */
export function trilha(t: number, ...k: number[]): number {
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2)
    if (t < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * suave((t - k[i - 2]) / (k[i] - k[i - 2]));
  return k[k.length - 1];
}

/** Contas em linha reta com uma tremidinha na chegada, como engrenagem que bate no fim. mec(t, tempo, valor, ...) */
export function mec(t: number, ...k: number[]): number {
  if (t <= k[0]) return k[1];
  let i = 2;
  while (i < k.length && t >= k[i]) i += 2;
  if (i < k.length) return k[i - 1] + ((k[i + 1] - k[i - 1]) * (t - k[i - 2])) / (k[i] - k[i - 2]);
  i = k.length;
  const u = t - k[i - 2], salto = i >= 4 ? k[i - 1] - k[i - 3] : 0;
  return k[i - 1] + salto * 0.1 * Math.exp(-u * 9) * Math.sin(u * 42);
}

/** Sobe e desce em volta de c, com largura w. */
export const pulso = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));

/** 1 dentro do intervalo, 0 fora, com bordas suaves de duração `borda`. */
export const janela = (t: number, a: number, b: number, borda = 0.12) =>
  suave((t - a) / borda) * (1 - suave((t - b) / borda));

/** Sorteio repetível: a mesma semente dá sempre a mesma sequência de 0 a 1. */
export function sorteio(semente: number): () => number {
  let s = Math.floor(semente) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Quanto se aproximar do alvo em dt segundos, independente dos quadros por segundo. */
export const aproximar = (taxa: number, dt: number) => 1 - Math.exp(-taxa * dt);

export const TAU = Math.PI * 2;
