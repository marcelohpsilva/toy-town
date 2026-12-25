import '@fontsource/lilita-one/latin-400.css';
import './telas/estilo.css';
import { createRoot } from 'react-dom/client';
import { Jogo } from './jogo';
import { App } from './telas/App';

const raiz = createRoot(document.getElementById('raiz')!);
try {
  const jogo = new Jogo(document.getElementById('palco')!);
  raiz.render(<App jogo={jogo} />);
  if (import.meta.env.DEV) Object.assign(window, { jogo });
} catch (erro) {
  console.error(erro);
  raiz.render(<div className="entrada"><p className="nota falha">Este aparelho não conseguiu abrir a cena em 3D. Feche outras abas e abra de novo.</p></div>);
}
// o Safari ainda amplia a página com dois dedos fora da cena
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

if (import.meta.env.PROD && !__ARTEFATO__ && 'serviceWorker' in navigator) window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
