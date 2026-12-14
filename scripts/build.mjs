#!/usr/bin/env node
// Génère les pages du site à partir de _contenus/.
//
//   node scripts/build.mjs            -> génère avec l'heure actuelle (heure de Paris)
//   node scripts/build.mjs --date 2026-12-15T18:30   -> simule une autre date
//
// Ce qui est généré :
//   - js/menu-data.js             (menu de toutes les pages)
//   - index.html                  (accueil)
//   - niveaux/<niveau>.html       (une page par niveau)
//   - cours/<niveau>/<slug>.html  (chapitres décrits par _contenus/<niveau>/<slug>/chapitre.json)
//
// Règle de publication : une séance apparaît le jour de la séance, son corrigé
// seulement après l'heure de fin de la séance (champ "fin", 18:00 par défaut).
// Les fichiers de _contenus/ ne sont pas publiés (dossier ignoré par GitHub Pages).

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENUS = join(ROOT, "_contenus");
const NOM_SITE = "Maths-moi-ça";
const FIN_PAR_DEFAUT = "18:00";

// ---------- Date courante, en heure de Paris ----------

function maintenantParis() {
  const arg = process.argv.indexOf("--date");
  if (arg > -1) return process.argv[arg + 1].replace(" ", "T").slice(0, 16);
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date());
  return parts.replace(" ", "T"); // "2026-12-14T16:05"
}
const NOW = maintenantParis();
const estPasse = (date, heure = "00:00") => `${date}T${heure}` <= NOW;

// ---------- Outils ----------

const lire = (p) => readFileSync(p, "utf8");
const lireJson = (p) => JSON.parse(lire(p));
const ecrire = (p, contenu) => {
  mkdirSync(dirname(p), { recursive: true });
  const ancien = existsSync(p) ? lire(p) : null;
  if (ancien !== contenu) {
    writeFileSync(p, contenu);
    console.log("  écrit", p.replace(ROOT + "/", ""));
  }
};
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const dateFr = (iso) => {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
};

// Réglages d'affichage (police dys, taille…) appliqués avant le premier rendu.
// Le panneau qui les modifie est dans js/site-menu.js.
const SCRIPT_AFFICHAGE = `try{var r=JSON.parse(localStorage.getItem("mmc-affichage")||"{}"),c=document.documentElement.classList;if(r.police==="dys")c.add("a11y-dys");if(r.taille==="1"||r.taille==="2")c.add("a11y-taille-"+r.taille);if(r.espace==="large")c.add("a11y-espace");if(r.fond==="creme")c.add("a11y-creme")}catch(e){}`;

// Couleur de la page : celle du niveau, neutre pour une page hors niveau.
const teinte = (slug) => (slug ? (niveaux.some((n) => n.slug === slug) ? slug : "autre") : "accueil");

// Liens de l'application installable (manifeste, icône, couleur de la barre du téléphone).
const teteAppli = (racine) =>
  `<link rel="manifest" href="${racine}manifest.webmanifest">
  <link rel="apple-touch-icon" href="${racine}icones/icone-192.png">
  <meta name="theme-color" content="#2b3648">`;

function page({ titre, sousTitre, racine, contenu, scripts = [], description = "", niveau = "" }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${esc(titre)} – ${NOM_SITE}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${description ? `<meta name="description" content="${esc(description)}">` : ""}
  <link rel="stylesheet" href="${racine}css/style.css">
  ${teteAppli(racine)}
  <script>${SCRIPT_AFFICHAGE}</script>
</head>
<body data-niveau="${teinte(niveau)}">
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header>
  <p class="site-name"><a href="${racine}index.html">${NOM_SITE}</a></p>
  <h1>${esc(titre)}</h1>
  ${sousTitre ? `<p>${sousTitre}</p>` : ""}
</header>
<div id="site-menu" data-root="${racine}"></div>
<main id="contenu">
${contenu}
</main>
<footer>
  <p>© ${NOW.slice(0, 4)} – ${NOM_SITE} · <a href="${racine}parents.html">Espace parents</a></p>
</footer>
<script src="${racine}js/menu-data.js"></script>
<script src="${racine}js/site-menu.js"></script>
${scripts.map((s) => `<script src="${racine}${s}"></script>`).join("\n")}
</body>
</html>
`;
}

// ---------- Données ----------

const { niveaux, anneeScolaire } = lireJson(join(CONTENUS, "niveaux.json"));
// Tous les niveaux au même rang, dans l'ordre de la scolarité.
const ORDRE_NIVEAUX = ["6e", "5e", "4e", "3e", "2nde", "1ere-tc", "1ere", "terminale"];
const rangNiveau = (slug) => (ORDRE_NIVEAUX.includes(slug) ? ORDRE_NIVEAUX.indexOf(slug) : ORDRE_NIVEAUX.length);
niveaux.sort((a, b) => rangNiveau(a.slug) - rangNiveau(b.slug));

function chapitreGenere(niveau, slug) {
  const p = join(CONTENUS, niveau, slug.replace(/\.html$/, ""), "chapitre.json");
  return existsSync(p) ? p : null;
}

// ---------- Menu ----------

function genererMenu() {
  const menu = niveaux.map((n) => ({
    slug: n.slug,
    label: n.label,
    groupe: n.groupe,
    chapitres: n.chapitres.filter((c) => c.page).map((c) => [c.page, c.titre]),
  }));
  ecrire(
    join(ROOT, "js/menu-data.js"),
    `// Fichier généré par scripts/build.mjs à partir de _contenus/niveaux.json : ne pas modifier à la main.\nwindow.MMC_MENU = ${JSON.stringify(menu, null, 2)};\n`
  );
}

// ---------- Pages niveaux ----------

function genererNiveau(n) {
  const progression = n.chapitres.filter((c) => !c.fiche);
  const fiches = n.chapitres.filter((c) => c.fiche);
  const ligne = (c) => {
    const code = c.code ? `<span class="chap-code">${esc(c.code)}</span> ` : "";
    const badge = c.enCours ? ' <span class="badge">en cours</span>' : "";
    return c.page
      ? `<li>${code}<a href="../cours/${n.slug}/${c.page}">${esc(c.titre)}</a>${badge}</li>`
      : `<li class="a-venir">${code}${esc(c.titre)} <span class="badge badge-muted">pas encore en ligne</span>${badge}</li>`;
  };
  const flash = n.aFlash
    ? `<section class="bloc flash-lien"><h2>${n.slug === "1ere-tc" ? "Automatismes" : "Questions flash"}</h2>
  <p>Des séries de 10 questions corrigées automatiquement, tirées des chapitres déjà vus.</p>
  <p><a class="button-link" href="../automatismes/${n.slug}.html">Faire une série</a></p></section>`
    : "";
  const ex = Object.entries(EXAMENS).find(([, e]) => e.niveau === n.slug);
  const examen = ex
    ? `<section class="bloc flash-lien"><h2>${esc(ex[1].titre)}</h2>
  <p>Automatismes, exercices de type examen avec corrigé, et sujet blanc chronométré.</p>
  <p><a class="button-link" href="../preparation/${ex[0]}.html">Se préparer</a></p></section>`
    : "";
  const contenu = `${flash}
${examen}
<section class="bloc sommaire">
  <h2>${n.groupe === "mes-classes" ? `Chapitres ${anneeScolaire}` : "Chapitres"}</h2>
  <ol class="progression">
    ${progression.map(ligne).join("\n    ")}
  </ol>
  <p class="programme-ref">Référence : ${esc(n.programme)}.</p>
</section>
${fiches.length ? `
<section class="bloc sommaire">
  <h2>Fiches de révision</h2>
  <ul>
    ${fiches.map(ligne).join("\n    ")}
  </ul>
</section>` : ""}`;
  ecrire(
    join(ROOT, "niveaux", `${n.slug}.html`),
    page({ titre: `Mathématiques – ${n.label}`, sousTitre: "Choisis un chapitre", racine: "../", contenu, niveau: n.slug })
  );
}

// ---------- Accueil ----------

function genererAccueil(publies) {
  const derniers = publies
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6)
    .map((p) => `<li data-niveau="${teinte(p.slug)}"><a href="${p.href}"><span class="pastille" aria-hidden="true"></span>${esc(p.titre)} – ${esc(p.niveau)}<span class="muted"> · séance du ${dateFr(p.date)}</span></a></li>`)
    .join("\n      ");
  const contenu = `
<section class="intro-accueil">
  <p>Retrouve le cours, les exercices par parcours (vert, bleu, rouge), les coups de pouce et les corrigés de chaque séance.</p>
  <form class="recherche-form recherche-accueil" role="search" action="recherche.html" method="get">
    <label for="accueil-q" class="sr-only">Rechercher dans le site</label>
    <input id="accueil-q" name="q" type="search" placeholder="Rechercher une notion : fraction, Pythagore…">
    <button type="submit" class="btn">Rechercher</button>
  </form>
  <p><a class="button-link" href="bilan.html">Mon bilan : où j'en suis</a></p>
  <p id="revoir-bandeau" hidden></p>
</section>
<ul class="cartes-niveaux" aria-label="Niveaux">
  ${niveaux.map((n) => {
    const enCours = n.chapitres.find((c) => c.enCours && c.page);
    return `<li class="carte-niveau" data-niveau="${n.slug}">
    <a class="carte-niveau-lien" href="niveaux/${n.slug}.html"><span class="carte-niveau-nom">${esc(n.label)}</span><span class="carte-niveau-sous">${n.groupe === "mes-classes" ? "Tous les chapitres" : "Fiches de révision"}</span></a>
    ${enCours ? `<a class="carte-niveau-extra" href="cours/${n.slug}/${enCours.page}">En ce moment : ${esc(enCours.titre)}</a>` : ""}
    ${n.aFlash ? `<a class="carte-niveau-extra" href="automatismes/${n.slug}.html">${n.slug === "1ere-tc" ? "Automatismes" : "Questions flash"}</a>` : ""}
    ${Object.entries(EXAMENS).filter(([, e]) => e.niveau === n.slug).map(([f, e]) => `<a class="carte-niveau-extra" href="preparation/${f}.html">${esc(e.titre)}</a>`).join("")}
    ${n.groupe === "mes-classes" ? "" : n.chapitres.filter((c) => c.page && !c.page.startsWith("programme-")).slice(0, 3).map((c) => `<a class="carte-niveau-extra" href="cours/${n.slug}/${c.page}">${esc(c.titre)}</a>`).join("")}
  </li>`;
  }).join("\n  ")}
</ul>
${evaluations.some((e) => e.proche) ? `<section class="bloc evaluations-a-venir">
  <h2>Évaluations à venir</h2>
  <ul class="link-list">
    ${evaluations.filter((e) => e.proche).sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) => `<li data-niveau="${teinte(e.niveau)}"><a href="${e.href}"><span class="pastille" aria-hidden="true"></span>${esc(e.titre)} – ${esc(e.label)}<span class="muted"> · ${jourFr(e.date)}</span></a></li>`).join("\n    ")}
  </ul>
</section>` : ""}
<section class="bloc">
  <h2>Dernières séances en ligne</h2>
  <ul class="link-list">
      ${derniers || "<li>Aucune séance publiée pour l'instant.</li>"}
  </ul>
</section>`;
  ecrire(join(ROOT, "index.html"), page({ titre: "Les maths, séance après séance", racine: "", contenu, scripts: ["js/revoir.js"] }));
}

// ---------- Page « 1ère » : choix de la filière ----------

function genererPremiere() {
  const filieres = [
    ["1ere-tc", "Tronc commun", "Mathématiques de l'enseignement scientifique, pour tous les élèves de 1re générale."],
    ["1ere", "Spécialité mathématiques", "Pour les élèves qui ont choisi la spécialité mathématiques."],
  ].filter(([slug]) => niveaux.some((n) => n.slug === slug));
  const contenu = `
<section class="intro-accueil"><p>Choisis ta filière.</p></section>
<ul class="cartes-niveaux cartes-filieres" aria-label="Filières de 1re">
  ${filieres.map(([slug, nom, texte]) => `<li class="carte-niveau" data-niveau="${slug}">
    <a class="carte-niveau-lien" href="${slug}.html"><span class="carte-niveau-nom">${esc(nom)}</span><span class="carte-niveau-sous">Tous les chapitres</span></a>
    <p class="carte-niveau-texte">${esc(texte)}</p>
  </li>`).join("\n  ")}
</ul>`;
  ecrire(join(ROOT, "niveaux", "premiere.html"), page({ titre: "Mathématiques – 1ère", sousTitre: "Choisis ta filière", racine: "../", contenu }));
}

// ---------- Pages chapitres ----------

const TITRES_BLOCS = {
  flash: "Questions flash",
  cours: "Cours",
  exercices: "Exercices",
  "coups-de-pouce": "Coups de pouce",
  corrige: "Corrigé",
  document: "Document",
};

function blocFlash(questions, id) {
  return `<div class="flash" data-flash="${id}">
  <p class="consigne">Réponds dans ta tête ou sur ton brouillon, puis vérifie.</p>
  <ol>
    ${questions
      .map(
        (q, i) => `<li class="flash-q">
      <div class="flash-enonce">${q.q}</div>
      <button type="button" class="btn btn-small" aria-expanded="false" aria-controls="${id}-r${i}">Voir la réponse</button>
      <div class="flash-reponse" id="${id}-r${i}" hidden>${q.r}</div>
    </li>`
      )
      .join("\n    ")}
  </ol>
</div>`;
}

// MathJax 3 ne coupe pas une formule en fin de ligne : sur téléphone, une longue chaîne
// d'égalités déborde. On découpe donc \( A = B = C \) en \(A\) \(= B\) \(= C\), aux
// signes = (et ≈) qui ne sont dans aucune accolade ni aucun \left…\right.
function couperFormules(texte) {
  return texte.replace(/\\\(([\s\S]*?)\\\)/g, (tout, f) => {
    if (f.length < 30 || f.includes("\\begin")) return tout;
    const morceaux = [];
    let prof = 0, debut = 0;
    for (let i = 0; i < f.length; i++) {
      const c = f[i];
      if (c === "{") prof++;
      else if (c === "}") prof--;
      else if (f.startsWith("\\left", i)) prof++;
      else if (f.startsWith("\\right", i)) prof--;
      const egal = c === "=" ? 1 : f.startsWith("\\approx", i) ? 7 : f.startsWith("\\iff", i) ? 4 : 0;
      if (egal && prof === 0 && i > debut) {
        morceaux.push(f.slice(debut, i).trim());
        debut = i;
        i += egal - 1;
      }
    }
    morceaux.push(f.slice(debut).trim());
    return morceaux.filter(Boolean).map((m) => `\\(${m}\\)`).join(" ");
  });
}

// ---------- « L'essentiel » : une page à imprimer par chapitre ----------
// Reprend les définitions, propriétés et « À retenir » du cours déjà en ligne,
// les capacités du chapitre et quelques pièges tirés du QCM.

const MOTS_ESSENTIEL = /^(Définitions?|Propriétés?|Théorèmes?|Réciproque|À retenir|A retenir|Règles?|Formules?|Vocabulaire|Notation|Critères?|Préfixes)(?![A-Za-zÀ-ÿ])/i;

function extraireEssentiel(html) {
  const items = [];
  let titre = "";
  // Parcourt les titres h3/h4, les encadrés definition/propriete et les paragraphes « Définition. … ».
  const motif = /<h[34][^>]*>([\s\S]*?)<\/h[34]>|<div class="(definition|propriete|retenir)">([\s\S]*?)<\/div>|<p>\s*<strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/p>/g;
  for (const m of html.matchAll(motif)) {
    if (m[1] !== undefined) { titre = m[1].replace(/<[^>]+>/g, "").trim(); continue; }
    if (m[2]) { items.push({ type: m[2] === "retenir" ? "propriete" : m[2], titre, html: m[3].trim() }); titre = ""; continue; }
    const tete = m[4].replace(/<[^>]+>/g, "").trim();
    if (!MOTS_ESSENTIEL.test(tete)) continue;
    items.push({ type: /^d[ée]fini|^vocab|^notation/i.test(tete) ? "definition" : "propriete", titre, html: `<p><strong>${m[4]}</strong>${m[5]}</p>` });
    titre = "";
  }
  return items;
}

function piegesQcm(questions, max = 4) {
  const vus = new Set();
  const out = [];
  for (const q of questions) {
    const p = q.pieges?.[0]?.[1];
    // On garde les remarques générales, pas celles qui parlent des nombres ou des points de la question.
    if (!p || vus.has(p) || /\d|\b[A-Z]\b|\[|\\\(/.test(p)) continue;
    vus.add(p);
    out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

function genererEssentiel({ niveau, slug, titre, label, capacites, items, pieges }) {
  if (items.length < 2) return false;
  const contenu = `<section class="bloc essentiel">
  <p class="liens-chapitre no-print"><a class="button-link" href="${slug}.html">Retour au chapitre</a> <button type="button" class="button-link bouton-imprimer" onclick="window.print()">Imprimer</button></p>
  ${capacites.length ? `<div class="essentiel-capacites"><h2>Je dois savoir</h2><ul>${capacites.map((c) => `<li>${couperFormules(c)}</li>`).join("")}</ul></div>` : ""}
  <div class="essentiel-grille">
    ${items.map((it) => `<div class="${esc(it.type)}">${it.titre ? `<p class="bloc-titre"><strong>${esc(it.titre)}</strong></p>` : ""}${couperFormules(it.html)}</div>`).join("\n    ")}
  </div>
  ${pieges.length ? `<div class="essentiel-pieges"><h2>Pièges à éviter</h2><ul>${pieges.map((p) => `<li>${couperFormules(p)}</li>`).join("")}</ul></div>` : ""}
</section>`;
  ecrire(join(ROOT, "cours", niveau, `${slug}-essentiel.html`), page({
    titre: `L'essentiel : ${titre}`, sousTitre: `${esc(label)} · À coller dans le cahier ou à relire avant l'évaluation`,
    racine: "../../", contenu, niveau, scripts: ["js/mathjax.js"],
    description: `${titre} : l'essentiel du cours en une page (${label})`,
  }));
  return true;
}

// ---------- Page parents ----------
// Pour chaque classe suivie : le chapitre en cours, les dernières séances, ce qu'il faut savoir
// faire, la prochaine évaluation, et des conseils pour aider à la maison.
const infosChapitres = [];
const CONSEILS_PARENTS = {
  "6e": ["Demandez-lui d'expliquer avec ses mots la dernière leçon : expliquer, c'est déjà réviser.", "Faites ensemble une série de questions flash (5 minutes) : le calcul mental se travaille un peu chaque jour.", "Vérifiez que le matériel de géométrie est complet : règle, équerre, compas, rapporteur, crayon bien taillé."],
  "5e": ["Demandez-lui d'expliquer la dernière leçon, puis de refaire un exercice du cahier sans regarder la correction.", "Les questions flash (5 minutes) entretiennent le calcul mental et les automatismes.", "Avant une évaluation, la page « Prépare ton évaluation » propose un plan jour par jour."],
  "3e": ["Le brevet comporte une partie d'automatismes sans calculatrice : les questions flash et la page « Préparer le brevet » sont faites pour ça.", "Aidez-le à planifier : un peu de maths plusieurs fois par semaine vaut mieux qu'une longue séance la veille.", "Encouragez-le à rédiger : au brevet, la démarche compte autant que le résultat."],
  "1ere-tc": ["L'épreuve anticipée de mathématiques a lieu en juin de la 1re, en 2 heures, sans calculatrice.", "Les automatismes (pourcentages, proportions, calcul) se travaillent un peu chaque semaine sur la page « Automatismes ».", "La page « Préparer l'épreuve anticipée » propose un sujet blanc chronométré."],
};
function genererParents() {
  const auj = NOW.slice(0, 10);
  const classes = niveaux.filter((n) => n.groupe === "mes-classes").map((n) => {
    const chs = infosChapitres.filter((c) => c.niveau === n.slug);
    const enCours = n.chapitres.find((c) => c.enCours && c.page);
    const ch = (enCours && chs.find((c) => c.href.endsWith(`/${enCours.page}`))) ||
      chs.slice().sort((a, b) => (a.seances.at(-1).date < b.seances.at(-1).date ? 1 : -1))[0];
    const evals = evaluations.filter((e) => e.niveau === n.slug && e.date >= auj).sort((a, b) => (a.date < b.date ? -1 : 1));
    return `<section class="bloc parents-classe" data-niveau="${n.slug}" id="parents-${n.slug}">
  <h2>${esc(n.label)}</h2>
  ${ch ? `<h3>En ce moment : <a href="${ch.href}">${esc(ch.titre)}</a></h3>
  <ul>${ch.seances.slice(-3).reverse().map((s) => `<li>Séance du ${dateFr(s.date)} : ${esc(s.titre)}</li>`).join("")}</ul>
  ${ch.jeSais.length ? `<p><strong>Ce que votre enfant doit savoir faire à la fin du chapitre :</strong></p><ul>${ch.jeSais.map((j) => `<li>${couperFormules(esc(j))}</li>`).join("")}</ul>` : ""}` : "<p>Les séances seront en ligne au fil de l'année.</p>"}
  ${evals.length ? `<p class="parents-eval"><strong>Prochaine évaluation :</strong> ${esc(evals[0].titre)}, le ${jourFr(evals[0].date)}. <a href="${evals[0].href}">Le plan de révision</a></p>` : ""}
  ${CONSEILS_PARENTS[n.slug] ? `<p><strong>Pour l'aider à la maison :</strong></p><ul>${CONSEILS_PARENTS[n.slug].map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
  <p><a class="button-link" href="niveaux/${n.slug}.html">Tous les chapitres de ${esc(n.label)}</a></p>
</section>`;
  });
  const contenu = `<section class="bloc parents-intro">
  <h2>Suivre ce qui se fait en classe</h2>
  <p>Chaque séance est mise en ligne le jour même : le cours, les exercices, les coups de pouce, puis le corrigé une fois la séance terminée. Votre enfant peut ainsi rattraper une absence, relire une notion ou s'entraîner.</p>
  <ul>
    <li><strong>Vert, bleu, rouge</strong> : trois niveaux d'exercices. Vert pour s'entraîner, bleu pour approfondir, rouge pour relever un défi. Chacun avance à son rythme.</li>
    <li><strong>Coups de pouce</strong> : des indices à ouvrir seulement en cas de blocage, pour chercher d'abord seul.</li>
    <li><strong>Mon bilan</strong> : les résultats aux QCM et aux exercices restent sur l'appareil utilisé. Aucun compte, aucune donnée envoyée sur internet.</li>
    <li><strong>L'essentiel</strong> : une page par chapitre, à relire ou à imprimer avant une évaluation.</li>
  </ul>
  <p>Aller directement à : ${niveaux.filter((n) => n.groupe === "mes-classes").map((n) => `<a href="#parents-${n.slug}">${esc(n.label)}</a>`).join(" · ")}</p>
</section>
${classes.join("\n")}`;
  ecrire(join(ROOT, "parents.html"), page({ titre: "Espace parents", sousTitre: "Ce que fait la classe, et comment aider à la maison", racine: "", contenu, scripts: ["js/mathjax.js"], description: "Suivre les mathématiques de votre enfant : séances, évaluations, conseils" }));
}

// ---------- « Prépare ton évaluation » ----------
// "evaluation": "AAAA-MM-JJ" dans chapitre.json (ou un dossier « Évaluation (jj/mm/aa) » sur le Drive).
// La page existe jusqu'au jour de l'évaluation inclus ; l'accueil l'annonce 3 semaines avant.

const evaluations = [];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
function decalerJour(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const jourFr = (iso) => `${JOURS[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${dateFr(iso)}`;

function genererEvaluation({ niveau, slug, ch, label, seances, aEssentiel, aQcm, gens }) {
  const date = ch.evaluation;
  const auj = NOW.slice(0, 10);
  const nom = `${slug}-evaluation.html`;
  if (!date || date < auj) return "";
  evaluations.push({ niveau, label, titre: ch.titre, date, href: `cours/${niveau}/${nom}`, proche: decalerJour(date, -21) <= auj });
  const etapes = [
    [-7, "Relire l'essentiel du cours et repérer ce qui n'est pas clair.", aEssentiel ? `${slug}-essentiel.html` : `${slug}.html`, "L'essentiel"],
    [-5, "Faire le QCM du chapitre, puis relire les explications des questions ratées.", aQcm ? `${slug}.html#qcm` : "", "Le QCM"],
    [-3, "Refaire des exercices : vert pour vérifier, bleu et rouge pour s'entraîner comme le jour J.", gens.length ? `${slug}.html#entrainement` : `${slug}.html`, "Les exercices"],
    [-2, "Refaire sans regarder un exercice de chaque séance, puis comparer avec le corrigé.", `${slug}.html`, "Les séances"],
    [-1, "Faire « À revoir aujourd'hui » et relire la liste « Je dois savoir ».", "../../bilan.html#revoir", "À revoir"],
  ].filter(([, , lien]) => lien)
    // Évaluation proche : les étapes déjà passées sont à faire aujourd'hui.
    .map(([d, ...reste]) => [decalerJour(date, d) < auj ? auj : decalerJour(date, d), d, ...reste]);
  const contenu = `<section class="bloc evaluation-tete">
  <h2>Évaluation le ${jourFr(date)}</h2>
  <p class="evaluation-compte" data-date="${date}"></p>
  <p class="liens-chapitre">${[
    aEssentiel ? `<a class="button-link" href="${slug}-essentiel.html">L'essentiel du chapitre</a>` : "",
    aQcm ? `<a class="button-link" href="${slug}.html#qcm">Faire le QCM</a>` : "",
    gens.length ? `<a class="button-link" href="${slug}.html#entrainement">S'entraîner</a>` : "",
    `<a class="button-link" href="${slug}.html">Revoir les séances</a>`,
  ].filter(Boolean).join(" ")}</p>
</section>
${ch.jeSais?.length ? `<section class="bloc evaluation-capacites" data-cle="${esc(`mmc-eval-${niveau}-${slug}`)}">
  <h2>Je fais le point</h2>
  <p class="consigne">Pour chaque ligne, sois honnête : c'est pour toi. Tes réponses restent dans ce navigateur.</p>
  <ul class="evaluation-liste">
    ${ch.jeSais.map((j, i) => `<li data-i="${i}"><span class="evaluation-capacite">${couperFormules(esc(j))}</span>
      <span class="evaluation-choix" role="group" aria-label="Où j'en suis"><button type="button" class="btn-secondaire" data-v="oui" aria-pressed="false">Je sais</button><button type="button" class="btn-secondaire" data-v="bof" aria-pressed="false">À revoir</button></span></li>`).join("\n    ")}
  </ul>
  <p class="evaluation-resume" aria-live="polite"></p>
</section>` : ""}
${etapes.length ? `<section class="bloc evaluation-plan">
  <h2>Mon plan de révision</h2>
  <ol>
    ${etapes.map(([jour, d, texte, lien, nomLien]) => `<li><strong>${jour === auj ? "Aujourd'hui" : d === -1 ? "La veille" : `J−${-d}`}, ${jourFr(jour)} :</strong> ${esc(texte)} <a href="${lien}">${esc(nomLien)}</a></li>`).join("\n    ")}
  </ol>
</section>` : ""}
${seances.length ? `<section class="bloc"><h2>Ce qui a été vu en classe</h2><ul class="link-list">${seances.map((s) => `<li><a href="${slug}.html#seance-${s.numero}">Séance ${s.numero} – ${esc(s.titre)} <span class="muted">· ${dateFr(s.date)}</span></a></li>`).join("")}</ul></section>` : ""}`;
  ecrire(join(ROOT, "cours", niveau, nom), page({
    titre: `Prépare ton évaluation : ${ch.titre}`, sousTitre: `${esc(label)} · évaluation le ${jourFr(date)}`,
    racine: "../../", contenu, niveau, scripts: ["js/mathjax.js", "js/evaluation.js"],
    description: `Préparer l'évaluation « ${ch.titre} » (${label})`,
  }));
  return nom;
}

function genererChapitre(niveau, infoNiveau, cheminJson, publies) {
  const dossier = dirname(cheminJson);
  const ch = lireJson(cheminJson);
  const slug = ch.slug;
  // Une séance apparaît le jour J, à condition d'avoir au moins un document.
  const seances = ch.seances.filter((s) => estPasse(s.date) && s.blocs.length);
  const prochaine = ch.seances.find((s) => !estPasse(s.date));

  const sections = seances
    .slice()
    .reverse() // la séance la plus récente en premier
    .map((s, idx) => {
      const fin = s.fin || FIN_PAR_DEFAUT;
      const corrigeDispo = estPasse(s.date, fin);
      const blocs = s.blocs
        .map((b, j) => {
          const id = `s${s.numero}-b${j}`;
          const titre = b.titre || TITRES_BLOCS[b.type];
          if (b.type === "corrige" && !corrigeDispo) {
            return `<section class="sous-bloc corrige-attente"><h3>${esc(titre)}</h3><p>Le corrigé sera en ligne après la séance du ${dateFr(s.date)}.</p></section>`;
          }
          let corps;
          if (b.type === "flash") corps = blocFlash(lireJson(join(dossier, b.fichier)), id);
          else if (b.type === "document")
            corps = `<p><a class="button-link" href="${esc(b.lien)}">${esc(b.libelle || "Télécharger")}</a></p>`;
          else {
            corps = lire(join(dossier, b.fichier));
            for (const img of corps.match(/<img\b[^>]*>/g) || []) {
              if (!/\balt="[^"]+"/.test(img)) console.warn(`  ⚠ image sans texte alternatif (alt) dans ${niveau}/${slug}/${b.fichier} : ${img}`);
            }
          }
          const replie = b.type === "corrige" || b.type === "coups-de-pouce";
          const intro = b.type === "coups-de-pouce"
            ? `<p class="consigne">Cherche d'abord seul(e). Ouvre la carte de ton exercice seulement si tu bloques.</p>`
            : "";
          return replie
            ? `<section class="sous-bloc ${b.type}"><h3>${esc(titre)}</h3>${intro}<details><summary>Afficher ${b.type === "corrige" ? "le corrigé" : "les coups de pouce"}</summary><div class="contenu-doc">${corps}</div></details></section>`
            : `<section class="sous-bloc ${b.type}"><h3>${esc(titre)}</h3><div class="contenu-doc">${corps}</div></section>`;
        })
        .join("\n");
      return `<section class="bloc seance" id="seance-${s.numero}">
  <h2>Séance ${s.numero} – ${esc(s.titre)} <span class="date">${dateFr(s.date)}</span></h2>
  ${blocs}
</section>`;
    })
    .join("\n");

  const jeSais = ch.jeSais?.length
    ? `<section class="bloc je-sais"><h2>Ce que je dois savoir faire</h2><ul>${ch.jeSais.map((j) => `<li>${esc(j)}</li>`).join("")}</ul>
  ${ch.boRef ? `<p class="programme-ref">Programme : ${esc(ch.boRef)}</p>` : ""}</section>`
    : "";

  const sommaire = seances.length > 1
    ? `<section class="bloc sommaire-seances" aria-label="Séances du chapitre"><h2>Séances</h2><ul>${seances
        .map((s) => `<li><a href="#seance-${s.numero}">Séance ${s.numero} – ${esc(s.titre)}</a></li>`)
        .join("")}</ul></section>`
    : "";

  const aVenir = prochaine
    ? `<p class="bloc a-venir-seance">Prochaine séance le ${dateFr(prochaine.date)} : ${esc(prochaine.titre)}.</p>`
    : "";

  // Exercices autocorrigés : seulement une fois le chapitre commencé.
  const gens = seances.length ? ch.entrainement || [] : [];
  if (gens.length) entrainements.push({ niveau, gens });
  const entrainement = gens.length
    ? `<section class="bloc entrainement" id="entrainement">
  <h2>S'entraîner : exercices autocorrigés</h2>
  <p class="consigne">Choisis ton parcours : vert pour t'entraîner, bleu pour approfondir, rouge pour relever le défi. Une nouvelle question est créée à chaque fois. Le coup de pouce se débloque après un premier essai.</p>
  <div class="auto" data-generateurs="${esc(gens.join(","))}"><noscript>Les exercices autocorrigés ont besoin de JavaScript.</noscript></div>
</section>`
    : "";
  const lienEntrainement = gens.length
    ? `<a class="button-link" href="#entrainement">S'entraîner sur ce chapitre</a>`
    : "";

  // QCM : questions de _contenus/<niveau>/<chapitre>/qcm.json. Une question peut porter
  // "seance": n pour n'apparaître qu'une fois la séance n en ligne.
  const cheminQcm = join(dossier, "qcm.json");
  const numerosPublies = new Set(seances.map((s) => s.numero));
  const questionsQcm = seances.length && existsSync(cheminQcm)
    ? lireJson(cheminQcm).filter((q) => !q.seance || numerosPublies.has(q.seance))
    : [];
  const aQcm = questionsQcm.length >= 3;
  const qcm = aQcm ? sectionQcm(`${niveau}-${slug}`, questionsQcm) : "";
  const listeFigures = seances.length ? FIGURES_CHAPITRES[`${niveau}/${slug}`] || [] : [];
  const figures = listeFigures.length ? sectionFigures(listeFigures) : "";
  if (aQcm || gens.length)
    suivi.push({ niveau, titre: ch.titre, href: `cours/${niveau}/${slug}.html`, qcm: aQcm ? `${niveau}-${slug}` : null, gens });
  const itemsEssentiel = seances.flatMap((s) => s.blocs.filter((b) => b.type === "cours" && b.fichier?.endsWith(".html"))
    .map((b) => lire(join(dossier, b.fichier)))).flatMap(extraireEssentiel);
  const aEssentiel = genererEssentiel({ niveau, slug, titre: ch.titre, label: infoNiveau.label, capacites: ch.jeSais || [], items: itemsEssentiel, pieges: piegesQcm(questionsQcm) });
  const pageEval = genererEvaluation({ niveau, slug, ch, label: infoNiveau.label, seances, aEssentiel, aQcm, gens });
  const bandeauEval = pageEval
    ? `<p class="bloc evaluation-bandeau"><strong>Évaluation le ${jourFr(ch.evaluation)}.</strong> <a class="button-link" href="${pageEval}">Prépare ton évaluation</a></p>`
    : "";
  const liens = [
    aEssentiel ? `<a class="button-link" href="${slug}-essentiel.html">L'essentiel du chapitre</a>` : "",
    figures ? `<a class="button-link" href="#figures">Manipuler la figure</a>` : "",
    lienEntrainement,
    aQcm ? `<a class="button-link" href="#qcm">Faire le QCM</a>` : "",
    seances.length ? `<button type="button" class="button-link bouton-imprimer" onclick="window.print()">Imprimer le chapitre</button>` : "",
  ].filter(Boolean);
  const blocLiens = liens.length ? `<p class="liens-chapitre">${liens.join(" ")}</p>` : "";

  const contenu = `${bandeauEval}
${jeSais.replace("</section>", `${blocLiens}</section>`)}
${sommaire}
${sections || `<section class="bloc"><p>Le chapitre commence le ${dateFr(ch.seances[0].date)}. Les documents seront en ligne au fil des séances.</p></section>`}
${figures}
${entrainement}
${qcm}
${aVenir}`;

  ecrire(
    join(ROOT, "cours", niveau, `${slug}.html`),
    page({
      titre: ch.titre,
      sousTitre: `${esc(infoNiveau.label)}${ch.code ? ` · Chapitre ${esc(ch.code)}` : ""}`,
      racine: "../../",
      contenu,
      niveau,
      scripts: ["js/mathjax.js", "js/chapitre.js", ...(gens.length ? ["js/exercices.js"] : []), ...(aQcm ? ["js/qcm.js"] : []), ...(figures ? ["js/figures.js"] : [])],
      description: `${ch.titre} – cours, exercices et corrigés (${infoNiveau.label})`,
    })
  );

  if (seances.length) {
    infosChapitres.push({ niveau, slug, titre: ch.titre, href: `cours/${niveau}/${slug}.html`, jeSais: ch.jeSais || [], seances: seances.map((s) => ({ numero: s.numero, titre: s.titre, date: s.date })) });
    publies.push({
      titre: ch.titre,
      niveau: infoNiveau.label,
      date: seances[seances.length - 1].date,
      href: `cours/${niveau}/${slug}.html`,
      slug: niveau,
    });
  }
}

// Bloc QCM (moteur js/qcm.js), commun aux chapitres générés et aux anciennes fiches.
function sectionQcm(id, questions) {
  return `<section class="bloc quiz-bloc" id="qcm">
  <h2>Tester ma compréhension : QCM</h2>
  <p class="consigne">Une seule bonne réponse par question. Si tu te trompes, lis l'explication et fais un second essai.</p>
  <div class="quiz" data-qcm="${esc(id)}"><script type="application/json" class="quiz-data">${JSON.stringify(
    questions.map(({ q, bonne, pieges, explication }) => ({
      q: couperFormules(q),
      bonne: couperFormules(bonne),
      pieges: pieges.map(([t, pourquoi]) => [couperFormules(t), couperFormules(pourquoi)]),
      explication: couperFormules(explication),
    }))
  ).replace(/</g, "\\u003c")}</script><noscript>Le QCM a besoin de JavaScript.</noscript></div>
</section>`;
}

// ---------- Figures à manipuler ----------
// _contenus/figures.json : "<niveau>/<page>": ["pythagore", …] (figures de js/figures.js).
const CHEMIN_FIGURES = join(CONTENUS, "figures.json");
const FIGURES_CHAPITRES = existsSync(CHEMIN_FIGURES) ? lireJson(CHEMIN_FIGURES) : {};
function sectionFigures(liste) {
  return `<section class="bloc figures" id="figures">
  <h2>Manipuler la figure</h2>
  ${liste.map((f) => `<div class="figure-interactive" data-figure="${esc(f)}"></div>`).join("\n  ")}
  <noscript>Les figures à manipuler ont besoin de JavaScript.</noscript>
</section>`;
}
function injecterFiguresFiches() {
  for (const [cle, liste] of Object.entries(FIGURES_CHAPITRES)) {
    if (cle.startsWith("_")) continue;
    const chemin = join(ROOT, "cours", `${cle}.html`);
    if (!existsSync(chemin)) { console.warn(`  ! figures.json : la page cours/${cle}.html n'existe pas`); continue; }
    if (existsSync(join(CONTENUS, cle, "chapitre.json")) || ficheGeneree(...cle.split("/"))) continue; // page générée : figures déjà placées
    let html = lire(chemin);
    const bloc = `<!-- figures:debut (généré depuis _contenus/figures.json, ne pas modifier ici) -->\n${sectionFigures(liste)}\n<!-- figures:fin -->`;
    const marque = /<!-- figures:debut[\s\S]*?<!-- figures:fin -->/;
    if (marque.test(html)) html = html.replace(marque, () => bloc);
    else if (html.includes("<!-- qcm-fiche:debut")) html = html.replace("<!-- qcm-fiche:debut", () => `${bloc}\n\n<!-- qcm-fiche:debut`);
    else html = html.replace("</main>", () => `${bloc}\n</main>`);
    if (!html.includes("js/figures.js")) html = html.replace(/(<script src="\.\.\/\.\.\/js\/site-menu\.js"><\/script>)/, `<script src="../../js/figures.js"></script>\n$1`);
    ecrire(chemin, html);
  }
}

// ---------- Fiches de révision des autres niveaux ----------
// _contenus/fiches/<niveau>/<page>.json décrit une fiche complète (objectifs, cours,
// erreurs fréquentes, exercices corrigés par parcours, générateurs). La page
// cours/<niveau>/<page>.html est alors entièrement générée, avec son QCM
// (_contenus/fiches-qcm) et ses figures (_contenus/figures.json).
const TITRES_COURS = { definition: "", propriete: "", methode: "Méthode", exemple: "", remarque: "Attention" };
const PARCOURS = { vert: "Vert · je m'entraîne", bleu: "Bleu · j'approfondis", rouge: "Rouge · je relève le défi" };
const ficheGeneree = (niv, page) => existsSync(join(CONTENUS, "fiches", niv, `${page}.json`));
function genererFiches() {
  const base = join(CONTENUS, "fiches");
  if (!existsSync(base)) return;
  for (const niv of readdirSync(base)) {
    const n = niveaux.find((x) => x.slug === niv);
    for (const f of readdirSync(join(base, niv)).filter((x) => x.endsWith(".json"))) {
      const pg = f.slice(0, -5), fi = lireJson(join(base, niv, f));
      const chapitre = n?.chapitres.find((c) => c.page === `${pg}.html`);
      const titre = fi.titre || chapitre?.titre || pg;
      const cheminQcm = join(CONTENUS, "fiches-qcm", niv, f);
      const questions = existsSync(cheminQcm) ? lireJson(cheminQcm) : [];
      const listeFig = FIGURES_CHAPITRES[`${niv}/${pg}`] || [];
      const gens = fi.entrainement || [];
      if (questions.length || gens.length)
        suivi.push({ niveau: niv, titre, href: `cours/${niv}/${pg}.html`, qcm: questions.length ? `fiche-${niv}-${pg}` : null, gens });
      const cours = fi.cours.map((b) => {
        const t = b.titre ?? TITRES_COURS[b.type] ?? "";
        return `<div class="${esc(b.type)}">${t ? `<p class="bloc-titre"><strong>${esc(t)}</strong></p>` : ""}${couperFormules(b.html)}</div>`;
      }).join("\n  ");
      const exos = fi.exercices.map((e, i) => `<li class="exo exo-${e.parcours}">
      <p class="exo-tete"><span class="exo-parcours">${PARCOURS[e.parcours]}</span></p>
      ${couperFormules(e.enonce)}
      <details class="solution"><summary>Voir le corrigé</summary><div class="auto-correction">${couperFormules(e.corrige)}</div></details>
    </li>`).join("\n    ");
      const aEssentiel = genererEssentiel({
        niveau: niv, slug: pg, titre, label: n?.label || niv, capacites: fi.objectifs,
        items: fi.cours.filter((b) => ["definition", "propriete"].includes(b.type)).map((b) => ({ type: b.type, titre: b.titre || "", html: b.html })),
        pieges: (fi.erreurs || []).slice(0, 4),
      });
      const liens = [
        aEssentiel ? `<a class="button-link" href="${pg}-essentiel.html">L'essentiel du chapitre</a>` : "",
        listeFig.length ? `<a class="button-link" href="#figures">Manipuler la figure</a>` : "",
        `<a class="button-link" href="#exercices">Exercices corrigés</a>`,
        gens.length ? `<a class="button-link" href="#entrainement">S'entraîner</a>` : "",
        questions.length ? `<a class="button-link" href="#qcm">Faire le QCM</a>` : "",
        `<button type="button" class="button-link bouton-imprimer" onclick="window.print()">Imprimer la fiche</button>`,
      ].filter(Boolean).join(" ");
      const contenu = `<section class="bloc je-sais"><h2>Ce que je dois savoir faire</h2><ul>${fi.objectifs.map((o) => `<li>${couperFormules(o)}</li>`).join("")}</ul>
  <p class="programme-ref">Programme : ${esc(fi.programme || n?.programme || "")}</p>
  <p class="liens-chapitre">${liens}</p></section>
<section class="bloc cours" id="cours">
  <h2>Cours</h2>
  ${cours}
</section>
${fi.erreurs?.length ? `<section class="bloc erreurs"><h2>Erreurs fréquentes</h2><ul>${fi.erreurs.map((x) => `<li>${couperFormules(x)}</li>`).join("")}</ul></section>` : ""}
${listeFig.length ? sectionFigures(listeFig) : ""}
<section class="bloc exercices" id="exercices">
  <h2>Exercices corrigés</h2>
  <p class="consigne">Cherche d'abord sur ta feuille, puis vérifie avec le corrigé.</p>
  <ol class="exos-fiche">
    ${exos}
  </ol>
</section>
${gens.length ? `<section class="bloc entrainement" id="entrainement">
  <h2>S'entraîner : exercices autocorrigés</h2>
  <p class="consigne">Choisis ton parcours : vert pour t'entraîner, bleu pour approfondir, rouge pour relever le défi. Une nouvelle question est créée à chaque fois.</p>
  <div class="auto" data-generateurs="${esc(gens.join(","))}"><noscript>Les exercices autocorrigés ont besoin de JavaScript.</noscript></div>
</section>` : ""}
${questions.length ? sectionQcm(`fiche-${niv}-${pg}`, questions) : ""}`;
      ecrire(join(ROOT, "cours", niv, `${pg}.html`), page({
        titre, sousTitre: `${esc(n?.label || niv)} · Fiche de révision`, racine: "../../", contenu, niveau: niv,
        scripts: ["js/mathjax.js", ...(gens.length ? ["js/exercices.js"] : []), ...(questions.length ? ["js/qcm.js"] : []), ...(listeFig.length ? ["js/figures.js"] : [])],
        description: `${titre} – fiche de révision, exercices corrigés et QCM (${n?.label || niv})`,
      }));
    }
  }
}

// ---------- QCM des anciennes fiches ----------
// _contenus/fiches-qcm/<niveau>/<page>.json remplace le QCM de cours/<niveau>/<page>.html
// (pages écrites à la main). Le bloc est encadré de commentaires pour être remplacé
// à chaque génération sans toucher au reste de la page.
function injecterQcmFiches() {
  const base = join(CONTENUS, "fiches-qcm");
  if (!existsSync(base)) return;
  for (const niv of readdirSync(base)) {
    for (const f of readdirSync(join(base, niv))) {
      if (!f.endsWith(".json")) continue;
      const page = f.slice(0, -5);
      if (ficheGeneree(niv, page)) continue; // QCM déjà placé par genererFiches
      const chemin = join(ROOT, "cours", niv, `${page}.html`);
      if (!existsSync(chemin)) { console.warn(`  ! fiches-qcm/${niv}/${f} : la page cours/${niv}/${page}.html n'existe pas`); continue; }
      let html = readFileSync(chemin, "utf8");
      const bloc = `<!-- qcm-fiche:debut (généré depuis _contenus/fiches-qcm, ne pas modifier ici) -->\n${sectionQcm(`fiche-${niv}-${page}`, lireJson(join(base, niv, f)))}\n<!-- qcm-fiche:fin -->`;
      const marque = /<!-- qcm-fiche:debut[\s\S]*?<!-- qcm-fiche:fin -->/;
      const ancien = /<section class="bloc qcm">[\s\S]*?<\/section>/;
      if (marque.test(html)) html = html.replace(marque, () => bloc);
      else if (ancien.test(html)) html = html.replace(ancien, () => bloc);
      else { console.warn(`  ! cours/${niv}/${page}.html : aucun bloc QCM à remplacer`); continue; }
      if (!html.includes("js/qcm.js")) html = html.replace(/(<script src="\.\.\/\.\.\/js\/site-menu\.js"><\/script>)/, `<script src="../../js/qcm.js"></script>\n$1`);
      ecrire(chemin, html);
      const titre = niveaux.find((n) => n.slug === niv)?.chapitres.find((c) => c.page === `${page}.html`)?.titre || page;
      suivi.push({ niveau: niv, titre, href: `cours/${niv}/${page}.html`, qcm: `fiche-${niv}-${page}`, gens: [] });
    }
  }
}

// ---------- Préparation aux examens ----------
// _contenus/examens.json : brevet (3e) et épreuve anticipée (1re tronc commun).
// Une page par examen : l'épreuve en bref, série d'automatismes, exercices par thème
// avec corrigé, et sujet blanc chronométré (js/examen.js).
const CHEMIN_EXAMENS = join(CONTENUS, "examens.json");
const EXAMENS = existsSync(CHEMIN_EXAMENS) ? lireJson(CHEMIN_EXAMENS) : {};
function genererExamens() {
  for (const [nomFichier, ex] of Object.entries(EXAMENS)) {
    const exos = ex.partie2.exercices.map((e) => `<article class="examen-exo">
    <h3>${esc(e.titre)} <span class="muted">(${e.points} points)</span></h3>
    ${couperFormules(e.contexte)}
    <ol class="examen-questions">
      ${e.questions.map((q) => `<li>${couperFormules(q.q)}<details class="solution"><summary>Voir le corrigé</summary><div class="auto-correction">${couperFormules(q.corrige)}</div></details></li>`).join("\n      ")}
    </ol>
  </article>`).join("\n  ");
    const contenu = `
<section class="bloc">
  <h2>L'épreuve en bref</h2>
  <p>${esc(ex.description)}</p>
  <p class="programme-ref">Source : ${esc(ex.source)}.</p>
  <p class="liens-chapitre"><a class="button-link" href="#automatismes">Automatismes</a> <a class="button-link" href="#exercices-themes">Exercices par thème</a> <a class="button-link" href="#sujet-blanc">Sujet blanc</a></p>
</section>
<section class="bloc" id="automatismes">
  <h2>S'entraîner aux automatismes (partie 1)</h2>
  <div class="serie-flash" data-generateurs="${esc(ex.partie1.gens.join(","))}" data-nombre="${ex.partie1.n}"></div>
</section>
<section class="bloc" id="exercices-themes">
  <h2>Exercices de type examen (partie 2)</h2>
  <p class="consigne">Cherche chaque exercice sur une feuille${ex.partie2.calculatrice ? ", avec ta calculatrice" : ", sans calculatrice"}, en justifiant. Ouvre le corrigé seulement après.</p>
  ${exos}
</section>
<section class="bloc" id="sujet-blanc">
  <h2>Sujet blanc chronométré</h2>
  <div id="examen" aria-live="polite"><p>Le sujet blanc a besoin de JavaScript.</p></div>
  <script type="application/json" id="examen-data">${JSON.stringify({
    cle: ex.cle, intro: ex.intro, partie1: ex.partie1,
    partie2: { ...ex.partie2, exercices: ex.partie2.exercices.map((e) => ({ ...e, contexte: couperFormules(e.contexte), questions: e.questions.map((q) => ({ ...q, q: couperFormules(q.q), corrige: couperFormules(q.corrige) })) })) },
  }).replace(/</g, "\\u003c")}</script>
</section>`;
    ecrire(join(ROOT, "preparation", `${nomFichier}.html`), page({
      titre: ex.titre, sousTitre: ex.sousTitre, racine: "../", contenu, niveau: ex.niveau,
      scripts: ["js/mathjax.js", "js/exercices.js", "js/examen.js"],
      description: `${ex.titre} : automatismes, exercices corrigés et sujet blanc`,
    }));
  }
}

// ---------- Mon bilan ----------
// Page qui lit les résultats gardés dans le navigateur de l'élève (QCM, exercices,
// questions flash) et les présente chapitre par chapitre. Rien n'est envoyé ailleurs.
function genererBilan() {
  const ordre = (x) => {
    const i = niveaux.findIndex((n) => n.slug === x.niveau);
    const j = niveaux[i]?.chapitres.findIndex((c) => `cours/${x.niveau}/${c.page}` === x.href) ?? 0;
    return i * 1000 + j;
  };
  const donnees = {
    niveaux: niveaux.map((n) => ({ slug: n.slug, label: n.label, teinte: teinte(n.slug) })),
    chapitres: suivi.slice().sort((a, b) => ordre(a) - ordre(b)),
  };
  const contenu = `
<section class="bloc" id="bilan-intro">
  <h2>Où j'en suis</h2>
  <p>Cette page rassemble tes résultats aux QCM, aux exercices en ligne et aux questions flash, chapitre par chapitre. Ils sont gardés uniquement dans ce navigateur : rien n'est envoyé sur internet. Sur un autre appareil, tu repars de zéro.</p>
</section>
<section class="bloc revoir" id="revoir" data-racine="" aria-live="polite"><h2>À revoir aujourd'hui</h2><p>Chargement…</p></section>
<div id="bilan" aria-live="polite"><p>Chargement de ton bilan…</p></div>
<script type="application/json" id="bilan-data">${JSON.stringify(donnees).replace(/</g, "\\u003c")}</script>`;
  ecrire(join(ROOT, "bilan.html"), page({ titre: "Mon bilan", sousTitre: "Mes résultats, chapitre par chapitre", racine: "", contenu, scripts: ["js/mathjax.js", "js/bilan.js", "js/revoir.js"], description: "Bilan personnel des QCM et exercices" }));
}

// ---------- Questions flash (automatismes) ----------

const entrainements = [];
// Chapitres avec QCM ou exercices autocorrigés, pour la page « Mon bilan ».
const suivi = [];
const TITRES_FLASH = {
  "3e": ["Questions flash – préparer le brevet", "Des séries de questions courtes sur les chapitres déjà vus, pour garder les automatismes du brevet."],
  "4e": ["Questions flash – 4ème", "Des séries de questions courtes sur tout le programme de 4e : relatifs, fractions, puissances, équations, Pythagore."],
  "2nde": ["Questions flash – 2nde", "Des séries de questions courtes sur tout le programme de seconde : intervalles, fonctions, vecteurs, repère, inéquations, évolutions, probabilités."],
  "1ere": ["Questions flash – 1ère spécialité", "Des séries de questions courtes sur tout le programme de spécialité : second degré, dérivation, suites, produit scalaire, probabilités, trigonométrie."],
  "terminale": ["Questions flash – Terminale", "Des séries de questions courtes sur tout le programme de terminale : limites, logarithme et exponentielle, intégrales, suites."],
  "1ere-tc": ["Automatismes – préparer l'épreuve anticipée", "L'épreuve anticipée de juin dure 2 heures, sans calculatrice, et commence par 6 points de questions d'automatismes. Entraîne-toi ici sur les chapitres déjà vus."],
};

function pageFlash(n) {
  const gens = [...new Set([...(n.automatismes || []), ...entrainements.filter((e) => e.niveau === n.slug).flatMap((e) => e.gens)])];
  if (!gens.length) return false;
  const [titre, intro] = TITRES_FLASH[n.slug] || [`Questions flash – ${n.label}`, "Des séries de questions courtes sur les chapitres déjà vus."];
  const contenu = `<section class="bloc">
  <h2>Série de questions flash</h2>
  <p>${esc(intro)}</p>
  <div class="serie-flash" data-generateurs="${esc(gens.join(","))}" data-nombre="10"${n.groupe === "mes-classes" ? "" : ' data-calculatrice="oui"'}><noscript>Cette page a besoin de JavaScript.</noscript></div>
</section>
<section class="bloc">
  <h2>S'entraîner chapitre par chapitre</h2>
  <div class="auto" data-generateurs="${esc(gens.join(","))}"></div>
</section>`;
  ecrire(join(ROOT, "automatismes", `${n.slug}.html`), page({
    titre, sousTitre: esc(n.label), racine: "../", contenu, niveau: n.slug,
    scripts: ["js/mathjax.js", "js/exercices.js"],
    description: `${titre} (${n.label}) : questions corrigées automatiquement`,
  }));
  return true;
}

// ---------- Mode hors ligne ----------
// sw.js (service worker) garde une copie du site dans le navigateur : les pages
// s'affichent sans réseau, avec la dernière version consultée. Les pages HTML sont
// toujours redemandées au serveur d'abord, pour que séances et corrigés restent à jour.
const EXCLUS_HORS_LIGNE = new Set(["_contenus", "scripts", ".git", ".github", "node_modules", "README.md", "modele-chapitre.html", "sw.js"]);
function fichiersDuSite(dossier = ROOT) {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    if (EXCLUS_HORS_LIGNE.has(e.name) || e.name.startsWith(".")) return [];
    const p = join(dossier, e.name);
    if (e.isDirectory()) return fichiersDuSite(p);
    return /\.(html|css|js|woff2?|png|jpe?g|svg|gif|webp|pdf|webmanifest)$/i.test(e.name) ? [p] : [];
  });
}
function ajouterTeteAppliAuxFiches() {
  // Les pages écrites à la main reçoivent aussi le manifeste.
  for (const f of fichiersDuSite().filter((f) => f.endsWith(".html"))) {
    const html = lire(f);
    if (html.includes('rel="manifest"') || !html.includes("</head>")) continue;
    const racine = "../".repeat(relative(ROOT, f).split(sep).length - 1);
    ecrire(f, html.replace("</head>", `  ${teteAppli(racine)}\n</head>`));
  }
}
// ---------- Feuilles d'exercices imprimables (pour le professeur) ----------
// prof/feuilles.html : choisir des générateurs de js/exercices.js, tirer une ou plusieurs
// versions (A, B…), imprimer la feuille élève puis le corrigé. Page hors menu et hors recherche.
const NOMS_GENERATEURS = {
  "6e/decimaux": "Nombres décimaux", "6e/division": "Division", "6e/cercle": "Cercle (rayon, diamètre)", "6e/triangle-constructible": "Triangle constructible ?",
  "5e/relatifs": "Nombres relatifs", "5e/fractions": "Fractions", "5e/priorites": "Priorités opératoires", "5e/distributivite": "Distributivité",
  "5e/proportionnalite": "Proportionnalité", "5e/aires": "Aires", "5e/arithmetique": "Multiples, diviseurs, nombres premiers",
  "3e/puissances": "Puissances", "3e/notation-scientifique": "Notation scientifique", "3e/racine": "Racines carrées", "3e/developper": "Développer",
  "3e/identite": "Identité remarquable", "3e/equation": "Équations", "3e/produit-nul": "Équation produit nul", "3e/pythagore": "Pythagore",
  "3e/statistiques": "Statistiques", "3e/fractions": "Fractions", "3e/ratio": "Ratios",
  "1re/proportion": "Proportions", "1re/coefficient": "Coefficient multiplicateur", "1re/taux": "Taux d'évolution",
  "1re/suite-arithmetique": "Suites arithmétiques", "1re/suite": "Suites : calcul de termes", "1re/affine": "Fonctions affines",
  "2nde/valeur-absolue": "Valeur absolue et intervalles", "2nde/image": "Image par une fonction", "2nde/vecteurs": "Vecteurs",
  "2nde/inequation": "Inéquations", "2nde/evolution": "Évolutions en pourcentage", "2nde/repere": "Milieu et distance",
  "2nde/probabilites": "Probabilités", "1s/second-degre": "Second degré", "1s/derivee": "Dérivation", "1s/suites": "Suites",
  "1s/produit-scalaire": "Produit scalaire", "1s/proba-cond": "Probabilités conditionnelles", "1s/binomiale": "Loi binomiale",
  "1s/trigo": "Trigonométrie", "tle/limites": "Limites", "tle/log-exp": "Logarithme et exponentielle", "tle/integrales": "Intégrales",
  "tle/suites": "Suites et limites",
};
function genererFeuilles() {
  const donnees = niveaux.map((n) => ({
    slug: n.slug, label: n.label,
    chapitres: n.chapitres.map((c) => {
      const chemin = c.page ? join(CONTENUS, n.slug, c.page.replace(/\.html$/, ""), "chapitre.json") : null;
      const cheminFiche = c.page ? join(CONTENUS, "fiches", n.slug, c.page.replace(/\.html$/, ".json")) : null;
      const source = chemin && existsSync(chemin) ? chemin : cheminFiche && existsSync(cheminFiche) ? cheminFiche : null;
      const gens = source ? lireJson(source).entrainement || [] : [];
      return { titre: c.titre, gens: gens.map((g) => [g, NOMS_GENERATEURS[g] || g]) };
    }).filter((c) => c.gens.length),
  })).filter((n) => n.chapitres.length);
  const contenu = `<section class="bloc feuilles-reglages">
  <h2>Composer une feuille</h2>
  <p class="consigne">Choisis les exercices et leur nombre, puis « Tirer la feuille ». Chaque tirage donne de nouveaux nombres. Avec plusieurs versions (sujets A, B…), deux voisins n'ont pas les mêmes calculs. Le corrigé est imprimé à part, à la suite.</p>
  <div class="feuilles-ligne">
    <label>Niveau <select id="f-niveau">${donnees.map((n) => `<option value="${n.slug}">${esc(n.label)}</option>`).join("")}</select></label>
    <label>Parcours <select id="f-parcours"><option value="vert">Vert</option><option value="bleu" selected>Bleu</option><option value="rouge">Rouge</option><option value="melange">Vert, bleu et rouge</option></select></label>
    <label>Versions <select id="f-versions"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label>
  </div>
  <label class="feuilles-titre">Titre de la feuille <input id="f-titre" type="text" value="Exercices"></label>
  <div id="f-choix"></div>
  <p><button type="button" class="btn" id="f-tirer">Tirer la feuille</button> <button type="button" class="btn-secondaire" id="f-imprimer" disabled>Imprimer</button></p>
  <p class="feuilles-etat" aria-live="polite"></p>
</section>
<div id="feuille"></div>
<script type="application/json" id="feuilles-data">${JSON.stringify(donnees).replace(/</g, "\\u003c")}</script>`;
  ecrire(join(ROOT, "prof", "feuilles.html"), page({
    titre: "Feuilles d'exercices", sousTitre: "Pour le professeur : feuilles à imprimer, avec corrigé", racine: "../", contenu,
    scripts: ["js/mathjax.js", "js/exercices.js", "js/feuilles.js"], description: "Générateur de feuilles d'exercices",
  }).replace("<head>", '<head>\n  <meta name="robots" content="noindex">'));
}

// ---------- Recherche dans le site ----------
// Index de toutes les pages en ligne (texte sans balises), lu par js/recherche.js.
// C'est un fichier .js (et pas .json) pour marcher aussi hors ligne et en ouvrant le site en local.
function texteDePage(html) {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  return (m ? m[1] : html)
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|’/g, "'")
    .replace(/\\[()[\],;:! ]/g, " ")
    .replace(/\\(?:dfrac|frac|tfrac)\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
    .replace(/\\(?:times)/g, "×").replace(/\\(?:div)/g, "÷").replace(/\\(?:leqslant|leq|le)\b/g, "≤").replace(/\\(?:geqslant|geq|ge)\b/g, "≥")
    .replace(/\^\{?2\}?/g, "²").replace(/\^\{?3\}?/g, "³")
    .replace(/\\[a-zA-Z]+/g, " ").replace(/[{}^_$]/g, "")
    .replace(/\s+/g, " ").trim();
}

function genererRecherche() {
  const pages = [];
  for (const dossier of ["niveaux", "cours", "preparation", "automatismes"]) {
    const base = join(ROOT, dossier);
    if (!existsSync(base)) continue;
    for (const f of fichiersDuSite(base).filter((x) => x.endsWith(".html") && !x.endsWith("-essentiel.html"))) {
      const chemin = relative(ROOT, f).split(sep).join("/");
      const html = lire(f);
      const titre = (html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || chemin).replace(/\s*[–-]\s*Maths-moi-ça\s*$/, "").replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
      const slug = chemin.match(/^(?:cours|automatismes)\/([^/.]+)/)?.[1] || chemin.match(/^niveaux\/([^/.]+)\.html$/)?.[1] || "";
      const nv = niveaux.find((n) => n.slug === slug);
      const texte = texteDePage(html);
      if (texte.length < 40) continue;
      pages.push({ u: chemin, t: titre, n: nv ? nv.slug : "", l: nv ? nv.label : "", x: texte.slice(0, 20000) });
    }
  }
  pages.sort((a, b) => (a.u < b.u ? -1 : 1));
  ecrire(join(ROOT, "js", "recherche-index.js"),
    `// Fichier généré par scripts/build.mjs : index de la recherche (ne pas modifier à la main).\nwindow.MMC_RECHERCHE = ${JSON.stringify(pages)};\n`);
  const contenu = `<section class="bloc recherche">
  <form class="recherche-form" role="search" action="recherche.html" method="get">
    <label for="recherche-q" class="sr-only">Rechercher dans le site</label>
    <input id="recherche-q" name="q" type="search" placeholder="Par exemple : fraction, Pythagore, médiane…" autocomplete="off">
    <label for="recherche-niveau" class="sr-only">Niveau</label>
    <select id="recherche-niveau" name="niveau">
      <option value="">Tous les niveaux</option>
      ${niveaux.map((n) => `<option value="${n.slug}">${esc(n.label)}</option>`).join("")}
    </select>
    <button type="submit" class="btn">Rechercher</button>
  </form>
  <p class="recherche-etat" role="status" aria-live="polite"></p>
  <ul class="link-list recherche-resultats"></ul>
</section>`;
  ecrire(join(ROOT, "recherche.html"), page({ titre: "Rechercher", sousTitre: "Un mot, une notion, un chapitre", racine: "", contenu, scripts: ["js/recherche-index.js", "js/recherche.js"], description: "Rechercher une notion dans les cours, exercices et fiches" }));
}

function genererServiceWorker() {
  const fichiers = fichiersDuSite().map((f) => relative(ROOT, f).split(sep).join("/")).sort();
  // La version ne change que si un fichier autre qu'une page change (style, scripts,
  // polices, images) ou si la liste des pages change : pas de gros retéléchargement
  // à chaque nouvelle séance.
  const h = createHash("sha256").update(fichiers.join("\n"));
  // L'index de recherche change à chaque séance, comme les pages : il ne compte pas non plus.
  for (const f of fichiers) if (!f.endsWith(".html") && f !== "js/recherche-index.js") h.update(readFileSync(join(ROOT, f)));
  h.update(lire(join(ROOT, "scripts", "sw-modele.js")));
  const version = h.digest("hex").slice(0, 12);
  ecrire(join(ROOT, "sw.js"), lire(join(ROOT, "scripts", "sw-modele.js"))
    .replace("__VERSION__", version)
    .replace("__FICHIERS__", JSON.stringify(fichiers, null, 1)));
}

// ---------- Lancement ----------

console.log(`Génération du site (date de référence : ${NOW.replace("T", " ")}, heure de Paris)`);
genererMenu();
const publies = [];
for (const n of niveaux) {
  for (const c of n.chapitres) {
    if (!c.page) continue;
    const p = chapitreGenere(n.slug, c.page);
    if (p) genererChapitre(n.slug, n, p, publies);
  }
  n.aFlash = pageFlash(n);
  genererNiveau(n);
}
// Chapitres présents dans _contenus mais absents de niveaux.json : on prévient.
for (const n of niveaux) {
  const d = join(CONTENUS, n.slug);
  if (!existsSync(d)) continue;
  for (const slug of readdirSync(d)) {
    if (!n.chapitres.some((c) => c.page === `${slug}.html`))
      console.warn(`  ! ${n.slug}/${slug} existe dans _contenus mais n'est pas listé dans niveaux.json`);
  }
}
genererAccueil(publies);
genererPremiere();
genererParents();
genererFiches();
injecterQcmFiches();
injecterFiguresFiches();
genererBilan();
genererExamens();
ajouterTeteAppliAuxFiches();
genererFeuilles();
genererRecherche();
genererServiceWorker();
console.log("Terminé.");
