# Maths-moi-ça

Site de mathématiques pour les élèves : cours, exercices par parcours (vert, bleu, rouge), coups de pouce, questions flash et corrigés, séance après séance.

Classes suivies en 2026-2027 : 6e, 5e, 3e et 1re (tronc commun, mathématiques de l'enseignement scientifique). Les autres niveaux (4e, 2nde, 1re spécialité, Terminale) ont des fiches de révision ; tous les niveaux sont au même rang dans le menu et sur l'accueil, dans l'ordre de la scolarité (`ORDRE_NIVEAUX` dans `scripts/build.mjs`). Le champ `groupe` de `niveaux.json` ne sert plus qu'à distinguer « Chapitres 2026-2027 » (mes classes) de « Fiches de révision ».

## Organisation

| Dossier | Contenu |
| --- | --- |
| `_contenus/niveaux.json` | **Le fichier central** : niveaux, progression de l'année, chapitres en ligne. Le menu, les pages niveaux et l'accueil en sont générés. |
| `_contenus/<niveau>/<chapitre>/` | Les documents d'un chapitre de l'année : `chapitre.json` + fragments HTML issus des fichiers Word. Ce dossier n'est **pas publié** (GitHub Pages ignore les dossiers qui commencent par `_`) : les corrigés y restent cachés jusqu'à la fin de la séance. |
| `cours/<niveau>/` | Les pages publiées (générées pour les chapitres de l'année, écrites à la main pour les fiches de révision). |
| `scripts/build.mjs` | Génère le site à partir de `_contenus/`. |
| `scripts/importer_docx.py` | Convertit un document Word en fragment HTML (formules comprises). |

## Ajouter une séance

**Le plus simple : déposer ses Word dans `_depot/`** (voir [_depot/LISEZMOI.md](_depot/LISEZMOI.md)). Le nom du fichier indique niveau, chapitre, séance, type et date ; l'action « Publier les séances » lance `scripts/depot.py` (conversion avec pandoc, mise à jour de `chapitre.json` et de `niveaux.json`), régénère le site et écrit le résultat dans `_depot/JOURNAL.md`.

À la main :

1. Convertir chaque document Word de la séance (nécessite [pandoc](https://pandoc.org)) :

   ```bash
   python3 scripts/importer_docx.py "3e Equations S3 05 Cours.docx" 3e equations s3-cours
   python3 scripts/importer_docx.py "3e Equations S3 06 Exercices.docx" 3e equations s3-exercices
   python3 scripts/importer_docx.py "3e Equations S3 08 Corrige.docx" 3e equations s3-corrige
   ```

   Relire le fragment produit dans `_contenus/3e/equations/` et retirer ce qui est réservé au professeur.

2. Déclarer la séance dans `_contenus/3e/equations/chapitre.json` :

   ```json
   {
     "numero": 3,
     "titre": "L'identité remarquable (a + b)(a − b) = a² − b²",
     "date": "2026-12-15",
     "fin": "11:00",
     "blocs": [
       { "type": "flash", "fichier": "s3-flash.json" },
       { "type": "cours", "fichier": "s3-cours.html" },
       { "type": "exercices", "fichier": "s3-exercices.html" },
       { "type": "coups-de-pouce", "fichier": "s3-coups-de-pouce.html" },
       { "type": "corrige", "fichier": "s3-corrige.html" }
     ]
   }
   ```

   - `date` : jour de la séance. La séance apparaît sur le site ce jour-là.
   - `fin` : heure de fin de la séance (18:00 si absente). Le corrigé n'est mis en ligne qu'après cette heure.
   - Types de blocs : `flash` (fichier JSON `[{"q": "...", "r": "..."}]`), `cours`, `exercices`, `coups-de-pouce` (chaque « Carte … » devient une carte à déplier), `corrige`, `document` (lien vers un PDF : `"lien"`, `"libelle"`).

3. Pour un nouveau chapitre, ajouter `"page": "<chapitre>.html"` à la ligne du chapitre dans `_contenus/niveaux.json`.

4. Pousser sur `main`. L'action GitHub « Publier les séances » régénère le site, puis repasse toutes les heures en journée pour mettre en ligne les séances du jour et les corrigés des séances terminées.

## Exercices autocorrigés et questions flash

Les exercices sont créés au hasard par `js/exercices.js`, qui contient un générateur par type d'exercice, chacun avec trois niveaux : vert, bleu et rouge. Chaque générateur fournit l'énoncé, la réponse attendue, un indice et une correction. Après un premier essai, l'élève peut ouvrir trois cartes coup de pouce l'une après l'autre : l'indice de la question, la méthode du type d'exercice (objet `METHODES` de `js/exercices.js`, à compléter pour tout nouveau générateur) et un exercice semblable corrigé, tiré au hasard.

- Pour ajouter des exercices à un chapitre, liste les générateurs dans son `chapitre.json` : `"entrainement": ["3e/equation", "3e/produit-nul"]`. La section « S'entraîner » apparaît dès que la première séance du chapitre est en ligne.
- La page `automatismes/<niveau>.html` propose des séries de 10 questions tirées des chapitres déjà commencés, avec un chronomètre facultatif. Le champ `automatismes` d'un niveau dans `niveaux.json` ajoute des générateurs à cette page, même s'ils ne sont rattachés à aucun chapitre.
- Générateurs par niveau : `6e/…`, `5e/…`, `3e/…`, `1re/…` (1re tronc commun), `2nde/…`, `1s/…` (1re spécialité) et `tle/…` (Terminale). Pour 4e, 2nde, 1re spécialité et Terminale, les fiches de révision ont aussi un champ `entrainement`, et le champ `automatismes` du niveau remplit sa page de questions flash (qui signale alors que la calculatrice peut servir).
- L'élève peut répondre « 3,5 », « -7/4 » ou « x = 2 ». Pour donner plusieurs solutions, il les sépare par « ; ».

## QCM des chapitres

Chaque chapitre peut avoir un fichier `qcm.json` dans son dossier (`_contenus/<niveau>/<chapitre>/qcm.json`). Chaque question a cette forme :

```json
{
  "q": "Combien vaut \\(-3^2\\) ?",
  "bonne": "\\(-9\\)",
  "pieges": [
    ["9", "Sans parenthèses, le carré ne porte que sur 3. C'est \\((-3)^2\\) qui vaut 9."],
    ["\\(-6\\)", "Tu as calculé \\(-3 \\times 2\\). Le carré, c'est multiplier le nombre par lui-même."]
  ],
  "explication": "\\(-3^2 = -(3 \\times 3) = -9\\).",
  "seance": 2
}
```

- Chaque mauvaise réponse (`pieges`) correspond à une erreur classique et a sa propre explication, affichée si l'élève la choisit.
- `seance` est facultatif : la question n'apparaît qu'une fois cette séance en ligne.
- La section « Tester ma compréhension : QCM » apparaît dès que le chapitre a au moins 3 questions en ligne. Questions et réponses sont mélangées à chaque essai. L'élève a droit à un second essai ; le score compte les réponses justes du premier coup, et le meilleur score reste dans son navigateur.
- Dans un fichier JSON, chaque antislash de LaTeX s'écrit en double : `\\dfrac`, `\\times`.
- **Anciennes fiches** (pages `cours/<niveau>/<page>.html` écrites à la main) : leur QCM vient de `_contenus/fiches-qcm/<niveau>/<page>.json`, au même format (sans `seance`). `node scripts/build.mjs` le place dans la page entre les commentaires `<!-- qcm-fiche:debut -->` et `<!-- qcm-fiche:fin -->` : ne pas modifier ce bloc dans la page, mais le fichier JSON.

## Figures à manipuler

`js/figures.js` contient des figures de géométrie dont on déplace les points à la souris, au doigt ou au clavier (flèches) : triangle-angles, angle-mesure, cercle, symetrie-axiale, symetrie-centrale, translation, mediatrices, hauteurs, pythagore, thales, trigonometrie. `_contenus/figures.json` dit quelles figures afficher dans quel chapitre (`"5e/symetrie-axiale": ["symetrie-axiale"]`) : section « Manipuler la figure » dans les chapitres de l'année (dès la première séance en ligne), bloc injecté entre `<!-- figures:debut -->` et `<!-- figures:fin -->` dans les anciennes fiches.

## Préparer le brevet et l'épreuve anticipée

`_contenus/examens.json` décrit les deux examens (brevet pour la 3e, épreuve anticipée pour la 1re tronc commun) : format de l'épreuve, générateurs de la partie 1 (automatismes), exercices de la partie 2 (`contexte`, `questions` avec `points` et `corrige`, `theme`). `scripts/build.mjs` génère `preparation/brevet.html` et `preparation/epreuve-anticipee.html` : l'épreuve en bref, une série d'automatismes, les exercices par thème avec corrigé, et un sujet blanc chronométré (`js/examen.js`) : partie 1 corrigée automatiquement, partie 2 sur copie puis auto-évaluée question par question, note sur 20 gardée dans le navigateur. Pour ajouter un exercice, il suffit de l'ajouter à la liste : le sujet blanc choisit des exercices de thèmes différents dont le total fait 14 points.

## Mon bilan

`bilan.html` (générée par `scripts/build.mjs`, script `js/bilan.js`) montre à l'élève ses résultats chapitre par chapitre : meilleur et dernier score au QCM, exercices en ligne et questions flash réussis parmi les 10 derniers. Chaque chapitre est classé « Maîtrisé » (80 % et plus), « En bonne voie » (50 % et plus) ou « À retravailler », et la page propose les trois chapitres à revoir en priorité. Les résultats restent dans le navigateur (`mmc-qcm-<id>` et `mmc-exos` dans localStorage) ; l'élève peut copier un résumé pour te l'envoyer, l'imprimer ou tout effacer.

## Style

- Chaque niveau a sa couleur : 6e vert `#2f7d4f`, 5e orange `#b8501a`, 3e bleu `#2457a6`, 4e sarcelle `#0e7268`, 2nde rouge `#b3261e`, 1re tronc commun violet `#7a3fb0`, 1re spécialité prune `#a3266b`, Terminale olive `#5b6b1e`, accueil gris-bleu `#3d4a5c`. La page reçoit `data-niveau` sur `<body>` (posé par `scripts/build.mjs`, ou par `js/site-menu.js` d'après l'adresse pour les anciennes fiches), et `css/style.css` en déduit les variables `--niv` et `--niv-clair` (section « Thème une couleur par niveau »).
- Police : Atkinson Hyperlegible, conçue pour la lisibilité (fichiers dans `fonts/`, licence SIL OFL).

## Accessibilité

- **Réglages d'affichage.** Le bouton « Aa Affichage », en haut à droite de chaque page, permet de choisir une police adaptée aux élèves dys (OpenDyslexic, fichiers dans `fonts/`, licence SIL OFL), un texte plus grand, un espacement large et un fond crème. Les choix restent dans le navigateur de l'élève. Le code est dans `js/site-menu.js` et les styles dans `css/style.css` (classes `a11y-*`).
- **Images.** Chaque image doit avoir un texte alternatif (`alt="…"`) qui décrit la figure sans donner la réponse. `node scripts/build.mjs` affiche un avertissement pour toute image sans `alt` dans `_contenus/`. Après un import Word, complète les `alt` dans le fichier HTML du bloc.
- **Impression.** Le bouton « Imprimer le chapitre » (ou Ctrl+P) imprime le titre, les objectifs et les séances, sans le menu, les exercices interactifs, les corrigés ni les coups de pouce.
- Les emojis des titres sont masqués aux lecteurs d'écran (`<span class="emoji" aria-hidden="true">`).

## Hors ligne et application

- **Formules.** MathJax 3.2.2 est hébergé dans `lib/mathjax/` (licence Apache 2.0) : aucune page ne dépend d'un serveur externe. Le dossier s'appelle `lib` et non `vendor`, que GitHub Pages ignore.
- **Hors ligne.** `scripts/build.mjs` génère `sw.js` (service worker) à partir de `scripts/sw-modele.js` : ne pas modifier `sw.js` à la main. À la première visite, le navigateur garde une copie de tout le site (environ 3,5 Mo). Les pages sont toujours redemandées au serveur d'abord, pour que les séances et les corrigés restent à jour ; sans réseau (ou si le réseau met plus de 4 secondes), la copie s'affiche avec un bandeau « Hors ligne ».
- **Installer sur un téléphone.** Grâce à `manifest.webmanifest` et aux icônes de `icones/`, les élèves peuvent ajouter le site à leur écran d'accueil (Android : menu ⋮ puis « Installer l'application » ; iPhone : Partager puis « Sur l'écran d'accueil »).

## Générer le site à la main

```bash
node scripts/build.mjs                          # date et heure actuelles (Paris)
node scripts/build.mjs --date 2026-12-15T18:30  # pour vérifier ce qui sera visible à une autre date
python3 -m http.server 8000                     # puis ouvrir http://localhost:8000
```

## Fiches de révision écrites à la main

`modele-chapitre.html` sert de modèle. Une page peut aussi contenir un bloc JSON `#course-config` (définition, méthodes, exercices, QCM, flashcards) que `js/qcm-flashcards.js` affiche. Dans un QCM, l'attribut `data-explication` d'une mauvaise réponse est affiché à l'élève quand il la choisit.

## Fiches des niveaux sans classe (4e, 2nde, 1re spécialité, Terminale)

Ces fiches sont générées depuis `_contenus/fiches/<niveau>/<page>.json` (elles remplacent les pages écrites à la main du même nom). Champs :

- `titre`, `intro`, `programme` (référence au programme en vigueur) ;
- `objectifs` : liste de capacités (« Ce que je dois savoir faire ») ;
- `cours` : liste de blocs `{ "type": "definition" | "propriete" | "methode" | "exemple" | "remarque", "titre": "…" (facultatif), "html": "…" }` ;
- `erreurs` : erreurs fréquentes ;
- `exercices` : `{ "parcours": "vert" | "bleu" | "rouge", "enonce": "…", "corrige": "…" }` (le corrigé est replié) ;
- `entrainement` (facultatif) : noms de générateurs de `js/exercices.js`.

Le QCM vient toujours de `_contenus/fiches-qcm/` et les figures de `_contenus/figures.json`. Les formules s'écrivent entre `\( … \)` ; les longues sont coupées automatiquement aux signes `=`, `\approx` et `\iff`.

## Mise à jour automatique depuis le Drive

Une tâche programmée (Claude, connecteur Google Drive, du lundi au vendredi à 6 h 47 heure de Paris) cherche les fichiers nouveaux ou modifiés dans les dossiers de niveau du Drive, les télécharge (Google Docs exportés en .docx, présentations en .pdf), écrit un manifeste et lance `python3 scripts/drive_vers_depot.py manifeste.json`. Le script filtre (versions élèves dans un dossier « Séance N (date, …) » seulement), nomme les fichiers pour `scripts/depot.py` et les copie dans `_depot/` ; la fusion dans `main` déclenche ensuite `publier.yml`. Règles détaillées : `_depot/LISEZMOI.md`.

## L'essentiel d'un chapitre

`scripts/build.mjs` crée `cours/<niveau>/<chapitre>-essentiel.html` pour chaque chapitre : capacités (« Je dois savoir »), définitions, propriétés et « À retenir » des cours déjà en ligne, puis quelques pièges tirés du QCM (seulement les remarques générales). Il repère les encadrés `<div class="definition">` / `propriete` / `retenir` et les paragraphes qui commencent par **Définition**, **Propriété**, **Théorème**, **À retenir**, **Règle**, **Formule**… La page s'imprime sur deux colonnes. Pour les fiches de révision, elle reprend les blocs `definition` et `propriete` et les erreurs fréquentes.

## Recherche

`scripts/build.mjs` écrit `js/recherche-index.js` (texte de toutes les pages en ligne, sans les pages « L'essentiel ») et la page `recherche.html`. `js/recherche.js` cherche sans tenir compte des accents ni des majuscules, garde les pages qui contiennent tous les mots, classe d'abord celles dont le titre correspond, et permet de filtrer par niveau. Le lien « Rechercher » est dans le menu, et un champ de recherche est sur l'accueil. L'index est un fichier .js pour marcher hors ligne ; il n'entre pas dans le calcul de la version du service worker.

## À revoir aujourd'hui (révision espacée)

`js/qcm.js` garde dans `localStorage` (clé `mmc-revoir`) chaque question de QCM ratée, avec sa prochaine date. Une question ratée revient le lendemain ; réussie du premier coup, elle revient après 3, 7 puis 15 jours, puis sort de la liste. `js/revoir.js` repose les questions du jour dans la page « Mon bilan » (section `#revoir`) et affiche un bouton sur l'accueil quand il y en a.

## Prépare ton évaluation

Avec `"evaluation": "AAAA-MM-JJ"` dans `chapitre.json`, `build.mjs` crée `cours/<niveau>/<chapitre>-evaluation.html` jusqu'au jour J. On y trouve : le compte à rebours, « Je fais le point » sur les capacités (`js/evaluation.js`, gardé dans le navigateur), un plan de révision daté (J−7 à la veille ; les étapes déjà passées sont à faire le jour même) et les séances vues. Un bandeau s'affiche en haut du chapitre, et l'accueil liste les évaluations des trois semaines à venir. La date peut venir du Drive (dossier « Évaluation (jj/mm/aa) ») ou d'un fichier `… .evaluation` déposé dans `_depot/` (voir `_depot/LISEZMOI.md`).

## Feuilles d'exercices pour le professeur

`prof/feuilles.html` (hors menu, `noindex`) : choisir un niveau, le nombre d'exercices de chaque générateur de `js/exercices.js`, le parcours (vert, bleu, rouge ou les trois) et le nombre de versions (sujets A à D). « Tirer la feuille » crée de nouveaux nombres à chaque fois. L'impression met une version par page, puis le corrigé de chaque version. Les noms affichés des générateurs sont dans `NOMS_GENERATEURS` (`scripts/build.mjs`) ; les générateurs proposés pour un chapitre sont ceux du champ `entrainement` de son `chapitre.json` ou, pour une fiche de révision, de `_contenus/fiches/<niveau>/<page>.json`.

## Espace parents

`parents.html` (lien en bas de chaque page) est généré par `genererParents()`. Pour chaque classe suivie, on y trouve :
- le chapitre en cours (`enCours` dans `niveaux.json`, sinon le dernier chapitre publié) et ses trois dernières séances ;
- les capacités du chapitre et la prochaine évaluation ;
- des conseils pour aider à la maison, à modifier dans `CONSEILS_PARENTS`.

Une présentation générale du site ouvre la page.
