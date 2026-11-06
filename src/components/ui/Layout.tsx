import type { ReactNode } from "react";

export const Container = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={`mx-auto w-full max-w-[var(--content-max)] px-[var(--page-gutter)] ${className}`}>
    {children}
  </div>
);

export const Section = ({
  children,
  sand = false,
  className = "",
  id,
  divider,
}: {
  children: ReactNode;
  sand?: boolean;
  className?: string;
  id?: string;
  divider?: ReactNode;
}) => (
  <section
    id={id}
    className={`relative py-[var(--section-space)] transition-colors ${
      sand ? "bg-sand/55" : "bg-ivory"
    } ${className}`}
  >
    <Container>{children}</Container>
    {divider}
  </section>
);

export const H2 = ({
  children,
  className = "",
  size = "default",
}: {
  children: ReactNode;
  className?: string;
  size?: "default" | "small";
}) => (
  <h2
    className={`font-serif font-medium tracking-tight text-brown ${size === "small" ? "text-[1.65rem] leading-[1.15] sm:text-3xl" : "text-[length:var(--type-section)] leading-[1.1]"} ${className}`}
  >
    {children}
  </h2>
);

export type BadgeTone = "default" | "gold" | "palm" | "terracotta" | "sand";

export const Badge = ({
  children,
  className = "",
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  tone?: BadgeTone;
}) => {
  const toneStyles: Record<BadgeTone, { border: string; text: string; dot: string; bg: string }> = {
    default: {
      border: "border-brass/40",
      text: "text-brown",
      dot: "bg-brass/80",
      bg: "bg-paper/90",
    },
    gold: {
      border: "border-brass/50",
      text: "text-gold",
      dot: "bg-gold",
      bg: "bg-paper/95",
    },
    palm: {
      border: "border-palm/30",
      text: "text-palm-soft",
      dot: "bg-palm-soft",
      bg: "bg-paper/95",
    },
    terracotta: {
      border: "border-terracotta/35",
      text: "text-terracotta",
      dot: "bg-terracotta",
      bg: "bg-paper/95",
    },
    sand: {
      border: "border-sand-deep/70",
      text: "text-stone",
      dot: "bg-sand-deep",
      bg: "bg-paper/90",
    },
  };

  const style = toneStyles[tone] ?? toneStyles.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${style.border} ${style.bg} px-3.5 py-1 text-[11px] font-medium tracking-[0.2em] ${style.text} uppercase shadow-2xs backdrop-blur-xs font-meta transition-colors ${className}`}
    >
      <span className={`h-1 w-1 rounded-full ${style.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
};


