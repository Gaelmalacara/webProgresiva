import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { PostEquipCharacter, PostGameRun } from "./store/game/validators"
import { authorizeGameTests } from "../lib/game-test-access"

const gameTestAuth = [authenticate("user", ["session", "bearer"]), authorizeGameTests]

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      methods: ["GET"],
      matcher: "/admin/game-tests",
      middlewares: gameTestAuth,
    },
    {
      methods: ["GET", "POST"],
      matcher: "/admin/game-tests/*",
      middlewares: gameTestAuth,
    },
    {
      methods: ["POST"],
      matcher: "/admin/game-tests/:customer_id/unlock",
      middlewares: [validateAndTransformBody(PostEquipCharacter)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/game-tests/:customer_id/runs",
      middlewares: [validateAndTransformBody(PostGameRun)],
    },
    {
      methods: ["GET", "POST"],
      matcher: "/store/game/*",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      methods: ["POST"],
      matcher: "/store/game/runs",
      middlewares: [validateAndTransformBody(PostGameRun)],
    },
    {
      methods: ["POST"],
      matcher: "/store/game/characters/equip",
      middlewares: [validateAndTransformBody(PostEquipCharacter)],
    },
    {
      methods: ["POST"],
      matcher: "/store/game/characters/claim",
      middlewares: [validateAndTransformBody(PostEquipCharacter)],
    },
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      methods: ["GET"],
      matcher: "/admin/analytics",
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      methods: ["GET"],
      matcher: "/admin/early-access",
      middlewares: [authenticate("user", ["session", "bearer"])],
    },
    {
      methods: ["POST"],
      matcher: "/store/early-access",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
  ],
})
