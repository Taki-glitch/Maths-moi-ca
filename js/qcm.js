// QCM des chapitres générés (section #qcm des pages cours/<niveau>/<chapitre>.html).
// Les questions viennent de _contenus/<niveau>/<chapitre>/qcm.json et sont écrites
// par scripts/build.mjs dans un bloc <script type="application/json" class="quiz-data">.
//
// Déroulement : l'élève choisit une réponse puis valide.
//  - bonne réponse : explication de la règle ;
//  - mauvaise réponse : explication ciblée sur l'erreur commise, puis un second essai ;
//  - second échec : la bonne réponse et l'explication s'affichent.
// Le score compte les réponses justes du premier coup. Le meilleur score est gardé
// dans le navigateur (localStorage), rien n'est envoyé ailleurs.
(function () {
  "use strict";

  function melanger(t) {
    const a = t.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function typeset(el) {
    const mj = window.MathJax;
    if (mj && mj.startup && mj.startup.promise) mj.startup.promise.then(() => mj.typesetPromise([el])).catch(() => {});
    else document.addEventListener("mmc:mathjax-pret", () => typeset(el), { once: true });
  }

  function lireMeilleur(cle) {
    try { return JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) { return null; }
  }
  function ecrireMeilleur(cle, v) {
    try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* navigation privée */ }
  }

  // Révision espacée (« À revoir aujourd'hui » dans Mon bilan) : une question ratée revient
  // le lendemain ; réussie du premier coup, elle revient après 3, 7 puis 15 jours, puis sort de la liste.
  const DELAIS = [1, 3, 7, 15];
  function jourPlus(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function cleQuestion(q) {
    let h = 0;
    for (const c of q.q + q.bonne) h = (h * 31 + c.charCodeAt(0)) | 0;
    return (h >>> 0).toString(36);
  }
  function noterRevision(qcm, q, juste) {
    let r;
    try { r = JSON.parse(localStorage.getItem("mmc-revoir") || "{}"); } catch (e) { r = {}; }
    const id = `${qcm}:${cleQuestion(q)}`;
    const it = r[id];
    if (!juste) {
      const titre = (document.querySelector("header h1") || {}).textContent || document.title;
      r[id] = { qcm, page: location.pathname.split("/").slice(-3).join("/"), titre: titre.trim(), q: q.q, bonne: q.bonne, pieges: q.pieges, explication: q.explication, boite: 0, due: jourPlus(1) };
    } else if (it) {
      it.boite++;
      if (it.boite >= DELAIS.length) delete r[id];
      else it.due = jourPlus(DELAIS[it.boite]);
    } else return;
    try { localStorage.setItem("mmc-revoir", JSON.stringify(r)); } catch (e) { /* navigation privée */ }
  }
  window.MMC_REVISION = { noter: noterRevision, jourPlus: jourPlus, DELAIS: DELAIS };

  function monter(el) {
    let questions;
    try {
      questions = JSON.parse(el.querySelector(".quiz-data").textContent);
    } catch (e) {
      el.innerHTML = "<p>Le QCM n'a pas pu être chargé.</p>";
      return;
    }
    const cle = `mmc-qcm-${el.dataset.qcm}`;
    const zone = document.createElement("div");
    el.appendChild(zone);
    let etat;

    function choixDe(q) {
      return melanger([{ t: q.bonne, ok: true }, ...q.pieges.map(([t], p) => ({ t, p }))]);
    }

    function afficherBilan() {
      const bilan = zone.querySelector(".quiz-bilan");
      const n = etat.ordre.length;
      if (etat.finies < n) {
        bilan.textContent = `${etat.finies} question${etat.finies > 1 ? "s" : ""} sur ${n} terminée${etat.finies > 1 ? "s" : ""}.`;
        return;
      }
      const ancien = lireMeilleur(cle);
      const record = !ancien || etat.score > ancien.score;
      // Meilleur score, plus le dernier score et sa date pour la page « Mon bilan ».
      ecrireMeilleur(cle, {
        score: record ? etat.score : ancien.score,
        total: record ? n : ancien.total,
        dernier: etat.score,
        dernierTotal: n,
        d: new Date().toISOString().slice(0, 10),
      });
      const message = etat.score === n
        ? "Bravo, tout est juste du premier coup !"
        : etat.score >= Math.ceil(n * 0.7)
          ? "C'est bien. Relis les explications des questions ratées, puis recommence."
          : "Relis le cours, puis recommence : les questions et les réponses seront mélangées.";
      bilan.innerHTML = `<strong>Score : ${etat.score} / ${n}</strong> réponses justes du premier coup. ${message}` +
        (ancien && !record ? ` <span class="quiz-record">Ton meilleur score : ${ancien.score} / ${ancien.total}.</span>` : "");
      if (typeof window.enregistrerScore === "function") window.enregistrerScore(cle, etat.score, n);
    }

    function demarrer() {
      etat = { ordre: melanger(questions.map((_, i) => i)), score: 0, finies: 0 };
      const ancien = lireMeilleur(cle);
      zone.innerHTML = `
        ${ancien ? `<p class="quiz-record">Ton meilleur score : ${ancien.score} / ${ancien.total}.</p>` : ""}
        <ol class="quiz-liste">${etat.ordre.map((qi, k) => {
          const q = questions[qi];
          const choix = choixDe(q);
          const nom = `${el.dataset.qcm}-q${k}`;
          return `<li class="quiz-q" data-k="${k}">
            <fieldset>
              <legend><span class="quiz-num">Question ${k + 1}.</span> ${q.q}</legend>
              <div class="quiz-choix">${choix.map((c, j) => `
                <label><input type="radio" name="${nom}" value="${j}"${c.ok ? ' data-ok="1"' : ` data-p="${c.p}"`}> <span>${c.t}</span></label>`).join("")}
              </div>
            </fieldset>
            <button type="button" class="btn quiz-valider">Valider</button>
            <div class="quiz-retour" aria-live="polite"></div>
          </li>`;
        }).join("")}</ol>
        <p class="quiz-bilan" aria-live="polite"></p>
        <p><button type="button" class="btn-secondaire quiz-recommencer">Recommencer (questions mélangées)</button></p>`;

      zone.querySelectorAll(".quiz-q").forEach((li) => {
        const k = Number(li.dataset.k);
        const q = questions[etat.ordre[k]];
        const choixMelanges = [...li.querySelectorAll("input")];
        let essais = 0;
        const bouton = li.querySelector(".quiz-valider");
        const retour = li.querySelector(".quiz-retour");

        function terminer(juste) {
          li.classList.add(juste ? "is-good" : "is-bad");
          choixMelanges.forEach((inp) => { inp.disabled = true; });
          bouton.hidden = true;
          if (juste && essais === 1) etat.score++;
          noterRevision(el.dataset.qcm, q, juste && essais === 1);
          etat.finies++;
          afficherBilan();
        }

        bouton.addEventListener("click", () => {
          const coche = choixMelanges.find((inp) => inp.checked);
          if (!coche) {
            retour.className = "quiz-retour ko";
            retour.textContent = "Choisis d'abord une réponse.";
            return;
          }
          essais++;
          const label = coche.parentElement;
          if (coche.dataset.ok) {
            label.classList.add("choix-juste");
            retour.className = "quiz-retour ok";
            retour.innerHTML = `<p><strong>${essais === 1 ? "Bonne réponse !" : "Bonne réponse, au second essai."}</strong></p><p class="quiz-expl">${q.explication}</p>`;
            terminer(true);
          } else {
            label.classList.add("choix-faux");
            coche.disabled = true;
            coche.checked = false;
            const pourquoi = q.pieges[Number(coche.dataset.p)][1];
            if (essais === 1) {
              retour.className = "quiz-retour ko";
              retour.innerHTML = `<p><strong>Ce n'est pas ça.</strong> ${pourquoi}</p><p>Choisis une autre réponse.</p>`;
            } else {
              const bonne = choixMelanges.find((inp) => inp.dataset.ok);
              bonne.parentElement.classList.add("choix-juste");
              retour.className = "quiz-retour ko";
              retour.innerHTML = `<p><strong>Ce n'est toujours pas ça.</strong> ${pourquoi}</p><p class="quiz-expl"><strong>La bonne réponse est surlignée en vert.</strong> ${q.explication}</p>`;
              terminer(false);
            }
          }
          typeset(retour);
        });
      });

      zone.querySelector(".quiz-recommencer").addEventListener("click", () => {
        demarrer();
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      typeset(zone);
    }

    demarrer();
  }

  function init() {
    document.querySelectorAll(".quiz[data-qcm]").forEach(monter);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
