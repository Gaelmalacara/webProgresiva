import type { Metadata } from "next"
import { getSkinShop } from "@lib/data/game"
import SkinCard from "@modules/store/components/skin-card"

export const metadata: Metadata = {
  title: "Tienda | Bolillo vs Zombis",
}

export default async function StorePage() {
  const { characters, signedIn } = await getSkinShop()

  return (
    <section aria-labelledby="skin-shop-title" className="min-h-[calc(100svh-4rem)] bg-store-bg text-store-text">
      <div className="mx-auto max-w-[1440px] px-4 py-9 sm:px-8 sm:py-14 lg:px-12">
        <header className="mb-7 border-b border-store-line pb-6 sm:mb-9">
          <h1 id="skin-shop-title" className="text-3xl font-black uppercase tracking-tight sm:text-5xl">
            Tienda de skins
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-store-muted sm:text-base">
            Compra de prueba por $0. Las skins que compres se agregan a tu cuenta del juego.
          </p>
        </header>
        {characters === null ? (
          <p role="status" className="border border-store-line bg-store-panel p-5">No pudimos cargar la tienda. Vuelve a intentarlo en unos minutos.</p>
        ) : characters.length === 0 ? (
          <p className="border border-store-line bg-store-panel p-5">Todavía no hay skins disponibles.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((character) => (
              <SkinCard key={character.code} character={character} signedIn={signedIn} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
