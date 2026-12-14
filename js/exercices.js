/* Exercices autocorrigés et séries de questions flash.
 *
 * Chaque générateur reçoit un niveau de difficulté ("vert", "bleu" ou "rouge")
 * et renvoie une question :
 *   { enonce, champs: [{ label, rep, type?, choix?, tol? }], aide, correction }
 *   - type "nombre" (par défaut) : rep est un nombre ; l'élève peut écrire 3,5 ou 7/4.
 *   - type "ensemble" : rep est une liste de nombres, dans n'importe quel ordre.
 *   - type "choix" : rep est l'un des libellés de choix.
 * Les formules sont écrites en LaTeX entre \( \) et affichées par MathJax.
 *
 * Utilisation dans une page :
 *   <div class="auto" data-generateurs="3e/equation,3e/produit-nul"></div>
 *   <div class="serie-flash" data-generateurs="..." data-nombre="10"></div>
 */
(function () {
  "use strict";

  // ---------- Outils ----------
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const rnz = (a, b) => { let n; do n = ri(a, b); while (n === 0); return n; };
  const pick = (t) => t[Math.floor(Math.random() * t.length)];
  const arrondi = (x, d = 10) => Math.round(x * 10 ** d) / 10 ** d;
  const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };

  // Écriture française d'un nombre (texte).
  function fr(x) {
    const s = String(arrondi(x, 8)).replace(".", ",");
    const [e, d] = s.split(",");
    const neg = e.startsWith("-");
    const ent = (neg ? e.slice(1) : e).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return (neg ? "−" : "") + ent + (d ? "," + d : "");
  }
  // Écriture d'un nombre dans une formule LaTeX.
  function tx(x) {
    const s = String(arrondi(x, 8));
    const [e, d] = s.split(".");
    const neg = e.startsWith("-");
    const ent = (neg ? e.slice(1) : e).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
    return (neg ? "-" : "") + ent + (d ? "{,}" + d : "");
  }
  // Nombre entre parenthèses s'il est négatif.
  const par = (x) => (x < 0 ? `(${tx(x)})` : tx(x));
  // Fraction irréductible en LaTeX.
  function frac(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = pgcd(n, d) || 1; n /= g; d /= g;
    if (d === 1) return tx(n);
    return (n < 0 ? "-" : "") + `\\dfrac{${Math.abs(n)}}{${d}}`;
  }
  // Expression a x + b (LaTeX), en gérant 1, -1 et 0.
  function lin(a, b, v = "x") {
    let s = "";
    if (a === 1) s = v; else if (a === -1) s = "-" + v; else if (a !== 0) s = tx(a) + v;
    if (b !== 0) s += s ? (b > 0 ? " + " : " - ") + tx(Math.abs(b)) : tx(b);
    return s || "0";
  }
  // Trinôme a x² + b x + c (LaTeX).
  function tri(a, b, c, v = "x") {
    const termes = [[a, v + "^2"], [b, v], [c, ""]].filter(([k]) => k !== 0);
    if (!termes.length) return "0";
    return termes.map(([k, m], i) => {
      const abs = Math.abs(k);
      const coef = m && abs === 1 ? "" : tx(abs);
      const signe = i === 0 ? (k < 0 ? "-" : "") : (k < 0 ? " - " : " + ");
      return signe + coef + m;
    }).join("");
  }
  const m = (s) => `\\(${s}\\)`; // formule en ligne
  const M = (s) => `\\[${s}\\]`; // formule centrée

  // Lecture de la réponse de l'élève : « 3,5 », « -7/4 », « x = 2 », « 25 % ».
  function lireNombre(txt) {
    if (txt == null) return null;
    let s = String(txt).replace(/[\s  ]/g, "").replace(/−/g, "-").replace(/,/g, ".")
      .replace(/^[a-zA-Z]+=/, "").replace(/%$/, "").replace(/€$|cm²?$|m²?$|°$/, "");
    if (!s) return null;
    const f = s.match(/^([-+]?\d*\.?\d+)\/([-+]?\d*\.?\d+)$/);
    if (f) { const d = Number(f[2]); return d === 0 ? null : Number(f[1]) / d; }
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    return Number(s);
  }
  const egal = (a, b, tol) => Math.abs(a - b) <= (tol ?? 1e-6);

  // ---------- Générateurs ----------
  const G = {};

  // ===== 3e =====
  G["3e/puissances"] = (niv) => {
    if (niv === "vert") {
      const a = ri(2, 5), n = ri(2, a === 2 ? 6 : 4), neg = Math.random() < 0.3;
      const base = neg ? -a : a, val = base ** n;
      return {
        enonce: `Calcule ${m(`${neg ? `(${base})` : base}^{${n}}`)}.`,
        champs: [{ label: "Résultat", rep: val }],
        aide: `${m(`a^{${n}}`)} est le produit de ${n} facteurs égaux à ${m("a")}. Avec une base négative, le résultat est positif si le nombre de facteurs est pair.`,
        correction: `${m(`${neg ? `(${base})` : base}^{${n}} = ${Array(n).fill(neg ? `(${base})` : base).join(" \\times ")} = ${tx(val)}`)}`,
      };
    }
    if (niv === "bleu") {
      const p = rnz(-5, 6), q = rnz(-5, 6), op = pick(["×", "÷"]);
      const r = op === "×" ? p + q : p - q;
      const expr = op === "×" ? `10^{${p}} \\times 10^{${q}}` : `\\dfrac{10^{${p}}}{10^{${q}}}`;
      return {
        enonce: `Écris ${m(expr)} sous la forme ${m("10^n")}. Donne ${m("n")}.`,
        champs: [{ label: "n =", rep: r }],
        aide: op === "×" ? `${m("10^a \\times 10^b = 10^{a+b}")}` : `${m("\\dfrac{10^a}{10^b} = 10^{a-b}")}`,
        correction: m(`${expr} = 10^{${op === "×" ? `${p} + ${par(q)}` : `${p} - ${par(q)}`}} = 10^{${r}}`),
      };
    }
    const a = ri(2, 7), p = ri(2, 6), q = rnz(-3, 5), s = ri(1, 6);
    const r = p + q - s;
    const expr = `\\dfrac{${a}^{${p}} \\times ${a}^{${q}}}{${a}^{${s}}}`;
    return {
      enonce: `Écris ${m(expr)} sous la forme ${m(`${a}^n`)}. Donne ${m("n")}.`,
      champs: [{ label: "n =", rep: r }],
      aide: `On additionne les exposants au numérateur, puis on soustrait celui du dénominateur.`,
      correction: m(`${expr} = \\dfrac{${a}^{${p + q}}}{${a}^{${s}}} = ${a}^{${p + q} - ${s}} = ${a}^{${r}}`),
    };
  };

  G["3e/notation-scientifique"] = (niv) => {
    if (niv !== "rouge") {
      const a = arrondi(ri(101, 999) / 100, 2);
      const n = niv === "vert" ? ri(2, 7) : -ri(1, 6);
      const x = arrondi(a * 10 ** n, 10);
      return {
        enonce: `Écris ${m(tx(x))} en notation scientifique ${m("a \\times 10^n")}.`,
        champs: [{ label: "a =", rep: a }, { label: "n =", rep: n }],
        aide: `${m("a")} doit avoir un seul chiffre non nul avant la virgule. Compte de combien de rangs tu déplaces la virgule.`,
        correction: m(`${tx(x)} = ${tx(a)} \\times 10^{${n}}`),
      };
    }
    const a = ri(11, 99) / 10, b = ri(11, 99) / 10, p = rnz(-4, 6), q = rnz(-4, 6);
    let prod = arrondi(a * b, 4), e = p + q;
    if (prod >= 10) { prod = arrondi(prod / 10, 4); e += 1; }
    return {
      enonce: `Donne la notation scientifique de ${m(`(${tx(a)} \\times 10^{${p}}) \\times (${tx(b)} \\times 10^{${q}})`)}.`,
      champs: [{ label: "a =", rep: prod }, { label: "n =", rep: e }],
      aide: `Multiplie d'abord ${m(`${tx(a)} \\times ${tx(b)}`)}, puis les puissances de 10. Vérifie ensuite que ${m("a")} est entre 1 et 10.`,
      correction: m(`${tx(a)} \\times ${tx(b)} = ${tx(arrondi(a * b, 4))}`) + ` et ${m(`10^{${p}} \\times 10^{${q}} = 10^{${p + q}}`)}, donc le résultat est ${m(`${tx(prod)} \\times 10^{${e}}`)}.`,
    };
  };

  G["3e/racine"] = (niv) => {
    if (niv === "vert") {
      const n = ri(1, 15);
      return {
        enonce: `Calcule ${m(`\\sqrt{${n * n}}`)}.`,
        champs: [{ label: "Résultat", rep: n }],
        aide: `Cherche le nombre positif dont le carré vaut ${n * n}.`,
        correction: m(`\\sqrt{${n * n}} = ${n}`) + ` car ${m(`${n}^2 = ${n * n}`)} et ${m(`${n} \\geqslant 0`)}.`,
      };
    }
    if (niv === "bleu") {
      const n = ri(2, 14), k = ri(n * n + 1, (n + 1) * (n + 1) - 1);
      return {
        enonce: `${m(`\\sqrt{${k}}`)} est compris entre deux entiers consécutifs ${m("n")} et ${m("n+1")}. Donne ${m("n")}.`,
        champs: [{ label: "n =", rep: n }],
        aide: `Encadre ${k} entre deux carrés parfaits.`,
        correction: m(`${n * n} < ${k} < ${(n + 1) ** 2}`) + `, donc ${m(`${n} < \\sqrt{${k}} < ${n + 1}`)}.`,
      };
    }
    const a = ri(2, 9), b = ri(2, 9);
    return {
      enonce: `Calcule ${m(`\\sqrt{${a * a}} \\times \\sqrt{${b * b}} + (\\sqrt{${a + b}})^2`)}.`,
      champs: [{ label: "Résultat", rep: a * b + a + b }],
      aide: `${m("(\\sqrt{x})^2 = x")} pour tout nombre positif ${m("x")}.`,
      correction: m(`${a} \\times ${b} + ${a + b} = ${a * b + a + b}`),
    };
  };

  G["3e/developper"] = (niv) => {
    if (niv === "vert") {
      const k = rnz(-9, 9), a = rnz(-6, 6), b = rnz(-9, 9);
      return {
        enonce: `Développe et réduis ${m(`${k === -1 ? "-" : k === 1 ? "" : tx(k)}(${lin(a, b)})`)}. Le résultat s'écrit ${m("ax + b")}.`,
        champs: [{ label: "a =", rep: k * a }, { label: "b =", rep: k * b }],
        aide: `${m("k(a + b) = ka + kb")} : multiplie chaque terme de la parenthèse par ${m(tx(k))}.`,
        correction: m(`${lin(k * a, k * b)}`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-5, 5), b = rnz(-9, 9), c = rnz(-5, 5), d = rnz(-9, 9);
      return {
        enonce: `Développe et réduis ${m(`(${lin(a, b)})(${lin(c, d)})`)}. Le résultat s'écrit ${m("ax^2 + bx + c")}.`,
        champs: [{ label: "a =", rep: a * c }, { label: "b =", rep: a * d + b * c }, { label: "c =", rep: b * d }],
        aide: `Double distributivité : ${m("(a+b)(c+d) = ac + ad + bc + bd")}. Regroupe ensuite les termes en ${m("x")}.`,
        correction: m(`${tri(a * c, a * d + b * c, b * d)}`),
      };
    }
    const a = rnz(1, 6) * pick([1, -1]), b = rnz(1, 9) * pick([1, -1]);
    const carre = Math.random() < 0.5;
    if (carre) {
      return {
        enonce: `Développe et réduis ${m(`(${lin(a, b)})^2`)} sous la forme ${m("ax^2 + bx + c")}.`,
        champs: [{ label: "a =", rep: a * a }, { label: "b =", rep: 2 * a * b }, { label: "c =", rep: b * b }],
        aide: `${m("(u + v)^2 = (u+v)(u+v)")}. Attention, ce n'est pas ${m("u^2 + v^2")} !`,
        correction: m(tri(a * a, 2 * a * b, b * b)),
      };
    }
    return {
      enonce: `Développe et réduis ${m(`(${lin(a, b)})(${lin(a, -b)})`)} sous la forme ${m("ax^2 + bx + c")}.`,
      champs: [{ label: "a =", rep: a * a }, { label: "b =", rep: 0 }, { label: "c =", rep: -b * b }],
      aide: `Développe avec la double distributivité : les termes en ${m("x")} s'annulent.`,
      correction: m(tri(a * a, 0, -b * b)),
    };
  };

  G["3e/identite"] = (niv) => {
    if (niv === "vert") {
      const a = ri(2, 12);
      return {
        enonce: `Complète la factorisation : ${m(`x^2 - ${a * a} = (x - \\ldots)(x + \\ldots)`)}`,
        champs: [{ label: "Nombre manquant", rep: a }],
        aide: `${m("a^2 - b^2 = (a - b)(a + b)")}. Écris ${a * a} comme un carré.`,
        correction: m(`x^2 - ${a * a} = x^2 - ${a}^2 = (x - ${a})(x + ${a})`),
      };
    }
    if (niv === "bleu") {
      const base = pick([20, 30, 40, 50, 60, 100]), d = ri(1, base === 100 ? 9 : 4);
      return {
        enonce: `Calcule mentalement ${m(`${base + d} \\times ${base - d}`)} en utilisant ${m("(a + b)(a - b) = a^2 - b^2")}.`,
        champs: [{ label: "Résultat", rep: (base + d) * (base - d) }],
        aide: `Écris ${base + d} = ${base} + ${d} et ${base - d} = ${base} − ${d}.`,
        correction: m(`(${base} + ${d})(${base} - ${d}) = ${base}^2 - ${d}^2 = ${tx(base * base)} - ${d * d} = ${tx((base + d) * (base - d))}`),
      };
    }
    const a = ri(2, 7), b = ri(1, 9);
    return {
      enonce: `Factorise ${m(`${a * a}x^2 - ${b * b}`)} sous la forme ${m("(ax - b)(ax + b)")} avec ${m("a")} et ${m("b")} positifs.`,
      champs: [{ label: "a =", rep: a }, { label: "b =", rep: b }],
      aide: `Écris ${m(`${a * a}x^2`)} comme le carré de ${m("ax")}.`,
      correction: m(`${a * a}x^2 - ${b * b} = (${a}x)^2 - ${b}^2 = (${a}x - ${b})(${a}x + ${b})`),
    };
  };

  G["3e/equation"] = (niv) => {
    const x = rnz(-9, 9);
    if (niv === "vert") {
      const a = rnz(2, 9) * pick([1, -1]), c = a * x;
      return {
        enonce: `Résous ${m(`${tx(a)}x = ${tx(c)}`)}.`,
        champs: [{ label: "x =", rep: x }],
        aide: `Divise les deux membres par ${tx(a)}.`,
        correction: m(`x = \\dfrac{${tx(c)}}{${tx(a)}} = ${tx(x)}`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-9, 9), b = rnz(-15, 15), c = a * x + b;
      return {
        enonce: `Résous ${m(`${lin(a, b)} = ${tx(c)}`)}.`,
        champs: [{ label: "x =", rep: x }],
        aide: `Isole d'abord le terme en ${m("x")} : soustrais ${tx(b)} aux deux membres.`,
        correction: m(`${lin(a, 0)} = ${tx(c)} ${b < 0 ? "+" : "-"} ${tx(Math.abs(b))} = ${tx(c - b)}`) + `, donc ${m(`x = \\dfrac{${tx(c - b)}}{${tx(a)}} = ${tx(x)}`)}.`,
      };
    }
    let a, c;
    do { a = rnz(-9, 9); c = rnz(-9, 9); } while (a === c);
    const b = rnz(-15, 15), d = (a - c) * x + b;
    return {
      enonce: `Résous ${m(`${lin(a, b)} = ${lin(c, d)}`)}.`,
      champs: [{ label: "x =", rep: x }],
      aide: `Regroupe les termes en ${m("x")} dans un membre et les nombres dans l'autre.`,
      correction: m(`${lin(a - c, 0)} = ${tx(d - b)}`) + `, donc ${m(`x = \\dfrac{${tx(d - b)}}{${tx(a - c)}} = ${tx(x)}`)}.`,
    };
  };

  G["3e/produit-nul"] = (niv) => {
    if (niv === "vert") {
      const p = rnz(-9, 9); let q; do q = rnz(-9, 9); while (q === p);
      return {
        enonce: `Résous ${m(`(${lin(1, -p)})(${lin(1, -q)}) = 0`)}.`,
        champs: [{ label: "Solutions (sépare-les par ;)", type: "ensemble", rep: [p, q] }],
        aide: `Un produit est nul si l'un au moins de ses facteurs est nul.`,
        correction: `${m(`${lin(1, -p)} = 0`)} ou ${m(`${lin(1, -q)} = 0`)}, donc ${m(`x = ${tx(p)}`)} ou ${m(`x = ${tx(q)}`)}.`,
      };
    }
    if (niv === "bleu") {
      const a = rnz(2, 5), b = rnz(-9, 9), c = rnz(1, 5), d = rnz(-9, 9);
      const s1 = -b / a, s2 = -d / c;
      return {
        enonce: `Résous ${m(`(${lin(a, b)})(${lin(c, d)}) = 0`)}. Tu peux donner les solutions sous forme de fractions.`,
        champs: [{ label: "Solutions (sépare-les par ;)", type: "ensemble", rep: egal(s1, s2) ? [s1] : [s1, s2] }],
        aide: `Résous séparément ${m(`${lin(a, b)} = 0`)} et ${m(`${lin(c, d)} = 0`)}.`,
        correction: `${m(`x = ${frac(-b, a)}`)} ou ${m(`x = ${frac(-d, c)}`)}.`,
      };
    }
    const k = ri(1, 12);
    return {
      enonce: `Résous ${m(`x^2 - ${k * k} = 0`)}.`,
      champs: [{ label: "Solutions (sépare-les par ;)", type: "ensemble", rep: [k, -k] }],
      aide: `Factorise avec ${m("a^2 - b^2 = (a-b)(a+b)")}, puis utilise la règle du produit nul.`,
      correction: m(`(x - ${k})(x + ${k}) = 0`) + `, donc ${m(`x = ${k}`)} ou ${m(`x = -${k}`)}.`,
    };
  };

  const TRIPLETS = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]];
  G["3e/pythagore"] = (niv) => {
    const k = pick([1, 1, 2, 0.5]);
    const [a, b, c] = pick(TRIPLETS).map((v) => v * k);
    if (niv === "vert") {
      return {
        enonce: `ABC est rectangle en A, avec AB = ${fr(a)} cm et AC = ${fr(b)} cm. Calcule BC.`,
        champs: [{ label: "BC (en cm) =", rep: c }],
        aide: `L'hypoténuse est [BC]. ${m("BC^2 = AB^2 + AC^2")}.`,
        correction: m(`BC^2 = ${tx(a)}^2 + ${tx(b)}^2 = ${tx(a * a)} + ${tx(b * b)} = ${tx(c * c)}`) + `, donc ${m(`BC = \\sqrt{${tx(c * c)}} = ${tx(c)}`)} cm.`,
      };
    }
    if (niv === "bleu") {
      return {
        enonce: `ABC est rectangle en A, avec BC = ${fr(c)} cm et AB = ${fr(a)} cm. Calcule AC.`,
        champs: [{ label: "AC (en cm) =", rep: b }],
        aide: `${m("BC^2 = AB^2 + AC^2")}, donc ${m("AC^2 = BC^2 - AB^2")}.`,
        correction: m(`AC^2 = ${tx(c * c)} - ${tx(a * a)} = ${tx(b * b)}`) + `, donc ${m(`AC = ${tx(b)}`)} cm.`,
      };
    }
    const x = ri(2, 12), y = ri(2, 12), h = Math.sqrt(x * x + y * y);
    return {
      enonce: `ABC est rectangle en A, avec AB = ${x} cm et AC = ${y} cm. Calcule BC, arrondi au dixième.`,
      champs: [{ label: "BC (en cm) ≈", rep: arrondi(h, 1), tol: 0.051 }],
      aide: `Calcule ${m("BC^2")}, puis prends la racine carrée à la calculatrice.`,
      correction: m(`BC^2 = ${x * x} + ${y * y} = ${x * x + y * y}`) + `, donc ${m(`BC = \\sqrt{${x * x + y * y}} \\approx ${tx(arrondi(h, 1))}`)} cm.`,
    };
  };

  G["3e/statistiques"] = (niv) => {
    if (niv === "vert") {
      const n = 5, v = Array.from({ length: n }, () => ri(6, 18));
      const s = v.reduce((a, b) => a + b, 0);
      return {
        enonce: `Calcule la moyenne de la série : ${v.join(" ; ")} (arrondie au centième si besoin).`,
        champs: [{ label: "Moyenne =", rep: arrondi(s / n, 2), tol: 0.006 }],
        aide: `Additionne toutes les valeurs, puis divise par le nombre de valeurs (${n}).`,
        correction: m(`\\dfrac{${v.join(" + ")}}{${n}} = \\dfrac{${s}}{${n}} = ${tx(arrondi(s / n, 2))}`),
      };
    }
    if (niv === "bleu") {
      const n = pick([7, 8, 9, 10]), v = Array.from({ length: n }, () => ri(2, 20));
      const t = v.slice().sort((a, b) => a - b);
      const me = n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2;
      return {
        enonce: `Détermine la médiane de la série : ${v.join(" ; ")}.`,
        champs: [{ label: "Médiane =", rep: me }],
        aide: `Range d'abord les ${n} valeurs dans l'ordre croissant. ${n % 2 ? `La médiane est la valeur de rang ${(n + 1) / 2}.` : `La médiane est la moyenne des valeurs de rangs ${n / 2} et ${n / 2 + 1}.`}`,
        correction: `Série rangée : ${t.join(" ; ")}. Médiane : ${fr(me)}.`,
      };
    }
    const vals = [ri(8, 10), ri(11, 13), ri(14, 16), ri(17, 19)], eff = vals.map(() => ri(1, 6));
    const N = eff.reduce((a, b) => a + b, 0), S = vals.reduce((a, v, i) => a + v * eff[i], 0);
    return {
      enonce: `Voici les notes d'une classe.<table class="petit-tableau"><tr><th>Note</th>${vals.map((v) => `<td>${v}</td>`).join("")}</tr><tr><th>Effectif</th>${eff.map((e) => `<td>${e}</td>`).join("")}</tr></table>Calcule la moyenne (arrondie au centième) et l'étendue.`,
      champs: [{ label: "Moyenne ≈", rep: arrondi(S / N, 2), tol: 0.006 }, { label: "Étendue =", rep: vals[3] - vals[0] }],
      aide: `Moyenne pondérée : somme des « note × effectif », divisée par l'effectif total.`,
      correction: `Moyenne : ${m(`\\dfrac{${vals.map((v, i) => `${v} \\times ${eff[i]}`).join(" + ")}}{${N}} = \\dfrac{${S}}{${N}} \\approx ${tx(arrondi(S / N, 2))}`)}. Étendue : ${m(`${vals[3]} - ${vals[0]} = ${vals[3] - vals[0]}`)}.`,
    };
  };

  G["3e/fractions"] = (niv) => {
    if (niv === "vert") {
      const d = ri(3, 12), a = ri(1, 2 * d), b = ri(1, 2 * d), moins = Math.random() < 0.5;
      const n = moins ? a - b : a + b;
      return {
        enonce: `Calcule ${m(`\\dfrac{${a}}{${d}} ${moins ? "-" : "+"} \\dfrac{${b}}{${d}}`)}. Donne le résultat sous forme de fraction.`,
        champs: [{ label: "Résultat", rep: n / d }],
        aide: `Même dénominateur : on ${moins ? "soustrait" : "additionne"} les numérateurs et on garde le dénominateur.`,
        correction: m(`\\dfrac{${n}}{${d}} = ${frac(n, d)}`),
      };
    }
    if (niv === "bleu") {
      const b = ri(2, 9), d = b * ri(2, 4), a = rnz(-9, 9), c = rnz(-9, 9);
      return {
        enonce: `Calcule ${m(`\\dfrac{${a}}{${b}} + \\dfrac{${c}}{${d}}`)}.`,
        champs: [{ label: "Résultat", rep: a / b + c / d }],
        aide: `Mets les deux fractions au même dénominateur ${d}.`,
        correction: m(`\\dfrac{${a * (d / b)}}{${d}} + \\dfrac{${c}}{${d}} = ${frac(a * (d / b) + c, d)}`),
      };
    }
    const a = rnz(-9, 9), b = ri(2, 9), c = rnz(1, 9) * pick([1, -1]), d = ri(2, 9);
    return {
      enonce: `Calcule ${m(`\\dfrac{${a}}{${b}} \\div \\dfrac{${c}}{${d}}`)}.`,
      champs: [{ label: "Résultat", rep: (a / b) / (c / d) }],
      aide: `Diviser par une fraction, c'est multiplier par son inverse.`,
      correction: m(`\\dfrac{${a}}{${b}} \\times \\dfrac{${d}}{${c}} = ${frac(a * d, b * c)}`),
    };
  };

  G["3e/ratio"] = (niv) => {
    const a = ri(1, 5), b = ri(1, 5) + (niv === "vert" ? 0 : 1), k = ri(2, 12) * (niv === "rouge" ? 10 : 1);
    if (niv !== "rouge") {
      const total = (a + b) * k;
      return {
        enonce: `On partage ${total} bonbons entre Léa et Hugo dans le ratio ${a} : ${b}. Combien de bonbons reçoit chacun ?`,
        champs: [{ label: "Léa :", rep: a * k }, { label: "Hugo :", rep: b * k }],
        aide: `Il y a ${a} + ${b} = ${a + b} parts égales en tout. Calcule d'abord la valeur d'une part.`,
        correction: `Une part vaut ${m(`${total} \\div ${a + b} = ${k}`)}. Léa : ${m(`${a} \\times ${k} = ${a * k}`)} ; Hugo : ${m(`${b} \\times ${k} = ${b * k}`)}.`,
      };
    }
    const c = ri(1, 4), total = (a + b + c) * k;
    return {
      enonce: `Un héritage de ${fr(total)} € est partagé entre trois personnes dans le ratio ${a} : ${b} : ${c}. Quelle est la plus grosse part ?`,
      champs: [{ label: "Plus grosse part (€) :", rep: Math.max(a, b, c) * k }],
      aide: `Il y a ${a + b + c} parts égales.`,
      correction: `Une part vaut ${m(`${tx(total)} \\div ${a + b + c} = ${tx(k)}`)} €. La plus grosse part vaut ${m(`${Math.max(a, b, c)} \\times ${tx(k)} = ${tx(Math.max(a, b, c) * k)}`)} €.`,
    };
  };

  // ===== 1re tronc commun =====
  G["1re/proportion"] = (niv) => {
    if (niv === "vert") {
      const N = pick([40, 50, 80, 120, 200, 250, 400]), p = pick([5, 10, 15, 20, 25, 30, 40, 60, 75]);
      return {
        enonce: `Dans un lycée de ${N} élèves, ${p} % sont internes. Combien d'élèves sont internes ?`,
        champs: [{ label: "Nombre d'internes :", rep: N * p / 100 }],
        aide: `${p} % de ${N}, c'est ${m(`${N} \\times ${tx(p / 100)}`)}.`,
        correction: m(`${N} \\times ${tx(p / 100)} = ${tx(N * p / 100)}`),
      };
    }
    if (niv === "bleu") {
      const n = ri(3, 60), N = n + ri(10, 140);
      return {
        enonce: `${n} élèves sur ${N} pratiquent un sport en club. Quelle est la proportion, en pourcentage arrondi au dixième ?`,
        champs: [{ label: "Proportion (%) ≈", rep: arrondi(100 * n / N, 1), tol: 0.051 }],
        aide: `${m("p = \\dfrac{n}{N}")}, puis multiplie par 100.`,
        correction: m(`\\dfrac{${n}}{${N}} \\approx ${tx(arrondi(n / N, 4))}`) + `, soit environ ${fr(arrondi(100 * n / N, 1))} %.`,
      };
    }
    const p1 = pick([20, 30, 40, 45, 60, 75, 84]), p2 = pick([10, 25, 35, 45, 50, 80]);
    return {
      enonce: `Dans une librairie, ${p1} % des livres sont des romans, et parmi eux ${p2} % sont des policiers. Quelle est la proportion (en %) de romans policiers dans la librairie ?`,
      champs: [{ label: "Proportion (%) =", rep: arrondi(p1 * p2 / 100, 4) }],
      aide: `Proportion de proportion : on multiplie les deux proportions.`,
      correction: m(`${tx(p1 / 100)} \\times ${tx(p2 / 100)} = ${tx(p1 * p2 / 10000)}`) + `, soit ${fr(p1 * p2 / 100)} %.`,
    };
  };

  G["1re/coefficient"] = (niv) => {
    const t = pick([2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60]), hausse = Math.random() < 0.5;
    const cm = arrondi(1 + (hausse ? t : -t) / 100, 4);
    if (niv === "vert") {
      return {
        enonce: `Quel est le coefficient multiplicateur associé à ${hausse ? "une hausse" : "une baisse"} de ${t} % ?`,
        champs: [{ label: "CM =", rep: cm }],
        aide: hausse ? m("CM = 1 + \\dfrac{t}{100}") : m("CM = 1 - \\dfrac{t}{100}"),
        correction: m(`CM = 1 ${hausse ? "+" : "-"} ${tx(t / 100)} = ${tx(cm)}`),
      };
    }
    const vd = pick([40, 60, 80, 120, 150, 250, 800, 1200]);
    if (niv === "bleu") {
      return {
        enonce: `Un prix de ${fr(vd)} € subit ${hausse ? "une hausse" : "une baisse"} de ${t} %. Quel est le nouveau prix ?`,
        champs: [{ label: "Nouveau prix (€) =", rep: arrondi(vd * cm, 2) }],
        aide: `${m("V_A = V_D \\times CM")} avec ${m(`CM = ${tx(cm)}`)}.`,
        correction: m(`${tx(vd)} \\times ${tx(cm)} = ${tx(arrondi(vd * cm, 2))}`) + ` €.`,
      };
    }
    const va = arrondi(vd * cm, 2);
    return {
      enonce: `Après ${hausse ? "une hausse" : "une baisse"} de ${t} %, un article coûte ${fr(va)} €. Quel était son prix avant ?`,
      champs: [{ label: "Prix initial (€) =", rep: vd, tol: 0.006 }],
      aide: `${m("V_D = \\dfrac{V_A}{CM}")}. Attention : on ne retire pas simplement ${t} % au prix final.`,
      correction: m(`V_D = \\dfrac{${tx(va)}}{${tx(cm)}} = ${tx(vd)}`) + ` €.`,
    };
  };

  G["1re/taux"] = (niv) => {
    if (niv === "vert") {
      const vd = pick([20, 40, 50, 80, 100, 200, 250]), t = pick([-40, -25, -20, -10, -5, 5, 10, 15, 20, 25, 50]);
      const va = vd * (1 + t / 100);
      return {
        enonce: `Une quantité passe de ${fr(vd)} à ${fr(va)}. Quel est le taux d'évolution, en % ?`,
        champs: [{ label: "Taux (%) =", rep: t }],
        aide: `${m("t = \\dfrac{V_A - V_D}{V_D}")}, puis multiplie par 100. Un taux négatif correspond à une baisse.`,
        correction: m(`\\dfrac{${tx(va)} - ${tx(vd)}}{${tx(vd)}} = ${tx(t / 100)}`) + `, soit ${fr(t)} %.`,
      };
    }
    if (niv === "bleu") {
      const t1 = pick([-20, -10, 5, 10, 20, 30]), t2 = pick([-30, -20, -10, 10, 15, 25]);
      const cm = (1 + t1 / 100) * (1 + t2 / 100), tg = arrondi((cm - 1) * 100, 4);
      return {
        enonce: `Un prix évolue de ${t1 > 0 ? "+" : ""}${t1} %, puis de ${t2 > 0 ? "+" : ""}${t2} %. Quel est le taux d'évolution global, en % ?`,
        champs: [{ label: "Taux global (%) =", rep: tg, tol: 0.006 }],
        aide: `On multiplie les coefficients multiplicateurs : on n'additionne jamais les pourcentages.`,
        correction: m(`${tx(1 + t1 / 100)} \\times ${tx(1 + t2 / 100)} = ${tx(arrondi(cm, 6))}`) + `, soit un taux global de ${fr(tg)} %.`,
      };
    }
    const t = pick([10, 20, 25, 30, 40, 50, -10, -20, -25, -50]), cm = 1 + t / 100;
    const tr = arrondi((1 / cm - 1) * 100, 2);
    return {
      enonce: `Après une évolution de ${t > 0 ? "+" : ""}${t} %, quel taux faut-il appliquer pour revenir à la valeur de départ ? Arrondis au centième de %.`,
      champs: [{ label: "Taux réciproque (%) ≈", rep: tr, tol: 0.006 }],
      aide: `Le coefficient réciproque est ${m("\\dfrac{1}{CM}")}.`,
      correction: m(`\\dfrac{1}{${tx(cm)}} \\approx ${tx(arrondi(1 / cm, 4))}`) + `, soit un taux d'environ ${fr(tr)} %.`,
    };
  };

  G["1re/suite-arithmetique"] = (niv) => {
    const u0 = rnz(-20, 30), r = rnz(-8, 9);
    if (niv === "vert") {
      const n = ri(5, 30);
      return {
        enonce: `${m("(u_n)")} est arithmétique de premier terme ${m(`u_0 = ${tx(u0)}`)} et de raison ${m(`r = ${tx(r)}`)}. Calcule ${m(`u_{${n}}`)}.`,
        champs: [{ label: `u${n} =`, rep: u0 + n * r }],
        aide: m("u_n = u_0 + n \\times r"),
        correction: m(`u_{${n}} = ${tx(u0)} + ${n} \\times ${par(r)} = ${tx(u0 + n * r)}`),
      };
    }
    if (niv === "bleu") {
      const p = ri(2, 6), q = p + ri(2, 8);
      return {
        enonce: `${m("(u_n)")} est arithmétique avec ${m(`u_{${p}} = ${tx(u0 + p * r)}`)} et ${m(`u_{${q}} = ${tx(u0 + q * r)}`)}. Détermine la raison ${m("r")} et ${m("u_0")}.`,
        champs: [{ label: "r =", rep: r }, { label: "u0 =", rep: u0 }],
        aide: `Entre ${m(`u_{${p}}`)} et ${m(`u_{${q}}`)}, on ajoute ${q - p} fois la raison.`,
        correction: m(`r = \\dfrac{${tx(u0 + q * r)} - ${par(u0 + p * r)}}{${q - p}} = ${tx(r)}`) + ` et ${m(`u_0 = u_{${p}} - ${p} \\times ${par(r)} = ${tx(u0)}`)}.`,
      };
    }
    const a = ri(100, 900), rr = ri(15, 60), S = a + rr * ri(8, 30) + ri(1, rr - 1);
    const n = Math.floor((S - a) / rr) + 1;
    return {
      enonce: `Un abonnement compte ${a} inscrits en 2026, puis ${rr} de plus chaque année. On note ${m("u_n")} le nombre d'inscrits en ${m("2026 + n")}. À partir de quel rang ${m("n")} dépasse-t-on ${fr(S)} inscrits ?`,
      champs: [{ label: "n =", rep: n }],
      aide: `${m(`u_n = ${a} + ${rr}n`)}. Résous ${m(`${a} + ${rr}n > ${S}`)}, puis prends le premier entier qui convient.`,
      correction: m(`${rr}n > ${S - a} \\iff n > ${tx(arrondi((S - a) / rr, 2))}`) + `, donc ${m(`n = ${n}`)} (en ${2026 + n}).`,
    };
  };

  G["1re/suite"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-3, 4), b = rnz(-9, 9), n = ri(2, 10);
      return {
        enonce: `${m(`u_n = ${tri(a, 0, b, "n")}`)}. Calcule ${m(`u_{${n}}`)}.`,
        champs: [{ label: `u${n} =`, rep: a * n * n + b }],
        aide: `Remplace ${m("n")} par ${n} et respecte les priorités : le carré d'abord.`,
        correction: m(`u_{${n}} = ${tx(a)} \\times ${n}^2 ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(a * n * n + b)}`),
      };
    }
    const a = pick([2, 3, -1, -2, 0.5]), b = rnz(-5, 5), u0 = rnz(-4, 6);
    const u = [u0]; for (let i = 0; i < 3; i++) u.push(arrondi(a * u[i] + b, 6));
    return {
      enonce: `${m(`u_0 = ${tx(u0)}`)} et ${m(`u_{n+1} = ${tx(a)}u_n ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))}`)}. Calcule ${m("u_3")}.`,
      champs: [{ label: "u3 =", rep: u[3] }],
      aide: `Calcule ${m("u_1")}, puis ${m("u_2")}, puis ${m("u_3")} : chaque terme se calcule à partir du précédent.`,
      correction: `${m(`u_1 = ${tx(u[1])}`)}, ${m(`u_2 = ${tx(u[2])}`)}, ${m(`u_3 = ${tx(u[3])}`)}.`,
    };
  };

  G["1re/affine"] = (niv) => {
    const a = rnz(-6, 6), b = rnz(-10, 10);
    if (niv === "vert") {
      const x = rnz(-6, 6);
      return {
        enonce: `${m(`f(x) = ${lin(a, b)}`)}. Calcule ${m(`f(${tx(x)})`)}.`,
        champs: [{ label: `f(${fr(x)}) =`, rep: a * x + b }],
        aide: `Remplace ${m("x")} par ${fr(x)}.`,
        correction: m(`f(${tx(x)}) = ${tx(a)} \\times ${par(x)} ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(a * x + b)}`),
      };
    }
    const u = rnz(-5, 5); let v; do v = rnz(-5, 5); while (v === u);
    const champs = niv === "bleu" ? [{ label: "a =", rep: a }] : [{ label: "a =", rep: a }, { label: "b =", rep: b }];
    return {
      enonce: `${m("f")} est affine avec ${m(`f(${tx(u)}) = ${tx(a * u + b)}`)} et ${m(`f(${tx(v)}) = ${tx(a * v + b)}`)}. ${niv === "bleu" ? `Calcule son coefficient directeur ${m("a")}.` : `Détermine ${m("a")} et ${m("b")} tels que ${m("f(x) = ax + b")}.`}`,
      champs,
      aide: `${m("a = \\dfrac{f(u) - f(v)}{u - v}")}${niv === "rouge" ? `, puis remplace dans ${m(`f(${tx(u)}) = a \\times ${par(u)} + b`)} pour trouver ${m("b")}.` : "."}`,
      correction: m(`a = \\dfrac{${tx(a * u + b)} - ${par(a * v + b)}}{${tx(u)} - ${par(v)}} = ${tx(a)}`) + (niv === "rouge" ? ` et ${m(`b = ${tx(a * u + b)} - ${tx(a)} \\times ${par(u)} = ${tx(b)}`)}.` : "."),
    };
  };

  // ===== 6e =====
  G["6e/triangle-constructible"] = (niv) => {
    let a, b, c;
    if (niv === "rouge" && Math.random() < 0.5) { a = ri(2, 8); b = ri(2, 8); c = a + b; }
    else if (niv === "vert") { a = ri(2, 12); b = ri(2, 12); c = ri(2, 20); }
    else { a = ri(15, 90) / 10; b = ri(15, 90) / 10; c = ri(20, 150) / 10; }
    const t = [a, b, c].sort((x, y) => x - y), somme = arrondi(t[0] + t[1], 4);
    const rep = somme > t[2] ? "Oui" : egal(somme, t[2]) ? "Oui, mais il est aplati" : "Non";
    return {
      enonce: `Peut-on construire un triangle dont les côtés mesurent ${fr(a)} cm, ${fr(b)} cm et ${fr(c)} cm ?`,
      champs: [{ label: "Réponse", type: "choix", choix: ["Oui", "Non", "Oui, mais il est aplati"], rep }],
      aide: `Compare la plus grande longueur à la somme des deux autres.`,
      correction: `Plus grand côté : ${fr(t[2])} cm. Somme des deux autres : ${fr(t[0])} + ${fr(t[1])} = ${fr(somme)} cm. ${rep === "Oui" ? `${fr(t[2])} < ${fr(somme)}, donc le triangle est constructible.` : rep === "Non" ? `${fr(t[2])} > ${fr(somme)}, donc le triangle n'est pas constructible.` : `Il y a égalité : les trois sommets sont alignés, le triangle est aplati.`}`,
    };
  };

  G["6e/decimaux"] = (niv) => {
    const x = arrondi(ri(1, 9999) / pick([1, 10, 100, 1000]), 4);
    if (niv === "vert" || niv === "bleu") {
      const ops = niv === "vert" ? [["×", 10], ["×", 100], ["×", 1000], ["÷", 10], ["÷", 100], ["÷", 1000]] : [["×", 0.1], ["×", 0.01], ["×", 0.001]];
      const [op, k] = pick(ops), r = arrondi(op === "×" ? x * k : x / k, 8);
      return {
        enonce: `Calcule ${m(`${tx(x)} ${op === "×" ? "\\times" : "\\div"} ${tx(k)}`)}.`,
        champs: [{ label: "Résultat", rep: r }],
        aide: op === "×" && k >= 10 ? `Le nombre devient ${fr(k)} fois plus grand.` : `Le nombre devient ${fr(op === "÷" ? k : 1 / k)} fois plus petit.`,
        correction: m(`${tx(x)} ${op === "×" ? "\\times" : "\\div"} ${tx(k)} = ${tx(r)}`),
      };
    }
    const e = ri(0, 20), a = arrondi(e + ri(1, 99) / 100, 2), b = arrondi(e + ri(1, 9) / 10, 1);
    if (egal(a, b)) return G["6e/decimaux"](niv);
    return {
      enonce: `Compare ${fr(a)} et ${fr(b)}.`,
      champs: [{ label: `${fr(a)} … ${fr(b)}`, type: "choix", choix: ["<", ">"], rep: a < b ? "<" : ">" }],
      aide: `Les parties entières sont égales : compare les dixièmes, puis les centièmes.`,
      correction: `${fr(a)} ${a < b ? "<" : ">"} ${fr(b)}.`,
    };
  };

  G["6e/division"] = (niv) => {
    if (niv === "vert") {
      const d = ri(3, 12), q = ri(5, 60), r = ri(0, d - 1), a = d * q + r;
      return {
        enonce: `Effectue la division euclidienne de ${a} par ${d}.`,
        champs: [{ label: "Quotient :", rep: q }, { label: "Reste :", rep: r }],
        aide: `Cherche le plus grand multiple de ${d} inférieur ou égal à ${a}. Le reste doit être plus petit que ${d}.`,
        correction: m(`${a} = ${d} \\times ${q} + ${r}`) + ` avec ${m(`${r} < ${d}`)}.`,
      };
    }
    if (niv === "bleu") {
      const d = pick([2, 4, 5, 8]), q = arrondi(ri(11, 999) / pick([10, 100]), 2), a = arrondi(d * q, 4);
      return {
        enonce: `Calcule ${m(`${tx(a)} \\div ${d}`)}.`,
        champs: [{ label: "Résultat", rep: q }],
        aide: `Pose la division et place la virgule au quotient quand tu abaisses le premier chiffre après la virgule.`,
        correction: m(`${tx(a)} \\div ${d} = ${tx(q)}`),
      };
    }
    const k = pick([3, 9]), n = ri(100, 9999), s = String(n).split("").reduce((x, c) => x + Number(c), 0);
    return {
      enonce: `${fr(n)} est-il divisible par ${k} ?`,
      champs: [{ label: "Réponse", type: "choix", choix: ["Oui", "Non"], rep: s % k === 0 ? "Oui" : "Non" }],
      aide: `Calcule la somme des chiffres de ${n}.`,
      correction: `Somme des chiffres : ${String(n).split("").join(" + ")} = ${s}. ${s} ${s % k === 0 ? "est" : "n'est pas"} divisible par ${k}, donc ${fr(n)} ${s % k === 0 ? "est" : "n'est pas"} divisible par ${k}.`,
    };
  };

  G["6e/cercle"] = (niv) => {
    if (niv === "vert") {
      const r = ri(2, 15), diam = Math.random() < 0.5;
      return diam
        ? { enonce: `Un cercle a un rayon de ${r} cm. Quel est son diamètre ?`, champs: [{ label: "Diamètre (cm) =", rep: 2 * r }], aide: `Le diamètre est le double du rayon.`, correction: `${r} × 2 = ${2 * r} cm.` }
        : { enonce: `Un cercle a un diamètre de ${2 * r} cm. Quel est son rayon ?`, champs: [{ label: "Rayon (cm) =", rep: r }], aide: `Le rayon est la moitié du diamètre.`, correction: `${2 * r} ÷ 2 = ${r} cm.` };
    }
    const r = ri(2, 20), P = arrondi(2 * Math.PI * r, 1);
    return {
      enonce: `Calcule la longueur d'un cercle de rayon ${r} cm, arrondie au dixième.`,
      champs: [{ label: "Longueur (cm) ≈", rep: P, tol: 0.051 }],
      aide: m("P = 2 \\times \\pi \\times r"),
      correction: m(`2 \\times \\pi \\times ${r} \\approx ${tx(P)}`) + ` cm.`,
    };
  };

  // ===== 5e =====
  G["5e/relatifs"] = (niv) => {
    let a, b;
    if (niv === "vert") { a = rnz(-20, 20); b = rnz(-20, 20); }
    else if (niv === "bleu") { a = -ri(1, 99) / 10; b = -ri(1, 99) / 10; }
    else { a = arrondi(-ri(100, 999) / 100, 2); b = arrondi(-ri(10, 99) / 10, 1); }
    if (egal(a, b)) return G["5e/relatifs"](niv);
    return {
      enonce: `Compare ${m(tx(a))} et ${m(tx(b))}.`,
      champs: [{ label: `${fr(a)} … ${fr(b)}`, type: "choix", choix: ["<", ">"], rep: a < b ? "<" : ">" }],
      aide: `Entre deux nombres négatifs, le plus grand est celui qui a la plus petite distance à zéro.`,
      correction: `${fr(a)} ${a < b ? "<" : ">"} ${fr(b)}.`,
    };
  };

  G["5e/fractions"] = (niv) => {
    if (niv === "vert") {
      const n = ri(1, 9), d = ri(n + 1, 12), k = ri(2, 9);
      const g = pgcd(n, d);
      return {
        enonce: `Simplifie au maximum ${m(`\\dfrac{${n * k}}{${d * k}}`)}.`,
        champs: [{ label: "Numérateur :", rep: n / g }, { label: "Dénominateur :", rep: d / g }],
        aide: `Divise le numérateur et le dénominateur par un même nombre, le plus grand possible.`,
        correction: m(`\\dfrac{${n * k}}{${d * k}} = ${frac(n, d)}`),
      };
    }
    if (niv === "bleu") {
      const b = ri(2, 6), d = b * ri(2, 3), a = ri(1, 9), c = ri(1, 9);
      return {
        enonce: `Calcule ${m(`\\dfrac{${a}}{${b}} + \\dfrac{${c}}{${d}}`)}.`,
        champs: [{ label: "Résultat", rep: a / b + c / d }],
        aide: `Écris ${m(`\\dfrac{${a}}{${b}}`)} avec le dénominateur ${d}.`,
        correction: m(`\\dfrac{${a * (d / b)}}{${d}} + \\dfrac{${c}}{${d}} = ${frac(a * (d / b) + c, d)}`),
      };
    }
    const d = pick([3, 4, 5, 6, 8, 10]), n = ri(1, d - 1), q = d * ri(2, 15);
    return {
      enonce: `Calcule les ${m(`\\dfrac{${n}}{${d}}`)} de ${q} €.`,
      champs: [{ label: "Résultat (€) =", rep: q * n / d }],
      aide: `Divise ${q} par ${d}, puis multiplie par ${n}.`,
      correction: m(`${q} \\div ${d} \\times ${n} = ${tx(q * n / d)}`) + ` €.`,
    };
  };

  G["5e/priorites"] = (niv) => {
    const a = ri(2, 20), b = ri(2, 9), c = ri(2, 9), d = ri(1, 9);
    if (niv === "vert") return {
      enonce: `Calcule ${m(`${a} + ${b} \\times ${c}`)}.`, champs: [{ label: "Résultat", rep: a + b * c }],
      aide: `La multiplication est prioritaire sur l'addition.`, correction: m(`${a} + ${b * c} = ${a + b * c}`),
    };
    if (niv === "bleu") return {
      enonce: `Calcule ${m(`(${a} + ${b}) \\times ${c} - ${d}`)}.`, champs: [{ label: "Résultat", rep: (a + b) * c - d }],
      aide: `On calcule d'abord la parenthèse.`, correction: m(`${a + b} \\times ${c} - ${d} = ${(a + b) * c} - ${d} = ${(a + b) * c - d}`),
    };
    const e = b * c + d;
    return {
      enonce: `Calcule ${m(`${a} \\times [${e} - ${b} \\times ${c}] + ${d}`)}.`, champs: [{ label: "Résultat", rep: a * d + d }],
      aide: `Dans les crochets, la multiplication d'abord.`, correction: m(`${a} \\times [${e} - ${b * c}] + ${d} = ${a} \\times ${d} + ${d} = ${a * d + d}`),
    };
  };

  G["5e/distributivite"] = (niv) => {
    if (niv === "vert") {
      const k = ri(2, 9), b = ri(1, 12);
      return {
        enonce: `Développe ${m(`${k}(x + ${b})`)}. Le résultat s'écrit ${m("ax + b")}.`,
        champs: [{ label: "a =", rep: k }, { label: "b =", rep: k * b }],
        aide: m("k(a + b) = ka + kb"), correction: m(`${k}x + ${k * b}`),
      };
    }
    if (niv === "bleu") {
      const n = pick([99, 101, 98, 102, 999, 1001]), k = ri(3, 45);
      const base = n > 500 ? 1000 : 100;
      return {
        enonce: `Calcule astucieusement ${m(`${k} \\times ${n}`)}.`, champs: [{ label: "Résultat", rep: k * n }],
        aide: `Écris ${n} = ${base} ${n > base ? "+" : "−"} ${Math.abs(n - base)}.`,
        correction: m(`${k} \\times (${base} ${n > base ? "+" : "-"} ${Math.abs(n - base)}) = ${tx(k * base)} ${n > base ? "+" : "-"} ${k * Math.abs(n - base)} = ${tx(k * n)}`),
      };
    }
    const k = ri(2, 9), a = ri(2, 9), b = ri(1, 9);
    if (pgcd(a, b) !== 1) return G["5e/distributivite"](niv);
    return {
      enonce: `Factorise ${m(`${k * a}x + ${k * b}`)} sous la forme ${m("k(ax + b)")} avec ${m("k")} le plus grand possible.`,
      champs: [{ label: "k =", rep: k }, { label: "a =", rep: a }, { label: "b =", rep: b }],
      aide: `Cherche le plus grand diviseur commun à ${k * a} et ${k * b}.`, correction: m(`${k * a}x + ${k * b} = ${k}(${a}x + ${b})`),
    };
  };

  G["5e/proportionnalite"] = (niv) => {
    const u = arrondi(ri(5, 40) / 10, 1), n1 = ri(2, 6), n2 = ri(7, 15);
    if (niv === "vert") return {
      enonce: `${n1} cahiers coûtent ${fr(n1 * u)} €. Combien coûte 1 cahier ?`,
      champs: [{ label: "Prix (€) =", rep: u }], aide: `Divise le prix par le nombre de cahiers.`,
      correction: m(`${tx(arrondi(n1 * u, 2))} \\div ${n1} = ${tx(u)}`) + ` €.`,
    };
    if (niv === "bleu") return {
      enonce: `${n1} cahiers coûtent ${fr(arrondi(n1 * u, 2))} €. Combien coûtent ${n2} cahiers ?`,
      champs: [{ label: "Prix (€) =", rep: arrondi(n2 * u, 2) }], aide: `Passe par le prix d'un cahier.`,
      correction: `1 cahier : ${fr(u)} €, donc ${n2} cahiers : ${m(`${n2} \\times ${tx(u)} = ${tx(arrondi(n2 * u, 2))}`)} €.`,
    };
    const a = ri(2, 9), b = a * ri(2, 9) + ri(1, a - 1 || 1), c = ri(2, 12) * a;
    const x = arrondi(b * c / a, 4);
    return {
      enonce: `Complète ce tableau de proportionnalité.<table class="petit-tableau"><tr><td>${a}</td><td>${c}</td></tr><tr><td>${b}</td><td>?</td></tr></table>`,
      champs: [{ label: "? =", rep: x, tol: 0.006 }], aide: `Cherche par combien on multiplie ${a} pour obtenir ${c}.`,
      correction: `${fr(c)} = ${fr(a)} × ${fr(c / a)}, donc ? = ${fr(b)} × ${fr(c / a)} = ${fr(x)}.`,
    };
  };

  G["5e/aires"] = (niv) => {
    if (niv === "vert") {
      const b = ri(3, 15), h = ri(2, 12), tri = Math.random() < 0.5;
      return {
        enonce: tri ? `Calcule l'aire d'un triangle de base ${b} cm et de hauteur ${h} cm.` : `Calcule l'aire d'un rectangle de ${b} cm sur ${h} cm.`,
        champs: [{ label: "Aire (cm²) =", rep: tri ? b * h / 2 : b * h }],
        aide: tri ? m("\\dfrac{b \\times h}{2}") : m("L \\times \\ell"),
        correction: tri ? m(`\\dfrac{${b} \\times ${h}}{2} = ${tx(b * h / 2)}`) + ` cm².` : m(`${b} \\times ${h} = ${b * h}`) + ` cm².`,
      };
    }
    if (niv === "bleu") {
      const b = ri(3, 15), h = ri(2, 12), c = h + ri(1, 5);
      return {
        enonce: `Un parallélogramme a une base de ${b} cm, une hauteur relative à cette base de ${h} cm, et des côtés obliques de ${c} cm. Calcule son aire.`,
        champs: [{ label: "Aire (cm²) =", rep: b * h }],
        aide: `Aire = base × hauteur. Le côté oblique ne sert pas !`, correction: m(`${b} \\times ${h} = ${b * h}`) + ` cm².`,
      };
    }
    const r = ri(2, 12), A = arrondi(Math.PI * r * r, 1);
    return {
      enonce: `Calcule l'aire d'un disque de rayon ${r} cm, arrondie au dixième.`,
      champs: [{ label: "Aire (cm²) ≈", rep: A, tol: 0.051 }],
      aide: m("\\pi \\times r \\times r"), correction: m(`\\pi \\times ${r} \\times ${r} \\approx ${tx(A)}`) + ` cm².`,
    };
  };

  G["5e/arithmetique"] = (niv) => {
    if (niv === "vert") {
      const k = pick([2, 3, 5, 9, 10]), n = ri(100, 999);
      const ok = n % k === 0;
      return {
        enonce: `${n} est-il divisible par ${k} ?`,
        champs: [{ label: "Réponse", type: "choix", choix: ["Oui", "Non"], rep: ok ? "Oui" : "Non" }],
        aide: k === 3 || k === 9 ? `Calcule la somme des chiffres.` : `Regarde le chiffre des unités.`,
        correction: `${n} ${ok ? "est" : "n'est pas"} divisible par ${k}${ok ? ` : ${n} = ${k} × ${n / k}` : ""}.`,
      };
    }
    if (niv === "bleu") {
      const n = ri(2, 60), prems = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
      const ok = prems.includes(n);
      return {
        enonce: `${n} est-il un nombre premier ?`,
        champs: [{ label: "Réponse", type: "choix", choix: ["Oui", "Non"], rep: ok ? "Oui" : "Non" }],
        aide: `Un nombre premier a exactement deux diviseurs : 1 et lui-même.`,
        correction: ok ? `${n} n'a que deux diviseurs, 1 et ${n} : il est premier.` : `${n} = ${(() => { for (let d = 2; d < n; d++) if (n % d === 0) return `${d} × ${n / d}`; })()} : il n'est pas premier.`,
      };
    }
    const p = ri(1, 4), q = ri(0, 2), r = ri(0, 1), n = 2 ** p * 3 ** q * 5 ** r;
    return {
      enonce: `On écrit ${n} = ${m(`2^a \\times 3^b \\times 5^c`)}. Donne ${m("a")}, ${m("b")} et ${m("c")}.`,
      champs: [{ label: "a =", rep: p }, { label: "b =", rep: q }, { label: "c =", rep: r }],
      aide: `Divise ${n} par 2 tant que c'est possible, puis par 3, puis par 5.`,
      correction: m(`${n} = ${[...Array(p).fill(2), ...Array(q).fill(3), ...Array(r).fill(5)].join(" \\times ")} = 2^{${p}} \\times 3^{${q}} \\times 5^{${r}}`),
    };
  };

  // ===== 2nde (programme 2026) =====
  G["2nde/valeur-absolue"] = (niv) => {
    if (niv === "vert") {
      const x = arrondi(rnz(-90, 90) / pick([1, 10]), 1);
      return {
        enonce: `Donne la valeur absolue ${m(`|${tx(x)}|`)}.`,
        champs: [{ label: "Résultat", rep: Math.abs(x) }],
        aide: `La valeur absolue d'un nombre est sa distance à 0 : elle est toujours positive.`,
        correction: m(`|${tx(x)}| = ${tx(Math.abs(x))}`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-12, 12); let b; do b = rnz(-12, 12); while (b === a);
      return {
        enonce: `Sur une droite graduée, A a pour abscisse ${m(tx(a))} et B a pour abscisse ${m(tx(b))}. Calcule la distance AB.`,
        champs: [{ label: "AB =", rep: Math.abs(a - b) }],
        aide: `La distance entre deux nombres ${m("a")} et ${m("b")} est ${m("|a - b|")}.`,
        correction: m(`AB = |${tx(a)} - ${par(b)}| = |${tx(a - b)}| = ${tx(Math.abs(a - b))}`),
      };
    }
    const a = rnz(-8, 8), r = ri(1, 7);
    return {
      enonce: `Résous l'équation ${m(`|x ${a < 0 ? "+" : "-"} ${tx(Math.abs(a))}| = ${r}`)}.`,
      champs: [{ label: "Solutions (sépare-les par ;)", type: "ensemble", rep: [a - r, a + r] }],
      aide: `${m(`|x - a| = r`)} : la distance entre ${m("x")} et ${m("a")} vaut ${m("r")}, donc ${m("x = a - r")} ou ${m("x = a + r")}.`,
      correction: `La distance entre ${m("x")} et ${m(tx(a))} vaut ${r} : ${m(`x = ${tx(a)} - ${r} = ${tx(a - r)}`)} ou ${m(`x = ${tx(a)} + ${r} = ${tx(a + r)}`)}.`,
    };
  };

  G["2nde/image"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-6, 6), b = rnz(-9, 9), x = rnz(-5, 5);
      return {
        enonce: `${m(`f(x) = ${lin(a, b)}`)}. Calcule ${m(`f(${tx(x)})`)}.`,
        champs: [{ label: `f(${fr(x)}) =`, rep: a * x + b }],
        aide: `Remplace ${m("x")} par ${m(tx(x))}, avec des parenthèses s'il est négatif.`,
        correction: m(`f(${tx(x)}) = ${tx(a)} \\times ${par(x)} ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(a * x + b)}`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-3, 3), b = ri(-5, 5), c = ri(-6, 6), x = rnz(-4, 4);
      const v = a * x * x + b * x + c;
      return {
        enonce: `${m(`f(x) = ${tri(a, b, c)}`)}. Calcule ${m(`f(${tx(x)})`)}.`,
        champs: [{ label: `f(${fr(x)}) =`, rep: v }],
        aide: `Calcule d'abord ${m(`${par(x)}^2`)} : le carré d'un nombre négatif est positif. Puis applique les priorités.`,
        correction: m(`f(${tx(x)}) = ${tx(a)} \\times ${par(x)}^2 ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} \\times ${par(x)} ${c < 0 ? "-" : "+"} ${tx(Math.abs(c))} = ${tx(v)}`),
      };
    }
    const r = ri(1, 9), c = ri(-9, 9), k = r * r + c;
    return {
      enonce: `${m(`f(x) = x^2 ${c < 0 ? "-" : "+"} ${tx(Math.abs(c))}`)}. Trouve les antécédents de ${m(tx(k))} par ${m("f")}.`,
      champs: [{ label: "Antécédents (sépare-les par ;)", type: "ensemble", rep: [-r, r] }],
      aide: `Résous ${m(`f(x) = ${tx(k)}`)}, c'est-à-dire ${m(`x^2 = ${tx(k - c)}`)}. Une équation ${m("x^2 = a")} avec ${m("a > 0")} a deux solutions.`,
      correction: m(`x^2 ${c < 0 ? "-" : "+"} ${tx(Math.abs(c))} = ${tx(k)} \\iff x^2 = ${r * r} \\iff x = ${r}`) + " ou " + m(`x = -${r}`) + ".",
    };
  };

  G["2nde/vecteurs"] = (niv) => {
    if (niv === "vert") {
      const xa = ri(-6, 6), ya = ri(-6, 6), xb = ri(-6, 6), yb = ri(-6, 6);
      return {
        enonce: `${m(`A(${tx(xa)}\\,;\\,${tx(ya)})`)} et ${m(`B(${tx(xb)}\\,;\\,${tx(yb)})`)}. Donne les coordonnées du vecteur ${m("\\overrightarrow{AB}")}.`,
        champs: [{ label: "x =", rep: xb - xa }, { label: "y =", rep: yb - ya }],
        aide: `${m("\\overrightarrow{AB}\\,(x_B - x_A\\,;\\,y_B - y_A)")} : arrivée moins départ.`,
        correction: m(`\\overrightarrow{AB}\\,(${tx(xb)} - ${par(xa)}\\,;\\,${tx(yb)} - ${par(ya)}) = (${tx(xb - xa)}\\,;\\,${tx(yb - ya)})`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-5, 5), b = rnz(-5, 5), c = rnz(-5, 5), d = rnz(-5, 5), k = rnz(-3, 3);
      return {
        enonce: `${m(`\\vec u\\,(${tx(a)}\\,;\\,${tx(b)})`)} et ${m(`\\vec v\\,(${tx(c)}\\,;\\,${tx(d)})`)}. Donne les coordonnées de ${m(`\\vec u + ${k === 1 ? "" : k === -1 ? "-" : tx(k)}\\vec v`).replace("+ -", "- ")}.`,
        champs: [{ label: "x =", rep: a + k * c }, { label: "y =", rep: b + k * d }],
        aide: `On calcule coordonnée par coordonnée : ${m("x_u + k\\,x_v")} et ${m("y_u + k\\,y_v")}.`,
        correction: m(`(${tx(a)} + ${par(k)} \\times ${par(c)}\\,;\\,${tx(b)} + ${par(k)} \\times ${par(d)}) = (${tx(a + k * c)}\\,;\\,${tx(b + k * d)})`),
      };
    }
    const a = rnz(-6, 6), b = rnz(-6, 6), col = Math.random() < 0.5, k = rnz(-3, 3);
    const c = col ? k * a : a + rnz(-2, 2), d = col ? k * b : b;
    const det = a * d - b * c;
    return {
      enonce: `${m(`\\vec u\\,(${tx(a)}\\,;\\,${tx(b)})`)} et ${m(`\\vec v\\,(${tx(c)}\\,;\\,${tx(d)})`)} sont-ils colinéaires ?`,
      champs: [{ label: "Réponse", type: "choix", choix: ["Oui", "Non"], rep: det === 0 ? "Oui" : "Non" }],
      aide: `Calcule le déterminant ${m("\\det(\\vec u, \\vec v) = x_u\\,y_v - y_u\\,x_v")} : ils sont colinéaires si et seulement s'il vaut 0.`,
      correction: m(`\\det(\\vec u, \\vec v) = ${tx(a)} \\times ${par(d)} - ${par(b)} \\times ${par(c)} = ${tx(det)}`) + (det === 0 ? " : les vecteurs sont colinéaires." : " : il n'est pas nul, les vecteurs ne sont pas colinéaires."),
    };
  };

  G["2nde/inequation"] = (niv) => {
    // Réponse : le sens (choix) et la borne.
    const signe = (s) => ({ "<": "\\lt", ">": "\\gt", "≤": "\\leqslant", "≥": "\\geqslant" }[s]);
    const inverse = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" };
    let a, b, c, d, s;
    if (niv === "vert") { a = ri(2, 6); b = ri(-9, 9); c = 0; d = b + a * rnz(-6, 6); s = pick(["<", "≤", ">", "≥"]); }
    else if (niv === "bleu") { a = -ri(2, 6); b = ri(-9, 9); c = 0; d = b + a * rnz(-6, 6); s = pick(["<", "≤", ">", "≥"]); }
    else { a = rnz(-6, 6); do c = rnz(-6, 6); while (c === a); b = ri(-9, 9); d = b + (a - c) * rnz(-5, 5); s = pick(["<", "≤", ">", "≥"]); }
    const k = a - c, borne = (d - b) / k, sens = k > 0 ? s : inverse[s];
    const droite = c ? lin(c, d) : tx(d);
    return {
      enonce: `Résous ${m(`${lin(a, b)} ${signe(s)} ${droite}`)}. Les solutions sont les réels ${m("x")} tels que :`,
      champs: [{ label: "x", type: "choix", choix: ["<", ">", "≤", "≥"], rep: sens }, { label: "Borne :", rep: borne }],
      aide: `Regroupe les ${m("x")} à gauche et les nombres à droite. Quand tu divises par un nombre négatif, le sens de l'inégalité change.`,
      correction: m(`${lin(k, 0)} ${signe(s)} ${tx(d - b)}`) + (k < 0 ? ` ; on divise par ${m(tx(k))}, négatif : le sens change. ` : " ; on divise par " + m(tx(k)) + ". ") + m(`x ${signe(sens)} ${tx(borne)}`),
    };
  };

  G["2nde/evolution"] = (niv) => {
    if (niv === "vert") {
      const p = pick([20, 40, 50, 80, 120, 150, 200, 250]), t = pick([5, 10, 15, 20, 25, 30]), h = Math.random() < 0.5;
      const v = arrondi(p * (1 + (h ? t : -t) / 100), 2);
      return {
        enonce: `Un prix de ${fr(p)} € ${h ? "augmente" : "baisse"} de ${t} %. Quel est le nouveau prix ?`,
        champs: [{ label: "Nouveau prix (€) :", rep: v }],
        aide: `${h ? "Augmenter" : "Baisser"} de ${t} %, c'est multiplier par ${m(tx(1 + (h ? t : -t) / 100))}.`,
        correction: m(`${tx(p)} \\times ${tx(1 + (h ? t : -t) / 100)} = ${tx(v)}`) + " €.",
      };
    }
    if (niv === "bleu") {
      const t1 = pick([10, 20, 25, 30, 50]), t2 = pick([10, 20, 25, 40]), s1 = pick([1, -1]), s2 = pick([1, -1]);
      const cm = (1 + s1 * t1 / 100) * (1 + s2 * t2 / 100), tg = arrondi((cm - 1) * 100, 4);
      return {
        enonce: `Une quantité ${s1 > 0 ? "augmente" : "baisse"} de ${t1} %, puis ${s2 > 0 ? "augmente" : "baisse"} de ${t2} %. Quel est le taux d'évolution global, en % (négatif pour une baisse) ?`,
        champs: [{ label: "Taux global (%) :", rep: tg, tol: 0.001 }],
        aide: `On multiplie les coefficients multiplicateurs, puis ${m("t = CM - 1")}.`,
        correction: m(`${tx(1 + s1 * t1 / 100)} \\times ${tx(1 + s2 * t2 / 100)} = ${tx(arrondi(cm, 6))}`) + `, soit une évolution de ${fr(tg)} %.`,
      };
    }
    const t = pick([10, 20, 25, 30, 40, 50]), h = Math.random() < 0.5;
    const cm = 1 + (h ? t : -t) / 100, r = arrondi((1 / cm - 1) * 100, 1);
    return {
      enonce: `Un prix ${h ? "augmente" : "baisse"} de ${t} %. De quel pourcentage doit-il ${h ? "baisser" : "augmenter"} pour revenir au prix de départ ? Donne le taux réciproque en %, arrondi au dixième (négatif pour une baisse).`,
      champs: [{ label: "Taux réciproque (%) ≈", rep: r, tol: 0.051 }],
      aide: `Le coefficient réciproque est ${m("\\dfrac{1}{CM}")}. Le taux réciproque est ${m("\\dfrac{1}{CM} - 1")}.`,
      correction: m(`\\dfrac{1}{${tx(cm)}} \\approx ${tx(arrondi(1 / cm, 4))}`) + `, soit un taux d'environ ${fr(r)} %.`,
    };
  };

  G["2nde/repere"] = (niv) => {
    if (niv === "vert") {
      const xa = ri(-8, 8), ya = ri(-8, 8), xb = ri(-8, 8), yb = ri(-8, 8);
      return {
        enonce: `${m(`A(${tx(xa)}\\,;\\,${tx(ya)})`)} et ${m(`B(${tx(xb)}\\,;\\,${tx(yb)})`)}. Donne les coordonnées du milieu I de [AB].`,
        champs: [{ label: "x =", rep: (xa + xb) / 2 }, { label: "y =", rep: (ya + yb) / 2 }],
        aide: `${m("x_I = \\dfrac{x_A + x_B}{2}")} et ${m("y_I = \\dfrac{y_A + y_B}{2}")}.`,
        correction: m(`I\\left(\\dfrac{${tx(xa)} + ${par(xb)}}{2}\\,;\\,\\dfrac{${tx(ya)} + ${par(yb)}}{2}\\right) = (${tx((xa + xb) / 2)}\\,;\\,${tx((ya + yb) / 2)})`),
      };
    }
    if (niv === "bleu") {
      const [dx, dy] = pick([[3, 4], [6, 8], [5, 12], [8, 6], [4, 3], [2, 5], [1, 3], [7, 2]]);
      const xa = ri(-5, 5), ya = ri(-5, 5), xb = xa + dx * pick([1, -1]), yb = ya + dy * pick([1, -1]);
      const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
      return {
        enonce: `${m(`A(${tx(xa)}\\,;\\,${tx(ya)})`)} et ${m(`B(${tx(xb)}\\,;\\,${tx(yb)})`)} dans un repère orthonormé. Calcule AB${Number.isInteger(d) ? "" : " (arrondi au centième)"}.`,
        champs: [{ label: "AB ≈", rep: arrondi(d, 2), tol: 0.0051 }],
        aide: `${m("AB = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}")}.`,
        correction: m(`AB = \\sqrt{(${tx(xb - xa)})^2 + (${tx(yb - ya)})^2} = \\sqrt{${d2}}${Number.isInteger(d) ? ` = ${d}` : ` \\approx ${tx(arrondi(d, 2))}`}`),
      };
    }
    const xa = ri(-5, 5), pente = rnz(-4, 4), ya = ri(-6, 6);
    let xb; do xb = ri(-5, 5); while (xb === xa);
    const yb = ya + pente * (xb - xa), p = ya - pente * xa;
    return {
      enonce: `Donne l'équation réduite ${m("y = mx + p")} de la droite passant par ${m(`A(${tx(xa)}\\,;\\,${tx(ya)})`)} et ${m(`B(${tx(xb)}\\,;\\,${tx(yb)})`)}.`,
      champs: [{ label: "m =", rep: pente }, { label: "p =", rep: p }],
      aide: `${m("m = \\dfrac{y_B - y_A}{x_B - x_A}")}, puis ${m("p = y_A - m\\,x_A")}.`,
      correction: m(`m = \\dfrac{${tx(yb)} - ${par(ya)}}{${tx(xb)} - ${par(xa)}} = ${tx(pente)}`) + " ; " + m(`p = ${tx(ya)} - ${par(pente)} \\times ${par(xa)} = ${tx(p)}`) + " ; " + m(`y = ${lin(pente, p)}`) + ".",
    };
  };

  G["2nde/probabilites"] = (niv) => {
    if (niv === "vert") {
      const r = ri(2, 9), v = ri(2, 9), b = ri(1, 9), n = r + v + b, coul = pick([["rouge", r], ["verte", v], ["bleue", b]]);
      return {
        enonce: `Une urne contient ${r} boules rouges, ${v} vertes et ${b} bleues. On tire une boule au hasard. Quelle est la probabilité qu'elle soit ${coul[0]} ? (fraction acceptée, par exemple 3/14)`,
        champs: [{ label: "P =", rep: coul[1] / n, tol: 0.0005 }],
        aide: `Situation d'équiprobabilité : ${m("P = \\dfrac{\\text{nombre de cas favorables}}{\\text{nombre de cas possibles}}")}.`,
        correction: m(`P = \\dfrac{${coul[1]}}{${n}}${pgcd(coul[1], n) > 1 ? ` = ${frac(coul[1], n)}` : ""}`),
      };
    }
    if (niv === "bleu") {
      const pa = ri(2, 6) / 10, pb = ri(2, 6) / 10, pab = ri(Math.max(1, Math.round((pa + pb) * 10) - 10), Math.round(Math.min(pa, pb) * 10)) / 10; // P(A ∩ B) ≥ P(A) + P(B) − 1
      const v = arrondi(pa + pb - pab, 4);
      return {
        enonce: `${m(`P(A) = ${tx(pa)}`)}, ${m(`P(B) = ${tx(pb)}`)} et ${m(`P(A \\cap B) = ${tx(pab)}`)}. Calcule ${m("P(A \\cup B)")}.`,
        champs: [{ label: "P(A ∪ B) =", rep: v }],
        aide: `${m("P(A \\cup B) = P(A) + P(B) - P(A \\cap B)")}.`,
        correction: m(`P(A \\cup B) = ${tx(pa)} + ${tx(pb)} - ${tx(pab)} = ${tx(v)}`),
      };
    }
    const fa = ri(10, 40), fb = ri(10, 40), ga = ri(10, 40), gb = ri(10, 40);
    const tot = fa + fb, cible = pick([["filles", fa, fa + fb], ["garçons", ga, ga + gb]]);
    return {
      enonce: `Dans un lycée, ${fa} filles et ${ga} garçons sont demi-pensionnaires ; ${fb} filles et ${gb} garçons sont externes. On choisit au hasard un élève parmi les ${cible[0]}. Quelle est la probabilité qu'il soit demi-pensionnaire ? (arrondie au centième)`,
      champs: [{ label: "P ≈", rep: arrondi(cible[1] / cible[2], 2), tol: 0.0051 }],
      aide: `On ne regarde que la ligne (ou la colonne) des ${cible[0]} : c'est une probabilité conditionnelle, l'effectif total devient ${cible[2]}.`,
      correction: m(`P = \\dfrac{${cible[1]}}{${cible[2]}} \\approx ${tx(arrondi(cible[1] / cible[2], 2))}`) + (tot ? "" : ""),
    };
  };

  // ===== 1re spécialité =====
  G["1s/second-degre"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-4, 4), b = ri(-8, 8), c = ri(-8, 8);
      return {
        enonce: `Calcule le discriminant de ${m(`${tri(a, b, c)}`)}.`,
        champs: [{ label: "Δ =", rep: b * b - 4 * a * c }],
        aide: `${m("\\Delta = b^2 - 4ac")}, avec ${m(`a = ${tx(a)}`)}, ${m(`b = ${tx(b)}`)}, ${m(`c = ${tx(c)}`)}.`,
        correction: m(`\\Delta = ${par(b)}^2 - 4 \\times ${par(a)} \\times ${par(c)} = ${tx(b * b - 4 * a * c)}`),
      };
    }
    if (niv === "bleu") {
      const a = pick([1, 1, 2, -1, 3]), r1 = ri(-6, 6); let r2; do r2 = ri(-6, 6); while (r2 === r1);
      const b = -a * (r1 + r2), c = a * r1 * r2, D = b * b - 4 * a * c;
      return {
        enonce: `Résous ${m(`${tri(a, b, c)} = 0`)}.`,
        champs: [{ label: "Solutions (sépare-les par ;)", type: "ensemble", rep: [r1, r2] }],
        aide: `Calcule ${m("\\Delta")}. S'il est positif : ${m("x_1 = \\dfrac{-b - \\sqrt{\\Delta}}{2a}")} et ${m("x_2 = \\dfrac{-b + \\sqrt{\\Delta}}{2a}")}.`,
        correction: m(`\\Delta = ${tx(D)} = ${Math.sqrt(D)}^2`) + " ; " + m(`x_1 = \\dfrac{${tx(-b)} - ${Math.sqrt(D)}}{${tx(2 * a)}} = ${tx((-b - Math.sqrt(D)) / (2 * a))}`) + " ; " + m(`x_2 = \\dfrac{${tx(-b)} + ${Math.sqrt(D)}}{${tx(2 * a)}} = ${tx((-b + Math.sqrt(D)) / (2 * a))}`) + ".",
      };
    }
    const a = rnz(-3, 3), al = ri(-5, 5), be = ri(-9, 9);
    const b = -2 * a * al, c = a * al * al + be;
    return {
      enonce: `Donne les coordonnées du sommet de la parabole d'équation ${m(`y = ${tri(a, b, c)}`)}.`,
      champs: [{ label: "α =", rep: al }, { label: "β =", rep: be }],
      aide: `${m("\\alpha = -\\dfrac{b}{2a}")}, puis ${m("\\beta = f(\\alpha)")}.`,
      correction: m(`\\alpha = -\\dfrac{${tx(b)}}{2 \\times ${par(a)}} = ${tx(al)}`) + " ; " + m(`\\beta = f(${tx(al)}) = ${tx(be)}`) + ".",
    };
  };

  G["1s/derivee"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-5, 5), b = ri(-8, 8), c = ri(-9, 9), x0 = ri(-4, 4);
      return {
        enonce: `${m(`f(x) = ${tri(a, b, c)}`)}. Calcule le nombre dérivé ${m(`f'(${tx(x0)})`)}.`,
        champs: [{ label: `f'(${fr(x0)}) =`, rep: 2 * a * x0 + b }],
        aide: `Dérive d'abord : ${m("(ax^2 + bx + c)' = 2ax + b")}. Puis remplace ${m("x")} par ${m(tx(x0))}.`,
        correction: m(`f'(x) = ${lin(2 * a, b)}`) + " ; " + m(`f'(${tx(x0)}) = ${tx(2 * a)} \\times ${par(x0)} ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(2 * a * x0 + b)}`),
      };
    }
    if (niv === "bleu") {
      const a = rnz(-3, 3), b = ri(-4, 4), c = ri(-6, 6), x0 = ri(-3, 3);
      const v = 3 * a * x0 * x0 + 2 * b * x0 + c;
      return {
        enonce: `${m(`f(x) = ${tx(a) === "1" ? "" : tx(a) === "-1" ? "-" : tx(a)}x^3 ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))}x^2 ${c < 0 ? "-" : "+"} ${tx(Math.abs(c))}x`)}. Calcule ${m(`f'(${tx(x0)})`)}.`,
        champs: [{ label: `f'(${fr(x0)}) =`, rep: v }],
        aide: `${m("(x^3)' = 3x^2")}, ${m("(x^2)' = 2x")}, ${m("(x)' = 1")}.`,
        correction: m(`f'(x) = ${tri(3 * a, 2 * b, c)}`) + " ; " + m(`f'(${tx(x0)}) = ${tx(v)}`),
      };
    }
    const a = rnz(-3, 3), b = ri(-6, 6), c = ri(-6, 6), x0 = ri(-3, 3);
    const mm = 2 * a * x0 + b, y0 = a * x0 * x0 + b * x0 + c, p = y0 - mm * x0;
    return {
      enonce: `${m(`f(x) = ${tri(a, b, c)}`)}. Donne l'équation ${m("y = mx + p")} de la tangente à la courbe au point d'abscisse ${m(tx(x0))}.`,
      champs: [{ label: "m =", rep: mm }, { label: "p =", rep: p }],
      aide: `${m("y = f'(a)(x - a) + f(a)")} : calcule ${m(`f(${tx(x0)})`)} et ${m(`f'(${tx(x0)})`)}, puis développe.`,
      correction: m(`f(${tx(x0)}) = ${tx(y0)}`) + ", " + m(`f'(${tx(x0)}) = ${tx(mm)}`) + " ; " + m(`y = ${tx(mm)}(x - ${par(x0)}) + ${par(y0)} = ${lin(mm, p)}`),
    };
  };

  G["1s/suites"] = (niv) => {
    if (niv === "vert") {
      const u0 = ri(-10, 20), r = rnz(-6, 6), n = ri(5, 30);
      return {
        enonce: `${m("(u_n)")} est arithmétique, de premier terme ${m(`u_0 = ${tx(u0)}`)} et de raison ${m(tx(r))}. Calcule ${m(`u_{${n}}`)}.`,
        champs: [{ label: `u${n} =`, rep: u0 + n * r }],
        aide: `${m("u_n = u_0 + n\\,r")}.`,
        correction: m(`u_{${n}} = ${tx(u0)} + ${n} \\times ${par(r)} = ${tx(u0 + n * r)}`),
      };
    }
    if (niv === "bleu") {
      const u0 = pick([1, 2, 3, 5, -2, 4]), q = pick([2, 3, -2, 0.5]), n = ri(3, 7);
      const v = arrondi(u0 * q ** n, 6);
      return {
        enonce: `${m("(u_n)")} est géométrique, de premier terme ${m(`u_0 = ${tx(u0)}`)} et de raison ${m(tx(q))}. Calcule ${m(`u_{${n}}`)}.`,
        champs: [{ label: `u${n} =`, rep: v }],
        aide: `${m("u_n = u_0 \\times q^n")}.`,
        correction: m(`u_{${n}} = ${tx(u0)} \\times ${par(q)}^{${n}} = ${tx(v)}`),
      };
    }
    const u0 = ri(1, 10), r = ri(1, 5), n = ri(9, 30);
    const s = (n + 1) * (2 * u0 + n * r) / 2;
    return {
      enonce: `${m("(u_n)")} est arithmétique avec ${m(`u_0 = ${u0}`)} et ${m(`r = ${r}`)}. Calcule ${m(`S = u_0 + u_1 + \\cdots + u_{${n}}`)}.`,
      champs: [{ label: "S =", rep: s }],
      aide: `Somme de termes consécutifs : ${m("S = \\text{nombre de termes} \\times \\dfrac{\\text{premier} + \\text{dernier}}{2}")}.`,
      correction: m(`u_{${n}} = ${u0} + ${n} \\times ${r} = ${u0 + n * r}`) + " ; " + m(`S = ${n + 1} \\times \\dfrac{${u0} + ${u0 + n * r}}{2} = ${tx(s)}`),
    };
  };

  G["1s/produit-scalaire"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-6, 6), b = rnz(-6, 6), c = rnz(-6, 6), d = rnz(-6, 6);
      return {
        enonce: `Dans un repère orthonormé, ${m(`\\vec u\\,(${tx(a)}\\,;\\,${tx(b)})`)} et ${m(`\\vec v\\,(${tx(c)}\\,;\\,${tx(d)})`)}. Calcule ${m("\\vec u \\cdot \\vec v")}.`,
        champs: [{ label: "u · v =", rep: a * c + b * d }],
        aide: `${m("\\vec u \\cdot \\vec v = x\\,x' + y\\,y'")}.`,
        correction: m(`\\vec u \\cdot \\vec v = ${tx(a)} \\times ${par(c)} + ${par(b)} \\times ${par(d)} = ${tx(a * c + b * d)}`),
      };
    }
    if (niv === "bleu") {
      const u = ri(2, 8), v = ri(2, 8), [ang, cos] = pick([[60, 0.5], [120, -0.5], [90, 0], [0, 1], [180, -1]]);
      return {
        enonce: `${m(`\\|\\vec u\\| = ${u}`)}, ${m(`\\|\\vec v\\| = ${v}`)} et l'angle entre ${m("\\vec u")} et ${m("\\vec v")} mesure ${ang}°. Calcule ${m("\\vec u \\cdot \\vec v")}.`,
        champs: [{ label: "u · v =", rep: u * v * cos }],
        aide: `${m("\\vec u \\cdot \\vec v = \\|\\vec u\\| \\times \\|\\vec v\\| \\times \\cos(\\vec u, \\vec v)")}.`,
        correction: m(`\\vec u \\cdot \\vec v = ${u} \\times ${v} \\times \\cos(${ang}^\\circ) = ${u * v} \\times ${tx(cos)} = ${tx(u * v * cos)}`),
      };
    }
    const b = rnz(-5, 5), c = rnz(-5, 5), k = rnz(-6, 6), d = rnz(-4, 4);
    // u(k ; b) · v(c ; d) = 0 avec c ≠ 0 : on fixe la solution k entière.
    const y = -k * c / d;
    if (!Number.isInteger(y)) return G["1s/produit-scalaire"]("rouge");
    return {
      enonce: `${m(`\\vec u\\,(x\\,;\\,${tx(y)})`)} et ${m(`\\vec v\\,(${tx(c)}\\,;\\,${tx(d)})`)}. Pour quelle valeur de ${m("x")} sont-ils orthogonaux ?`,
      champs: [{ label: "x =", rep: k }],
      aide: `Orthogonaux : ${m("\\vec u \\cdot \\vec v = 0")}. Écris le produit scalaire en fonction de ${m("x")}, puis résous.`,
      correction: m(`${tx(c)}x + ${par(y)} \\times ${par(d)} = 0 \\iff ${tx(c)}x = ${tx(-y * d)} \\iff x = ${tx(k)}`) + (b ? "" : ""),
    };
  };

  G["1s/proba-cond"] = (niv) => {
    if (niv === "vert") {
      const pa = pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.8]), pab = arrondi(pa * pick([0.1, 0.2, 0.25, 0.5, 0.75]), 4);
      return {
        enonce: `${m(`P(A) = ${tx(pa)}`)} et ${m(`P(A \\cap B) = ${tx(pab)}`)}. Calcule ${m("P_A(B)")}.`,
        champs: [{ label: "P_A(B) =", rep: arrondi(pab / pa, 6) }],
        aide: `${m("P_A(B) = \\dfrac{P(A \\cap B)}{P(A)}")}.`,
        correction: m(`P_A(B) = \\dfrac{${tx(pab)}}{${tx(pa)}} = ${tx(arrondi(pab / pa, 6))}`),
      };
    }
    if (niv === "bleu") {
      const pa = pick([0.3, 0.4, 0.6, 0.7]), pba = pick([0.1, 0.2, 0.5, 0.9]);
      return {
        enonce: `${m(`P(A) = ${tx(pa)}`)} et ${m(`P_A(B) = ${tx(pba)}`)}. Calcule ${m("P(A \\cap B)")}.`,
        champs: [{ label: "P(A ∩ B) =", rep: arrondi(pa * pba, 6) }],
        aide: `${m("P(A \\cap B) = P(A) \\times P_A(B)")} : on multiplie le long de la branche de l'arbre.`,
        correction: m(`P(A \\cap B) = ${tx(pa)} \\times ${tx(pba)} = ${tx(arrondi(pa * pba, 6))}`),
      };
    }
    const pa = pick([0.3, 0.4, 0.6, 0.7]), p1 = pick([0.1, 0.2, 0.5, 0.8]), p2 = pick([0.05, 0.3, 0.4, 0.9]);
    const v = arrondi(pa * p1 + (1 - pa) * p2, 6);
    return {
      enonce: `${m(`P(A) = ${tx(pa)}`)}, ${m(`P_A(B) = ${tx(p1)}`)} et ${m(`P_{\\overline{A}}(B) = ${tx(p2)}`)}. Calcule ${m("P(B)")}.`,
      champs: [{ label: "P(B) =", rep: v }],
      aide: `Probabilités totales : ${m("P(B) = P(A)\\,P_A(B) + P(\\overline{A})\\,P_{\\overline{A}}(B)")}.`,
      correction: m(`P(B) = ${tx(pa)} \\times ${tx(p1)} + ${tx(arrondi(1 - pa, 4))} \\times ${tx(p2)} = ${tx(v)}`),
    };
  };

  G["1s/binomiale"] = (niv) => {
    const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
    if (niv === "vert") {
      const n = pick([10, 20, 25, 40, 50, 100]), p = pick([0.1, 0.2, 0.25, 0.3, 0.5]);
      return {
        enonce: `${m("X")} suit la loi binomiale ${m(`\\mathcal{B}(${n}\\,;\\,${tx(p)})`)}. Calcule l'espérance ${m("E(X)")}.`,
        champs: [{ label: "E(X) =", rep: arrondi(n * p, 6) }],
        aide: `${m("E(X) = n\\,p")}.`,
        correction: m(`E(X) = ${n} \\times ${tx(p)} = ${tx(arrondi(n * p, 6))}`),
      };
    }
    if (niv === "bleu") {
      const n = ri(3, 8), p = pick([0.1, 0.2, 0.3, 0.4, 0.5]);
      const v = arrondi((1 - p) ** n, 3);
      return {
        enonce: `${m(`X \\sim \\mathcal{B}(${n}\\,;\\,${tx(p)})`)}. Calcule ${m("P(X = 0)")}, arrondi au millième.`,
        champs: [{ label: "P(X = 0) ≈", rep: v, tol: 0.00051 }],
        aide: `${m("X = 0")} : aucun succès sur les ${n} épreuves, donc ${m(`(1 - p)^{${n}}`)}.`,
        correction: m(`P(X = 0) = ${tx(1 - p)}^{${n}} \\approx ${tx(v)}`),
      };
    }
    const n = ri(4, 6), k = ri(1, n - 1), p = pick([0.2, 0.3, 0.4, 0.5, 0.6]);
    const v = arrondi(comb(n, k) * p ** k * (1 - p) ** (n - k), 3);
    return {
      enonce: `${m(`X \\sim \\mathcal{B}(${n}\\,;\\,${tx(p)})`)}. Calcule ${m(`P(X = ${k})`)}, arrondi au millième.`,
      champs: [{ label: `P(X = ${k}) ≈`, rep: v, tol: 0.00051 }],
      aide: `${m("P(X = k) = \\dbinom{n}{k} p^k (1 - p)^{n - k}")}. Ici ${m(`\\dbinom{${n}}{${k}} = ${comb(n, k)}`)}.`,
      correction: m(`P(X = ${k}) = ${comb(n, k)} \\times ${tx(p)}^{${k}} \\times ${tx(arrondi(1 - p, 4))}^{${n - k}} \\approx ${tx(v)}`),
    };
  };

  G["1s/trigo"] = (niv) => {
    if (niv === "vert") {
      const [deg, num, den] = pick([[30, 1, 6], [45, 1, 4], [60, 1, 3], [90, 1, 2], [120, 2, 3], [135, 3, 4], [150, 5, 6], [180, 1, 1], [270, 3, 2], [210, 7, 6]]);
      return {
        enonce: `Convertis ${deg}° en radians. Écris la mesure sous la forme ${m("k\\pi")} et donne ${m("k")} (fraction acceptée, par exemple 2/3).`,
        champs: [{ label: "k =", rep: num / den }],
        aide: `${m("180^\\circ = \\pi")} rad, donc ${m(`${deg}^\\circ = \\dfrac{${deg}}{180}\\pi`)}.`,
        correction: m(`${deg}^\\circ = \\dfrac{${deg}}{180}\\pi = ${den === 1 ? (num === 1 ? "" : num) : `\\dfrac{${num}}{${den}}`}\\pi`),
      };
    }
    if (niv === "bleu") {
      const vals = [["\\dfrac{\\pi}{6}", "√3/2", "1/2"], ["\\dfrac{\\pi}{4}", "√2/2", "√2/2"], ["\\dfrac{\\pi}{3}", "1/2", "√3/2"], ["\\dfrac{\\pi}{2}", "0", "1"], ["\\pi", "−1", "0"], ["0", "1", "0"], ["\\dfrac{2\\pi}{3}", "−1/2", "√3/2"]];
      const [x, c, s] = pick(vals), f = pick(["cos", "sin"]);
      return {
        enonce: `Donne la valeur exacte de ${m(`\\${f}\\left(${x}\\right)`)}.`,
        champs: [{ label: "Valeur", type: "choix", choix: ["0", "1/2", "√2/2", "√3/2", "1", "−1/2", "−1"], rep: f === "cos" ? c : s }],
        aide: `Place le point sur le cercle trigonométrique : le cosinus est l'abscisse, le sinus est l'ordonnée.`,
        correction: m(`\\${f}\\left(${x}\\right)`) + ` = ${f === "cos" ? c : s}.`,
      };
    }
    const den = pick([3, 4, 6]), a = pick([1, -1]) * (2 * den * ri(1, 3) + ri(1, den - 1) * pick([1, -1]));
    // mesure principale de a·π/den : dans ]−π ; π]
    let k = a / den; while (k > 1) k -= 2; while (k <= -1) k += 2;
    return {
      enonce: `Donne la mesure principale de ${m(`\\dfrac{${a}\\pi}{${den}}`)} sous la forme ${m("k\\pi")} avec ${m("k \\in \\left]-1\\,;\\,1\\right]")}. Donne ${m("k")} (fraction acceptée).`,
      champs: [{ label: "k =", rep: arrondi(k, 8), tol: 1e-6 }],
      aide: `Ajoute ou retire des tours complets (${m("2\\pi")}, c'est-à-dire ${m(`\\dfrac{${2 * den}\\pi}{${den}}`)}) jusqu'à tomber dans ${m("\\left]-\\pi\\,;\\,\\pi\\right]")}.`,
      correction: m(`\\dfrac{${a}\\pi}{${den}} = ${frac(Math.round(k * den), den)}\\pi + ${tx(Math.round((a / den - k) / 2))} \\times 2\\pi`) + ", donc la mesure principale est " + m(`${frac(Math.round(k * den), den)}\\pi`) + ".",
    };
  };

  // ===== Terminale =====
  G["tle/limites"] = (niv) => {
    if (niv === "vert") {
      const a = rnz(-6, 6), b = ri(-5, 5), c = rnz(-5, 5), d = ri(-5, 5);
      return {
        enonce: `Calcule ${m(`\\lim\\limits_{x \\to +\\infty} \\dfrac{${tri(a, b, 1)}}{${tri(c, d, 2)}}`)} (fraction acceptée).`,
        champs: [{ label: "Limite =", rep: a / c }],
        aide: `Factorise par le terme de plus haut degré : ${m("x^2")} au numérateur et au dénominateur.`,
        correction: `La limite est le quotient des termes de plus haut degré : ${m(`\\dfrac{${tri(a, 0, 0)}}{${tri(c, 0, 0)}} = ${frac(a, c)}`)}.`,
      };
    }
    if (niv === "bleu") {
      const [q, rep] = pick([["0{,}5", "0"], ["1{,}2", "+∞"], ["-0{,}8", "0"], ["3", "+∞"], ["\\dfrac{2}{3}", "0"], ["1", "1"], ["-2", "pas de limite"]]);
      return {
        enonce: `Quelle est la limite de ${m(`q^n`)} quand ${m("n \\to +\\infty")}, pour ${m(`q = ${q}`)} ?`,
        champs: [{ label: "Limite", type: "choix", choix: ["0", "1", "+∞", "pas de limite"], rep }],
        aide: `Si ${m("-1 < q < 1")}, ${m("q^n \\to 0")}. Si ${m("q > 1")}, ${m("q^n \\to +\\infty")}. Si ${m("q = 1")}, la suite est constante. Si ${m("q \\leqslant -1")}, pas de limite.`,
        correction: `Pour ${m(`q = ${q}`)} : la limite est ${rep}.`,
      };
    }
    const k = rnz(-5, 5), c = ri(-6, 6);
    return {
      enonce: `Calcule ${m(`\\lim\\limits_{x \\to +\\infty} \\left(${tx(k)}x\\,\\mathrm{e}^{-x} ${c < 0 ? "-" : "+"} ${tx(Math.abs(c))}\\right)`)}.`,
      champs: [{ label: "Limite =", rep: c }],
      aide: `Croissances comparées : ${m("\\lim\\limits_{x \\to +\\infty} x\\,\\mathrm{e}^{-x} = \\lim\\limits_{x \\to +\\infty} \\dfrac{x}{\\mathrm{e}^{x}} = 0")}.`,
      correction: `${m("x\\,\\mathrm{e}^{-x} \\to 0")} (croissances comparées), donc la limite est ${m(tx(c))}.`,
    };
  };

  G["tle/log-exp"] = (niv) => {
    if (niv === "vert") {
      const a = pick([2, 3, 5, 7, 10, 0.5, 4, 20]);
      const v = arrondi(Math.log(a), 2);
      return {
        enonce: `Résous ${m(`\\mathrm{e}^{x} = ${tx(a)}`)}. Donne la solution arrondie au centième.`,
        champs: [{ label: "x ≈", rep: v, tol: 0.0051 }],
        aide: `${m("\\mathrm{e}^{x} = a \\iff x = \\ln a")} (pour ${m("a > 0")}).`,
        correction: m(`x = \\ln ${tx(a)} \\approx ${tx(v)}`),
      };
    }
    if (niv === "bleu") {
      const a = ri(2, 9), b = ri(2, 9), op = pick(["+", "-"]);
      const rep = op === "+" ? a * b : a / b;
      return {
        enonce: `Écris ${m(`\\ln ${a} ${op} \\ln ${b}`)} sous la forme ${m("\\ln c")}. Donne ${m("c")} (fraction acceptée).`,
        champs: [{ label: "c =", rep }],
        aide: op === "+" ? `${m("\\ln a + \\ln b = \\ln(ab)")}.` : `${m("\\ln a - \\ln b = \\ln\\left(\\dfrac{a}{b}\\right)")}.`,
        correction: m(op === "+" ? `\\ln ${a} + \\ln ${b} = \\ln(${a} \\times ${b}) = \\ln ${a * b}` : `\\ln ${a} - \\ln ${b} = \\ln\\left(${frac(a, b)}\\right)`),
      };
    }
    const q = pick([2, 3, 1.5, 1.1]), N = pick([100, 1000, 5000, 10000, 50]);
    const n = Math.floor(Math.log(N) / Math.log(q)) + 1;
    return {
      enonce: `Quel est le plus petit entier ${m("n")} tel que ${m(`${tx(q)}^{n} > ${tx(N)}`)} ?`,
      champs: [{ label: "n =", rep: n }],
      aide: `Applique ${m("\\ln")} (fonction croissante) : ${m(`n \\ln ${tx(q)} > \\ln ${tx(N)}`)}, puis divise par ${m(`\\ln ${tx(q)} > 0`)}.`,
      correction: m(`n > \\dfrac{\\ln ${tx(N)}}{\\ln ${tx(q)}} \\approx ${tx(arrondi(Math.log(N) / Math.log(q), 3))}`) + `, donc ${m(`n = ${n}`)}.`,
    };
  };

  G["tle/integrales"] = (niv) => {
    if (niv === "vert") {
      const k = rnz(-6, 6), a = ri(-3, 3), b = a + ri(1, 5);
      return {
        enonce: `Calcule ${m(`\\displaystyle\\int_{${a}}^{${b}} ${tx(k)}\\,\\mathrm{d}x`)}.`,
        champs: [{ label: "Intégrale =", rep: k * (b - a) }],
        aide: `Une primitive de ${m(tx(k))} est ${m(`${tx(k)}x`)}. ${m("\\int_a^b f = F(b) - F(a)")}.`,
        correction: m(`\\left[${tx(k)}x\\right]_{${a}}^{${b}} = ${tx(k)} \\times ${par(b)} - ${tx(k)} \\times ${par(a)} = ${tx(k * (b - a))}`),
      };
    }
    if (niv === "bleu") {
      const mm = rnz(-4, 4) * 2, p = ri(-5, 5), a = ri(-2, 2), b = a + ri(1, 4);
      const F = (x) => mm / 2 * x * x + p * x, v = F(b) - F(a);
      return {
        enonce: `Calcule ${m(`\\displaystyle\\int_{${a}}^{${b}} (${lin(mm, p)})\\,\\mathrm{d}x`)}.`,
        champs: [{ label: "Intégrale =", rep: v }],
        aide: `Une primitive de ${m(lin(mm, p))} est ${m(`F(x) = ${tri(mm / 2, p, 0)}`)}. Calcule ${m("F(b) - F(a)")}.`,
        correction: m(`\\left[${tri(mm / 2, p, 0)}\\right]_{${a}}^{${b}} = ${tx(F(b))} - ${par(F(a))} = ${tx(v)}`),
      };
    }
    const al = rnz(-3, 3) * 3, b = ri(1, 3);
    const v = al / 3 * b ** 3;
    return {
      enonce: `Calcule ${m(`\\displaystyle\\int_{0}^{${b}} ${tx(al)}x^2\\,\\mathrm{d}x`)}.`,
      champs: [{ label: "Intégrale =", rep: v }],
      aide: `Une primitive de ${m("x^2")} est ${m("\\dfrac{x^3}{3}")}.`,
      correction: m(`\\left[${tx(al / 3)}x^3\\right]_{0}^{${b}} = ${tx(al / 3)} \\times ${b ** 3} = ${tx(v)}`),
    };
  };

  G["tle/suites"] = (niv) => {
    if (niv === "vert") {
      const a = pick([0.5, 2, 0.8, 3, -0.5]), b = rnz(-5, 5); let u0; do u0 = ri(-4, 6); while (Math.abs(u0 - b / (1 - a)) < 1e-9);
      const u1 = arrondi(a * u0 + b, 6), u2 = arrondi(a * u1 + b, 6);
      return {
        enonce: `${m(`u_0 = ${tx(u0)}`)} et ${m(`u_{n+1} = ${tx(a)}\\,u_n ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))}`)}. Calcule ${m("u_2")}.`,
        champs: [{ label: "u2 =", rep: u2 }],
        aide: `Calcule d'abord ${m("u_1")} à partir de ${m("u_0")}, puis ${m("u_2")} à partir de ${m("u_1")}.`,
        correction: m(`u_1 = ${tx(a)} \\times ${par(u0)} ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(u1)}`) + " ; " + m(`u_2 = ${tx(a)} \\times ${par(u1)} ${b < 0 ? "-" : "+"} ${tx(Math.abs(b))} = ${tx(u2)}`),
      };
    }
    if (niv === "bleu") {
      const a = pick([0.5, 0.2, 0.8, 0.25, 0.9]), b = ri(1, 9);
      const l = arrondi(b / (1 - a), 6);
      return {
        enonce: `${m(`u_{n+1} = ${tx(a)}\\,u_n + ${b}`)} converge vers un réel ${m("\\ell")} qui vérifie ${m(`\\ell = ${tx(a)}\\,\\ell + ${b}`)}. Calcule ${m("\\ell")}.`,
        champs: [{ label: "ℓ =", rep: l }],
        aide: `Résous l'équation du premier degré : ${m(`\\ell - ${tx(a)}\\,\\ell = ${b}`)}.`,
        correction: m(`${tx(arrondi(1 - a, 4))}\\,\\ell = ${b} \\iff \\ell = \\dfrac{${b}}{${tx(arrondi(1 - a, 4))}} = ${tx(l)}`),
      };
    }
    const u0 = pick([1000, 2000, 500]), q = pick([0.9, 0.8, 0.95]), s = pick([100, 200, 50, 10]);
    const n = Math.floor(Math.log(s / u0) / Math.log(q)) + 1;
    return {
      enonce: `${m(`u_n = ${tx(u0)} \\times ${tx(q)}^{n}`)}. À partir de quel rang ${m("n")} a-t-on ${m(`u_n < ${s}`)} ?`,
      champs: [{ label: "n =", rep: n }],
      aide: `${m(`${tx(q)}^{n} < ${tx(s / u0)}`)} ; applique ${m("\\ln")} et attention : ${m(`\\ln ${tx(q)} < 0`)}, le sens de l'inégalité change.`,
      correction: m(`n > \\dfrac{\\ln ${tx(s / u0)}}{\\ln ${tx(q)}} \\approx ${tx(arrondi(Math.log(s / u0) / Math.log(q), 3))}`) + `, donc ${m(`n = ${n}`)}.`,
    };
  };

  window.MMC_GENERATEURS = G;

  // ---------- Interface ----------
  const NIVEAUX = [["vert", "Vert", "je m'entraîne"], ["bleu", "Bleu", "j'approfondis"], ["rouge", "Rouge", "je relève le défi"]];
  let compteur = 0;

  function typeset(el) {
    const mj = window.MathJax;
    if (mj && mj.startup && mj.startup.promise) mj.startup.promise.then(() => mj.typesetPromise([el])).catch(() => {});
    else document.addEventListener("mmc:mathjax-pret", () => typeset(el), { once: true });
  }

  // ---------- Cartes coup de pouce ----------
  // Trois cartes qui s'ouvrent l'une après l'autre : l'indice propre à la question
  // (q.aide), la méthode du type d'exercice (ci-dessous), puis un exemple semblable corrigé.
  // Une entrée peut être un texte, ou un objet { vert, bleu, rouge } si la méthode change.
  const etapes = (...t) => `<ol>${t.map((x) => `<li>${x}</li>`).join("")}</ol>`;
  const METHODES = {
    "2nde/valeur-absolue": etapes(`${m("|x - a|")} est la distance entre ${m("x")} et ${m("a")} sur la droite graduée.`, `${m("|x - a| \\le r")} : ${m("x")} est à distance au plus ${m("r")} de ${m("a")}, donc ${m("x \\in [a - r \\,;\\, a + r]")}.`, "Le centre est le milieu de l'intervalle, le rayon la moitié de sa longueur.", `Équation ${m("|x - a| = r")} : ${m("x = a - r")} ou ${m("x = a + r")}.`),
    "2nde/image": etapes(`Remplace chaque ${m("x")} par la valeur, entre parenthèses si elle est négative.`, "Calcule d'abord les puissances, puis les produits, puis les sommes.", "Pour un antécédent, résous l'équation f(x) = valeur."),
    "2nde/vecteurs": etapes(`Coordonnées de ${m("\\overrightarrow{AB}")} : ${m("(x_B - x_A \\,;\\, y_B - y_A)")}.`, "Somme : on additionne les abscisses, puis les ordonnées.", `Colinéarité : ${m("\\det(\\vec u, \\vec v) = xy' - x'y")} vaut 0.`),
    "2nde/inequation": etapes(`Rassemble les ${m("x")} d'un côté, les nombres de l'autre.`, "Divise par le coefficient de x.", "Si ce coefficient est négatif, le sens de l'inégalité change."),
    "2nde/evolution": etapes(`Coefficient multiplicateur : ${m("1 + \\dfrac{t}{100}")} (hausse) ou ${m("1 - \\dfrac{t}{100}")} (baisse).`, "Évolutions successives : on multiplie les coefficients.", "Taux global = coefficient global − 1, en pourcentage.", `Taux réciproque : coefficient ${m("\\dfrac{1}{CM}")}, puis on retire 1.`),
    "2nde/repere": etapes(`Milieu : ${m("\\left(\\dfrac{x_A + x_B}{2} \\,;\\, \\dfrac{y_A + y_B}{2}\\right)")}.`, `Distance : ${m("AB = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}")}.`, "Calcule les différences d'abord, puis leurs carrés.", `Équation de droite : ${m("m = \\dfrac{y_B - y_A}{x_B - x_A}")}, puis ${m("p = y_A - m\\,x_A")}.`),
    "2nde/probabilites": etapes("Compte les issues favorables et les issues possibles.", `${m("P(A) = \\dfrac{\\text{favorables}}{\\text{possibles}}")} quand les issues sont équiprobables.`, `${m("P(\\bar A) = 1 - P(A)")} et ${m("P(A \\cup B) = P(A) + P(B) - P(A \\cap B)")}.`),
    "1s/second-degre": etapes(`Identifie ${m("a")}, ${m("b")}, ${m("c")} avec leur signe.`, `${m("\\Delta = b^2 - 4ac")}.`, `${m("\\Delta > 0")} : deux racines ${m("\\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}")} ; ${m("\\Delta = 0")} : une racine ${m("-\\dfrac{b}{2a}")} ; ${m("\\Delta < 0")} : aucune.`, `Sommet : ${m("\\alpha = -\\dfrac{b}{2a}")}, ${m("\\beta = f(\\alpha)")}.`),
    "1s/derivee": etapes(`${m("(x^n)' = nx^{n-1}")}, ${m("(k)' = 0")}, ${m("(ku)' = ku'")}.`, "Dérive terme par terme.", `Nombre dérivé : remplace ${m("x")} dans ${m("f'(x)")}. Tangente : ${m("y = f'(a)(x - a) + f(a)")}.`),
    "1s/suites": etapes(`Arithmétique : ${m("u_n = u_0 + nr")} ; géométrique : ${m("u_n = u_0 \\times q^n")}.`, `Somme arithmétique : nombre de termes × ${m("\\dfrac{\\text{premier} + \\text{dernier}}{2}")}.`, `Somme géométrique : premier terme × ${m("\\dfrac{1 - q^{\\text{nb termes}}}{1 - q}")}.`),
    "1s/produit-scalaire": etapes(`En coordonnées : ${m("\\vec u \\cdot \\vec v = xx' + yy'")}.`, `Avec les normes : ${m("\\vec u \\cdot \\vec v = \\|\\vec u\\| \\times \\|\\vec v\\| \\times \\cos\\theta")}.`, "Deux vecteurs sont orthogonaux si leur produit scalaire est nul."),
    "1s/proba-cond": etapes("Dessine l'arbre pondéré : chaque branche porte une probabilité.", "La somme des branches issues d'un même nœud vaut 1.", "Probabilité d'un chemin : on multiplie. Probabilités totales : on additionne les chemins.", `${m("P_B(A) = \\dfrac{P(A \\cap B)}{P(B)}")}.`),
    "1s/binomiale": etapes(`Repère ${m("n")} (nombre de répétitions) et ${m("p")} (probabilité du succès).`, `${m("P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k}")}.`, `Espérance : ${m("E(X) = np")}.`),
    "1s/trigo": etapes(`Degrés vers radians : multiplie par ${m("\\dfrac{\\pi}{180}")}.`, "Place le point sur le cercle trigonométrique.", "Retire des tours complets (2π) pour te ramener à une valeur connue.", `Valeurs à connaître : ${m("\\dfrac{\\pi}{6}, \\dfrac{\\pi}{4}, \\dfrac{\\pi}{3}, \\dfrac{\\pi}{2}")} et leurs symétriques.`),
    "tle/limites": {
      vert: etapes("Repère le terme de plus haut degré en haut et en bas.", "Factorise par ce terme : les autres tendent vers 0.", "La limite est le quotient des coefficients de plus haut degré (s'ils ont le même degré)."),
      bleu: etapes(`${m("q > 1")} : ${m("q^n \\to +\\infty")}.`, `${m("-1 < q < 1")} : ${m("q^n \\to 0")}.`, `${m("q = 1")} : la suite vaut toujours 1 ; ${m("q \\le -1")} : pas de limite.`),
      rouge: etapes(`Croissances comparées : ${m("x\\,\\mathrm{e}^{-x} \\to 0")} et ${m("\\dfrac{\\mathrm{e}^x}{x} \\to +\\infty")} en ${m("+\\infty")}.`, "Repère le terme qui tend vers 0 grâce à elles.", "Ajoute la constante qui reste."),
    },
    "tle/log-exp": etapes(`${m("e^a = b \\iff a = \\ln b")} (pour ${m("b > 0")}).`, `${m("\\ln(ab) = \\ln a + \\ln b")}, ${m("\\ln(a^n) = n\\ln a")}.`, "Isole l'exponentielle (ou le logarithme) avant d'appliquer la fonction réciproque.", `Seuil ${m("q^n > S")} : applique ln, puis divise par ${m("\\ln q")} (attention, si ${m("\\ln q < 0")} le sens change).`),
    "tle/integrales": etapes("Trouve une primitive F de f.", `${m("\\displaystyle\\int_a^b f(x)\\,dx = F(b) - F(a)")}.`, "Calcule F(b) et F(a) séparément, puis soustrais."),
    "tle/suites": etapes("Par récurrence : calcule les termes un par un, en remplaçant le terme précédent.", `Suite géométrique : ${m("q^n \\to 0")} si ${m("|q| < 1")}, ${m("+\\infty")} si ${m("q > 1")}.`, "Suite arithmético-géométrique : cherche le point fixe ℓ (ℓ = aℓ + b).", "La suite v = u − ℓ est géométrique de raison a."),
    "3e/puissances": {
      vert: etapes(`Écris le produit en entier : ${m("a^n = a \\times a \\times \\cdots \\times a")} (${m("n")} facteurs).`, "Calcule de proche en proche.", "Signe : base négative et nombre de facteurs pair, résultat positif ; impair, résultat négatif."),
      bleu: etapes(`Produit : ${m("10^a \\times 10^b = 10^{a+b}")}.`, `Quotient : ${m("\\dfrac{10^a}{10^b} = 10^{a-b}")}.`, "Attention aux exposants négatifs : soustraire un négatif revient à ajouter."),
      rouge: etapes("Calcule d'abord l'exposant du numérateur (on additionne).", "Soustrais l'exposant du dénominateur.", "La base ne change pas."),
    },
    "3e/notation-scientifique": etapes(`Écris un nombre ${m("a")} avec un seul chiffre non nul avant la virgule.`, `Compte de combien de rangs la virgule s'est déplacée : c'est ${m("n")}.`, `Vers la gauche (grand nombre) : ${m("n")} positif. Vers la droite (petit nombre) : ${m("n")} négatif.`, `Pour un produit : multiplie les ${m("a")}, additionne les exposants, puis réajuste ${m("a")} entre 1 et 10.`),
    "3e/racine": etapes(`${m("\\sqrt{x}")} est le nombre positif dont le carré vaut ${m("x")}.`, "Récite les carrés parfaits : 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144…", `Pour encadrer ${m("\\sqrt{k}")}, cherche les deux carrés parfaits qui entourent ${m("k")}.`, `${m("(\\sqrt{x})^2 = x")}.`),
    "3e/developper": {
      vert: etapes("Multiplie le nombre devant la parenthèse par chaque terme de la parenthèse.", "Attention aux signes : un moins devant change tous les signes.", "Regroupe les termes en x, puis les nombres."),
      bleu: etapes("Double distributivité : chaque terme de la 1re parenthèse multiplie chaque terme de la 2e (4 produits).", "Écris les 4 produits avec leur signe.", `Réduis : regroupe les ${m("x^2")}, les ${m("x")}, puis les nombres.`),
      rouge: etapes(`Repère l'identité : ${m("(a+b)^2 = a^2 + 2ab + b^2")}, ${m("(a-b)^2 = a^2 - 2ab + b^2")}, ${m("(a+b)(a-b) = a^2 - b^2")}.`, `Identifie ${m("a")} et ${m("b")}.`, `N'oublie pas le double produit ${m("2ab")} pour un carré.`),
    },
    "3e/identite": etapes(`Reconnais la forme ${m("a^2 - b^2")} : deux carrés séparés par un moins.`, `Trouve ${m("a")} et ${m("b")} (les racines des deux carrés).`, `Écris ${m("(a - b)(a + b)")}.`, `Pour un calcul mental comme ${m("51 \\times 49")}, écris-le ${m("(50+1)(50-1) = 50^2 - 1^2")}.`),
    "3e/equation": etapes(`Rassemble les termes en ${m("x")} d'un côté (en ajoutant ou soustrayant le même terme des deux côtés).`, "Rassemble les nombres de l'autre côté.", `Divise par le coefficient de ${m("x")}.`, `Vérifie en remplaçant ${m("x")} dans l'équation de départ.`),
    "3e/produit-nul": etapes("Un produit est nul si et seulement si l'un de ses facteurs est nul.", "Écris : premier facteur = 0 ou second facteur = 0.", "Résous chacune des deux petites équations.", `Pour ${m("x^2 - k^2 = 0")}, factorise d'abord : ${m("(x - k)(x + k) = 0")}.`),
    "3e/pythagore": etapes("Repère l'hypoténuse : le côté opposé à l'angle droit, le plus long.", `Écris l'égalité : ${m("BC^2 = AB^2 + AC^2")}.`, "Remplace les longueurs connues et calcule.", "Pour un côté de l'angle droit, fais une soustraction. Termine par la racine carrée."),
    "3e/statistiques": {
      vert: etapes("Additionne toutes les valeurs.", "Divise par le nombre de valeurs."),
      bleu: etapes("Range les valeurs dans l'ordre croissant.", "Effectif impair : la médiane est la valeur du milieu.", "Effectif pair : c'est la moyenne des deux valeurs du milieu."),
      rouge: etapes("Moyenne pondérée : multiplie chaque note par son effectif, puis additionne.", "Divise par l'effectif total (la somme des effectifs).", "Étendue = plus grande valeur − plus petite valeur."),
    },
    "3e/fractions": {
      vert: etapes("Même dénominateur : on garde le dénominateur.", "On additionne (ou soustrait) les numérateurs.", "Simplifie si possible."),
      bleu: etapes("Cherche un dénominateur commun (un multiple des deux).", "Transforme chaque fraction pour avoir ce dénominateur.", "Additionne les numérateurs, puis simplifie."),
      rouge: etapes("Diviser par une fraction, c'est multiplier par son inverse.", "Multiplie numérateurs entre eux et dénominateurs entre eux.", "Simplifie le résultat."),
    },
    "3e/ratio": etapes("Additionne les nombres du ratio : c'est le nombre de parts.", "Divise le total par le nombre de parts : c'est la valeur d'une part.", "Multiplie la valeur d'une part par le nombre de parts de chacun.", "Vérifie que la somme redonne le total."),
    "1re/proportion": etapes(`Proportion = ${m("\\dfrac{\\text{partie}}{\\text{total}}")}, à multiplier par 100 pour un pourcentage.`, `Prendre ${m("p\\,\\%")} d'une quantité : multiplier par ${m("\\dfrac{p}{100}")}.`, "Proportion d'une proportion : on multiplie les deux proportions."),
    "1re/coefficient": etapes(`Hausse de ${m("t\\,\\%")} : coefficient ${m("1 + \\dfrac{t}{100}")}. Baisse : ${m("1 - \\dfrac{t}{100}")}.`, "Nouvelle valeur = ancienne valeur × coefficient.", "Pour retrouver la valeur de départ, divise par le coefficient (on ne soustrait pas le pourcentage)."),
    "1re/taux": etapes(`Taux d'évolution = ${m("\\dfrac{V_A - V_D}{V_D}")}, puis × 100.`, "Évolutions successives : on multiplie les coefficients, on n'additionne pas les pourcentages.", `Évolution réciproque : coefficient ${m("\\dfrac{1}{CM}")}, puis on retire 1.`),
    "1re/suite-arithmetique": etapes(`Une suite arithmétique ajoute toujours la même raison ${m("r")}.`, `Formule : ${m("u_n = u_0 + n \\times r")}.`, `Avec deux termes : ${m("r = \\dfrac{u_q - u_p}{q - p}")}, puis retrouve ${m("u_0")}.`, `Pour un seuil : écris l'inéquation ${m("u_n > S")} et résous-la (${m("n")} entier).`),
    "1re/suite": etapes(`Forme explicite : remplace ${m("n")} par sa valeur et calcule.`, `Forme récurrente : calcule ${m("u_1")} à partir de ${m("u_0")}, puis ${m("u_2")}, puis ${m("u_3")}, l'un après l'autre.`, "Écris chaque étape pour ne pas te perdre dans les signes."),
    "1re/affine": etapes(`Image : remplace ${m("x")} par la valeur et calcule ${m("ax + b")}.`, `Coefficient directeur : ${m("a = \\dfrac{f(v) - f(u)}{v - u}")}.`, `Ordonnée à l'origine : ${m("b = f(u) - a \\times u")}.`),
    "6e/triangle-constructible": etapes("Repère la plus grande longueur.", "Additionne les deux autres.", "Si cette somme est plus grande que la plus grande longueur, le triangle est constructible. Égale : triangle « plat ». Plus petite : impossible."),
    "6e/decimaux": etapes("Multiplier par 10, 100, 1 000 : la virgule se décale de 1, 2, 3 rangs vers la droite.", "Diviser : la virgule se décale vers la gauche. Ajoute des zéros si besoin.", "Pour comparer : compare d'abord les parties entières, puis les dixièmes, puis les centièmes…"),
    "6e/division": etapes("Division euclidienne : cherche combien de fois le diviseur « rentre » dans le dividende (quotient).", "Le reste est ce qui manque, il doit être plus petit que le diviseur.", "Vérifie : dividende = diviseur × quotient + reste.", "Critères : par 2 (chiffre des unités pair), 3 et 9 (somme des chiffres), 5 (0 ou 5), 10 (0)."),
    "6e/cercle": etapes("Le diamètre est le double du rayon ; le rayon, la moitié du diamètre.", `Longueur du cercle : ${m("2 \\times \\pi \\times r")} (ou ${m("\\pi \\times d")}).`, `Prends ${m("\\pi \\approx 3{,}14")} ou la touche π, puis arrondis.`),
    "5e/relatifs": etapes("Place les deux nombres sur une droite graduée : le plus grand est le plus à droite.", "Un positif est toujours plus grand qu'un négatif.", "Entre deux négatifs, le plus grand est le plus proche de zéro."),
    "5e/fractions": {
      vert: etapes("Cherche un nombre qui divise le numérateur et le dénominateur.", "Divise les deux par ce nombre.", "Recommence jusqu'à ne plus pouvoir simplifier."),
      bleu: etapes("Mets les deux fractions au même dénominateur (un multiple des deux).", "Additionne les numérateurs, garde le dénominateur.", "Simplifie si possible."),
      rouge: etapes(`Prendre ${m("\\dfrac{n}{d}")} d'une quantité : divise la quantité par ${m("d")}…`, `… puis multiplie par ${m("n")}.`),
    },
    "5e/priorites": etapes("D'abord les calculs entre parenthèses ou crochets (les plus intérieurs d'abord).", "Ensuite les multiplications et les divisions.", "Enfin les additions et les soustractions, de gauche à droite."),
    "5e/distributivite": etapes(`Développer : ${m("k(a + b) = k \\times a + k \\times b")}.`, `Calcul astucieux : décompose un nombre, par exemple ${m("7 \\times 102 = 7 \\times 100 + 7 \\times 2")}.`, `Factoriser : trouve le plus grand facteur commun ${m("k")}, puis écris ${m("k(\\ldots + \\ldots)")}.`),
    "5e/proportionnalite": etapes("Passe par l'unité : divise pour trouver le prix d'un objet.", "Multiplie ensuite par le nombre voulu.", "Dans un tableau : trouve le coefficient qui fait passer d'une ligne à l'autre, ou utilise le produit en croix."),
    "5e/aires": etapes("Rectangle : longueur × largeur.", "Triangle : base × hauteur ÷ 2.", "Parallélogramme : base × hauteur (pas le côté oblique !).", `Disque : ${m("\\pi \\times r \\times r")}.`),
    "5e/arithmetique": etapes("Divisible signifie que la division tombe juste (reste 0).", "Un nombre premier a exactement deux diviseurs : 1 et lui-même.", "Pour décomposer : divise par 2 tant que tu peux, puis par 3, puis par 5…"),
  };
  // Sur téléphone, une longue chaîne d'égalités déborde : on la coupe aux signes =
  // (même règle que couperFormules dans scripts/build.mjs).
  function couper(texte) {
    return String(texte).replace(/\\\(([\s\S]*?)\\\)/g, (tout, f) => {
      if (f.length < 30) return tout;
      const morceaux = [];
      let prof = 0, debut = 0;
      for (let i = 0; i < f.length; i++) {
        const c = f[i];
        if (c === "{") prof++;
        else if (c === "}") prof--;
        else if (f.startsWith("\\left", i)) prof++;
        else if (f.startsWith("\\right", i)) prof--;
        const eg = c === "=" ? 1 : f.startsWith("\\approx", i) ? 7 : 0;
        if (eg && prof === 0 && i > debut) { morceaux.push(f.slice(debut, i).trim()); debut = i; i += eg - 1; }
      }
      morceaux.push(f.slice(debut).trim());
      return morceaux.filter(Boolean).map((x) => `\\(${x}\\)`).join(" ");
    });
  }

  function cartesPouce(q, niv) {
    const cartes = [["Indice", `<p>${q.aide}</p>`]];
    const methode = methodeDe(q.id, niv);
    if (methode) cartes.push(["Méthode", methode]);
    // Exemple : une autre question du même type, avec sa correction.
    let ex;
    for (let i = 0; i < 6; i++) {
      ex = G[q.id](niv);
      if (ex.enonce !== q.enonce) break;
    }
    if (ex && ex.enonce !== q.enonce)
      cartes.push(["Exemple corrigé", `<p class="carte-ex-enonce"><em>Exercice semblable :</em> ${ex.enonce}</p><p><strong>Correction :</strong> ${couper(ex.correction)}</p>`]);
    return cartes;
  }

  function methodeDe(id, niv) {
    const x = METHODES[id];
    return !x ? "" : typeof x === "string" ? x : x[niv] || x.vert;
  }

  // Résultats gardés dans le navigateur pour la page « Mon bilan » :
  // mmc-exos = { "<générateur>": { n: essais, ok: réussis, h: "1101…" (10 derniers), d: date } }.
  // Seul le premier essai de chaque question compte.
  function noter(id, ok) {
    try {
      const t = JSON.parse(localStorage.getItem("mmc-exos") || "{}");
      const r = t[id] || { n: 0, ok: 0, h: "" };
      r.n++; if (ok) r.ok++;
      r.h = (r.h + (ok ? "1" : "0")).slice(-10);
      r.d = new Date().toISOString().slice(0, 10);
      t[id] = r;
      localStorage.setItem("mmc-exos", JSON.stringify(t));
    } catch (e) { /* navigation privée */ }
  }

  function creerQuestion(ids, niv) {
    const id = pick(ids), g = G[id];
    if (!g) throw new Error("Générateur inconnu : " + id);
    const q = g(niv);
    q.id = id;
    return q;
  }

  function champsHTML(q, prefixe) {
    return q.champs.map((c, i) => {
      const fid = `${prefixe}-c${i}`;
      if (c.type === "choix") {
        return `<fieldset class="auto-choix" id="${fid}-w"><legend>${c.label}</legend>${c.choix.map((ch, j) =>
          `<label><input type="radio" name="${fid}" value="${ch}" id="${fid}-${j}"> ${ch}</label>`).join(" ")}</fieldset>`;
      }
      return `<label class="auto-champ" id="${fid}-w" for="${fid}"><span>${c.label}</span> <input id="${fid}" type="text" inputmode="${c.type === "ensemble" ? "text" : "decimal"}" autocomplete="off" spellcheck="false"></label>`;
    }).join("");
  }

  function verifier(q, racine, prefixe) {
    return q.champs.map((c, i) => {
      const fid = `${prefixe}-c${i}`;
      if (c.type === "choix") {
        const r = racine.querySelector(`input[name="${fid}"]:checked`);
        return r ? r.value === c.rep : null;
      }
      const v = racine.querySelector("#" + fid).value;
      if (!v.trim()) return null;
      if (c.type === "ensemble") {
        const l = v.split(/[;]|\bou\b/).map(lireNombre).filter((x) => x !== null);
        const attendu = c.rep.slice();
        if (l.length !== attendu.length) return false;
        return l.every((x) => { const k = attendu.findIndex((y) => egal(x, y, c.tol)); if (k < 0) return false; attendu.splice(k, 1); return true; });
      }
      const n = lireNombre(v);
      return n === null ? false : egal(n, c.rep, c.tol);
    });
  }

  // Exercice à la demande, avec parcours, coup de pouce et correction.
  function monterAuto(el) {
    const ids = el.dataset.generateurs.split(",").map((s) => s.trim()).filter((s) => G[s]);
    if (!ids.length) return;
    const uid = "auto" + ++compteur;
    let niv = "vert", q, essais = 0, reussies = 0, faites = 0;
    el.innerHTML = `<div class="auto-parcours" role="radiogroup" aria-label="Choisis ton parcours">${NIVEAUX.map(([v, l, s]) =>
      `<button type="button" class="parcours parcours-${v}" data-niv="${v}" role="radio" aria-checked="${v === niv}">${l}<small>${s}</small></button>`).join("")}</div>
      <div class="auto-carte"></div>
      <p class="auto-score" aria-live="polite"></p>`;
    const carte = el.querySelector(".auto-carte"), score = el.querySelector(".auto-score");

    function nouvelle() {
      q = creerQuestion(ids, niv); essais = 0;
      carte.mmcQuestion = q; // utilisé par les tests automatiques
      const p = `${uid}-${faites}`;
      carte.className = `auto-carte niv-${niv}`;
      carte.innerHTML = `<div class="auto-enonce">${q.enonce}</div>
        <form class="auto-form" novalidate>${champsHTML(q, p)}
          <div class="auto-boutons">
            <button type="submit" class="btn">Vérifier</button>
            <button type="button" class="btn btn-secondaire" data-act="aide" disabled title="Disponible après un premier essai">Coup de pouce</button>
            <button type="button" class="btn btn-secondaire" data-act="corr" hidden>Voir la correction</button>
            <button type="button" class="btn btn-secondaire" data-act="suiv">Question suivante</button>
          </div>
        </form>
        <p class="auto-retour" role="status" aria-live="polite"></p>
        <div class="auto-cartes">${cartesPouce(q, niv).map((c, k) =>
          `<section class="carte-pouce carte-pouce-${k + 1}" hidden><h4>Carte ${k + 1} · ${c[0]}</h4>${c[1]}</section>`).join("")}</div>
        <div class="auto-correction" hidden><strong>Correction.</strong> ${couper(q.correction)}</div>`;
      const form = carte.querySelector("form"), retour = carte.querySelector(".auto-retour");
      const bAide = carte.querySelector('[data-act="aide"]'), bCorr = carte.querySelector('[data-act="corr"]');
      let compte = false;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const res = verifier(q, carte, p);
        if (res.some((r) => r === null)) { retour.textContent = "Complète toutes les réponses avant de vérifier."; retour.className = "auto-retour"; return; }
        essais++;
        const ok = res.every(Boolean);
        if (!compte) { faites++; if (ok) reussies++; compte = true; noter(q.id, ok); }
        q.champs.forEach((c, i) => {
          const f = carte.querySelector(`#${p}-c${i}-w`);
          if (f) { f.classList.toggle("is-good", res[i]); f.classList.toggle("is-bad", !res[i]); }
        });
        if (ok) {
          retour.textContent = essais === 1 ? "Bravo, c'est juste du premier coup !" : "C'est juste, bien joué !";
          retour.className = "auto-retour ok";
          bCorr.hidden = false;
        } else {
          retour.textContent = res.length > 1 ? `Pas encore : ${res.filter(Boolean).length} réponse(s) juste(s) sur ${res.length}. Corrige et vérifie à nouveau.` : "Pas encore. Réessaie !";
          retour.className = "auto-retour ko";
          bAide.disabled = false; bAide.removeAttribute("title");
          if (essais >= 2) bCorr.hidden = false;
        }
        score.textContent = `Réussies du premier coup : ${reussies} sur ${faites}.`;
      });
      // Les cartes s'ouvrent une par une : indice, méthode, exemple corrigé.
      const cartes = [...carte.querySelectorAll(".carte-pouce")];
      bAide.textContent = `Coup de pouce (carte 1 sur ${cartes.length})`;
      bAide.addEventListener("click", () => {
        const k = cartes.findIndex((c) => c.hidden);
        if (k < 0) return;
        cartes[k].hidden = false;
        if (k + 1 < cartes.length) bAide.textContent = `Coup de pouce (carte ${k + 2} sur ${cartes.length})`;
        else { bAide.textContent = "Plus de carte"; bAide.disabled = true; }
      });
      bCorr.addEventListener("click", () => { carte.querySelector(".auto-correction").hidden = false; });
      carte.querySelector('[data-act="suiv"]').addEventListener("click", nouvelle);
      typeset(carte);
    }

    el.querySelectorAll(".parcours").forEach((b) => b.addEventListener("click", () => {
      niv = b.dataset.niv;
      el.querySelectorAll(".parcours").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      nouvelle();
    }));
    nouvelle();
  }

  // Série de questions flash : N questions, chronomètre facultatif, bilan à la fin.
  function monterSerie(el) {
    const ids = el.dataset.generateurs.split(",").map((s) => s.trim()).filter((s) => G[s]);
    if (!ids.length) return;
    const N = Number(el.dataset.nombre) || 10, uid = "serie" + ++compteur;
    el.innerHTML = `<div class="serie-depart">
      <p>${N} questions rapides tirées ${el.dataset.calculatrice ? "de tout le programme. Garde ta calculatrice à portée de main pour certaines" : "des chapitres déjà vus. Réponds de tête ou au brouillon, sans calculatrice"}.</p>
      <label><input type="checkbox" class="serie-chrono"> Chronomètre : 45 secondes par question</label>
      <p><button type="button" class="btn serie-go">Commencer la série</button></p></div>
      <div class="serie-jeu" hidden></div>`;
    const jeu = el.querySelector(".serie-jeu");
    el.querySelector(".serie-go").addEventListener("click", () => {
      const chrono = el.querySelector(".serie-chrono").checked;
      const questions = [];
      // Varie les chapitres et les niveaux (vert puis bleu).
      for (let i = 0; i < N; i++) questions.push(creerQuestion([ids[i % ids.length], pick(ids)], i < N / 2 ? "vert" : pick(["vert", "bleu"])));
      const resultats = [];
      let i = 0, minuteur = null;
      el.querySelector(".serie-depart").hidden = true; jeu.hidden = false;

      function suivante() {
        clearInterval(minuteur);
        if (i >= N) return bilan();
        const q = questions[i], p = `${uid}-${i}`;
        jeu.mmcQuestion = q;
        jeu.innerHTML = `<p class="serie-progression">Question ${i + 1} sur ${N}${chrono ? ` · <span class="serie-temps" aria-live="off">45 s</span>` : ""}</p>
          <div class="auto-carte"><div class="auto-enonce">${q.enonce}</div>
          <form class="auto-form" novalidate>${champsHTML(q, p)}<div class="auto-boutons"><button type="submit" class="btn">Valider</button> <button type="button" class="btn btn-secondaire serie-passer">Je ne sais pas</button></div></form></div>`;
        const form = jeu.querySelector("form");
        const finir = (abandon) => {
          const res = abandon ? q.champs.map(() => false) : verifier(q, jeu, p).map(Boolean);
          resultats.push({ q, ok: res.every(Boolean) });
          noter(q.id, res.every(Boolean));
          i++; suivante();
        };
        form.addEventListener("submit", (e) => { e.preventDefault(); finir(false); });
        jeu.querySelector(".serie-passer").addEventListener("click", () => finir(true));
        if (chrono) {
          let t = 45; const aff = jeu.querySelector(".serie-temps");
          minuteur = setInterval(() => { t--; aff.textContent = t + " s"; if (t <= 0) finir(false); }, 1000);
        }
        const premier = jeu.querySelector("input"); if (premier) premier.focus();
        typeset(jeu);
      }

      function bilan() {
        const ok = resultats.filter((r) => r.ok).length;
        jeu.innerHTML = `<h3 tabindex="-1">Résultat : ${ok} / ${N}</h3>
          <p>${ok === N ? "Parfait !" : ok >= N * 0.7 ? "Très bien, continue comme ça." : ok >= N / 2 ? "C'est un bon début : relis les corrections ci-dessous." : "Relis les corrections, puis refais une série."}</p>
          <ol class="serie-bilan">${resultats.map((r) => `<li class="${r.ok ? "ok" : "ko"}"><span class="sr-only">${r.ok ? "Juste" : "Faux"} : </span>${r.q.enonce}<div class="auto-correction">${couper(r.q.correction)}</div></li>`).join("")}</ol>
          <p><button type="button" class="btn serie-rejouer">Nouvelle série</button></p>`;
        jeu.querySelector(".serie-rejouer").addEventListener("click", () => { jeu.hidden = true; el.querySelector(".serie-depart").hidden = false; });
        jeu.querySelector("h3").focus();
        typeset(jeu);
      }
      suivante();
    });
  }

  function init() {
    document.querySelectorAll(".auto[data-generateurs]").forEach(monterAuto);
    document.querySelectorAll(".serie-flash[data-generateurs]").forEach(monterSerie);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // Pour les tests automatiques.
  window.MMC_EXERCICES = { lireNombre, verifier, G, cartesPouce, couper, creerQuestion, champsHTML, typeset };
})();
