import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Image from "next/image"
import { artPieces } from "./art-pieces"

const scenery = artPieces
  .filter((piece) => piece.category === "Escenarios")
  .slice(-2)

export default function ArtPreview() {
  return (
    <section
      aria-labelledby="landing-art-title"
      className="landing-chapter grid items-center border-y border-store-line bg-store-panel lg:min-h-[calc(100svh-4rem)]"
    >
      <div className="landing-chapter-content mx-auto grid w-full max-w-[1440px] gap-8 px-5 py-12 sm:px-8 md:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center lg:gap-12 lg:py-16">
        <div>
          <h2 id="landing-art-title" className="text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">
            Arte del <span className="text-store-accent">juego</span>
          </h2>
          <p className="mt-4 max-w-sm text-base leading-7 text-store-muted">
            Tienditas, fachadas y luces de noche. Conoce el pueblo en pixel art.
          </p>
          <LocalizedClientLink
            href="/arte"
            className="mt-5 inline-flex min-h-11 items-center gap-3 border border-store-field-line px-4 py-2 text-sm font-bold text-store-accent hover:bg-store-hover"
          >
            Ver galería <span aria-hidden="true">→</span>
          </LocalizedClientLink>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6">
          {scenery.map((piece) => (
            <figure key={piece.image} className="min-w-0 border border-store-line bg-store-surface">
              <div className="grid aspect-square place-items-center bg-[radial-gradient(ellipse_at_center,var(--store-art-glow),rgb(var(--store-surface))_75%)] p-3 sm:p-6">
                <Image
                  src={piece.image}
                  alt={piece.imageAlt}
                  width={piece.width}
                  height={piece.height}
                  unoptimized
                  className="h-full w-full object-contain [image-rendering:pixelated]"
                />
              </div>
              <figcaption className="border-t border-store-line px-3 py-3 text-sm font-bold sm:px-5 sm:text-base">
                {piece.title}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
