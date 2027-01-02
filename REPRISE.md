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

K. Château (excursion) : accès plus clair et plus simple, visuels bien meilleurs, de vraies activités (attractions ou jeu d'évasion) ; questions posées à l'auteur, attendre ses réponses.

## Demandes du 2/01 (images à l'appui), à faire avant les points 16 à 21

N1. Acrobranche : voir devant soi le parcours changer pendant qu'on choisit ; 5 à 10 parcours vraiment différents, certains longs (5 à 10 min) et difficiles ; personnalisation plus poussée.
N2. Chars de la parade : visuels à améliorer ; ils ne doivent jamais traverser les passants.
N3. Retirer les passages piétons et la ligne blanche du défilé au sol (aucune route) ; déplacer les lampadaires plantés au milieu du passage.
N4. Transat et serviette : gestes propres à la position allongée (changer de position, bronzer, lunettes de soleil) au lieu de saluer, danser, salto.
N5. Portail des neiges : à placer au bout du téléphérique, là où il nous emmène à la neige.
N6. Patinoire : les patineurs glissent de côté et restent au bord ; qu'ils patinent partout, avec des figures, comme des humains.
N7. Chalets des neiges (crêpes) : visuel amélioré, carte du menu beaucoup plus grande et lisible.
N8. Écran de fin de partie et de défi : à refaire ; d'abord « Vous avez gagné », puis A (Suite) et seulement ensuite les choix.
N9. Parc des neiges : beaucoup plus de petites décorations (bonshommes de neige, sculptures de glace).
N10. Traîneau à chiens : on ne comprend pas comment se déplacer ; montrer l'attelage et la race pendant le choix ; longueur de la course réglable.
N11. Montagne : une troisième épreuve (l'auteur attend des propositions).
N12. Mer de balles : on traverse les toboggans et les escaliers ; on doit monter dessus en marchant et être arrêté par le côté ou le dessous.
N13. Panneau des défis à refaire ; difficulté (niveau et vitesse des adversaires) ; taille des équipements réglable séparément (jusqu'à 3 ou 4 fois), plus de 200 combinaisons.
N14. Stands de nourriture et de cosmétiques : 3 ou 4 choix au plus, sans « pour combien de personnes » ni supplément en cinquième ou sixième choix.

## À faire, dans l'ordre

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
