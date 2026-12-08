import { z } from "@medusajs/framework/zod"

const characterCode = z.string().trim().min(1).max(100)

export const PostGameRun = z
  .object({
    run_id: z.uuid().transform((value) => value.toLowerCase()),
    zombies_killed: z.number().int().min(0).max(1_000_000),
    coins_collected: z.int32().min(0).optional(),
    duration_seconds: z.number().int().min(0).max(86_400),
    character_code: characterCode.optional(),
  })
  .strict()

export const PostEquipCharacter = z
  .object({
    character_code: characterCode,
  })
  .strict()

export type PostGameRunBody = z.infer<typeof PostGameRun>
export type PostEquipCharacterBody = z.infer<typeof PostEquipCharacter>
