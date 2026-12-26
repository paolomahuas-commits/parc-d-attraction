# Parc Tourbillon

Un parc d’attractions en trois dimensions à parcourir à pied, en manège ou en bateau, seul ou à deux, à la manette, au clavier ou au doigt.

Le jeu est composé de fichiers statiques : il n’y a rien à compiler. Les bibliothèques (three.js, cannon-es) et les polices sont chargées depuis leurs réseaux de diffusion habituels.

## Essayer sur un ordinateur

Depuis le dossier du projet :

```
python3 -m http.server 8000
```

puis ouvrir `http://localhost:8000` dans un navigateur récent.

## Mettre en ligne avec GitHub Pages

La mise en ligne rend le jeu accessible à toute personne disposant de l’adresse.

1. Sur GitHub, ouvrir les réglages du dépôt (Settings), puis la rubrique Pages.
2. Sous « Build and deployment », choisir « Deploy from a branch ».
3. Choisir la branche `main` et le dossier `/ (root)`, puis enregistrer.
4. Après quelques minutes, l’adresse du jeu s’affiche en haut de la même page.

Une fois le jeu ouvert à cette adresse, le navigateur propose de l’installer, et il reste utilisable sans connexion après une première visite complète.

## Organisation

| Dossier | Contenu |
|---|---|
| `js/` | Le code du jeu |
| `js/fete/` | Spectacles, nouveaux lieux, souvenirs, traductions |
| `js/envie/` | Missions, histoire, boutique, compagnons, quêtes, ateliers et zoom |
| `css/` | Les écrans ajoutés |
| `icons/` | Les icônes d’installation |
| `presentation/` | Les images et la vidéo de la page de présentation |
| `tools/` | Les scripts qui fabriquent certains modèles et données, et la liste des fichiers |
| `tests/` | Les essais automatiques et la fiche d’essais sur appareils |

## Avant chaque mise à jour

```
cd tests
npm install
npx playwright install chromium
npm test
```

Chaque activité est essayée : manèges, stands, dominos, voyages, barques, pistes, Parc des neiges, créations, menus, aventures, jeu à deux et musiques. L’essai « ni blocage ni cercle inaccessible » quadrille le parc à la taille d’un promeneur. On peut n’essayer qu’une famille, par exemple `npm test -- manèges stands`.

Ce que ces essais ne disent pas (fluidité sur un vrai téléphone, manettes, ce qu’un enfant comprend) se vérifie avec `tests/FICHE_ESSAIS.md`.

Quand un fichier du jeu est ajouté ou retiré, relancer `node tools/lister_fichiers.mjs`.
