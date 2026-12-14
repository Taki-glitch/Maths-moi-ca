#!/usr/bin/env python3
"""Publie automatiquement les documents déposés dans _depot/.

Tim dépose ses fichiers Word (ou PDF) dans _depot/ depuis GitHub (« Add file » →
« Upload files »). Le nom du fichier dit où les ranger, par exemple :

    3e Equations S4 Cours 2027-01-05.docx
    3e Equations S4 Exercices.docx
    3e Equations S4 Corrigé.docx
    5e Fractions S2 Coups de pouce 12-01 10h30.docx
    1re Suites S3 Document Cours complété.pdf

Dans le nom, dans n'importe quel ordre :
  - le niveau : 6e, 5e, 3e, 1re (tronc commun) ;
  - un ou plusieurs mots du titre du chapitre ;
  - le numéro de séance : S1, S2… ;
  - le type : Cours, Exercices, Corrigé, Coups de pouce, Flash, ou Document (PDF) ;
  - la date de la séance (2027-01-05, 05-01-2027 ou 05-01), obligatoire pour une
    nouvelle séance, et éventuellement l'heure de fin (10h30, sinon 18 h).

Le script convertit chaque fichier compris (scripts/importer_docx.py), l'ajoute à
_contenus/<niveau>/<chapitre>/chapitre.json, puis le retire de _depot/. Un fichier
non compris reste dans _depot/ ; la raison est écrite dans _depot/JOURNAL.md.
"""
import datetime
import json
import os
import re
import shutil
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importer_docx import convertir  # noqa: E402

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEPOT = os.path.join(RACINE, "_depot")
CONTENUS = os.path.join(RACINE, "_contenus")
IGNORES = {"LISEZMOI.md", "JOURNAL.md", ".gitkeep"}

NIVEAUX = {"6e": "6e", "6eme": "6e", "5e": "5e", "5eme": "5e", "3e": "3e", "3eme": "3e",
           "1re": "1ere-tc", "1ere": "1ere-tc", "tc": "1ere-tc", "1ere-tc": "1ere-tc"}
# (mots-clés, type de bloc, titre affiché, suffixe du fichier)
TYPES = [
    (("coup de pouce", "coups de pouce", "cartes", "pouce"), "coups-de-pouce", None, "coups-de-pouce"),
    (("corrige", "correction", "corrections"), "corrige", None, "corrige"),
    (("exercice", "exercices", "exos", "fiche", "tache complexe", "entrainement", "plus rapides", "defi"), "exercices", None, "exercices"),
    (("flash", "questions flash", "automatismes"), "cours", "Questions flash", "flash"),
    (("activite", "decouverte"), "cours", "Activité", "activite"),
    (("cours", "lecon", "trace ecrite", "trace"), "cours", None, "cours"),
    (("document", "doc"), "document", None, "document"),
]
ORDRE_BLOCS = ["flash", "activite", "cours", "exercices", "coups-de-pouce", "document", "corrige"]
MOTS_VIDES = {"de", "du", "des", "la", "le", "les", "et", "a", "au", "aux", "un", "une", "en", "l", "d"}


def sans_accents(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def slugifier(t):
    return re.sub(r"[^a-z0-9]+", "-", sans_accents(t)).strip("-")


def mots(t):
    return [m for m in re.split(r"[^a-z0-9]+", sans_accents(t)) if m and m not in MOTS_VIDES]


def lire_json(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def ecrire_json(p, d):
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")


def analyser(nom, aujourdhui):
    """Lit le nom du fichier : niveau, séance, type, date, heure de fin, mots restants."""
    base, ext = os.path.splitext(nom)
    t = sans_accents(base).replace("_", " ")
    info = {"ext": ext.lower()}
    m = re.search(r"\b(\d{4})-(\d{1,2})-(\d{1,2})\b", t)
    if m:
        info["date"] = datetime.date(int(m[1]), int(m[2]), int(m[3]))
    else:
        m = re.search(r"\b(\d{1,2})[-.](\d{1,2})(?:[-.](\d{2,4}))?\b", t)
        if m:
            j, mo = int(m[1]), int(m[2])
            if m[3]:
                a = int(m[3]) + (2000 if len(m[3]) == 2 else 0)
            else:  # sans année : la prochaine occurrence de ce jour (ou l'année scolaire en cours)
                a = aujourdhui.year
                if datetime.date(a, mo, j) < aujourdhui - datetime.timedelta(days=60):
                    a += 1
            info["date"] = datetime.date(a, mo, j)
    if m:
        t = t[:m.start()] + " " + t[m.end():]
    m = re.search(r"\b(\d{1,2})\s*h\s*(\d{2})?\b", t)
    if m:
        info["fin"] = f"{int(m[1]):02d}:{m[2] or '00'}"
        t = t[:m.start()] + " " + t[m.end():]
    m = re.search(r"\bpartie\s*(\d{1,2})\b", t)
    if m:
        info["partie"] = int(m[1])
        t = t[:m.start()] + " " + t[m.end():]
    m = re.search(r"\b(?:s|seance)\s*(\d{1,2})\b", t)
    if m:
        info["seance"] = int(m[1])
        t = t[:m.start()] + " " + t[m.end():]
    m = re.search(r"\b(6e|6eme|5e|5eme|3e|3eme|1re|1ere-tc|1ere|tc)\b", t)
    if m:
        info["niveau"] = NIVEAUX[m[1]]
        t = t[:m.start()] + " " + t[m.end():]
    for cles, typ, titre, suffixe in TYPES:
        for c in sorted(cles, key=len, reverse=True):
            m = re.search(r"\b" + re.escape(c) + r"\b", t)
            if m:
                info.update(type=typ, titre=titre, suffixe=suffixe)
                t = t[:m.start()] + " " + t[m.end():]
                break
        if "type" in info:
            break
    if info["ext"] == ".pdf":
        info.update(type="document", suffixe="document", titre=None)
    elif info.get("partie", 1) > 1 and "suffixe" in info:
        # Deuxième document du même type dans une séance (« Cours partie 2 »).
        info["suffixe"] += f"-{info['partie']}"
    info["reste"] = t
    return info


def trouver_chapitre(niveau, reste, niveaux_json):
    """Chapitre du niveau dont le titre ou le slug partage le plus de mots avec le nom du fichier."""
    nv = next((n for n in niveaux_json["niveaux"] if n["slug"] == niveau), None)
    if not nv:
        return None
    m_fichier = set(mots(reste))
    candidats = []
    for c in nv["chapitres"]:
        if c.get("fiche"):
            continue
        slug = c["page"][:-5] if c.get("page") else slugifier(c["titre"])
        m_ch = set(mots(c["titre"])) | set(mots(slug))
        score = len(m_fichier & m_ch)
        if score:
            candidats.append((score, slug, c))
    if not candidats:
        return None
    candidats.sort(key=lambda x: -x[0])
    if len(candidats) > 1 and candidats[0][0] == candidats[1][0]:
        return "ambigu", [c[2]["titre"] for c in candidats if c[0] == candidats[0][0]]
    return candidats[0][1], candidats[0][2]


def premier_titre(html):
    m = re.search(r"<h[45][^>]*>(.*?)</h[45]>", html, re.S)
    if not m:
        return None
    t = re.sub(r"<[^>]+>", "", m[1]).strip()
    return t if 4 <= len(t) <= 120 else None


def fixer_evaluation(info, niveaux_json):
    """Fichier « 3e Equations 2027-01-12.evaluation » : date de l'évaluation du chapitre."""
    if "date" not in info:
        return "date de l'évaluation introuvable (par exemple 2027-01-12)"
    ch = trouver_chapitre(info["niveau"], info["reste"], niveaux_json)
    if ch is None:
        return "chapitre introuvable : mets dans le nom un mot du titre du chapitre"
    if ch[0] == "ambigu":
        return "plusieurs chapitres possibles (" + " ; ".join(ch[1]) + ") : ajoute un mot de plus du titre"
    slug, _ = ch
    chemin_json = os.path.join(CONTENUS, info["niveau"], slug, "chapitre.json")
    if not os.path.exists(chemin_json):
        return "ce chapitre n'a pas encore de séance en ligne"
    chapitre = lire_json(chemin_json)
    chapitre["evaluation"] = info["date"].isoformat()
    ecrire_json(chemin_json, chapitre)
    return ("evaluation", info["niveau"], slug, chapitre["evaluation"])


def traiter(fichier, info, niveaux_json, nouveaux_chapitres):
    niveau = info.get("niveau")
    if not niveau:
        return "niveau introuvable (écris 6e, 5e, 3e ou 1re dans le nom)"
    if info["ext"] == ".evaluation":
        return fixer_evaluation(info, niveaux_json)
    if "type" not in info:
        return "type introuvable (écris Cours, Exercices, Corrigé, Coups de pouce, Flash ou Document)"
    if "seance" not in info:
        return "numéro de séance introuvable (écris S1, S2…)"
    if info["ext"] not in (".docx", ".pdf"):
        return "format non pris en charge (seulement .docx et .pdf)"
    ch = trouver_chapitre(niveau, info["reste"], niveaux_json)
    if ch is None:
        return "chapitre introuvable : mets dans le nom un mot du titre du chapitre (voir _contenus/niveaux.json)"
    if ch[0] == "ambigu":
        return "plusieurs chapitres possibles (" + " ; ".join(ch[1]) + ") : ajoute un mot de plus du titre"
    slug, entree = ch
    dossier = os.path.join(CONTENUS, niveau, slug)
    chemin_json = os.path.join(dossier, "chapitre.json")
    if os.path.exists(chemin_json):
        chapitre = lire_json(chemin_json)
    else:
        chapitre = {"slug": slug, "code": entree.get("code", ""), "titre": entree["titre"], "jeSais": [], "seances": []}
    seance = next((s for s in chapitre["seances"] if s["numero"] == info["seance"]), None)
    if seance is None:
        if "date" not in info:
            return f"séance {info['seance']} nouvelle : il faut sa date dans le nom (par exemple 2027-01-05)"
        seance = {"numero": info["seance"], "titre": f"Séance {info['seance']}", "date": "", "blocs": []}
        chapitre["seances"].append(seance)
        chapitre["seances"].sort(key=lambda s: s["numero"])
    if "date" in info:
        seance["date"] = info["date"].isoformat()
    if "fin" in info:
        seance["fin"] = info["fin"]

    nom_bloc = f"s{info['seance']}-{info['suffixe']}"
    if info["type"] == "document":
        # Libellé : les mots du nom qui ne servent pas au classement (ex. « Cours complété »).
        a_retirer = set(mots(entree["titre"])) | set(mots(slug)) | {"document", "doc"}
        garde = [w for w in re.split(r"[\s_]+", os.path.splitext(os.path.basename(fichier))[0])
                 if w and sans_accents(w) not in a_retirer and sans_accents(w).strip(".-") not in NIVEAUX
                 and not re.fullmatch(r"(?i)s\d{1,2}|\d{1,4}([-.]\d{1,4}){0,2}|\d{1,2}h\d{0,2}", w)]
        libelle = " ".join(garde) or "Document"
        libelle = libelle[:1].upper() + libelle[1:]
        nom_pdf = f"{slug}-{nom_bloc}-{slugifier(libelle)}.pdf"
        os.makedirs(os.path.join(RACINE, "cours", niveau, "docs"), exist_ok=True)
        shutil.copy(fichier, os.path.join(RACINE, "cours", niveau, "docs", nom_pdf))
        bloc = {"type": "document", "lien": f"docs/{nom_pdf}", "libelle": f"Télécharger : {libelle} (PDF)"}
        cle = ("document", bloc["lien"])
    else:
        os.makedirs(dossier, exist_ok=True)
        convertir(fichier, niveau, slug, nom_bloc)
        bloc = {"type": info["type"], "fichier": f"{nom_bloc}.html"}
        if info.get("titre"):
            bloc["titre"] = info["titre"]
        cle = (info["type"], bloc["fichier"])
        if seance["titre"].startswith("Séance ") and info["suffixe"] in ("cours", "activite", "exercices"):
            with open(os.path.join(dossier, f"{nom_bloc}.html"), encoding="utf-8") as f:
                t = premier_titre(f.read())
            if t:
                seance["titre"] = t
    # Remplace un bloc déjà présent (nouvelle version du document), sinon l'ajoute.
    seance["blocs"] = [b for b in seance["blocs"] if (b["type"], b.get("fichier") or b.get("lien")) != cle]
    seance["blocs"].append(bloc)
    def rang(b):
        nom = re.sub(r"-\d+$", "", os.path.splitext(b.get("fichier") or "x-document")[0].split("-", 1)[-1])
        return ORDRE_BLOCS.index(nom) if nom in ORDRE_BLOCS else ORDRE_BLOCS.index("document")
    seance["blocs"].sort(key=rang)
    os.makedirs(dossier, exist_ok=True)
    ecrire_json(chemin_json, chapitre)

    if not entree.get("page"):
        entree["page"] = f"{slug}.html"
        nouveaux_chapitres.append((niveau, entree["titre"], slug))
    return ("ok", niveau, slug, seance)


def main():
    aujourdhui = datetime.date.today()
    fichiers = sorted(f for f in os.listdir(DEPOT) if f not in IGNORES and os.path.isfile(os.path.join(DEPOT, f))) if os.path.isdir(DEPOT) else []
    if not fichiers:
        print("Rien dans _depot/.")
        return
    chemin_niv = os.path.join(CONTENUS, "niveaux.json")
    niveaux_json = lire_json(chemin_niv)
    journal, nouveaux_chapitres = [], []
    # Plusieurs passages : le corrigé d'une séance peut arriver avant le fichier qui porte sa date.
    restants, erreurs = fichiers, {}
    while restants:
        echecs = []
        for f in restants:
            chemin = os.path.join(DEPOT, f)
            info = analyser(f, aujourdhui)
            try:
                res = traiter(chemin, info, niveaux_json, nouveaux_chapitres)
            except Exception as e:  # pandoc absent, document illisible…
                res = f"erreur pendant la conversion : {e}"
            if isinstance(res, tuple) and res[0] == "evaluation":
                journal.append(f"- 📅 {f} → évaluation de {res[1]}/{res[2]} le {res[3]}")
                os.remove(chemin)
            elif isinstance(res, tuple):
                _, niveau, slug, seance = res
                journal.append(f"- ✅ {f} → {niveau}/{slug}, séance {seance['numero']} du {seance['date']}"
                               + (f" (fin {seance['fin']})" if seance.get("fin") else "")
                               + f" : « {seance['titre']} »")
                os.remove(chemin)
            else:
                erreurs[f] = res
                echecs.append(f)
        if len(echecs) == len(restants):
            break
        restants = echecs
    for f in restants:
        journal.append(f"- ❌ {f} : {erreurs[f]}. Le fichier reste dans _depot/ ; renomme-le pour réessayer.")
    if nouveaux_chapitres:
        # niveaux.json est écrit à la main (un chapitre par ligne) : on ajoute juste "page".
        with open(chemin_niv, encoding="utf-8") as fn:
            texte = fn.read()
        for niveau, titre, slug in nouveaux_chapitres:
            motif = re.compile(r'(\{[^{}\n]*"titre": ' + re.escape(json.dumps(titre, ensure_ascii=False)) + r'[^{}\n]*?)\s*\}')
            texte, n = motif.subn(lambda m: m[1] + f', "page": "{slug}.html" }}', texte, count=1)
            journal.append(f"- 📗 Nouveau chapitre en ligne : {niveau} « {titre} »" if n else f"- ⚠️ Ajoute \"page\": \"{slug}.html\" au chapitre « {titre} » dans _contenus/niveaux.json")
        with open(chemin_niv, "w", encoding="utf-8") as fn:
            fn.write(texte)
    entete = f"## {datetime.datetime.now().strftime('%d/%m/%Y %H:%M')} (UTC)\n\n"
    chemin_journal = os.path.join(DEPOT, "JOURNAL.md")
    ancien = open(chemin_journal, encoding="utf-8").read() if os.path.exists(chemin_journal) else "# Journal des dépôts\n\nLes plus récents en haut.\n\n"
    titre, _, suite = ancien.partition("\n\n## ")
    with open(chemin_journal, "w", encoding="utf-8") as fj:
        fj.write(titre.rstrip() + "\n\n" + entete + "\n".join(journal) + "\n\n" + (("## " + suite) if suite else ""))
    print("\n".join(journal))


if __name__ == "__main__":
    main()
