# Reprise du travail sur Parc Tourbillon

Fichier de passation entre deux conversations. Il est public comme le reste du dépôt : n'y écrire aucune information personnelle.

## Le projet

Jeu de parc d'attractions en 3D (Three.js 0.170, modules ES, sans étape de construction) : `index.html`, `css/`, `js/`. Le jeu se joue dans un artefact claude.ai titré « Parc Tourbillon » (lien donné dans le message de reprise). Version affichée : 5.5.

## Règles de travail demandées par l'auteur

- Répondre en français.
- À chaque demande, annoncer la durée estimée, prévenir à la moitié et aux trois quarts, puis à la fin.
- Dès qu'un changement est vérifié, le mettre dans le jeu (commit, push, mise à jour de l'artefact), un par un, sans attendre la fin du lot.
- Prévenir l'auteur chaque fois qu'un point de la liste est terminé.
- Reporter chaque lot sur `main` dès que ses essais complets sont réussis, sans le redemander (accord de l'auteur du 2/01). Avance rapide seulement, jamais de réécriture ; le travail en cours reste sur la branche de travail.
- En cas de doute, proposer ou demander plutôt qu'ajouter quelque chose d'incertain.
- Flèche gauche : Personnaliser (LB et RB changent la valeur). Flèche droite : Défi. Haut et bas : deux gestes propres à chaque attraction ou lieu.
- Chaque réglage d'une attraction ou d'un lieu offre au moins cinq choix.
- L'auteur adore la personnalisation, le hasard et la rejouabilité.

## État au 30/12 (lot « 5.4 », durée annoncée : 6 h, environ 50 min écoulées)

Fait et mis dans le jeu : bouées et ballon ; marée contre construction (déplacement libre, hasard, pose libre) ; boutons A B X Y sur toutes les manettes (réglage dans Jeu) ; textes roses allégés ; tête levée en marchant ; majuscule à toutes les valeurs de réglage.

Point 6 fait et mis dans le jeu : bataille de boules de neige (`js/hiver/bataille.js`, terrain dans `js/hiver/bataille-terrain.js`). Marche baissée : `walk.crouch = true`. Bouton maintenu (clavier, écran, manette) : `player.holds('a' | 'x' | 'y')`. Niveaux communs aux deux équipes : `NIVEAUX` dans `js/hiver/commun.js`. Face-à-face à deux dans une même partie : `run.apart = true`.

Château fait et mis dans le jeu (`js/chateau/`, centre (3200, 500) du parc, construit à la première visite) : portail à pied (`portail.js`, `CHATEAU` dans `js/layout.js`) ou petit train ; cour (`index.js`), évasion (`evasion.js`, dix énigmes dans `enigmes.js`, chacune avec `hint()` et `solve()`), train fantôme, toboggan, catapulte et dragon. Aides communes dans `lieu.js` (`attraction`, `survol`, `oeil`). Carte du château : `castleMap` dans `js/plus/carte.js`. Questions posées à l'auteur sans réponse : choix par défaut appliqués.

## À faire, dans l'ordre

Commande de l'auteur du 2/01 à 09 h 50 UTC (durée annoncée : 12 à 15 h), à livrer point par point :

- M2 (`js/hiver/avalanche.js`), 11 à 20 (`js/plus/bord.js`, `surprise.js`, `plongeon.js`, `cinema4d.js`, `dessin.js`), 4 et 5 (`js/chateau/enigmes2.js`, `histoires.js`), 1 (`joutes.js`), 3 (`blason.js`), 6 (`siege.js`), 7 (`dragon.js`, `dragonnet.js`), 2 et 8 (`salle.js`, `plats.js` : grande salle à (0, -640) du château), 9 (`costumes.js`, pièces dans `js/deguisements.js`, portées par `js/hiver/tenue.js`) et 10 (`passage.js`) sont FAITS, ainsi que 21 à 28 (`js/baie/`, centre (-3000, 3000) du parc, construite à la première visite : portail dans le parc en (160, 35), `BAIE` dans `js/layout.js` ; `lieu.js` donne l'outillage commun, `rythme.js` la bande de flèches ; essai `baie`).
- 29 à 35 faites : `js/baie/artifices.js`, `concert.js`, `drones.js`, `cinema.js`, `parade.js`, `mousse.js`, `anniversaire.js`. La baie compte quinze activités et quarante-cinq épreuves ; l'essai `baie` les joue toutes jusqu'à les gagner.
- 36 à 40 et 47 faites : « Chez vous » (`js/maison/`, portail `CHEZ` dans `js/layout.js`, journal dans `js/journal.js`, dressing partagé `js/garderobe.js`) ; essai `maison` : les dix-huit épreuves.
- 41 : `js/amis.js`. 48 : `js/handicaps.js`. 50 : `js/favoris.js` (Y garder, X reprendre, dans `js/plus/croix.js`).
- 42 à 46 et 49 : `js/autrement/` (`index.js` : hasard, défi du jour, tournoi, visite ; `cache.js` ; `tresor.js`), chargé au premier clic sur « Jouer autrement » ; essai `autrement`.
- Non demandés : M1, M3 à M5, N1 à N10.
- Cris : ils doivent varier et rester réalistes. Le tirage au sort est fait (`JOIES` dans `js/audio.js`). Les voix restent calculées : déposer de vrais enregistrements libres de droits dans `sons/` et les nommer dans `ENREGISTRES`. Freesound interdit les programmes automatiques ; Wikimedia Commons est autorisé dans l'environnement mais limite les demandes.
- Fait : palais des glaces déplacé aux Hauteurs (`PLUS.glaces`), luge.

Les 50 propositions numérotées sont livrées (version 5.6). Essais complets sur la 5.6 : 169 sur 169. Lancer au plus deux navigateurs à la fois (environ 4 Go chacun), sinon « Target crashed ».

Jamais vérifié : vraies manettes, sons entendus, fluidité sur l'appareil de l'auteur, difficulté ressentie.

## Repères techniques

- Syntaxe : `node --input-type=module --check < fichier.js`.
- Analyse : `cp tools/eslint.undef.mjs ./.eslint.tmp.mjs && eslint --no-config-lookup -c .eslint.tmp.mjs js; rm .eslint.tmp.mjs` (3 faux positifs connus : `Storage`, `HTMLButtonElement`).
- Essais : `cd tests && npm install && node essais.js` (environ 20 min ; tous lancés sur la 5.4). `tests/banc.js` exporte `open({ viewport, init })`.
- Sondes : `window.__parc` (`P.immediate = true`, `P.setMode('walk')`, `P.advance(s, dt)`, `P.shot()`, `P.players[0].walk`, `P.park.croix`, `P.park.spots`). Parc des neiges : `await P.ensemble.goSnow()`. Manettes : remplacer `navigator.getGamepads` au chargement.
- Avant chaque commit : `node tools/lister_fichiers.mjs`, puis vérifier qu'aucune information personnelle n'est ajoutée (dépôt public). Messages de commit en français, branche `main`.
- Artefact : mise à jour avec `publish_files` en mode patch (lire la version avec `get_artifact`, puis `list_files`). Ne pas y envoyer `fichiers.json`, `sw.js`, `tests/`, `REPRISE.md` ni `tools/` (sauf les trois `make_*.py`, déjà présents). Dire « mis à jour », pas « publié ».
- Traductions : `python3 -I tools/traductions/build.py` reconstruit `js/fete/langues-data.js` (lignes « FR|EN|ES|AR » ; nouveau fichier suivant : `y.py`, à ajouter dans la boucle). `node tools/traductions/extraire.mjs` liste les chaînes non traduites après `git fetch --unshallow origin main` (environ 520 lignes au 30/12, faux positifs compris). Les versions 5.2 à 5.5 sont traduites ; les répliques des visiteurs restent en français.
- Dans les défis (`js/plus/croix.js`, `js/plus/defis.js`), `free: true` laisse marcher pendant que les flèches servent au jeu.
