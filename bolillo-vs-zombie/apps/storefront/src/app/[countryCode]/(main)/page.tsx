import { Metadata } from "next"

import FeaturedProducts from "@modules/home/components/featured-products"
import ArtPreview from "@modules/home/components/arte-gallery/art-preview"
import TeamPreview from "@modules/home/components/team-preview"
import Hero from "@modules/home/components/hero"
import { listCollections } from "@lib/data/collections"
import { getRegion } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const metadata: Metadata = {
  title: "Bolillo vs Zombis",
  description: "El apocalipsis más mexicano. Descubre el arte de Bolillo vs Zombis y regístrate para el acceso anticipado.",
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const [params, customer] = await Promise.all([
    props.params,
    retrieveCustomer(),
  ])

  const { countryCode } = params

  const region = await getRegion(countryCode)

  const { collections } = await listCollections({
    fields: "id, handle, title",
  })

  if (!collections || !region) {
    return null
  }

  return (
    <div lang="es">
      <Hero isAuthenticated={Boolean(customer)} />
      <ArtPreview />
      <TeamPreview />
      <section
        aria-labelledby="landing-store-title"
        className="landing-chapter grid items-center border-b border-store-line bg-store-panel text-store-text lg:min-h-[calc(100svh-4rem)]"
      >
        <div className="landing-chapter-content mx-auto w-full max-w-[1440px] px-5 py-12 text-center sm:px-8 md:px-12 lg:py-16">
          <h2 id="landing-store-title" className="text-4xl font-black uppercase tracking-tight sm:text-5xl">
            <LocalizedClientLink href="/store" className="hover:text-store-accent">
              Tienda
            </LocalizedClientLink>
          </h2>
          <p className="mt-4 text-base text-store-muted">Skins gratis en la tienda de prueba.</p>
        </div>
      </section>
      {collections.length > 0 && (
        <ul className="flex flex-col">
          <FeaturedProducts collections={collections} region={region} />
        </ul>
      )}
    </div>
  )
}
