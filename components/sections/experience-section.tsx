"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"
import type { Experience } from "@/lib/types"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const LIVE_QUERY = "(prefers-reduced-motion: no-preference) and (min-width: 768px) and (min-height: 680px)"
const STATIC_QUERY =
  "(prefers-reduced-motion: no-preference) and (max-width: 767.98px), (prefers-reduced-motion: no-preference) and (max-height: 679.98px)"
const INTRO = 0.6
const STEP = 1
const OUTRO = 0.7
/** Tail drawn after "today" on an ongoing period. */
const TAIL_MONTHS = 7

const toMonths = (ym: string) => {
  const [y, m] = ym.split("-").map(Number)
  return y * 12 + (m - 1)
}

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

interface Track {
  exp: Experience
  /** Position in the data (newest first). */
  index: number
  /** Position in the story (oldest first). */
  step: number
  lane: number
  start: number
  end: number
  open: boolean
}

/** Oldest first; studies before work when two periods start the same month. */
function buildTracks(experiences: Experience[], axisEnd: number) {
  const order = experiences
    .map((exp, index) => ({ exp, index }))
    .sort((a, b) => {
      const d = toMonths(a.exp.period.start) - toMonths(b.exp.period.start)
      if (d) return d
      return a.exp.period.kind === b.exp.period.kind ? 0 : a.exp.period.kind === "study" ? -1 : 1
    })

  // Studies share the top lanes, work stacks underneath; a lane is reused once it is free.
  const laneEnds: Record<"study" | "work", number[]> = { study: [], work: [] }
  const placed = order.map(({ exp, index }, step) => {
    const start = toMonths(exp.period.start)
    const end = exp.period.end ? toMonths(exp.period.end) + 1 : axisEnd
    const ends = laneEnds[exp.period.kind]
    let lane = ends.findIndex((e) => e <= start)
    if (lane === -1) lane = ends.push(end) - 1
    else ends[lane] = end
    return { exp, index, step, lane, start, end, open: exp.period.end === null, kind: exp.period.kind }
  })
  const studyLanes = laneEnds.study.length
  return placed.map(({ kind, ...t }) => ({ ...t, lane: kind === "study" ? t.lane : studyLanes + t.lane })) as Track[]
}

export function ExperienceSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const { dictionary, language } = useLanguage()
  const { experienceData } = dictionary
  const { experiences, labels } = experienceData
  // "Today" is only known in the browser: the page is prerendered.
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    const d = new Date()
    setNow(d.getFullYear() * 12 + d.getMonth())
  }, [])

  const axis = useMemo(() => {
    const starts = experiences.map((e) => toMonths(e.period.start))
    const ends = experiences.map((e) => (e.period.end ? toMonths(e.period.end) + 1 : toMonths(e.period.start)))
    const first = Math.floor(Math.min(...starts) / 12)
    const last = Math.max(Math.ceil(Math.max(...ends) / 12), now !== null ? Math.ceil((now + TAIL_MONTHS) / 12) : 0)
    return { start: first * 12, end: last * 12, years: Array.from({ length: last - first }, (_, i) => first + i) }
  }, [experiences, now])

  const tracks = useMemo(() => {
    return buildTracks(experiences, axis.end)
  }, [experiences, axis.end])

  const lanes = Math.max(...tracks.map((t) => t.lane)) + 1
  const span = axis.end - axis.start
  const pct = (m: number) => ((m - axis.start) / span) * 100
  const story = [...tracks].sort((a, b) => a.step - b.step)

  // A study and a job that start together are one work-study contract.
  const links = tracks.flatMap((a) =>
    tracks
      .filter((b) => b.exp.period.kind !== a.exp.period.kind && b.start === a.start && a.exp.period.kind === "study")
      .map((b) => ({ at: a.start, from: Math.min(a.lane, b.lane), to: Math.max(a.lane, b.lane), step: Math.max(a.step, b.step) })),
  )

  const locale = language === "fr" ? "fr-FR" : "en-US"
  const month = (ym: string) => {
    const [y, m] = ym.split("-").map(Number)
    return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))
  }
  const range = (e: Experience) =>
    e.period.end ? `${month(e.period.start)} — ${month(e.period.end)}` : `${labels.since} ${month(e.period.start)}`

  useEffect(() => {
    const section = sectionRef.current
    if (!section || now === null) return
    const mm = gsap.matchMedia()

    mm.add(LIVE_QUERY, () => {
      section.dataset.xp = "live"
      const q = gsap.utils.selector(section)
      const items = q<HTMLElement>(".xp-item")
      const segs = q<HTMLElement>(".xp-seg")
      const byStep = (s: number) => items.find((el) => Number(el.dataset.step) === s)!
      const segByStep = (s: number) => segs.find((el) => Number(el.dataset.step) === s)!
      const digits = q<HTMLElement>(".xp-roll-strip")
      const yearOf = (s: number) => String(story[s].exp.period.start.slice(0, 4))
      const rollTo = (year: string) => digits.map((_, d) => -Number(year[d]) * 10)

      const tl = gsap.timeline({ defaults: { ease: "none" }, paused: true })

      // Intro: the title gains weight while the axis is ruled and the years are set.
      tl.fromTo(q(".xp-head-char"), { "--wght": 100 }, { "--wght": 400, duration: 0.7, stagger: 0.03 }, 0)
        .fromTo(q(".xp-axis-line"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power2.inOut" }, 0)
        .fromTo(q(".xp-tick"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.03, ease: "power2.out" }, 0.15)
        .fromTo(q(".xp-playhead"), { autoAlpha: 0, left: "0%" }, { autoAlpha: 1, duration: 0.15 }, 0.4)
        .fromTo(q(".xp-now"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.4)
        .set(q(".xp-roll"), { autoAlpha: 0 }, 0)

      story.forEach((track, s) => {
        const t0 = INTRO + s * STEP
        const item = byStep(s)
        const iq = gsap.utils.selector(item)
        const seg = segByStep(s)
        const sq = gsap.utils.selector(seg)

        if (s === 0) {
          tl.to(q(".xp-head-char"), { yPercent: -110, duration: 0.35, stagger: 0.015, ease: "power2.in" }, t0)
            .fromTo(q(".xp-roll"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, t0 + 0.2)
        } else {
          const prev = byStep(s - 1)
          const pq = gsap.utils.selector(prev)
          tl.to(pq(".xp-name-char"), { yPercent: -110, duration: 0.28, stagger: 0.012, ease: "power2.in" }, t0)
            .to(pq(".xp-fade"), { autoAlpha: 0, y: -16, duration: 0.2, stagger: 0.015, ease: "power2.in" }, t0)
            .to(segByStep(s - 1), { opacity: 0.38, duration: 0.3 }, t0)
        }

        tl.to(q(".xp-playhead"), { left: `${pct(track.start)}%`, duration: 0.45, ease: "power2.inOut" }, t0)
          .to(digits, { yPercent: (i: number) => rollTo(yearOf(s))[i], duration: 0.55, ease: "power2.inOut" }, t0 + 0.05)
          .fromTo(item, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, t0 + 0.28)
          .fromTo(
            iq(".xp-name-char"),
            { yPercent: 110, "--wght": 100 },
            { yPercent: 0, "--wght": 300, duration: 0.45, stagger: 0.02, ease: "power3.out" },
            t0 + 0.3,
          )
          .fromTo(
            iq(".xp-fade"),
            { autoAlpha: 0, y: 22, clipPath: "inset(0% 0% 100% 0%)" },
            { autoAlpha: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, stagger: 0.05, ease: "power3.out" },
            t0 + 0.42,
          )
          // The period is drawn from its start, the seam's light riding the leading edge.
          .fromTo(sq(".xp-seg-draw"), { clipPath: "inset(-12px 100% -12px 0%)" }, { clipPath: "inset(-12px 0% -12px 0%)", duration: 0.5, ease: "power2.inOut" }, t0 + 0.35)
          .fromTo(sq(".xp-comet"), { left: "0%" }, { left: "100%", duration: 0.5, ease: "power2.inOut" }, t0 + 0.35)
          .fromTo(sq(".xp-comet"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, t0 + 0.35)
          .to(sq(".xp-comet"), { autoAlpha: 0, duration: 0.15 }, t0 + 0.8)
          .fromTo(sq(".xp-dot"), { scale: 0 }, { scale: 1, duration: 0.2, ease: "back.out(3)" }, t0 + 0.3)
          .fromTo(sq(".xp-seg-label"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" }, t0 + 0.5)

        links
          .filter((l) => l.step === s)
          .forEach((l) => {
            const el = section.querySelector(`.xp-link[data-at="${l.at}"]`)
            if (!el) return
            const lq = gsap.utils.selector(el)
            tl.fromTo(lq(".xp-link-line"), { scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: "power2.inOut" }, t0 + 0.6)
              .fromTo(lq(".xp-link-label"), { autoAlpha: 0, x: 8 }, { autoAlpha: 1, x: 0, duration: 0.25, ease: "power2.out" }, t0 + 0.75)
          })
      })

      // Outro: the head runs on to today and the whole route lights up at once.
      const tEnd = INTRO + story.length * STEP
      tl.to(q(".xp-playhead"), { left: `${pct(Math.min(now, axis.end))}%`, duration: 0.4, ease: "power2.inOut" }, tEnd)
        .to(segs, { opacity: 1, duration: 0.3, stagger: 0.04 }, tEnd + 0.1)
        .fromTo(q(".xp-now-label"), { "--wght": 400 }, { "--wght": 600, duration: 0.3 }, tEnd + 0.2)
        .to({}, { duration: OUTRO - 0.4 }, tEnd + 0.4)

      const setActive = (time: number) => {
        const s = Math.max(-1, Math.min(story.length - 1, Math.floor((time - INTRO - 0.28) / STEP)))
        items.forEach((el) => el.classList.toggle("is-active", Number(el.dataset.step) === s))
      }

      const st = ScrollTrigger.create({
        trigger: q(".xp-track")[0],
        start: "top top",
        end: "bottom bottom",
        scrub: 0.9,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: () => setActive(tl.time()),
      })
      setActive(tl.time())

      return () => {
        st.kill()
        tl.kill()
        items.forEach((el) => el.classList.remove("is-active"))
        delete section.dataset.xp
      }
    })

    // Small screens keep the full list; each entry is ruled in as it arrives.
    mm.add(STATIC_QUERY, () => {
      const q = gsap.utils.selector(section)
      const map = q(".xp-map")[0]
      gsap
        .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: map, start: "top 85%", end: "bottom 55%", scrub: 0.8 } })
        .fromTo(q(".xp-axis-line"), { scaleX: 0 }, { scaleX: 1, duration: 0.4 }, 0)
        .fromTo(
          q(".xp-seg-draw"),
          { clipPath: "inset(-12px 100% -12px 0%)" },
          { clipPath: "inset(-12px 0% -12px 0%)", duration: 0.5, stagger: 0.12 },
          0.15,
        )

      q<HTMLElement>(".xp-item").forEach((row) => {
        const rq = gsap.utils.selector(row)
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: row, start: "top 88%", end: "top 45%", scrub: 0.8 } })
          .fromTo(rq(".xp-rule"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
          .fromTo(
            rq(".xp-name-char"),
            { "--wght": 100, opacity: 0.2 },
            { "--wght": 300, opacity: 1, duration: 0.7, stagger: 0.3 / Math.max(1, rq(".xp-name-char").length) },
            0.1,
          )
      })
    })

    return () => mm.revert()
    // The story is rebuilt from the dictionary; `language` covers it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, now])

  return (
    <section id="experience" ref={sectionRef} className="xp relative" aria-labelledby="experience-title">
      <div className="xp-track">
        <div className="xp-stage">
          <div className="xp-frame container mx-auto max-w-[1078px] px-5 md:px-10">
            <div className="xp-top">
              <h2
                id="experience-title"
                aria-label={experienceData.title}
                className="xp-head font-inter font-light text-[3.25rem] md:text-[6rem] leading-[0.9] tracking-[-0.035em] text-paper capitalize"
              >
                <Chars text={experienceData.title} className="xp-head-char inline-block" />
              </h2>

              <div className="xp-roll" aria-hidden="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <span key={i} className="xp-roll-col">
                    <span className="xp-roll-strip">
                      {Array.from({ length: 10 }, (_, k) => (
                        <span key={k}>{k}</span>
                      ))}
                    </span>
                  </span>
                ))}
              </div>

              <ol className="xp-list">
                {tracks
                  .slice()
                  .sort((a, b) => a.index - b.index)
                  .map(({ exp, index, step }) => (
                    <li key={index} className="xp-item" data-step={step}>
                      <span className="xp-rule" aria-hidden="true" />
                      <div className="xp-when">
                        <span className="xp-year xp-fade" aria-hidden="true">
                          {exp.period.start.slice(0, 4)}
                        </span>
                        <p className="xp-fade text-sm leading-[1.5] text-paper tabular-nums">{range(exp)}</p>
                        <p className="xp-fade text-caption uppercase tracking-[0.18em] text-white/60 mt-1">
                          {exp.period.kind === "study" ? labels.study : labels.work}
                        </p>
                      </div>
                      <div className="xp-body">
                        <h3 className="xp-name" aria-label={exp.title}>
                          <Chars text={exp.short} className="xp-name-char inline-block" />
                        </h3>
                        <div className="xp-fade mt-4 md:mt-5">
                          {exp.title !== exp.short && <p className="text-lg leading-[1.35] text-paper">{exp.title}</p>}
                          <p className="text-[15px] leading-[1.45] text-white/60 mt-1">{exp.role}</p>
                        </div>
                        <p className="xp-fade xp-desc mt-4 text-base leading-[1.6] text-white/70 max-w-[62ch]">{exp.description}</p>
                        {exp.link && (
                          <a
                            href={exp.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="xp-fade inline-flex mt-3 text-[13px] text-white/70 hover:text-paper underline underline-offset-4 decoration-white/30 hover:decoration-white/70 transition-colors duration-300"
                          >
                            {exp.link.text}
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
              </ol>
            </div>

            <div className="xp-map" aria-hidden="true" style={{ "--lanes": lanes } as CSSProperties}>
              <div className="xp-lanes">
                {tracks.map((t) => {
                  const left = pct(t.start)
                  const width = pct(t.end) - left
                  const pastEnd = now === null ? t.end : Math.min(t.end, Math.max(t.start, now))
                  const past = ((pastEnd - t.start) / (t.end - t.start)) * 100
                  const alignEnd = left > 60
                  return (
                    <div
                      key={t.index}
                      className={`xp-seg${t.open ? " is-open" : ""}`}
                      data-step={t.step}
                      style={{ left: `${left}%`, width: `${width}%`, "--lane": t.lane } as CSSProperties}
                    >
                      <span className={`xp-seg-label${alignEnd ? " is-end" : ""}`}>{t.exp.short}</span>
                      <span className="xp-seg-draw">
                        <span className="xp-seg-past" style={{ width: `${past}%` }} />
                        {past < 100 && <span className="xp-seg-future" style={{ left: `${past}%` }} />}
                      </span>
                      <span className="xp-dot" />
                      <span className="xp-comet" />
                    </div>
                  )
                })}

                {links.map((l) => (
                  <div
                    key={l.at}
                    className="xp-link"
                    data-at={l.at}
                    style={{ left: `${pct(l.at)}%`, "--from": l.from, "--to": l.to } as CSSProperties}
                  >
                    <span className="xp-link-line" />
                    <span className="xp-link-label">{labels.workStudy}</span>
                  </div>
                ))}

                {now !== null && now < axis.end && (
                  <div className="xp-now" style={{ left: `${pct(now)}%` }}>
                    <span className="xp-now-label">{labels.now}</span>
                  </div>
                )}
                <span className="xp-playhead" />
              </div>

              <div className="xp-axis">
                <span className="xp-axis-line" />
                {axis.years.map((y) => (
                  <span key={y} className={`xp-tick${y % 2 ? " is-odd" : ""}`} style={{ left: `${pct(y * 12)}%` }}>
                    <span>{y}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
