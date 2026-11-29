// -----------------------------------------------------------------------------
// @file: components/tools/card-art.tsx
// @purpose: The picture area of a tool card: a tool's artwork on its own flat
//           tone (light or dark, by theme), or an icon on that tone when there
//           is no artwork. Shared by the "All tools" page and the shortcut
//           cards on Home, so a tool looks the same wherever it is offered.
// -----------------------------------------------------------------------------

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

import type { CardArt as CardArtData } from "@/lib/tools/card-art";

export function CardArt({
  art,
  icon,
  className,
  sizes = "(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw",
  compact = false,
}: {
  /** The artwork and its tones; without `src` only the tone shows, behind `icon`. */
  art: CardArtData | null;
  /** Shown in the middle when there is no artwork. */
  icon?: ReactNode;
  className: string;
  sizes?: string;
  /** A small thumbnail (a list row rather than a card): tighter corners and less room around the picture. */
  compact?: boolean;
}) {
  const pad = compact ? "p-1" : "p-3";
  return (
    <span
      aria-hidden
      className={`relative block overflow-hidden bg-[var(--art)] dark:bg-[var(--art-dark)] ${
        compact ? "rounded-lg" : "rounded-[10px]"
      } ${className}`}
      style={
        {
          "--art": art?.background ?? "var(--av2-bg)",
          "--art-dark": art?.backgroundDark ?? "var(--av2-bg)",
        } as CSSProperties
      }
    >
      {art?.src ? (
        <>
          <Image
            src={art.src}
            alt=""
            fill
            sizes={sizes}
            className={`object-contain ${pad} ${art.srcDark ? "dark:hidden" : ""}`}
          />
          {/* Drawn for the dark tone; the picture above takes its place in the light theme. */}
          {art.srcDark ? (
            <Image
              src={art.srcDark}
              alt=""
              fill
              sizes={sizes}
              className={`hidden object-contain dark:block ${pad}`}
            />
          ) : null}
        </>
      ) : (
        <span className="absolute inset-0 grid place-items-center text-[#5B4A6B] dark:text-[#D8CFE6]">
          {icon}
        </span>
      )}
    </span>
  );
}
