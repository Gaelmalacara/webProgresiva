import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Image from "next/image"

import { team } from "./team"

export default function TeamPreview() {
  return (
    <section
      aria-labelledby="landing-team-title"
      className="landing-chapter grid items-center border-b border-store-line bg-store-bg text-store-text lg:min-h-[calc(100svh-4rem)]"
    >
      <div className="landing-chapter-content mx-auto grid w-full max-w-[1440px] gap-8 px-5 py-12 sm:px-8 md:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center lg:gap-12 lg:py-16">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-store-accent">
            Equipo Obsidiana Interactive
          </p>
          <h2 id="landing-team-title" className="text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">
            Nosotros
          </h2>
          <p className="mt-4 max-w-sm text-base leading-7 text-store-muted">
            Conoce al equipo detrás de Bolillo vs Zombis.
          </p>
          <LocalizedClientLink
            href="/nosotros"
            className="mt-5 inline-flex min-h-11 items-center gap-3 border border-store-field-line px-4 py-2 text-sm font-bold text-store-accent hover:bg-store-hover"
          >
            Conoce al equipo <span aria-hidden="true">→</span>
          </LocalizedClientLink>
        </div>

        <ul className="grid min-w-0 grid-cols-1 gap-4 min-[360px]:grid-cols-2 sm:gap-6">
          {team.map((member) => (
            <li key={member.name} className="min-w-0 border border-store-line bg-store-surface">
              <div className="grid place-items-center bg-[radial-gradient(ellipse_at_center,var(--store-art-glow),rgb(var(--store-surface))_75%)] p-4 sm:p-6">
                <div className="relative h-20 w-20 overflow-hidden rounded-full sm:h-28 sm:w-28">
                  <Image
                    src={member.photo}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 112px, 80px"
                    className="object-cover object-[center_40%]"
                  />
                </div>
              </div>
              <div className="border-t border-store-line px-3 py-3 sm:px-5">
                <h3 className="text-sm font-bold sm:text-base">{member.name}</h3>
                <p className="mt-1 text-sm text-store-muted">{member.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
