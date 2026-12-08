import type { Metadata } from "next"
import Image from "next/image"
import { team } from "@modules/home/components/team-preview/team"

export const metadata: Metadata = {
  title: "Nosotros | Obsidiana Interactive",
  description: "Conoce al equipo de Obsidiana Interactive detrás de Bolillo vs Zombis.",
}

export default function NosotrosPage() {
  return (
    <section
      lang="es"
      aria-labelledby="team-title"
      className="min-h-[100svh] bg-store-bg px-5 py-10 text-store-text sm:px-8 sm:py-14 lg:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-6 border-b border-store-line pb-5 sm:mb-8 sm:pb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-store-accent sm:mb-3 sm:tracking-[0.25em]">
            Equipo Obsidiana Interactive
          </p>
          <h1 id="team-title" className="text-3xl font-black uppercase tracking-tight 2xsmall:text-4xl sm:text-5xl">
            Nosotros
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-store-muted sm:text-base">
            Somos el equipo detrás de Bolillo vs Zombis.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-8">
          {team.map((member) => (
            <li
              key={member.name}
              className="overflow-hidden border border-store-line bg-store-surface transition-colors hover:border-store-field-line"
            >
              <figure>
                <div className="grid aspect-[4/3] max-h-[20rem] place-items-center border-b border-store-line bg-[radial-gradient(ellipse_at_center,var(--store-art-glow),rgb(var(--store-surface))_75%)] p-6 sm:p-8">
                  <div className="relative aspect-square w-full max-w-48 overflow-hidden rounded-full">
                    <Image
                      src={member.photo}
                      alt=""
                      fill
                      sizes="192px"
                      className="object-cover object-[center_40%]"
                    />
                  </div>
                </div>
                <figcaption className="p-4 sm:p-5">
                  <h2 className="text-base font-bold text-store-text sm:text-lg">
                    {member.name}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-store-accent">
                    {member.role}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-store-muted">
                    {member.description}
                  </p>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
