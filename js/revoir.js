// « À revoir aujourd'hui » : révision espacée des questions de QCM ratées.
// Les questions sont gardées par js/qcm.js dans localStorage (clé mmc-revoir) avec leur
// prochaine date de révision. Sur la page Mon bilan (#revoir), on les repose une par une ;
// sur l'accueil (#revoir-bandeau), on annonce seulement combien sont à revoir.
(function () {
  var DELAIS = [1, 3, 7, 15];
  function aujourdhui(n) {
    var d = new Date();
    d.setDate(d.getDate() + (n || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function lire() {
    try { return JSON.parse(localStorage.getItem("mmc-revoir") || "{}"); } catch (e) { return {}; }
  }
  function ecrire(r) {
    try { localStorage.setItem("mmc-revoir", JSON.stringify(r)); } catch (e) { /* navigation privée */ }
  }
  function aRevoir(r) {
    var auj = aujourdhui();
    return Object.keys(r).filter(function (k) { return r[k].due <= auj; })
      .sort(function (a, b) { return r[a].due < r[b].due ? -1 : 1; });
  }
  function melanger(t) {
    for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = t[i]; t[i] = t[j]; t[j] = x; }
    return t;
  }
  function typeset(el) {
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([el]).catch(function () {});
  }
  function pluriel(n, mot) { return n + " " + mot + (n > 1 ? "s" : ""); }

  // Accueil : un bandeau seulement s'il y a quelque chose à revoir.
  var bandeau = document.getElementById("revoir-bandeau");
  if (bandeau) {
    var n = aRevoir(lire()).length;
    if (n) {
      bandeau.innerHTML = '<a class="button-link revoir-lien" href="bilan.html#revoir">À revoir aujourd’hui : ' + pluriel(n, "question") + "</a>";
      bandeau.hidden = false;
    }
  }

  var zone = document.getElementById("revoir");
  if (!zone) return;
  var racine = zone.dataset.racine || "";

  function accueil() {
    var r = lire();
    var dues = aRevoir(r);
    var total = Object.keys(r).length;
    var prochaines = Object.keys(r).map(function (k) { return r[k].due; }).filter(function (d) { return d > aujourdhui(); }).sort();
    var html = "<h2>À revoir aujourd’hui</h2>";
    if (dues.length) {
      html += "<p>" + pluriel(dues.length, "question") + " de QCM " + (dues.length > 1 ? "ratées" : "ratée") +
        " reviennent aujourd’hui. Réussies du premier coup, elles reviendront dans quelques jours pour bien s’en souvenir, puis disparaîtront de la liste.</p>" +
        '<p><button type="button" class="btn revoir-go">Commencer la révision</button></p>';
    } else if (total) {
      html += "<p>Rien à revoir aujourd’hui. " + pluriel(total, "question") + " en attente : la prochaine revient le " +
        prochaines[0].split("-").reverse().slice(0, 2).join("/") + ".</p>";
    } else {
      html += "<p>Quand tu rates une question de QCM, elle revient ici le lendemain, puis quelques jours plus tard, jusqu’à ce que tu la réussisses du premier coup plusieurs fois.</p>";
    }
    zone.innerHTML = html;
    var go = zone.querySelector(".revoir-go");
    if (go) go.addEventListener("click", function () { session(dues); });
  }

  function session(cles) {
    var i = 0, reussies = 0;
    function suivante() {
      if (i >= cles.length) {
        zone.innerHTML = "<h2>À revoir aujourd’hui</h2><p><strong>Révision terminée : " + reussies + " / " + cles.length +
          " du premier coup.</strong> " + (reussies === cles.length ? "Bravo !" : "Les questions ratées reviendront demain.") + "</p>" +
          '<p><button type="button" class="btn-secondaire revoir-fin">Revenir au bilan</button></p>';
        zone.querySelector(".revoir-fin").addEventListener("click", accueil);
        if (window.MMC_BILAN_RAFRAICHIR) window.MMC_BILAN_RAFRAICHIR();
        return;
      }
      var r = lire();
      var it = r[cles[i]];
      if (!it) { i++; suivante(); return; }
      var choix = melanger([{ t: it.bonne, ok: true }].concat(it.pieges.map(function (p, k) { return { t: p[0], p: k }; })));
      var nom = "revoir-q" + i;
      zone.innerHTML = "<h2>À revoir aujourd’hui <span class=\"muted\">(" + (i + 1) + " / " + cles.length + ")</span></h2>" +
        '<p class="revoir-source">' + '<a href="' + racine + it.page + '#qcm">' + it.titre.replace(/</g, "&lt;") + "</a></p>" +
        '<div class="quiz"><fieldset><legend>' + it.q + '</legend><div class="quiz-choix">' +
        choix.map(function (c, j) {
          return '<label><input type="radio" name="' + nom + '" value="' + j + '"' + (c.ok ? ' data-ok="1"' : ' data-p="' + c.p + '"') + "> <span>" + c.t + "</span></label>";
        }).join("") + '</div></fieldset><button type="button" class="btn quiz-valider">Valider</button><div class="quiz-retour" aria-live="polite"></div></div>';
      var inputs = [].slice.call(zone.querySelectorAll("input"));
      var bouton = zone.querySelector(".quiz-valider");
      var retour = zone.querySelector(".quiz-retour");
      var essais = 0;
      function finir(juste) {
        inputs.forEach(function (x) { x.disabled = true; });
        var r2 = lire();
        var e = r2[cles[i]];
        if (e) {
          if (juste) {
            e.boite++;
            if (e.boite >= DELAIS.length) delete r2[cles[i]];
            else e.due = aujourdhui(DELAIS[e.boite]);
          } else {
            e.boite = 0;
            e.due = aujourdhui(1);
          }
          ecrire(r2);
        }
        if (juste) reussies++;
        bouton.textContent = i + 1 < cles.length ? "Question suivante" : "Terminer";
        bouton.onclick = function () { i++; suivante(); zone.scrollIntoView({ block: "start" }); };
      }
      bouton.onclick = function () {
        var coche = inputs.filter(function (x) { return x.checked; })[0];
        if (!coche) { retour.className = "quiz-retour ko"; retour.textContent = "Choisis d’abord une réponse."; return; }
        essais++;
        if (coche.dataset.ok) {
          coche.parentElement.classList.add("choix-juste");
          retour.className = "quiz-retour ok";
          retour.innerHTML = "<p><strong>" + (essais === 1 ? "Bonne réponse !" : "Bonne réponse, au second essai.") + "</strong></p><p class=\"quiz-expl\">" + it.explication + "</p>";
          finir(essais === 1);
        } else {
          coche.parentElement.classList.add("choix-faux");
          coche.disabled = true;
          coche.checked = false;
          var pourquoi = it.pieges[Number(coche.dataset.p)][1];
          if (essais === 1) {
            retour.className = "quiz-retour ko";
            retour.innerHTML = "<p><strong>Ce n’est pas ça.</strong> " + pourquoi + "</p><p>Choisis une autre réponse.</p>";
          } else {
            inputs.filter(function (x) { return x.dataset.ok; })[0].parentElement.classList.add("choix-juste");
            retour.className = "quiz-retour ko";
            retour.innerHTML = "<p><strong>Ce n’est toujours pas ça.</strong> " + pourquoi + "</p><p class=\"quiz-expl\"><strong>La bonne réponse est surlignée en vert.</strong> " + it.explication + "</p>";
            finir(false);
          }
        }
        typeset(retour);
      };
      typeset(zone);
    }
    suivante();
  }

  accueil();
  if (location.hash === "#revoir") zone.scrollIntoView({ block: "start" });
})();
