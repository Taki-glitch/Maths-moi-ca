// Affichage des formules (LaTeX) avec MathJax 3.2.2, hébergé dans lib/mathjax/ (pas de serveur externe : marche hors ligne).
window.MathJax = {
  tex: {
    inlineMath: [["\\(", "\\)"], ["$", "$"]],
    displayMath: [["\\[", "\\]"], ["$$", "$$"]],
  },
  options: { skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"] },
  startup: {
    pageReady: function () {
      return MathJax.startup.defaultPageReady().then(function () {
        document.dispatchEvent(new Event("mmc:mathjax-pret"));
      });
    },
  },
};
(function () {
  var s = document.createElement("script");
  s.src = (document.currentScript ? document.currentScript.src.replace(/js\/[^\/]*$/, '') : '') + 'lib/mathjax/tex-chtml.js';
  s.async = true;
  s.id = "mathjax-script";
  document.head.appendChild(s);
})();
