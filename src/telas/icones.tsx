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
export const IconeRobo = () => (
  <svg {...base}>
    <path d="M16 8V3.6" stroke={T} strokeWidth="2.2" /><circle cx="16" cy="3.6" r="2.2" fill="#d7263d" stroke={T} strokeWidth="1.6" />
    <rect x="2.6" y="13.4" width="5" height="8.4" rx="2" fill="#1fb0a8" stroke={T} strokeWidth="2" /><rect x="24.4" y="13.4" width="5" height="8.4" rx="2" fill="#1fb0a8" stroke={T} strokeWidth="2" />
    <rect x="5.4" y="7.6" width="21.2" height="20" rx="4.6" fill="#f08a24" stroke={T} strokeWidth="2" />
    <rect x="8.2" y="11.4" width="15.6" height="12.8" rx="3.4" fill={T} />
    <circle cx="12.4" cy="16.2" r="2.9" fill="#fff" /><circle cx="19.6" cy="16.2" r="2.9" fill="#fff" /><circle cx="12.9" cy="16.5" r="1.3" fill={T} /><circle cx="19.1" cy="16.5" r="1.3" fill={T} />
    <path d="M12 21.4h8" stroke="#ffd23c" strokeWidth="1.9" strokeDasharray="1.6 1" />
  </svg>
);
export const IconeUrso = () => (
  <svg {...base}>
    <g fill="#a9672f" stroke={T} strokeWidth="2"><circle cx="6.8" cy="13.4" r="4.2" /><circle cx="25.2" cy="13.4" r="4.2" /><circle cx="16" cy="19" r="10" /></g>
    <path d="M8.4 11.8Q11 4.4 21.6 3.4q-.6 3.4 2 8.4z" fill="#2f62d9" stroke={T} strokeWidth="2" strokeLinejoin="round" /><circle cx="22.4" cy="4.2" r="2.7" fill="#fff" stroke={T} strokeWidth="1.6" />
    <path d="M7.8 12.4q8.2-2.6 16.4 0" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none" />
    <ellipse cx="16" cy="23" rx="5" ry="3.9" fill="#f3dcb8" /><ellipse cx="16" cy="21.2" rx="2.1" ry="1.5" fill={T} />
    <path d="M9.8 18.4q1.8 1.7 3.6 0M18.6 18.4q1.8 1.7 3.6 0" stroke={T} strokeWidth="1.9" strokeLinecap="round" fill="none" />
  </svg>
);
export const IconeCenas = () => (
  <svg {...base}>
    <rect x="4" y="6" width="24" height="21.4" rx="2.4" fill="#7fc4ee" stroke={T} strokeWidth="2" />
    <path d="M4 23.4h24v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#58b548" stroke={T} strokeWidth="2" />
    <path d="M4.2 7h7.6q.4 9.4-5.6 14.4H4.2zM27.8 7h-7.6q-.4 9.4 5.6 14.4h2z" fill="#d7263d" stroke={T} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M2.8 4.4h26.4v4.4q-2.2 2.4-4.4 0-2.2 2.4-4.4 0-2.2 2.4-4.4 0-2.2 2.4-4.4 0-2.2 2.4-4.4 0-2.2 2.4-4.4 0z" fill="#ffd23c" stroke={T} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);
export const IconeOficina = () => (
  <svg {...base}>
    <path d="M16 14.6c-3.6 0-4-2.6-6.6-2.6a5 5 0 1 1 0-8.6c2.6 1.6 4 4.4 6.6 4.4s4-2.8 6.6-4.4a5 5 0 1 1 0 8.6c-2.6 0-3 2.6-6.6 2.6z" transform="translate(0 1.4)" fill="#ffd23c" stroke={T} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="8.2" cy="9.1" r="1.9" fill={T} /><circle cx="23.8" cy="9.1" r="1.9" fill={T} />
    <rect x="13.2" y="15" width="5.6" height="12.6" rx="1.6" fill="#f3ab00" stroke={T} strokeWidth="2" /><path d="M10.6 28.6h10.8" stroke={T} strokeWidth="2.6" strokeLinecap="round" />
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
