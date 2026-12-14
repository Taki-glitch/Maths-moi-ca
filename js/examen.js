// Préparation aux examens (brevet, épreuve anticipée) : sujet blanc chronométré.
// Partie 1 : questions d'automatismes tirées des générateurs de js/exercices.js,
// corrigées automatiquement à la fin. Partie 2 : exercices de rédaction (données de
// la page), faits sur papier puis auto-évalués avec le corrigé, question par question.
// Les notes obtenues restent dans le navigateur (localStorage « mmc-examen-<cle> »).
(function () {
  "use strict";
  const racine = document.getElementById("examen");
  if (!racine) return;
  let C;
  try { C = JSON.parse(document.getElementById("examen-data").textContent); } catch (e) { return; }
  const X = window.MMC_EXERCICES;
  if (!X) return;

  const fr = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
  const melanger = (t) => { const a = t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cle = "mmc-examen-" + C.cle;
  const lireHisto = () => { try { return JSON.parse(localStorage.getItem(cle) || "[]"); } catch (e) { return []; } };

  // Choisit des exercices de thèmes différents dont le total fait exactement les points de la partie 2.
  function choisirExercices() {
    const ex = C.partie2.exercices;
    for (let essai = 0; essai < 200; essai++) {
      const pris = [], themes = new Set();
      let total = 0;
      for (const e of melanger(ex)) {
        if (themes.has(e.theme) || total + e.points > C.partie2.points) continue;
        pris.push(e); themes.add(e.theme); total += e.points;
        if (total === C.partie2.points) return pris;
      }
    }
    return ex.slice(0, 3);
  }

  function minuteur(el, minutes, fin) {
    let reste = minutes * 60;
    const aff = () => { el.textContent = `${Math.floor(reste / 60)} min ${String(reste % 60).padStart(2, "0")} s`; el.classList.toggle("bientot", reste <= 120); };
    aff();
    const id = setInterval(() => { reste--; aff(); if (reste <= 0) { clearInterval(id); fin(true); } }, 1000);
    return () => clearInterval(id);
  }

  // Pendant un sujet blanc, on cache les exercices corrigés et la série de la page.
  const enCours = (oui) => document.body.classList.toggle("examen-en-cours", oui);

  function accueil() {
    enCours(false);
    const h = lireHisto();
    racine.innerHTML = `<p>${C.intro}</p>
      <ul class="examen-parties">
        <li><strong>Partie 1 – automatismes</strong> : ${C.partie1.n} questions, ${C.partie1.minutes} min, ${C.partie1.points} points, ${C.partie1.calculatrice ? "calculatrice autorisée" : "sans calculatrice"}. Corrigée automatiquement.</li>
        <li><strong>Partie 2 – exercices</strong> : ${C.partie2.minutes} min, ${C.partie2.points} points, ${C.partie2.calculatrice ? "calculatrice autorisée" : "sans calculatrice"}. Rédige sur une copie, puis corrige-toi avec le corrigé détaillé.</li>
      </ul>
      <p><button type="button" class="btn" data-act="go">Commencer un sujet blanc</button>
      <button type="button" class="btn btn-secondaire" data-act="p1">Faire seulement la partie 1</button></p>
      ${h.length ? `<h3>Mes sujets blancs</h3><ul class="examen-histo">${h.slice(-5).reverse().map((x) => `<li>${x.d.split("-").reverse().join("/")} : <strong>${fr(x.note)} / ${x.sur}</strong>${x.p1 != null ? ` (partie 1 : ${fr(x.p1)} / ${C.partie1.points})` : ""}</li>`).join("")}</ul>` : ""}`;
    racine.querySelector('[data-act="go"]').addEventListener("click", () => partie1(true));
    racine.querySelector('[data-act="p1"]').addEventListener("click", () => partie1(false));
  }

  function partie1(complet) {
    enCours(true);
    const qs = [];
    const ids = melanger(C.partie1.gens);
    for (let i = 0; i < C.partie1.n; i++) qs.push(X.creerQuestion([ids[i % ids.length]], C.partie1.niveau || "vert"));
    racine.innerHTML = `<div class="examen-barre"><strong>Partie 1 – automatismes</strong><span class="examen-temps" role="timer" aria-live="off"></span></div>
      <p class="consigne">${C.partie1.calculatrice ? "" : "Sans calculatrice. "}Réponds directement, sans justifier. Tu verras la correction à la fin de la partie.</p>
      <form class="examen-p1" novalidate><ol>${qs.map((q, i) => `<li class="examen-q" data-i="${i}"><div class="auto-enonce">${q.enonce}</div>${X.champsHTML(q, `p1q${i}`)}</li>`).join("")}</ol>
      <p><button type="submit" class="btn">J'ai fini la partie 1</button></p></form>`;
    X.typeset(racine);
    const form = racine.querySelector("form");
    let stop;
    const finir = () => {
      stop();
      let justes = 0;
      qs.forEach((q, i) => {
        const li = form.querySelector(`[data-i="${i}"]`);
        const ok = X.verifier(q, li, `p1q${i}`).every((r) => r === true);
        if (ok) justes++;
        li.classList.add(ok ? "is-good" : "is-bad");
        li.insertAdjacentHTML("beforeend", `<div class="auto-correction"><strong>${ok ? "Juste." : "Faux."}</strong> ${X.couper(q.correction)}</div>`);
        li.querySelectorAll("input").forEach((x) => (x.disabled = true));
      });
      const note = (justes / qs.length) * C.partie1.points;
      form.querySelector('button[type="submit"]').remove();
      form.insertAdjacentHTML("afterbegin", `<p class="examen-note">Partie 1 : ${justes} réponse${justes > 1 ? "s" : ""} juste${justes > 1 ? "s" : ""} sur ${qs.length}, soit <strong>${fr(note)} / ${C.partie1.points}</strong>.</p>`);
      form.insertAdjacentHTML("beforeend", complet
        ? `<p><button type="button" class="btn" data-act="p2">Passer à la partie 2</button></p>`
        : `<p><button type="button" class="btn" data-act="retour">Retour</button></p>`);
      X.typeset(form);
      if (complet) form.querySelector('[data-act="p2"]').addEventListener("click", () => partie2(note));
      else {
        enregistrer({ p1: note, note, sur: C.partie1.points });
        form.querySelector('[data-act="retour"]').addEventListener("click", accueil);
      }
      racine.scrollIntoView({ behavior: "smooth" });
    };
    stop = minuteur(racine.querySelector(".examen-temps"), C.partie1.minutes, finir);
    form.addEventListener("submit", (e) => { e.preventDefault(); finir(); });
  }

  function exerciceHTML(e, k, avecCorrige) {
    return `<section class="examen-exo"><h3>Exercice ${k + 1} <span class="muted">(${e.points} points)</span> – ${e.titre}</h3>
      ${e.contexte}
      <ol class="examen-questions">${e.questions.map((q, j) => `<li>${q.q}${avecCorrige ? `
        <div class="auto-correction"><strong>Corrigé.</strong> ${q.corrige}</div>
        <label class="examen-auto"><input type="checkbox" data-pts="${q.points}"> J'ai réussi cette question (${q.points} pt${q.points > 1 ? "s" : ""})</label>` : ""}</li>`).join("")}</ol></section>`;
  }

  function partie2(noteP1) {
    const exos = choisirExercices();
    racine.innerHTML = `<div class="examen-barre"><strong>Partie 2 – exercices</strong><span class="examen-temps" role="timer" aria-live="off"></span></div>
      <p class="consigne">${C.partie2.calculatrice ? "Calculatrice autorisée." : "Sans calculatrice."} Rédige sur une copie en justifiant tes réponses. Quand tu as fini (ou à la fin du temps), affiche le corrigé.</p>
      ${exos.map((e, k) => exerciceHTML(e, k, false)).join("")}
      <p><button type="button" class="btn" data-act="fin">J'ai fini : voir le corrigé</button></p>`;
    X.typeset(racine);
    racine.scrollIntoView({ behavior: "smooth" });
    let stop;
    const corriger = () => {
      stop();
      racine.innerHTML = `<div class="examen-barre"><strong>Corrigé de la partie 2</strong></div>
        <p class="consigne">Compare ta copie au corrigé. Coche chaque question réussie (réponse juste et justifiée).</p>
        ${exos.map((e, k) => exerciceHTML(e, k, true)).join("")}
        <p class="examen-note" aria-live="polite"></p>
        <p><button type="button" class="btn" data-act="noter">Calculer ma note</button></p>`;
      X.typeset(racine);
      racine.querySelector('[data-act="noter"]').addEventListener("click", (ev) => {
        let p2 = 0;
        racine.querySelectorAll(".examen-auto input:checked").forEach((x) => (p2 += Number(x.dataset.pts)));
        const note = noteP1 + p2, sur = C.partie1.points + C.partie2.points;
        racine.querySelector(".examen-note").innerHTML = `Partie 1 : ${fr(noteP1)} / ${C.partie1.points} · Partie 2 : ${p2} / ${C.partie2.points} · <strong>Note : ${fr(note)} / ${sur}</strong>`;
        enregistrer({ p1: noteP1, note, sur });
        ev.target.outerHTML = `<button type="button" class="btn" data-act="retour">Terminer</button>`;
        racine.querySelector('[data-act="retour"]').addEventListener("click", accueil);
      });
    };
    stop = minuteur(racine.querySelector(".examen-temps"), C.partie2.minutes, corriger);
    racine.querySelector('[data-act="fin"]').addEventListener("click", corriger);
  }

  function enregistrer(r) {
    try {
      const h = lireHisto();
      h.push(Object.assign({ d: new Date().toISOString().slice(0, 10) }, r));
      localStorage.setItem(cle, JSON.stringify(h.slice(-20)));
    } catch (e) { /* navigation privée */ }
  }

  accueil();
})();
