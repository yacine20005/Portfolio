"use client"

import React, { useEffect, useRef } from "react"
import { gsap } from "gsap"

const WORD = "YACINE"
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const ROLL = 12

// Deterministic so server and client render the same reels.
function reelFor(letter: string, index: number) {
  let seed = (index + 1) * 7919
  const glyphs: string[] = []
  for (let k = 0; k < ROLL - 1; k++) {
    seed = (seed * 16807) % 2147483647
    glyphs.push(GLYPHS[seed % GLYPHS.length])
  }
  return [...glyphs, letter]
}

const REELS = WORD.split("").map(reelFor)

/**
 * Closing bookend of the preloader: the seam draws across, then the wordmark
 * spins up out of it, reel by reel, driven by the last viewport of scroll.
 * Without JS (or with reduced motion) the reels rest on the final letters.
 */
export function FooterWordmark() {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const footer = root.closest("footer") ?? root
    const reels = gsap.utils.toArray<HTMLElement>(".ft-reel", root)
    const slots = gsap.utils.toArray<HTMLElement>(".ft-slot", root)
    const seam = root.querySelector<HTMLElement>(".ft-seam")

    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } })
      tl.fromTo(seam, { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power2.inOut" }, 0)
        .fromTo(
          reels,
          { yPercent: ((ROLL - 1) / ROLL) * 100 },
          { yPercent: 0, duration: 0.72, stagger: 0.035, ease: "power2.out" },
          0.1
        )
        .fromTo(slots, { "--w0": 100 }, { "--w0": 400, duration: 0.72, stagger: 0.035, ease: "power1.in" }, 0.1)
        .to(seam, { scaleY: 3, duration: 0.03, ease: "power2.in" }, ">-0.03")
        .to(seam, { scaleY: 1, duration: 0.05, ease: "power2.out" })

      // Progress is read live from layout rather than precomputed trigger
      // positions, so content loading above the footer can never desync it.
      const state = { p: 0 }
      const scrub = gsap.quickTo(state, "p", {
        duration: 0.7,
        ease: "power3.out",
        onUpdate: () => {
          tl.progress(state.p)
        },
      })
      const measure = () => {
        const top = root.getBoundingClientRect().top
        const span = footer.getBoundingClientRect().bottom - top
        return gsap.utils.clamp(0, 1, (window.innerHeight - top) / Math.max(span, 1))
      }
      const onScroll = () => scrub(measure())

      state.p = measure()
      tl.progress(state.p)

      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener("scroll", onScroll, { passive: true })
          window.addEventListener("resize", onScroll)
        } else {
          window.removeEventListener("scroll", onScroll)
          window.removeEventListener("resize", onScroll)
        }
        onScroll()
      })
      io.observe(root)

      return () => {
        io.disconnect()
        window.removeEventListener("scroll", onScroll)
        window.removeEventListener("resize", onScroll)
        tl.kill()
      }
    })

    mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
      const setters = slots.map((s) => gsap.quickTo(s, "--wh", { duration: 0.6, ease: "power3.out" }))
      let rafId: number | null = null
      let px = -9999
      let py = -9999

      const apply = () => {
        rafId = null
        const radius = Math.max(window.innerWidth * 0.2, 200)
        slots.forEach((s, i) => {
          const r = s.getBoundingClientRect()
          const dx = px - (r.left + r.width / 2)
          const dy = (py - (r.top + r.height / 2)) * 1.4
          const f = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
          setters[i](500 * f * f)
        })
      }
      const onMove = (e: PointerEvent) => {
        px = e.clientX
        py = e.clientY
        if (rafId === null) rafId = requestAnimationFrame(apply)
      }
      const onLeave = () => {
        px = py = -9999
        if (rafId === null) rafId = requestAnimationFrame(apply)
      }
      footer.addEventListener("pointermove", onMove as EventListener)
      footer.addEventListener("pointerleave", onLeave)
      return () => {
        footer.removeEventListener("pointermove", onMove as EventListener)
        footer.removeEventListener("pointerleave", onLeave)
        if (rafId !== null) cancelAnimationFrame(rafId)
      }
    })

    return () => mm.revert()
  }, [])

  return (
    <div ref={rootRef} aria-hidden="true" className="relative select-none">
      <div className="flex justify-center px-2 font-inter leading-[0.76] tracking-[-0.035em] text-[clamp(4.5rem,26.5vw,36rem)] text-paper whitespace-nowrap">
        {REELS.map((glyphs, i) => (
          <span
            key={i}
            className="ft-slot relative inline-block [clip-path:inset(0_-12%_0_-12%)]"
            style={{ fontWeight: "calc(var(--w0, 400) + var(--wh, 0))" }}
          >
            <span className="invisible">{WORD[i]}</span>
            <span className="ft-reel absolute inset-x-0 bottom-0 flex flex-col items-center will-change-transform">
              {glyphs.map((g, gi) => (
                <span key={gi} className="block">
                  {g}
                </span>
              ))}
            </span>
          </span>
        ))}
      </div>
      <div className="ft-seam mt-[clamp(0.5rem,1.2vw,1.25rem)] h-px w-full origin-center bg-paper" />
    </div>
  )
}
