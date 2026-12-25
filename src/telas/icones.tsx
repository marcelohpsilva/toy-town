// Desenhos pequenos dos botões, todos com o mesmo traço.
import type { Voto } from '../nucleo/caderno';

const T = '#1b2747';
const base = { viewBox: '0 0 32 32', width: 30, height: 30, 'aria-hidden': true } as const;

export const IconeBolinhas = () => (
  <svg {...base}>
    <g fill="#fff" stroke={T} strokeWidth="2">
      <circle cx="6.5" cy="17" r="4.6" /><circle cx="25.5" cy="17" r="4.6" />
      <circle cx="10.5" cy="8.6" r="4.6" /><circle cx="21.5" cy="8.6" r="4.6" /><circle cx="16" cy="6.8" r="5" />
      <circle cx="16" cy="17" r="8.4" />
    </g>
    <circle cx="16" cy="11" r="6.4" fill="#fff" />
    <circle cx="12.6" cy="16" r="1.7" fill={T} /><circle cx="19.4" cy="16" r="1.7" fill={T} />
    <ellipse cx="16" cy="20" rx="2.5" ry="1.9" fill={T} />
    <path d="M9.4 26.6q6.6 3.4 13.2 0" fill="none" stroke="#ec5f9f" strokeWidth="3.4" strokeLinecap="round" />
  </svg>
);
export const IconePalhaco = () => (
  <svg {...base}>
    <g fill="#7a3fc6" stroke={T} strokeWidth="2"><circle cx="6.6" cy="16.5" r="4.8" /><circle cx="25.4" cy="16.5" r="4.8" /></g>
    <circle cx="16" cy="18" r="9.4" fill="#fff8e7" stroke={T} strokeWidth="2" />
    <path d="M10 8.8q0-6 6-6t6 6z" fill="#ffd23c" stroke={T} strokeWidth="2" strokeLinejoin="round" /><path d="M6.6 9.4h18.8" stroke={T} strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="12.3" cy="15.2" r="1.5" fill={T} /><circle cx="19.7" cy="15.2" r="1.5" fill={T} />
    <path d="M10.6 21q5.4 5.8 10.8 0z" fill="#d7263d" stroke={T} strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="16" cy="18.4" r="2.8" fill="#d7263d" stroke={T} strokeWidth="1.6" />
  </svg>
);
export const IconeJuntos = () => (
  <svg {...base}>
    <path d="M16 2.6l3.1 5 5.6-1.9-.3 5.9 5.8 1.2-3.9 4.4 3.9 4.4-5.8 1.2.3 5.9-5.6-1.9-3.1 5-3.1-5-5.6 1.9.3-5.9-5.8-1.2 3.9-4.4L1.8 12.8l5.8-1.2-.3-5.9 5.6 1.9z" fill="#ffd23c" stroke={T} strokeWidth="2" strokeLinejoin="round" />
    <path d="M16 10v8" stroke="#d7263d" strokeWidth="4.4" strokeLinecap="round" /><circle cx="16" cy="23" r="2.3" fill="#d7263d" />
  </svg>
);
export const IconeSons = () => (
  <svg {...base}>
    <path d="M11 23.4V7.6L26 4.4v15.4" fill="none" stroke={T} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M11 11.4L26 8.2" stroke={T} strokeWidth="2.6" />
    <ellipse cx="7.8" cy="24" rx="4.4" ry="3.6" fill="#d7263d" stroke={T} strokeWidth="2" /><ellipse cx="22.8" cy="20.4" rx="4.4" ry="3.6" fill="#2f62d9" stroke={T} strokeWidth="2" />
  </svg>
);
export const IconeVolume = ({ mudo }: { mudo: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
    <path d="M3.5 9.2v5.6h3.6l5 4.4V4.8l-5 4.4z" fill={T} stroke={T} strokeWidth="1.8" strokeLinejoin="round" />
    {mudo ? <path d="M15.6 9l5.6 6m0-6l-5.6 6" stroke="#d7263d" strokeWidth="2.6" strokeLinecap="round" />
      : <path d="M15.4 9.2q2.2 2.8 0 5.6M18.2 6.8q4.2 5.2 0 10.4" fill="none" stroke={T} strokeWidth="2.2" strokeLinecap="round" />}
  </svg>
);
export const IconeTocar = ({ parar = false }: { parar?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>{parar ? <rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor" /> : <path d="M7 4.6v14.8L19.4 12z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />}</svg>
);

/** As três caras do voto. */
export const Cara = ({ voto }: { voto: Voto }) => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden fill="none" stroke={T} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle className="rosto" cx="16" cy="16" r="12.6" />
    {voto === 'engracado' && <><path d="M8.6 13.4q2.2-3 4.6 0M18.8 13.4q2.2-3 4.6 0" /><path d="M8.8 17.6h14.4q-.8 7-7.2 7t-7.2-7z" fill="#d7263d" /></>}
    {voto === 'semgraca' && <><circle cx="11.2" cy="13.4" r="1" fill={T} /><circle cx="20.8" cy="13.4" r="1" fill={T} /><path d="M10.8 20.8h10.4" /></>}
    {voto === 'irritante' && <><path d="M8 10.4l5 2.4M24 10.4l-5 2.4" /><circle cx="11.6" cy="15" r="1" fill={T} /><circle cx="20.4" cy="15" r="1" fill={T} /><path d="M9.4 22.4l2.6-2.2 2.7 2.2 2.6-2.2 2.7 2.2 2.6-2.2" /></>}
  </svg>
);
