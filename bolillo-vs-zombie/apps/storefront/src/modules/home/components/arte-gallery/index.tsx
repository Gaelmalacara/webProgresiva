"use client"

import { useState } from "react"
import Image from "next/image"

import { artPieces, type ArtCategory } from "./art-pieces"

type ArtFilter = "Todo" | ArtCategory

const filters: ArtFilter[] = ["Todo", "Personajes", "Escenarios", "Objetos"]

export default function ArteGallery() {
  const [activeFilter, setActiveFilter] = useState<ArtFilter>("Todo")
  const visiblePieces =
    activeFilter === "Todo"
      ? artPieces
      : artPieces.filter((piece) => piece.category === activeFilter)

  return (
    <section lang="es" aria-labelledby="gallery-title" className="min-h-[100svh] bg-store-bg px-5 py-10 text-store-text sm:px-8 sm:py-14 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-6 flex flex-col gap-4 border-b border-store-line pb-5 sm:mb-8 sm:gap-5 sm:pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-store-subtle sm:mb-3 sm:text-xs sm:tracking-[0.25em]">
              Archivo visual · Bolillo vs Zombie
            </p>
            <h1 id="gallery-title" className="text-3xl font-black uppercase tracking-tight 2xsmall:text-4xl sm:text-5xl">
              Arte del juego
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-store-muted sm:text-base">
              Personajes, lugares y objetos que le dan vida a este apocalipsis
              cercano, deteriorado y muy mexicano.
            </p>
          </div>
          <p role="status" className="text-xs font-semibold uppercase tracking-wider text-store-accent">
            {visiblePieces.length} {visiblePieces.length === 1 ? "pieza" : "piezas"}
            {activeFilter !== "Todo" && ` · ${activeFilter}`}
          </p>
        </div>

        <div
          aria-label="Filtrar piezas de arte"
          className="mb-8 flex flex-wrap gap-2"
        >
          {filters.map((filter) => {
            const isActive = activeFilter === filter

            return (
              <button
                key={filter}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(filter)}
                className={`min-h-11 border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-store-accent sm:px-4 ${
                  isActive
                    ? "border-store-accent bg-store-accent text-store-on-accent"
                    : "border-store-line bg-store-panel text-store-muted hover:border-store-subtle hover:text-store-text"
                }`}
              >
                {filter}
              </button>
            )
          })}
        </div>

        {visiblePieces.length > 0 ? (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-8">
            {visiblePieces.map((piece) => (
              <li
                key={piece.title}
                className="overflow-hidden border border-store-line bg-store-surface transition-colors hover:border-store-field-line"
              >
                <div className="flex aspect-[4/3] max-h-[28rem] items-center justify-center border-b border-store-line bg-[radial-gradient(ellipse_at_center,var(--store-art-glow),rgb(var(--store-surface))_75%)] p-5 sm:p-8">
                  <Image
                    src={piece.image}
                    alt={piece.imageAlt}
                    width={piece.width}
                    height={piece.height}
                    unoptimized
                    className="h-full w-full object-contain [image-rendering:pixelated]"
                  />
                </div>
                <div className="p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="break-words text-base font-bold text-store-text sm:text-lg">
                      {piece.title}
                    </h2>
                    <span className="shrink-0 border border-store-line px-2 py-1 text-[10px] uppercase tracking-wide text-store-accent">
                      {piece.category}
                    </span>
                  </div>
                  <p className="break-words text-sm leading-6 text-store-muted">
                    {piece.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="border border-dashed border-store-line px-6 py-12 text-center">
            <p className="text-lg font-bold text-store-text">
              Personajes en desarrollo
            </p>
            <p className="mt-2 text-sm text-store-muted">
              Pronto habrá más arte para compartir desde el refugio.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
