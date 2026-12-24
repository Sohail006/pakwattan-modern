'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { Calendar, MapPin, Ticket, X } from 'lucide-react'
import Container from '@/components/ui/Container'
import { TALENT_HUNT_SEASON3_FLYER } from '@/lib/talent-hunt-season3-data'

export default function TalentHuntHero() {
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    if (!previewOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [previewOpen])

  return (
    <section className="relative isolate overflow-hidden bg-[#063d2c] text-white">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.22),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.18),transparent_40%)]"
        aria-hidden
      />
      <Container className="relative z-10 grid grid-cols-1 items-center gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(280px,420px)] lg:gap-12 lg:py-14">
        <div className="max-w-2xl">
          <p className="inline-flex items-center rounded-full border border-amber-300/40 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-200">
            Season 3 · Stream 1
          </p>
          <h1 className="mt-4 font-josefin text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Bazm-e-Sukhan
          </h1>
          <p className="mt-2 text-lg font-semibold text-amber-200 sm:text-xl">بزمِ سخن · Poetry Competition</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            Talent Hunt with Pak Wattan opens Stream 1 with a two-round poetry contest for Matric, Inter, and BS students.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-200">
                <Calendar className="h-4 w-4" aria-hidden /> Date
              </p>
              <p className="mt-1 text-sm font-semibold">15 January 2027</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-200">
                <MapPin className="h-4 w-4" aria-hidden /> Venue
              </p>
              <p className="mt-1 text-sm font-semibold">PWSCS Havelian</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-200">
                <Ticket className="h-4 w-4" aria-hidden /> Fee
              </p>
              <p className="mt-1 text-sm font-semibold">Rs 500</p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link
              href="/talent-hunt/season-3#register"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-amber-400 px-6 font-bold text-[#063d2c] transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Register for Stream 1
            </Link>
            <Link
              href="/talent-hunt/season-3"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-white/35 bg-white/10 px-6 font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Season 3 Details
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="group mx-auto w-full max-w-sm scroll-mt-32 overflow-hidden rounded-3xl bg-white/5 p-2 shadow-2xl ring-1 ring-amber-200/30 transition hover:ring-amber-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
          aria-label="Open full event poster"
        >
          <Image
            src={TALENT_HUNT_SEASON3_FLYER.src}
            alt={TALENT_HUNT_SEASON3_FLYER.alt}
            width={TALENT_HUNT_SEASON3_FLYER.width}
            height={TALENT_HUNT_SEASON3_FLYER.height}
            priority
            className="h-auto w-full rounded-2xl"
            sizes="(max-width: 1024px) 90vw, 420px"
          />
          <span className="mt-2 block pb-1 text-center text-xs font-semibold text-amber-100/90">
            Tap to view full poster
          </span>
        </button>
      </Container>

      {previewOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Event poster preview"
            onClick={() => setPreviewOpen(false)}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900"
              aria-label="Close poster preview"
              onClick={() => setPreviewOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <Image
              src={TALENT_HUNT_SEASON3_FLYER.src}
              alt={TALENT_HUNT_SEASON3_FLYER.alt}
              width={TALENT_HUNT_SEASON3_FLYER.width}
              height={TALENT_HUNT_SEASON3_FLYER.height}
              className="max-h-[90vh] w-auto max-w-full rounded-xl"
              onClick={(event) => event.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </section>
  )
}
