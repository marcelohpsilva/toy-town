# Toy Town

Uma cidade de brinquedos em 3D para jogar no iPhone. Tudo é brinquedo, tudo reage ao toque e nenhuma animação fica sem som.

Moram aqui a **Bolinhas**, uma poodle toy de plástico, o **palhaço de mola**, o **robô de lata** e o **urso de pelúcia**. Ainda não há economia nem contas: a ideia é descobrir cedo se os personagens têm graça.

- **Moradores:** cada um anda, trabalha, reclama da vida e tem uma piada só dele. Quando o jogador cutuca, gira a câmera ou some demais, eles reclamam com ele.
- **Cenas:** o susto, a caixa de papelão, 40 bonecos com medidor de quadros por segundo e "Quem falou?", em que a voz sai da caixa e o jogador adivinha de quem é.
- **Oficina:** encaixar, parafusar, costurar e dar corda com o dedo.
- **Mesa de sons:** todos os sons, com voto de engraçado, sem graça ou irritante.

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
| `src/bonecos/robo`, `src/bonecos/urso` | Robô de lata e urso de pelúcia. Os tempos de cada animação ficam em `tempos.ts`, e os sons usam os mesmos números. |
| `src/cena` | Quintal, câmera, vidro da tela e paciência dos brinquedos. |
| `src/cena/cenas` | Uma classe por tela: quem aparece, onde fica a câmera e o que o toque faz. Os consertos ficam em `consertos/`. |
| `src/cena/multidao.ts` | Desenha muitos bonecos iguais de uma vez. Usa as versões leves de cada boneco. |
| `src/som` | Sons gerados por código, o tocador e a partitura de cada animação. |
| `src/telas` | Interface em React: entrada, botões, mesa de sons e medidor de desempenho. |
| `src/nucleo` | Contas, peças de geometria e o que fica guardado no aparelho. |
| `bancada.html` | Bancada para fotografar qualquer animação em um instante exato. Não entra no site. |

## Como criar um som

1. Escreva a função em `src/som/efeitos.ts` (batidas, molas, apitos), `robo.ts`, `urso.ts`, `consertos.ts` ou `coro.ts`, ou o tipo de fala em `src/som/fala.ts` (brinquedês).
2. Registre em `src/som/receitas.ts` com nome, dono, volume e pelo menos cinco variações. Ele aparece sozinho na mesa de sons.
3. Coloque no tempo certo em `src/som/partituras.ts`, usando as constantes da própria animação, para o som acompanhar se o movimento mudar.

A origem de cada som está em [SONS.md](SONS.md).

## Como criar um morador

1. Estenda `Boneco` (`src/bonecos/boneco.ts`), que já cuida de lugar, toque, fala e olhar.
2. Escreva as cinco animações: parado, andando, trabalhando, reclamando e a piada. Ponha os tempos em um arquivo sem Three.js, para a partitura usar os mesmos números.
3. Faça a versão leve (segundo argumento do construtor) com até 9 mil triângulos, para ele poder entrar na multidão.
4. Crie a tela em `src/cena/cenas` e registre em `src/cena/mundo.ts`.

## Medidor

O botão de fps abre o painel com quadros por segundo, pior momento, tempo de abertura, triângulos e nitidez. O jogo limita a nitidez a 2x e baixa um pouco sozinho se o aparelho não acompanhar.
