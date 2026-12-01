// Système de design d'ElecBurkina : couleurs, typographie, espacements.
// Toutes les valeurs sont centralisées ici pour garder une interface cohérente.

export const C = {
  bg: "#070b14",
  bgGlow: "#0b1424",
  surface: "#0e1728",
  surfaceAlt: "#131f34",
  surfaceHover: "#17253c",
  border: "#1d2b44",
  borderStrong: "#2a3b59",

  accent: "#f59e0b",
  accentSoft: "rgba(245, 158, 11, 0.12)",
  accentBorder: "rgba(245, 158, 11, 0.35)",

  text: "#eef2f9",
  textSoft: "#c2cde0",
  muted: "#8494ac",
  faint: "#5d6b82",

  success: "#22c55e",
  successSoft: "rgba(34, 197, 94, 0.12)",
  danger: "#f05252",
  dangerSoft: "rgba(240, 82, 82, 0.12)",
  info: "#4f8ef7",
  infoSoft: "rgba(79, 142, 247, 0.12)",

  onAccent: "#141005",
  white: "#ffffff",
};

export const FONT_DISPLAY = "'Sora', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_BODY = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";

// Échelle typographique
export const T = {
  display: {
    fontFamily: FONT_DISPLAY,
    fontSize: 27,
    fontWeight: 800,
    letterSpacing: "-0.025em",
    lineHeight: 1.12,
  },
  h1: {
    fontFamily: FONT_DISPLAY,
    fontSize: 21,
    fontWeight: 800,
    letterSpacing: "-0.02em",
    lineHeight: 1.2,
  },
  h2: {
    fontFamily: FONT_DISPLAY,
    fontSize: 17,
    fontWeight: 700,
    letterSpacing: "-0.01em",
    lineHeight: 1.25,
  },
  h3: {
    fontFamily: FONT_DISPLAY,
    fontSize: 15,
    fontWeight: 700,
    lineHeight: 1.3,
  },
  body: {
    fontFamily: FONT_BODY,
    fontSize: 15,
    fontWeight: 400,
    lineHeight: 1.6,
  },
  bodyStrong: {
    fontFamily: FONT_BODY,
    fontSize: 15,
    fontWeight: 600,
    lineHeight: 1.5,
  },
  small: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    fontWeight: 400,
    lineHeight: 1.5,
  },
  smallStrong: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    fontWeight: 600,
    lineHeight: 1.4,
  },
  label: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.01em",
    lineHeight: 1.4,
  },
  caption: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    fontWeight: 500,
    lineHeight: 1.4,
  },
  overline: {
    fontFamily: FONT_BODY,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.09em",
    textTransform: "uppercase",
    lineHeight: 1.4,
  },
};

export const R = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
};

export const SHADOW = {
  card: "0 1px 0 rgba(255,255,255,0.03) inset, 0 10px 30px -12px rgba(0,0,0,0.65)",
  raised: "0 18px 45px -12px rgba(0,0,0,0.75)",
  accent: "0 10px 26px -8px rgba(245,158,11,0.45)",
  sheet: "0 -20px 60px -10px rgba(0,0,0,0.8)",
};

export const S = {
  app: {
    fontFamily: FONT_BODY,
    background: C.bg,
    color: C.text,
    minHeight: "100vh",
    WebkitFontSmoothing: "antialiased",
  },
  column: {
    width: "100%",
    maxWidth: 540,
    margin: "0 auto",
    position: "relative",
  },
};

// Dégradés d'avatar, choisis de façon stable à partir du nom.
const AVATAR_GRADIENTS = [
  ["#f59e0b", "#ef4444"],
  ["#4f8ef7", "#8b5cf6"],
  ["#22c55e", "#0ea5e9"],
  ["#f97316", "#eab308"],
  ["#ec4899", "#8b5cf6"],
  ["#14b8a6", "#22c55e"],
  ["#6366f1", "#06b6d4"],
];

export function avatarGradient(seed = "") {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  const [a, b] = AVATAR_GRADIENTS[Math.abs(h) % AVATAR_GRADIENTS.length];
  return `linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
}

export function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function timeAgo(value) {
  if (!value) return "";
  let date;
  if (typeof value.toDate === "function") date = value.toDate();
  else if (typeof value === "object" && value.seconds) date = new Date(value.seconds * 1000);
  else date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const diff = Math.max(0, Date.now() - date.getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "hier";
  if (d < 7) return `il y a ${d} j`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
