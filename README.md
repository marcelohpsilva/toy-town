# Toy Town

Uma cidade de brinquedos em 3D para jogar no iPhone. Tudo é brinquedo, tudo reage ao toque e nenhuma animação fica sem som.

O jogador cava um monte de sucata, acha brinquedos quebrados, conserta cada um com o dedo e dá uma casa para ele numa cidade de papelão. Quem mora paga aluguel. A **Snow**, uma poodle toy de plástico, vive ali só brincando com lixo.

O jogo sai por etapas. Esta é a primeira:

- **Cidade:** a caixa de papelão tem seis lotes, dois modelos de casa, um robô a corda que busca sucata e a meta de 1.500 bolinhas de gude para abrir a varanda.
- **Oficina:** sete estragos e sete gestos (dar banho, encaixar, martelar, costurar, parafusar, dar corda e pintar), além da chave do Trambolho.
- **Progresso salvo:** guardado no aparelho, com versão, cópia de segurança e até três cidades. Recomeçar nunca apaga nada.
- **Bastidores:** as cenas de cada morador, 40 bonecos com medidor de quadros por segundo, "Quem falou?" e a mesa de sons, em que se vota em cada som.

## Rodar

Precisa do Node 22 ou mais novo.

```
npm ci
npm run dev      # abre em http://localhost:5173 e também na rede local
npm test         # testes
npm run build    # site pronto em dist/
npm run simular  # 180 dias de economia; rode sempre que mudar um preço
```

Cada envio para `main` roda os testes, constrói o site e publica no GitHub Pages.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `src/bonecos/snow` | Modelo aprovado da Snow: pele, objetos e animações. Não redesenhar: um teste confere a forma ponto a ponto. |
| `src/bonecos/palhaco` | Palhaço de mola: peças, rosto, física da mola e animações. |
| `src/bonecos/robo`, `src/bonecos/urso` | Robô de lata e urso de pelúcia. Os tempos de cada animação ficam em `tempos.ts`, e os sons usam os mesmos números. |
| `src/regras` | As regras do jogo em TypeScript puro: cidade, conteúdo, progresso salvo e simulação. Nada aqui desenha nem sabe que existe tela. Preços e chances ficam só em `precos.ts`. |
| `src/partida.ts` | Junta as regras ao relógio e avisa a cena e a interface de cada acontecimento. |
| `src/cena` | Quintal, câmera, vidro da tela e paciência dos brinquedos. |
| `src/cena/cidade`, `src/cena/oficina` | Peças da caixa de papelão e da bancada: casas, monte, bolinhas, moradores andando, ferramentas. |
| `src/cena/cenas` | Uma classe por tela: quem aparece, onde fica a câmera e o que o toque faz. Os consertos ficam em `consertos/`. |
| `src/cena/multidao.ts` | Desenha muitos bonecos iguais de uma vez. Usa as versões leves de cada boneco. |
| `src/som` | Sons gerados por código, o tocador e a partitura de cada animação. |
| `src/telas` | Interface em React: entrada, botões, mesa de sons e medidor de desempenho. |
| `src/nucleo` | Contas, peças de geometria, o progresso guardado no aparelho (`guarda.ts`) e a troca de versão (`versao.ts`). |
| `ferramentas` | A simulação e o modelo do arquivo que deixa o jogo abrir sem internet. |
| `bancada.html` | Bancada para fotografar qualquer animação em um instante exato. Não entra no site. |

## Progresso salvo

O formato tem número de versão (`src/regras/salvo.ts`). Mudou o formato? Aumente o número e escreva a passagem do antigo para o novo em `PASSOS`, com teste. Uma atualização nunca pode apagar uma cidade: o que não dá para ler fica guardado à parte, e um arquivo de versão mais nova não é tocado.

O progresso vai para o IndexedDB, com a cópia anterior ao lado e uma cópia curta no `localStorage` para o caso de o aplicativo ser fechado no meio da gravação.

## Como criar um brinquedo, uma casa ou um estrago

1. Ponha o conteúdo em `src/regras/conteudo.ts` e o preço em `src/regras/precos.ts`. As regras não precisam mudar.
2. Casa nova: desenhe em `src/cena/cidade/casas.ts`. Estrago novo: escreva o gesto em `src/cena/cenas/consertos` e ligue os dois em `src/cena/cenas/oficina.ts`.
3. Rode `npm run simular` e confira se a varanda continua saindo perto do fim do terceiro dia.

## Como criar um som

1. Escreva a função em `src/som/efeitos.ts` (batidas, molas, apitos), `robo.ts`, `urso.ts`, `consertos.ts`, `cidade.ts` ou `coro.ts`, ou o tipo de fala em `src/som/fala.ts` (brinquedês).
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
