/* Recursos para abrir o pacote por duplo clique. Em HTTP/HTTPS, não faz alterações. */
(() => {
  'use strict';
  if (window.location.protocol !== 'file:') return;

  // A fonte local por file:// é bloqueada por CORS em alguns navegadores.
  // A folha offline usa uma cópia incorporada e só é carregada neste contexto.
  const currentScript = document.currentScript;
  if (currentScript) {
    const fontStylesheet = new URL('offline-font.css', currentScript.src).href;
    if (document.readyState === 'loading') {
      document.write(`<link rel="stylesheet" href="${fontStylesheet}">`);
    } else {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = fontStylesheet;
      document.head.appendChild(link);
    }
  }

  const enableDirectoryLinks = () => {
    document.querySelectorAll('a[href]').forEach((anchor) => {
      const original = anchor.getAttribute('href');
      if (!original || original.startsWith('#')) return;
      try {
        const target = new URL(original, window.location.href);
        if (target.protocol !== 'file:' || !target.pathname.endsWith('/')) return;
        target.pathname += 'index.html';
        anchor.href = target.href;
      } catch (_) {
        // URLs externas ou inválidas continuam com o comportamento original.
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enableDirectoryLinks, { once: true });
  } else {
    enableDirectoryLinks();
  }
})();
