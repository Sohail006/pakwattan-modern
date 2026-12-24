'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Award, Calendar, Clock, Trophy, Users, X } from 'lucide-react'
import {
  TALENT_HUNT_PAST_SEASONS,
  TALENT_HUNT_SEASON3_STREAM1_POSTERS,
} from '@/lib/talent-hunt-season3-data'

const FACTS = [
  { icon: Calendar, label: 'Date', value: '15 January 2027' },
  { icon: Users, label: 'Open for', value: 'Matric, Inter & BS' },
  { icon: Trophy, label: 'Winner', value: 'Rs 5,000' },
  { icon: Clock, label: 'Day ends', value: '2:00 PM' },
] as const

export default function TalentHuntSeason3Hub() {
  const [activePoster, setActivePoster] = useState<(typeof TALENT_HUNT_SEASON3_STREAM1_POSTERS)[number] | null>(null)

  useEffect(() => {
    if (!activePoster) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActivePoster(null)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [activePoster])

  return (
    <>
      <section className="bg-[#f7f3ea] py-10 sm:py-14">
        <div className="container-custom">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Current event posters</p>
            <h2 className="mt-2 font-josefin text-3xl font-bold text-emerald-950 sm:text-4xl">
              Bazm-e-Sukhan posters
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-900/80 sm:text-base">
              Review the event poster and the rules poster. Tap either image to open it full size.
            </p>
          </div>

          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FACTS.map((fact) => {
              const Icon = fact.icon
              return (
                <div key={fact.label} className="rounded-2xl border border-emerald-100 bg-white px-4 py-4 shadow-sm">
                  <Icon className="h-5 w-5 text-emerald-700" aria-hidden />
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">{fact.label}</p>
                  <p className="mt-1 text-sm font-bold text-emerald-950">{fact.value}</p>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {TALENT_HUNT_SEASON3_STREAM1_POSTERS.map((poster) => (
              <button
                key={poster.src}
                type="button"
                onClick={() => setActivePoster(poster)}
                className="scroll-mt-32 overflow-hidden rounded-3xl bg-white text-left shadow-lg ring-1 ring-emerald-100 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <div className="flex items-center justify-between gap-3 border-b border-emerald-50 px-5 py-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Season 3 · Stream 1</p>
                    <h3 className="text-lg font-bold text-emerald-950">{poster.title}</h3>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    View full size
                  </span>
                </div>
                <Image
                  src={poster.src}
                  alt={poster.alt}
                  width={poster.width}
                  height={poster.height}
                  className="h-auto w-full"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </button>
            ))}
          </div>

          <div className="mt-8 rounded-3xl bg-emerald-950 px-5 py-6 text-white sm:px-8 sm:py-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                  <Award className="h-4 w-4" aria-hidden /> All participants receive a certificate
                </p>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
                  Round 1 is memorized poetry of Ahmed Faraz, Faiz Ahmed Faiz, or Tehzeeb Hafi. Round 2 is original written poetry. Reading from paper is not allowed.
                </p>
              </div>
              <Link
                href="/talent-hunt/season-3#register"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 font-bold text-emerald-950 hover:bg-amber-300"
              >
                Register now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-10 sm:py-14">
        <div className="container-custom">
          <h3 className="mb-4 text-lg font-bold text-gray-800">Past Seasons</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TALENT_HUNT_PAST_SEASONS.map((season) => (
              <div
                key={season.href}
                className="rounded-xl border border-gray-200 bg-gray-50/80 p-5 opacity-90 transition-opacity hover:opacity-100"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="font-bold text-gray-800">{season.season}</h4>
                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Past event
                  </span>
                </div>
                <p className="mb-1 text-sm text-gray-500">{season.year}</p>
                <p className="mb-4 text-sm text-gray-600">{season.summary}</p>
                <Link href={season.href} className="text-sm font-semibold text-primary-700 hover:text-primary-800">
                  View archive →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {activePoster &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={activePoster.title}
            onClick={() => setActivePoster(null)}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900"
              aria-label="Close poster preview"
              onClick={() => setActivePoster(null)}
            >
              <X className="h-5 w-5" />
            </button>
            <Image
              src={activePoster.src}
              alt={activePoster.alt}
              width={activePoster.width}
              height={activePoster.height}
              className="max-h-[90vh] w-auto max-w-full rounded-xl"
              onClick={(event) => event.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </>
  )
}
