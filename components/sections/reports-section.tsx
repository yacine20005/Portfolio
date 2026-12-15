"use client"

import { useEffect, useRef, type CSSProperties } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight } from "lucide-react"
import { useLanguage } from "@/components/providers/language-context"
import type { Report } from "@/lib/types"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const PAGE_W = 1000
const PAGE_H = 1414
const ROLL = 10

// [report index, page index]: the three covers sit in the middle of the fan.
const DECK: Array<[number, number]> = [
  [1, 3], [3, 2], [2, 2], [0, 3], [0, 1], [1, 1], [3, 1], [2, 1], [0, 2], [1, 2], [3, 3], [2, 3],
]

const pageSrc = (slug: string, lang: string, page: number) => `/reports/${slug}/${lang}-${page}.webp`

// Deterministic jitter so server and client render the same "messy desk".
const jitter = (i: number, salt: number) => (((i * 7919 + salt * 104729) % 1000) / 1000) * 2 - 1

function Chars({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split(" ").map((word, wi, words) => (
        <span key={wi} className="inline-block whitespace-nowrap" aria-hidden="true">
          {Array.from(word).map((c, ci) => (
            <span key={ci} className={className}>
              {c}
            </span>
          ))}
          {wi < words.length - 1 && <span className={className}>&nbsp;</span>}
        </span>
      ))}
    </>
  )
}

function RollingValue({ value, seed }: { value: string; seed: number }) {
  return (
    <span className="rp-value" aria-label={value} role="img">
      {Array.from(value).map((c, ci) => {
        if (!/\d/.test(c)) {
          return (
            <span key={ci} aria-hidden="true">
              {c}
            </span>
          )
        }
        const stack = Array.from({ length: ROLL - 1 }, (_, k) => String((ci * 3 + k * 7 + seed * 5) % 10))
        return (
          <span key={ci} className="rp-roll" aria-hidden="true">
            <span className="rp-roll-inner">
              {[...stack, c].map((d, k) => (
                <span key={k}>{d}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

export function ReportsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const { dictionary, language } = useLanguage()
  const { reportsData } = dictionary
  const reports = reportsData.reports
  const otherLang = language === "fr" ? "en" : "fr"
  const fileFor = (r: Report, lang: string) => `/reports/${r.slug}/${lang === "fr" ? "rapport-fr" : "report-en"}.pdf`

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      section.dataset.rp = "live"
      const q = gsap.utils.selector(section)
      const sheets = q<HTMLElement>(".rp-sheet")
      const n = sheets.length
      const mid = (n - 1) / 2

      const fan = () => {
        const w = sheets[0]?.offsetWidth || 200
        const spread = Math.min(w * 0.62, (window.innerWidth - w * 1.5 - 40) / (n - 1))
        // Normalised so the arc keeps the same curvature whatever the deck size.
        const t = (i: number) => (i - mid) / mid
        return {
          x: (i: number) => (i - mid) * spread,
          y: (i: number) => t(i) ** 2 * w * 0.45,
          rotation: (i: number) => t(i) * 16,
        }
      }

      // The deal: pages lie flat in the dark, rise into the light, then fan out.
      const deal = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: q(".rp-deal")[0],
          start: "top 75%",
          end: "bottom bottom",
          scrub: 1,
          invalidateOnRefresh: true,
        },
      })
      deal
        .fromTo(
          sheets,
          {
            xPercent: -50,
            yPercent: -50,
            x: (i: number) => jitter(i, 1) * 18,
            y: () => window.innerHeight * 0.42,
            rotation: (i: number) => jitter(i, 2) * 12,
            rotationX: 62,
            scale: 0.82,
            transformPerspective: 1400,
          },
          {
            x: (i: number) => jitter(i, 1) * 6,
            y: (i: number) => -i * 2,
            rotation: (i: number) => jitter(i, 2) * 4,
            rotationX: 0,
            scale: 1,
            duration: 0.45,
            stagger: { each: 0.02, from: "end" },
            ease: "power2.out",
          },
          0,
        )
        .fromTo(q(".rp-shade"), { opacity: 0.85 }, { opacity: 0, duration: 0.45, stagger: 0.02 }, 0.05)
        .fromTo(q(".rp-head-char"), { "--wght": 100 }, { "--wght": 400, duration: 0.6, stagger: 0.03 }, 0)
        .fromTo(q(".rp-intro"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.3)
        .to(sheets, { ...fan(), duration: 0.4, stagger: { each: 0.015, from: "center" }, ease: "power2.inOut" }, 0.5)
        .to({}, { duration: 0.15 })

      // Index rows: the seam sweeps each row and the ink follows it.
      q<HTMLElement>(".rp-row").forEach((row) => {
        const rq = gsap.utils.selector(row)
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: row, start: "top 88%", end: "top 40%", scrub: 0.8 },
          })
          .fromTo(rq(".rp-seam"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
          .fromTo(
            rq(".rp-title-char"),
            { "--wght": 100, opacity: 0.18 },
            { "--wght": 300, opacity: 1, duration: 0.7, stagger: 0.3 / Math.max(1, rq(".rp-title-char").length) },
            0.1,
          )
          .fromTo(rq(".rp-mini-page"), { x: 0, rotation: 0 }, { x: (i: number) => (i - 1) * 46, rotation: (i: number) => (i - 1) * 7, duration: 0.8 }, 0.2)

        gsap.fromTo(
          rq(".rp-roll-inner"),
          { yPercent: 0 },
          {
            yPercent: -100 * ((ROLL - 1) / ROLL),
            duration: 1.8,
            ease: "expo.out",
            stagger: 0.09,
            scrollTrigger: { trigger: row, start: "top 70%", toggleActions: "play none none none" },
          },
        )
      })

      return () => {
        delete section.dataset.rp
      }
    })

    // The deck leans toward the pointer while it is on stage.
    mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
      const deck = section.querySelector<HTMLElement>(".rp-deck")
      const sticky = section.querySelector<HTMLElement>(".rp-sticky")
      if (!deck || !sticky) return
      gsap.set(deck, { transformPerspective: 1600 })
      const tiltX = gsap.quickTo(deck, "rotationX", { duration: 1.2, ease: "power3.out" })
      const tiltY = gsap.quickTo(deck, "rotationY", { duration: 1.2, ease: "power3.out" })
      const onDeckMove = (e: PointerEvent) => {
        tiltY((e.clientX / window.innerWidth - 0.5) * 10)
        tiltX(-(e.clientY / window.innerHeight - 0.5) * 6)
      }
      sticky.addEventListener("pointermove", onDeckMove, { passive: true })
      return () => sticky.removeEventListener("pointermove", onDeckMove)
    })

    return () => mm.revert()
  }, [language])

  return (
    <section id="reports" ref={sectionRef} className="relative">
      <div className="rp-deal">
        <div className="rp-sticky">
          <div className="container mx-auto max-w-[1078px] px-5 md:px-10 pt-[96px] md:pt-[120px] relative z-10">
            <h2
              aria-label={reportsData.title}
              className="font-inter font-light text-[3.25rem] md:text-[6rem] leading-[0.9] tracking-[-0.035em] text-paper capitalize"
            >
              <Chars text={reportsData.title} className="rp-head-char inline-block" />
              <sup className="ml-2 align-top text-caption tracking-[0.18em] text-white/60 font-normal tabular-nums">
                ({String(reports.length).padStart(2, "0")})
              </sup>
            </h2>
            <p className="rp-intro mt-5 md:mt-6 max-w-[46ch] text-base md:text-lg leading-[1.55] text-white/70">
              {reportsData.intro}
            </p>
          </div>

          <div className="rp-deck" aria-hidden="true">
            {DECK.map(([ri, page], i) => {
              const r = reports[ri]
              const off = i - (DECK.length - 1) / 2
              return (
                <div
                  key={i}
                  className="rp-sheet"
                  style={{ "--off": off, "--off2": off * off, zIndex: 20 - Math.round(Math.abs(off) * 2) } as CSSProperties}
                >
                  <div className="rp-sheet-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pageSrc(r.slug, language, page)} alt="" width={PAGE_W} height={PAGE_H} loading="lazy" decoding="async" draggable={false} />
                    <span className="rp-shade" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <ol className="container mx-auto max-w-[1078px] px-5 md:px-10 pb-[46px] md:pb-[120px]">
        {reports.map((r, ri) => {
          const pages = language === "fr" ? r.pages.fr : r.pages.en
          return (
            <li key={r.slug} className="rp-row relative py-10 md:py-14">
              <span className="absolute left-0 right-0 top-0 h-px bg-white/10" aria-hidden="true" />
              <span className="rp-seam absolute left-0 right-0 top-0 h-px bg-paper origin-left" aria-hidden="true" />

              <div className="grid gap-6 md:grid-cols-12 md:gap-10">
                <div className="md:col-span-3 flex md:flex-col gap-x-4 gap-y-2 text-sm leading-[1.5] text-white/60">
                  <span className="text-paper tabular-nums">{r.year}</span>
                  <span>{r.context}</span>
                </div>

                <div className="md:col-span-9">
                  <div className="rp-mini" aria-hidden="true">
                    {[2, 1, 3].map((p, k) => (
                      <span key={p} className="rp-mini-page" style={{ "--k": k - 1 } as CSSProperties}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={pageSrc(r.slug, language, p)} alt="" width={PAGE_W} height={PAGE_H} loading="lazy" decoding="async" />
                      </span>
                    ))}
                  </div>

                  <h3
                    aria-label={r.title}
                    className="font-inter font-light text-[2rem] md:text-[3.5rem] leading-[1] tracking-[-0.03em] text-paper text-balance"
                  >
                    <Chars text={r.title} className="rp-title-char inline-block" />
                  </h3>
                  <p className="mt-4 max-w-[62ch] text-base leading-[1.6] text-white/70">{r.question}</p>

                  <p className="mt-7 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <RollingValue value={r.result.value} seed={ri} />
                    <span className="text-sm leading-[1.5] text-white/60 max-w-[38ch]">{r.result.label}</span>
                  </p>

                  <p className="mt-6 text-caption uppercase tracking-[0.18em] text-white/50">
                    {r.tags.join("  /  ")}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                    <a
                      href={fileFor(r, language)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ghost-pill inline-flex items-center gap-2"
                      data-cursor-hover
                    >
                      {reportsData.read}
                      <span className="text-white/50 tabular-nums">· {pages} {reportsData.pagesUnit}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={fileFor(r, otherLang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      hrefLang={otherLang}
                      className="rp-link"
                    >
                      {reportsData.otherLanguage}
                    </a>
                    {r.hasSlides && (
                      <a href={`/reports/${r.slug}/slides.pdf`} target="_blank" rel="noopener noreferrer" className="rp-link">
                        {reportsData.slides}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>

    </section>
  )
}
