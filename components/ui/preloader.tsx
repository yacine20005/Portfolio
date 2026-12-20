"use client"

import React, { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react"
import { gsap } from "gsap"
import { WORDMARK, WORDMARK_CLASS } from "@/components/sections/hero-section"

interface PreloaderProps {
  onReveal?: () => void
  onComplete: () => void
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const ROLL_LENGTH = 9
const WEIGHT_EACH = 0.9
const WEIGHT_STAGGER = 0.14

const INTRO_WORDS = [
  "HELLO",
  "STUDENT",
  "DEVELOPER",
  "WEB",
  "FULLSTACK",
  "AI",
  "GAME",
  "FREELANCE",
  "COFFEE",
  "PASSIONATE",
]

const TECHNOLOGIES_WORDS = [
  "PYTHON",
  "FLASK",
  "FAST API",
  "C",
  "TYPESCRIPT",
  "REACT",
  "NEXT JS",
  "EXPO",
  "BASH",
  "JAVA",
  "ANGULAR",
  "POSTGRESQL",
  "SQLITE",
  "SUPABASE",
  "DOCKER",
]

const emptySubscribe = () => () => {}
const getClientMounted = () => true
const getServerMounted = () => false

export function Preloader({ onReveal, onComplete }: PreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLSpanElement>(null)
  const counterRef = useRef<HTMLSpanElement>(null)
  const mounted = useSyncExternalStore(emptySubscribe, getClientMounted, getServerMounted)
  const onCompleteRef = useRef(onComplete)
  const onRevealRef = useRef(onReveal)

  useEffect(() => {
    onCompleteRef.current = onComplete
    onRevealRef.current = onReveal
  }, [onComplete, onReveal])

  const rolls = useMemo(
    () =>
      WORDMARK.split("").map((letter) => [
        ...Array.from({ length: ROLL_LENGTH - 1 }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]),
        letter,
      ]),
    []
  )

  // Lift the pre-paint curtain only once the preloader itself is committed,
  // so no frame ever shows the page underneath.
  useLayoutEffect(() => {
    if (!mounted) return
    document.documentElement.classList.add("preloader-mounted")
    return () => document.documentElement.classList.remove("preloader-mounted")
  }, [mounted])

  useLayoutEffect(() => {
    if (
      window.location.hash ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
      return
    }

    const scrollToTop = () => {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }

    const preventScroll = (event: Event) => {
      event.preventDefault()
      scrollToTop()
    }

    const preventScrollKeys = (event: KeyboardEvent) => {
      const scrollKeys = [
        " ",
        "ArrowDown",
        "ArrowUp",
        "ArrowLeft",
        "ArrowRight",
        "End",
        "Home",
        "PageDown",
        "PageUp",
      ]

      if (scrollKeys.includes(event.key)) {
        event.preventDefault()
        scrollToTop()
      }
    }

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual"
    }

    document.documentElement.classList.add("preloader-lock", "lenis-stopped")
    scrollToTop()

    window.addEventListener("wheel", preventScroll, { passive: false, capture: true })
    window.addEventListener("touchmove", preventScroll, { passive: false, capture: true })
    window.addEventListener("keydown", preventScrollKeys, { capture: true })

    return () => {
      window.removeEventListener("wheel", preventScroll, { capture: true })
      window.removeEventListener("touchmove", preventScroll, { capture: true })
      window.removeEventListener("keydown", preventScrollKeys, { capture: true })
      document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "auto"
      }
    }
  }, [])

  // Layout effect: the rolls, seam and corners get their starting pose before
  // the first paint instead of flashing their resting state for a frame.
  useLayoutEffect(() => {
    if (!mounted) return

    if (
      window.location.hash ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
      onRevealRef.current?.()
      onCompleteRef.current()
      return
    }

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual"
    }

    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0

    const scrollInterval = setInterval(() => {
      window.scrollTo(0, 0)
    }, 10)
    const scrollTimeout = setTimeout(() => {
      clearInterval(scrollInterval)
    }, 200)

    document.documentElement.classList.add("preloader-lock", "lenis-stopped")

    let tl = null as unknown as gsap.core.Timeline
    const fastForward = () => tl?.timeScale(4)

    const ctx = gsap.context(() => {
      tl = gsap.timeline({
        onComplete: () => {
          window.scrollTo(0, 0)
          document.documentElement.scrollTop = 0
          document.body.scrollTop = 0
          document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
          if ("scrollRestoration" in window.history) {
            window.history.scrollRestoration = "auto"
          }
          onCompleteRef.current()
        },
      })

      const word = wordRef.current
      const counter = { v: 0 }
      const words = [...INTRO_WORDS, ...TECHNOLOGIES_WORDS]

      gsap.set(".pl-roll", { xPercent: -50, yPercent: 100 / ROLL_LENGTH })
      gsap.set(".pl-seam", { scaleX: 0 })
      // --wght lives on each letter's roll and is inherited by all of its glyphs.
      gsap.set(".pl-roll", { "--wght": 100 })

      tl.fromTo(".pl-corner", { yPercent: 110 }, { yPercent: 0, duration: 0.8, stagger: 0.06, ease: "expo.out" })

      // The ticker accelerates, like something spinning up.
      words.forEach((w, k) => {
        const d = 0.07 + 0.26 * Math.pow(0.8, k)
        tl.add(() => {
          if (word) word.textContent = w
        })
        tl.fromTo(word, { yPercent: 110 }, { yPercent: 0, duration: d * 0.45, ease: "power3.out" })
        tl.to(word, { yPercent: -110, duration: d * 0.4, ease: "power3.in" }, `+=${d * 0.15}`)
      })

      tl.to(".pl-seam", { scaleX: 1, duration: 0.9, ease: "expo.inOut" }, "-=0.45")
        .addLabel("roll", "-=0.25")
        .to(".pl-roll", { yPercent: -100 * ((ROLL_LENGTH - 1) / ROLL_LENGTH), duration: 1.5, stagger: 0.07, ease: "expo.out" }, "roll")
        .addLabel("weight", "roll+=0.15")
        .to(".pl-roll", { "--wght": 400, duration: WEIGHT_EACH, stagger: WEIGHT_STAGGER, ease: "sine.inOut" }, "weight")

      // The counter is split on the same timeline so 050 → 075 is exactly the
      // stretch where the name gains weight, letter after letter.
      const paint = () => {
        if (counterRef.current) counterRef.current.textContent = String(Math.round(counter.v)).padStart(3, "0")
      }
      const weightStart = tl.labels.weight
      const weightEnd = weightStart + WEIGHT_EACH + WEIGHT_STAGGER * (WORDMARK.length - 1)
      tl.to(counter, { v: 50, duration: weightStart - 0.2, ease: "power1.inOut", onUpdate: paint }, 0.2)
        .to(counter, { v: 75, duration: weightEnd - weightStart, ease: "none", onUpdate: paint }, weightStart)
        .to(counter, { v: 100, duration: 0.8, ease: "power2.out", onUpdate: paint }, weightEnd)

      // Ignition: the seam flares, then the black splits open along it.
      tl.addLabel("split", weightEnd + 0.15)
        .to(".pl-seam", { scaleY: 3, duration: 0.18, ease: "power2.in" }, "split-=0.18")
        .add(() => onRevealRef.current?.(), "split")
        .to(".pl-top", { yPercent: -100, duration: 1.4, ease: "expo.inOut" }, "split")
        .to(".pl-bottom", { yPercent: 100, duration: 1.4, ease: "expo.inOut" }, "split")
        .to(".pl-seam", { scaleX: 0, autoAlpha: 0, duration: 0.6, ease: "power3.in" }, "split")
        .to(".pl-corner", { yPercent: -110, duration: 0.5, ease: "power3.in" }, "split")
    }, containerRef)

    window.addEventListener("pointerdown", fastForward)
    window.addEventListener("keydown", fastForward)

    return () => {
      ctx.revert()
      window.removeEventListener("pointerdown", fastForward)
      window.removeEventListener("keydown", fastForward)
      clearInterval(scrollInterval)
      clearTimeout(scrollTimeout)
      document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "auto"
      }
    }
  }, [mounted])

  if (!mounted) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-[9999] h-[100dvh] select-none overflow-hidden pointer-events-none"
    >
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-obsidian pointer-events-auto" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-obsidian pointer-events-auto" />

      <div className="pl-seam absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-paper" />

      <div className="absolute inset-x-0 bottom-1/2 mb-[clamp(5rem,13vw,13rem)] flex justify-center overflow-hidden">
        <span
          ref={wordRef}
          className="block font-inter font-light text-[clamp(1.75rem,4.5vw,3.75rem)] leading-[1.1] tracking-[-0.02em] text-paper/80"
        />
      </div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className={WORDMARK_CLASS}>
          {rolls.map((glyphs, i) => (
            <span key={i} className="relative inline-block [clip-path:inset(0_-60%_0_-60%)]">
              <span className="invisible">{WORDMARK[i]}</span>
              <span className="pl-roll absolute left-1/2 top-0 flex flex-col items-center">
                {glyphs.map((g, gi) => (
                  <span key={gi} className="pl-char block" style={{ fontWeight: "var(--wght, 400)" }}>
                    {g}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-5 pb-7 md:px-10 md:pb-9 text-caption uppercase tracking-[0.18em] text-paper/60">
        <span className="overflow-hidden"><span className="pl-corner block">Portfolio</span></span>
        <span className="overflow-hidden"><span ref={counterRef} className="pl-corner block tabular-nums text-paper">000</span></span>
      </div>
    </div>
  )
}
