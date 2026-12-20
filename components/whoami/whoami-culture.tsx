"use client"

import React, { useEffect, useRef, useState } from "react"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import { renderCultureItemAscii } from "@/lib/whoami/ascii-engine"
import { whoamiSound } from "@/lib/whoami/sound-engine"
import {
  WHOAMI_DATA,
  type CultureCategoryId,
  type CultureItemAsciiId,
} from "@/lib/whoami-data"

export function WhoamiCulture() {
  const { language } = useLanguage()
  const { paused, soundEnabled } = useWhoamiMotion()
  const fr = language === "fr"

  const [activeCat, setActiveCat] = useState<CultureCategoryId>("music")
  const [activeItemId, setActiveItemId] = useState<CultureItemAsciiId>("don-toliver")

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef({ x: -1, y: -1 })
  const isVisibleRef = useRef(true)

  const activeGroup =
    WHOAMI_DATA.culture.find((g) => g.id === activeCat) ?? WHOAMI_DATA.culture[0]
  const activeItem =
    activeGroup.items.find((i) => i.asciiId === activeItemId) ?? activeGroup.items[0]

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
      renderCultureItemAscii({
        ctx,
        width,
        height,
        itemId: activeItem.asciiId,
        time: elapsed,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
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
  }, [activeItem.asciiId, paused])

  const handleSelectCategory = (catId: CultureCategoryId) => {
    setActiveCat(catId)
    const group = WHOAMI_DATA.culture.find((g) => g.id === catId)
    if (group?.items[0]) {
      setActiveItemId(group.items[0].asciiId)
    }
    if (soundEnabled && !paused) whoamiSound.playWhoosh()
  }

  const handleSelectItem = (asciiId: CultureItemAsciiId, idx: number) => {
    setActiveItemId(asciiId)
    if (soundEnabled && !paused) whoamiSound.playChord(idx)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointerRef.current.x = (e.clientX - rect.left) / rect.width
    pointerRef.current.y = (e.clientY - rect.top) / rect.height
  }

  const handlePointerLeave = () => {
    pointerRef.current.x = -1
    pointerRef.current.y = -1
  }

  return (
    <section
      id="culture"
      aria-labelledby="whoami-culture-question"
      className="scroll-mt-16 bg-[#F5F5F3] px-5 py-24 text-[#0D0D0F] md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Question-driven category switcher */}
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <h2
              id="whoami-culture-question"
              className="text-[clamp(2.2rem,5.2vw,4.6rem)] font-extrabold leading-[0.96] tracking-[-0.035em] text-[#0D0D0F]"
            >
              {activeGroup.question[language]}
            </h2>
            <p className="max-w-[46ch] text-[16px] text-[#4B4B50]">
              {activeGroup.subNote[language]}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={WHOAMI_DATA.questions.cultureIntro[language]}
            className="flex flex-wrap items-center gap-2 bg-[#EAEAE6] p-1"
          >
            {WHOAMI_DATA.culture.map((group) => {
              const isSelected = group.id === activeCat
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCategory(group.id)}
                  className={`w-action-link min-h-[44px] px-5 text-[15px] font-medium ${
                    isSelected
                      ? "bg-[#0032DB] text-[#F5F5F3]"
                      : "text-[#4B4B50] hover:text-[#0D0D0F]"
                  }`}
                >
                  {group.label[language]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Centerpiece full-width live ASCII world (visible on BOTH mobile and desktop alongside the switcher) */}
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative mt-10 h-[245px] w-full sm:h-[320px] lg:mt-12 lg:h-[400px]"
          style={{ touchAction: "pan-y" }}
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              fr
                ? `Visualiseur ASCII interactif pour ${activeItem.title}.`
                : `Interactive ASCII visualizer for ${activeItem.title}.`
            }
            className="block h-full w-full"
          />
        </div>

        {/* 3 bold horizontal editorial choice slots (tonal fill, zero borders/shadows) */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {activeGroup.items.map((item, idx) => {
            const isSelected = item.asciiId === activeItem.asciiId
            return (
              <button
                key={item.asciiId}
                type="button"
                aria-pressed={isSelected}
                onMouseEnter={() => handleSelectItem(item.asciiId, idx)}
                onFocus={() => handleSelectItem(item.asciiId, idx)}
                onClick={() => handleSelectItem(item.asciiId, idx)}
                className={`w-action-link flex flex-col justify-between gap-4 p-6 text-left md:p-7 ${
                  isSelected
                    ? "bg-[#0D0D0F] text-[#F5F5F3]"
                    : "bg-[#EAEAE6] text-[#0D0D0F] hover:bg-[#E1E1DC]"
                }`}
              >
                <div className="space-y-1.5">
                  <span className="block text-[clamp(1.4rem,2.4vw,2rem)] font-bold leading-[1.08] tracking-[-0.025em]">
                    {item.title}
                  </span>
                  <span
                    className={`block text-[14px] ${
                      isSelected ? "text-[#F5F5F3]/75" : "text-[#4B4B50]"
                    }`}
                  >
                    {item.meta[language]}
                  </span>
                </div>

                <p
                  className={`text-[15px] leading-[1.48] ${
                    isSelected ? "text-[#F5F5F3]/90" : "text-[#0D0D0F]/80"
                  }`}
                >
                  {item.note[language]}
                </p>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
