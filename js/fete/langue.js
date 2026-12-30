// Les langues (125) : menus, boutons, commandes et noms des activités en anglais, en espagnol et en arabe.
// Les répliques des visiteurs et les annonces restent en français.
import { DICTIONNAIRE, MODELES } from './langues-data.js';

export const LANGUES = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['ar', 'العربية']];
const INDEX = { en: 0, es: 1, ar: 2 };
let current = 'fr';

// Une phrase connue, ou un modèle avec des morceaux à traduire à leur tour.
export function t(text) {
  if (current === 'fr' || !text) return text;
  const at = INDEX[current];
  const bare = text.trim();
  if (!bare) return text;
  const plain = bare.replace(/[\u00a0\u202f]/g, ' '); // les espaces insécables du français
  const known = DICTIONNAIRE[plain];
  if (known) return text.replace(bare, known[at]);
  // Une valeur de réglage mise en majuscule : la même phrase, connue en minuscules.
  const low = plain.charAt(0).toLowerCase() + plain.slice(1);
  if (low !== plain && DICTIONNAIRE[low]) return text.replace(bare, DICTIONNAIRE[low][at].charAt(0).toUpperCase() + DICTIONNAIRE[low][at].slice(1));
  for (const [pattern, out] of MODELES) {
    const m = pattern.exec(plain);
    if (m) return text.replace(bare, out[at].replace(/\$(\d)/g, (_, i) => t(m[Number(i)])));
  }
  return text;
}

export class Langue {
  constructor(fete) {
    this.fete = fete;
    this.texts = new WeakMap(); // nœud -> { fr, shown }
    this.labels = new WeakMap(); // élément -> { fr, shown }
    this.observer = new MutationObserver((list) => {
      for (const change of list) {
        if (change.type === 'childList') change.addedNodes.forEach((n) => this.walk(n));
        else if (change.type === 'characterData') this.text(change.target);
        else this.label(change.target);
      }
    });
    const saved = fete.game.recall('langue');
    if (saved && saved in INDEX) this.set(saved);
  }
  get code() { return current; }

  text(node) {
    if (node.parentElement?.closest('script, style, textarea, [data-fr]')) return;
    const memo = this.texts.get(node);
    if (memo && node.data === memo.shown) return;
    const fr = node.data, shown = t(fr);
    this.texts.set(node, { fr, shown });
    if (shown !== fr) node.data = shown;
  }
  label(element) {
    for (const name of ['aria-label', 'placeholder', 'title']) {
      const value = element.getAttribute?.(name);
      if (value === null || value === undefined) continue;
      let memo = this.labels.get(element);
      if (!memo) this.labels.set(element, (memo = {}));
      if (memo[name] && value === memo[name].shown) continue;
      const shown = t(value);
      memo[name] = { fr: value, shown };
      if (shown !== value) element.setAttribute(name, shown);
    }
  }
  walk(node) {
    if (node.nodeType === Node.TEXT_NODE) return this.text(node);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    this.label(node);
    node.childNodes.forEach((n) => this.walk(n));
  }
  // Remettre le français avant de passer à une autre langue.
  restore(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const memo = this.texts.get(node);
      if (memo && node.data === memo.shown) node.data = memo.fr;
      this.texts.delete(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const memo = this.labels.get(node);
    if (memo) for (const [name, m] of Object.entries(memo)) if (node.getAttribute(name) === m.shown) node.setAttribute(name, m.fr);
    this.labels.delete(node);
    node.childNodes.forEach((n) => this.restore(n));
  }
  set(code) {
    this.observer.disconnect();
    this.restore(document.body);
    current = code in INDEX ? code : 'fr';
    document.documentElement.lang = current;
    this.fete.game.store('langue', current);
    if (current === 'fr') return;
    this.walk(document.body);
    this.observer.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'placeholder', 'title'] });
  }
  // Les écrans sont traduits comme le reste de la page, dès qu'ils sont posés.
  screen(options) { return options; }
  pick() {
    this.fete.show({
      title: 'Langue',
      text: 'Menus, commandes et noms des activités. Les répliques des visiteurs et les annonces restent en français.',
      items: LANGUES.map(([code, name]) => ({ label: name, pressed: code === current, run: () => { this.set(code); this.pick(); } })),
    });
  }
}
