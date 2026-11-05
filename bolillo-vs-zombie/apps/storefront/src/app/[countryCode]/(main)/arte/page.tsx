import { Metadata } from "next"
import ArteGallery from "@modules/home/components/arte-gallery"

export const metadata: Metadata = {
  title: "Arte | Bolillo vs Zombie",
  description:
    "Personajes, escenarios y objetos del universo de Bolillo vs Zombie.",
}

export default function ArtePage() {
  return <ArteGallery />
}
