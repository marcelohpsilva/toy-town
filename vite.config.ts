import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Junta tudo em um único index.html, para a página de teste que roda dentro do Claude. */
const arquivoUnico = (): Plugin => ({
  name: 'arquivo-unico',
  enforce: 'post',
  generateBundle(_, pacote) {
    const pagina = pacote['index.html'];
    if (pagina?.type !== 'asset') return;
    let html = String(pagina.source).replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<link rel="modulepreload"[^>]*>\n?/g, '');
    for (const [nome, a] of Object.entries(pacote)) {
      if (nome.endsWith('.css') && a.type === 'asset') html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*${nome}[^>]*>`), () => `<style>${String(a.source).replaceAll('</style', '<\\/style')}</style>`);
      else if (a.type === 'chunk' && a.isEntry) html = html.replace(new RegExp(`<script type="module"[^>]*${a.fileName}[^>]*></script>`), '').replace('</body>', () => `<script type="module">${a.code.replaceAll('</script', '<\\/script')}</script>\n</body>`);
      else if (nome !== 'index.html') this.warn(`sobrou ${nome}`);
      if (nome !== 'index.html') delete pacote[nome];
    }
    pagina.source = html.replace('</title>', '</title>\n<meta name="claude:search" content="Toy Town, página de testes da etapa 1: cidade de papelão, oficina com oito consertos, cenas de cada boneco, medidor de quadros por segundo e mesa de sons para votar.">');
  },
});

/** Preenche o sw.js com a lista de arquivos desta versão, para o jogo abrir sem internet. */
const semInternet = (): Plugin => ({
  name: 'sem-internet',
  enforce: 'post',
  generateBundle(_, pacote) {
    const fixos = ['./', './manifest.webmanifest', './icones/icone-180.png', './icones/icone-192.png', './icones/icone-512.png'];
    const arquivos = [...fixos, ...Object.keys(pacote).filter((n) => n !== 'index.html' && !n.endsWith('.map')).map((n) => `./${n}`)];
    const marca = createHash('sha256');
    for (const a of Object.values(pacote)) marca.update(a.type === 'asset' ? a.source : a.code);
    const texto = readFileSync('ferramentas/sw.modelo.js', 'utf8').replace('/*ARQUIVOS*/ []', JSON.stringify(arquivos)).replace('VERSAO', marca.digest('hex').slice(0, 10));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: texto });
  },
});

export default defineConfig(({ mode }) => {
  const artefato = mode === 'artefato';
  return {
    base: './',
    define: { __ARTEFATO__: JSON.stringify(artefato), __VERSAO__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) },
    plugins: [react(), artefato ? arquivoUnico() : semInternet()],
    publicDir: artefato ? false : 'public',
    build: { outDir: artefato ? 'dist-artefato' : 'dist', assetsInlineLimit: artefato ? 1e8 : 4096, chunkSizeWarningLimit: 1500, target: 'safari16.4' },
    test: { include: ['testes/**/*.test.ts'], testTimeout: 20000 },
  };
});
