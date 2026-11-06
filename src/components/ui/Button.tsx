import Link from "next/link";
import type { ReactNode } from "react";

export function Button({
  href,
  children,
  variant = "solid",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "solid" | "outline" | "gold" | "brass" | "glass";
  className?: string;
}) {
  const base =
    "inline-flex min-h-12 items-center justify-center px-7 text-xs uppercase tracking-[0.18em] font-medium transition-all duration-300 font-meta rounded-xs";
  const styles = {
    solid:
      "bg-ink text-ivory shadow-xs hover:bg-gold hover:text-ivory hover:shadow-md active:translate-y-px",
    outline:
      "border border-ink/40 bg-transparent text-ink hover:border-gold hover:text-gold hover:bg-sand/30 active:translate-y-px",
    gold:
      "bg-gold text-ivory shadow-xs hover:bg-gold-hover hover:shadow-md active:translate-y-px",
    brass:
      "bg-brass text-ink shadow-sm hover:bg-ivory hover:text-ink hover:shadow-md active:translate-y-px",
    glass:
      "border border-ivory/60 bg-ink/30 text-ivory backdrop-blur-xs hover:border-ivory hover:bg-ivory hover:text-ink shadow-sm active:translate-y-px",
  };
  return (
    <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

