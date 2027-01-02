# Reprise du travail sur Parc Tourbillon

Fichier de passation entre deux conversations. Il est public comme le reste du dépôt : n'y écrire aucune information personnelle.

## Le projet

Jeu de parc d'attractions en 3D (Three.js 0.170, modules ES, sans étape de construction) : `index.html`, `css/`, `js/`. Le jeu se joue dans un artefact claude.ai titré « Parc Tourbillon » (lien donné dans le message de reprise). Version affichée : 5.5.

## Règles de travail demandées par l'auteur

- Répondre en français.
- À chaque demande, annoncer la durée estimée, prévenir à la moitié et aux trois quarts, puis à la fin.
- Dès qu'un changement est vérifié, le mettre dans le jeu (commit, push, mise à jour de l'artefact), un par un, sans attendre la fin du lot.
- Prévenir l'auteur chaque fois qu'un point de la liste est terminé.
- En cas de doute, proposer ou demander plutôt qu'ajouter quelque chose d'incertain.
- Flèche gauche : Personnaliser (LB et RB changent la valeur). Flèche droite : Défi. Haut et bas : deux gestes propres à chaque attraction ou lieu.
- Chaque réglage d'une attraction ou d'un lieu offre au moins cinq choix.
- L'auteur adore la personnalisation, le hasard et la rejouabilité.

## État au 30/12 (lot « 5.4 », durée annoncée : 6 h, environ 50 min écoulées)

Fait et mis dans le jeu : bouées et ballon ; marée contre construction (déplacement libre, hasard, pose libre) ; boutons A B X Y sur toutes les manettes (réglage dans Jeu) ; textes roses allégés ; tête levée en marchant ; majuscule à toutes les valeurs de réglage.

Point 6 fait et mis dans le jeu : bataille de boules de neige (`js/hiver/bataille.js`, terrain dans `js/hiver/bataille-terrain.js`). Marche baissée : `walk.crouch = true`. Bouton maintenu (clavier, écran, manette) : `player.holds('a' | 'x' | 'y')`. Niveaux communs aux deux équipes : `NIVEAUX` dans `js/hiver/commun.js`. Face-à-face à deux dans une même partie : `run.apart = true`.

Château fait et mis dans le jeu (`js/chateau/`, centre (3200, 500) du parc, construit à la première visite) : portail à pied (`portail.js`, `CHATEAU` dans `js/layout.js`) ou petit train ; cour (`index.js`), évasion (`evasion.js`, dix énigmes dans `enigmes.js`, chacune avec `hint()` et `solve()`), train fantôme, toboggan, catapulte et dragon. Aides communes dans `lieu.js` (`attraction`, `survol`, `oeil`). Carte du château : `castleMap` dans `js/plus/carte.js`. Questions posées à l'auteur sans réponse : choix par défaut appliqués.

## Demandes du 2/01 (images à l'appui), à faire avant les points 16 à 21

N11. Montagne : une troisième épreuve (l'auteur attend des propositions).

## À faire, dans l'ordre

21. Fin du lot :
    - fait : traductions (`w.py`, `x.py`), essais complets (146 au total), `js/version.js` ;
    - compte rendu : durée réelle, ce qui est vérifié et ses limites (manettes simulées seulement) ; dans la marée, des surprises ont été ajoutées sans demande (réglage « Aucune » possible) ;
    - proposer 10 nouvelles activités de neige, sans les réaliser sans choix ;
    - explications dues : « Votre mot » des dominos (`js/shows.js`), le turbo (16 manèges l'ont, proposer les autres), la question du raccourci vers la carte ;
    - demander ce que voulait dire la remarque sur la « chasse aux étoiles d'or » (la chasse n'a pas été modifiée) ;
    - puis 50 propositions (design, personnalisation, ajouts) dans le style des 10 à 15 dernières demandes ; l'auteur choisira lesquelles réaliser.

## Repères techniques

- Syntaxe : `node --input-type=module --check < fichier.js`.
- Analyse : `cp tools/eslint.undef.mjs ./.eslint.tmp.mjs && eslint --no-config-lookup -c .eslint.tmp.mjs js; rm .eslint.tmp.mjs` (3 faux positifs connus : `Storage`, `HTMLButtonElement`).
- Essais : `cd tests && npm install && node essais.js` (environ 20 min ; tous lancés sur la 5.4). `tests/banc.js` exporte `open({ viewport, init })`.
- Sondes : `window.__parc` (`P.immediate = true`, `P.setMode('walk')`, `P.advance(s, dt)`, `P.shot()`, `P.players[0].walk`, `P.park.croix`, `P.park.spots`). Parc des neiges : `await P.ensemble.goSnow()`. Manettes : remplacer `navigator.getGamepads` au chargement.
- Avant chaque commit : `node tools/lister_fichiers.mjs`, puis vérifier qu'aucune information personnelle n'est ajoutée (dépôt public). Messages de commit en français, branche `main`.
- Artefact : mise à jour avec `publish_files` en mode patch (lire la version avec `get_artifact`, puis `list_files`). Ne pas y envoyer `fichiers.json`, `sw.js`, `tests/`, `REPRISE.md` ni `tools/` (sauf les trois `make_*.py`, déjà présents). Dire « mis à jour », pas « publié ».
- Traductions : `python3 -I tools/traductions/build.py` reconstruit `js/fete/langues-data.js` (lignes « FR|EN|ES|AR » ; nouveau fichier suivant : `y.py`, à ajouter dans la boucle). `node tools/traductions/extraire.mjs` liste les chaînes non traduites après `git fetch --unshallow origin main` (environ 520 lignes au 30/12, faux positifs compris). Les versions 5.2 à 5.5 sont traduites ; les répliques des visiteurs restent en français.
- Dans les défis (`js/plus/croix.js`, `js/plus/defis.js`), `free: true` laisse marcher pendant que les flèches servent au jeu.
