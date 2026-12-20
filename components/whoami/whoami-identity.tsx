"use client"

import React, { useEffect, useRef } from "react"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import { renderIdentityCaffeineAscii } from "@/lib/whoami/ascii-engine"
import { whoamiSound } from "@/lib/whoami/sound-engine"
import { WHOAMI_DATA } from "@/lib/whoami-data"

export function WhoamiIdentity() {
  const { language } = useLanguage()
  const { paused, soundEnabled } = useWhoamiMotion()
  const fr = language === "fr"

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const windTargetRef = useRef(0)
  const windSmoothRef = useRef(0)
  const gustRef = useRef(0)
  const pointerYRef = useRef(-1)
  const isVisibleRef = useRef(true)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let rafId = 0
    let lastTime = 0
    let elapsed = 0

    const draw = () => {
      if (!width || !height) return
      renderIdentityCaffeineAscii({
        ctx,
        width,
        height,
        time: elapsed,
        windX: windSmoothRef.current,
        gustEnergy: gustRef.current,
        pointerY: pointerYRef.current,
        paused,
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

      windSmoothRef.current += (windTargetRef.current - windSmoothRef.current) * Math.min(1, dt * 6)
      gustRef.current = Math.max(0, gustRef.current - dt * 1.1)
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
  }, [paused])

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height
    windTargetRef.current = (nx - 0.5) * 1.85
    pointerYRef.current = ny
  }

  const handlePointerLeave = () => {
    windTargetRef.current = 0
    pointerYRef.current = -1
  }

  const triggerGust = (dir: number) => {
    windTargetRef.current = dir
    gustRef.current = 1
    if (soundEnabled && !paused) {
      whoamiSound.playWhoosh()
    }
  }

  return (
    <section
      id="qui"
      aria-labelledby="whoami-identity-question"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="scroll-mt-16 bg-[#EAEAE6] px-5 py-24 text-[#0D0D0F] md:px-10 md:py-32"
      style={{ touchAction: "pan-y" }}
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Question Interlude opening Act 1 */}
        <h2
          id="whoami-identity-question"
          className="mx-auto max-w-[18ch] text-center text-[clamp(2.25rem,5.8vw,4.9rem)] font-extrabold leading-[0.96] tracking-[-0.035em] text-[#0D0D0F]"
        >
          {WHOAMI_DATA.questions.identity[language]}
        </h2>

        {/* Full-bleed live interactive espresso steam canvas */}
        <div className="relative mx-auto mt-10 h-[250px] w-full max-w-[980px] sm:h-[310px] md:mt-14 md:h-[350px]">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              fr
                ? "Tasse de café dessinée en ASCII avec de la vapeur réactive au vent du curseur."
                : "ASCII espresso cup with steam reacting to cursor cross-wind."
            }
            className="block h-full w-full"
          />
        </div>

        <p className="mt-2 text-center text-[14px] text-[#4B4B50]">
          {fr
            ? "Passe la souris ou le doigt pour souffler sur la vapeur."
            : "Move your cursor or thumb to blow the steam."}
        </p>

        {/* Human answer & 3 tactile fact tiles (no borders, pure tonal space) */}
        <div className="mx-auto mt-14 grid max-w-[1060px] grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            {WHOAMI_DATA.identity.introParagraphs[language].map((para, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "text-[clamp(1.25rem,2.3vw,1.7rem)] font-medium leading-[1.32] tracking-[-0.02em] text-[#0D0D0F]"
                    : "max-w-[54ch] text-[16px] leading-[1.6] text-[#4B4B50]"
                }
              >
                {para}
              </p>
            ))}
          </div>

          <div className="flex flex-col gap-3 lg:col-span-5">
            {WHOAMI_DATA.identity.facts.map((fact, idx) => (
              <button
                key={fact.id}
                type="button"
                onMouseEnter={() => triggerGust(idx === 0 ? -0.9 : idx === 1 ? 0.95 : -0.5)}
                onClick={() => triggerGust(idx % 2 === 0 ? -1 : 1)}
                className="w-action-link flex min-h-[60px] items-baseline justify-between gap-4 bg-[#F5F5F3] px-5 py-4 text-left hover:bg-[#0032DB] hover:text-[#F5F5F3] group"
              >
                <span className="text-[14px] text-[#4B4B50] group-hover:text-[#F5F5F3]/80">
                  {fact.label[language]}
                </span>
                <span className="text-[16px] font-semibold tracking-[-0.015em] text-[#0D0D0F] group-hover:text-[#F5F5F3]">
                  {fact.value[language]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
