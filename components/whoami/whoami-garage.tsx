"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import {
  CELL_W_RATIO,
  computeImageDrawBox,
  renderGarageCinemaFrame,
  sampleImageForStage,
  type AsciiImageField,
  type GarageRenderMode,
} from "@/lib/whoami/ascii-engine"
import { whoamiSound } from "@/lib/whoami/sound-engine"
import { WHOAMI_DATA, type CarId } from "@/lib/whoami-data"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const CARS = WHOAMI_DATA.garage

export function WhoamiGarage() {
  const { language } = useLanguage()
  const { paused, soundEnabled } = useWhoamiMotion()
  const fr = language === "fr"

  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgLayerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const questionOverlayRef = useRef<HTMLDivElement>(null)
  const contentChromeRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [mode, setMode] = useState<GarageRenderMode>("aero")
  const [drawBox, setDrawBox] = useState({ x: 0, y: 0, w: 0, h: 0 })

  const blendStateRef = useRef({ idxA: 0, idxB: 0, blend: 0 })
  const activeIndexRef = useRef(0)
  const manualAnimRef = useRef<gsap.core.Tween | null>(null)
  const isPinnedRef = useRef(false)
  const isVisibleRef = useRef(true)

  const lensRef = useRef({
    x: 0,
    y: 0,
    radius: 0,
    targetX: 0,
    targetY: 0,
    targetRadius: 0,
    holding: false,
    manual: false,
  })
  const imagesRef = useRef<Record<string, HTMLImageElement>>({})
  const fieldsRef = useRef<Record<string, AsciiImageField>>({})
  const sizeRef = useRef({
    width: 0,
    height: 0,
    cellHeight: 9.5,
    cols: 0,
    rows: 0,
    centerY: 0.52,
  })

  const activeCar = CARS[activeIndex] ?? CARS[0]

  // Word-grouped split-character entrance on active car title (prevents mid-word orphan wrapping on mobile!).
  useEffect(() => {
    const title = titleRef.current
    if (!title || paused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const chars = Array.from(title.querySelectorAll<HTMLElement>(".w-car-char"))
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { yPercent: 72, opacity: 0.15 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.016,
          ease: "expo.out",
        }
      )
    }, title)
    return () => ctx.revert()
  }, [activeIndex, paused])

  // Preload aligned side-profile studio plates once.
  useEffect(() => {
    CARS.forEach((car) => {
      const img = new Image()
      img.decoding = "async"
      img.src = car.image
      imagesRef.current[car.id] = img
    })
  }, [])

  // Scroll-scrubbed pinned cinema on desktop: Question Interlude (0 -> 0.16) then NSX -> SF90 -> K39 (0.16 -> 1.0).
  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    if (paused) {
      section.style.height = ""
      stage.dataset.pinned = "off"
      isPinnedRef.current = false
      if (questionOverlayRef.current) questionOverlayRef.current.style.opacity = "0"
      if (contentChromeRef.current) contentChromeRef.current.style.opacity = "1"
      return
    }

    const mm = gsap.matchMedia()
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      isPinnedRef.current = true
      section.style.height = "360svh"
      stage.dataset.pinned = "on"
      if (questionOverlayRef.current) {
        questionOverlayRef.current.style.opacity = "1"
        questionOverlayRef.current.style.transform = "translateY(0px)"
        questionOverlayRef.current.style.pointerEvents = "auto"
      }
      if (contentChromeRef.current) {
        contentChromeRef.current.style.opacity = "0"
      }

      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        onUpdate: (self) => {
          const p = self.progress

          // Question Interlude beat dissolves cleanly into the first aligned side-profile car.
          if (questionOverlayRef.current && contentChromeRef.current) {
            const qFade = Math.max(0, 1 - p / 0.15)
            const cFade = Math.min(1, Math.max(0, (p - 0.06) / 0.1))
            questionOverlayRef.current.style.opacity = qFade.toFixed(3)
            questionOverlayRef.current.style.transform = `translateY(${((1 - qFade) * -28).toFixed(1)}px)`
            questionOverlayRef.current.style.pointerEvents = qFade > 0.2 ? "auto" : "none"
            contentChromeRef.current.style.opacity = cFade.toFixed(3)
          }

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`
          }

          const carP = Math.max(0, Math.min(1, (p - 0.15) / 0.85))
          const scaled = carP * (CARS.length - 1)
          const idxA = Math.min(CARS.length - 2, Math.max(0, Math.floor(scaled)))
          const idxB = idxA + 1
          const local = Math.max(0, Math.min(1, scaled - idxA))
          blendStateRef.current = { idxA, idxB, blend: local }

          const dominant = Math.min(CARS.length - 1, Math.round(scaled))
          if (dominant !== activeIndexRef.current) {
            activeIndexRef.current = dominant
            setActiveIndex(dominant)
          }
        },
      })

      return () => {
        st.kill()
        section.style.height = ""
        stage.dataset.pinned = "off"
        isPinnedRef.current = false
        if (questionOverlayRef.current) questionOverlayRef.current.style.opacity = "0"
        if (contentChromeRef.current) contentChromeRef.current.style.opacity = "1"
      }
    })

    return () => mm.revert()
  }, [paused])

  // Real-time 60fps Canvas loop: aerodynamic wind tunnel, profile morph & X-Ray shockwave lens.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let rafId = 0
    let lastTime = 0
    let elapsed = 0

    const getField = (idx: number): AsciiImageField | null => {
      const car = CARS[idx]
      const { width, height, cols, rows, centerY } = sizeRef.current
      if (!car || cols < 16 || rows < 10) return null
      const key = `${car.id}:${cols}x${rows}:${Math.round(width)}x${Math.round(height)}`
      if (fieldsRef.current[key]) return fieldsRef.current[key]
      const img = imagesRef.current[car.id]
      if (!img || !img.complete || !img.naturalWidth) return null
      const sampled = sampleImageForStage(img, cols, rows, width, height, centerY)
      fieldsRef.current[key] = sampled
      return sampled
    }

    const syncClipLayer = () => {
      const el = imgLayerRef.current
      if (!el) return
      const { x, y, radius } = lensRef.current
      if (radius > 4) {
        el.style.clipPath = `circle(${radius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`
        el.style.opacity = "1"
      } else {
        el.style.clipPath = "circle(0px at 50% 50%)"
        el.style.opacity = "0"
      }
    }

    const draw = () => {
      const { width, height, cellHeight } = sizeRef.current
      if (!width || !height) return
      const { idxA, idxB, blend } = blendStateRef.current
      const fieldA = getField(idxA)
      if (!fieldA) {
        ctx.clearRect(0, 0, width, height)
        return
      }
      const fieldB = idxB !== idxA ? getField(idxB) : null
      renderGarageCinemaFrame({
        ctx,
        width,
        height,
        cellHeight,
        fieldA,
        fieldB,
        blend,
        mode,
        time: elapsed,
        lensX: lensRef.current.x,
        lensY: lensRef.current.y,
        lensRadius: lensRef.current.radius,
        paused,
      })
      syncClipLayer()
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = rect.width
      const height = rect.height
      const isMobile = window.innerWidth < 768
      const cellHeight = isMobile ? 6.6 : width < 1200 ? 9.0 : 9.8
      const cols = Math.floor(width / (cellHeight * CELL_W_RATIO))
      const rows = Math.floor(height / cellHeight)
      const centerY = isMobile ? 0.52 : 0.5

      sizeRef.current = { width, height, cellHeight, cols, rows, centerY }
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      setDrawBox(
        computeImageDrawBox(
          16,
          9,
          width,
          height,
          isMobile ? 0.96 : 0.88,
          isMobile ? 0.92 : 0.76,
          centerY
        )
      )

      if (!lensRef.current.manual) {
        lensRef.current.x = width * 0.52
        lensRef.current.y = height * centerY
        lensRef.current.targetX = lensRef.current.x
        lensRef.current.targetY = lensRef.current.y
        lensRef.current.radius = 0
        lensRef.current.targetRadius = 0
      }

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
      { threshold: 0.02 }
    )
    visObserver.observe(canvas)

    Object.values(imagesRef.current).forEach((img) => {
      if (img.complete) return
      img.addEventListener("load", draw, { once: true })
    })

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

      const lens = lensRef.current
      const isDesktop = sizeRef.current.width >= 768
      if (!lens.holding && !lens.manual) {
        if (isDesktop && mode === "engraving") {
          lens.targetX = sizeRef.current.width * (0.5 + Math.sin(elapsed * 0.55) * 0.22)
          lens.targetY = sizeRef.current.height * (0.5 + Math.sin(elapsed * 1.1) * 0.045)
          lens.targetRadius = Math.min(sizeRef.current.width, sizeRef.current.height) * 0.14
        } else {
          lens.targetRadius = 0
        }
      }

      const follow = lens.holding ? 14 : 9
      const k = 1 - Math.exp(-dt * follow)
      lens.x += (lens.targetX - lens.x) * k
      lens.y += (lens.targetY - lens.y) * k
      lens.radius += (lens.targetRadius - lens.radius) * (1 - Math.exp(-dt * (lens.holding ? 10 : 8)))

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
  }, [mode, paused])

  const handleSelectCar = useCallback(
    (carId: CarId, targetIdx: number) => {
      if (soundEnabled && !paused) whoamiSound.playWhoosh()
      const section = sectionRef.current
      if (isPinnedRef.current && section) {
        const scrollable = Math.max(1, section.offsetHeight - window.innerHeight)
        const carP = targetIdx / Math.max(1, CARS.length - 1)
        const targetP = 0.16 + carP * 0.84
        const targetY = section.offsetTop + scrollable * targetP
        window.scrollTo({ top: targetY, behavior: paused ? "auto" : "smooth" })
        return
      }

      const prevIdx = activeIndexRef.current
      if (prevIdx === targetIdx && carId === CARS[prevIdx]?.id) return
      activeIndexRef.current = targetIdx
      setActiveIndex(targetIdx)

      if (paused) {
        blendStateRef.current = { idxA: targetIdx, idxB: targetIdx, blend: 0 }
        return
      }

      manualAnimRef.current?.kill()
      const anim = { v: 0 }
      blendStateRef.current = { idxA: prevIdx, idxB: targetIdx, blend: 0 }
      manualAnimRef.current = gsap.to(anim, {
        v: 1,
        duration: 0.72,
        ease: "power2.inOut",
        onUpdate: () => {
          blendStateRef.current = { idxA: prevIdx, idxB: targetIdx, blend: anim.v }
        },
        onComplete: () => {
          blendStateRef.current = { idxA: targetIdx, idxB: targetIdx, blend: 0 }
        },
      })
    },
    [paused, soundEnabled]
  )

  const handleModeChange = (next: GarageRenderMode) => {
    setMode(next)
    if (soundEnabled && !paused) whoamiSound.playTick()
  }

  const updateLensFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    if (y < -24 || y > rect.height + 24) return
    lensRef.current.manual = true
    lensRef.current.targetX = x
    lensRef.current.targetY = y
    if (!lensRef.current.holding) {
      lensRef.current.targetRadius =
        Math.min(rect.width, rect.height) * (rect.width < 768 ? 0.3 : 0.165)
    }
  }

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateLensFromPointer(e.clientX, e.clientY)
  }

  const handleStageDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return
    updateLensFromPointer(e.clientX, e.clientY)
    lensRef.current.holding = true
    const maxDim = Math.hypot(sizeRef.current.width, sizeRef.current.height)
    lensRef.current.targetRadius = maxDim * 0.72
    if (soundEnabled && !paused) whoamiSound.playShockwave()
  }

  const handleStageUp = () => {
    lensRef.current.holding = false
    const { width, height } = sizeRef.current
    if (width >= 768) {
      lensRef.current.targetRadius =
        mode === "engraving" ? Math.min(width, height) * 0.16 : 0
    } else {
      lensRef.current.targetRadius = 0
    }
  }

  const handleStageLeave = () => {
    lensRef.current.holding = false
    lensRef.current.manual = false
    lensRef.current.targetRadius = 0
  }

  const modeLabels: Array<{ id: GarageRenderMode; label: string }> = [
    { id: "aero", label: fr ? "Soufflerie" : "Wind tunnel" },
    { id: "engraving", label: fr ? "Gravure" : "Engraving" },
    { id: "edge", label: fr ? "Contours" : "Contours" },
  ]

  return (
    <section
      ref={sectionRef}
      id="garage"
      aria-labelledby="whoami-garage-question"
      className="w-garage-track scroll-mt-16 bg-[#F5F5F3]"
    >
      <div
        ref={stageRef}
        onPointerMove={handleStageMove}
        onPointerDown={handleStageDown}
        onPointerUp={handleStageUp}
        onPointerCancel={handleStageUp}
        onPointerLeave={handleStageLeave}
        className="w-garage-stage relative flex cursor-crosshair flex-col justify-between px-5 pb-10 pt-20 md:px-10 md:pb-10 md:pt-24"
        style={{ touchAction: "pan-y" }}
      >
        {/* Full-screen Desktop Question Interlude dissolving into Honda NSX */}
        <div
          ref={questionOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center bg-[#F5F5F3] px-10 lg:flex"
          style={{ opacity: 0 }}
        >
          <p className="max-w-[16ch] text-center text-[clamp(3.2rem,6.8vw,6.2rem)] font-extrabold leading-[0.94] tracking-[-0.04em] text-[#0D0D0F]">
            {WHOAMI_DATA.questions.garage[language]}
          </p>
        </div>

        {/* Main Garage content wrapper */}
        <div
          ref={contentChromeRef}
          className="flex flex-1 flex-col justify-between transition-opacity duration-200"
        >
          {/* Top centered question + word-safe split-char car title */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center gap-1.5 text-center">
            <h2
              id="whoami-garage-question"
              className="text-[15px] font-medium text-[#0032DB]"
            >
              {WHOAMI_DATA.questions.garage[language]}
            </h2>

            <p
              ref={titleRef}
              aria-label={activeCar.fullName}
              className="overflow-hidden pb-1 text-[clamp(1.95rem,5.4vw,4.35rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-[#0D0D0F]"
            >
              <span aria-hidden="true">
                {activeCar.fullName.split(" ").map((word, wi) => (
                  <span key={`${activeCar.id}-w-${wi}`} className="inline-block whitespace-nowrap">
                    {word.split("").map((ch, ci) => (
                      <span
                        key={`${activeCar.id}-${wi}-${ci}`}
                        className="w-car-char inline-block"
                      >
                        {ch}
                      </span>
                    ))}
                    {wi < activeCar.fullName.split(" ").length - 1 ? "\u00a0" : ""}
                  </span>
                ))}
              </span>
            </p>

            <p className="text-[14px] text-[#4B4B50]">
              {activeCar.era[language]} · {activeCar.specLine[language]}
            </p>
          </div>

          {/* Aligned side-profile media stage */}
          <div
            ref={canvasWrapRef}
            className="relative my-5 h-[220px] w-full sm:h-[290px] lg:static lg:my-0 lg:h-auto lg:flex-1"
          >
            <div
              ref={imgLayerRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#F5F5F3]"
              style={{ clipPath: "circle(0px at 50% 50%)", opacity: 0 }}
            >
              {drawBox.w > 0 && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activeCar.image}
                  alt=""
                  style={{
                    position: "absolute",
                    left: drawBox.x,
                    top: drawBox.y,
                    width: drawBox.w,
                    height: drawBox.h,
                    objectFit: "contain",
                  }}
                />
              )}
            </div>

            <canvas
              ref={canvasRef}
              role="img"
              aria-label={activeCar.alt[language]}
              className="pointer-events-none relative block h-full w-full"
            />
          </div>

          {/* Bottom centered interactive dock */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-col items-center gap-4 text-center">
            <p className="max-w-[54ch] text-[15px] leading-[1.48] text-[#0D0D0F]">
              {activeCar.note[language]}
            </p>

            <div className="flex w-full flex-col items-center justify-between gap-4 pt-1 md:flex-row">
              {/* Car switcher */}
              <div
                role="tablist"
                aria-label={fr ? "Choisir une voiture" : "Choose a car"}
                className="flex flex-wrap items-center justify-center gap-5"
              >
                {CARS.map((car, idx) => {
                  const isActive = idx === activeIndex
                  return (
                    <button
                      key={car.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectCar(car.id, idx)}
                      className={`w-action-link min-h-[44px] text-[15px] ${
                        isActive
                          ? "font-bold text-[#0032DB] underline decoration-2 underline-offset-8"
                          : "text-[#4B4B50] hover:text-[#0D0D0F]"
                      }`}
                    >
                      {car.model}
                    </button>
                  )
                })}
              </div>

              {/* Render modes: Soufflerie (default!), Gravure, Contours */}
              <div
                role="group"
                aria-label={fr ? "Mode ASCII" : "ASCII mode"}
                className="flex flex-wrap items-center justify-center gap-1 bg-[#EAEAE6] p-1"
              >
                {modeLabels.map((m) => {
                  const selected = mode === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleModeChange(m.id)}
                      className={`w-action-link min-h-[40px] px-4 text-[14px] font-medium ${
                        selected
                          ? "bg-[#0D0D0F] text-[#F5F5F3]"
                          : "text-[#4B4B50] hover:text-[#0D0D0F]"
                      }`}
                    >
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="text-[13px] text-[#4B4B50]">
              {fr
                ? "Maintiens appuyé sur le profil pour révéler la planche studio."
                : "Press and hold the profile to reveal the studio plate."}
            </p>
          </div>
        </div>

        {/* Bold 3px flat cobalt scrub rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[3px] bg-[#EAEAE6] lg:block"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[#0032DB]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </section>
  )
}
