// Interactions des pages chapitres générées (questions flash, coups de pouce).
(function () {
  // Questions flash : afficher / masquer chaque réponse.
  document.querySelectorAll(".flash-q button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var rep = document.getElementById(btn.getAttribute("aria-controls"));
      var ouvert = btn.getAttribute("aria-expanded") === "true";
      rep.hidden = ouvert;
      btn.setAttribute("aria-expanded", String(!ouvert));
      btn.textContent = ouvert ? "Voir la réponse" : "Cacher la réponse";
    });
  });

  // Lien direct vers une séance (#seance-2) : on ouvre et on fait défiler.
  if (location.hash) {
    var cible = document.querySelector(location.hash);
    if (cible) cible.scrollIntoView();
  }
})();

// Navigation vers le chapitre précédent / suivant (d'après le menu).
(function () {
  function nav() {
    var current = document.querySelector(".niveaux-menu .submenu a.current-page");
    var main = document.querySelector("main");
    if (!current || !main || document.querySelector(".chapter-nav")) return;
    var links = Array.prototype.slice.call(current.closest(".submenu").querySelectorAll("a"));
    var i = links.indexOf(current);
    var lien = function (a, sens) {
      return a ? '<a class="btn" href="' + a.getAttribute("href") + '">' + (sens < 0 ? "← " : "") + a.textContent + (sens > 0 ? " →" : "") + "</a>" : "<span></span>";
    };
    var n = document.createElement("nav");
    n.className = "chapter-nav";
    n.setAttribute("aria-label", "Chapitre précédent ou suivant");
    n.innerHTML = lien(links[i - 1], -1) + lien(links[i + 1], 1);
    main.appendChild(n);
  }
  if (document.querySelector(".niveaux-menu")) nav();
  else document.addEventListener("mmc:menu-pret", nav, { once: true });
})();
