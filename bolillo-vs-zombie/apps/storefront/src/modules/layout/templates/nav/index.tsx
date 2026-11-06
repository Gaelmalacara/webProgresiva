import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SideMenu from "@modules/layout/components/side-menu"
import { retrieveCustomer } from "@lib/data/customer"

export default async function Nav() {
  const [locales, currentLocale, customer] = await Promise.all([
    listLocales(),
    getLocale(),
    retrieveCustomer(),
  ])

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative h-16 mx-auto border-b border-[#34372e] duration-200 bg-[#171a14] text-[#f2f1e9]">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle flex items-center justify-between w-full h-full text-small-regular">
          <div className="flex h-full min-w-0 flex-1 basis-0 items-center gap-3 sm:gap-5">
            <div className="h-full">
              <SideMenu locales={locales} currentLocale={currentLocale} />
            </div>
            <LocalizedClientLink
              href="/arte"
              className="text-sm text-ui-fg-subtle transition-colors duration-200 hover:text-[#a8b38a]"
              data-testid="nav-art-link"
            >
              Arte
            </LocalizedClientLink>
          </div>

          <div className="flex min-w-0 items-center justify-center">
            <LocalizedClientLink
              href="/"
              className="max-w-[34vw] truncate text-center text-[10px] font-bold tracking-tight transition-colors duration-200 hover:text-[#a8b38a] 2xsmall:text-xs sm:max-w-none sm:text-base"
              data-testid="nav-store-link"
              data-analytics-event="nav_home_click"
            >
              BOLILLO VS ZOMBIE
            </LocalizedClientLink>
          </div>

          <div className="flex min-w-0 flex-1 basis-0 justify-end">
            {customer ? (
              <LocalizedClientLink
                href="/account/profile"
                className="max-w-[25vw] truncate text-xs font-semibold text-[#b4bd8c] transition-colors duration-200 hover:text-[#f2f1e9] sm:max-w-56 sm:text-sm"
                data-testid="nav-profile-link"
              >
                {`${customer.first_name ?? ""} ${customer.last_name ?? ""}`.trim() ||
                  customer.email}
              </LocalizedClientLink>
            ) : (
              <LocalizedClientLink
                href="/account?view=register"
                className="inline-flex min-h-10 items-center border border-[#a8b38a] px-2 text-[10px] font-bold uppercase tracking-wide text-[#b4bd8c] transition-colors duration-200 hover:bg-[#a8b38a] hover:text-[#10120e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4bd8c] 2xsmall:px-3 sm:px-4 sm:text-xs sm:tracking-wider"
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
