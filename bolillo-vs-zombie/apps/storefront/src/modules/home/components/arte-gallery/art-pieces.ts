export type ArtCategory = "Personajes" | "Escenarios" | "Objetos"

type ArtPiece = {
  title: string
  description: string
  category: ArtCategory
  image: string
  imageAlt: string
  width: number
  height: number
}

export const artPieces: ArtPiece[] = [
  {
    title: "Bolillo de combate",
    description:
      "Un alimento de todos los días que, cuando se pone duro, se gradúa de pan a arma letal.",
    category: "Objetos",
    image: "/images/armaDelpersonajeBolilosprites.png",
    width: 85,
    height: 80,
    imageAlt: "Sprites de bolillos que usa el personaje",
  },
  {
    title: "Noche en el pueblo",
    description:
      "Estas casas de noche muestran la belleza del pueblo mexicano: luces cálidas, calles tranquilas y ese vecino que todavía sigue despierto.",
    category: "Escenarios",
    image: "/images/arteNocturno.png",
    width: 169,
    height: 161,
    imageAlt: "Sprites de escenarios nocturnos del pueblo",
  },
  {
    title: "Casas con historia",
    description:
      "Tienditas, fachadas coloridas y detalles familiares dan vida a un pueblo donde hasta el apocalipsis tiene que pedir permiso para estacionarse.",
    category: "Escenarios",
    image: "/images/casasMexicanas.png",
    width: 166,
    height: 160,
    imageAlt: "Sprites de casas y tiendas mexicanas",
  },
  {
    title: "Refresco energético",
    description:
      "Un empujón de azúcar para correr más rápido y pegar con más ánimo. El boost dura poco y la vida real no trae barra de salud: ¡ojo con el azúcar!",
    category: "Objetos",
    image: "/images/refrescoSprites.png",
    width: 145,
    height: 160,
    imageAlt: "Sprites de botellas de refresco",
  },
]
