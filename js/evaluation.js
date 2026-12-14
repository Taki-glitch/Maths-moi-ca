// Page « Prépare ton évaluation » : compte à rebours et auto-évaluation des capacités
// (gardée dans ce navigateur, clé mmc-eval-<niveau>-<chapitre>).
(function () {
  var compte = document.querySelector(".evaluation-compte");
  if (compte) {
    var auj = new Date();
    var j = new Date(compte.dataset.date + "T00:00:00");
    var d0 = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate());
    var n = Math.round((j - d0) / 86400000);
    compte.textContent = n > 1 ? "C'est dans " + n + " jours." : n === 1 ? "C'est demain : relis l'essentiel et dors bien !" : n === 0 ? "C'est aujourd'hui. Bon courage !" : "";
  }

  var bloc = document.querySelector(".evaluation-capacites");
  if (!bloc) return;
  var cle = bloc.dataset.cle;
  var etat;
  try { etat = JSON.parse(localStorage.getItem(cle) || "{}"); } catch (e) { etat = {}; }
  var lignes = [].slice.call(bloc.querySelectorAll(".evaluation-liste li"));
  var resume = bloc.querySelector(".evaluation-resume");

  function afficher() {
    var oui = 0, bof = 0;
    lignes.forEach(function (li) {
      var v = etat[li.dataset.i];
      li.className = v ? "eval-" + v : "";
      [].forEach.call(li.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); });
      if (v === "oui") oui++;
      if (v === "bof") bof++;
    });
    var reste = lignes.length - oui - bof;
    resume.textContent = !oui && !bof ? "" :
      oui + " / " + lignes.length + " acquis." + (bof ? (bof > 1 ? " Commence tes révisions par les " + bof + " lignes « À revoir »." : " Commence tes révisions par la ligne « À revoir ».") : "") +
      (reste ? " " + reste + " ligne" + (reste > 1 ? "s" : "") + " sans réponse." : "");
  }
  lignes.forEach(function (li) {
    [].forEach.call(li.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        etat[li.dataset.i] = etat[li.dataset.i] === b.dataset.v ? undefined : b.dataset.v;
        try { localStorage.setItem(cle, JSON.stringify(etat)); } catch (e) { /* navigation privée */ }
        afficher();
      });
    });
  });
  afficher();
})();
