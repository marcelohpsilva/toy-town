// O que cada coisa faz quando leva um toque: sempre um movimento e um som.
import type { Alvo } from './cenas/cena';
import type { Mundo } from './mundo';

type Reacao = (m: Mundo, a: Alvo) => void;
const sorte = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
let apertos: number[] = [];

export const REACOES: Record<string, Reacao> = {
  palhaco(m, { parte }) {
    const p = m.palhaco;
    if (p.escondido && parte !== 'sapato' && parte !== 'manivela') { p.cutucar('caixa'); m.dizer('tampaFecha', { vol: 0.4, tom: 4 }); m.dizer(m.sortear(['ue', 'dica', 'opa']), { vol: 0.9, abafado: true }, 0.12); return; }
    p.cutucar(parte);
    if (parte === 'nariz') { m.dizer('buzina'); if (Math.random() < 0.45) m.dizer(m.sortear(['ai', 'opa', 'ue']), {}, 0.24); }
    else if (parte === 'sapato') { m.dizer('sapato', { vol: 1.2 }); m.dizer('sapato', { vol: 1.1, tom: -4 }, 0.13); }
    else if (parte === 'caixa' || parte === 'tampa') { m.dizer('tampaFecha', { vol: 0.45, tom: 3 }); m.dizer('boing', { vol: 0.4, tom: 3 }, 0.03); }
    else if (parte === 'manivela') { for (let i = 0; i < 3; i++) m.dizer('catraca', { vol: 1.3 }, i * 0.07); m.dizer('caixinha', { tom: sorte([0, 4, 7, 12]) }, 0.05); }
    else if (parte === 'mao') { m.dizer('luva', { vol: 1.5 }); m.dizer('risadinha', {}, 0.08); }
    else { m.dizer('boing'); m.dizer(m.sortear(['risadinha', 'opa', 'ue', 'ai', 'risada', 'soluco']), {}, 0.1); }
  },
  robo(m, { parte }) {
    const r = m.robo;
    r.cutucar(parte);
    if (parte === 'antena') { m.dizer('antena'); m.dizer(m.sortear(['bipSusto', 'bipDuvida']), {}, 0.15); }
    else if (parte === 'orelha') { for (let i = 0; i < 4; i++) m.dizer('botao', { tom: i }, i * 0.07); m.dizer('bipDuvida', { tom: 3 }, 0.28); }
    else if (parte === 'porta' || parte === 'pilha') { m.dizer('portinha', { vol: 1.1 }); m.dizer('bipSusto', { tom: 2 }, 0.1); }
    else if (parte === 'pe') { m.dizer('passoLata'); m.dizer('passoLata', { tom: -3 }, 0.12); }
    else if (parte === 'mao') { m.dizer('garra'); m.dizer('garra', { tom: 2 }, 0.11); m.dizer('bipOi', {}, 0.2); }
    else if (parte === 'coisa') m.dizer('toco');
    else { m.dizer('lata'); m.dizer(m.sortear(['bipSusto', 'bipDuvida', 'bipOi', 'bipDesculpa']), {}, 0.12); }
  },
  urso(m, { parte }) {
    m.urso.cutucar(parte);
    if (parte === 'barriga') { m.dizer('fuic'); m.dizer('urRisada', {}, 0.2); }
    else if (parte === 'nariz') { m.dizer('fuic', { vol: 0.5, tom: 7 }); m.dizer('urAh', {}, 0.12); m.dizer(m.sortear(['urTudoBem', 'urHum']), { vol: 0.8 }, 0.75); }
    else if (parte === 'bolha') { m.dizer('ploc', { vol: 1.2 }); m.dizer('urAcordou', {}, 0.08); }
    else if (parte === 'touca' || parte === 'pompom') { m.dizer('chocalho', { vol: 0.7, tom: 5 }); m.dizer('urUe', { vol: 0.9 }, 0.1); }
    else if (parte === 'pe') { m.dizer('passoFofo', { vol: 1.4 }); m.dizer('passoFofo', { vol: 1.2, tom: -3 }, 0.13); m.dizer('urRisada', { tom: 2 }, 0.1); }
    else if (parte === 'mao') { m.dizer('tapinha', { vol: 1.3 }); m.dizer('tapinha', { vol: 1.1, tom: 2 }, 0.14); m.dizer('urOi', {}, 0.12); }
    else if (parte === 'coisa') m.dizer('varrida');
    else { m.dizer('fumf', { vol: 0.5, tom: 3 }); m.dizer(m.sortear(['urHum', 'urTudoBem', 'urUe', 'urSonho', 'urOi']), {}, 0.12); }
  },
  bolinhas(m, { parte }) {
    m.bolinhas.cutucar();
    m.dizer('aperto', { tom: parte === 'nariz' ? 4 : 0 });
    const agora = performance.now();
    apertos = [...apertos.filter((x) => agora - x < 2500), agora];
    // muito aperto seguido: ela responde
    if (apertos.length >= 4 && m.tela === 'bolinhas' && m.anim === 'parado') { apertos = []; m.escolher('bolinhas', 'latir'); }
  },
  casa(m, { objeto, ponto }) {
    if (!objeto || !ponto) return;
    m.quintal.balancar(objeto, ponto);
    m.dizer('petiscoCai', { tom: -4 }); m.dizer('panico', { vol: 0.8 }, 0.12);
  },
  grama(m, { ponto }) { if (ponto) { m.quintal.soltarFolhas(ponto); m.dizer('chuteDeGrama', { vol: 0.7, tom: 2 }); } },
};
