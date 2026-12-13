import React from "react";
import { Loader2, AlertCircle, CheckCircle2, ChevronDown } from "lucide-react";
import {
  C,
  T,
  R,
  SHADOW,
  FONT_DISPLAY,
  avatarGradient,
  initials,
} from "./theme";

/* ------------------------------------------------------------------ */
/* Marque                                                              */
/* ------------------------------------------------------------------ */

export function Logo({ size = 36, glow = false }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: "linear-gradient(160deg, #182741 0%, #0a1120 100%)",
        border: `1px solid ${C.borderStrong}`,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        boxShadow: glow
          ? `0 0 0 1px ${C.accentBorder}, 0 14px 34px -14px rgba(245,158,11,0.65)`
          : "0 1px 0 rgba(255,255,255,0.05) inset",
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" aria-hidden="true">
        <polygon
          points="15.1,3.1 7.5,14.1 11.6,14.1 9.2,20.9 16.5,10.6 12.2,10.6"
          fill={C.accent}
        />
      </svg>
    </div>
  );
}

export function Wordmark({ size = 19 }) {
  return (
    <span
      style={{
        fontFamily: FONT_DISPLAY,
        fontSize: size,
        fontWeight: 800,
        letterSpacing: "-0.03em",
        color: C.text,
      }}
    >
      Elec<span style={{ color: C.accent }}>Burkina</span>
    </span>
  );
}

export function GoogleMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.59.27-3.13.76-4.59l-7.97-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

export function Avatar({ name = "", size = 42, ring = false, onClick, style }) {
  return (
    <div
      onClick={onClick}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: avatarGradient(name),
        display: "grid",
        placeItems: "center",
        color: "#fff",
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        fontSize: Math.round(size * 0.36),
        letterSpacing: "-0.02em",
        flexShrink: 0,
        cursor: onClick ? "pointer" : "default",
        boxShadow: ring
          ? `0 0 0 2px ${C.surface}, 0 0 0 3.5px ${C.accentBorder}`
          : "inset 0 0 0 1px rgba(255,255,255,0.09)",
        userSelect: "none",
        ...style,
      }}
    >
      {initials(name)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Boutons                                                             */
/* ------------------------------------------------------------------ */

const BUTTON_VARIANTS = {
  primary: {
    background: C.accent,
    color: C.onAccent,
    border: "1px solid transparent",
    boxShadow: SHADOW.accent,
  },
  secondary: {
    background: C.surfaceAlt,
    color: C.text,
    border: `1px solid ${C.border}`,
  },
  outline: {
    background: "transparent",
    color: C.textSoft,
    border: `1px solid ${C.borderStrong}`,
  },
  ghost: {
    background: "transparent",
    color: C.muted,
    border: "1px solid transparent",
  },
  success: {
    background: C.success,
    color: "#052012",
    border: "1px solid transparent",
  },
  danger: {
    background: C.danger,
    color: "#fff",
    border: "1px solid transparent",
  },
};

const BUTTON_SIZES = {
  sm: { height: 36, padding: "0 14px", fontSize: 13, borderRadius: R.sm },
  md: { height: 46, padding: "0 18px", fontSize: 14.5, borderRadius: R.md },
  lg: { height: 52, padding: "0 22px", fontSize: 15.5, borderRadius: R.md },
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  full = false,
  loading = false,
  icon = null,
  style,
  ...rest
}) {
  const v = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
  const s = BUTTON_SIZES[size] || BUTTON_SIZES.md;
  return (
    <button
      className="eb-btn"
      {...rest}
      disabled={rest.disabled || loading}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        width: full ? "100%" : undefined,
        fontFamily: FONT_DISPLAY,
        fontWeight: 700,
        letterSpacing: "-0.01em",
        cursor: "pointer",
        outline: "none",
        ...s,
        ...v,
        ...style,
      }}
    >
      {loading ? <Loader2 size={17} className="eb-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ children, label, size = 40, onClick, style }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="eb-icon-btn"
      style={{
        width: size,
        height: size,
        display: "grid",
        placeItems: "center",
        borderRadius: R.sm,
        border: "1px solid transparent",
        background: "transparent",
        color: C.muted,
        cursor: "pointer",
        flexShrink: 0,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Champs                                                              */
/* ------------------------------------------------------------------ */

export function Field({ label, icon, hint, style, inputStyle, ...rest }) {
  return (
    <label style={{ display: "block", ...style }}>
      {label && (
        <span
          style={{
            ...T.label,
            color: C.muted,
            display: "block",
            marginBottom: 7,
          }}
        >
          {label}
        </span>
      )}
      <div style={{ position: "relative" }}>
        {icon && (
          <span
            style={{
              position: "absolute",
              left: 13,
              top: "50%",
              transform: "translateY(-50%)",
              color: C.faint,
              display: "flex",
              pointerEvents: "none",
            }}
          >
            {icon}
          </span>
        )}
        <input
          className="eb-input"
          {...rest}
          style={{
            width: "100%",
            height: 46,
            background: C.surfaceAlt,
            border: `1px solid ${C.border}`,
            borderRadius: R.md,
            padding: icon ? "0 14px 0 40px" : "0 14px",
            color: C.text,
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: 14.5,
            outline: "none",
            transition: "border-color .16s ease, box-shadow .16s ease",
            ...inputStyle,
          }}
        />
      </div>
      {hint && (
        <span style={{ ...T.caption, color: C.faint, display: "block", marginTop: 6 }}>
          {hint}
        </span>
      )}
    </label>
  );
}

export function Select({
  label,
  icon,
  hint,
  placeholder,
  style,
  selectStyle,
  children,
  ...rest
}) {
  return (
    <label style={{ display: "block", ...style }}>
      {label && (
        <span
          style={{
            ...T.label,
            color: C.muted,
            display: "block",
            marginBottom: 7,
          }}
        >
          {label}
        </span>
      )}
      <div style={{ position: "relative" }}>
        {icon && (
          <span
            style={{
              position: "absolute",
              left: 13,
              top: "50%",
              transform: "translateY(-50%)",
              color: C.faint,
              display: "flex",
              pointerEvents: "none",
            }}
          >
            {icon}
          </span>
        )}
        <select
          className="eb-input"
          {...rest}
          style={{
            width: "100%",
            height: 46,
            background: C.surfaceAlt,
            border: `1px solid ${C.border}`,
            borderRadius: R.md,
            padding: icon ? "0 38px 0 40px" : "0 38px 0 14px",
            color: C.text,
            fontFamily: "'Inter', system-ui, sans-serif",
            fontSize: 14.5,
            outline: "none",
            appearance: "none",
            WebkitAppearance: "none",
            cursor: "pointer",
            transition: "border-color .16s ease, box-shadow .16s ease",
            ...selectStyle,
          }}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children}
        </select>
        <span
          style={{
            position: "absolute",
            right: 13,
            top: "50%",
            transform: "translateY(-50%)",
            color: C.faint,
            display: "flex",
            pointerEvents: "none",
          }}
        >
          <ChevronDown size={16} />
        </span>
      </div>
      {hint && (
        <span style={{ ...T.caption, color: C.faint, display: "block", marginTop: 6 }}>
          {hint}
        </span>
      )}
    </label>
  );
}

export function TextArea({ label, style, inputStyle, ...rest }) {
  return (
    <label style={{ display: "block", ...style }}>
      {label && (
        <span style={{ ...T.label, color: C.muted, display: "block", marginBottom: 7 }}>
          {label}
        </span>
      )}
      <textarea
        className="eb-input"
        {...rest}
        style={{
          width: "100%",
          minHeight: 92,
          background: C.surfaceAlt,
          border: `1px solid ${C.border}`,
          borderRadius: R.md,
          padding: "12px 14px",
          color: C.text,
          fontFamily: "'Inter', system-ui, sans-serif",
          fontSize: 14.5,
          lineHeight: 1.55,
          outline: "none",
          resize: "none",
          transition: "border-color .16s ease, box-shadow .16s ease",
          ...inputStyle,
        }}
      />
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Conteneurs                                                          */
/* ------------------------------------------------------------------ */

export function Card({ children, style, hover = false, ...rest }) {
  return (
    <div
      {...rest}
      className={hover ? "eb-card-hover" : undefined}
      style={{
        background: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: R.lg,
        boxShadow: SHADOW.card,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = "neutral", icon = null, style }) {
  const tones = {
    neutral: { bg: C.surfaceAlt, fg: C.muted, bd: C.border },
    accent: { bg: C.accentSoft, fg: C.accent, bd: C.accentBorder },
    success: { bg: C.successSoft, fg: C.success, bd: "rgba(34,197,94,0.3)" },
    danger: { bg: C.dangerSoft, fg: C.danger, bd: "rgba(240,82,82,0.3)" },
    info: { bg: C.infoSoft, fg: C.info, bd: "rgba(79,142,247,0.3)" },
  };
  const t = tones[tone] || tones.neutral;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        background: t.bg,
        color: t.fg,
        border: `1px solid ${t.bd}`,
        borderRadius: R.pill,
        padding: "3px 9px",
        ...T.caption,
        fontWeight: 700,
        letterSpacing: "0.02em",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {icon}
      {children}
    </span>
  );
}

export function SectionTitle({ children, action, style }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
        ...style,
      }}
    >
      <h2 style={{ ...T.h2, margin: 0, color: C.text }}>{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "44px 24px",
        border: `1px dashed ${C.border}`,
        borderRadius: R.lg,
        background: "rgba(14,23,40,0.5)",
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 16,
          background: C.surfaceAlt,
          border: `1px solid ${C.border}`,
          display: "grid",
          placeItems: "center",
          margin: "0 auto 14px",
          color: C.faint,
        }}
      >
        {icon}
      </div>
      <div style={{ ...T.h3, color: C.textSoft, marginBottom: 6 }}>{title}</div>
      {text && (
        <p style={{ ...T.small, color: C.muted, margin: "0 auto", maxWidth: 280 }}>
          {text}
        </p>
      )}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function Divider({ label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "18px 0" }}>
      <span style={{ flex: 1, height: 1, background: C.border }} />
      {label && (
        <span style={{ ...T.caption, color: C.faint, fontWeight: 600 }}>{label}</span>
      )}
      <span style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

export function Toast({ n }) {
  const error = n.type === "error";
  return (
    <div
      className="eb-toast"
      style={{
        position: "fixed",
        top: "max(14px, env(safe-area-inset-top))",
        left: "50%",
        zIndex: 900,
        display: "flex",
        alignItems: "center",
        gap: 9,
        maxWidth: "calc(100vw - 32px)",
        background: error ? "#2a1215" : "#0f2419",
        border: `1px solid ${error ? "rgba(240,82,82,0.45)" : "rgba(34,197,94,0.4)"}`,
        color: error ? "#ffc9c9" : "#c3f3d6",
        borderRadius: R.pill,
        padding: "10px 16px 10px 13px",
        boxShadow: SHADOW.raised,
        ...T.smallStrong,
      }}
    >
      {error ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {n.msg}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Feuille modale                                                      */
/* ------------------------------------------------------------------ */

export function Sheet({ open, onClose, children, maxWidth = 460 }) {
  if (!open) return null;
  return (
    <div
      className="eb-sheet-overlay"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 700,
        background: "rgba(4,7,13,0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: 0,
      }}
    >
      <div
        className="eb-sheet eb-sheet-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth,
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderBottom: "none",
          borderRadius: "24px 24px 0 0",
          boxShadow: SHADOW.sheet,
          paddingBottom: "max(20px, env(safe-area-inset-bottom))",
          maxHeight: "88vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            width: 40,
            height: 4,
            borderRadius: 999,
            background: C.borderStrong,
            margin: "10px auto 4px",
          }}
        />
        {children}
      </div>
    </div>
  );
}
