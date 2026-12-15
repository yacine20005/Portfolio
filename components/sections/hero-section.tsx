"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ShaderAnimation } from "@/components/ui/shader-lines"
import { useLanguage } from "@/components/providers/language-context"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

export const WORDMARK = "YACINE"
// Shared by the preloader so its final frame lands exactly on the hero title.
export const WORDMARK_CLASS =
  "font-inter font-normal leading-[0.9] tracking-[-0.04em] text-[clamp(4.5rem,21vw,22rem)] text-paper whitespace-nowrap select-none"

export function HeroSection({ startAnimation = true }: { startAnimation?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null)
  const ringsRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const { dictionary, language } = useLanguage()

  // Entrance: rings burst out of the seam the preloader opens along.
  useEffect(() => {
    const section = sectionRef.current
    if (!section || !startAnimation) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const ctx = gsap.context(() => {
      if (reduce) {
        gsap.set(".hero-meta", { autoAlpha: 1 })
        return
      }
      gsap.fromTo(
        ringsRef.current,
        { scale: 0.08, autoAlpha: 1 },
        { scale: 1, duration: 2.6, ease: "expo.out" }
      )
      gsap.fromTo(
        ".hero-meta",
        { autoAlpha: 0, yPercent: 100 },
        { autoAlpha: 1, yPercent: 0, duration: 1.1, stagger: 0.08, ease: "expo.out", delay: 0.7 }
      )
    }, section)

    return () => ctx.revert()
  }, [startAnimation])

  // Scroll-out: letters lift off one by one; pointer proximity thickens them.
  useEffect(() => {
    const section = sectionRef.current
    const title = titleRef.current
    if (!section || !title) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const chars = Array.from(title.querySelectorAll<HTMLElement>(".wm-char"))

    const ctx = gsap.context(() => {
      gsap.to(chars, {
        yPercent: (i) => -70 - (i % 2) * 45,
        autoAlpha: 0,
        stagger: 0.06,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: 0.5 },
      })
      gsap.to(ringsRef.current?.parentElement ?? [], {
        yPercent: 25,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true },
      })
    }, section)

    if (!window.matchMedia("(pointer: fine)").matches) return () => ctx.revert()

    const setters = chars.map((c) => gsap.quickTo(c, "--wght", { duration: 0.6, ease: "power3.out" }))
    let rafId: number | null = null
    let px = -9999
    let py = -9999

    const apply = () => {
      rafId = null
      const radius = Math.max(window.innerWidth * 0.22, 220)
      chars.forEach((c, i) => {
        const r = c.getBoundingClientRect()
        const dx = px - (r.left + r.width / 2)
        const dy = (py - (r.top + r.height / 2)) * 1.4
        const f = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
        setters[i](400 + 500 * f * f)
      })
    }
    const onMove = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      if (rafId === null) rafId = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      px = py = -9999
      apply()
    }
    section.addEventListener("pointermove", onMove)
    section.addEventListener("pointerleave", onLeave)

    return () => {
      section.removeEventListener("pointermove", onMove)
      section.removeEventListener("pointerleave", onLeave)
      if (rafId !== null) cancelAnimationFrame(rafId)
      ctx.revert()
    }
  }, [])

  return (
    <section ref={sectionRef} className="relative h-[100dvh] overflow-hidden">
      <div className="absolute inset-0 opacity-60">
        <div ref={ringsRef} className="absolute inset-0 will-change-transform" style={{ visibility: startAnimation ? undefined : "hidden" }}>
          <ShaderAnimation />
        </div>
      </div>
      <div className="absolute inset-0 bg-obsidian/35" />

      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <h1 ref={titleRef} aria-label="Yacine Hamadouche" className={WORDMARK_CLASS}>
          <span aria-hidden="true">
            {WORDMARK.split("").map((char, i) => (
              <span key={i} className="wm-char inline-block" style={{ fontWeight: "var(--wght, 400)" }}>
                {char}
              </span>
            ))}
          </span>
        </h1>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-7 md:px-10 md:pb-9">
        <div className="grid grid-cols-2 items-end gap-4 whitespace-nowrap text-caption uppercase tracking-[0.18em] text-paper/70 md:grid-cols-3">
          <span className="overflow-hidden">
            <span className="hero-meta invisible block">Yacine Hamadouche</span>
          </span>
          <span className="hidden overflow-hidden text-center md:block">
            <span className="hero-meta invisible block">{dictionary.footerData.title}</span>
          </span>
          <span className="flex justify-end overflow-hidden">
            <span className="hero-meta invisible flex items-center gap-4">
              {language === "fr" ? "Défiler" : "Scroll"}
              <span className="relative block h-px w-12 overflow-hidden bg-white/15">
                <span className="hint-line absolute inset-0 bg-paper" />
              </span>
            </span>
          </span>
        </div>
      </div>
    </section>
  )
}
