import EarlyAccessButton from "../early-access-button"

const Hero = ({ isAuthenticated }: { isAuthenticated: boolean }) => {
  return (
    <section className="overflow-hidden bg-[#0c0e0b] text-[#f2f1e9]">
      {/* Barra superior */}
      <div className="border-b border-[#34382c]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-12">
          <p className="text-xs font-bold uppercase tracking-wider text-[#b4bd8c] sm:text-sm sm:tracking-widest">
            BOLILLO <span className="text-[#f2f1e9]">VS</span> ZOMBIE
          </p>

          <span className="text-right text-[9px] font-semibold uppercase tracking-[0.12em] text-[#777a70] sm:text-xs sm:tracking-[0.2em]">
            Survival · Pixel Art
          </span>
        </div>
      </div>

      {/* Hero principal */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-12 md:px-12 md:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">

        {/* Contenido */}
        <div className="flex flex-col items-start">
          <div className="mb-6 inline-flex max-w-full items-center gap-2 border border-[#444a35] bg-[#171b13] px-2.5 py-2 sm:px-3">
            <span className="h-2 w-2 shrink-0 animate-pulse bg-[#b4bd8c]" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#b4bd8c] sm:text-xs sm:tracking-widest">
              Día 14 · La infección continúa
            </span>
          </div>

          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8d9572] sm:text-xs sm:tracking-[0.3em]">
            El apocalipsis más mexicano
          </p>

          <h1 className="mb-6 max-w-2xl text-4xl font-black uppercase leading-[0.95] tracking-tight 2xsmall:text-5xl sm:text-6xl lg:text-7xl">
            BOLILLO
            <br />
            <span className="text-[#b4bd8c]">VS ZOMBIE</span>
          </h1>

          <p className="mb-7 max-w-lg text-sm leading-6 text-[#b5b6ac] sm:mb-8 sm:text-lg sm:leading-7">
            Sobrevive al apocalipsis a tu manera. Explora una ciudad
            infestada, consigue recursos y prepárate para lo que acecha
            cuando cae la noche. Porque hasta los zombies le temen
            al barrio.
          </p>

          {/* Botón principal */}
          <EarlyAccessButton isAuthenticated={isAuthenticated} />

          {/* Características */}
          <div className="mt-8 grid w-full max-w-lg grid-cols-1 gap-4 border-y border-[#34382c] py-5 sm:mt-10 sm:grid-cols-3 sm:gap-0">
            <div className="flex items-start gap-3 sm:block sm:pr-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">☀</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f2f1e9]">
                  Día y noche
                </p>
                <p className="mt-1 text-xs leading-5 text-[#85877d]">
                  Sobrevive al cambio
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:block sm:border-x sm:border-[#34382c] sm:px-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">▦</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f2f1e9]">
                  Pixel art
                </p>
                <p className="mt-1 text-xs leading-5 text-[#85877d]">
                  Tercera persona
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:block sm:pl-3">
              <span className="shrink-0 text-lg sm:mb-2 sm:block">☠</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f2f1e9]">
                  Humor mexicano
                </p>
                <p className="mt-1 text-xs leading-5 text-[#85877d]">
                  Terror con barrio
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Imagen principal */}
        <div className="relative">
          <div className="absolute -inset-3 border border-[#34382c]" />

          <div className="relative overflow-hidden border border-[#515743] bg-[#171b13]">
            <img
              src="/images/videojuegoPortada.jpeg"
              alt="Portada de Bolillo vs Zombie: un sobreviviente enfrenta zombies en un pueblo mexicano"
              className="aspect-[3/2] w-full object-cover"
            />
          </div>

          {/* Indicador decorativo */}
          <div className="absolute -right-2 -top-2 border border-[#515743] bg-[#0c0e0b] px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#b4bd8c] sm:-right-4 sm:top-5">
            REC ● 00:14
          </div>
        </div>
      </div>

      
    </section>
  );
};

export default Hero;