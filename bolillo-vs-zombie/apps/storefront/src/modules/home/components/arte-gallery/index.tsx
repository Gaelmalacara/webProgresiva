"use client"

import { useState } from "react"

type ArtCategory = "Personajes" | "Escenarios" | "Objetos"
type ArtFilter = "Todo" | ArtCategory

type ArtPiece = {
  title: string
  description: string
  category: ArtCategory
  image: string
  imageAlt: string
}

const artPieces: ArtPiece[] = [
  {
    title: "Bolillo de combate",
    description:
      "Un alimento de todos los días que, cuando se pone duro, se gradúa de pan a arma letal.",
    category: "Objetos",
    image: "/images/armaDelpersonajeBolilosprites.png",
    imageAlt: "Sprites de bolillos que usa el personaje",
  },
  {
    title: "Noche en el pueblo",
    description:
      "Estas casas de noche muestran la belleza del pueblo mexicano: luces cálidas, calles tranquilas y ese vecino que todavía sigue despierto.",
    category: "Escenarios",
    image: "/images/arteNocturno.png",
    imageAlt: "Sprites de escenarios nocturnos del pueblo",
  },
  {
    title: "Casas con historia",
    description:
      "Tienditas, fachadas coloridas y detalles familiares dan vida a un pueblo donde hasta el apocalipsis tiene que pedir permiso para estacionarse.",
    category: "Escenarios",
    image: "/images/casasMexicanas.png",
    imageAlt: "Sprites de casas y tiendas mexicanas",
  },
  {
    title: "Refresco energético",
    description:
      "Un empujón de azúcar para correr más rápido y pegar con más ánimo. El boost dura poco y la vida real no trae barra de salud: ¡ojo con el azúcar!",
    category: "Objetos",
    image: "/images/refrescoSprites.png",
    imageAlt: "Sprites de botellas de refresco",
  },
]

const filters: ArtFilter[] = ["Todo", "Personajes", "Escenarios", "Objetos"]

export default function ArteGallery() {
  const [activeFilter, setActiveFilter] = useState<ArtFilter>("Todo")
  const visiblePieces =
    activeFilter === "Todo"
      ? artPieces
      : artPieces.filter((piece) => piece.category === activeFilter)

  return (
    <main className="min-h-screen bg-[#0c0e0b] px-4 py-10 text-[#f2f1e9] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex flex-col gap-5 border-b border-[#34382c] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#8d9572]">
              Archivo visual · Bolillo vs Zombie
            </p>
            <h1 className="text-4xl font-black uppercase tracking-tight sm:text-5xl">
              Arte del juego
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#b5b6ac] sm:text-base">
              Personajes, lugares y objetos que le dan vida a este apocalipsis
              cercano, deteriorado y muy mexicano.
            </p>
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8d9572]">
            {visiblePieces.length.toString().padStart(2, "0")} piezas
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
                className={`border px-4 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-[#a8b38a] bg-[#a8b38a] text-[#10120e]"
                    : "border-[#34382c] bg-[#12150f] text-[#b5b6ac] hover:border-[#8d9572] hover:text-[#f2f1e9]"
                }`}
              >
                {filter}
              </button>
            )
          })}
        </div>

        {visiblePieces.length > 0 ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visiblePieces.map((piece) => (
              <li
                key={piece.title}
                className="overflow-hidden border border-[#34382c] bg-[#141710] transition-colors hover:border-[#697154]"
              >
                <div className="flex aspect-[3/2] items-center justify-center border-b border-[#34382c] bg-[#1a1d16] p-5">
                  <img
                    src={piece.image}
                    alt={piece.imageAlt}
                    className="h-full w-full object-contain [image-rendering:pixelated]"
                  />
                </div>
                <div className="p-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-[#f2f1e9]">
                      {piece.title}
                    </h2>
                    <span className="shrink-0 border border-[#444a35] px-2 py-1 text-[10px] uppercase tracking-wide text-[#b4bd8c]">
                      {piece.category}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-[#b5b6ac]">
                    {piece.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="border border-dashed border-[#444a35] px-6 py-12 text-center">
            <p className="text-lg font-bold text-[#f2f1e9]">
              Personajes en desarrollo
            </p>
            <p className="mt-2 text-sm text-[#b5b6ac]">
              Pronto habrá más arte para compartir desde el refugio.
            </p>
          </div>
        )}
      </div>
    </main>
  )
}
