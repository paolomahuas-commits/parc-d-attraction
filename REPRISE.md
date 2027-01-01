# Reprise du travail sur Parc Tourbillon

Fichier de passation entre deux conversations. Il est public comme le reste du dépôt : n'y écrire aucune information personnelle.

## Le projet

Jeu de parc d'attractions en 3D (Three.js 0.170, modules ES, sans étape de construction) : `index.html`, `css/`, `js/`. Le jeu se joue dans un artefact claude.ai titré « Parc Tourbillon » (lien donné dans le message de reprise). Version affichée : 5.1.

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

## Demandes du 31/12 (à mener avec les points ci-dessous, en commençant par les plus simples)

G. Luge, ski, surf : 10 à 15 pistes, de 10 secondes à 1 minute, beaucoup de réglages, et voir en direct la différence pendant que l'on choisit (le menu ne doit pas couvrir l'écran ni le personnage cacher la piste).
I. Entrée du Parc des neiges : un portail clair (un ou deux mots), que l'on peut traverser à pied sans télécabine ; petite animation d'arrivée, avec une voix.
J. Défilés de chars (aimés) : en permanence dans le parc, 2 à 10 chars, thèmes selon la saison et la météo (l'un s'en va, un autre arrive), conducteurs, beaux visuels ; passages piétons et plus de vie dans les allées.
K. Château (excursion) : accès plus clair et plus simple, visuels bien meilleurs, de vraies activités (attractions ou jeu d'évasion) ; questions posées à l'auteur, attendre ses réponses.

## À faire, dans l'ordre

10. Patinoire (aimée) : plus de monde, des figures, des réactions humaines.
11. Mer de balles : au loin ce sont des pastilles, mettre de vraies boules ; profondeur visible ; beaucoup plus de boules autour de soi quand on saute ; des étages ; toboggans, escaliers et autres : choisir le nombre (1 à 4), placés automatiquement ; d'autres défis.
12. Autos tamponneuses : « ballon en équipes » va dans Défi, avec 5 défis ; on entre dans les rampes ou elles prennent trop de place, et elles sont à sens unique ; la balle est introuvable et les autos s'agglutinent à droite.
13. Parcours sur rails : « Longueur x1, x2 » incompris, en faire une taille de parcours parlante avec plus de montagnes russes ; un nombre de tours qui relance le parcours automatiquement.
14. Grand Prix : la zone verte au bout est laide et infranchissable ; meilleurs visuels ; bogues dans les virages ; personnaliser la course (plus grande, plus longue, avec ou sans étages). Les modules sont aimés.
15. Escalade : on ne comprend pas comment sauter, trouver une mécanique logique et l'expliquer ; au moins 5 réglages.
16. Stands de jeu : des lots flottent sans décor ; pas de plafond (on voit le ciel).
17. Comptoirs gourmands (limonade, bretzels, fraises, chocolat) : visuels à refaire, avec un fond, de vraies limonades, des images de bretzels.
18. Colline aux constellations : trois images seulement ; il faut la nuit, chercher des constellations dans le ciel et s'y promener.
19. Skatepark (« La Glisse ») : un vrai lieu ; gauche : Personnaliser (taille, modules hauts ou bas) ; droite : Défi ; haut et bas propres au lieu au lieu des confettis.
20. Plage : vagues qui partent de plus loin, moins nombreuses près du bord, tailles variées (par exemple 6 grosses au plus, puis 3 deux fois plus grandes) ; concours de sable où l'on choisit le sable à poser et où un juge note à son goût ; passants qui réagissent comme des humains quand on les éclabousse, danse, leur parle ou les prend dans les bras.
21. Fin du lot :
    - traductions, essais complets, `js/version.js` (nouveautés de la 5.2 à la 5.4) ;
    - compte rendu : durée réelle, ce qui est vérifié et ses limites (manettes simulées seulement) ; dans la marée, des surprises ont été ajoutées sans demande (réglage « Aucune » possible) ;
    - proposer 10 nouvelles activités de neige, sans les réaliser sans choix ;
    - explications dues : « Votre mot » des dominos (`js/shows.js`), le turbo (16 manèges l'ont, proposer les autres), la question du raccourci vers la carte ;
    - demander ce que voulait dire la remarque sur la « chasse aux étoiles d'or » (la chasse n'a pas été modifiée) ;
    - puis 50 propositions (design, personnalisation, ajouts) dans le style des 10 à 15 dernières demandes ; l'auteur choisira lesquelles réaliser.

## Repères techniques

- Syntaxe : `node --input-type=module --check < fichier.js`.
- Analyse : `cp tools/eslint.undef.mjs ./.eslint.tmp.mjs && eslint --no-config-lookup -c .eslint.tmp.mjs js; rm .eslint.tmp.mjs` (3 faux positifs connus : `Storage`, `HTMLButtonElement`).
- Essais : `cd tests && npm install && node essais.js` (environ 10 min ; pas encore lancés sur les versions 5.2 à 5.4). `tests/banc.js` exporte `open({ viewport, init })`.
- Sondes : `window.__parc` (`P.immediate = true`, `P.setMode('walk')`, `P.advance(s, dt)`, `P.shot()`, `P.players[0].walk`, `P.park.croix`, `P.park.spots`). Parc des neiges : `await P.ensemble.goSnow()`. Manettes : remplacer `navigator.getGamepads` au chargement.
- Avant chaque commit : `node tools/lister_fichiers.mjs`, puis vérifier qu'aucune information personnelle n'est ajoutée (dépôt public). Messages de commit en français, branche `main`.
- Artefact : mise à jour avec `publish_files` en mode patch (lire la version avec `get_artifact`, puis `list_files`). Ne pas y envoyer `fichiers.json`, `sw.js`, `tests/`, `REPRISE.md` ni `tools/` (sauf les trois `make_*.py`, déjà présents). Dire « mis à jour », pas « publié ».
- Traductions : `python3 -I tools/traductions/build.py` reconstruit `js/fete/langues-data.js` (lignes « FR|EN|ES|AR » ; nouveau fichier suivant : `w.py`, à ajouter dans la boucle). `node tools/traductions/extraire.mjs` liste les chaînes non traduites après `git fetch --unshallow origin main` (environ 520 lignes au 30/12, faux positifs compris). Rien des versions 5.2 à 5.4 n'est traduit.
- Dans les défis (`js/plus/croix.js`, `js/plus/defis.js`), `free: true` laisse marcher pendant que les flèches servent au jeu.
