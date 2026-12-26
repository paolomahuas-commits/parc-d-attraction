// Installation du jeu (124) : seulement sur sa propre adresse sécurisée. Dans Claude, rien ne change.
const own = location.protocol === 'https:' && !window.claude && !/claude/.test(location.hostname);
if (own && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      // 292. Une fois le parc ouvert, on met de côté tout ce qu'il a chargé, tous ses fichiers
      // (même ceux des lieux pas encore visités) et ses polices.
      setTimeout(async () => {
        await Promise.allSettled([...document.fonts].filter((f) => f.unicodeRange.startsWith('U+0000-00FF')).map((f) => f.load()));
        const files = await fetch('fichiers.json').then((r) => r.json()).catch(() => []);
        reg.active?.postMessage({ keep: [location.pathname, ...files, ...performance.getEntriesByType('resource').map((r) => r.name)] });
      }, 8000);
    } catch { /* installation refusée par le navigateur : le jeu fonctionne sans elle */ }
  });
}
