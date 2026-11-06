import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";

// Logótipo oficial, usado sem alterações. Basta colocar o ficheiro em public/brand/logo.png.
// Enquanto não existir, mostra apenas o nome em texto.
// O PNG tem margens transparentes, por isso a imagem é maior do que a marca visível.
//
// IMPORTANTE: a verificação de existência do ficheiro (node:fs) foi removida deste componente
// porque ele pode ser importado por Client Components (ex.: MobileNav). Em vez disso, a prop
// `hasPng` é resolvida no Server Component pai (Header) e propagada para baixo.
export function Logo({
  href,
  size = "header",
  className = "",
  hasPng = true,
}: {
  href: string;
  size?: "header" | "footer";
  className?: string;
  hasPng?: boolean;
}) {
  return (
    <Link href={href} aria-label={site.name} className={`inline-flex items-center ${className}`}>
      {hasPng ? (
        <Image
          src="/brand/logo.png"
          alt={site.name}
          width={1583}
          height={993}
          priority={size === "header"}
          className={size === "header" ? "h-[3.25rem] sm:h-[3.75rem] md:h-[4.25rem] w-auto object-contain" : "h-20 sm:h-24 w-auto object-contain"}
        />
      ) : (
        <span className="font-serif text-2xl tracking-wide text-ink">Villa Val Rosa</span>
      )}
    </Link>
  );
}
