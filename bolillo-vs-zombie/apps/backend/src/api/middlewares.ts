import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { PostEquipCharacter, PostGameRun } from "./store/game/validators"

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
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
