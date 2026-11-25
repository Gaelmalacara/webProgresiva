import { Metadata } from "next"

import FeaturedProducts from "@modules/home/components/featured-products"
import ArtPreview from "@modules/home/components/arte-gallery/art-preview"
import Hero from "@modules/home/components/hero"
import { listCollections } from "@lib/data/collections"
import { getRegion } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"

export const metadata: Metadata = {
  title: "Bolillo vs Zombie",
  description: "El apocalipsis más mexicano. Descubre el arte de Bolillo vs Zombie y regístrate para el acceso anticipado.",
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
      {collections.length > 0 && (
        <ul className="flex flex-col">
          <FeaturedProducts collections={collections} region={region} />
        </ul>
      )}
    </div>
  )
}
