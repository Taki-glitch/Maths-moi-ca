// Interactions des fiches de révision (pages cours/<niveau>/*.html écrites à la main) :
// QCM avec correction immédiate, flashcards, navigation entre chapitres,
// visualisation de fonction affine sur les chapitres de fonctions.

/* ===== Bloc JSON optionnel #course-config (voir README) ===== */
function loadCourseConfig() {
  const tag = document.getElementById("course-config");
  if (!tag) return null;
  try {
    return JSON.parse(tag.textContent);
  } catch (error) {
    console.warn("Configuration de cours invalide (#course-config).", error);
    return null;
  }
}

function renderCourse(data) {
  const liste = (items, tag = "ul") => `<${tag}>${items.map((i) => `<li>${i}</li>`).join("")}</${tag}>`;
  const cours = document.querySelector("section.cours");
  const exos = document.querySelector("section.exercices");
  const qcm = document.querySelector("section.qcm");
  const flash = document.querySelector("section.flashcards");

  if (cours && data.definition) {
    cours.innerHTML = `<h2>Cours</h2>
      <div class="definition">${data.definition}</div>
      ${data.programme ? `<div class="propriete"><strong>Objectif du programme :</strong> ${data.programme}</div>` : ""}
      ${data.pointsClefs ? `<div class="exemple"><strong>Points clés :</strong>${liste(data.pointsClefs)}</div>` : ""}
      ${data.methods ? `<div class="propriete"><strong>Méthode :</strong>${liste(data.methods, "ol")}</div>` : ""}
      ${data.traps ? `<div class="exemple"><strong>Erreurs fréquentes :</strong>${liste(data.traps)}</div>` : ""}`;
  }
  if (exos && data.exercices) {
    exos.innerHTML = `<h2>Exercices d'entraînement</h2>${liste(data.exercices, "ol")}
      <button class="btn" type="button" onclick="toggleCorrection()">Voir / cacher le corrigé</button>
      <div id="correction" class="correction hidden">${liste(data.corrige || [], "ol")}</div>`;
  }
  if (qcm && data.qcm) {
    qcm.innerHTML = `<h2>QCM</h2>${data.qcm
      .map((q, i) => `<fieldset class="question"><legend>${i + 1}. ${q.q}</legend>${q.options
        .map((o) => `<label><input type="radio" name="q${i}" ${o.correct ? 'data-correct="true"' : ""} ${o.explication ? `data-explication="${o.explication.replace(/"/g, "&quot;")}"` : ""}> ${o.text}</label>`)
        .join("<br>")}</fieldset>`)
      .join("")}
      <button class="btn" type="button" onclick="verifierQCM()">Vérifier mes réponses</button>
      <p id="qcm-result" aria-live="polite"></p>`;
  }
  if (flash && data.flashcards) {
    flash.innerHTML = `<h2>Flashcards</h2>${data.flashcards
      .map(([q, r]) => `<div class="flashcard"><p>${q}</p><div class="reponse">${r}</div></div>`)
      .join("")}`;
  }
}

/* ===== QCM ===== */
function verifierQCM() {
  const questions = document.querySelectorAll(".qcm .question");
  let score = 0;
  questions.forEach((q) => {
    const choisi = q.querySelector("input:checked");
    if (choisi && choisi.dataset.correct === "true") score++;
  });
  const total = questions.length;
  const result = document.getElementById("qcm-result");
  if (result) {
    const bilan = score === total
      ? "Bravo, tout est juste !"
      : "Relis le cours pour les questions en rouge, puis réessaie.";
    result.textContent = `Score : ${score} / ${total}. ${bilan}`;
  }
  if (typeof enregistrerScore === "function") enregistrerScore(chapterKey(), score, total);
}

function enableInstantQcmFeedback() {
  document.querySelectorAll(".qcm .question").forEach((question) => {
    if (question.querySelector(".qcm-feedback")) return;
    const feedback = document.createElement("p");
    feedback.className = "qcm-feedback";
    feedback.setAttribute("aria-live", "polite");
    question.appendChild(feedback);
    question.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.addEventListener("change", () => {
        const ok = input.dataset.correct === "true";
        question.classList.remove("is-good", "is-bad");
        question.classList.add(ok ? "is-good" : "is-bad");
        feedback.textContent = ok
          ? "Bonne réponse."
          : `Ce n'est pas ça. ${input.dataset.explication || "Relis la partie du cours qui correspond, puis choisis une autre réponse."}`;
      });
    });
  });
}

function toggleCorrection() {
  document.getElementById("correction")?.classList.toggle("hidden");
}

function chapterKey() {
  return window.location.pathname.replace(/\//g, "-").replace(".html", "");
}

/* ===== Flashcards accessibles au clavier ===== */
function initFlashcards() {
  document.querySelectorAll(".flashcard").forEach((card) => {
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-expanded", "false");
    const basculer = () => {
      card.classList.toggle("show");
      card.setAttribute("aria-expanded", String(card.classList.contains("show")));
    };
    card.addEventListener("click", basculer);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        basculer();
      }
    });
  });
}

/* ===== Navigation chapitre précédent / suivant ===== */
function injectChapterNav() {
  const main = document.querySelector("main");
  const current = document.querySelector(".niveaux-menu .submenu a.current-page");
  if (!main || !current || document.querySelector(".chapter-nav")) return;
  const links = [...current.closest(".submenu").querySelectorAll("a")];
  const i = links.indexOf(current);
  const prev = links[i - 1];
  const next = links[i + 1];
  const nav = document.createElement("nav");
  nav.className = "chapter-nav";
  nav.setAttribute("aria-label", "Chapitre précédent ou suivant");
  nav.innerHTML = `${prev ? `<a class="btn" href="${prev.getAttribute("href")}">← ${prev.textContent}</a>` : "<span></span>"}${next ? `<a class="btn" href="${next.getAttribute("href")}">${next.textContent} →</a>` : "<span></span>"}`;
  main.appendChild(nav);
}

/* ===== Visualisation d'une fonction affine (chapitres de fonctions seulement) ===== */
const PAGES_FONCTIONS = /\/cours\/(3e\/fonctions-affines|2nde\/fonctions)\.html$/;

function renderVisualLab() {
  const cours = document.querySelector("section.cours");
  if (!cours || !PAGES_FONCTIONS.test(window.location.pathname) || document.querySelector(".visual-lab")) return;
  const visual = document.createElement("section");
  visual.className = "bloc visual-lab";
  visual.innerHTML = `
    <h2>Manipuler une fonction affine</h2>
    <p>Fais varier a et b et observe la droite.</p>
    <div class="function-controls">
      <label for="coef-a">a : <input id="coef-a" type="range" min="-5" max="5" step="1" value="1"></label>
      <label for="coef-b">b : <input id="coef-b" type="range" min="-10" max="10" step="1" value="0"></label>
      <p id="function-equation" aria-live="polite"><strong>f(x) = 1x + 0</strong></p>
    </div>
    <canvas id="function-canvas" width="560" height="320" role="img" aria-label="Représentation graphique de la fonction f"></canvas>
    <p id="variation-text" aria-live="polite">Fonction croissante sur ℝ (a > 0).</p>`;
  cours.insertAdjacentElement("afterend", visual);

  const canvas = document.getElementById("function-canvas");
  const ctx = canvas.getContext("2d");
  const inputA = document.getElementById("coef-a");
  const inputB = document.getElementById("coef-b");
  const draw = () => {
    const a = Number(inputA.value);
    const b = Number(inputB.value);
    const { width, height } = canvas;
    const unit = 24;
    const ox = width / 2;
    const oy = height / 2;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#dce6f7";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += unit) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y <= height; y += unit) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    ctx.strokeStyle = "#526a87";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(width, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, height); ctx.stroke();
    ctx.strokeStyle = "#1e6bd6";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, oy - (a * (-ox / unit) + b) * unit);
    ctx.lineTo(width, oy - (a * (ox / unit) + b) * unit);
    ctx.stroke();
    document.getElementById("function-equation").innerHTML = `<strong>f(x) = ${a}x ${b >= 0 ? "+" : "−"} ${Math.abs(b)}</strong>`;
    document.getElementById("variation-text").textContent =
      a > 0 ? "Fonction croissante sur ℝ (a > 0)." : a < 0 ? "Fonction décroissante sur ℝ (a < 0)." : "Fonction constante sur ℝ (a = 0).";
    canvas.setAttribute("aria-label", `Droite représentant f(x) = ${a}x + ${b}`);
  };
  inputA.addEventListener("input", draw);
  inputB.addEventListener("input", draw);
  draw();
}

/* ===== Initialisation ===== */
document.addEventListener("DOMContentLoaded", () => {
  if (!window.location.pathname.includes("/cours/")) return;
  const data = loadCourseConfig();
  if (data) renderCourse(data);
  enableInstantQcmFeedback();
  initFlashcards();
  renderVisualLab();
  if (document.querySelector(".niveaux-menu")) injectChapterNav();
  else document.addEventListener("mmc:menu-pret", injectChapterNav, { once: true });
});
