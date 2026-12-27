# Toy Town

Uma cidade de brinquedos em 3D para jogar no iPhone. Tudo é brinquedo, tudo reage ao toque e nenhuma animação fica sem som.

O jogador cata sucata no quintal, fabrica moradores na oficina, dá uma casa para cada um numa cidade de papelão e cobra imposto. São dez brinquedos, cada um com um jeito, um desafeto, um amigo e uma opinião sobre o prefeito. Quem está feliz faz festa em casa; quem está bravo vai para a rua, apronta com o vizinho e manda carta. A **Snow**, uma poodle toy de plástico, passa de vez em quando e bagunça tudo.

- **Oficina:** cada brinquedo tem uma ficha (o que faz, quanto paga, com quem briga) e o último gesto da montagem é do jogador. São sete gestos: dar banho, encaixar, martelar, costurar, parafusar, dar corda e pintar.
- **Humor:** cinco luzes explicam o humor de cada morador: imposto, vizinhos, casa, conforto e rua. Imposto baixo dá festa, imposto alto dá briga, e as duas coisas têm graça.
- **Casas por dentro:** seis cômodos com três níveis cada, utensílios que resolvem um problema e criam outro, e cenas de festa, dia comum, quebra-pau e greve para cada brinquedo.
- **Rua:** pirraças, bate-bocas, encontros de amigos, passeios, cartas e o mecânico de blocos, que conserta tudo com a cor errada.
- **Cidade:** treze caixas de papelão, seis lotes em cada uma. Só a caixa aberta aparece e só ela corre perigo; um arrasto para o lado passa para a próxima. Barraco, mineradora, torre de vigia e quartel custam só sucata.
- **Prefeitura:** o prefeito é eleito, comenta o que o jogador faz e mostra o que falta para o próximo nível, que abre caixas, casas e melhorias.
- **Classes:** morador feliz sobe de classe, paga mais e aceita casas melhores. Pode mudar de casa de graça, trocar com um vizinho ou ser mandado embora.
- **Relações:** cada par vai de desafeto a amigo, conforme o que vivem juntos. Quatro amigos na mesma caixa fazem uma festa.
- **Pets:** cachorro, gato, pato e formiga. Cada um ajuda, apronta uma vez por dia e tem um morador preferido.
- **Quartel:** os soldados moram nele e atiram na Snow sozinhos enquanto houver escudo.
- **Pausa:** para a cidade inteira, mesmo com o jogo fechado, até tocar em continuar.
- **Minhas cidades:** copiar, abrir, renomear e começar outra. Abrir uma cópia guarda sozinho a cidade que estava na mesa. O progresso fica no aparelho, com versão e cópia de segurança.
- **Tutorial:** oito passos, com voltar e pular.
- **Modo de teste:** em "Minhas cidades", para pular horas ou dias, forçar um humor, uma pirraça, um estrago, um pet, um filhote, uma festa, o escudo, o nível da prefeitura ou a Snow, e desfazer tudo depois.
- **Bastidores:** cenas de cada morador, 40 bonecos com medidor de quadros por segundo, "Quem falou?" e a mesa de sons.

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
| `src/bonecos/novos` | Os outros sete, num corpo só (`figura.ts`) com as peças e medidas de cada um (`partes.ts`). |
| `src/bonecos/gesto.ts`, `fantoche.ts` | A língua corporal comum: uma cena é escrita uma vez, e cada corpo a traduz do seu jeito. |
| `src/regras` | As regras do jogo em TypeScript puro: cidade, obras, quintal, oficina, passagem do tempo, progresso salvo e simulação. Nada aqui desenha nem sabe que existe tela. Preços, prazos e chances ficam só em `precos.ts`; o que o jogo sugere a cada momento, em `guia.ts`. |
| `src/partida.ts` | Junta as regras ao relógio e avisa a cena e a interface de cada acontecimento. |
| `src/cena` | Quintal, câmera, vidro da tela e paciência dos brinquedos. |
| `src/cena/cidade`, `src/cena/oficina` | Peças da caixa de papelão e da bancada: construções, monte, montinhos, bolinhas, moradores andando, soldados de tampinha, ferramentas. `planta.ts` diz onde fica cada lote e cada caminho. |
| `src/cena/cenas` | Uma classe por tela: quem aparece, onde fica a câmera e o que o toque faz. Os consertos ficam em `consertos/`. |
| `src/cena/teatro` | As cenas engraçadas: dentro de casa (`robo-urso-palhaco.ts`, `os-sete.ts`) e na rua (`rua.ts`), com os objetos em `coisas.ts`. |
| `src/cena/multidao.ts` | Desenha muitos bonecos iguais de uma vez. Usa as versões leves de cada boneco. |
| `src/som` | Sons gerados por código, o tocador e a partitura de cada animação. |
| `src/telas` | Interface em React: entrada, botões, mesa de sons e medidor de desempenho. |
| `src/nucleo` | Contas, peças de geometria, o progresso guardado no aparelho (`guarda.ts`) e a troca de versão (`versao.ts`). |
| `ferramentas` | A simulação e o modelo do arquivo que deixa o jogo abrir sem internet. |
| `bancada.html` | Bancada para fotografar qualquer animação em um instante exato. Não entra no site. |

## Progresso salvo

O formato tem número de versão (`src/regras/salvo.ts`). Mudou o formato? Aumente o número e escreva a passagem do antigo para o novo em `PASSOS`, com teste. Uma atualização nunca pode apagar uma cidade: o que não dá para ler fica guardado à parte, e um arquivo de versão mais nova não é tocado.

O progresso vai para o IndexedDB, com a cópia anterior ao lado e uma cópia curta no `localStorage` para o caso de o aplicativo ser fechado no meio da gravação.

## Como mudar ou acrescentar conteúdo

- **Frases das cartas:** `src/regras/conteudo/cartas.ts`. Uma linha a mais na lista certa basta.
- **Jeito, desafeto, amigo e ficha de cada brinquedo:** `src/regras/conteudo/personagens.ts`. O que ele paga e o que cada coisa pesa no humor: `src/regras/precos.ts`.
- **Cena nova em casa:** uma função do tempo em `src/cena/teatro`, ligada em `index.ts`. **Pirraça nova:** uma entrada em `PIRRACAS`, em `teatro/rua.ts`. `testes/teatro.test.ts` roda todas do começo ao fim.
- **Utensílio:** texto em `conteudo/utensilios.ts`, efeito em `precos.ts` e desenho em `src/cena/teatro/coisas.ts`.
- **Caixa nova:** uma entrada em `AREAS`, em `precos.ts`, e a estampa em `src/cena/cidade/estampas.ts`. **Pet:** frases e bagunça em `conteudo/pets.ts`, efeito em `src/regras/pets.ts` e cenas em `teatro/bichos.ts`. **Prefeito:** falas em `src/regras/conteudo`.
- **Casa nova:** desenhe em `src/cena/cidade/casas-novas.ts`. **Estrago novo:** escreva o gesto em `src/cena/cenas/consertos` e ligue em `src/cena/cenas/oficina.ts`.
- Mudou número? Rode `npm run simular` e confira o ritmo: caixa cheia entre 8 e 12 minutos de jogo, prefeitura 2 no primeiro ou segundo dia e prefeitura 3 por volta do dia 4. `testes/ritmo.test.ts` cobra esses números.

## Como criar uma construção

1. Ponha o preço, o limite e o que ela rende em `src/regras/precos.ts`, e o que ela faz em `src/regras/quintal.ts` ou `obras.ts`.
2. Desenhe em um arquivo próprio de `src/cena/cidade`, estendendo a base de `construcao.ts`, que já cuida de montar, quebrar, receber martelada e subir de nível. São três níveis, inteiros e quebrados.
3. Escreva os sons em `src/som/construcoes.ts` e a tela em `src/telas/Obras.tsx`.

## O que já tem lugar e ainda está desligado

- **Placa solar:** aparece na lista de utensílios como "em breve" (`DE_UTENSILIO.placaSolar.desde`).
- **Perigos de cada bairro e energia:** os bairros já têm nome, preço e nível, e os perigos aparecem como "em breve".

## Como criar um som

1. Escreva a função em `src/som/efeitos.ts` (batidas, molas, apitos), `robo.ts`, `urso.ts`, `consertos.ts`, `cidade.ts`, `construcoes.ts`, `turma.ts`, `vizinhanca.ts` ou `coro.ts`, ou o tipo de fala em `src/som/fala.ts` (brinquedês).
2. Registre em `src/som/receitas.ts` com nome, dono, volume e pelo menos cinco variações. Ele aparece sozinho na mesa de sons.
3. Coloque no tempo certo em `src/som/partituras.ts`, usando as constantes da própria animação, para o som acompanhar se o movimento mudar.

A origem de cada som está em [SONS.md](SONS.md).

## Como criar um morador

1. Ponha as peças e medidas em `src/bonecos/novos/partes.ts`. O corpo comum (`figura.ts`) já anda, fala, olha, desmonta e entende todas as cenas.
2. Escreva o personagem em `conteudo/personagens.ts`, as cartas em `conteudo/cartas.ts` e a voz em `src/som/turma.ts`.
3. Escreva as cenas dele em `src/cena/teatro/os-sete.ts` e as duas pirraças em `teatro/rua.ts`. Os testes acusam o que faltar.

## Medidor

O botão de fps abre o painel com quadros por segundo, pior momento, tempo de abertura, triângulos e nitidez. O jogo limita a nitidez a 2x e baixa um pouco sozinho se o aparelho não acompanhar.
