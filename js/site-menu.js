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

    menu.filter(function (n) { return n.groupe === "mes-classes"; }).forEach(function (n) { ajouterNiveau(n, ul); });

    var autres = menu.filter(function (n) { return n.groupe !== "mes-classes"; });
    if (autres.length) {
      var li = document.createElement("li");
      li.className = "has-submenu autres-niveaux";
      var bouton = document.createElement("a");
      bouton.href = root + "index.html#autres-niveaux";
      bouton.textContent = "Autres niveaux";
      li.appendChild(bouton);
      var sub = document.createElement("ul");
      sub.className = "submenu";
      autres.forEach(function (n) {
        var cli = document.createElement("li");
        var ca = document.createElement("a");
        ca.href = root + "niveaux/" + n.slug + ".html";
        ca.textContent = n.label;
        cli.appendChild(ca);
        sub.appendChild(cli);
      });
      li.appendChild(sub);
      ul.appendChild(li);
    }

    nav.appendChild(ul);
    holder.replaceWith(nav);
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
