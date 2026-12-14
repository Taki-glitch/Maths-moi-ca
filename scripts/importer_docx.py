#!/usr/bin/env python3
"""Convertit un document Word (.docx) en fragment HTML pour une page chapitre.

Usage :
    python3 scripts/importer_docx.py <fichier.docx> <niveau> <chapitre> <nom-du-bloc>

Exemple :
    python3 scripts/importer_docx.py "3e Equations S3 05 Cours.docx" 3e equations s3-cours

Résultat :
    _contenus/3e/equations/s3-cours.html   (fragment, à référencer dans chapitre.json)
    cours/3e/img/equations/...             (images du document, publiées avec le site)

Nécessite pandoc (https://pandoc.org). Les formules Word deviennent du LaTeX
affiché par MathJax. Le script retire le cartouche NOM/Prénom/Classe, les
surlignages et les copies en double (documents « x2 », « x4 » prévus pour l'impression).
Relis toujours le fragment produit avant de publier.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def convertir(docx, niveau, chapitre, nom):
    dossier_img = os.path.join(RACINE, "cours", niveau, "img", chapitre)
    with tempfile.TemporaryDirectory() as tmp:
        html = subprocess.run(
            ["pandoc", docx, "-f", "docx", "-t", "html5", "--mathjax", "--wrap=none",
             f"--extract-media={tmp}"],
            check=True, capture_output=True, text=True,
        ).stdout
        # Copie des images avec un préfixe propre au bloc, chemins relatifs à la page chapitre.
        def remplacer(m):
            src = m.group(1)
            if not src.startswith(tmp):
                return m.group(0)
            nom_img = f"{nom}-{os.path.basename(src)}"
            os.makedirs(dossier_img, exist_ok=True)
            shutil.copy(src, os.path.join(dossier_img, nom_img))
            return f'src="img/{chapitre}/{nom_img}"'
        html = re.sub(r'src="([^"]+)"', remplacer, html)

    html = nettoyer(html)
    sortie = os.path.join(RACINE, "_contenus", niveau, chapitre, f"{nom}.html")
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    with open(sortie, "w", encoding="utf-8") as f:
        f.write(html.strip() + "\n")
    print("écrit", os.path.relpath(sortie, RACINE))


def nettoyer(html):
    # Cartouche NOM / Prénom / Classe
    html = re.sub(r"<table>(?:(?!</table>).)*NOM\s*:(?:(?!</table>).)*</table>", "", html, flags=re.S)
    # Surlignages Word
    html = re.sub(r'<span class="mark">(.*?)</span>', r"\1", html, flags=re.S)
    # Tailles fixes des images (le CSS les rend fluides)
    html = re.sub(r'\s(?:style="width:[^"]*"|width="[^"]*"|height="[^"]*")', "", html)
    # Titres vides et séparateurs pandoc
    html = re.sub(r"<h[1-6][^>]*>\s*</h[1-6]>", "", html)
    html = html.replace("<!-- -->", "")
    # Les niveaux de titre du document deviennent h4/h5 (h2/h3 sont pris par la page)
    html = re.sub(r"<(/?)h1", r"<\1h4", html)
    html = re.sub(r"<(/?)h2", r"<\1h5", html)
    # Copies multiples (documents « x2 », « x4 » prévus pour l'impression) : un paragraphe
    # strictement identique à un paragraphe déjà vu est retiré.
    vus, lignes = set(), []
    for ligne in html.strip().split("\n"):
        cle = re.sub(r' id="[^"]*"', "", ligne.strip())
        if cle.startswith(("<p", "<h4", "<h5")) and len(cle) > 20:
            if cle in vus:
                continue
            vus.add(cle)
        lignes.append(ligne)
    html = "\n".join(lignes)
    html = re.sub(r"<blockquote>\s*</blockquote>", "", html)
    html = re.sub(r"</blockquote>\s*<blockquote>", "", html)
    return html


if __name__ == "__main__":
    if len(sys.argv) != 5:
        print(__doc__)
        sys.exit(1)
    convertir(*sys.argv[1:])
