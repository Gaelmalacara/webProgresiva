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
    title: "JP, el protagonista",
    description:
      "La versión final del sprite de JP, el personaje que controlas al recorrer el pueblo y enfrentarte a los zombis.",
    category: "Personajes",
    image: "/images/jp-personaje.png",
    width: 301,
    height: 256,
    imageAlt: "Sprite del protagonista JP",
  },
  {
    title: "Zombi policía",
    description:
      "El uniforme policial permite reconocer de un vistazo a este enemigo entre los demás zombis del pueblo.",
    category: "Personajes",
    image: "/images/zombi-policia.png",
    width: 257,
    height: 256,
    imageAlt: "Sprite de un zombi con uniforme policial",
  },
  {
    title: "Mercados mexicanos",
    description:
      "Una hoja de sprites de fachadas comerciales que toma como referencia los mercados y locales de barrio para dar identidad a las calles del juego.",
    category: "Escenarios",
    image: "/images/mercados-mexicanos.png",
    width: 300,
    height: 256,
    imageAlt: "Hoja de sprites de mercados y locales mexicanos",
  },
  {
    title: "Objetos de la calle",
    description:
      "Elementos de mobiliario y decoración urbana que se pueden combinar al construir las calles del pueblo.",
    category: "Objetos",
    image: "/images/objetos-de-la-calle.png",
    width: 272,
    height: 256,
    imageAlt: "Hoja de sprites de objetos y mobiliario de calle",
  },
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
