"use client"

import React, { useEffect, useState } from "react"
import Lenis from "lenis"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { WhoamiHeader } from "@/components/whoami/whoami-header"
import { WhoamiHero } from "@/components/whoami/whoami-hero"
import { WhoamiIdentity } from "@/components/whoami/whoami-identity"
import { WhoamiGarage } from "@/components/whoami/whoami-garage"
import { WhoamiDreams } from "@/components/whoami/whoami-dreams"
import { WhoamiCulture } from "@/components/whoami/whoami-culture"
import { WhoamiFooter } from "@/components/whoami/whoami-footer"
import { useWhoamiMotion } from "@/components/whoami/motion-context"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

export function WhoamiPageClient() {
  const { paused } = useWhoamiMotion()
  const [activeSection, setActiveSection] = useState("identite")
  const [onCobalt, setOnCobalt] = useState(false)

  // Weighted smooth wheel scroll on desktop only. Touch scroll stays native.
  useEffect(() => {
    if (paused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (!window.matchMedia("(pointer: fine)").matches) return

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      orientation: "vertical",
    })

    lenis.on("scroll", () => {
      ScrollTrigger.update()
    })

    const onRefresh = () => lenis.resize()
    ScrollTrigger.addEventListener("refresh", onRefresh)

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      ScrollTrigger.removeEventListener("refresh", onRefresh)
      cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [paused])

  // Track active nav section & switch fixed header cleanly into Cobalt while over Dreams.
  useEffect(() => {
    const ids = ["identite", "qui", "garage", "reves", "culture", "liens"]
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id)
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.05, 0.25, 0.5] }
    )

    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    const onScroll = () => {
      const dreams = document.getElementById("reves")
      if (!dreams) return
      const rect = dreams.getBoundingClientRect()
      setOnCobalt(rect.top <= 65 && rect.bottom > 96)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  return (
    <div className="min-h-[100svh] bg-[#F5F5F3] text-[#0D0D0F]">
      <WhoamiHeader activeSection={activeSection} onCobalt={onCobalt} />

      <main id="main-content">
        <WhoamiHero />
        <WhoamiIdentity />
        <WhoamiGarage />
        <WhoamiDreams />
        <WhoamiCulture />
      </main>

      <WhoamiFooter />
    </div>
  )
}
