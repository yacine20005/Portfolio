"use client"

import React, { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import {
  CELL_W_RATIO,
  createFluidFieldState,
  injectFluidWake,
  renderFluidAsciiHero,
  stepFluidWake,
  type FluidFieldState,
} from "@/lib/whoami/ascii-engine"
import { WHOAMI_DATA } from "@/lib/whoami-data"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

export function WhoamiHero() {
  const { language } = useLanguage()
  const { paused } = useWhoamiMotion()
  const fr = language === "fr"

  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const stateRef = useRef<FluidFieldState | null>(null)
  const scrollOutRef = useRef(0)
  const scrollVelRef = useRef(0)
  const isVisibleRef = useRef(true)
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)

  // Fast internal 0.85s ASCII Signal Lock + 3D undulating horizon + fluid cobalt wake + scroll velocity shear.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let cellHeight = 14
    let rafId = 0
    let lastTime = 0
    let elapsed = 0
    let lastScrollY = window.scrollY

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      cellHeight = width < 520 ? 11.5 : width < 960 ? 13 : 14.5
      const cols = Math.floor(width / (cellHeight * CELL_W_RATIO))
      const rows = Math.floor(height / cellHeight)
      stateRef.current = createFluidFieldState(cols, rows)

      injectFluidWake(stateRef.current, 0.82, 0.22, 0.72, 6.4)
      injectFluidWake(stateRef.current, 0.16, 0.22, 0.55, 5.2)
      injectFluidWake(stateRef.current, 0.86, 0.78, 0.62, 6.0)

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      renderFluidAsciiHero({
        ctx,
        width,
        height,
        cellHeight,
        state: stateRef.current,
        time: elapsed,
        scrollOut: scrollOutRef.current,
        signalLock: paused ? 1 : Math.min(1, elapsed / 0.85),
        scrollVelocity: scrollVelRef.current,
        paused,
      })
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
    resize()

    const loop = (now: number) => {
      if (!isVisibleRef.current || paused || !stateRef.current) {
        rafId = 0
        return
      }
      if (lastTime === 0) lastTime = now
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      elapsed += dt

      const curY = window.scrollY
      const instantVel = (curY - lastScrollY) / Math.max(0.008, dt)
      lastScrollY = curY
      scrollVelRef.current = scrollVelRef.current * 0.82 + instantVel * 0.18

      stepFluidWake(stateRef.current, dt)
      renderFluidAsciiHero({
        ctx,
        width,
        height,
        cellHeight,
        state: stateRef.current,
        time: elapsed,
        scrollOut: scrollOutRef.current,
        signalLock: Math.min(1, elapsed / 0.85),
        scrollVelocity: scrollVelRef.current,
        paused: false,
      })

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
  }, [paused])

  // Immediate crisp variable-weight entrance on YACINE (zero blocking preloader!).
  useEffect(() => {
    const title = titleRef.current
    if (!title || paused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const chars = Array.from(title.querySelectorAll<HTMLElement>(".w-var-char"))
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { yPercent: 18, "--wght": 280 },
        {
          yPercent: 0,
          "--wght": 800,
          duration: 0.95,
          stagger: 0.05,
          ease: "expo.out",
        }
      )
    }, title)
    return () => ctx.revert()
  }, [paused])

  // Pointer-proximity variable weight modulation & scroll-out velocity warp.
  useEffect(() => {
    const section = sectionRef.current
    const title = titleRef.current
    if (!section || !title || paused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const chars = Array.from(title.querySelectorAll<HTMLElement>(".w-var-char"))

    const ctx = gsap.context(() => {
      gsap.to(chars, {
        yPercent: (i) => -68 - (i % 2) * 38,
        opacity: 0,
        stagger: 0.045,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: 0.5,
          onUpdate: (self) => {
            scrollOutRef.current = self.progress
          },
        },
      })
    }, section)

    if (!window.matchMedia("(pointer: fine)").matches) return () => ctx.revert()

    const setters = chars.map((el) =>
      gsap.quickTo(el, "--wght", { duration: 0.45, ease: "power3.out" })
    )
    let rafId = 0
    let px = -9999
    let py = -9999

    const applyWeight = () => {
      rafId = 0
      const radius = Math.max(window.innerWidth * 0.24, 240)
      chars.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        const dx = px - (r.left + r.width / 2)
        const dy = (py - (r.top + r.height / 2)) * 1.4
        const f = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
        setters[i](800 - 490 * f * f)
      })
    }

    const onMove = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      if (!rafId) rafId = requestAnimationFrame(applyWeight)
    }
    const onLeave = () => {
      px = py = -9999
      if (!rafId) rafId = requestAnimationFrame(applyWeight)
    }

    section.addEventListener("pointermove", onMove)
    section.addEventListener("pointerleave", onLeave)

    return () => {
      section.removeEventListener("pointermove", onMove)
      section.removeEventListener("pointerleave", onLeave)
      if (rafId) cancelAnimationFrame(rafId)
      ctx.revert()
    }
  }, [paused])

  const handleCanvasWake = (e: React.PointerEvent<HTMLElement>) => {
    if (!stateRef.current || paused) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height

    if (lastPointerRef.current) {
      const steps = 3
      for (let i = 1; i <= steps; i++) {
        const mix = i / steps
        const ix = lastPointerRef.current.x + (nx - lastPointerRef.current.x) * mix
        const iy = lastPointerRef.current.y + (ny - lastPointerRef.current.y) * mix
        injectFluidWake(stateRef.current, ix, iy, 0.42, 4.6)
      }
    } else {
      injectFluidWake(stateRef.current, nx, ny, 0.55, 5.0)
    }
    lastPointerRef.current = { x: nx, y: ny }
  }

  const handleCanvasLeave = () => {
    lastPointerRef.current = null
  }

  return (
    <section
      ref={sectionRef}
      id="identite"
      aria-labelledby="whoami-hero-title"
      onPointerMove={handleCanvasWake}
      onPointerLeave={handleCanvasLeave}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#F5F5F3] pt-16"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block h-full w-full"
      />

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 md:px-10">
        <h1
          ref={titleRef}
          id="whoami-hero-title"
          aria-label="Yacine Hamadouche"
          className="select-none whitespace-nowrap text-center font-bricolage text-[clamp(4.4rem,20.5vw,20rem)] font-extrabold leading-[0.86] tracking-[-0.04em] text-[#0D0D0F]"
        >
          <span aria-hidden="true">
            {WHOAMI_DATA.identity.wordmark.split("").map((ch, i) => (
              <span
                key={i}
                className="w-var-char inline-block"
                style={{ "--wght": 800 } as React.CSSProperties}
              >
                {ch}
              </span>
            ))}
          </span>
        </h1>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-6 px-5 pb-8 md:flex-row md:items-end md:px-10 md:pb-12">
        <p className="max-w-[38ch] text-[17px] leading-[1.4] text-[#0D0D0F] md:text-[20px]">
          {WHOAMI_DATA.identity.heroLine[language]}
        </p>

        <a
          href="#qui"
          className="w-action-link inline-flex min-h-[48px] shrink-0 items-center bg-[#0032DB] px-6 text-[15px] font-medium text-[#F5F5F3] hover:bg-[#0D0D0F]"
        >
          {fr ? "Commencer la visite" : "Start the tour"}
        </a>
      </div>
    </section>
  )
}
