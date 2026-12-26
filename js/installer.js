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
        const files = await fetch('fichiers.json').then((r) => r.json()).catch(() => []);
        // Le navigateur ne dit pas à la page quels fichiers de polices il a pris : on les lit dans leur
        // feuille de style, et l'on garde ceux de l'écriture latine.
        const sheet = document.querySelector('link[rel=stylesheet][href*="fonts.googleapis.com"]');
        const css = sheet ? await fetch(sheet.href).then((r) => r.text()).catch(() => '') : '';
        const fonts = css.split('@font-face').filter((b) => /unicode-range:\s*U\+0000-00FF/i.test(b)).map((b) => b.match(/url\(([^)]+)\)/)?.[1]).filter(Boolean);
        reg.active?.postMessage({ keep: [location.pathname, ...files, ...fonts, ...performance.getEntriesByType('resource').map((r) => r.name)] });
      }, 8000);
    } catch { /* installation refusée par le navigateur : le jeu fonctionne sans elle */ }
  });
}
