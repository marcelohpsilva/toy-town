// Painéis do topo: volumes e desempenho.
import { useEffect, useState } from 'react';
import { QUANTOS, type CenaMultidao } from '../cena/cenas/multidao';
import type { Jogo } from '../jogo';
import type { Preferencias } from '../nucleo/caderno';
import { Motor } from '../som/motor';

export function Chave({ ligada, aoMudar, children }: { ligada: boolean; aoMudar: (sim: boolean) => void; children: React.ReactNode }) {
  return <button className="chave" role="switch" aria-checked={ligada} onClick={() => aoMudar(!ligada)}><span>{children}</span><i /></button>;
}

const VOLUMES: [keyof Pick<Preferencias, 'musica' | 'vozes' | 'efeitos'>, string][] = [['musica', 'Música'], ['vozes', 'Vozes'], ['efeitos', 'Efeitos']];

export function Volumes({ jogo }: { jogo: Jogo }) {
  const { pref } = jogo.caderno;
  return <>{VOLUMES.map(([k, nome]) => (
    <label key={k} className="volume"><span>{nome}</span>
      <input type="range" min="0" max="1" step="0.05" value={pref[k]} style={{ '--v': pref[k] } as React.CSSProperties}
        onChange={(e) => jogo.caderno.preferir({ [k]: +e.target.value })}
        onPointerUp={() => { if (k === 'vozes') jogo.motor.tocar('opa'); if (k === 'efeitos') jogo.motor.tocar('boing'); }} />
    </label>
  ))}</>;
}
export function PainelDeSom({ jogo }: { jogo: Jogo }) {
  const { pref } = jogo.caderno;
  return (
    <div className="painel" role="dialog" aria-label="Volumes">
      <Volumes jogo={jogo} />
      <Chave ligada={pref.mudo} aoMudar={(mudo) => jogo.caderno.preferir({ mudo })}>Sem som</Chave>
      {Motor.temSessao && <Chave ligada={pref.mesmoNoSilencioso} aoMudar={(v) => jogo.caderno.preferir({ mesmoNoSilencioso: v })}>Tocar mesmo no silencioso</Chave>}
    </div>
  );
}

const seg = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
const MALHAS = [['auto', 'Automático'], ['completa', 'Completo'], ['leve', 'Leve']] as const;

/** Relê a medição duas vezes por segundo, só enquanto está na tela. */
function useMedida(jogo: Jogo) {
  const [, girar] = useState(0);
  useEffect(() => { const t = setInterval(() => girar((n) => n + 1), 500); return () => clearInterval(t); }, []);
  return jogo.mundo.palco.medida;
}
export function Fps({ jogo, aberto, aoTocar }: { jogo: Jogo; aberto: boolean; aoTocar: () => void }) {
  const q = Math.round(useMedida(jogo).qps);
  return <button className="tecla pequena fps" aria-expanded={aberto} aria-label={`Desempenho: ${q} quadros por segundo`} onClick={aoTocar}><i data-nivel={q >= 50 ? 'bom' : q >= 28 ? 'medio' : 'ruim'} />{q || '…'} fps</button>;
}
/** O número grande da cena dos quarenta: só vale depois que o último boneco cai no gramado. */
export function Placar({ jogo, aberto, aoTocar }: { jogo: Jogo; aberto: boolean; aoTocar: () => void }) {
  const m = useMedida(jogo), c = jogo.mundo.cena('multidao') as CenaMultidao, vale = c.completa && jogo.mundo.palco.medidaValida, q = Math.round(m.qps), pior = Math.round(m.pior);
  return (
    <button className="tecla placar" aria-expanded={aberto} aria-label="Desempenho com quarenta bonecos" onClick={aoTocar} data-nivel={!vale ? undefined : q >= 50 ? 'bom' : q >= 28 ? 'medio' : 'ruim'}>
      <b>{vale ? q : '…'}</b>
      <span>quadros por segundo<small>{c.completa ? (vale ? `${QUANTOS} bonecos, pior momento ${pior}` : 'medindo') : `${c.quantos} de ${QUANTOS} bonecos`}</small></span>
    </button>
  );
}
export function PainelDeDesempenho({ jogo }: { jogo: Jogo }) {
  const m = useMedida(jogo), e = jogo.estado;
  return (
    <div className="painel" role="dialog" aria-label="Desempenho">
      <dl>
        <dt>Quadros por segundo</dt><dd>{Math.round(m.qps) || '…'}</dd>
        <dt>Pior momento</dt><dd>{Math.round(m.pior) || '…'}</dd>
        <dt>Tempo para abrir</dt><dd>{seg(e.abriuEm)}</dd>
        <dt>Snow pronta em</dt><dd>{e.snowEm ? seg(e.snowEm) : '…'}</dd>
        <dt>Sons prontos em</dt><dd>{e.sonsEm ? seg(e.sonsEm) : `${Math.round((100 * e.sonsProntos) / e.sonsTotal)}%`}</dd>
        <dt>Triângulos na cena</dt><dd>{Math.round(m.triangulos / 1000)} mil</dd>
        <dt>Nitidez</dt><dd>{m.nitidez.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}x</dd>
      </dl>
      <fieldset><legend>Pelo da Snow</legend>{MALHAS.map(([k, nome]) => <button key={k} aria-pressed={e.detalhe === k} onClick={() => jogo.detalhar(k)}>{nome}</button>)}</fieldset>
      <Chave ligada={e.girar} aoMudar={(v) => jogo.girar(v)}>Girar sozinho</Chave>
      <p>Com a bateria em modo de pouca energia, o iPhone limita tudo a 30.{jogo.caderno.onde === 'nuvem' && ' Estes números ficam guardados nesta página para o Claude comparar.'}</p>
    </div>
  );
}
