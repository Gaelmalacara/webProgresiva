
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function Footer() {
  return (
    <footer className="border-t border-store-line bg-store-surface text-store-muted">
      <div className="content-container py-10 md:py-14">

        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">

          {/* Identidad */}
          <div>
            <LocalizedClientLink
              href="/"
              className="text-xl font-bold tracking-widest text-store-text hover:text-store-accent transition-colors"
            >
              BOLILLO VS ZOMBIS
            </LocalizedClientLink>

            <p className="mt-4 max-w-xs text-sm leading-6">
              La civilización cayó. Los recursos escasean.
              Tu historia apenas comienza.
            </p>
          </div>

          {/* Navegación */}
          <div>
            
          </div>

          {/* Mensaje */}
          
        {/* Sobre nosotros */}
        <div>
          <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-store-accent">
            Sobre nosotros
          </h3>

          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-store-subtle">
            Desarrollado por Obsidiana Interactive
          </p>
        </div>

        </div>

      </div>
    </footer>
  )
}
