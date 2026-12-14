// Service worker de Maths-moi-ça : le site reste consultable sans réseau.
// Fichier généré par scripts/build.mjs à partir de scripts/sw-modele.js : ne pas modifier sw.js.
const VERSION = "__VERSION__";
const CACHE = "mmc-" + VERSION;
const FICHIERS = __FICHIERS__;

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
