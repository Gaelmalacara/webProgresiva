import Image from "next/image"
import EarlyAccessButton from "../early-access-button"

const Hero = ({ isAuthenticated }: { isAuthenticated: boolean }) => {
  return (
    <section aria-labelledby="landing-title" className="landing-chapter flex flex-col bg-store-bg text-store-text lg:min-h-[calc(100svh-4rem)]">
      {/* Barra superior */}
      <div className="border-b border-store-line">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-12">
          <p className="text-xs font-bold uppercase tracking-wider text-store-accent sm:text-sm sm:tracking-widest">
            BOLILLO <span className="text-store-text">VS</span> ZOMBIS
          </p>

          <span className="text-right text-xs font-semibold uppercase tracking-wider text-store-muted">
            Survival · Pixel Art
          </span>
        </div>
      </div>

      {/* Hero principal */}
      <div className="landing-chapter-content landing-hero-content mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-10 px-5 py-10 sm:px-8 sm:py-12 md:px-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:py-16">

        {/* Contenido */}
        <div className="flex flex-col items-start">
          <div className="mb-6 inline-flex max-w-full items-center gap-2 border border-store-line bg-store-surface px-2.5 py-2 sm:px-3">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-store-accent" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-store-accent sm:text-xs sm:tracking-widest">
              Día 14 · La infección continúa
            </span>
          </div>

          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-store-subtle sm:text-xs sm:tracking-[0.3em]">
            El apocalipsis más mexicano
          </p>

          <h1 id="landing-title" className="mb-5 max-w-full text-[clamp(2.5rem,9vw,4rem)] font-black uppercase leading-[0.95] tracking-tight lg:text-[clamp(3.5rem,6vw,6rem)]">
            BOLILLO
            <br />
            <span className="text-store-accent">VS ZOMBIS</span>
          </h1>

          <p className="mb-7 max-w-lg text-sm leading-6 text-store-muted sm:mb-8 sm:text-lg sm:leading-7">
            Explora una ciudad infestada, reúne recursos y prepárate para
            cuando caiga la noche. Hasta los zombis le temen al barrio.
          </p>

          {/* Botón principal */}
          <EarlyAccessButton isAuthenticated={isAuthenticated} />

          {/* Características */}
          <div className="mt-7 grid w-full max-w-lg grid-cols-3 gap-2 border-y border-store-line py-4 sm:gap-0">
            <div className="min-w-0 sm:pr-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">☀</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-store-text">
                  Día y noche
                </p>
                <p className="mt-1 text-xs leading-5 text-store-subtle">
                  Sobrevive al cambio
                </p>
              </div>
            </div>

            <div className="min-w-0 sm:border-x sm:border-store-line sm:px-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">▦</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-store-text">
                  Pixel art
                </p>
                <p className="mt-1 text-xs leading-5 text-store-subtle">
                  Tercera persona
                </p>
              </div>
            </div>

            <div className="min-w-0 sm:pl-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">☠</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-store-text">
                  Humor mexicano
                </p>
                <p className="mt-1 text-xs leading-5 text-store-subtle">
                  Terror con barrio
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Imagen principal */}
        <figure className="relative min-w-0">
          <div aria-hidden="true" className="pointer-events-none absolute -inset-2 border border-store-line" />

          <div className="relative overflow-hidden border border-store-field-line bg-store-surface">
            <Image
              src="/images/videojuegoPortada.jpeg"
              alt="Un sobreviviente enfrenta a los zombis en un pueblo mexicano"
              className="block h-auto w-full"
              width={1536}
              height={1024}
              sizes="(min-width: 1440px) 710px, (min-width: 1024px) 50vw, 100vw"
              priority
            />
          </div>

          {/* Indicador decorativo */}
          <div aria-hidden="true" className="absolute -right-2 -top-2 border border-store-field-line bg-store-bg px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-store-accent sm:top-5">
            REC ● 00:14
          </div>
        </figure>
      </div>

    </section>
  )
}

export default Hero
