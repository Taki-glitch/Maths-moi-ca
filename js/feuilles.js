// Page prof/feuilles.html : compose une feuille d'exercices imprimable à partir des
// générateurs de js/exercices.js (window.MMC_EXERCICES), en une ou plusieurs versions,
// suivie du corrigé.
(function () {
  var X = window.MMC_EXERCICES;
  var data;
  try { data = JSON.parse(document.getElementById("feuilles-data").textContent); } catch (e) { return; }
  if (!X) return;
  var selNiveau = document.getElementById("f-niveau");
  var selParcours = document.getElementById("f-parcours");
  var selVersions = document.getElementById("f-versions");
  var champTitre = document.getElementById("f-titre");
  var zoneChoix = document.getElementById("f-choix");
  var feuille = document.getElementById("feuille");
  var etat = document.querySelector(".feuilles-etat");
  var boutonImprimer = document.getElementById("f-imprimer");
  var PARCOURS = { vert: "Vert", bleu: "Bleu", rouge: "Rouge" };

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function afficherChoix() {
    var n = data.filter(function (x) { return x.slug === selNiveau.value; })[0];
    zoneChoix.innerHTML = n.chapitres.map(function (c) {
      return '<fieldset class="feuilles-chapitre"><legend>' + esc(c.titre) + "</legend>" + c.gens.map(function (g) {
        return '<label class="feuilles-gen"><span>' + esc(g[1]) + '</span> <select data-gen="' + g[0] + '" aria-label="Nombre d’exercices : ' + esc(g[1]) + '">' +
          [0, 1, 2, 3, 4, 5, 6].map(function (k) { return "<option>" + k + "</option>"; }).join("") + "</select></label>";
      }).join("") + "</fieldset>";
    }).join("");
  }

  function tirer() {
    var choix = [].slice.call(zoneChoix.querySelectorAll("select")).filter(function (s) { return Number(s.value) > 0; })
      .map(function (s) { return { gen: s.dataset.gen, n: Number(s.value) }; });
    if (!choix.length) { etat.textContent = "Choisis au moins un exercice (nombre supérieur à 0)."; return; }
    var nbVersions = Number(selVersions.value);
    var titre = champTitre.value.trim() || "Exercices";
    var label = selNiveau.options[selNiveau.selectedIndex].text;
    var versions = [];
    for (var v = 0; v < nbVersions; v++) {
      var questions = [], rang = 0;
      choix.forEach(function (c) {
        for (var k = 0; k < c.n; k++) {
          // En mode mélangé, le parcours tourne sur toute la feuille, pas exercice par exercice.
          var p = selParcours.value === "melange" ? ["vert", "bleu", "rouge"][rang++ % 3] : selParcours.value;
          var q;
          try { q = X.creerQuestion([c.gen], p); } catch (e) { continue; }
          q.parcours = p;
          questions.push(q);
        }
      });
      versions.push(questions);
    }
    var lettre = function (v) { return nbVersions > 1 ? " – sujet " + "ABCD"[v] : ""; };
    var html = versions.map(function (qs, v) {
      return '<section class="feuille-page"><div class="feuille-tete"><div><strong>' + esc(titre) + lettre(v) + "</strong><br><span>" + esc(label) + '</span></div><div class="feuille-nom">Nom : ……………………………… Classe : ……… Date : ………</div></div><ol class="feuille-liste">' +
        qs.map(function (q) {
          return '<li><p>' + (selParcours.value === "melange" ? '<span class="feuille-parcours feuille-' + q.parcours + '">' + PARCOURS[q.parcours] + "</span> " : "") + q.enonce + '</p><div class="feuille-reponse"></div></li>';
        }).join("") + "</ol></section>";
    }).join("") + versions.map(function (qs, v) {
      return '<section class="feuille-page feuille-corrige"><div class="feuille-tete"><div><strong>Corrigé – ' + esc(titre) + lettre(v) + "</strong><br><span>" + esc(label) + '</span></div></div><ol class="feuille-liste">' +
        qs.map(function (q) {
          var rep = q.champs.map(function (c) { return (c.label ? c.label + " " : "") + "<strong>" + (c.rep != null ? String(c.rep).replace(".", ",") : "") + "</strong>"; }).join(" ; ");
          return "<li><p>" + q.enonce + '</p><p class="feuille-sol">' + X.couper(q.correction) + (rep ? '<br><span class="feuille-rep">Réponse : ' + rep + "</span>" : "") + "</p></li>";
        }).join("") + "</ol></section>";
    }).join("");
    feuille.innerHTML = html;
    var total = versions[0].length;
    etat.textContent = total + " exercice" + (total > 1 ? "s" : "") + " par feuille, " + nbVersions + " version" + (nbVersions > 1 ? "s" : "") + ", plus le corrigé. « Tirer la feuille » à nouveau change les nombres.";
    boutonImprimer.disabled = false;
    X.typeset(feuille);
    feuille.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  selNiveau.addEventListener("change", afficherChoix);
  document.getElementById("f-tirer").addEventListener("click", tirer);
  boutonImprimer.addEventListener("click", function () { window.print(); });
  afficherChoix();
})();
