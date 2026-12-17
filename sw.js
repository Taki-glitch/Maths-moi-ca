// Service worker de Maths-moi-ça : le site reste consultable sans réseau.
// Fichier généré par scripts/build.mjs à partir de scripts/sw-modele.js : ne pas modifier sw.js.
const VERSION = "9c6a8798c6a1";
const CACHE = "mmc-" + VERSION;
const FICHIERS = [
 "automatismes/1ere-tc.html",
 "automatismes/1ere.html",
 "automatismes/2nde.html",
 "automatismes/3e.html",
 "automatismes/4e.html",
 "automatismes/5e.html",
 "automatismes/6e.html",
 "automatismes/terminale.html",
 "bilan.html",
 "cours/1ere-tc/docs/suites-arithmetiques-cours-complete.pdf",
 "cours/1ere-tc/fonctions-affines-essentiel.html",
 "cours/1ere-tc/fonctions-affines.html",
 "cours/1ere-tc/generalites-suites-essentiel.html",
 "cours/1ere-tc/generalites-suites.html",
 "cours/1ere-tc/information-chiffree-essentiel.html",
 "cours/1ere-tc/information-chiffree.html",
 "cours/1ere-tc/suites-arithmetiques-essentiel.html",
 "cours/1ere-tc/suites-arithmetiques.html",
 "cours/1ere/derivee-essentiel.html",
 "cours/1ere/derivee.html",
 "cours/1ere/loi-binomiale-essentiel.html",
 "cours/1ere/loi-binomiale.html",
 "cours/1ere/probabilites-conditionnelles-essentiel.html",
 "cours/1ere/probabilites-conditionnelles.html",
 "cours/1ere/produit-scalaire-essentiel.html",
 "cours/1ere/produit-scalaire.html",
 "cours/1ere/programme-technologique.html",
 "cours/1ere/second-degre-essentiel.html",
 "cours/1ere/second-degre.html",
 "cours/1ere/suites-essentiel.html",
 "cours/1ere/suites.html",
 "cours/1ere/trigonometrie-essentiel.html",
 "cours/1ere/trigonometrie.html",
 "cours/2nde/algorithmique-essentiel.html",
 "cours/2nde/algorithmique.html",
 "cours/2nde/ensembles-intervalles-essentiel.html",
 "cours/2nde/ensembles-intervalles.html",
 "cours/2nde/equations-inequations-essentiel.html",
 "cours/2nde/equations-inequations.html",
 "cours/2nde/fonctions-essentiel.html",
 "cours/2nde/fonctions.html",
 "cours/2nde/geometrie-repere-essentiel.html",
 "cours/2nde/geometrie-repere.html",
 "cours/2nde/programme-technologique-professionnel.html",
 "cours/2nde/statistiques-proba-essentiel.html",
 "cours/2nde/statistiques-proba.html",
 "cours/2nde/vecteurs-essentiel.html",
 "cours/2nde/vecteurs.html",
 "cours/3e/arithmetique.html",
 "cours/3e/calcul-litteral-essentiel.html",
 "cours/3e/calcul-litteral.html",
 "cours/3e/docs/equations-s3-document-ch-g-partie.pdf",
 "cours/3e/docs/equations-s3-document-coups-de-pouce.pdf",
 "cours/3e/equations-essentiel.html",
 "cours/3e/equations.html",
 "cours/3e/espace-volumes-essentiel.html",
 "cours/3e/espace-volumes.html",
 "cours/3e/fonctions-affines.html",
 "cours/3e/fractions-ratios-essentiel.html",
 "cours/3e/fractions-ratios.html",
 "cours/3e/img/equations/s1-exercices-image1.png",
 "cours/3e/img/equations/s1-exercices-image2.png",
 "cours/3e/img/equations/s2-cours-image1.png",
 "cours/3e/img/equations/s2-cours-image2.png",
 "cours/3e/img/equations/s3-exercices-image1.png",
 "cours/3e/img/equations/s3-exercices-rId20.png",
 "cours/3e/probabilites.html",
 "cours/3e/racines-puissances-essentiel.html",
 "cours/3e/racines-puissances.html",
 "cours/3e/reperage-espace-essentiel.html",
 "cours/3e/reperage-espace.html",
 "cours/3e/statistiques-essentiel.html",
 "cours/3e/statistiques.html",
 "cours/3e/thales.html",
 "cours/3e/trigonometrie.html",
 "cours/4e/calcul-litteral-essentiel.html",
 "cours/4e/calcul-litteral.html",
 "cours/4e/equations-essentiel.html",
 "cours/4e/equations.html",
 "cours/4e/fractions-relatifs-essentiel.html",
 "cours/4e/fractions-relatifs.html",
 "cours/4e/puissances-essentiel.html",
 "cours/4e/puissances.html",
 "cours/4e/pythagore-essentiel.html",
 "cours/4e/pythagore.html",
 "cours/4e/statistiques-essentiel.html",
 "cours/4e/statistiques.html",
 "cours/4e/translations-rotations-essentiel.html",
 "cours/4e/translations-rotations.html",
 "cours/5e/aires-volumes-essentiel.html",
 "cours/5e/aires-volumes.html",
 "cours/5e/angles-triangles.html",
 "cours/5e/arithmetique-essentiel.html",
 "cours/5e/arithmetique.html",
 "cours/5e/distributivite-essentiel.html",
 "cours/5e/distributivite.html",
 "cours/5e/docs/hauteurs-mediatrices-s2-document-et-d-un-correction-feuille-de-route.pdf",
 "cours/5e/docs/hauteurs-mediatrices-s2-document-et-d-un-feuille-de-route-x.pdf",
 "cours/5e/fractions-calculs-essentiel.html",
 "cours/5e/fractions-calculs.html",
 "cours/5e/hauteurs-mediatrices-essentiel.html",
 "cours/5e/hauteurs-mediatrices.html",
 "cours/5e/img/hauteurs-mediatrices/s1-activite-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-cours-2-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-cours-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-cours-image2.png",
 "cours/5e/img/hauteurs-mediatrices/s1-cours-suite-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image2.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image3.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image4.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image5.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image6.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-2-image7.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image2.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image3.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image4.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image5.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image6.png",
 "cours/5e/img/hauteurs-mediatrices/s1-exercices-vb-image7.png",
 "cours/5e/img/hauteurs-mediatrices/s2-activite-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s2-cours-image1.png",
 "cours/5e/img/hauteurs-mediatrices/s2-cours-image2.png",
 "cours/5e/img/hauteurs-mediatrices/s2-cours-image3.png",
 "cours/5e/nombres-relatifs-essentiel.html",
 "cours/5e/nombres-relatifs.html",
 "cours/5e/proportionnalite-essentiel.html",
 "cours/5e/proportionnalite.html",
 "cours/5e/statistiques-probabilites.html",
 "cours/5e/symetrie-axiale-essentiel.html",
 "cours/5e/symetrie-axiale.html",
 "cours/5e/symetrie-centrale-essentiel.html",
 "cours/5e/symetrie-centrale.html",
 "cours/6e/angles.html",
 "cours/6e/cercle-essentiel.html",
 "cours/6e/cercle.html",
 "cours/6e/decimaux.html",
 "cours/6e/division-essentiel.html",
 "cours/6e/division.html",
 "cours/6e/docs/triangles-s2-document-les-cartes-coup-de-pouce-recto-verso.pdf",
 "cours/6e/docs/triangles-s2-document-les-cartes-coup-de-pouce-simple-face.pdf",
 "cours/6e/droites-essentiel.html",
 "cours/6e/droites.html",
 "cours/6e/fractions.html",
 "cours/6e/geometrie.html",
 "cours/6e/img/triangles/s2-activite-image1.png",
 "cours/6e/img/triangles/s2-activite-image2.png",
 "cours/6e/img/triangles/s2-exercices-2-image1.png",
 "cours/6e/img/triangles/s2-exercices-2-image2.png",
 "cours/6e/img/triangles/s2-exercices-image1.png",
 "cours/6e/img/triangles/s2-exercices-image2.png",
 "cours/6e/img/triangles/s2-exercices-rId20.png",
 "cours/6e/img/triangles/s2-exercices-rId23.png",
 "cours/6e/nombres-entiers-essentiel.html",
 "cours/6e/nombres-entiers.html",
 "cours/6e/perimetres-aires.html",
 "cours/6e/probabilites.html",
 "cours/6e/proportionnalite.html",
 "cours/6e/statistiques.html",
 "cours/6e/triangles-essentiel.html",
 "cours/6e/triangles.html",
 "cours/terminale/continuite-essentiel.html",
 "cours/terminale/continuite.html",
 "cours/terminale/integrales-essentiel.html",
 "cours/terminale/integrales.html",
 "cours/terminale/limites-essentiel.html",
 "cours/terminale/limites.html",
 "cours/terminale/logarithme-exponentielle-essentiel.html",
 "cours/terminale/logarithme-exponentielle.html",
 "cours/terminale/programme-technologique.html",
 "cours/terminale/suites-essentiel.html",
 "cours/terminale/suites.html",
 "css/style.css",
 "fonts/atkinson-hyperlegible-latin-400-normal.woff2",
 "fonts/atkinson-hyperlegible-latin-700-normal.woff2",
 "fonts/opendyslexic-latin-400-normal.woff2",
 "fonts/opendyslexic-latin-700-normal.woff2",
 "icones/icone-192.png",
 "icones/icone-512-masquable.png",
 "icones/icone-512.png",
 "index.html",
 "js/bilan.js",
 "js/chapitre.js",
 "js/evaluation.js",
 "js/examen.js",
 "js/exercices.js",
 "js/feuilles.js",
 "js/figures.js",
 "js/mathjax.js",
 "js/menu-data.js",
 "js/progression.js",
 "js/qcm-flashcards.js",
 "js/qcm.js",
 "js/recherche-index.js",
 "js/recherche.js",
 "js/revoir.js",
 "js/site-menu.js",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_AMS-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Calligraphic-Bold.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Calligraphic-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Fraktur-Bold.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Fraktur-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Main-Bold.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Main-Italic.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Main-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Math-BoldItalic.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Math-Italic.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Math-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_SansSerif-Bold.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_SansSerif-Italic.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_SansSerif-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Script-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Size1-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Size2-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Size3-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Size4-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Typewriter-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Vector-Bold.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Vector-Regular.woff",
 "lib/mathjax/output/chtml/fonts/woff-v2/MathJax_Zero.woff",
 "lib/mathjax/tex-chtml.js",
 "manifest.webmanifest",
 "niveaux/1ere-tc.html",
 "niveaux/1ere.html",
 "niveaux/2nde.html",
 "niveaux/3e.html",
 "niveaux/4e.html",
 "niveaux/5e.html",
 "niveaux/6e.html",
 "niveaux/premiere.html",
 "niveaux/terminale.html",
 "parents.html",
 "preparation/brevet.html",
 "preparation/epreuve-anticipee.html",
 "prof/feuilles.html",
 "recherche.html"
];

// Installation : copie de tout le site (environ 4 Mo).
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())
  );
});

// Activation : on supprime les copies des versions précédentes.
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith("mmc-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const IMMUABLE = /\/(lib|fonts)\//;

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // Polices et MathJax ne changent pas : la copie suffit.
  if (IMMUABLE.test(new URL(req.url).pathname)) {
    e.respondWith(caches.match(req).then((r) => r || chercherEtGarder(req)));
    return;
  }
  // Tout le reste : le serveur d'abord (séances et corrigés à jour), la copie sinon.
  // Si le réseau traîne plus de 4 secondes (réseau faible), on montre la copie.
  const copie = () =>
    caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === "navigate" ? pageAbsente() : undefined));
  const reseau = chercherEtGarder(req);
  const lent = new Promise((ok) => setTimeout(ok, 4000)).then(copie).then((r) => r || reseau);
  e.respondWith(
    Promise.race([reseau, lent]).catch(() => copie().then((r) => r || Response.error()))
  );
});

// Page jamais copiée et pas de réseau : petit message plutôt qu'une erreur du navigateur.
function pageAbsente() {
  const accueil = new URL("index.html", self.registration.scope).href;
  return new Response(
    `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hors ligne – Maths-moi-ça</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">
<h1>Pas de réseau</h1><p>Cette page n'est pas encore enregistrée sur cet appareil. Reconnecte-toi pour l'ouvrir.</p>
<p><a href="${accueil}">Revenir à l'accueil</a></p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

function chercherEtGarder(req) {
  return fetch(req).then((rep) => {
    if (rep.ok) {
      const copie = rep.clone();
      caches.open(CACHE).then((c) => c.put(req, copie));
    }
    return rep;
  });
}
