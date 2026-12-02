import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SideMenu from "@modules/layout/components/side-menu"
import ThemeSelector from "@modules/layout/components/theme-selector"
import { retrieveCustomer } from "@lib/data/customer"

export default async function Nav() {
  const [locales, currentLocale, customer] = await Promise.all([
    listLocales(),
    getLocale(),
    retrieveCustomer(),
  ])

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative h-16 mx-auto border-b border-store-line duration-200 bg-store-surface text-store-text">
        <nav className="content-container txt-xsmall-plus flex h-full w-full items-center justify-between text-small-regular text-store-muted">
          <div className="flex h-full min-w-0 flex-1 basis-0 items-center gap-3 sm:gap-5">
            <div className="h-full">
              <SideMenu locales={locales} currentLocale={currentLocale} />
            </div>
            <LocalizedClientLink
              href="/arte"
              className="inline-flex min-h-11 items-center text-sm transition-colors duration-200 hover:text-store-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-store-accent"
              data-testid="nav-art-link"
            >
              Arte
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/nosotros"
              className="hidden min-h-11 items-center text-sm transition-colors duration-200 hover:text-store-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-store-accent sm:inline-flex"
              data-testid="nav-about-link"
            >
              Nosotros
            </LocalizedClientLink>
            <LocalizedClientLink
              href="/store"
              className="hidden min-h-11 items-center text-sm transition-colors duration-200 hover:text-store-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-store-accent md:inline-flex"
              data-testid="nav-shop-link"
            >
              Tienda
            </LocalizedClientLink>
          </div>

          <div className="flex min-w-0 items-center justify-center">
            <LocalizedClientLink
              href="/"
              className="max-w-[34vw] text-center text-[10px] font-bold leading-tight tracking-tight text-store-text transition-colors duration-200 hover:text-store-accent 2xsmall:text-xs sm:max-w-none sm:text-base"
              data-testid="nav-store-link"
              data-analytics-event="nav_home_click"
            >
              BOLILLO VS ZOMBIS
            </LocalizedClientLink>
          </div>

          <div className="flex min-w-0 flex-1 basis-0 items-center justify-end gap-4">
            <ThemeSelector className="hidden small:flex" />
            {customer ? (
              <LocalizedClientLink
                href="/account/profile"
                className="max-w-[25vw] truncate text-xs font-semibold text-store-accent transition-colors duration-200 hover:text-store-text sm:max-w-56 sm:text-sm"
                data-testid="nav-profile-link"
              >
                {`${customer.first_name ?? ""} ${customer.last_name ?? ""}`.trim() ||
                  customer.email}
              </LocalizedClientLink>
            ) : (
              <LocalizedClientLink
                href="/account?view=register"
                className="inline-flex min-h-10 items-center border border-store-accent px-2 text-[10px] font-bold uppercase tracking-wide text-store-accent transition-colors duration-200 hover:bg-store-accent hover:text-store-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-store-accent 2xsmall:px-3 sm:px-4 sm:text-xs sm:tracking-wider"
                data-testid="nav-register-link"
              >
                Regístrate
              </LocalizedClientLink>
            )}
          </div>
        </nav>
      </header>
    </div>
  )
}
