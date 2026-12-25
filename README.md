# Toy Town

Uma cidade de brinquedos em 3D para jogar no iPhone. Tudo é brinquedo, tudo reage ao toque e nenhuma animação fica sem som.

Esta primeira parte tem a **Bolinhas**, uma poodle toy de plástico, e o **palhaço de mola**, além de uma cena com os dois. Ainda não há economia, menus nem contas: a ideia é descobrir cedo se os personagens têm graça.

## Rodar

Precisa do Node 22 ou mais novo.

```
npm ci
npm run dev      # abre em http://localhost:5173 e também na rede local
npm test         # testes
npm run build    # site pronto em dist/
```

Cada envio para `main` roda os testes, constrói o site e publica no GitHub Pages.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `src/bonecos/bolinhas` | Modelo aprovado da Bolinhas: pele, objetos e animações. Não redesenhar: um teste confere a forma ponto a ponto. |
| `src/bonecos/palhaco` | Palhaço de mola: peças, rosto, física da mola e animações. |
| `src/cena` | Quintal, câmera, quem aparece em cada tela e o roteiro da cena com os dois. |
| `src/som` | Sons gerados por código, o tocador e a partitura de cada animação. |
| `src/telas` | Interface em React: entrada, botões, mesa de sons e medidor de desempenho. |
| `src/nucleo` | Contas, peças de geometria e o que fica guardado no aparelho. |
| `bancada.html` | Bancada para fotografar qualquer animação em um instante exato. Não entra no site. |

## Como criar um som

1. Escreva a função em `src/som/efeitos.ts` (batidas, molas, apitos) ou o tipo de fala em `src/som/fala.ts` (brinquedês).
2. Registre em `src/som/receitas.ts` com nome, dono, volume e pelo menos cinco variações. Ele aparece sozinho na mesa de sons.
3. Coloque no tempo certo em `src/som/partituras.ts`, usando as constantes da própria animação, para o som acompanhar se o movimento mudar.

A origem de cada som está em [SONS.md](SONS.md).

## Medidor

O botão de fps abre o painel com quadros por segundo, pior momento, tempo de abertura, triângulos e nitidez. O jogo limita a nitidez a 2x e baixa um pouco sozinho se o aparelho não acompanhar.
