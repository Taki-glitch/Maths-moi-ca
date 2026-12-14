#!/usr/bin/env python3
"""Prépare pour _depot/ les documents récupérés sur le Drive de Tim.

La récupération elle-même (recherche des fichiers modifiés, téléchargement) est faite
par la tâche programmée avec le connecteur Google Drive. Elle écrit un manifeste JSON :

    [{"id": "...", "titre": "Cours.docx", "modifie": "2027-01-05T07:12:00Z",
      "niveau": "6e", "dossiers": ["Chapitre 8 : Fractions", "Séance 2 (05/01/27, 55 min, …)"],
      "fichier": "/chemin/local/du/fichier.docx"}, ...]

  - niveau : 6e, 5e, 3e ou 1ere-tc (le dossier parent du niveau sur le Drive) ;
  - dossiers : les dossiers entre le dossier du niveau et le fichier, du plus haut au plus bas ;
  - fichier : le fichier téléchargé (.docx ou .pdf ; un Google Doc est exporté en .docx,
    une présentation Google en .pdf).

Ce script trie les fichiers (seulement les versions élèves rangées dans un dossier
« Séance N (jj/mm/aa, …) »), leur donne un nom que scripts/depot.py comprend, les copie
dans _depot/ et note dans _contenus/drive-import.json ce qui a été traité.

    python3 scripts/drive_vers_depot.py manifeste.json
"""
import datetime
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from depot import CONTENUS, DEPOT, analyser, lire_json, sans_accents  # noqa: E402

ETAT = os.path.join(CONTENUS, "drive-import.json")
NIVEAU_DEPOT = {"6e": "6e", "5e": "5e", "3e": "3e", "1ere-tc": "1re"}
# Mots qui signalent un document à ne jamais publier.
INTERDITS = {"prof", "professeur", "professeurs", "enseignant", "sequence", "progression",
             "evaluation", "evaluations", "eval", "interro", "interrogation", "controle", "devoir",
             "ds", "dm", "sujet", "sujets", "bareme", "grille", "brouillon"}
MOT_TYPE = {"cours": "Cours", "activite": "Activité", "flash": "Flash", "exercices": "Exercices",
            "coups-de-pouce": "Coups de pouce", "corrige": "Corrigé", "document": "Document"}
RE_SEANCE = re.compile(r"s[ée]ance\s*(\d{1,2})\s*\(\s*(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{2,4})(?:[^)]*?\b(\d{1,2})\s*h\s*(\d{2})?\s*-\s*(\d{1,2})\s*h\s*(\d{2})?)?", re.I)
# Dossier « Évaluation (jj/mm/aa…) » rangé dans un chapitre : donne la date de l'évaluation.
RE_EVALUATION = re.compile(r"^\s*[ée]valuation\b[^(]*\(\s*(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{2,4})", re.I)
# Un document d'entraînement ou de préparation reste publiable même s'il parle du contrôle.
PERMIS = {"entrainement", "preparation", "revision", "revisions", "reviser"}
RE_CHAPITRE = re.compile(r"^\s*chapitre\s*\d*\s*[:.\-–]?\s*(.+)$", re.I)


def mots(t):
    return [m for m in re.split(r"[^a-z0-9]+", sans_accents(t)) if m]


def raison_ignorer(f):
    """Renvoie pourquoi le fichier n'est pas publié, ou None."""
    ext = os.path.splitext(f["fichier"])[1].lower()
    if ext not in (".docx", ".pdf"):
        return "format non publié"
    if f.get("niveau") not in NIVEAU_DEPOT:
        return "niveau inconnu"
    m = set(mots(f["titre"]))
    interdit = INTERDITS & m
    if interdit and PERMIS & m:
        interdit -= {"evaluation", "evaluations", "eval", "controle", "interro", "interrogation", "devoir", "ds", "dm"}
    if interdit:
        return f"document réservé au professeur (« {sorted(interdit)[0]} » dans le nom)"
    if not any(RE_SEANCE.search(d) for d in f.get("dossiers", [])):
        return "hors d'un dossier « Séance N (date, …) »"
    if not any(RE_CHAPITRE.match(d) for d in f.get("dossiers", [])):
        return "hors d'un dossier « Chapitre … »"
    return None


def type_du_titre(titre, ext):
    if ext == ".pdf":
        return "document"
    # Les chiffres du titre (« 2. Cours partie 1 », « 1h25 ») ne doivent pas être pris pour une date ou une heure.
    propre = re.sub(r"\d+", " ", os.path.splitext(titre)[0])
    return analyser(propre + ".docx", datetime.date.today()).get("suffixe")


def main():
    manifeste = lire_json(sys.argv[1])
    etat = lire_json(ETAT) if os.path.exists(ETAT) else {"fichiers": {}}
    deja = etat.setdefault("fichiers", {})
    os.makedirs(DEPOT, exist_ok=True)
    journal, utilises = [], {}
    # Dates d'évaluation : un dossier « Évaluation (jj/mm/aa) » dans un dossier « Chapitre … ».
    for f in manifeste:
        ch = next((RE_CHAPITRE.match(d)[1] for d in f.get("dossiers", []) if RE_CHAPITRE.match(d)), None)
        ev = next((RE_EVALUATION.match(d) for d in f.get("dossiers", []) if RE_EVALUATION.match(d)), None)
        if not ch or not ev or f.get("niveau") not in NIVEAU_DEPOT:
            continue
        a = int(ev[3]) + (2000 if int(ev[3]) < 100 else 0)
        date = datetime.date(a, int(ev[2]), int(ev[1])).isoformat()
        cle = f"evaluation:{f['niveau']}:{ch}"
        if deja.get(cle, {}).get("date") == date:
            continue
        nom = re.sub(r"[\\/:*?\"<>|]+", " ", f"{NIVEAU_DEPOT[f['niveau']]} {ch} {date}.evaluation")
        with open(os.path.join(DEPOT, re.sub(r"\s+", " ", nom)), "w", encoding="utf-8") as fe:
            fe.write("Date d'évaluation trouvée sur le Drive.\n")
        deja[cle] = {"date": date}
        journal.append(f"- 📅 {ch} ({f['niveau']}) : évaluation le {date[8:]}/{date[5:7]}/{date[:4]}")
    for f in sorted(manifeste, key=lambda x: x["titre"]):
        ancien = deja.get(f["id"])
        if ancien and ancien.get("modifie") == f["modifie"]:
            continue
        raison = raison_ignorer(f)
        ext = os.path.splitext(f["fichier"])[1].lower()
        if raison:
            deja[f["id"]] = {"titre": f["titre"], "modifie": f["modifie"], "ignore": raison}
            if not ancien or "ignore" not in ancien:
                journal.append(f"- ⏭️ {' / '.join(f['dossiers'])} / {f['titre']} : non publié, {raison}.")
            continue
        seance = next(RE_SEANCE.search(d) for d in f["dossiers"] if RE_SEANCE.search(d))
        chapitre = next(RE_CHAPITRE.match(d)[1] for d in f["dossiers"] if RE_CHAPITRE.match(d))
        num, j, mo, a = int(seance[1]), int(seance[2]), int(seance[3]), int(seance[4])
        a += 2000 if a < 100 else 0
        date = datetime.date(a, mo, j).isoformat()
        # Heure de fin écrite dans le dossier (« 10h30-11h25 ») : le corrigé paraît à cette heure-là.
        fin = f" {int(seance[7])}h{seance[8] or '00'}" if seance[7] else ""
        typ = type_du_titre(f["titre"], ext)
        if not typ:
            deja[f["id"]] = {"titre": f["titre"], "modifie": f["modifie"], "ignore": "type non reconnu"}
            if not ancien or "ignore" not in ancien:
                journal.append(f"- ⏭️ {' / '.join(f['dossiers'])} / {f['titre']} : non publié, type non reconnu "
                               "(mets Cours, Activité, Exercices, Flash, Coups de pouce ou Corrigé dans le nom).")
            continue
        base_type = re.sub(r"-\d+$", "", typ)
        # Ce qui décide du classement : si le fichier a changé de type ou de séance, il faut un nouveau nom.
        signature = f"{f['niveau']}|{chapitre}|{num}|{base_type}|{date}|{fin}"
        if ancien and ancien.get("nom") and ancien.get("signature") == signature:
            nom = ancien["nom"]  # nouvelle version : même nom, donc remplace l'ancienne
        else:
            cle = (f["niveau"], chapitre, num, base_type)
            pris = {v["nom"] for v in deja.values() if v.get("nom")}
            libelle = MOT_TYPE.get(base_type, "Document")
            if base_type == "document":
                libelle += " " + re.sub(r"[\d_]+", " ", os.path.splitext(f["titre"])[0]).strip()
            k = utilises.get(cle, 0)
            while True:
                k += 1
                partie = f" partie {k}" if k > 1 and base_type != "document" else ""
                nom = f"{NIVEAU_DEPOT[f['niveau']]} {chapitre} S{num} {libelle}{partie} {date}{fin}{ext}"
                nom = re.sub(r"[\\/:*?\"<>|]+", " ", nom)
                nom = re.sub(r"\s+", " ", nom)
                if nom not in pris or (ancien and ancien.get("nom") == nom):
                    break
            utilises[cle] = k
        shutil.copy(f["fichier"], os.path.join(DEPOT, nom))
        deja[f["id"]] = {"titre": f["titre"], "modifie": f["modifie"], "nom": nom, "signature": signature}
        journal.append(f"- 📥 {' / '.join(f['dossiers'])} / {f['titre']} → {nom}")
    etat["_aide"] = ("Fichiers du Drive déjà vus par scripts/drive_vers_depot.py (identifiant Drive → nom donné "
                     "dans _depot/, ou raison pour laquelle il n'est pas publié).")
    etat["derniere_verification"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(ETAT, "w", encoding="utf-8") as fe:
        json.dump(etat, fe, ensure_ascii=False, indent=1, sort_keys=True)
        fe.write("\n")
    if journal:
        chemin_journal = os.path.join(DEPOT, "JOURNAL.md")
        ancien = open(chemin_journal, encoding="utf-8").read() if os.path.exists(chemin_journal) else "# Journal des dépôts\n\nLes plus récents en haut.\n\n"
        titre, _, suite = ancien.partition("\n\n## ")
        entete = f"## {datetime.datetime.now().strftime('%d/%m/%Y %H:%M')} (UTC) : récupération sur le Drive\n\n"
        with open(chemin_journal, "w", encoding="utf-8") as fj:
            fj.write(titre.rstrip() + "\n\n" + entete + "\n".join(journal) + "\n\n" + (("## " + suite) if suite else ""))
    print("\n".join(journal) or "Rien de nouveau sur le Drive.")


if __name__ == "__main__":
    main()
