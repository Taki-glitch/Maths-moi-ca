# Maths-moi-ça

Site de mathématiques pour les élèves : cours, exercices par parcours (vert, bleu, rouge), coups de pouce, questions flash et corrigés, séance après séance.

Classes suivies en 2026-2027 : 6e, 5e, 3e et 1re (tronc commun, mathématiques de l'enseignement scientifique). Les autres niveaux (4e, 2nde, 1re spécialité, Terminale) restent en ligne comme fiches de révision.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `_contenus/niveaux.json` | **Le fichier central** : niveaux, progression de l'année, chapitres en ligne. Le menu, les pages niveaux et l'accueil en sont générés. |
| `_contenus/<niveau>/<chapitre>/` | Les documents d'un chapitre de l'année : `chapitre.json` + fragments HTML issus des fichiers Word. Ce dossier n'est **pas publié** (GitHub Pages ignore les dossiers qui commencent par `_`) : les corrigés y restent cachés jusqu'à la fin de la séance. |
| `cours/<niveau>/` | Les pages publiées (générées pour les chapitres de l'année, écrites à la main pour les fiches de révision). |
| `scripts/build.mjs` | Génère le site à partir de `_contenus/`. |
| `scripts/importer_docx.py` | Convertit un document Word en fragment HTML (formules comprises). |

## Ajouter une séance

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

## Générer le site à la main

```bash
node scripts/build.mjs                          # date et heure actuelles (Paris)
node scripts/build.mjs --date 2026-12-15T18:30  # pour vérifier ce qui sera visible à une autre date
python3 -m http.server 8000                     # puis ouvrir http://localhost:8000
```

## Fiches de révision écrites à la main

`modele-chapitre.html` sert de modèle. Une page peut aussi contenir un bloc JSON `#course-config` (définition, méthodes, exercices, QCM, flashcards) que `js/qcm-flashcards.js` affiche. Dans un QCM, l'attribut `data-explication` d'une mauvaise réponse est affiché à l'élève quand il la choisit.
