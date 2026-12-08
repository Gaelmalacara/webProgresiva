export const FREE_CHARACTERS = [
  { code: "jp", name: "JP" },
  { code: "bolilloman", name: "Bolilloman" },
  { code: "burritoman", name: "Burritoman" },
  { code: "mariachi", name: "JP Mariachi" },
  { code: "frijolito", name: "Frijolito" },
] as const

export const DEFAULT_CHARACTER_CODE = FREE_CHARACTERS[0].code
export const freeCharacterCodes = new Set<string>(FREE_CHARACTERS.map(({ code }) => code))
