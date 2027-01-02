// A cidade: o que ela guarda e as contas que saem disso. Nada aqui muda a cidade nem sabe desenhar.
// Quem muda: `tempo.ts` (o relógio), `obras.ts` (construir, melhorar, quebrar), `quintal.ts` (sucata, torre e soldados) e `oficina.ts` (brinquedos).
import { RUMO, AREAS, BAIRROS, BARRACO, CAIXAS, CASA, CLASSES, COMODO, DE_SUCATA, FORNO, FUNCIONA, HUMOR, MINERADORA, MODELOS, NIVEL, PAGA, PLACA_SOLAR, PREFEITURA, QUARTEL, QUEBRA, REFORMA, RENDA, SO_BOLINHAS, type AreaId, type DeSucata, type Moeda, type PredioId } from './precos.ts';
import { LISTA_DE_COMODOS, MATERIAIS, PERSONAGENS, type ArmaId, type Classe, type ComodoId, type Enfeite, type Estrago, type FerramentaId, type Material, type MissaoId, type ModeloDeCasa, type PetId, type Problema, type Quer, type TarefaId, type Raridade, type Tipo, type UtensilioId } from './conteudo/index.ts';

/** Um brinquedo com nome próprio. `cores` guarda só os pedaços pintados. */
export interface Boneco { id: number; tipo: Tipo; nome: string; mania: number; tom: number; cores: Partial<Record<string, string>>; enfeite: Enfeite; raridade: Raridade; /** Filtram os acessórios: ver conteudo/pessoas.ts. */ menina: boolean; crianca: boolean }
export type Rumo = 'morador' | 'trabalhador';
/** O que ele quer, desde quando, e de quem ele viu e ficou com inveja. */
export interface Desejo { quer: Quer; desde: number; inveja: string | null }
/** Todas as horas são da idade da cidade. `consertado`: quando passou pela oficina. */
export interface Morador extends Boneco {
  consertado: number;
  /** De 0 a 100. O que é ruim derruba na hora; o que é bom sobe aos poucos, até o alvo que sai dos cinco indicadores. */
  humor: number;
  /** Parou de pagar por causa do imposto. Começa e termina na hora. `pazes`: a greve acabou, e ele paga normalmente enquanto a felicidade volta. */
  greve: boolean; pazes: boolean;
  /** Quanto do recomendado ele paga: 1 é o recomendado. */
  imposto: number;
  /** Nunca desce. `alegre` é o tempo que já passou feliz, contando para a próxima. */
  classe: Classe; alegre: number;
  desejo: Desejo | null;
  /** Até quando dura a alegria do último desejo atendido. */
  contente: number;
  /** A última pirraça que sofreu: de quem e quando. */
  sofreu: { de: Tipo; quando: number } | null;
  /** O que falta da função para completar mais uma volta: sucata, turista ou minutos de conserto. */
  junta: number;
  /** O cômodo em que o mecânico está trabalhando. `feito` vai de 0 a 1. */
  obra: Obra | null;
  pet: Pet | null;
  /** `berco` é quanto já juntou para o próximo filhote, e `crias`, quantos já vieram. */
  filhote: Filhote | null; berco: number; crias: number;
  /** A alegria de uma festa, por tempo limitado, e a última vez em que ele festejou e em que fez churrasquinho. */
  festa: { pontos: number; ate: number } | null; festejou: number | null; grelha: number | null;
  /** A Snow levou. Volta sozinho nesta hora. */
  levado: number | null;
  /** A greve veio de uma carta vencida, e não do imposto. */
  porCarta?: true;
  /** Até quando o imposto não provoca outra greve: ele acabou de ser atendido. */
  tregua?: number;
  /** Quando ele reclamou de cada coisa pela última vez. */
  queixou?: Partial<Record<Problema, number>>;
  /** Trabalhador que já morou na cidade e espera outra casa na oficina, guardado. */
  guardado?: true;
  /** O que o jogador escolheu para quem chegou pela porta. Sem isto, é morador. `trocou`: a última troca, que vale uma por dia. */
  rumo?: Rumo; trocou?: number;
}
/** O pet é do morador, e muda com ele. `desde` diz quem chegou antes à caixa; `aprontou`, a última bagunça; `portao`, que ele deixou a porta aberta para a Snow. */
export interface Pet { tipo: PetId; nome: string; desde: number; aprontou: number | null; portao?: true; junta: number }
/** `nobre`: o pai ou a mãe estava feliz quando ele cresceu. Null enquanto ainda apronta. */
export interface Filhote { nome: string; nasceu: number; nobre: boolean | null }
/** Mora no quartel. */
/** `posto`: a caixa que ele guarda. Sem posto, fica no quartel. */
export interface Soldado extends Boneco { arma: ArmaId; junta: number; posto?: AreaId }
/** Uma dupla: de -100 a 100. As horas dizem quando foi o último presente, a última briga e a última fuga da Snow vista a dois. */
export interface Relacao { valor: number; juntos: number; presente?: number; briga?: number; snow?: number; pirraca?: number; tarefa?: number;
  /** Os dois têm o aparelho da dupla: nada de pirraça entre eles. `agrado` é a última vez em que ele aproximou os dois. */
  aparelho?: true; agrado?: number;
  /** A última mudança, para o painel contar: quanto, por quê e quando. */
  mudou?: { quanto: number; porque: string; quando: number } }
/** O que dois vizinhos fizeram juntos, torto, exposto no quintal da caixa até `ate`. */
export interface Exposto { area: AreaId; que: TarefaId; quem: [number, number]; frase: string; ate: number }
export interface Obra extends Endereco { comodo: ComodoId; feito: number }
/** Um cômodo. `quebrou` é a hora em que quebrou, ou null; `remendo`, os blocos coloridos que o mecânico deixou: 1 é só colorido, 2 é feio de propósito. */
export interface Comodo { nivel: 1 | 2 | 3; quebrou: number | null; remendo: 0 | 1 | 2; /** Foi o pato que alagou. */ agua?: true }
export type Comodos = Record<ComodoId, Comodo>;
export type IndicadorId = 'imposto' | 'vizinhos' | 'casa' | 'conforto' | 'rua';
/** Uma carta. Queixa tem um `problema` de verdade, mesmo quando o texto culpa o vizinho, e some quando ele acaba. */
export interface Carta {
  id: number; de: number; desde: number; texto: string; lida: boolean;
  /** Null: não é queixa. É um elogio, ou alguém comentando a visita da Snow. */
  problema: Problema | null;
  /** O vizinho que incomoda de verdade e o cômodo que quebrou, quando é o caso. */
  alvo: number | null; comodo: ComodoId | null;
  /** Milissegundos de relógio que faltam para virar greve. Null: carta sem relógio. Zero: venceu. */
  resta: number | null;
  /** A primeira da cidade só ensina a resolver: não vira greve. */
  treino?: true;
  /** De quem o texto fala mal, e se a culpa era mesmo dele. */
  culpa: Tipo | null; injusta: boolean;
  /** Ele saiu para a rua com ela na mão. */
  chamou: boolean;
  elogio: boolean; presente: number; snow?: true;
}
/** Uma construção. `guardado` espera um toque: bolinhas na porta da moradia, sucata na caçamba da mineradora. `uso` é o tempo desde a obra ou o último conserto. */
export interface Predio { tipo: PredioId; modelo: ModeloDeCasa; nivel: number; morador: number | null; guardado: number; uso: number; quebrado: boolean;
  /** Só nas moradias. `abalo` é a hora do último cômodo quebrado: no máximo um por dia. */
  comodos: Comodos; utensilios: (UtensilioId | null)[]; abalo: number | null;
  /** O que já se gastou nela, para a hora de vender. */
  gasto: { sucata: number; bolinhas: number };
  /** Vazia por despejo: ninguém chega sozinho antes desta hora. */
  vago?: number;
  /** O utensílio que o gato derrubou, pela vaga, e para onde a formiga levou o sofá. */
  caido?: number; sofa?: Endereco;
  /** O presente que a Snow deixou na porta, e desde quando. */
  coco?: number;
  /** Utensílios que o jogador desligou: não fazem bem ao dono nem mal ao vizinho. */
  desligados?: UtensilioId[];
  /** Enfeite de tralha na parede da sala, e até quando vale. */
  enfeite?: { qual: number; ate: number };
  /** Mineradora: sobrou de antes e espera ser vendida, ou está derretendo vidro. */
  desligada?: true; forno?: true }
export const comodosNovos = (): Comodos => Object.fromEntries(LISTA_DE_COMODOS.map((k) => [k, { nivel: 1, quebrou: null, remendo: 0 }])) as unknown as Comodos;
/** Um conserto esperando na oficina. O que vem da `fabrica` é um brinquedo novo, à espera do último gesto; o da `chegada` apareceu na porta e quer casa. `feitos` lembra o que já ficou pronto, para dar para parar no meio. */
export interface Servico { id: number; origem: 'monte' | 'morador' | 'maquina' | 'fabrica' | 'chegada'; quem: Boneco; estragos: Estrago[]; feitos: Estrago[] }
/** `corda` é o tempo de mola que falta; `rumo`, quanto do próximo punhado ele já juntou, de 0 a 1; `gasto`, a corda usada desde o último reparo. */
export interface Maquina { quem: Boneco; pronta: boolean; corda: number; rumo: number; gasto: number }
/** Sucata no chão do quintal, de um tipo só, que se vê antes do toque. Os ocultos só aparecem para quem tem torre. `lugar` é um ponto da planta. */
/** `area`: está num canto fixo daquela caixa. Sem ela, está na grama do pátio, como no começo. `avistado`: a torre achou coisa boa embaixo. */
export interface Montinho { id: number; lugar: number; vale: number; oculto: boolean; feito: Material; area?: AreaId; avistado?: true }

export interface Cidade {
  id: string; nome: string;
  /** Parada de vez: nada rende, nada quebra e ninguém chega até o jogador continuar. Como tudo aqui conta pela idade da cidade, nenhum prazo anda. */
  pausada: boolean;
  /** Hora do aparelho em que a cidade foi vista pela última vez. É a única data de verdade: o resto são durações, por isso guardar na prateleira para o tempo. */
  visto: number;
  /** Milissegundos que a cidade já viveu. */
  relogio: number;
  /** Os três tipos de sucata na mão. São os mesmos recursos que as fábricas vão produzir. A pilha ainda não existe. */
  recursos: Record<Material, number> & { pilha: number };
  /** Bolinhas na mão e tudo o que já juntou. Sucata e bolinhas nunca se trocam. */
  catada: number; bolinhas: number; ganhas: number;
  sorte: number; proximo: number;
  areas: Partial<Record<AreaId, (Predio | null)[]>>;
  moradores: Morador[];
  /** A caixa que está na tela. */
  aberta: AreaId;
  /** Onde o jogador deixou a câmera, para a cidade abrir no mesmo lugar. */
  vista?: { x: number; z: number; d: number; az: number };
  /** Prontos, sentados no banco da oficina à espera de uma casa. Não pagam imposto, e a felicidade deles fica parada. */
  esperando: Morador[];
  /** Os soldados do quartel, e a hora, na idade da cidade, em que o escudo acaba. */
  tropa: Soldado[]; escudo: number;
  /** Em que caixas há posto de guarda. */
  postos: AreaId[];
  /** Utensílios que sobraram de casas vendidas. */
  estoque: Partial<Record<UtensilioId, number>>;
  /** As duplas que já se conhecem, pelos números dos dois, e as cenas que cada dupla de tipos já fez. */
  relacoes: Record<string, Relacao>; cenas: Record<string, string[]>;
  /** Quando chega o próximo, quem não deve ser e a última recusa que pagou. */
  chegada: { em: number | null; evita: Tipo | null };
  /** Quem manda, e a eleição que ainda espera o jogador. */
  prefeito: Tipo | null; eleicao: Tipo[] | null; falou: string[];
  /** Avisos da migração, que o jogador ainda não leu. */
  notas: string[];
  /** A oficina da aba já foi construída? É a primeira coisa que o jogador levanta. */
  temOficina: boolean;
  oficina: Servico[];
  monte: { punhados: number; cavados: number; seco: number };
  maquina: Maquina | null;
  /** `peca` é o tempo até a próxima peça cair no quintal; `avista`, até a torre achar outro monte escondido. */
  /** `cantos`: quanto falta para cair sucata nos cantos de cada caixa. `cata`: o pedaço de sucata que os catadores ainda estão juntando. */
  quintal: { montinhos: Montinho[]; peca: number; avista: number; cantos: Partial<Record<AreaId, number>>; cata: number };
  /** Relógio dos soldados. Só anda com o jogo aberto. */
  ronda: number;
  /** Tempo que falta para outra construção poder quebrar. */
  respiro: number;
  ferramentas: FerramentaId[];
  /** Estragos que o jogador já consertou alguma vez, e quantos consertos fez. */
  sabe: Estrago[]; consertos: number;
  enguico: number;
  /** Tempo até a próxima visita, quantas já fez na vida da cidade, o que aprontou na última e quantas cartas já falaram dela nesta partida. */
  snow: { espera: number; visitas: number; ultimas: string[]; cartas: number; /** Vez do rodízio do que ela rouba. */ vez: number };
  /** O que já foi mostrado: primeiras vezes, avisos e metas batidas. */
  marcos: string[];
  foto: string;
  prefeitura: number;
  cartas: Carta[];
  /** As tarefas a dois que ainda estão à vista. */
  expostos: Exposto[];
  /** Frases que já saíram, por brinquedo: cada uma só volta depois de todas as outras. */
  ditas: Partial<Record<Tipo, string[]>>;
  /** Zera a cada visita: quantas cartas já interromperam, quantos elogios vieram, que pares já fizeram pirraça e o tempo até a próxima cena. */
  partida: { /** Tempo de jogo até a próxima queixa poder chegar. */ carta: number; cartas: number; elogios: number; pares: string[]; aberta: number; proxima: number; roubos: number; passeata: Partial<Record<AreaId, number>>; pets: number };
  /** Com o jogo fechado: há quanto tempo e quantos cômodos já quebraram. */
  fora: { tempo: number; quebras: number; /** Tempo sem escudo e se a Snow já passou nesta ausência. */ aberto: number; roubo: boolean };
  /** Quando cada missão em andamento começou a valer, quando cada uma foi cumprida e quantas cartas injustas o jogador resolveu. */
  missoes: { desde: Partial<Record<MissaoId, number>>; feitas: Partial<Record<MissaoId, number>>; injustas: number };
  // Lugares reservados para as próximas etapas. Ficam vazios até lá.
  energia: { paineis: number; baterias: number };
  profissoes: unknown[]; vizinhos: unknown[]; amigos: unknown[]; exercito: unknown[]; investimentos: unknown[]; emprestimos: unknown[]; catastrofes: unknown[];
}

/** Sorteio que mora na cidade: fechar e abrir o jogo não muda o que ia sair do monte. */
export function sortear(c: Cidade): number { c.sorte = (c.sorte * 16807) % 2147483647; return (c.sorte - 1) / 2147483646; }
export const escolher = <T,>(c: Cidade, l: readonly T[]): T => l[Math.floor(sortear(c) * l.length)];

// ---------- o que está de pé ----------
export interface Endereco { area: AreaId; lote: number }
export interface Erguido extends Endereco { predio: Predio }
/** Todas as construções, com a área e o lote de cada uma. */
export function predios(c: Cidade): Erguido[] {
  return (Object.keys(c.areas) as AreaId[]).flatMap((area) => c.areas[area]!.flatMap((predio, lote) => (predio ? [{ area, lote, predio }] : [])));
}
export const abriga = (p: Predio): boolean => p.tipo === 'barraco' || p.tipo === 'casa';
export const moradias = (c: Cidade): Erguido[] => predios(c).filter((x) => abriga(x.predio));
export const achar = (c: Cidade, tipo: PredioId): Erguido | undefined => predios(c).find((x) => x.predio.tipo === tipo);
export const quantos = (c: Cidade, tipo: PredioId): number => predios(c).filter((x) => x.predio.tipo === tipo).length;
/** Lotes sem nada em cima, na ordem em que as áreas abriram. */
export const lotesLivres = (c: Cidade): Endereco[] => (Object.keys(c.areas) as AreaId[]).flatMap((area) => c.areas[area]!.flatMap((p, lote) => (p ? [] : [{ area, lote }])));
/** Casa de verdade só nasce da varanda em diante; no começo, tudo é de sucata. */
export const terraDeSucata = (area: AreaId): boolean => AREAS[area].bairro === 'comeco';
export const caixasAbertas = (c: Cidade): AreaId[] => CAIXAS.filter((a) => c.areas[a]);
export const cheia = (c: Cidade, a: AreaId): boolean => !!c.areas[a]?.every(Boolean);
export const moradorDe = (c: Cidade, p: Predio | null | undefined): Morador | undefined => (p?.morador == null ? undefined : c.moradores.find((m) => m.id === p.morador));

// ---------- preços ----------
export interface Preco { quanto: number; moeda: Moeda }
/** A sucata toda, dos três tipos. */
export const sucata = (c: Cidade): number => c.recursos.metal + c.recursos.pano + c.recursos.plastico;
export const saldo = (c: Cidade, m: Moeda): number => (m === 'sucata' ? sucata(c) : c.bolinhas);
export const podePagar = (c: Cidade, p: Preco): boolean => saldo(c, p.moeda) >= p.quanto;
/** Quanto custa a casa comum neste bairro. No começo, é a reforma do barraco. */
const comum = (area: AreaId): number => (terraDeSucata(area) ? REFORMA : BAIRROS[AREAS[area].bairro].preco);
export const precoDaCasa = (area: AreaId, modelo: ModeloDeCasa): number => comum(area) * MODELOS[modelo].preco;
const moedaDeObra = (c: Pick<Cidade, 'prefeitura'>, m: Moeda): Moeda => (c.prefeitura >= SO_BOLINHAS ? 'bolinhas' : m);
export const precoDeConstruir = (c: Pick<Cidade, 'prefeitura'>, tipo: PredioId, area: AreaId, modelo: ModeloDeCasa = 'papelao'): Preco => (tipo === 'casa' ? { quanto: precoDaCasa(area, modelo), moeda: 'bolinhas' } : { quanto: DE_SUCATA[tipo].preco, moeda: moedaDeObra(c, 'sucata') });
const base = (tipo: PredioId, area: AreaId, modelo: ModeloDeCasa): number => (tipo === 'casa' ? BAIRROS[AREAS[area].bairro].preco * MODELOS[modelo].preco : DE_SUCATA[tipo].preco);
const passoDoNivel = (tipo: PredioId, area: AreaId, modelo: ModeloDeCasa, nivel: number): number => Math.round(base(tipo, area, modelo) * NIVEL.encarece ** (nivel - 1));
/** Preço para chegar a este nível, vindo do anterior. O quartel tem tabela própria. */
export const precoDoNivel = (c: Pick<Cidade, 'prefeitura'>, area: AreaId, p: Pick<Predio, 'tipo' | 'modelo'>, nivel: number): Preco => {
  if (p.tipo === 'quartel') { const q = QUARTEL.niveis[nivel - 1]; return { quanto: q.preco, moeda: moedaDeObra(c, q.moeda) }; }
  return { quanto: passoDoNivel(p.tipo, area, p.modelo, nivel), moeda: moedaDeObra(c, nivel <= NIVEL.sucata ? 'sucata' : 'bolinhas') };
};
/** Tudo o que uma casa deste modelo custou até este nível. */
export const valorDoModelo = (area: AreaId, modelo: ModeloDeCasa, nivel: number): number => { let v = precoDaCasa(area, modelo); for (let n = 2; n <= nivel; n++) v += passoDoNivel('casa', area, modelo, n); return v; };
/** O que é de sucata para no nível 3. O quartel segue a prefeitura, nível por nível, e o resto, o teto dela. */
export const nivelMaximo = (c: Cidade, tipo: PredioId): number => (tipo === 'quartel' ? QUARTEL.niveis.filter((q) => q.prefeitura <= c.prefeitura).length : Math.min(tipo === 'casa' ? Infinity : NIVEL.sucata, PREFEITURA[Math.min(c.prefeitura, PREFEITURA.length) - 1].maximo));
export const precoDaPrefeitura = (nivel: number): Preco | null => { const p = PREFEITURA[nivel - 1]; return p ? { quanto: p.preco, moeda: p.moeda } : null; };
export const precoDoRemendo = (p: Predio): Preco => ({ quanto: QUEBRA.preco * p.nivel * (p.tipo === 'casa' ? QUEBRA.forte : 1), moeda: 'sucata' });
export const marteladas = (p: Predio): number => QUEBRA.marteladas * (p.tipo === 'casa' ? QUEBRA.forte : 1);

// ---------- o que cada coisa rende ----------
const porNivel = (nivel: number): number => nivel * NIVEL.rende ** (nivel - 1);
/** Valor de uma tabela que tem um número por nível. Passou do fim, vale o último. */
export const doNivel = (tabela: readonly number[], nivel: number): number => tabela[Math.min(nivel, tabela.length) - 1];
/** Quebrada, a construção trabalha pela metade. */
export const forca = (p: Predio): number => (p.quebrado ? QUEBRA.rende : 1);
export const rendaDoNivel = (area: AreaId, nivel: number, tipo: PredioId = 'casa', modelo: ModeloDeCasa = 'papelao'): number => (tipo === 'barraco' ? BARRACO.renda : BAIRROS[AREAS[area].bairro].renda * MODELOS[modelo].imposto) * porNivel(nivel);
/** Parte da renda que sobra depois da manutenção. */
const liquido = (c: Cidade, n: number): number => (c.prefeitura >= RENDA.manutencaoDesde ? Math.max(0, 1 - RENDA.manutencao * n) : 1);

// ---------- humor e imposto ----------
export type Clima = 'festa' | 'normal' | 'quebra' | 'greve';
export const clima = (m: Pick<Morador, 'humor' | 'greve' | 'pazes'>): Clima => (m.greve ? 'greve' : m.pazes && m.humor < HUMOR.festa ? 'normal' : m.humor < HUMOR.normal ? 'quebra' : m.humor < HUMOR.festa ? 'normal' : 'festa');
/** Quanto a função dele rende agora. */
export const rendimento = (m: Pick<Morador, 'humor' | 'greve' | 'pazes' | 'levado'>): number => (m.levado === null ? FUNCIONA[clima(m)] : 0);
/** Níveis de cômodo acima do primeiro, na casa toda. */
export const melhorias = (p: Pick<Predio, 'comodos'>): number => LISTA_DE_COMODOS.reduce((s, k) => s + p.comodos[k].nivel - 1, 0);
/** A cozinha e a placa solar aumentam o recomendado. Cozinha quebrada não ajuda ninguém. */
const extras = (p: Predio): number => 1 + (p.comodos.cozinha.quebrou === null ? COMODO.cozinha[p.comodos.cozinha.nivel - 1] : 0) + (temUtensilio(p, 'placaSolar') ? PLACA_SOLAR : 0);
/** Quanto a casa vale por hora: o tamanho e o modelo dela, sem contar quem mora nem como ele está. */
export const valorDaCasa = (area: AreaId, p: Predio): number => rendaDoNivel(area, p.nivel, p.tipo, p.modelo) * extras(p);
/** O imposto recomendado, em bolinhas por hora: valor da casa vezes a classe do morador. */
export const recomendado = (area: AreaId, p: Predio, m: Pick<Morador, 'classe' | 'rumo'>): number => valorDaCasa(area, p) * CLASSES.imposto[m.classe] * (m.rumo === 'trabalhador' ? RUMO.imposto : 1);
/** O que ele paga por hora, sem descontar o humor. */
export const impostoCobrado = (area: AreaId, p: Predio, m: Pick<Morador, 'classe' | 'imposto' | 'rumo'>): number => recomendado(area, p, m) * m.imposto;
/** O que chega de verdade à porta: o imposto, o humor e a manutenção. Quem a Snow levou não paga enquanto não volta. */
export function rendaDoPredio(c: Cidade, area: AreaId, p: Predio, n = predios(c).length): number { const m = abriga(p) ? moradorDe(c, p) : undefined; return m && m.levado === null ? impostoCobrado(area, p, m) * PAGA[clima(m)] * liquido(c, n) : 0; }
/** Bolinhas por hora com o jogo aberto. */
export function rendaPorHora(c: Cidade): number { const l = predios(c); return l.reduce((s, { area, predio }) => s + rendaDoPredio(c, area, predio, l.length), 0); }
/** Sucata por hora de uma mineradora, e quanto cabe na caçamba dela. */
export const escavaPorHora = (nivel: number, aberto: boolean): number => (aberto ? MINERADORA.aberto : MINERADORA.fechado) * porNivel(nivel);
export const cacamba = (nivel: number): number => Math.round(escavaPorHora(nivel, false) * MINERADORA.horas);
/** O forno de cacos: bolinhas por hora, e nunca mais que uma parte do imposto da cidade. */
export const vidroPorHora = (c: Cidade, nivel: number, aberto: boolean): number => Math.min(escavaPorHora(nivel, aberto), FORNO.limite * rendaPorHora(c));
/** Em que moeda esta construção guarda o que rende. */
export const moedaDe = (p: Predio): Moeda => (abriga(p) || p.forno ? 'bolinhas' : 'sucata');
/** O que espera um toque: bolinhas nas portas ou sucata nas caçambas. */
export const guardado = (c: Cidade, moeda: Moeda): number => predios(c).reduce((s, { predio }) => s + (moedaDe(predio) === moeda ? Math.floor(predio.guardado + 1e-6) : 0), 0);

/** Entra na conta. Sucata sem tipo dito se divide em três; o que não divide certo vai para o tipo que falta mais. */
export function receber(c: Cidade, moeda: Moeda, n: number, feito?: Material): number {
  if (moeda === 'bolinhas') { c.bolinhas += n; c.ganhas += n; return n; }
  if (feito) c.recursos[feito] += n;
  else { const parte = Math.floor(n / 3); for (const m of MATERIAIS) c.recursos[m] += parte; for (let i = parte * 3; i < n; i++) c.recursos[menos(c)]++; }
  c.catada += n;
  return n;
}
const menos = (c: Cidade): Material => MATERIAIS.reduce((a, b) => (c.recursos[b] < c.recursos[a] ? b : a));
/** Enquanto a cidade não tem robô, a construção deixa de lado o que ele vai precisar. */
const guardar = (c: Cidade): Receita => (quantosDe(c, 'robo') ? {} : PERSONAGENS.robo.receita);
/** Construção aceita qualquer sucata, e a conta sai do tipo que mais sobra: assim ela não leva o que um brinquedo ia precisar. */
export function pagar(c: Cidade, p: Preco): boolean {
  if (!podePagar(c, p)) return false;
  if (p.moeda === 'bolinhas') { c.bolinhas -= p.quanto; return true; }
  const g = guardar(c), folga = (m: Material) => (c.recursos[m] > 0 ? c.recursos[m] - (g[m] ?? 0) : -Infinity);
  for (let i = 0; i < p.quanto; i++) c.recursos[MATERIAIS.reduce((a, b) => (folga(b) > folga(a) ? b : a))]--;
  return true;
}
/** Uma receita pede cada tipo na medida certa. */
export type Receita = Partial<Record<Material, number>>;
export const temReceita = (c: Cidade, r: Receita): boolean => MATERIAIS.every((m) => c.recursos[m] >= (r[m] ?? 0));
export const faltaDaReceita = (c: Cidade, r: Receita): Receita => Object.fromEntries(MATERIAIS.flatMap((m) => { const f = Math.ceil((r[m] ?? 0) - c.recursos[m]); return f > 0 ? [[m, f]] : []; }));
export function gastar(c: Cidade, r: Receita): boolean { if (!temReceita(c, r)) return false; for (const m of MATERIAIS) c.recursos[m] -= r[m] ?? 0; return true; }

export function marcar(c: Cidade, m: string): boolean { if (c.marcos.includes(m)) return false; c.marcos.push(m); return true; }
/** Cidade que ganhou nome e mais nada. É quando o tutorial aparece sozinho: quem já mexeu só vê se pedir. */
export const semComeco = (c: Cidade): boolean => !c.marcos.includes('tutorial') && !c.monte.cavados && !c.catada && !c.temOficina;
/** Onde um morador mora. */
export const casaDe = (c: Cidade, id: number): Erguido | undefined => moradias(c).find((x) => x.predio.morador === id);
export const quebradosDaCasa = (p: Predio): ComodoId[] => LISTA_DE_COMODOS.filter((k) => p.comodos[k].quebrou !== null);
/** O utensílio está na casa e em pé: o que o gato derrubou não funciona até alguém tocar nele. */
export const temUtensilio = (p: Predio, u: UtensilioId): boolean => p.utensilios.some((x, i) => x === u && p.caido !== i) && !p.desligados?.includes(u);
/** Quanto do efeito de um cômodo vale agora: quebrado, ele não ajuda. */
export const nivelInteiro = (p: Predio, k: ComodoId): 1 | 2 | 3 => (p.comodos[k].quebrou === null ? p.comodos[k].nivel : 1);
/** O balde segura a goteira por um dia; o pato mora embaixo dela. */
export const incomoda = (c: Cidade, p: Predio, k: ComodoId, pato = false): boolean => { const { quebrou: q, agua } = p.comodos[k]; return q !== null && !(k === 'telhado' && !agua && (pato || (temUtensilio(p, 'balde') && c.relogio - q < CASA.balde))); };
/** Um número de 0 a 1 que só depende da cidade, da hora e do assunto. As regras do humor usam este dado, e não o do monte: assim, olhar a cidade aos pedaços não muda o que ia acontecer. */
export function dado(c: Cidade, quando: number, ...assunto: (number | string)[]): number {
  let h = 2166136261;
  for (const k of `${c.id}|${Math.round(quando / HUMOR.passo)}|${assunto.join('|')}`) h = Math.imul(h ^ k.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Todos os brinquedos com nome na cidade, onde quer que estejam. */
export const todos = (c: Cidade): Boneco[] => [...c.moradores, ...c.esperando, ...c.tropa, ...c.oficina.filter((s) => s.origem === 'fabrica' || s.origem === 'chegada').map((s) => s.quem)];
/** Quantos deste tipo a cidade já tem, contando os que esperam. */
export const quantosDe = (c: Cidade, t: Tipo): number => todos(c).filter((b) => b.tipo === t).length;
export type { DeSucata };
