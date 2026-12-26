// Le banc d'essai : ouvre le jeu dans un navigateur sans écran. Les bibliothèques viennent du dossier
// « node_modules » quand elles y sont (essais hors connexion), sinon du réseau, comme chez un visiteur.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
// On regarde le dossier lui-même : certains paquets n'autorisent pas la lecture de leur « package.json ».
const lib = (name) => [path.join(__dirname, 'node_modules', name), path.join(ROOT, 'node_modules', name)].find((dir) => fs.existsSync(dir)) ?? null;
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };

async function open({ viewport = { width: 960, height: 540 }, init = null } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport });
  // Ni visite guidée ni fenêtre de nouveautés : on va droit au jeu.
  await context.addInitScript(() => { try { localStorage.setItem('parc.arrivee', '1'); } catch {} });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);
  const errors = [];
  page.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 700)));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text().slice(0, 500)); });
  const three = lib('three'), cannon = lib('cannon-es');
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    const send = (file) => (fs.existsSync(file)
      ? route.fulfill({ body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? 'application/octet-stream', headers: { 'access-control-allow-origin': '*' } })
      : route.fulfill({ status: 404, body: '' }));
    if (u.host === 'parc.test') return send(path.join(ROOT, u.pathname === '/' ? 'index.html' : u.pathname));
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.includes('cannon-es') && cannon) return send(path.join(cannon, 'dist/cannon-es.js'));
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.includes('three@') && three) return send(path.join(three, u.pathname.split('three@0.170.0/')[1]));
    if (u.host === 'fonts.googleapis.com') return route.fulfill({ contentType: 'text/css', body: '' });
    return route.continue();
  });
  const started = Date.now();
  await page.goto('http://parc.test/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__parc && document.getElementById('loading').hidden, null, { timeout: 180000 });
  return { browser, page, errors, ready: Date.now() - started };
}

module.exports = { open, ROOT };
