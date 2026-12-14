// Figures de géométrie à manipuler : on déplace les points (souris, doigt ou flèches
// du clavier) et les mesures se mettent à jour.
// Utilisation : <div class="figure-interactive" data-figure="pythagore"></div>
// Les figures disponibles sont dans FIGURES ci-dessous ; la liste des chapitres qui
// les affichent est dans _contenus/figures.json (voir README).
(function () {
  "use strict";

  const W = 400, H = 300, CM = 40; // 40 unités SVG = 1 cm affiché
  const SVGNS = "http://www.w3.org/2000/svg";

  // ---------- Géométrie ----------
  const d = (P, Q) => Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  const cm = (x) => (x / CM).toFixed(1).replace(".", ",");
  const fr = (x, n = 1) => x.toFixed(n).replace(".", ",");
  // Angle géométrique en O formé par A et B, en degrés.
  function angle(A, O, B) {
    const u = [A[0] - O[0], A[1] - O[1]], v = [B[0] - O[0], B[1] - O[1]];
    const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
    return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  }
  const milieu = (P, Q) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  // Projeté orthogonal de P sur la droite (AB).
  function projete(P, A, B) {
    const ux = B[0] - A[0], uy = B[1] - A[1], l2 = ux * ux + uy * uy || 1;
    const t = ((P[0] - A[0]) * ux + (P[1] - A[1]) * uy) / l2;
    return [A[0] + t * ux, A[1] + t * uy];
  }
  const symAxe = (P, A, B) => { const H = projete(P, A, B); return [2 * H[0] - P[0], 2 * H[1] - P[1]]; };
  const symCentre = (P, O) => [2 * O[0] - P[0], 2 * O[1] - P[1]];
  function centreCirconscrit(A, B, C) {
    const D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
    if (Math.abs(D) < 1e-6) return null;
    const a = A[0] ** 2 + A[1] ** 2, b = B[0] ** 2 + B[1] ** 2, c = C[0] ** 2 + C[1] ** 2;
    return [(a * (B[1] - C[1]) + b * (C[1] - A[1]) + c * (A[1] - B[1])) / D,
            (a * (C[0] - B[0]) + b * (A[0] - C[0]) + c * (B[0] - A[0])) / D];
  }
  function orthocentre(A, B, C) {
    const O = centreCirconscrit(A, B, C);
    return O && [A[0] + B[0] + C[0] - 2 * O[0], A[1] + B[1] + C[1] - 2 * O[1]];
  }
  // Droite (AB) prolongée jusqu'aux bords de la figure.
  function droite(A, B, attrs) {
    const ux = B[0] - A[0], uy = B[1] - A[1], l = Math.hypot(ux, uy) || 1, k = 1000 / l;
    return seg([A[0] - ux * k, A[1] - uy * k], [A[0] + ux * k, A[1] + uy * k], attrs);
  }

  // ---------- Dessin (chaînes SVG) ----------
  const seg = (P, Q, a = "") => `<line x1="${P[0]}" y1="${P[1]}" x2="${Q[0]}" y2="${Q[1]}" ${a}/>`;
  const poly = (pts, a = "") => `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" ${a}/>`;
  const cercle = (O, r, a = "") => `<circle cx="${O[0]}" cy="${O[1]}" r="${r}" ${a}/>`;
  const texte = (P, t, a = "") => `<text x="${P[0]}" y="${P[1]}" ${a}>${t}</text>`;
  // Nom d'un point, décalé à l'opposé du « centre » de la figure.
  function nom(P, t, centre) {
    const dx = P[0] - centre[0], dy = P[1] - centre[1], l = Math.hypot(dx, dy) || 1;
    return texte([P[0] + (dx / l) * 16, P[1] + (dy / l) * 16 + 5], t, 'class="fig-nom" text-anchor="middle"');
  }
  // Arc d'angle en O entre les directions OA et OB, avec sa mesure.
  function arc(A, O, B, r = 24, etiquette = true) {
    const a1 = Math.atan2(A[1] - O[1], A[0] - O[0]), a2 = Math.atan2(B[1] - O[1], B[0] - O[0]);
    let da = a2 - a1;
    while (da <= -Math.PI) da += 2 * Math.PI;
    while (da > Math.PI) da -= 2 * Math.PI;
    const P1 = [O[0] + r * Math.cos(a1), O[1] + r * Math.sin(a1)], P2 = [O[0] + r * Math.cos(a1 + da), O[1] + r * Math.sin(a1 + da)];
    const mes = angle(A, O, B);
    let s;
    if (Math.abs(mes - 90) < 0.5) {
      const u = [(A[0] - O[0]) / d(O, A) * 12, (A[1] - O[1]) / d(O, A) * 12], v = [(B[0] - O[0]) / d(O, B) * 12, (B[1] - O[1]) / d(O, B) * 12];
      s = `<path d="M${O[0] + u[0]},${O[1] + u[1]} L${O[0] + u[0] + v[0]},${O[1] + u[1] + v[1]} L${O[0] + v[0]},${O[1] + v[1]}" class="fig-arc"/>`;
    } else {
      s = `<path d="M${P1[0]},${P1[1]} A${r},${r} 0 0 ${da > 0 ? 1 : 0} ${P2[0]},${P2[1]}" class="fig-arc"/>`;
    }
    if (etiquette) {
      const am = a1 + da / 2;
      s += texte([O[0] + (r + 16) * Math.cos(am), O[1] + (r + 16) * Math.sin(am) + 4], `${Math.round(mes)}°`, 'class="fig-mesure" text-anchor="middle"');
    }
    return s;
  }
  const centreDe = (...P) => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  function longueur(P, Q, centre) {
    const M = milieu(P, Q), dx = M[0] - centre[0], dy = M[1] - centre[1], l = Math.hypot(dx, dy) || 1;
    return texte([M[0] + (dx / l) * 14, M[1] + (dy / l) * 14 + 4], `${cm(d(P, Q))} cm`, 'class="fig-longueur" text-anchor="middle"');
  }
  function natureTriangle(A, B, C) {
    const l = [d(B, C), d(A, C), d(A, B)].sort((x, y) => x - y), tol = 0.05 * CM;
    const ang = [angle(B, A, C), angle(A, B, C), angle(A, C, B)];
    const n = [];
    if (l[2] - l[0] < tol) n.push("équilatéral");
    else if (l[1] - l[0] < tol || l[2] - l[1] < tol) n.push("isocèle");
    if (ang.some((x) => Math.abs(x - 90) < 0.5)) n.push("rectangle");
    return n.length ? "Ce triangle est " + n.join(" et ") + "." : "Ce triangle est quelconque.";
  }

  // ---------- Les figures ----------
  // points : position de départ ; contrainte(nom, P, pts) : position autorisée ;
  // dessin(pts) : SVG ; infos(pts) : texte sous la figure.
  const FIGURES = {
    "triangle-angles": {
      titre: "La somme des angles d'un triangle",
      consigne: "Déplace les sommets A, B et C : la somme des trois angles reste toujours la même.",
      points: { A: [80, 240], B: [320, 230], C: [190, 60] },
      dessin: ({ A, B, C }) => {
        const G = centreDe(A, B, C);
        return poly([A, B, C], 'class="fig-forme"') + arc(B, A, C) + arc(A, B, C) + arc(A, C, B) +
          longueur(A, B, G) + longueur(B, C, G) + longueur(A, C, G) + nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G);
      },
      infos: ({ A, B, C }) => {
        const a = Math.round(angle(B, A, C)), b = Math.round(angle(A, B, C)), c = 180 - a - b;
        return `<p>Â = ${a}°, B̂ = ${b}°, Ĉ = ${c}°.</p><p><strong>Â + B̂ + Ĉ = ${a} + ${b} + ${c} = 180°.</strong></p><p>${natureTriangle(A, B, C)}</p>`;
      },
    },

    "angle-mesure": {
      titre: "Mesurer et nommer un angle",
      consigne: "Déplace le point B : l'angle AÔB change. Observe sa mesure et sa nature.",
      points: { O: [200, 220], A: [340, 220], B: [260, 90] },
      fixes: ["O", "A"],
      contrainte: (n, P, { O }) => (n === "B" && d(P, O) < 30 ? [O[0], O[1] - 30] : P),
      dessin: ({ O, A, B }) => {
        const G = [O[0], O[1] - 1];
        const ext = (P) => [O[0] + (P[0] - O[0]) * 1.25, O[1] + (P[1] - O[1]) * 1.25];
        return seg(O, ext(A), 'class="fig-trait"') + seg(O, ext(B), 'class="fig-trait"') + arc(A, O, B, 34) +
          nom(O, "O", [O[0], O[1] - 40]) + nom(A, "A", G) + nom(B, "B", [O[0], O[1] + 1]);
      },
      infos: ({ O, A, B }) => {
        const m = Math.round(angle(A, O, B));
        const n = m === 0 ? "nul" : m < 90 ? "aigu (entre 0° et 90°)" : m === 90 ? "droit (90°)" : m < 180 ? "obtus (entre 90° et 180°)" : "plat (180°)";
        return `<p><strong>AÔB = ${m}°</strong> : c'est un angle ${n}.</p><p>Le sommet est O, les côtés sont les demi-droites [OA) et [OB).</p>`;
      },
    },

    cercle: {
      titre: "Rayon, diamètre et longueur du cercle",
      consigne: "Déplace le centre O ou le point M du cercle : le rayon change, et le reste suit.",
      points: { O: [192, 152], M: [272, 120] },
      contrainte: (n, P, { O }) => (n === "M" && d(P, O) < 20 ? [O[0] + 20, O[1]] : P),
      dessin: ({ O, M }) => {
        const r = d(O, M), N = symCentre(M, O);
        return cercle(O, r, 'class="fig-forme"') + seg(N, M, 'class="fig-trait fig-pointille"') + seg(O, M, 'class="fig-trait fig-epais"') +
          texte(milieu(O, M), `r`, 'class="fig-mesure" dy="-8" text-anchor="middle"') + cercle(O, 3, 'class="fig-centre"') +
          nom(O, "O", [O[0] + 1, O[1] + 1]) + nom(M, "M", O) + nom(N, "N", O);
      },
      infos: ({ O, M }) => {
        const r = Math.round((d(O, M) / CM) * 10) / 10;
        return `<p>Rayon : OM = ${fr(r)} cm. Diamètre : MN = 2 × ${fr(r)} = ${fr(2 * r)} cm.</p>` +
          `<p>Longueur du cercle : 2 × π × ${fr(r)} ≈ <strong>${fr(2 * Math.PI * r)} cm</strong>. Aire du disque : π × ${fr(r)} × ${fr(r)} ≈ ${fr(Math.PI * r * r)} cm².</p>`;
      },
    },

    "symetrie-axiale": {
      titre: "Symétrie axiale",
      consigne: "Déplace le triangle ABC ou les points U et V qui définissent l'axe (d) : le symétrique A'B'C' suit.",
      points: { A: [70, 90], B: [150, 70], C: [110, 190], U: [200, 30], V: [230, 280] },
      dessin: ({ A, B, C, U, V }) => {
        const [A2, B2, C2] = [A, B, C].map((P) => symAxe(P, U, V));
        const H = projete(A, U, V), G = centreDe(A, B, C), G2 = centreDe(A2, B2, C2);
        return droite(U, V, 'class="fig-axe"') + seg(A, A2, 'class="fig-trait fig-pointille"') + arc(A, H, U, 10, false) +
          poly([A, B, C], 'class="fig-forme"') + poly([A2, B2, C2], 'class="fig-image"') +
          nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G) + nom(A2, "A'", G2) + nom(B2, "B'", G2) + nom(C2, "C'", G2) +
          texte([U[0] + 10, U[1] + 4], "(d)", 'class="fig-nom"');
      },
      infos: ({ A, B, C, U, V }) => {
        const A2 = symAxe(A, U, V), B2 = symAxe(B, U, V), H = projete(A, U, V);
        return `<p>AB = ${cm(d(A, B))} cm et A'B' = ${cm(d(A2, B2))} cm : la symétrie conserve les longueurs.</p>` +
          `<p>La droite (d) est la médiatrice de [AA'] : elle coupe [AA'] en son milieu (${cm(d(A, H))} cm de chaque côté) et perpendiculairement.</p>`;
      },
    },

    "symetrie-centrale": {
      titre: "Symétrie centrale",
      consigne: "Déplace le triangle ABC ou le centre O : le symétrique A'B'C' fait un demi-tour autour de O.",
      points: { A: [80, 80], B: [170, 70], C: [110, 160], O: [200, 160] },
      dessin: ({ A, B, C, O }) => {
        const [A2, B2, C2] = [A, B, C].map((P) => symCentre(P, O));
        const G = centreDe(A, B, C), G2 = centreDe(A2, B2, C2);
        return seg(A, A2, 'class="fig-trait fig-pointille"') + seg(B, B2, 'class="fig-trait fig-pointille"') + seg(C, C2, 'class="fig-trait fig-pointille"') +
          poly([A, B, C], 'class="fig-forme"') + poly([A2, B2, C2], 'class="fig-image"') + cercle(O, 3, 'class="fig-centre"') +
          nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G) + nom(A2, "A'", G2) + nom(B2, "B'", G2) + nom(C2, "C'", G2) + nom(O, "O", [O[0] - 1, O[1] - 1]);
      },
      infos: ({ A, B, O }) => {
        const A2 = symCentre(A, O), B2 = symCentre(B, O);
        return `<p>O est le milieu de [AA'] : OA = OA' = ${cm(d(O, A))} cm.</p><p>AB = A'B' = ${cm(d(A, B))} cm, et (AB) est parallèle à (A'B') : la symétrie centrale conserve les longueurs et transforme une droite en une droite parallèle.</p>`;
      },
    },

    translation: {
      titre: "Translation",
      consigne: "Déplace le triangle ABC, ou les points E et F qui définissent la translation : chaque point glisse de E vers F.",
      points: { A: [60, 200], B: [130, 230], C: [90, 140], E: [180, 70], F: [290, 110] },
      dessin: ({ A, B, C, E, F }) => {
        const v = [F[0] - E[0], F[1] - E[1]], t = (P) => [P[0] + v[0], P[1] + v[1]];
        const [A2, B2, C2] = [A, B, C].map(t), G = centreDe(A, B, C), G2 = centreDe(A2, B2, C2);
        return `<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fig-fleche"/></marker></defs>` +
          seg(E, F, 'class="fig-trait fig-epais" marker-end="url(#fl)"') +
          [A, B, C].map((P) => seg(P, t(P), 'class="fig-trait fig-pointille"')).join("") +
          poly([A, B, C], 'class="fig-forme"') + poly([A2, B2, C2], 'class="fig-image"') +
          nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G) + nom(A2, "A'", G2) + nom(B2, "B'", G2) + nom(C2, "C'", G2) +
          nom(E, "E", F) + nom(F, "F", E);
      },
      infos: ({ A, B, E, F }) =>
        `<p>Chaque point glisse dans la même direction, le même sens et de la même longueur : EF = AA' = BB' = ${cm(d(E, F))} cm.</p><p>ABB'A' est un parallélogramme. La figure garde sa forme et ses dimensions : AB = A'B' = ${cm(d(A, B))} cm.</p>`,
    },

    mediatrices: {
      titre: "Médiatrices et cercle circonscrit",
      consigne: "Déplace les sommets : les trois médiatrices se coupent toujours en un même point O, centre du cercle qui passe par A, B et C.",
      points: { A: [90, 230], B: [300, 220], C: [170, 80] },
      dessin: ({ A, B, C }) => {
        const O = centreCirconscrit(A, B, C), G = centreDe(A, B, C);
        let s = "";
        if (O) {
          for (const [P, Q] of [[A, B], [B, C], [A, C]]) {
            const M = milieu(P, Q), n = [-(Q[1] - P[1]), Q[0] - P[0]];
            s += droite(M, [M[0] + n[0], M[1] + n[1]], 'class="fig-droite"');
          }
          s += cercle(O, d(O, A), 'class="fig-cercle"') + cercle(O, 3, 'class="fig-centre"') + nom(O, "O", [O[0], O[1] - 1]);
        }
        return s + poly([A, B, C], 'class="fig-forme"') + nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G);
      },
      infos: ({ A, B, C }) => {
        const O = centreCirconscrit(A, B, C);
        if (!O) return "<p>Les trois points sont alignés : pas de triangle.</p>";
        const dedans = Math.max(angle(B, A, C), angle(A, B, C), angle(A, C, B)) < 89.5;
        return `<p>OA = OB = OC = ${cm(d(O, A))} cm : O est à la même distance des trois sommets.</p><p>Le centre O est ${dedans ? "à l'intérieur du triangle (tous les angles sont aigus)" : Math.max(angle(B, A, C), angle(A, B, C), angle(A, C, B)) < 90.5 ? "au milieu de l'hypoténuse (triangle rectangle)" : "à l'extérieur du triangle (un angle est obtus)"}.</p>`;
      },
    },

    hauteurs: {
      titre: "Les hauteurs d'un triangle",
      consigne: "Déplace les sommets : les trois hauteurs (en pointillés) se coupent toujours en un même point H.",
      points: { A: [80, 240], B: [320, 240], C: [200, 70] },
      dessin: ({ A, B, C }) => {
        const G = centreDe(A, B, C), Hh = orthocentre(A, B, C);
        let s = "";
        for (const [S, P, Q] of [[A, B, C], [B, A, C], [C, A, B]]) {
          const K = projete(S, P, Q);
          const R = d(K, P) > 1 ? P : Q; // pied de la hauteur confondu avec un sommet : autre côté
          s += droite(P, Q, 'class="fig-support"') + seg(S, K, 'class="fig-trait fig-pointille"') + (d(K, R) > 1 && d(K, S) > 1 ? arc(S, K, R, 9, false) : "");
          if (Hh) s += seg(K, Hh, 'class="fig-trait fig-pointille fig-leger"');
        }
        if (Hh) s += cercle(Hh, 3, 'class="fig-centre"') + nom(Hh, "H", [Hh[0], Hh[1] + 1]);
        return s + poly([A, B, C], 'class="fig-forme"') + nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G);
      },
      infos: ({ A, B, C }) => {
        const K = projete(C, A, B), aire = (d(A, B) * d(C, K)) / (2 * CM * CM);
        return `<p>La hauteur issue de C est perpendiculaire à (AB) : elle mesure ${cm(d(C, K))} cm.</p><p>Aire du triangle : AB × hauteur ÷ 2 = ${cm(d(A, B))} × ${cm(d(C, K))} ÷ 2 ≈ <strong>${fr(aire)} cm²</strong>.</p>`;
      },
    },

    pythagore: {
      titre: "Le théorème de Pythagore",
      consigne: "Déplace B ou C : le triangle reste rectangle en A, et l'aire du grand carré reste égale à la somme des deux autres.",
      points: { A: [152, 192], B: [232, 192], C: [152, 132] },
      fixes: ["A"],
      contrainte: (n, P, { A }) => (n === "B" ? [Math.max(A[0] + 30, Math.min(W - 20, P[0])), A[1]] : n === "C" ? [A[0], Math.max(20, Math.min(A[1] - 30, P[1]))] : P),
      dessin: ({ A, B, C }) => {
        const c = d(A, B), b = d(A, C);
        const carre = (P, Q, cls) => { const v = [Q[0] - P[0], Q[1] - P[1]], n = [v[1], -v[0]]; return poly([P, Q, [Q[0] - n[0], Q[1] - n[1]], [P[0] - n[0], P[1] - n[1]]], `class="${cls}"`); };
        const G = centreDe(A, B, C);
        return carre(A, B, "fig-carre1") + carre(C, A, "fig-carre2") + carre(B, C, "fig-carre3") +
          poly([A, B, C], 'class="fig-forme"') + arc(B, A, C, 12, false) + nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G) +
          texte([A[0] + c / 2, A[1] + c / 2 + 5], `${fr((c / CM) ** 2)} cm²`, 'class="fig-mesure" text-anchor="middle"') +
          texte([A[0] - b / 2, A[1] - b / 2 + 5], `${fr((b / CM) ** 2)} cm²`, 'class="fig-mesure" text-anchor="middle"');
      },
      infos: ({ A, B, C }) => {
        const c = d(A, B) / CM, b = d(A, C) / CM, a = d(B, C) / CM;
        return `<p>AB = ${fr(c)} cm, AC = ${fr(b)} cm, BC = ${fr(a)} cm.</p><p><strong>AB² + AC² = ${fr(c * c, 2)} + ${fr(b * b, 2)} = ${fr(c * c + b * b, 2)}</strong> et BC² = ${fr(a * a, 2)}.</p><p>Le carré construit sur l'hypoténuse [BC] a la même aire que les deux autres carrés réunis.</p>`;
      },
    },

    thales: {
      titre: "Le théorème de Thalès",
      consigne: "Déplace M sur [AB], ou les sommets du triangle : (MN) reste parallèle à (BC), et les trois rapports restent égaux.",
      points: { A: [70, 60], B: [120, 260], C: [340, 230], M: [95, 160] },
      contrainte: (n, P, { A, B }) => {
        if (n !== "M") return P;
        const ux = B[0] - A[0], uy = B[1] - A[1], l2 = ux * ux + uy * uy || 1;
        const t = Math.max(0.1, Math.min(0.95, ((P[0] - A[0]) * ux + (P[1] - A[1]) * uy) / l2));
        return [A[0] + t * ux, A[1] + t * uy];
      },
      suivre: (pts) => { // M garde sa position relative sur [AB] quand on déplace A ou B
        const t = pts._t ?? 0.5;
        pts.M = [pts.A[0] + t * (pts.B[0] - pts.A[0]), pts.A[1] + t * (pts.B[1] - pts.A[1])];
      },
      dessin: ({ A, B, C, M }) => {
        const k = d(A, M) / d(A, B), N = [A[0] + k * (C[0] - A[0]), A[1] + k * (C[1] - A[1])], G = centreDe(A, B, C);
        return poly([A, B, C], 'class="fig-forme"') + seg(M, N, 'class="fig-trait fig-epais fig-parallele"') + seg(B, C, 'class="fig-trait fig-epais fig-parallele"') +
          nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G) + nom(M, "M", [M[0] + 40, M[1]]) + nom(N, "N", G);
      },
      infos: ({ A, B, C, M }) => {
        const k = d(A, M) / d(A, B), N = [A[0] + k * (C[0] - A[0]), A[1] + k * (C[1] - A[1])];
        return `<p>(MN) // (BC), donc <strong>AM/AB = AN/AC = MN/BC</strong>.</p><p>${cm(d(A, M))} / ${cm(d(A, B))} ≈ ${cm(d(A, N))} / ${cm(d(A, C))} ≈ ${cm(d(M, N))} / ${cm(d(B, C))} ≈ <strong>${fr(k, 2)}</strong></p><p>Le triangle AMN est une réduction de ABC de rapport ${fr(k, 2)}.</p>`;
      },
    },

    trigonometrie: {
      titre: "Cosinus, sinus et tangente",
      consigne: "Déplace C pour changer l'angle en B, ou B pour agrandir le triangle : les rapports ne dépendent que de l'angle.",
      points: { A: [300, 240], B: [80, 240], C: [300, 112] },
      fixes: ["A"],
      contrainte: (n, P, { A }) => (n === "B" ? [Math.max(20, Math.min(A[0] - 40, P[0])), A[1]] : n === "C" ? [A[0], Math.max(20, Math.min(A[1] - 20, P[1]))] : P),
      dessin: ({ A, B, C }) => {
        const G = centreDe(A, B, C);
        return poly([A, B, C], 'class="fig-forme"') + arc(B, A, C, 12, false) + arc(A, B, C, 40) +
          longueur(A, B, G) + longueur(A, C, G) + longueur(B, C, G) + nom(A, "A", G) + nom(B, "B", G) + nom(C, "C", G);
      },
      infos: ({ A, B, C }) => {
        const adj = d(A, B) / CM, opp = d(A, C) / CM, hyp = d(B, C) / CM, m = angle(A, B, C);
        return `<p>Angle B̂ ≈ ${fr(m)}°. Pour cet angle : [BA] est le côté adjacent, [AC] le côté opposé, [BC] l'hypoténuse.</p>` +
          `<p>cos B̂ = adjacent / hypoténuse = ${fr(adj)} / ${fr(hyp)} ≈ <strong>${fr(adj / hyp, 3)}</strong><br>sin B̂ = opposé / hypoténuse = ${fr(opp)} / ${fr(hyp)} ≈ <strong>${fr(opp / hyp, 3)}</strong><br>tan B̂ = opposé / adjacent = ${fr(opp)} / ${fr(adj)} ≈ <strong>${fr(opp / adj, 3)}</strong></p>`;
      },
    },
  };

  // ---------- Moteur ----------
  let compteur = 0;
  function monter(el) {
    const def = FIGURES[el.dataset.figure];
    if (!def) return;
    const id = "fig" + ++compteur;
    const pts = JSON.parse(JSON.stringify(def.points));
    const depart = JSON.parse(JSON.stringify(def.points));
    if (def.suivre) pts._t = d(pts.A, pts.M) / d(pts.A, pts.B);

    el.innerHTML = `<h3 class="fig-titre">${def.titre}</h3><p class="consigne">${def.consigne}</p>
      <div class="fig-cadre"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${def.titre}</title><g class="fig-dessin"></g><g class="fig-poignees"></g></svg></div>
      <div class="fig-infos" aria-live="polite"></div>
      <p class="fig-boutons"><button type="button" class="btn btn-secondaire btn-small" data-act="reset">Revenir à la figure de départ</button></p>`;
    const svg = el.querySelector("svg"), dessin = el.querySelector(".fig-dessin"), poignees = el.querySelector(".fig-poignees"), infos = el.querySelector(".fig-infos");

    const libres = Object.keys(pts).filter((n) => n[0] !== "_" && !(def.fixes || []).includes(n));
    for (const n of libres) {
      const c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("r", "9");
      c.setAttribute("class", "fig-poignee");
      c.setAttribute("tabindex", "0");
      c.setAttribute("role", "slider");
      c.setAttribute("aria-label", `Point ${n} : déplace-le avec la souris, le doigt ou les flèches du clavier`);
      c.dataset.nom = n;
      poignees.appendChild(c);
    }

    function placer(n, P) {
      // Grille de 1 mm : les longueurs horizontales et verticales tombent juste au dixième.
      P = [Math.round(Math.max(10, Math.min(W - 10, P[0])) / 4) * 4, Math.round(Math.max(10, Math.min(H - 10, P[1])) / 4) * 4];
      if (def.contrainte) P = def.contrainte(n, P, pts);
      const avant = pts[n];
      pts[n] = P;
      if (def.suivre) {
        if (n === "M") pts._t = d(pts.A, pts.M) / d(pts.A, pts.B);
        else def.suivre(pts);
      }
      // Pas de triangle aplati : on annule le déplacement.
      const tri = ["A", "B", "C"].every((k) => pts[k]);
      if (tri) {
        const { A, B, C } = pts, aire = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
        if (aire < 600 || Math.min(d(A, B), d(B, C), d(A, C)) < 25) { pts[n] = avant; if (def.suivre) def.suivre(pts); }
      }
      rendre();
    }

    function rendre() {
      dessin.innerHTML = def.dessin(pts);
      infos.innerHTML = def.infos(pts);
      for (const c of poignees.children) {
        const P = pts[c.dataset.nom];
        c.setAttribute("cx", P[0]);
        c.setAttribute("cy", P[1]);
        c.setAttribute("aria-valuetext", `${c.dataset.nom} (${cm(P[0])} ; ${cm(H - P[1])})`);
      }
    }

    // Souris et doigt
    let actif = null;
    function coord(e) {
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      return [q.x, q.y];
    }
    poignees.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".fig-poignee");
      if (!c) return;
      actif = c.dataset.nom;
      c.setPointerCapture(e.pointerId);
      c.classList.add("is-actif");
      e.preventDefault();
    });
    poignees.addEventListener("pointermove", (e) => { if (actif) placer(actif, coord(e)); });
    const lacher = (e) => {
      if (!actif) return;
      const c = poignees.querySelector(`[data-nom="${actif}"]`);
      c.classList.remove("is-actif");
      actif = null;
    };
    poignees.addEventListener("pointerup", lacher);
    poignees.addEventListener("pointercancel", lacher);

    // Clavier : flèches (Maj pour un petit pas)
    poignees.addEventListener("keydown", (e) => {
      const c = e.target.closest(".fig-poignee");
      const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!c || !dirs[e.key]) return;
      e.preventDefault();
      const pas = e.shiftKey ? 2 : 10, P = pts[c.dataset.nom];
      placer(c.dataset.nom, [P[0] + dirs[e.key][0] * pas, P[1] + dirs[e.key][1] * pas]);
    });

    el.querySelector('[data-act="reset"]').addEventListener("click", () => {
      Object.assign(pts, JSON.parse(JSON.stringify(depart)));
      if (def.suivre) pts._t = d(pts.A, pts.M) / d(pts.A, pts.B);
      rendre();
    });
    rendre();
  }

  function init() { document.querySelectorAll(".figure-interactive[data-figure]").forEach(monter); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.MMC_FIGURES = Object.keys(FIGURES); // pour les tests
})();
