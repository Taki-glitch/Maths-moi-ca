// Recherche dans le site : lit l'index window.MMC_RECHERCHE (js/recherche-index.js, généré par
// scripts/build.mjs) et affiche les pages qui contiennent tous les mots cherchés.
(function () {
  var index = window.MMC_RECHERCHE || [];
  var form = document.querySelector(".recherche-form");
  if (!form) return;
  var champ = document.getElementById("recherche-q");
  var choixNiveau = document.getElementById("recherche-niveau");
  var etat = document.querySelector(".recherche-etat");
  var liste = document.querySelector(".recherche-resultats");

  // Minuscules sans accents, pour que « reciproque » trouve « réciproque ».
  function normaliser(t) {
    return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/æ/g, "ae");
  }
  var pages = index.map(function (p) {
    return { p: p, titre: normaliser(p.t), texte: normaliser(p.x) };
  });

  function compter(texte, mot) {
    var n = 0, i = texte.indexOf(mot);
    while (i !== -1 && n < 50) { n++; i = texte.indexOf(mot, i + mot.length); }
    return n;
  }

  // Extrait autour de la première occurrence, avec le mot en gras.
  function extrait(p, mots) {
    var texte = normaliser(p.x), pos = -1, mot = "";
    for (var i = 0; i < mots.length && pos === -1; i++) { pos = texte.indexOf(mots[i]); mot = mots[i]; }
    if (pos === -1) return "";
    var debut = Math.max(0, pos - 70), fin = Math.min(p.x.length, pos + mot.length + 110);
    var avant = (debut > 0 ? "…" : "") + p.x.slice(debut, pos);
    var trouve = p.x.slice(pos, pos + mot.length);
    var apres = p.x.slice(pos + mot.length, fin) + (fin < p.x.length ? "…" : "");
    var span = document.createElement("span");
    span.className = "recherche-extrait";
    span.appendChild(document.createTextNode(avant));
    var b = document.createElement("mark");
    b.textContent = trouve;
    span.appendChild(b);
    span.appendChild(document.createTextNode(apres));
    return span;
  }

  function chercher() {
    var q = champ.value.trim();
    var niv = choixNiveau.value;
    liste.innerHTML = "";
    if (q.length < 2) { etat.textContent = q ? "Écris au moins deux lettres." : ""; return; }
    var mots = normaliser(q).split(/[^a-z0-9²³%°]+/).filter(function (m) { return m.length > 1 || /\d/.test(m); });
    if (!mots.length) { etat.textContent = "Écris au moins deux lettres."; return; }
    var res = [];
    pages.forEach(function (e) {
      if (niv && e.p.n !== niv) return;
      var score = 0;
      for (var i = 0; i < mots.length; i++) {
        var dansTitre = e.titre.indexOf(mots[i]) !== -1;
        var n = compter(e.texte, mots[i]);
        if (!dansTitre && !n) return; // tous les mots doivent être présents
        score += (dansTitre ? 20 : 0) + Math.min(n, 15);
      }
      if (/^cours\//.test(e.p.u)) score += 2; // les cours d'abord, à score égal
      res.push({ e: e, score: score });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    etat.textContent = res.length
      ? res.length + (res.length > 1 ? " pages trouvées" : " page trouvée") + " pour « " + q + " »."
      : "Aucune page ne contient « " + q + " ». Essaie un autre mot, ou sans accent ni pluriel.";
    res.slice(0, 40).forEach(function (r) {
      var p = r.e.p;
      var li = document.createElement("li");
      if (p.n) li.dataset.niveau = p.n;
      var a = document.createElement("a");
      a.href = p.u;
      var tete = document.createElement("span");
      tete.className = "recherche-tete";
      if (p.n) {
        var pastille = document.createElement("span");
        pastille.className = "pastille";
        pastille.setAttribute("aria-hidden", "true");
        tete.appendChild(pastille);
      }
      var t = document.createElement("strong");
      t.textContent = p.t;
      tete.appendChild(t);
      if (p.l) {
        var l = document.createElement("span");
        l.className = "muted";
        l.textContent = " · " + p.l;
        tete.appendChild(l);
      }
      a.appendChild(tete);
      var ex = extrait(p, mots);
      if (ex) a.appendChild(ex);
      li.appendChild(a);
      liste.appendChild(li);
    });
  }

  var params = new URLSearchParams(window.location.search);
  champ.value = params.get("q") || "";
  if (params.get("niveau")) choixNiveau.value = params.get("niveau");
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var u = new URL(window.location.href);
    u.searchParams.set("q", champ.value.trim());
    if (choixNiveau.value) u.searchParams.set("niveau", choixNiveau.value); else u.searchParams.delete("niveau");
    history.replaceState(null, "", u);
    chercher();
  });
  var minuteur;
  champ.addEventListener("input", function () { clearTimeout(minuteur); minuteur = setTimeout(chercher, 200); });
  choixNiveau.addEventListener("change", chercher);
  chercher();
  if (!champ.value) champ.focus();
})();
