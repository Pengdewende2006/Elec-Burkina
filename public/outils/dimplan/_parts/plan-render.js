/* DimPlan — rendu du plan (photo + nœuds + câbles) */

let filtreCircuit = null;
let noeudSelectionne = null;
let liaisonSelectionnee = null;
let echelleApercu = null;

function couleurCircuit(site, circuitId) {
  const c = site.circuits.find((x) => x.id === circuitId);
  return c ? c.couleur : "#64748b";
}

/* Couleurs lisibles sur papier blanc */
const COULEURS_PAPIER = {
  "#facc15": "#a16207", "#38bdf8": "#0369a1", "#4ade80": "#15803d",
  "#c084fc": "#7e22ce", "#fb7185": "#be123c", "#2dd4bf": "#0f766e",
  "#f97316": "#c2410c", "#a3e635": "#4d7c0f", "#94a3b8": "#475569",
  "#64748b": "#475569",
};

function couleurPapier(hex) {
  return COULEURS_PAPIER[hex] || hex;
}

/* Symboles dessinés des points (normalisés simplifiés, tracés au centre 0,0).
   couleur = trait du symbole ; fond = remplissage du cartouche. */
function corpsSymbole(typeId, couleur, fond) {
  const ligne = `fill="none" stroke="${couleur}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
  const cercle = `<circle cx="0" cy="0" r="21" fill="${fond}" stroke="${couleur}" stroke-width="2.4"/>`;
  switch (typeId) {
    case "prise":
      return cercle
        + `<line x1="-6.5" y1="-9" x2="-6.5" y2="1" ${ligne}/><line x1="6.5" y1="-9" x2="6.5" y2="1" ${ligne}/>`
        + `<line x1="0" y1="-14" x2="0" y2="-6.5" ${ligne}/><line x1="-4.5" y1="-6.5" x2="4.5" y2="-6.5" ${ligne}/>`
        + `<line x1="-7.5" y1="10" x2="7.5" y2="10" ${ligne}/>`;

    case "interrupteur":
      return cercle
        + `<circle cx="-10" cy="4" r="2.4" fill="${couleur}"/><circle cx="10" cy="-7" r="2.4" fill="${couleur}"/>`
        + `<line x1="-10" y1="4" x2="11" y2="-11" ${ligne}/>`;

    case "vaetvient":
      return cercle
        + `<circle cx="-10" cy="-7" r="2.3" fill="${couleur}"/><circle cx="10" cy="-7" r="2.3" fill="${couleur}"/>`
        + `<circle cx="-10" cy="8" r="2.3" fill="${couleur}"/><circle cx="10" cy="8" r="2.3" fill="${couleur}"/>`
        + `<line x1="-10" y1="8" x2="-3" y2="-6" ${ligne}/><line x1="10" y1="8" x2="3" y2="-6" ${ligne}/>`;

    case "lumiere":
      return cercle
        + `<line x1="-11" y1="-11" x2="11" y2="11" ${ligne}/><line x1="-11" y1="11" x2="11" y2="-11" ${ligne}/>`
        + `<circle cx="0" cy="0" r="2.8" fill="${couleur}" stroke="none"/>`;

    case "clim":
      return `<rect x="-24" y="-16" width="48" height="32" rx="7" fill="${fond}" stroke="${couleur}" stroke-width="2.4"/>`
        + `<circle cx="-10" cy="0" r="9.5" fill="none" stroke="${couleur}" stroke-width="2.2"/>`
        + `<line x1="-10" y1="0" x2="-10" y2="-7.5" ${ligne}/><line x1="-10" y1="0" x2="-3" y2="4.5" ${ligne}/><line x1="-10" y1="0" x2="-17" y2="4.5" ${ligne}/>`
        + `<line x1="7" y1="-9" x2="7" y2="9" ${ligne}/><line x1="13.5" y1="-9" x2="13.5" y2="9" ${ligne}/><line x1="20" y1="-9" x2="20" y2="9" ${ligne}/>`;

    case "pompe":
      return cercle + `<text x="0" y="7" text-anchor="middle" fill="${couleur}" font-size="17" font-weight="800" font-family="Arial, sans-serif">M</text>`;

    default:
      return cercle
        + `<line x1="-9" y1="0" x2="9" y2="0" ${ligne}/><line x1="0" y1="-9" x2="0" y2="9" ${ligne}/>`;
  }
}

/* Symbole complet d'un point sur le plan : cartouche + étiquette sous le point */
function symbolePoint(pt, teinte, fond, couleurEtiquette) {
  return `<g class="symbole-point" transform="translate(${pt.x} ${pt.y})" pointer-events="none">
    ${corpsSymbole(pt.type, teinte, fond)}
    <text x="0" y="37" text-anchor="middle" fill="${couleurEtiquette}" font-size="13" font-weight="700" font-family="Arial, sans-serif">${echapper(pt.id)}</text>
  </g>`;
}

/* Miniature pour la barre d'outils (trait courant) */
function symboleMini(typeId) {
  return `<svg viewBox="-27 -27 54 54" width="25" height="25" aria-hidden="true">${corpsSymbole(typeId, "currentColor", "none")}</svg>`;
}

function planMarkup(site, options) {
  const opts = options || {};
  const p = site.plan || {};
  const rotation = p.rotation || 0;
  const zoom = p.zoom || 1;
  const clair = !!opts.clair;
  const attenue = (circuitId) => filtreCircuit && circuitId !== filtreCircuit;

  let html = `<rect x="0" y="0" width="1000" height="700" fill="${clair ? "#ffffff" : "#0e1729"}"/>`;

  if (p.photo) {
    html += `<g transform="rotate(${rotation} 500 350) translate(${500 * (1 - zoom)} ${350 * (1 - zoom)}) scale(${zoom})">
      <image href="${p.photo}" x="0" y="0" width="1000" height="700" preserveAspectRatio="none" opacity="${clair ? 0.9 : 0.82}"/>
    </g>`;
  } else {
    for (let x = 0; x <= 1000; x += 100) html += `<line x1="${x}" y1="0" x2="${x}" y2="700" stroke="${clair ? "#e5e7eb" : "#16233a"}" stroke-width="1"/>`;
    for (let y = 0; y <= 700; y += 100) html += `<line x1="0" y1="${y}" x2="1000" y2="${y}" stroke="${clair ? "#e5e7eb" : "#16233a"}" stroke-width="1"/>`;
    const vide = !(site.points || []).length && !(site.boites || []).length;
    if (vide) {
      html += `<text x="500" y="350" text-anchor="middle" fill="${clair ? "#94a3b8" : "#2c3f5c"}" font-size="18" font-weight="700">Aucune photo de plan — posez directement les points</text>`;
    }
  }

  /* repères d'échelle (horizontale et verticale) et cotes */
  const echNorm = normaliserEchelles(site);
  const rayon = opts.editable && !clair ? 10 : 6;
  const dessinerRef = (ref, axe) => {
    if (!referenceValide(ref)) return "";
    const teinte = clair ? "#0369a1" : axe === "horizontale" ? "#38bdf8" : "#2dd4bf";
    const teinteTexte = clair ? "#0c4a6e" : axe === "horizontale" ? "#7dd3fc" : "#5eead4";
    const suffixe = clair ? "" : axe === "horizontale" ? " (H)" : " (V)";
    return `<g opacity="0.95">
      ${opts.editable && !clair ? `<line data-echelle="${axe}" x1="${ref.a.x}" y1="${ref.a.y}" x2="${ref.b.x}" y2="${ref.b.y}" stroke="transparent" stroke-width="26" style="cursor:pointer"/>` : ""}
      <line x1="${ref.a.x}" y1="${ref.a.y}" x2="${ref.b.x}" y2="${ref.b.y}" stroke="${teinte}" stroke-width="2.5" stroke-dasharray="6 4" pointer-events="none"/>
      <circle cx="${ref.a.x}" cy="${ref.a.y}" r="${rayon}" fill="${teinte}" pointer-events="none"/>
      <circle cx="${ref.b.x}" cy="${ref.b.y}" r="${rayon}" fill="${teinte}" pointer-events="none"/>
      <circle cx="${ref.a.x}" cy="${ref.a.y}" r="${rayon * 0.45}" fill="#ffffff" pointer-events="none"/>
      <circle cx="${ref.b.x}" cy="${ref.b.y}" r="${rayon * 0.45}" fill="#ffffff" pointer-events="none"/>
      <text x="${(ref.a.x + ref.b.x) / 2}" y="${(ref.a.y + ref.b.y) / 2 - 10}" text-anchor="middle" fill="${teinteTexte}" font-size="15" font-weight="700" pointer-events="none">${nombre(ref.metres)} m${suffixe}</text>
    </g>`;
  };
  html += dessinerRef(echNorm.horizontale, "horizontale");
  html += dessinerRef(echNorm.verticale, "verticale");

  (p.cotes || []).forEach((cote) => {
    if (!referenceValide(cote)) return;
    const teinte = clair ? "#7e22ce" : "#c084fc";
    html += `<g opacity="0.95">
      ${opts.editable && !clair ? `<line data-cote="${cote.id}" x1="${cote.a.x}" y1="${cote.a.y}" x2="${cote.b.x}" y2="${cote.b.y}" stroke="transparent" stroke-width="26" style="cursor:pointer"/>` : ""}
      <line x1="${cote.a.x}" y1="${cote.a.y}" x2="${cote.b.x}" y2="${cote.b.y}" stroke="${teinte}" stroke-width="2" pointer-events="none"/>
      <line x1="${cote.a.x}" y1="${cote.a.y - 7}" x2="${cote.a.x}" y2="${cote.a.y + 7}" stroke="${teinte}" stroke-width="2.5" pointer-events="none"/>
      <line x1="${cote.b.x}" y1="${cote.b.y - 7}" x2="${cote.b.x}" y2="${cote.b.y + 7}" stroke="${teinte}" stroke-width="2.5" pointer-events="none"/>
      <text x="${(cote.a.x + cote.b.x) / 2}" y="${(cote.a.y + cote.b.y) / 2 + 18}" text-anchor="middle" fill="${teinte}" font-size="13" font-weight="700" pointer-events="none">${cote.label ? echapper(cote.label) + " · " : ""}${nombre(cote.metres)} m</text>
    </g>`;
  });

  /* aperçu de la mesure en cours (premier point posé, ligne qui suit le doigt) */
  if (echelleApercu && echelleApercu.a && echelleApercu.b) {
    const ap = echelleApercu;
    html += `<g pointer-events="none">
      <line x1="${ap.a.x}" y1="${ap.a.y}" x2="${ap.b.x}" y2="${ap.b.y}" stroke="#38bdf8" stroke-width="3" stroke-dasharray="8 5"/>
      <circle cx="${ap.a.x}" cy="${ap.a.y}" r="11" fill="#38bdf8"/>
      <circle cx="${ap.a.x}" cy="${ap.a.y}" r="5" fill="#ffffff"/>
      <circle cx="${ap.b.x}" cy="${ap.b.y}" r="9" fill="none" stroke="#38bdf8" stroke-width="3"/>
      <text x="${(ap.a.x + ap.b.x) / 2}" y="${(ap.a.y + ap.b.y) / 2 - 12}" text-anchor="middle" fill="#7dd3fc" font-size="15" font-weight="800">… m</text>
    </g>`;
  }

  /* liaisons */
  (site.liaisons || []).forEach((l) => {
    const eff = cheminEffectif(site, l);
    if (eff.length < 2) return;
    const pts = eff.map((pt) => `${pt.x},${pt.y}`).join(" ");
    const teinte = clair ? couleurPapier(couleurCircuit(site, l.circuitId)) : couleurCircuit(site, l.circuitId);
    const sel = opts.editable && !clair && liaisonSelectionnee === l.id;
    const opacite = attenue(l.circuitId) ? 0.15 : sel ? 1 : opts.epais ? 0.95 : 0.92;
    if (opts.editable && !clair) {
      html += `<polyline class="liaison-hit" data-liaison="${l.id}" points="${pts}" fill="none" stroke="transparent" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" style="cursor:pointer"/>`;
    }
    html += `<polyline ${opts.editable && !clair ? `data-liaison="${l.id}" style="cursor:pointer"` : ""} points="${pts}" fill="none" stroke="${teinte}"
      stroke-width="${clair ? 3 : sel ? 7 : opts.epais ? 4 : 5}" stroke-linejoin="round" stroke-linecap="round"
      opacity="${opacite}" pointer-events="${opts.editable && !clair ? "stroke" : "none"}"/>`;
    if (sel) {
      eff.forEach((pt, i) => {
        if (i === 0 || i === eff.length - 1) return;
        html += `<g data-poignee data-liaison="${l.id}" data-index="${i}" style="cursor:grab">
          <circle cx="${pt.x}" cy="${pt.y}" r="27" fill="transparent"/>
          <circle cx="${pt.x}" cy="${pt.y}" r="16" fill="#ffffff" stroke="#f97316" stroke-width="3.5"/>
          <circle cx="${pt.x}" cy="${pt.y}" r="5.5" fill="#f97316"/>
        </g>`;
      });
    }
  });

  /* points */
  (site.points || []).forEach((pt) => {
    const type = TYPES_POINTS[pt.type] || TYPES_POINTS.autre;
    const att = attenue(pt.circuitId);
    const sel = noeudSelectionne === pt.id;
    const teinte = clair ? couleurPapier(type.couleur) : type.couleur;
    html += `<g class="noeud" data-noeud="${pt.id}" opacity="${att ? 0.25 : 1}" style="cursor:grab">
      <circle cx="${pt.x}" cy="${pt.y}" r="52" fill="transparent"/>
      ${sel ? `<circle cx="${pt.x}" cy="${pt.y}" r="27" fill="none" stroke="#f97316" stroke-width="3" pointer-events="none"/>` : ""}
      ${symbolePoint(pt, teinte, clair ? "#ffffff" : "#101a2c", clair ? "#374151" : "#cbd5e1")}
    </g>`;
  });

  /* boîtes */
  (site.boites || []).forEach((b) => {
    const sel = noeudSelectionne === b.id;
    const ordre = opts.ordreParcours ? opts.ordreParcours.indexOf(b.id) : -1;
    html += `<g class="noeud" data-noeud="${b.id}" style="cursor:grab">
      <rect x="${b.x - 34}" y="${b.y - 34}" width="68" height="68" rx="14" fill="transparent"/>
      ${sel ? `<rect x="${b.x - 30}" y="${b.y - 30}" width="60" height="60" rx="12" fill="none" stroke="#f97316" stroke-width="3" pointer-events="none"/>` : ""}
      <rect x="${b.x - 20}" y="${b.y - 20}" width="40" height="40" rx="9" fill="${clair ? "#f8fafc" : "#1c2c46"}" stroke="${ordre >= 0 || clair ? "#c2410c" : "#94a3b8"}" stroke-width="${ordre >= 0 ? 3 : 2}" pointer-events="none"/>
      <text x="${b.x}" y="${b.y + 5}" text-anchor="middle" fill="${clair ? "#111827" : "#e2e8f0"}" font-size="14" font-weight="800" pointer-events="none">${echapper(b.id)}</text>
      ${ordre >= 0 ? `<circle cx="${b.x + 22}" cy="${b.y - 22}" r="10" fill="#f97316" pointer-events="none"/><text x="${b.x + 22}" y="${b.y - 18}" text-anchor="middle" fill="#1b1206" font-size="12" font-weight="800" pointer-events="none">${ordre + 1}</text>` : ""}
    </g>`;
  });

  /* tableau : mini-façade du coffret, centrée sur sa position enregistrée */
  const posT = opts.positionTableau ? { x: opts.positionTableau.x || 72, y: opts.positionTableau.y || 55 } : positionTableau(site);
  html += markupTableau(site, clair, posT, opts.editable && !clair);

  return html;
}

/* Mini-façade du coffret sur le plan : rangées et modules posés, à l'échelle
   du tableau réel (le détail réaliste viendra avec la façade complète). */
function markupTableau(site, clair, pos, editable) {
  const t = site.tableau || {};
  const rangees = Math.max(1, t.rangees || 2);
  const largeur = Math.max(1, t.largeur || 13);
  const dims = dimensionsTableau(site);
  const x0 = pos.x - dims.largeur / 2;
  const y0 = pos.y - dims.hauteur / 2;
  const fond = clair ? "#ffffff" : "#dbe5f3";
  const bordure = clair ? "#475569" : "#8fa6c4";
  const sel = noeudSelectionne === "T";

  let rang = "";
  for (let r = 0; r < rangees; r++) {
    const ry = y0 + 20 + r * 16;
    const cellW = (dims.largeur - 16) / largeur;
    rang += `<rect x="${x0 + 8}" y="${ry}" width="${dims.largeur - 16}" height="11" rx="2" fill="${clair ? "#f1f5f9" : "#22344f"}" pointer-events="none"/>`;
    (t.modules || []).filter((m) => m.rangee === r).forEach((m) => {
      const circuit = site.circuits.find((c) => c.id === m.circuitId);
      const teinteMod = circuit ? (clair ? couleurPapier(circuit.couleur) : circuit.couleur) : m.classe === "diff" ? "#f97316" : "#94a3b8";
      rang += `<rect x="${x0 + 8 + (m.pos - 1) * cellW}" y="${ry}" width="${Math.max(2, m.modules * cellW - 1)}" height="11" rx="1.5" fill="${teinteMod}" pointer-events="none"/>`;
    });
  }

  return `<g class="noeud" data-noeud="T" style="cursor:grab">
    <rect x="${x0 - 8}" y="${y0 - 8}" width="${dims.largeur + 16}" height="${dims.hauteur + 16}" rx="12" fill="transparent"/>
    ${sel && editable ? `<rect x="${x0 - 6}" y="${y0 - 6}" width="${dims.largeur + 12}" height="${dims.hauteur + 12}" rx="10" fill="none" stroke="#f97316" stroke-width="3" pointer-events="none"/>` : ""}
    <rect x="${x0}" y="${y0}" width="${dims.largeur}" height="${dims.hauteur}" rx="7" fill="${fond}" stroke="${bordure}" stroke-width="2" pointer-events="none"/>
    <text x="${pos.x}" y="${y0 + 14}" text-anchor="middle" fill="${clair ? "#111827" : "#16233a"}" font-size="10.5" font-weight="800" pointer-events="none">TABLEAU</text>
    ${rang}
  </g>`;
}

function dessinerPlan(svg, site, options) {
  if (!svg) return;
  svg.innerHTML = planMarkup(site, options);
  /* Conserve le zoom/panoramique courant sur le plan éditable */
  if (svg.id === "planSvg" && typeof appliquerVue === "function") appliquerVue(svg);
  if (typeof brancherNoeuds === "function") brancherNoeuds(svg);
}

function brancherNoeuds(svg) {
  /* Sur le plan éditable, les gestes passent par les pointeurs (plan-edit.js).
     Ici, seuls les plans en lecture (mode panne) ouvrent la fiche au toucher. */
  if (svg.id === "planSvg") return;
  $$("[data-noeud]", svg).forEach((g) => {
    g.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (typeof surClicNoeud === "function") surClicNoeud(g.dataset.noeud);
    });
  });
}
