import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { GAME_MODULE } from "../modules/game"
import type GameModuleService from "../modules/game/service"

type PlayerInput = { customer_id: string }
type RunInput = PlayerInput & {
  run_id: string
  character_code: string
  zombies_killed: number
  duration_seconds: number
}
type EquipInput = PlayerInput & { character_code: string }

const recordRunStep = createStep(
  "record-run",
  async (input: RunInput, { container }) => {
    const game: GameModuleService = container.resolve(GAME_MODULE)
    const result = await game.recordPlayerRun(input)
    const character = await game.retrieveGameCharacter(result.run.character_id)
    return new StepResponse({
      created: result.created,
      run: {
        run_id: result.run.run_id,
        character_code: character.code,
        zombies_killed: result.run.zombies_killed,
        duration_seconds: result.run.duration_seconds,
      },
    })
  }
)

const profileStep = createStep(
  "profile",
  async (input: PlayerInput, { container }) => {
    const game: GameModuleService = container.resolve(GAME_MODULE)
    return new StepResponse(await game.getPlayerGameProfile(input.customer_id))
  }
)

const catalogStep = createStep(
  "catalog",
  async (input: PlayerInput, { container }) => {
    const game: GameModuleService = container.resolve(GAME_MODULE)
    return new StepResponse(
      await game.getPlayerCharacterCatalog(input.customer_id)
    )
  }
)

const equipStep = createStep(
  "equip",
  async (input: EquipInput, { container }) => {
    const game: GameModuleService = container.resolve(GAME_MODULE)
    return new StepResponse(
      await game.equipPlayerCharacter(input.customer_id, input.character_code)
    )
  }
)

export const recordGameRunWorkflow = createWorkflow(
  "record-game-run",
  function (input: RunInput) {
    return new WorkflowResponse(recordRunStep(input))
  }
)
export const gameProfileWorkflow = createWorkflow(
  "game-profile",
  function (input: PlayerInput) {
    return new WorkflowResponse(profileStep(input))
  }
)
export const gameCharactersWorkflow = createWorkflow(
  "game-characters",
  function (input: PlayerInput) {
    return new WorkflowResponse(catalogStep(input))
  }
)
export const equipGameCharacterWorkflow = createWorkflow(
  "equip-game-character",
  function (input: EquipInput) {
    return new WorkflowResponse(equipStep(input))
  }
)
