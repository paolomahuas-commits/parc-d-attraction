// Installation du jeu (124) : seulement sur sa propre adresse sécurisée. Dans Claude, rien ne change.
const own = location.protocol === 'https:' && !window.claude && !/claude/.test(location.hostname);
if (own && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      // Une fois le parc ouvert, on met de côté tout ce qu'il a chargé.
      setTimeout(() => reg.active?.postMessage({ keep: [location.pathname, ...performance.getEntriesByType('resource').map((r) => r.name)] }), 8000);
    } catch { /* installation refusée par le navigateur : le jeu fonctionne sans elle */ }
  });
}
