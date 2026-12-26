// Versão nova do jogo instalado: procura ao abrir e ao voltar, e troca só quando não atrapalha ninguém.
const AUSENCIA = 5 * 60e3;

/** `jogando`: alguém está no meio do jogo agora. O progresso já está salvo, mas a tela não pode sumir da mão dele. */
export function cuidarDaVersao(jogando: () => boolean): void {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, minha = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').at(-1);
  let velha = false, saiu = 0, registro: ServiceWorkerRegistration | undefined;
  // a página que o guardião acabou de guardar aponta para outro programa? Então esta aqui envelheceu
  const conferir = async (): Promise<void> => {
    // ele avisa que assumiu antes de jogar fora o que era do anterior
    const g = sw.controller;
    if (g && g.state !== 'activated') await new Promise<void>((ok) => g.addEventListener('statechange', () => { if (g.state === 'activated') ok(); }));
    const pagina = await (await caches.match('./'))?.text();
    velha = !!minha && !!pagina && !pagina.includes(minha);
    if (velha && !jogando()) location.reload();
  };
  if (sw.controller) sw.addEventListener('controllerchange', () => void conferir().catch(() => {}));
  addEventListener('load', () => void sw.register('./sw.js').then((r) => { registro = r; return sw.controller ? r.update() : r; }).catch(() => {}));
  // o aplicativo instalado pode ficar dias na memória sem abrir de novo
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { saiu = Date.now(); return; }
    if (Date.now() - saiu < AUSENCIA) return;
    if (velha) location.reload(); else void registro?.update().catch(() => {});
  });
}
