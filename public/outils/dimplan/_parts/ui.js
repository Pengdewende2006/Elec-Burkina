/* DimPlan — petits utilitaires d'interface */

function $(sel, racine) {
  return (racine || document).querySelector(sel);
}

function $$(sel, racine) {
  return Array.from((racine || document).querySelectorAll(sel));
}

function echapper(txt) {
  return String(txt == null ? "" : txt)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let minuteurToast = null;
function toast(message) {
  let el = $("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => el.classList.remove("show"), 2400);
}

function fermerFeuille() {
  const back = document.querySelector(".sheet-back");
  if (back) back.remove();
}

function ouvrirFeuille({ titre, contenu, actions, avantFermeture }) {
  fermerFeuille();
  const back = document.createElement("div");
  back.className = "sheet-back";
  back.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true">
      <h2>${echapper(titre)} <button class="btn icon ghost" data-fermer aria-label="Fermer">✕</button></h2>
      <div class="sheet-body">${contenu || ""}</div>
      ${actions && actions.length ? `<div class="actions">${actions.map((a, i) =>
        `<button class="btn ${a.classe || ""}" data-action="${i}">${echapper(a.label)}</button>`).join("")}</div>` : ""}
    </div>`;
  document.body.appendChild(back);

  const fermer = () => {
    if (avantFermeture) avantFermeture();
    back.remove();
  };
  back.addEventListener("click", (ev) => {
    if (ev.target === back || ev.target.hasAttribute("data-fermer")) fermer();
  });
  if (actions) {
    $$("[data-action]", back).forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = actions[Number(btn.dataset.action)];
        if (action && action.onClick) {
          const garder = action.onClick(back);
          if (garder !== false) back.remove();
        }
      });
    });
  }
  return back;
}

function dateCourte(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function nombre(v, decimales) {
  if (v == null || isNaN(v)) return "—";
  return v.toLocaleString("fr-FR", { maximumFractionDigits: decimales == null ? 1 : decimales });
}
