# Toy Town

Uma cidade de brinquedos em 3D para jogar no iPhone. Tudo é brinquedo, tudo reage ao toque e nenhuma animação fica sem som.

O jogador cata sucata no quintal, ergue um barraco, acha brinquedos quebrados no monte, conserta cada um com o dedo e dá um teto para ele numa cidade de papelão. Quem mora paga aluguel. A **Snow**, uma poodle toy de plástico, vive ali só brincando com lixo.

O jogo sai por etapas. Esta é a primeira:

- **Cidade:** a caixa de papelão tem seis lotes. Barraco, mineradora, torre de vigia e quartel custam só sucata. Com a caixa cheia, cada parede derrubada abre mais quatro lotes, e 200 de sucata abrem a varanda. Bolinhas de gude vêm do aluguel e servem para reformar barracos e, da varanda em diante, para crescer.
- **Tutorial:** quatro passos rápidos na primeira cidade, com um botão para pular.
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
npm run simular  # ritmo do começo e 180 dias de economia; rode sempre que mudar um preço
```

Cada envio para `main` roda os testes, constrói o site e publica no GitHub Pages.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `src/bonecos/snow` | Modelo aprovado da Snow: pele, objetos e animações. Não redesenhar: um teste confere a forma ponto a ponto. |
| `src/bonecos/palhaco` | Palhaço de mola: peças, rosto, física da mola e animações. |
| `src/bonecos/robo`, `src/bonecos/urso` | Robô de lata e urso de pelúcia. Os tempos de cada animação ficam em `tempos.ts`, e os sons usam os mesmos números. |
| `src/regras` | As regras do jogo em TypeScript puro: cidade, obras, quintal, oficina, passagem do tempo, progresso salvo e simulação. Nada aqui desenha nem sabe que existe tela. Preços, prazos e chances ficam só em `precos.ts`; o que o jogo sugere a cada momento, em `guia.ts`. |
| `src/partida.ts` | Junta as regras ao relógio e avisa a cena e a interface de cada acontecimento. |
| `src/cena` | Quintal, câmera, vidro da tela e paciência dos brinquedos. |
| `src/cena/cidade`, `src/cena/oficina` | Peças da caixa de papelão e da bancada: construções, monte, montinhos, bolinhas, moradores andando, soldados de tampinha, ferramentas. `planta.ts` diz onde fica cada lote e cada caminho. |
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
3. Rode `npm run simular` e confira o ritmo: caixa cheia em 12 minutos de jogo, primeira parede em 14, papelão ocupado em 30, varanda em 40 e prefeitura 3 por volta do dia 4. `testes/ritmo.test.ts` cobra esses números.

## Como criar uma construção

1. Ponha o preço, o limite e o que ela rende em `src/regras/precos.ts`, e o que ela faz em `src/regras/quintal.ts` ou `obras.ts`.
2. Desenhe em um arquivo próprio de `src/cena/cidade`, estendendo a base de `construcao.ts`, que já cuida de montar, quebrar, receber martelada e subir de nível. São três níveis, inteiros e quebrados.
3. Escreva os sons em `src/som/construcoes.ts` e a tela em `src/telas/Obras.tsx`.

## O que já tem lugar e ainda está desligado

- **Perigos:** a lista `catastrofes` da cidade está sempre vazia. A torre e o quartel já olham para ela (`perigosAVista`, em `quintal.ts`).
- **Plástico e metal:** `SEPARA`, em `precos.ts`, diz que parte da sucata da mineradora vira cada um depois da varanda. Hoje, zero.
- **Canteiro:** a prefeitura 3 aparece como meta, mas em obras (`PREFEITURA_PRONTA`).

## Como criar um som

1. Escreva a função em `src/som/efeitos.ts` (batidas, molas, apitos), `robo.ts`, `urso.ts`, `consertos.ts`, `cidade.ts`, `construcoes.ts` ou `coro.ts`, ou o tipo de fala em `src/som/fala.ts` (brinquedês).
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
