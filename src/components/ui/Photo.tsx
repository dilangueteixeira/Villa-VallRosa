import Image from "next/image";

// Espaço reservado para fotografia. Com `src` mostra a imagem real (otimizada).
// Com `aspect` (largura/altura reais) a fotografia aparece inteira, sem cortes.
// `focus` escolhe a zona visível quando a imagem é cortada (ex.: "object-[50%_75%]").
export function Photo({ src, alt = "", label, ratio = "aspect-[4/3]", aspect, priority = false, sizes = "(min-width: 1024px) 50vw, 100vw", focus = "" }: {
  src?: string; alt?: string; label: string; ratio?: string; aspect?: number; priority?: boolean; sizes?: string; focus?: string;
}) {
  const style = aspect ? { aspectRatio: aspect } : undefined;
  const shape = aspect ? "" : ratio;
  if (src) return (
    <div style={style} className={`relative w-full overflow-hidden bg-sand ${shape}`}>
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={`object-cover ${focus}`} />
    </div>
  );
  return (
    <div role="img" aria-label={label} style={style} className={`flex w-full items-center justify-center border border-sand-deep bg-sand ${shape}`}>
      <span className="px-4 text-center text-xs text-stone">{label}</span>
    </div>
  );
}
