function enregistrerScore(chapitre, score, total) {
  let progression = JSON.parse(localStorage.getItem("progressionMaths")) || {};

  progression[chapitre] = {
    score: score,
    total: total,
    date: new Date().toLocaleDateString()
  };

  localStorage.setItem("progressionMaths", JSON.stringify(progression));
}

(function activerRenduMaths() {
  if (window.MathJax) return;

  window.MathJax = {
    tex: {
      inlineMath: [['$', '$'], ['\\(', '\\)']],
      displayMath: [['$$', '$$'], ['\\[', '\\]']]
    },
    options: {
      skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
    },
    startup: {
      // Prévient js/qcm.js que MathJax est prêt (rendu des questions du QCM).
      pageReady: function () {
        return MathJax.startup.defaultPageReady().then(function () {
          document.dispatchEvent(new Event('mmc:mathjax-pret'));
        });
      }
    }
  };

  const script = document.createElement('script');
  script.src = (document.currentScript ? document.currentScript.src.replace(/js\/[^\/]*$/, '') : '') + 'lib/mathjax/tex-chtml.js';
  script.async = true;
  script.id = 'mathjax-script';
  document.head.appendChild(script);
})();
