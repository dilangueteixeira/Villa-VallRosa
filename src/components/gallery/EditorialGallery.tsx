"use client";

import { useState } from "react";
import Image from "next/image";
import type { Picture } from "@/config/photos";
import type { Locale } from "@/i18n/config";
import { GalleryCard } from "./GalleryCard";
import { GalleryLightbox } from "./GalleryLightbox";
import { EditorialFlourish, SunsetEmblem, BotanicalBranch } from "@/components/decorations";

export type GalleryVariant = "pool" | "restaurant" | "bar" | "rooms" | "default";

interface EditorialGalleryProps {
  photos: Picture[];
  locale: Locale;
  variant?: GalleryVariant;
  illustrativeNote?: string;
  leadPhoto?: Picture;
}

export function EditorialGallery({
  photos,
  locale,
  variant = "default",
  illustrativeNote,
  leadPhoto,
}: EditorialGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Se existir leadPhoto, combinamos todas as fotos da página para o Lightbox navegar livremente por todas
  const allPhotos = leadPhoto
    ? photos.some((p) => p.src === leadPhoto.src)
      ? photos
      : [leadPhoto, ...photos]
    : photos;

  const openLightbox = (photo: Picture) => {
    const idx = allPhotos.findIndex((p) => p.src === photo.src);
    setLightboxIndex(idx !== -1 ? idx : 0);
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
  };

  if (!photos || photos.length === 0) return null;

  return (
    <div className="mt-10 sm:mt-12 space-y-12 sm:space-y-16">
      {/* ─── RENDERIZAÇÃO DA COMPOSIÇÃO CONSOANTE A VARIANTE ─── */}
      {variant === "pool" && (
        <PoolGalleryLayout
          photos={photos}
          locale={locale}
          onSelectPhoto={openLightbox}
        />
      )}

      {variant === "restaurant" && (
        <RestaurantGalleryLayout
          photos={photos}
          locale={locale}
          onSelectPhoto={openLightbox}
        />
      )}

      {variant === "bar" && (
        <BarGalleryLayout
          photos={photos}
          locale={locale}
          onSelectPhoto={openLightbox}
        />
      )}

      {variant === "rooms" && (
        <RoomsGalleryLayout
          photos={photos}
          locale={locale}
          onSelectPhoto={openLightbox}
        />
      )}

      {variant === "default" && (
        <DefaultGalleryLayout
          photos={photos}
          locale={locale}
          onSelectPhoto={openLightbox}
        />
      )}

      {/* Nota de imagens ilustrativas se existir */}
      {illustrativeNote && (
        <p className="text-xs text-stone/80 font-meta tracking-wide text-center sm:text-left pt-2">
          {illustrativeNote}
        </p>
      )}

      {/* Lightbox modal integrado */}
      <GalleryLightbox
        photos={allPhotos}
        currentIndex={lightboxIndex}
        onClose={closeLightbox}
        locale={locale}
      />
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════════
   1. LAYOUT PISCINA: Panorâmicas, Reflexos, Escala & Ritmo Crepuscular
   ═════════════════════════════════════════════════════════════════════════════════ */
function PoolGalleryLayout({
  photos,
  locale,
  onSelectPhoto,
}: {
  photos: Picture[];
  locale: Locale;
  onSelectPhoto: (photo: Picture) => void;
}) {
  const p0 = photos[0]; // Vista Panorâmica (hero_inicial)
  const p1 = photos[1]; // Perspetiva Aberta (piscina.jpg)
  const p2 = photos[2]; // Pôr do Sol (piscina-6.jpg)
  const p3 = photos[3]; // Solário & Cascata (piscina-5.jpeg)
  const p4 = photos[4]; // Contorno Curvo (piscina-1.jpg)
  const p5 = photos[5]; // Esplanada & Bar (piscina-4.jpg)
  const p6 = photos[6]; // Entardecer (piscina-2.jpg)
  const p7 = photos[7]; // Serenidade (piscina-3.jpg)

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* ─── ACTO I: O GRANDE DESTAQUE PANORÂMICO ─── */}
      {p0 && (
        <div className="relative group">
          <GalleryCard
            photo={p0}
            index={0}
            total={photos.length}
            locale={locale}
            onClick={() => onSelectPhoto(p0)}
            ratio="aspect-[16/10] sm:aspect-[21/10] lg:aspect-[2.4/1]"
            sizes="(min-width: 1280px) 1152px, 100vw"
            tone="palm"
            priority
          />
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 px-1">
            <p className="font-serif italic text-sm sm:text-base text-brown font-normal">
              {p0.caption?.[locale] || p0.alt[locale]}
            </p>
            <span className="text-[11px] font-meta uppercase tracking-[0.2em] text-palm/80 font-medium">
              {locale === "en" ? "Pool & Palm Trees" : "Piscina & Palmeiras"}
            </span>
          </div>
        </div>
      )}

      {/* ─── ACTO II: DUPLA ASSIMÉTRICA COM CITAÇÃO EDITORIAL ─── */}
      {/* No Mobile: Cartão seguido de par equilibrado de 2 colunas. No Desktop: Grelha 7/5 assimétrica */}
      <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-12 md:gap-8 md:items-center">
        {/* Cartão de citação editorial visível em mobile no topo, em desktop na coluna da direita */}
        <div className="md:hidden rounded-xs border border-sand-deep/70 bg-gradient-to-br from-paper via-sand/20 to-paper p-5 shadow-2xs space-y-2.5">
          <div className="flex items-center gap-2">
            <SunsetEmblem size="sm" className="text-brass opacity-85" />
            <span className="text-[10px] uppercase tracking-[0.25em] font-meta text-brown font-semibold">
              {locale === "en" ? "Golden Hour at the Pool" : "Crepúsculo & Serenidade"}
            </span>
          </div>
          <p className="font-serif italic text-base text-amber-soft font-normal leading-snug">
            {locale === "en"
              ? "“Crystal-clear fresh water where gentle ripples catch the golden sunset of Luanda.”"
              : "“Águas límpidas onde a brisa do fim de tarde reflecte o silêncio e o dourado do poente.”"}
          </p>
        </div>

        {/* Coluna Esquerda Desktop (7 cols) / Mobile: Par ou destaque */}
        <div className="md:col-span-7">
          {p2 && (
            <GalleryCard
              photo={p2}
              index={2}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p2)}
              ratio="aspect-[4/5] sm:aspect-[3/4] md:aspect-[4/5]"
              sizes="(min-width: 1024px) 620px, 100vw"
              tone="brass"
            />
          )}
        </div>

        {/* Coluna Direita Desktop (5 cols) */}
        <div className="md:col-span-5 space-y-6 flex flex-col justify-between">
          {/* Cartão Desktop */}
          <div className="hidden md:block rounded-xs border border-sand-deep/70 bg-gradient-to-br from-paper via-sand/20 to-paper p-6 sm:p-7 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-2">
              <SunsetEmblem size="sm" className="text-brass opacity-85" />
              <span className="text-[10px] uppercase tracking-[0.25em] font-meta text-brown font-semibold">
                {locale === "en" ? "Golden Hour at the Pool" : "Crepúsculo & Serenidade"}
              </span>
            </div>
            <p className="font-serif italic text-lg sm:text-xl text-amber-soft font-normal leading-snug">
              {locale === "en"
                ? "“Crystal-clear fresh water where gentle ripples catch the golden sunset of Luanda.”"
                : "“Águas límpidas onde a brisa do fim de tarde reflecte o silêncio e o dourado do poente.”"}
            </p>
            <p className="text-xs sm:text-sm text-stone font-sans leading-relaxed">
              {locale === "en"
                ? "Pool surrounded by garden, with palm trees and a stone wall, in warm light at dusk."
                : "Piscina rodeada de jardim, com palmeiras e muro de pedra, e luz acolhedora ao entardecer."}
            </p>
          </div>

          {/* Fotografia Secundária: Solário & Cascata */}
          {p3 && (
            <GalleryCard
              photo={p3}
              index={3}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p3)}
              ratio="aspect-[4/3]"
              sizes="(min-width: 1024px) 460px, 100vw"
              tone="palm"
            />
          )}
        </div>
      </div>

      {/* ─── ACTO III: TRÍPTICO DE PERSPETIVAS & AMBIENTE (RITMO CONTROLADO) ─── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-sand-deep/50 pb-3">
          <div className="flex items-center gap-2">
            <BotanicalBranch variant="curved" className="text-palm/60 scale-75" />
            <h3 className="font-serif text-xl sm:text-2xl text-brown font-medium">
              {locale === "en" ? "Atmosphere & Perspectives" : "Atmosfera & Perspetivas"}
            </h3>
          </div>
          <span className="text-[11px] font-meta uppercase tracking-wider text-stone/80">
            {locale === "en" ? "Pool & Terrace" : "Piscina & Esplanada"}
          </span>
        </div>

        {/* Em mobile: Primeiro card amplo, seguido de par elegante 2 colunas. No desktop: 3 colunas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* 1. Esplanada Coberta & Bar (destaque) */}
          {p5 && (
            <div className="sm:col-span-2 lg:col-span-1">
              <GalleryCard
                photo={p5}
                index={5}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p5)}
                ratio="aspect-[16/10] sm:aspect-[4/3] lg:aspect-[3/4]"
                sizes="(min-width: 1024px) 360px, 100vw"
                tone="brass"
              />
            </div>
          )}

          {/* 2. Contorno Curvo da Borda */}
          {p4 && (
            <div className="col-span-1">
              <GalleryCard
                photo={p4}
                index={4}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p4)}
                ratio="aspect-[4/5] sm:aspect-[3/4]"
                sizes="(min-width: 1024px) 360px, 50vw"
                tone="palm"
              />
            </div>
          )}

          {/* 3. Luzes de Arandelas e Palmeiras no Entardecer */}
          {p6 && (
            <div className="col-span-1">
              <GalleryCard
                photo={p6}
                index={6}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p6)}
                ratio="aspect-[4/5] sm:aspect-[3/4]"
                sizes="(min-width: 1024px) 360px, 50vw"
                tone="gold"
              />
            </div>
          )}
        </div>
      </div>

      {/* ─── ACTO IV: DIÁLOGO DE HORIZONTES (DIA & NOITE) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-8 pt-2">
        {p1 && (
          <div className="space-y-2">
            <GalleryCard
              photo={p1}
              index={1}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p1)}
              ratio="aspect-[4/3] sm:aspect-[16/11]"
              sizes="(min-width: 640px) 50vw, 100vw"
              tone="palm"
            />
            <p className="font-serif italic text-xs sm:text-sm text-stone px-1">
              {p1.caption?.[locale] || p1.alt[locale]}
            </p>
          </div>
        )}

        {p7 && (
          <div className="space-y-2">
            <GalleryCard
              photo={p7}
              index={7}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p7)}
              ratio="aspect-[4/3] sm:aspect-[16/11]"
              sizes="(min-width: 640px) 50vw, 100vw"
              tone="gold"
            />
            <p className="font-serif italic text-xs sm:text-sm text-stone px-1">
              {p7.caption?.[locale] || p7.alt[locale]}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════════
   2. LAYOUT RESTAURANTE: Gastronomia, Mesas, Pratos & Detalhes Culinários
   ═════════════════════════════════════════════════════════════════════════════════ */
function RestaurantGalleryLayout({
  photos,
  locale,
  onSelectPhoto,
}: {
  photos: Picture[];
  locale: Locale;
  onSelectPhoto: (photo: Picture) => void;
}) {
  const p0 = photos[0]; // Especialidade da Casa (peixe grelhado inteiro)
  const p1 = photos[1]; // Peixe & Legumes (prato em peixe)
  const p2 = photos[2]; // Sanduíche à luz de velas
  const p3 = photos[3]; // Mufete tradicional à mesa (prato.jpg)
  const p4 = photos[4]; // Prato executivo completo
  const p5 = photos[5]; // Tábua de partilha (WhatsApp Image)
  const p6 = photos[6]; // Take-away gourmet

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* ─── ACTO I: COMPOSIÇÃO EDITORIAL ASSIMÉTRICA — O PRATO PRINCIPAL ─── */}
      <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-12 md:gap-8 md:items-center">
        {/* Grande Fotografia Destaque à Esquerda (7 cols no desktop, destaque no mobile) */}
        {p0 && (
          <div className="md:col-span-7">
            <GalleryCard
              photo={p0}
              index={0}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p0)}
              ratio="aspect-[16/10] sm:aspect-[16/11]"
              sizes="(min-width: 1024px) 640px, 100vw"
              tone="terracotta"
              priority
            />
            <p className="mt-2.5 font-serif italic text-sm sm:text-base text-brown font-normal px-1">
              {p0.caption?.[locale] || p0.alt[locale]}
            </p>
          </div>
        )}

        {/* Coluna Direita: Fotografia Secundária + Cartão Gastronómico */}
        <div className="md:col-span-5 space-y-5">
          {/* Peixe em travessa elegante */}
          {p1 && (
            <GalleryCard
              photo={p1}
              index={1}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p1)}
              ratio="aspect-[4/3]"
              sizes="(min-width: 1024px) 440px, 100vw"
              tone="brass"
            />
          )}

          {/* Cartão de herança gastronómica com tipografia sofisticada */}
          <div className="rounded-xs border border-sand-deep/70 bg-gradient-to-br from-paper via-sand/20 to-paper p-5 sm:p-6 shadow-2xs space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.25em] font-meta text-terracotta font-semibold">
              {locale === "en" ? "Culinary Craft" : "Arte & Tradição à Mesa"}
            </span>
            <h4 className="font-serif text-xl sm:text-2xl text-brown font-medium leading-snug">
              {locale === "en"
                ? "Fresh grilled flavors & Angolan warmth"
                : "Grelhados no carvão & sabores autênticos de Angola"}
            </h4>
            <EditorialFlourish align="left" tone="brass" className="opacity-70" />
            <p className="text-xs sm:text-sm text-stone font-sans leading-relaxed">
              {locale === "en"
                ? "Every dish celebrates traditional ingredients: fresh fish, ripe plantains, cassava, seasoned palm-oil beans and fresh garden vegetables."
                : "Cada refeição celebra produtos frescos selecionados: peixe grelhado no ponto, banana-pão frita, mandioca, feijão de óleo de palma e molhos aromáticos."}
            </p>
          </div>
        </div>
      </div>

      {/* ─── ACTO II: MOSAICO — O TRADICIONAL MUFETE & O AMBIENTE INTIMISTA ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        {/* Prato Tradicional Genuíno à Mesa (6 cols) */}
        {p3 && (
          <div className="sm:col-span-1 md:col-span-6 flex flex-col justify-between space-y-2.5">
            <GalleryCard
              photo={p3}
              index={3}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p3)}
              ratio="aspect-[4/3] sm:aspect-[4/5] md:aspect-[5/4]"
              sizes="(min-width: 768px) 50vw, 100vw"
              tone="terracotta"
            />
            <div className="px-1">
              <span className="text-[10px] font-meta uppercase tracking-wider text-terracotta font-semibold">
                {locale === "en" ? "Table Experience" : "Experiência de Mesa"}
              </span>
              <p className="font-serif italic text-sm sm:text-base text-brown font-normal mt-0.5">
                {p3.caption?.[locale] || p3.alt[locale]}
              </p>
            </div>
          </div>
        )}

        {/* Jantar à Luz de Velas (6 cols) */}
        {p2 && (
          <div className="sm:col-span-1 md:col-span-6 flex flex-col justify-between space-y-2.5">
            <GalleryCard
              photo={p2}
              index={2}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p2)}
              ratio="aspect-[4/3] sm:aspect-[4/5] md:aspect-[5/4]"
              sizes="(min-width: 768px) 50vw, 100vw"
              tone="gold"
            />
            <div className="px-1">
              <span className="text-[10px] font-meta uppercase tracking-wider text-gold font-semibold">
                {locale === "en" ? "Candlelit Dining" : "Jantar & Ambiente"}
              </span>
              <p className="font-serif italic text-sm sm:text-base text-brown font-normal mt-0.5">
                {p2.caption?.[locale] || p2.alt[locale]}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ─── ACTO III: TRÍPTICO DE DETALHES & PARTILHA ─── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-sand-deep/50 pb-3">
          <h3 className="font-serif text-xl sm:text-2xl text-brown font-medium">
            {locale === "en" ? "Sharing & Complete Platters" : "Partilha & Menus Completos"}
          </h3>
          <span className="text-[11px] font-meta uppercase tracking-wider text-stone/80">
            {locale === "en" ? "Generous Servings" : "Doses Fartas & Cuidadas"}
          </span>
        </div>

        {/* Em mobile: Primeiro card amplo, seguido de par 2 colunas. No desktop: 3 colunas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Tábua Farta de Partilha (destaque) */}
          {p5 && (
            <div className="sm:col-span-2 lg:col-span-1 space-y-2">
              <GalleryCard
                photo={p5}
                index={5}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p5)}
                ratio="aspect-[16/10] sm:aspect-[4/3] lg:aspect-[4/5]"
                sizes="(min-width: 1024px) 360px, 100vw"
                tone="brass"
              />
              <p className="font-serif italic text-xs sm:text-sm text-stone px-1 line-clamp-2">
                {p5.caption?.[locale] || p5.alt[locale]}
              </p>
            </div>
          )}

          {/* Prato Executivo Completo */}
          {p4 && (
            <div className="space-y-2 col-span-1">
              <GalleryCard
                photo={p4}
                index={4}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p4)}
                ratio="aspect-[4/5] sm:aspect-[3/4]"
                sizes="(min-width: 1024px) 360px, 50vw"
                tone="terracotta"
              />
              <p className="font-serif italic text-xs sm:text-sm text-stone px-1 line-clamp-2">
                {p4.caption?.[locale] || p4.alt[locale]}
              </p>
            </div>
          )}

          {/* Take-away Gourmet */}
          {p6 && (
            <div className="space-y-2 col-span-1">
              <GalleryCard
                photo={p6}
                index={6}
                total={photos.length}
                locale={locale}
                onClick={() => onSelectPhoto(p6)}
                ratio="aspect-[4/5] sm:aspect-[3/4]"
                sizes="(min-width: 1024px) 360px, 50vw"
                tone="gold"
              />
              <p className="font-serif italic text-xs sm:text-sm text-stone px-1 line-clamp-2">
                {p6.caption?.[locale] || p6.alt[locale]}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════════
   3. LAYOUT BAR: Iluminação de Ambiente, Cocktails, Petiscos & Esplanada
   ═════════════════════════════════════════════════════════════════════════════════ */
function BarGalleryLayout({
  photos,
  locale,
  onSelectPhoto,
}: {
  photos: Picture[];
  locale: Locale;
  onSelectPhoto: (photo: Picture) => void;
}) {
  const p0 = photos[0]; // Esplanada do Bar (piscina-4.jpg)
  const p1 = photos[1]; // Petisco crocante em cestos dourados (WhatsApp 21.05.43)
  const p2 = photos[2]; // Snack gourmet à luz de velas (prato-4.png)
  const p3 = photos[3]; // Ambiente noturno (piscina-3.jpg)
  const p4 = photos[4]; // Lounge exterior com chapéus de palha (piscina-5.jpeg)

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* ─── ACTO I: COMPOSIÇÃO DE AMBIENTE — A ESPLANADA DO BAR ─── */}
      <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-12 md:gap-8 md:items-center">
        {/* Esplanada Coberta & Balcão de Bar (7 cols no desktop, destaque no mobile) */}
        {p0 && (
          <div className="md:col-span-7">
            <GalleryCard
              photo={p0}
              index={0}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p0)}
              ratio="aspect-[16/10] sm:aspect-[16/11]"
              sizes="(min-width: 1024px) 640px, 100vw"
              tone="gold"
              priority
            />
            <p className="mt-2.5 font-serif italic text-sm sm:text-base text-brown font-normal px-1">
              {p0.caption?.[locale] || p0.alt[locale]}
            </p>
          </div>
        )}

        {/* Detalhe de Petiscos + Nota de Convívio (5 cols) */}
        <div className="md:col-span-5 space-y-5">
          {p1 && (
            <GalleryCard
              photo={p1}
              index={1}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p1)}
              ratio="aspect-[4/3]"
              sizes="(min-width: 1024px) 440px, 100vw"
              tone="brass"
            />
          )}

          {/* Cartão de convívio com notas de cocktails & música */}
          <div className="rounded-xs border border-sand-deep/70 bg-gradient-to-br from-paper via-sand/20 to-paper p-5 sm:p-6 shadow-2xs space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.25em] font-meta text-sunset font-semibold">
              {locale === "en" ? "Lounge & Terrace" : "Esplanada & Convívio"}
            </span>
            <p className="font-serif italic text-lg sm:text-xl text-amber-soft font-normal leading-snug">
              {locale === "en"
                ? "“Refreshing drinks, ambient music, and crispy bites served under the gentle evening breeze.”"
                : "“Cocktails gelados, petiscos estaladiços e música suave na esplanada aberta para o pôr do sol.”"}
            </p>
            <p className="text-xs sm:text-sm text-stone font-sans leading-relaxed">
              {locale === "en"
                ? "The bar is the social heart of Villa Val Rosa: open-air tables, ambient lighting, and poolside relaxation."
                : "O bar é o ponto de encontro do resort: mesas ao ar livre com vista para a piscina, iluminação acolhedora e momentos descontraídos."}
            </p>
          </div>
        </div>
      </div>

      {/* ─── ACTO II: MOSAICO DE LUZ, SABOR & NOITE ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-8 items-center">
        {/* Luz de Velas & Snack */}
        {p2 && (
          <div className="space-y-2">
            <GalleryCard
              photo={p2}
              index={2}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p2)}
              ratio="aspect-[4/3] sm:aspect-[16/11]"
              sizes="(min-width: 640px) 50vw, 100vw"
              tone="gold"
            />
            <p className="font-serif italic text-xs sm:text-sm text-stone px-1">
              {p2.caption?.[locale] || p2.alt[locale]}
            </p>
          </div>
        )}

        {/* Piscina Iluminada à Noite */}
        {p3 && (
          <div className="space-y-2">
            <GalleryCard
              photo={p3}
              index={3}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p3)}
              ratio="aspect-[4/3] sm:aspect-[16/11]"
              sizes="(min-width: 640px) 50vw, 100vw"
              tone="brass"
            />
            <p className="font-serif italic text-xs sm:text-sm text-stone px-1">
              {p3.caption?.[locale] || p3.alt[locale]}
            </p>
          </div>
        )}
      </div>

      {/* ─── ACTO III: LOUNGE EXTERIOR COM ESPAÇO PANORÂMICO ─── */}
      {p4 && (
        <div className="relative group space-y-2">
          <GalleryCard
            photo={p4}
            index={4}
            total={photos.length}
            locale={locale}
            onClick={() => onSelectPhoto(p4)}
            ratio="aspect-[16/10] sm:aspect-[21/10] lg:aspect-[2.4/1]"
            sizes="(min-width: 1280px) 1152px, 100vw"
            tone="palm"
          />
          <p className="font-serif italic text-xs sm:text-sm text-stone px-1">
            {p4.caption?.[locale] || p4.alt[locale]}
          </p>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════════
   4. LAYOUT QUARTOS: Intimidade, Conforto, Iluminação Ambiente & Descanso
   ═════════════════════════════════════════════════════════════════════════════════ */
function RoomsGalleryLayout({
  photos,
  locale,
  onSelectPhoto,
}: {
  photos: Picture[];
  locale: Locale;
  onSelectPhoto: (photo: Picture) => void;
}) {
  const p0 = photos[0];
  const p1 = photos[1];

  return (
    <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-12 md:gap-8 md:items-stretch">
      {/* Em mobile: par equilibrado de 2 colunas para as fotos. No desktop: colunas 5 e 4 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:contents gap-4 sm:gap-6">
        {/* Quarto 1: Suíte Privativa (5 cols desktop) */}
        {p0 && (
          <div className="md:col-span-5 flex flex-col justify-between space-y-2.5">
            <GalleryCard
              photo={p0}
              index={0}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p0)}
              ratio="aspect-[3/4] sm:aspect-[4/5] md:aspect-[3/4]"
              sizes="(min-width: 768px) 42vw, 100vw"
              tone="palm"
              priority
            />
            <div className="px-1">
              <span className="text-[10px] font-meta uppercase tracking-wider text-palm font-semibold">
                {locale === "en" ? "Suite View 01" : "Suíte Privativa 01"}
              </span>
              <p className="font-serif italic text-sm sm:text-base text-brown font-normal mt-0.5">
                {p0.caption?.[locale] || p0.alt[locale]}
              </p>
            </div>
          </div>
        )}

        {/* Quarto 2: Detalhe de Ambiente (4 cols desktop) */}
        {p1 && (
          <div className="md:col-span-4 flex flex-col justify-between space-y-2.5">
            <GalleryCard
              photo={p1}
              index={1}
              total={photos.length}
              locale={locale}
              onClick={() => onSelectPhoto(p1)}
              ratio="aspect-[3/4] sm:aspect-[4/5] md:aspect-[3/4]"
              sizes="(min-width: 768px) 35vw, 100vw"
              tone="gold"
            />
            <div className="px-1">
              <span className="text-[10px] font-meta uppercase tracking-wider text-gold font-semibold">
                {locale === "en" ? "Suite View 02" : "Suíte Privativa 02"}
              </span>
              <p className="font-serif italic text-sm sm:text-base text-brown font-normal mt-0.5">
                {p1.caption?.[locale] || p1.alt[locale]}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Cartão de Conforto & Especificações (3 cols desktop) */}
      <div className="md:col-span-3 flex flex-col justify-between rounded-xs border border-sand-deep/70 bg-gradient-to-b from-paper via-sand/20 to-paper p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="space-y-3">
          <SunsetEmblem size="sm" className="text-brass opacity-85" />
          <h4 className="font-serif text-xl sm:text-2xl text-brown font-medium leading-snug">
            {locale === "en" ? "Restful Sanctuary" : "Refúgio de Serenidade"}
          </h4>
          <EditorialFlourish align="left" tone="brass" className="opacity-70" />
          <p className="text-xs sm:text-sm text-stone font-sans leading-relaxed">
            {locale === "en"
              ? "Quiet, air-conditioned rooms designed exclusively for restful stays and privacy."
              : "Apenas dois quartos no resort, garantindo máxima exclusividade, silêncio e repouso."}
          </p>
        </div>

        <ul className="space-y-2.5 border-t border-sand-deep/60 pt-4 text-xs font-meta text-brown">
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <span>{locale === "en" ? "Queen-size Bed" : "Cama de Casal"}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <span>{locale === "en" ? "Silent Air Conditioning" : "Ar Condicionado Silencioso"}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <span>{locale === "en" ? "Ambient Mood Lighting" : "Iluminação de Ambiente"}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            <span>{locale === "en" ? "2h, Overnight or 24h" : "Estadias 2h, Noite ou 24h"}</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════════
   5. LAYOUT PADRÃO EDITORIAL (FALLBACK / GENERAL)
   ═════════════════════════════════════════════════════════════════════════════════ */
function DefaultGalleryLayout({
  photos,
  locale,
  onSelectPhoto,
}: {
  photos: Picture[];
  locale: Locale;
  onSelectPhoto: (photo: Picture) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
      {photos.map((photo, idx) => (
        <GalleryCard
          key={photo.src}
          photo={photo}
          index={idx}
          total={photos.length}
          locale={locale}
          onClick={() => onSelectPhoto(photo)}
          ratio={idx % 3 === 0 ? "aspect-[4/3]" : "aspect-[3/4]"}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          tone={idx % 2 === 0 ? "brass" : "palm"}
          showCaption
        />
      ))}
    </div>
  );
}
