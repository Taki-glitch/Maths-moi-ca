# Déposer une séance

Dépose ici tes documents **élèves** (Word `.docx` ou PDF) : le site les convertit, les range dans le bon chapitre et les met en ligne à la date de la séance. Pas besoin de toucher au reste.

## Comment déposer

1. Sur GitHub, ouvre ce dossier `_depot`.
2. Clique sur **Add file** puis **Upload files**.
3. Glisse tes fichiers, puis clique sur **Commit changes**.

Quelques minutes plus tard, les fichiers ont disparu de ce dossier : ils sont rangés. Le fichier [JOURNAL.md](JOURNAL.md) dit ce qui a été fait.

## Comment nommer les fichiers

Le nom du fichier doit contenir, dans n'importe quel ordre :

| Quoi | Comment l'écrire | Exemple |
|---|---|---|
| le niveau | `6e`, `5e`, `3e` ou `1re` | `3e` |
| le chapitre | un ou deux mots de son titre | `Equations` |
| la séance | `S` suivi du numéro | `S4` |
| le type | `Cours`, `Exercices`, `Corrigé`, `Coups de pouce`, `Flash`, `Activité`, ou `Document` pour un PDF | `Cours` |
| la date | `2027-01-05`, `05-01-2027` ou `05-01` | `05-01` |
| l'heure de fin (facultatif) | `10h30`, `11h` (18 h sinon) | `11h` |

La **date** n'est obligatoire que pour le premier fichier d'une nouvelle séance (il suffit qu'un des fichiers de la séance la porte).

Exemples :

- `3e Equations S4 Cours 05-01 11h.docx`
- `3e Equations S4 Exercices.docx`
- `3e Equations S4 Corrigé.docx`
- `5e Fractions S2 Coups de pouce 12-01.docx`
- `1re Geometriques S1 Document Cours complété 12-01.pdf`

## Bon à savoir

- Les **exercices** sont en ligne le jour de la séance, le **corrigé** seulement après l'heure de fin.
- Le titre de la séance est pris dans le premier titre du cours (ou des exercices). Tu peux le changer dans `_contenus/<niveau>/<chapitre>/chapitre.json`.
- Déposer un fichier qui existe déjà (même niveau, chapitre, séance et type) **remplace** l'ancienne version.
- Un nouveau chapitre de ta progression apparaît tout seul dans le menu.
- Si un fichier n'est pas compris, il reste ici et `JOURNAL.md` explique pourquoi : supprime-le puis redépose-le avec un nom corrigé.
- Dépose seulement des versions élèves : tout ce qui est dans le document sera en ligne.
