"use client"

import React, { useLayoutEffect, useRef } from "react"
import { useLanguage } from "@/components/providers/language-context"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { measureCounter, type CounterGeometry } from "@/components/about/measure-counter"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : () => {}

// Weight the title reaches before the camera dives through its "o".
const DIVE_WEIGHT = 700
// Reading head: unread words sit thin and gray, the head swells, read words settle.
const UNREAD_W = 300
const PEAK_W = 600
const READ_W = 400
const HEAD_SPREAD = 7

/** Layout offset of `el` inside `root`, ignoring transforms (chars carry a yPercent). */
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== root) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y }
}

/** Index of the "o" closest to the middle of the word: the door we dive through. */
function pickDoor(chars: string[]) {
  const mid = (chars.length - 1) / 2
  let best = -1
  chars.forEach((c, i) => {
    if (c.toLowerCase() === "o" && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
  })
  return best
}

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const { dictionary, language } = useLanguage()
  const { aboutData } = dictionary

  const titleChars = Array.from(aboutData.title)
  const door = pickDoor(titleChars)
  const [lead, ...rest] = aboutData.paragraphs

  useIsoLayoutEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const title = titleRef.current
    const layer = layerRef.current
    const inner = innerRef.current
    if (!section || !stage || !title || !layer || !inner) return

    const chars = Array.from(title.querySelectorAll<HTMLElement>(".ab-char"))
    const words = Array.from(inner.querySelectorAll<HTMLElement>(".ab-ink"))
    const doorInk = title.querySelector<HTMLElement>(".ab-door")
    const probe = title.querySelector<HTMLElement>(".ab-baseline")

    const mm = gsap.matchMedia()

    mm.add(
      // matchMedia only fires when a condition matches, so `motion` guarantees a run on small screens.
      {
        isDesktop: "(min-width: 768px)",
        motion: "(prefers-reduced-motion: no-preference)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { isDesktop, motion } = context.conditions as { isDesktop: boolean; motion: boolean }
        if (!motion) return

        // Geometry of the dive, re-measured on every refresh (resize, fonts, language).
        const geo = { x: 0, y: 0, rx: 1, ry: 1, scale: 30, overflow: 0, innerX: 0, innerY: 0 }

        const measure = () => {
          const fs = parseFloat(getComputedStyle(title).fontSize)
          let c: CounterGeometry | null = null
          if (doorInk) {
            c = measureCounter("o", getComputedStyle(title).fontFamily, fs, DIVE_WEIGHT)
          }
          if (!c) c = { dx: 0, dy: -fs * 0.27, rx: fs * 0.14, ry: fs * 0.16 }

          const tracking = parseFloat(getComputedStyle(title).letterSpacing) || 0
          const ox = doorInk ? offsetWithin(doorInk, title).x + doorInk.offsetWidth / 2 - tracking / 2 : title.offsetWidth / 2
          const oy = probe ? offsetWithin(probe, title).y : title.offsetHeight * 0.75
          const originX = ox + c.dx
          const originY = oy + c.dy
          gsap.set(title, { transformOrigin: `${originX}px ${originY}px` })

          geo.x = title.offsetLeft + originX
          geo.y = title.offsetTop + originY
          // Keep the window a hair inside the counter so the white stroke frames it.
          geo.rx = c.rx * 0.94
          geo.ry = c.ry * 0.94
          const w = stage.clientWidth
          const h = stage.clientHeight
          const corners = [[0, 0], [w, 0], [0, h], [w, h]]
          geo.scale = Math.max(
            ...corners.map(([cx, cy]) => Math.hypot((cx - geo.x) / geo.rx, (cy - geo.y) / geo.ry))
          ) * 1.08
          geo.overflow = Math.max(0, inner.offsetHeight - h)
          geo.innerX = inner.offsetLeft
          geo.innerY = inner.offsetTop
        }

        // Pin layout: the text layer sits behind the title, hidden inside the "o".
        gsap.set(stage, { height: "100svh", overflow: "hidden" })
        gsap.set(layer, { position: "absolute", inset: 0 })
        gsap.set(stage.querySelector(".ab-title-wrap"), { position: "absolute", inset: 0, padding: 0 })
        gsap.set(chars, { "--ab-w": 100, color: "#6d6d6d" })

        const dive = { p: 0 }
        const read = { p: 0 }

        const renderDive = () => {
          const s = Math.exp(Math.log(geo.scale) * dive.p)
          gsap.set(title, { scale: s, force3D: false })
          if (dive.p >= 1) {
            layer.style.clipPath = "none"
          } else {
            layer.style.clipPath = `ellipse(${geo.rx * s}px ${geo.ry * s}px at ${geo.x}px ${geo.y}px)`
          }
          inner.style.transform = `translateY(${-geo.overflow * read.p}px) scale(${1.35 - 0.35 * dive.p})`
          inner.style.transformOrigin = `${geo.x - geo.innerX}px ${geo.y - geo.innerY}px`
          // The door's neighbours fade once they are off-camera, sparing the rasteriser.
          title.style.visibility = dive.p >= 1 ? "hidden" : ""
        }

        const last = new Float32Array(words.length).fill(-1)
        const renderRead = () => {
          const head = -HEAD_SPREAD + read.p * (words.length + HEAD_SPREAD * 2)
          words.forEach((el, i) => {
            const t = gsap.utils.clamp(0, 1, (head - i) / HEAD_SPREAD)
            const q = Math.round(t * 200) / 200
            if (q === last[i]) return
            last[i] = q
            const settle = q * q * (3 - 2 * q)
            const swell = Math.sin(Math.PI * q)
            const w = UNREAD_W + (READ_W - UNREAD_W) * settle + (PEAK_W - READ_W) * swell
            const v = Math.round(109 + 146 * Math.min(1, q * 2.5))
            el.style.setProperty("--ab-w", w.toFixed(0))
            el.style.color = `rgb(${v},${v},${v})`
          })
        }

        measure()
        renderDive()
        renderRead()

        // Relay with the hero: its letters lift off, these rise in from below.
        gsap.fromTo(
          chars,
          { yPercent: 115 },
          {
            yPercent: 0,
            ease: "none",
            stagger: 0.05,
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "top top",
              scrub: 0.6,
              refreshPriority: 2,
            },
          }
        )

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${window.innerHeight * (isDesktop ? 3.4 : 3)}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: 1,
          },
        })

        tl.to(chars, { "--ab-w": DIVE_WEIGHT, color: "#ffffff", duration: 0.5, stagger: 0.07, ease: "power2.inOut" })
          // The text only shows through the "o" once the letters have landed.
          .fromTo(layer, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, "-=0.25")
          .to({}, { duration: 0.1 })
          .to(dive, { p: 1, duration: 1.3, ease: "power2.in", onUpdate: renderDive })
          .to(read, { p: 1, duration: 3, onUpdate: () => { renderRead(); renderDive() } })
          .to({}, { duration: 0.35 })

        ScrollTrigger.addEventListener("refreshInit", measure)
        const onRefresh = () => { renderDive(); renderRead() }
        ScrollTrigger.addEventListener("refresh", onRefresh)

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", measure)
          ScrollTrigger.removeEventListener("refresh", onRefresh)
          layer.style.clipPath = ""
          inner.style.transform = ""
          inner.style.transformOrigin = ""
          title.style.visibility = ""
          words.forEach((el) => {
            el.style.removeProperty("--ab-w")
            el.style.color = ""
          })
        }
      }
    )

    // Pins below were laid out before this one existed; re-measure once fonts settle.
    let cancelled = false
    ScrollTrigger.refresh()
    document.fonts?.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh()
    })

    return () => {
      cancelled = true
      mm.revert()
      ScrollTrigger.refresh()
    }
  }, [language])

  const renderWords = (text: string) =>
    text.split(" ").map((word, i, all) => (
      <React.Fragment key={i}>
        <span className="inline-grid">
          <span aria-hidden="true" className="invisible select-none [grid-area:1/1] font-[600]">
            {word}
          </span>
          <span className="ab-ink [grid-area:1/1]" style={{ fontWeight: "var(--ab-w, 400)" }}>
            {word}
          </span>
        </span>
        {i < all.length - 1 ? " " : null}
      </React.Fragment>
    ))

  return (
    <section ref={sectionRef} id="about" className="relative bg-obsidian">
      <div ref={stageRef} className="relative w-full">
        <div className="ab-title-wrap pointer-events-none z-10 flex items-center justify-center pt-28 md:pt-40">
          <h2
            ref={titleRef}
            aria-label={aboutData.title}
            className="relative whitespace-nowrap font-inter leading-[0.9] tracking-[-0.04em] text-paper lowercase"
            style={{ fontSize: `clamp(4rem, ${(140 / titleChars.length).toFixed(2)}vw, 22rem)` }}
          >
            <span aria-hidden="true" className="block overflow-hidden pb-[0.2em] -mb-[0.2em]">
              {titleChars.map((char, i) => (
                <span key={`${language}-${i}`} className="ab-char inline-grid" style={{ fontWeight: "var(--ab-w, 300)" }}>
                  <span className={`invisible [grid-area:1/1] font-[700]`}>{char === " " ? "\u00a0" : char}</span>
                  <span className={`[grid-area:1/1] text-center ${i === door ? "ab-door" : ""}`}>
                    {char === " " ? "\u00a0" : char}
                    {i === door ? <span className="ab-baseline inline-block h-0 w-0" /> : null}
                  </span>
                </span>
              ))}
            </span>
          </h2>
        </div>

        <div ref={layerRef}>
          <div
            ref={innerRef}
            className="mx-auto flex min-h-full max-w-[1280px] flex-col justify-center gap-10 px-5 py-24 font-inter text-paper md:gap-14 md:px-10 md:py-28"
          >
            <p className="max-w-[30em] text-[clamp(1.375rem,2.55vw,2.6rem)] leading-[1.22] tracking-[-0.02em]">
              {renderWords(lead)}
            </p>
            {rest.map((paragraph, i) => (
              <p
                key={i}
                className={
                  i === rest.length - 1 && rest.length > 1
                    ? "max-w-[30em] text-[clamp(1.375rem,2.55vw,2.6rem)] leading-[1.22] tracking-[-0.02em] md:ml-[41.666%] md:max-w-[18em]"
                    : "max-w-[65ch] text-[clamp(1rem,1.3vw,1.25rem)] leading-[1.65] md:ml-[41.666%]"
                }
              >
                {renderWords(paragraph)}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
