// Menu des niveaux, construit à partir de js/menu-data.js (généré par scripts/build.mjs).
// Chaque page contient <div id="site-menu" data-root="../../"></div>.
(function () {
  var holder = document.getElementById("site-menu");
  if (!holder) return;
  var root = holder.dataset.root || "";

  function construire(menu) {
    var chemin = window.location.pathname.replace(/\/+$/, "");
    var nav = document.createElement("nav");
    nav.className = "niveaux-menu";
    nav.setAttribute("aria-label", "Niveaux et chapitres");
    var ul = document.createElement("ul");

    var ajouterNiveau = function (niveau, parent) {
      var li = document.createElement("li");
      li.className = "has-submenu";
      li.dataset.niveau = niveau.slug;
      var lien = document.createElement("a");
      lien.href = root + "niveaux/" + niveau.slug + ".html";
      lien.textContent = niveau.label;
      if (chemin.indexOf("/niveaux/" + niveau.slug + ".html") > -1 || chemin.indexOf("/cours/" + niveau.slug + "/") > -1) {
        lien.classList.add("active");
        lien.setAttribute("aria-current", "true");
      }
      li.appendChild(lien);
      if (niveau.chapitres.length) {
        var sub = document.createElement("ul");
        sub.className = "submenu";
        niveau.chapitres.forEach(function (c) {
          var cli = document.createElement("li");
          var ca = document.createElement("a");
          ca.href = root + "cours/" + niveau.slug + "/" + c[0];
          ca.textContent = c[1];
          if (chemin.endsWith("/cours/" + niveau.slug + "/" + c[0])) {
            ca.classList.add("current-page");
            ca.setAttribute("aria-current", "page");
          }
          cli.appendChild(ca);
          sub.appendChild(cli);
        });
        li.appendChild(sub);
      }
      parent.appendChild(li);
    };

    // Tous les niveaux au même rang (ordre fixé par scripts/build.mjs).
    // Les deux filières de 1re sont regroupées sous une seule entrée « 1ère ».
    var FILIERES = { "1ere-tc": "Tronc commun (enseignement scientifique)", "1ere": "Spécialité mathématiques" };
    var premiereFaite = false;
    menu.forEach(function (n) {
      if (!FILIERES[n.slug]) { ajouterNiveau(n, ul); return; }
      if (premiereFaite) return;
      premiereFaite = true;
      var li = document.createElement("li");
      li.className = "has-submenu menu-premiere";
      li.dataset.niveau = "1ere-tc";
      var lien = document.createElement("a");
      lien.href = root + "niveaux/premiere.html";
      lien.textContent = "1ère";
      var dansPremiere = /\/niveaux\/premiere\.html$/.test(chemin) || menu.some(function (x) {
        return FILIERES[x.slug] && (chemin.indexOf("/niveaux/" + x.slug + ".html") > -1 || chemin.indexOf("/cours/" + x.slug + "/") > -1);
      });
      if (dansPremiere) {
        lien.classList.add("active");
        lien.setAttribute("aria-current", "true");
      }
      li.appendChild(lien);
      var sub = document.createElement("ul");
      sub.className = "submenu";
      menu.filter(function (x) { return FILIERES[x.slug]; }).forEach(function (x) {
        var cli = document.createElement("li");
        cli.dataset.niveau = x.slug;
        var ca = document.createElement("a");
        ca.href = root + "niveaux/" + x.slug + ".html";
        ca.innerHTML = '<span class="pastille" aria-hidden="true"></span>';
        ca.appendChild(document.createTextNode(FILIERES[x.slug]));
        if (chemin.indexOf("/niveaux/" + x.slug + ".html") > -1 || chemin.indexOf("/cours/" + x.slug + "/") > -1) {
          ca.classList.add("current-page");
          ca.setAttribute("aria-current", "page");
        }
        cli.appendChild(ca);
        sub.appendChild(cli);
      });
      li.appendChild(sub);
      ul.appendChild(li);
    });

    // Lien vers la recherche dans le site.
    var lr = document.createElement("li");
    lr.className = "menu-recherche";
    var ar = document.createElement("a");
    ar.href = root + "recherche.html";
    ar.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    ar.appendChild(document.createTextNode("Rechercher"));
    if (/\/recherche\.html$/.test(chemin)) { ar.setAttribute("aria-current", "page"); ar.classList.add("active"); }
    lr.appendChild(ar);
    ul.appendChild(lr);

    // Lien vers la page « Mon bilan » (résultats de l'élève).
    var lb = document.createElement("li");
    lb.className = "menu-bilan";
    var ab = document.createElement("a");
    ab.href = root + "bilan.html";
    ab.textContent = "Mon bilan";
    if (/\/bilan\.html$/.test(chemin)) { ab.setAttribute("aria-current", "page"); ab.classList.add("active"); }
    lb.appendChild(ab);
    ul.appendChild(lb);

    nav.appendChild(ul);
    holder.replaceWith(nav);

    // Couleur de la page (fiches écrites à la main : le <body> n'a pas encore data-niveau).
    if (!document.body.dataset.niveau) {
      var m = chemin.match(/\/(?:cours\/([^/]+)\/|niveaux\/([^/.]+)\.html)/);
      var slug = m ? (m[1] || m[2]) : "";
      var n = menu.filter(function (x) { return x.slug === slug; })[0];
      document.body.dataset.niveau = n ? n.slug : (slug ? "autre" : "accueil");
    }
    document.dispatchEvent(new CustomEvent("mmc:menu-pret"));
  }

  if (window.MMC_MENU) {
    construire(window.MMC_MENU);
  } else {
    // Pages écrites à la main : on charge les données du menu à la volée.
    var s = document.createElement("script");
    s.src = root + "js/menu-data.js";
    s.onload = function () { construire(window.MMC_MENU || []); };
    document.head.appendChild(s);
  }
})();

/* ===== Réglages d'affichage (accessibilité) =====
   Police adaptée aux élèves dys, taille du texte, espacement, fond crème.
   Les choix sont gardés dans le navigateur (localStorage) et appliqués
   comme classes sur <html>. Les pages générées les appliquent dès le <head>
   pour éviter un clignotement ; ce script les réapplique partout. */
(function () {
  var CLE = "mmc-affichage";
  var OPTIONS = {
    police: { titre: "Police", choix: [["standard", "Standard"], ["dys", "Adaptée dys (OpenDyslexic)"]] },
    taille: { titre: "Taille du texte", choix: [["0", "Normale"], ["1", "Grande"], ["2", "Très grande"]] },
    espace: { titre: "Espacement", choix: [["normal", "Normal"], ["large", "Large"]] },
    fond: { titre: "Fond", choix: [["blanc", "Blanc"], ["creme", "Crème"]] },
  };
  var DEFAUT = { police: "standard", taille: "0", espace: "normal", fond: "blanc" };

  function lire() {
    try { return Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE) || "{}")); }
    catch (e) { return Object.assign({}, DEFAUT); }
  }
  function appliquer(r) {
    var c = document.documentElement.classList;
    c.toggle("a11y-dys", r.police === "dys");
    c.toggle("a11y-taille-1", r.taille === "1");
    c.toggle("a11y-taille-2", r.taille === "2");
    c.toggle("a11y-espace", r.espace === "large");
    c.toggle("a11y-creme", r.fond === "creme");
  }
  function enregistrer(r) {
    try { localStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* navigation privée */ }
  }

  var reglages = lire();
  appliquer(reglages);

  function monter() {
    var header = document.querySelector("header");
    if (!header || header.querySelector(".affichage-bouton")) return;
    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "affichage-bouton";
    bouton.setAttribute("aria-expanded", "false");
    bouton.setAttribute("aria-controls", "affichage-panneau");
    bouton.innerHTML = '<span aria-hidden="true">Aa</span> Affichage';

    var panneau = document.createElement("div");
    panneau.id = "affichage-panneau";
    panneau.className = "affichage-panneau";
    panneau.setAttribute("role", "dialog");
    panneau.setAttribute("aria-label", "Réglages d'affichage");
    panneau.hidden = true;
    var html = "<h2>Réglages d'affichage</h2>";
    Object.keys(OPTIONS).forEach(function (cle) {
      var o = OPTIONS[cle];
      html += "<fieldset><legend>" + o.titre + "</legend>" + o.choix.map(function (c) {
        return '<label><input type="radio" name="aff-' + cle + '" value="' + c[0] + '"' +
          (reglages[cle] === c[0] ? " checked" : "") + "> " + c[1] + "</label>";
      }).join("") + "</fieldset>";
    });
    html += '<div class="affichage-actions"><button type="button" class="reinit">Revenir à l\'affichage normal</button><button type="button" class="fermer">Fermer</button></div>';
    panneau.innerHTML = html;
    header.appendChild(bouton);
    header.appendChild(panneau);

    function ouvrir(oui) {
      panneau.hidden = !oui;
      bouton.setAttribute("aria-expanded", String(oui));
      if (oui) panneau.querySelector("input:checked").focus();
      else bouton.focus();
    }
    bouton.addEventListener("click", function () { ouvrir(panneau.hidden); });
    panneau.querySelector(".fermer").addEventListener("click", function () { ouvrir(false); });
    panneau.addEventListener("keydown", function (e) { if (e.key === "Escape") ouvrir(false); });
    panneau.addEventListener("change", function (e) {
      var cle = e.target.name.replace("aff-", "");
      reglages[cle] = e.target.value;
      appliquer(reglages);
      enregistrer(reglages);
    });
    panneau.querySelector(".reinit").addEventListener("click", function () {
      reglages = Object.assign({}, DEFAUT);
      appliquer(reglages);
      enregistrer(reglages);
      panneau.querySelectorAll("input").forEach(function (i) { i.checked = reglages[i.name.replace("aff-", "")] === i.value; });
    });
    document.addEventListener("click", function (e) {
      if (!panneau.hidden && !panneau.contains(e.target) && e.target !== bouton && !bouton.contains(e.target)) {
        panneau.hidden = true;
        bouton.setAttribute("aria-expanded", "false");
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monter);
  else monter();
})();

/* ===== Mode hors ligne =====
   sw.js (généré par scripts/build.mjs) garde une copie du site dans le navigateur.
   Sans réseau, un bandeau prévient que la page affichée est la dernière copie
   enregistrée (les séances et corrigés récents peuvent manquer). */
(function () {
  var script = document.currentScript;
  var racine = script ? script.src.replace(/js\/[^\/]*$/, "") : "";
  if ("serviceWorker" in navigator && racine && location.protocol !== "file:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(racine + "sw.js", { scope: racine }).catch(function () {});
    });
  }

  var bandeau;
  function majBandeau() {
    if (navigator.onLine) {
      if (bandeau) bandeau.hidden = true;
      return;
    }
    if (!bandeau) {
      bandeau = document.createElement("p");
      bandeau.className = "bandeau-hors-ligne";
      bandeau.setAttribute("role", "status");
      bandeau.textContent = "Hors ligne : tu consultes la dernière version enregistrée. Reconnecte-toi pour voir les nouvelles séances et les corrigés.";
      document.body.insertBefore(bandeau, document.body.firstChild);
    }
    bandeau.hidden = false;
  }
  window.addEventListener("online", majBandeau);
  window.addEventListener("offline", majBandeau);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", majBandeau);
  else majBandeau();
})();
