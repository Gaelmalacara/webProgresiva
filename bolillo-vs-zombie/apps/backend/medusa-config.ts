import { loadEnv, defineConfig } from "@medusajs/framework/utils";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const isProduction = process.env.NODE_ENV === "production";
const redisUrl = process.env.REDIS_URL;
const iconCandidates = [
  resolve(__dirname, "src/assets/icon.png"),
  resolve(__dirname, "../../src/assets/icon.png"),
  resolve(__dirname, "../storefront/src/app/icon.png"),
  resolve(__dirname, "../../../storefront/src/app/icon.png"),
];
const iconPath = iconCandidates.find((path) => existsSync(path));
const obsidianIcon = iconPath ? readFileSync(iconPath).toString("base64") : "";

if (isProduction && !redisUrl) {
  console.error("REDIS_URL is required when NODE_ENV=production.");
  process.exit(1);
}

const productionRedisModules = isProduction
  ? [
      {
        resolve: "@medusajs/medusa/event-bus-redis",
        options: { redisUrl },
      },
      {
        resolve: "@medusajs/medusa/workflow-engine-redis",
        options: { redis: { redisUrl } },
      },
      {
        resolve: "@medusajs/medusa/caching",
        options: {
          providers: [
            {
              resolve: "@medusajs/caching-redis",
              id: "caching-redis",
              is_default: true,
              options: { redisUrl, prefix: "bolillo:cache:" },
            },
          ],
        },
      },
      {
        resolve: "@medusajs/medusa/locking",
        options: {
          providers: [
            {
              resolve: "@medusajs/medusa/locking-redis",
              id: "locking-redis",
              is_default: true,
              options: { redisUrl, namespace: "bolillo:lock:" },
            },
          ],
        },
      },
    ]
  : [];

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    ...(isProduction ? { redisUrl, redisPrefix: "bolillo:" } : {}),
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  admin: {
    vite: () => ({
      plugins: [
        {
          name: "bolillo-admin-language-and-sidebar",
          transformIndexHtml(html) {
            const customization = `
              <script>
                document.cookie = "lng=es; Max-Age=31536000; Path=/; SameSite=Lax";
                window.localStorage.setItem("lng", "es");
              </script>
              <style>
                  #medusa div:has(> svg.rounded-\\[10px\\]) {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 44px;
                    height: 44px;
                  }
                  #medusa div:has(> svg.rounded-\\[10px\\]) > svg {
                    display: none !important;
                  }
                  #medusa div:has(> svg.rounded-\\[10px\\])::before {
                    content: "";
                    display: block;
                    width: 44px;
                    height: 44px;
                    background: url("data:image/png;base64,${obsidianIcon}") center / contain no-repeat;
                  }
                  #medusa aside nav.py-3 .gap-y-1 > div:not(:has(a[href$="/customers"])):not(:has(a[href$="/analytics"])):not(:has(a[href$="/early-access"])):not(:has(a[href$="/game-tests"])) {
                    display: none !important;
                  }
                  html:not([data-game-tests-access]) #medusa aside a[href$="/game-tests"] {
                    display: none !important;
                  }
                  #medusa aside > div > div > div > div:has(> div > div > a[href$="/settings"]) {
                    display: none !important;
                  }
                </style>
                <script>
                  (() => {
                    let gameTestsLink;
                    const updateGameTestsLink = () => {
                      const link = document.querySelector('#medusa aside a[href$="/game-tests"]');
                      if (link === gameTestsLink) return;
                      gameTestsLink = link;
                      delete document.documentElement.dataset.gameTestsAccess;
                      if (!link) return;
                      fetch("/admin/game-tests", {
                        credentials: "same-origin",
                        cache: "no-store",
                        signal: AbortSignal.timeout(12000),
                      }).then((response) => {
                        if (response.ok && link === gameTestsLink && link.isConnected) {
                          document.documentElement.dataset.gameTestsAccess = "allowed";
                        }
                      }).catch(() => {});
                    };

                    const updateLoginBranding = () => {
                      const heading = Array.from(document.querySelectorAll("h1")).find(
                        (element) => element.textContent?.trim() === "Bienvenido a Medusa"
                      );

                      if (!heading) {
                        return;
                      }

                      heading.textContent = "Bienvenido a Obsidian Interactive";
                      heading.style.textAlign = "center";
                      document.title = "Bienvenido a Obsidian Interactive - Obsidian Interactive";
                    };

                    const observer = new MutationObserver(() => {
                      updateLoginBranding();
                      updateGameTestsLink();
                    });
                    observer.observe(document.documentElement, {
                      childList: true,
                      subtree: true,
                      characterData: true,
                    });
                    updateLoginBranding();
                    updateGameTestsLink();
                  })();
                </script>
              `;

            return html.replace("</head>", `${customization}</head>`);
          },
        },
      ],
    }),
  },
  modules: [
    ...productionRedisModules,
    {
      resolve: "./src/modules/analytics",
    },
    {
      resolve: "./src/modules/game",
    },
  ],
});
