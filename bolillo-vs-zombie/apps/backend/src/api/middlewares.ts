import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
} from "@medusajs/framework/http"

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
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
