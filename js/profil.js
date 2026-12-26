// Un profil par membre de la famille : chacun ses réglages, son personnage et ses records.
// Le premier profil garde les clés d'origine, pour ne rien perdre de ce qui était déjà enregistré.

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* navigation privée */ } };

export function profiles() {
  let list = null;
  try { list = JSON.parse(read('parc.profils')); } catch { /* rien d'enregistré */ }
  return list?.length ? list : [{ id: '', name: 'Joueur 1' }];
}

const wanted = read('parc.profil') ?? '';
export const current = profiles().some((p) => p.id === wanted) ? wanted : '';
export const scope = current ? `${current}.` : '';
export const currentName = () => profiles().find((p) => p.id === current)?.name ?? 'Joueur 1';

export function add(name) {
  const list = profiles();
  const id = `p${Date.now().toString(36)}`;
  list.push({ id, name: name.trim().slice(0, 12) || `Joueur ${list.length + 1}` });
  write('parc.profils', JSON.stringify(list));
  return id;
}

export function choose(id) {
  write('parc.profil', id);
}

export function remove(id) {
  if (!id) return;
  write('parc.profils', JSON.stringify(profiles().filter((p) => p.id !== id)));
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(`parc.${id}.`) || key.startsWith(`parc-${id}.`)) localStorage.removeItem(key);
  } catch { /* stockage fermé */ }
}
