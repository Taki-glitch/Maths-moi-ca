// Page « Mon bilan » : lit les résultats gardés dans le navigateur
// (mmc-qcm-<id> écrit par js/qcm.js, mmc-exos écrit par js/exercices.js)
// et les présente par niveau et par chapitre. Rien n'est envoyé ailleurs.
(function () {
  var zone = document.getElementById("bilan");
  var data;
  try { data = JSON.parse(document.getElementById("bilan-data").textContent); } catch (e) { return; }

  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) { return null; }
  }
  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function dateFr(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return p[2] + "/" + p[1];
  }

  var ETATS = {
    maitrise: ["Maîtrisé", "Continue à t'entraîner de temps en temps pour ne pas oublier."],
    voie: ["En bonne voie", "Refais quelques exercices pour consolider."],
    revoir: ["À retravailler", "Relis le cours, puis refais le QCM et les exercices."],
  };

  // Résultats d'un chapitre : meilleur et dernier QCM, exercices récents.
  function analyser(ch) {
    var r = { ch: ch, taux: [], date: "" };
    if (ch.qcm) {
      var q = lire("mmc-qcm-" + ch.qcm);
      if (q && q.total) {
        r.qcm = q;
        // Le dernier essai compte plus que le meilleur : c'est l'état actuel.
        var dernier = q.dernier != null ? q.dernier / (q.dernierTotal || q.total) : q.score / q.total;
        r.taux.push(dernier);
        if (q.d > r.date) r.date = q.d;
      }
    }
    var exos = lire("mmc-exos") || {};
    var h = "", n = 0, ok = 0;
    (ch.gens || []).forEach(function (g) {
      var e = exos[g];
      if (!e) return;
      h += e.h; n += e.n; ok += e.ok;
      if (e.d > r.date) r.date = e.d;
    });
    if (n) {
      var recents = h.slice(-10);
      var reussis = recents.split("").filter(function (c) { return c === "1"; }).length;
      r.exos = { n: n, ok: ok, recents: recents.length, reussis: reussis };
      if (recents.length >= 3) r.taux.push(reussis / recents.length);
    }
    if (!r.qcm && !r.exos) return null;
    if (r.taux.length) {
      var t = r.taux.reduce(function (a, b) { return a + b; }, 0) / r.taux.length;
      r.score = t;
      r.etat = t >= 0.8 ? "maitrise" : t >= 0.5 ? "voie" : "revoir";
    } else {
      r.etat = "voie"; r.score = 0.6; // trop peu d'exercices pour juger
    }
    return r;
  }

  function ligne(r) {
    var ch = r.ch, morceaux = [];
    if (r.qcm) morceaux.push("QCM : meilleur score " + r.qcm.score + "/" + r.qcm.total + (r.qcm.dernier != null && r.qcm.dernier !== r.qcm.score ? ", dernier " + r.qcm.dernier + "/" + (r.qcm.dernierTotal || r.qcm.total) : ""));
    else if (ch.qcm) morceaux.push("QCM pas encore fait");
    if (r.exos) morceaux.push("Exercices : " + r.exos.reussis + " réussis sur les " + r.exos.recents + " derniers");
    else if (ch.gens && ch.gens.length) morceaux.push("Exercices pas encore faits");
    var actions = [];
    if (ch.qcm) actions.push('<a href="' + esc(ch.href) + '#qcm">' + (r.qcm ? "Refaire le QCM" : "Faire le QCM") + "</a>");
    if (ch.gens && ch.gens.length) actions.push('<a href="' + esc(ch.href) + '#entrainement">S\'entraîner</a>');
    return '<li class="bilan-ch etat-' + r.etat + '">' +
      '<div class="bilan-ch-titre"><a href="' + esc(ch.href) + '">' + esc(ch.titre) + "</a>" +
      '<span class="bilan-etat">' + ETATS[r.etat][0] + "</span></div>" +
      '<p class="bilan-detail">' + morceaux.join(" · ") + (r.date ? ' <span class="muted">(le ' + dateFr(r.date) + ")</span>" : "") + "</p>" +
      '<p class="bilan-actions">' + actions.join(" ") + "</p></li>";
  }

  function texteBilan(resultats) {
    var lignes = ["Mon bilan Maths-moi-ça du " + new Date().toLocaleDateString("fr-FR")];
    data.niveaux.forEach(function (n) {
      var rs = resultats.filter(function (r) { return r.ch.niveau === n.slug; });
      if (!rs.length) return;
      lignes.push("", n.label);
      rs.forEach(function (r) {
        var d = [];
        if (r.qcm) d.push("QCM " + r.qcm.score + "/" + r.qcm.total);
        if (r.exos) d.push("exercices " + r.exos.reussis + "/" + r.exos.recents);
        lignes.push("- " + r.ch.titre + " : " + ETATS[r.etat][0] + " (" + d.join(", ") + ")");
      });
    });
    return lignes.join("\n");
  }

  function afficher() {
    var resultats = data.chapitres.map(analyser).filter(Boolean);
    if (!resultats.length) {
      var mes = data.niveaux.filter(function (n) { return n.teinte !== "autre"; });
      zone.innerHTML = '<section class="bloc"><h2>Pas encore de résultats</h2><p>Fais un QCM ou quelques exercices en ligne dans un chapitre : ton bilan apparaîtra ici.</p>' +
        '<ul class="link-list">' + mes.map(function (n) { return '<li data-niveau="' + n.teinte + '"><a href="niveaux/' + n.slug + '.html"><span class="pastille" aria-hidden="true"></span>' + esc(n.label) + "</a></li>"; }).join("") + "</ul></section>";
      return;
    }
    var priorites = resultats.filter(function (r) { return r.etat !== "maitrise"; })
      .sort(function (a, b) { return a.score - b.score; }).slice(0, 3);
    var nb = { maitrise: 0, voie: 0, revoir: 0 };
    resultats.forEach(function (r) { nb[r.etat]++; });

    var html = '<section class="bloc bilan-resume"><h2>En résumé</h2><ul class="bilan-compteurs">' +
      '<li class="etat-maitrise"><strong>' + nb.maitrise + "</strong> " + ETATS.maitrise[0].toLowerCase() + "</li>" +
      '<li class="etat-voie"><strong>' + nb.voie + "</strong> en bonne voie</li>" +
      '<li class="etat-revoir"><strong>' + nb.revoir + "</strong> à retravailler</li></ul>";
    if (priorites.length) {
      html += "<h3>À retravailler en priorité</h3><ol class=\"bilan-priorites\">" + priorites.map(function (r) {
        var lien = r.ch.qcm ? r.ch.href + "#qcm" : r.ch.href + "#entrainement";
        return '<li><a href="' + esc(lien) + '">' + esc(r.ch.titre) + "</a> : " + ETATS[r.etat][1] + "</li>";
      }).join("") + "</ol>";
    } else {
      html += "<p>Bravo, tous les chapitres travaillés sont maîtrisés !</p>";
    }
    html += "</section>";

    data.niveaux.forEach(function (n) {
      var rs = resultats.filter(function (r) { return r.ch.niveau === n.slug; });
      if (!rs.length) return;
      var restants = data.chapitres.filter(function (c) {
        return c.niveau === n.slug && !rs.some(function (r) { return r.ch === c; });
      });
      html += '<section class="bloc bilan-niveau" data-niveau="' + n.teinte + '"><h2>' + esc(n.label) + '</h2><ul class="bilan-liste">' +
        rs.map(ligne).join("") + "</ul>" +
        (restants.length ? '<details class="bilan-restants"><summary>Chapitres pas encore travaillés (' + restants.length + ")</summary><ul class=\"link-list\">" +
          restants.map(function (c) { return '<li><a href="' + esc(c.href) + '">' + esc(c.titre) + "</a></li>"; }).join("") + "</ul></details>" : "") +
        "</section>";
    });

    html += '<section class="bloc bilan-outils"><h2>Montrer mon bilan</h2>' +
      "<p>Tu peux copier ton bilan pour l'envoyer à ton professeur, ou l'imprimer.</p>" +
      '<p class="bilan-boutons"><button type="button" class="btn" data-act="copier">Copier mon bilan</button> ' +
      '<button type="button" class="btn btn-secondaire" data-act="imprimer">Imprimer</button> ' +
      '<button type="button" class="btn btn-secondaire" data-act="effacer">Effacer mes résultats</button></p>' +
      '<p class="bilan-message" role="status"></p>' +
      '<textarea class="bilan-texte" readonly rows="8" hidden aria-label="Texte de mon bilan"></textarea></section>';
    zone.innerHTML = html;

    var msg = zone.querySelector(".bilan-message"), texte = zone.querySelector(".bilan-texte");
    zone.querySelector('[data-act="copier"]').addEventListener("click", function () {
      var t = texteBilan(resultats);
      texte.value = t; texte.hidden = false;
      var fini = function () { msg.textContent = "Bilan copié. Tu peux le coller dans un message (ENT, courriel…)."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fini, function () { texte.select(); msg.textContent = "Sélectionne le texte ci-dessous et copie-le."; });
      else { texte.select(); msg.textContent = "Sélectionne le texte ci-dessous et copie-le."; }
    });
    zone.querySelector('[data-act="imprimer"]').addEventListener("click", function () { window.print(); });
    var bEff = zone.querySelector('[data-act="effacer"]'), arme = false;
    bEff.addEventListener("click", function () {
      if (!arme) {
        arme = true;
        bEff.textContent = "Confirmer : tout effacer";
        msg.textContent = "Clique encore une fois pour effacer tous tes résultats de ce navigateur.";
        return;
      }
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (k === "mmc-exos" || k.indexOf("mmc-qcm-") === 0) localStorage.removeItem(k);
        });
      } catch (e) { /* rien */ }
      afficher();
    });
  }

  afficher();
})();
