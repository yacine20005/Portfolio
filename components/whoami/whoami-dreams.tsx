"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import {
  renderDreamAsciiScene,
  type CarveTrailPoint,
} from "@/lib/whoami/ascii-engine"
import { whoamiSound } from "@/lib/whoami/sound-engine"
import { WHOAMI_DATA, type DreamSceneId } from "@/lib/whoami-data"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const DREAMS = WHOAMI_DATA.dreams

export function WhoamiDreams() {
  const { language } = useLanguage()
  const { paused, soundEnabled } = useWhoamiMotion()
  const fr = language === "fr"

  const [activeId, setActiveId] = useState<DreamSceneId>("monaco-gp")
  const activeIdRef = useRef<DreamSceneId>("monaco-gp")

  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const desktopCanvasRef = useRef<HTMLCanvasElement>(null)
  const mobileCanvasRef = useRef<HTMLCanvasElement>(null)
  const questionOverlayRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)

  const pointerRef = useRef({ x: -1, y: -1 })
  const carveTrailRef = useRef<CarveTrailPoint[]>([])
  const isPinnedRef = useRef(false)
  const isVisibleRef = useRef(true)

  const activeDream = DREAMS.find((d) => d.id === activeId) ?? DREAMS[0]

  // Scroll-scrubbed pinned Klein Cobalt journey on desktop: Question Interlude (0 -> 0.14) then 4 worlds.
  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    if (paused) {
      section.style.height = ""
      stage.dataset.pinned = "off"
      isPinnedRef.current = false
      if (questionOverlayRef.current) questionOverlayRef.current.style.opacity = "0"
      return
    }

    const mm = gsap.matchMedia()
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      isPinnedRef.current = true
      section.style.height = "340svh"
      stage.dataset.pinned = "on"
      if (questionOverlayRef.current) {
        questionOverlayRef.current.style.opacity = "1"
        questionOverlayRef.current.style.transform = "translateY(0px)"
        questionOverlayRef.current.style.pointerEvents = "auto"
      }

      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        onUpdate: (self) => {
          const p = self.progress

          if (questionOverlayRef.current) {
            const qFade = Math.max(0, 1 - p / 0.14)
            questionOverlayRef.current.style.opacity = qFade.toFixed(3)
            questionOverlayRef.current.style.transform = `translateY(${((1 - qFade) * -28).toFixed(1)}px)`
            questionOverlayRef.current.style.pointerEvents = qFade > 0.2 ? "auto" : "none"
          }

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`
          }

          const worldP = Math.max(0, Math.min(0.9999, (p - 0.13) / 0.87))
          const idx = Math.min(DREAMS.length - 1, Math.floor(worldP * DREAMS.length))
          const nextId = DREAMS[idx].id
          if (nextId !== activeIdRef.current) {
            activeIdRef.current = nextId
            carveTrailRef.current = []
            setActiveId(nextId)
          }
        },
      })

      return () => {
        st.kill()
        section.style.height = ""
        stage.dataset.pinned = "off"
        isPinnedRef.current = false
        if (questionOverlayRef.current) questionOverlayRef.current.style.opacity = "0"
      }
    })

    return () => mm.revert()
  }, [paused])

  // Render helper shared by both full-bleed desktop canvas and inline mobile canvas.
  const bindCanvasLoop = useCallback(
    (canvas: HTMLCanvasElement | null, isMobile: boolean) => {
      if (!canvas) return () => {}
      const ctx = canvas.getContext("2d")
      if (!ctx) return () => {}

      let width = 0
      let height = 0
      let rafId = 0
      let lastTime = 0
      let elapsed = 0

      const draw = () => {
        if (!width || !height) return
        renderDreamAsciiScene({
          ctx,
          width,
          height,
          scene: activeId,
          time: elapsed,
          pointerX: pointerRef.current.x,
          pointerY: pointerRef.current.y,
          paused,
          carveTrail: activeId === "snowboard" ? carveTrailRef.current : [],
          topPadFrac: isMobile ? 0.06 : 0.12,
          botPadFrac: isMobile ? 0.06 : 0.24,
        })
      }

      const resize = () => {
        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        width = rect.width
        height = rect.height
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        draw()
      }

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(canvas)

      const visObserver = new IntersectionObserver(
        (entries) => {
          isVisibleRef.current = entries[0]?.isIntersecting ?? true
          if (isVisibleRef.current && !paused && rafId === 0) {
            lastTime = 0
            rafId = requestAnimationFrame(loop)
          }
        },
        { threshold: 0.05 }
      )
      visObserver.observe(canvas)
      resize()

      const loop = (now: number) => {
        if (!isVisibleRef.current || paused) {
          rafId = 0
          return
        }
        if (lastTime === 0) lastTime = now
        const dt = Math.min(0.05, (now - lastTime) / 1000)
        lastTime = now
        elapsed += dt
        draw()
        rafId = requestAnimationFrame(loop)
      }

      if (!paused) {
        rafId = requestAnimationFrame(loop)
      }

      return () => {
        resizeObserver.disconnect()
        visObserver.disconnect()
        if (rafId) cancelAnimationFrame(rafId)
      }
    },
    [activeId, paused]
  )

  useEffect(() => bindCanvasLoop(desktopCanvasRef.current, false), [bindCanvasLoop])
  useEffect(() => bindCanvasLoop(mobileCanvasRef.current, true), [bindCanvasLoop])

  const handleSelectDream = (id: DreamSceneId, idx: number) => {
    if (soundEnabled && !paused) whoamiSound.playChord(idx)
    carveTrailRef.current = []
    if (isPinnedRef.current && sectionRef.current) {
      const section = sectionRef.current
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight)
      const targetP = 0.16 + ((idx + 0.35) / DREAMS.length) * 0.84
      window.scrollTo({
        top: section.offsetTop + scrollable * targetP,
        behavior: paused ? "auto" : "smooth",
      })
      return
    }
    activeIdRef.current = id
    setActiveId(id)
  }

  const recordInteraction = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    pointerRef.current.x = nx
    pointerRef.current.y = ny

    if (activeId === "snowboard" && ny > 0.25) {
      const trail = carveTrailRef.current
      const prev = trail[trail.length - 1]
      if (!prev || Math.hypot(nx - prev.x, ny - prev.y) > 0.018) {
        trail.push({ x: nx, y: ny })
        if (trail.length > 72) trail.shift()
      }
    }
  }

  const handlePointerLeave = () => {
    pointerRef.current.x = -1
    pointerRef.current.y = -1
  }

  return (
    <section
      ref={sectionRef}
      id="reves"
      data-theme="cobalt"
      aria-labelledby="whoami-dreams-question"
      className="w-dreams-track scroll-mt-16 bg-[#0032DB] text-[#F5F5F3]"
    >
      <div
        ref={stageRef}
        onPointerMove={recordInteraction}
        onPointerDown={recordInteraction}
        onPointerLeave={handlePointerLeave}
        className="w-dreams-stage relative flex flex-col justify-between bg-[#0032DB]"
        style={{ touchAction: "pan-y" }}
      >
        {/* Full-bleed desktop Question Interlude dissolving into the 4 Cobalt playgrounds */}
        <div
          ref={questionOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center bg-[#0032DB] px-10 lg:flex"
          style={{ opacity: 0 }}
        >
          <p className="max-w-[16ch] text-center text-[clamp(3.2rem,6.8vw,6.2rem)] font-extrabold leading-[0.94] tracking-[-0.04em] text-[#F5F5F3]">
            {WHOAMI_DATA.questions.dreams[language]}
          </p>
        </div>

        {/* Full-bleed interactive ASCII world canvas (desktop) */}
        <canvas
          ref={desktopCanvasRef}
          role="img"
          aria-label={
            fr
              ? `Scène ASCII interactive plein cadre pour ${activeDream.title.fr}.`
              : `Full-bleed interactive ASCII scene for ${activeDream.title.en}.`
          }
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        />

        {/* Top header bar: Question */}
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-20 md:px-10 lg:pt-24">
          <h2
            id="whoami-dreams-question"
            className="text-[clamp(1.8rem,4.5vw,3.1rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[#F5F5F3]"
          >
            {WHOAMI_DATA.questions.dreams[language]}
          </h2>
        </div>

        {/* Mobile inline interactive canvas framed right under the question */}
        <div className="relative z-10 my-5 h-[265px] w-full sm:h-[320px] lg:hidden">
          <canvas
            ref={mobileCanvasRef}
            role="img"
            aria-label={
              fr
                ? `Scène ASCII interactive pour ${activeDream.title.fr}.`
                : `Interactive ASCII scene for ${activeDream.title.en}.`
            }
            className="block h-full w-full"
          />
        </div>

        {/* Bottom floating destination dock (flat tonal cobalt, zero shadows/borders) */}
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-10 md:px-10 lg:pb-12">
          <div className="flex flex-col gap-5 bg-[#0028B5]/90 p-5 md:p-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[44ch] space-y-2">
              <p className="text-[clamp(1.35rem,2.4vw,1.9rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#F5F5F3]">
                {activeDream.title[language]}
              </p>
              <p className="text-[15px] leading-[1.5] text-[#F5F5F3]/90">
                {activeDream.summary[language]}
              </p>
              <p className="w-tabular text-[13px] text-[#F5F5F3]/75">
                {activeDream.place[language]} · {activeDream.coords}
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:items-end">
              <div
                role="tablist"
                aria-label={fr ? "Choisir un rêve" : "Choose a dream"}
                className="flex flex-wrap gap-x-6 gap-y-2"
              >
                {DREAMS.map((dream, idx) => {
                  const isActive = dream.id === activeId
                  return (
                    <button
                      key={dream.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectDream(dream.id, idx)}
                      className={`w-action-link min-h-[44px] text-left text-[15px] ${
                        isActive
                          ? "font-bold text-[#F5F5F3] underline decoration-2 underline-offset-8"
                          : "text-[#F5F5F3]/65 hover:text-[#F5F5F3]"
                      }`}
                    >
                      {dream.title[language]}
                    </button>
                  )
                })}
              </div>

              <p className="text-[13px] text-[#F5F5F3]/75">
                {activeDream.hint[language]}
              </p>
            </div>
          </div>
        </div>

        {/* Bold 3px flat white progress bar scrubbed across the 4 destinations */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[3px] bg-[#F5F5F3]/20 lg:block"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[#F5F5F3]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </section>
  )
}
