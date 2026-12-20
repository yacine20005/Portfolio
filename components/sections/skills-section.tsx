"use client"

import React, { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

// Each category is a string: names ride along it, the cursor (or the scroll,
// on touch) plucks it, and a reading lens thickens whatever sits under it.
const COPIES = 3
const REST_WGHT = 200
const PEAK_WGHT = 620

interface Row {
  stage: HTMLElement
  track: HTMLElement
  path: SVGPathElement
  words: HTMLElement[]
  centers: number[]
  wght: number[]
  alpha: number[]
  lastWght: string[]
  lastAlpha: string[]
  lastTransform: string[]
  lastPath: string
  stageW: number
  setW: number
  fontPx: number
  x: number
  dir: number
  hover: number
  fling: number
  pluckX: number
  pluckAmp: number
  pluckT: number
  prevSide: number
  prevSeam: number
}

export function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const { dictionary } = useLanguage()
  const { skillsData } = dictionary

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      section.dataset.sk = "live"
      const refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh())

      const q = gsap.utils.selector(section)
      const rows: Row[] = q<HTMLElement>(".sk-stage").map((stage, i) => ({
        stage,
        track: stage.querySelector<HTMLElement>(".sk-track")!,
        path: stage.querySelector<SVGPathElement>(".sk-string path")!,
        words: Array.from(stage.querySelectorAll<HTMLElement>(".sk-word")),
        centers: [],
        wght: [],
        alpha: [],
        lastWght: [],
        lastAlpha: [],
        lastTransform: [],
        lastPath: "",
        stageW: 0,
        setW: 1,
        fontPx: 64,
        x: Math.random() * 400,
        dir: i % 2 ? 1 : -1,
        hover: 1,
        fling: 0,
        pluckX: 0,
        pluckAmp: 0,
        pluckT: 0,
        prevSide: 0,
        prevSeam: 0,
      }))

      const measure = () => {
        rows.forEach((r) => {
          const sets = r.track.querySelectorAll<HTMLElement>(".sk-set")
          r.stageW = r.stage.clientWidth
          r.setW = Math.max(1, sets[1].offsetLeft - sets[0].offsetLeft)
          r.centers = r.words.map((w) => w.offsetLeft + w.offsetWidth / 2)
          r.fontPx = parseFloat(getComputedStyle(r.track).fontSize) || 64
          if (r.wght.length !== r.words.length) {
            r.wght = r.words.map(() => REST_WGHT)
            r.alpha = r.words.map(() => 0.62)
            r.lastWght = r.words.map(() => "")
            r.lastAlpha = r.words.map(() => "")
            r.lastTransform = r.words.map(() => "")
          }
        })
      }
      measure()
      document.fonts?.ready.then(measure)
      const ro = new ResizeObserver(measure)
      ro.observe(section)

      // Entrance: the string draws itself like the preloader seam, then the
      // names rise off it.
      gsap.set(q(".sk-glyph"), { yPercent: 115 })
      gsap.set(q(".sk-string"), { scaleX: 0 })
      gsap.set(q(".sk-caption"), { autoAlpha: 0, y: 12 })
      rows.forEach((r) => {
        const glyphs = r.stage.querySelectorAll(".sk-glyph")
        const tl = gsap.timeline({
          scrollTrigger: { trigger: r.stage, start: "top 88%", toggleActions: "play none none none" },
        })
        tl.to(r.stage.querySelector(".sk-string"), {
          scaleX: 1,
          duration: 1.5,
          ease: "expo.inOut",
          transformOrigin: r.dir < 0 ? "0% 50%" : "100% 50%",
        })
          .to(glyphs, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: { each: 0.035 } }, 0.55)
          .to(r.stage.parentElement!.querySelectorAll(".sk-caption"), {
            autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.08,
          }, 0.7)
          .add(() => pluck(r, r.stage.clientWidth * (r.dir < 0 ? 0.3 : 0.7), r.fontPx * 0.2), 0.9)
      })

      gsap.fromTo(
        q(".sk-title-char"),
        { yPercent: 110, "--wght": 100 },
        {
          yPercent: 0,
          "--wght": 300,
          duration: 1.4,
          stagger: 0.05,
          ease: "expo.out",
          scrollTrigger: { trigger: section, start: "top 85%", toggleActions: "play none none none" },
        }
      )

      function pluck(r: Row, x: number, amp: number, width = r.stageW || r.stage.clientWidth) {
        const current = r.pluckAmp * Math.exp(-r.pluckT * 3.2)
        if (Math.abs(amp) < Math.abs(current) * 0.8) return
        r.pluckX = Math.min(Math.max(x, 40), width - 40)
        r.pluckAmp = amp
        r.pluckT = 0
      }

      const pointer = { x: -1, y: -1, mouse: false }
      // Rows can also be grabbed and thrown sideways (the main gesture on touch).
      let drag: { row: Row; x: number; t: number } | null = null
      const onMove = (e: PointerEvent) => {
        pointer.x = e.clientX
        pointer.y = e.clientY
        pointer.mouse = e.pointerType !== "touch"
        if (drag) {
          const now = performance.now()
          const dx = e.clientX - drag.x
          drag.row.x -= dx
          drag.row.fling = drag.row.fling * 0.6 + ((dx / Math.max(now - drag.t, 8)) * 1000) * 0.4
          drag.x = e.clientX
          drag.t = now
        }
      }
      const onLeave = () => { pointer.mouse = false }
      const onUp = () => { drag = null }
      const onDown = (e: PointerEvent) => {
        rows.forEach((r) => {
          const b = r.stage.getBoundingClientRect()
          if (e.clientY >= b.top - 20 && e.clientY <= b.bottom + 20) {
            pluck(r, e.clientX - b.left, r.fontPx * 0.26)
            r.fling = 0
            drag = { row: r, x: e.clientX, t: performance.now() }
          }
        })
      }
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("pointerup", onUp)
      window.addEventListener("pointercancel", onUp)
      document.documentElement.addEventListener("pointerleave", onLeave)
      section.addEventListener("pointerdown", onDown)

      const lens = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
      let lastScroll = window.scrollY
      let vel = 0
      let scrollSign = 1
      let wasMouse = false

      const tick = (_t: number, deltaMs: number) => {
        const dt = Math.min(deltaMs, 50) / 1000
        if (dt <= 0) return
        const vw = window.innerWidth
        const vh = window.innerHeight

        const sy = window.scrollY
        const raw = (sy - lastScroll) / dt
        lastScroll = sy
        vel += (raw - vel) * (1 - Math.exp(-dt * 8))
        if (Math.abs(vel) > 30) scrollSign = Math.sign(vel)

        const sb = section.getBoundingClientRect()
        const rects = rows.map((r) => r.stage.getBoundingClientRect())

        const live = (pointer.mouse || !!drag) && pointer.y >= sb.top && pointer.y <= sb.bottom
        if (live !== wasMouse) rows.forEach((r) => (r.prevSide = 0))
        wasMouse = live
        const px = live ? pointer.x : vw / 2
        const py = live ? pointer.y : vh * 0.52
        const k = 1 - Math.exp(-dt * (live ? 9 : 4))
        lens.x += (px - lens.x) * k
        lens.y += (py - lens.y) * k

        const skew = gsap.utils.clamp(-9, 9, -vel * 0.0045)
        const base = gsap.utils.clamp(34, 80, vw * 0.042)
        const sigX = Math.max(150, vw * 0.15)

        rows.forEach((r, rowIndex) => {
          const b = rects[rowIndex]
          if (b.bottom < -200 || b.top > vh + 200) return
          const W = b.width
          r.stageW = W
          const seam = b.bottom

          // Pluck when the pointer (or the screen's reading line) crosses the string.
          const side = Math.sign(py - seam) || 1
          if (r.prevSide && side !== r.prevSide && px >= b.left && px <= b.right) {
            const rel = r.prevSeam - seam
            const push = live ? side : -Math.sign(rel || 1)
            const strength = gsap.utils.clamp(r.fontPx * 0.08, r.fontPx * 0.3, Math.abs(live ? r.fontPx * 0.24 : rel * 2.2))
            pluck(r, live ? px - b.left : W * (0.25 + Math.random() * 0.5), strength * push, W)
          }
          r.prevSide = side
          r.prevSeam = seam

          const over = live && py >= b.top - 30 && py <= b.bottom + 30
          r.hover += ((over ? 0.12 : 1) - r.hover) * (1 - Math.exp(-dt * 5))
          r.x += (base * r.hover + Math.abs(vel) * 0.32) * r.dir * scrollSign * dt
          if (drag?.row !== r && r.fling) {
            r.x -= r.fling * dt
            r.fling *= Math.exp(-dt * 2.6)
            if (Math.abs(r.fling) < 4) r.fling = 0
          }
          const tx = -(((r.x % r.setW) + r.setW) % r.setW)
          r.track.style.transform = `translate3d(${tx.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`

          r.pluckT += dt
          let d = 0
          if (r.pluckAmp) {
            const env = r.pluckAmp * Math.exp(-r.pluckT * 3.2)
            if (Math.abs(env) < 0.08) r.pluckAmp = 0
            else d = env * Math.cos(r.pluckT * Math.PI * 2 * 5.2)
          }
          const pX = r.pluckX
          const nextPath = d ? `M0 0.5 L${pX.toFixed(1)} ${(0.5 + d).toFixed(2)} L${W.toFixed(1)} 0.5` : `M0 0.5 L${W.toFixed(1)} 0.5`
          if (nextPath !== r.lastPath) {
            r.lastPath = nextPath
            r.path.setAttribute("d", nextPath)
          }

          const dy = lens.y - (b.top + b.height * 0.5)
          const fy = Math.exp(-(dy * dy) / (2 * (b.height * 0.85) ** 2))
          const kk = 1 - Math.exp(-dt * 10)
          for (let i = 0; i < r.words.length; i++) {
            const cx = b.left + tx + r.centers[i]
            if (cx < b.left - 400 || cx > b.right + 400) continue
            const dx = lens.x - cx
            const f = fy * Math.exp(-(dx * dx) / (2 * sigX * sigX))
            r.wght[i] += (REST_WGHT + (PEAK_WGHT - REST_WGHT) * f - r.wght[i]) * kk
            r.alpha[i] += (0.62 + 0.38 * f - r.alpha[i]) * kk
            const lx = cx - b.left
            const shape = d ? Math.max(0, lx < pX ? lx / pX : (W - lx) / (W - pX)) : 0
            const el = r.words[i]
            const nextWght = r.wght[i].toFixed(0)
            if (nextWght !== r.lastWght[i]) {
              r.lastWght[i] = nextWght
              el.style.setProperty("--wght", nextWght)
            }
            const nextAlpha = r.alpha[i].toFixed(3)
            if (nextAlpha !== r.lastAlpha[i]) {
              r.lastAlpha[i] = nextAlpha
              el.style.opacity = nextAlpha
            }
            const nextTransform = shape ? `translate3d(0,${(d * shape).toFixed(2)}px,0)` : ""
            if (nextTransform !== r.lastTransform[i]) {
              r.lastTransform[i] = nextTransform
              el.style.transform = nextTransform
            }
          }
        })
      }

      let running = false
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !running) {
            lastScroll = window.scrollY
            gsap.ticker.add(tick)
            running = true
          } else if (!entry.isIntersecting && running) {
            gsap.ticker.remove(tick)
            running = false
          }
        },
        { rootMargin: "15% 0px" }
      )
      io.observe(section)

      return () => {
        cancelAnimationFrame(refreshRaf)
        io.disconnect()
        ro.disconnect()
        gsap.ticker.remove(tick)
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerup", onUp)
        window.removeEventListener("pointercancel", onUp)
        document.documentElement.removeEventListener("pointerleave", onLeave)
        section.removeEventListener("pointerdown", onDown)
        rows.forEach((r) => {
          r.track.style.transform = ""
          r.path.setAttribute("d", "M0 0.5 L10000 0.5")
          r.words.forEach((w) => {
            w.style.removeProperty("--wght")
            w.style.opacity = ""
            w.style.transform = ""
          })
        })
        delete section.dataset.sk
      }
    })

    return () => mm.revert()
  }, [skillsData])

  return (
    <section id="skills" ref={sectionRef} className="sk-section relative py-[72px] md:py-[128px]">
      <div className="container mx-auto max-w-[1078px] px-5 md:px-10">
        <h2 className="font-inter font-light text-[2.5rem] md:text-[3.5rem] leading-[0.95] tracking-tight text-paper capitalize">
          <span className="sr-only">{skillsData.title}</span>
          <span aria-hidden="true" className="inline-block overflow-hidden pt-[0.2em] -mt-[0.2em] pb-[0.1em] -mb-[0.1em]">
            {skillsData.title.split("").map((c, i) => (
              <span key={i} className="sk-title-char inline-block" style={{ fontWeight: "var(--wght, 300)" }}>
                {c}
              </span>
            ))}
          </span>
        </h2>
      </div>

      <div className="mt-14 md:mt-24 flex flex-col gap-[clamp(3rem,6.5vw,6rem)]">
        {skillsData.categories.map((category) => (
          <div key={category.name} className="sk-row flex flex-col">
            <div className="sk-caption order-2 mt-4 md:mt-5 container mx-auto max-w-[1078px] px-5 md:px-10 flex items-baseline justify-between gap-6 text-caption uppercase tracking-[0.18em] text-paper/60">
              <h3 className="font-inter font-normal">{category.name}</h3>
              <span aria-hidden="true" className="tabular-nums">
                {String(category.skills.length).padStart(2, "0")}
              </span>
            </div>
            <ul className="sr-only">
              {category.skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
            <div aria-hidden="true" className="sk-stage order-1 relative select-none">
              <div className="sk-track font-inter text-paper">
                {Array.from({ length: COPIES }, (_, copy) => (
                  <div key={copy} className="sk-set" data-copy={copy}>
                    {category.skills.map((skill) => (
                      <span key={skill} className="sk-word">
                        <span className="sk-glyph">
                          <span className="sk-ghost">{skill}</span>
                          <span className="sk-ink">{skill}</span>
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
              <svg className="sk-string pointer-events-none absolute inset-x-0 bottom-0 h-px w-full overflow-visible">
                <path d="M0 0.5 L10000 0.5" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
