"use client"

import React, { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import Lenis from "lenis"

function scrollElementIntoView(targetElement: HTMLElement, lenis: Lenis | null, immediate = false) {
  const headerHeight = document.querySelector("header")?.offsetHeight || 0
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(targetElement, {
      offset: -headerHeight - 16,
      immediate,
    })
  } else {
    const offsetPosition = targetElement.getBoundingClientRect().top + window.scrollY - headerHeight - 16
    window.scrollTo({
      top: offsetPosition,
      behavior: immediate ? "auto" : "smooth",
    })
  }
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null)
  const scrollTriggerRef = useRef<typeof import("gsap/ScrollTrigger").ScrollTrigger | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let rafId: number | null = null
    let cancelled = false

    const initiallyStopped = document.documentElement.classList.contains("lenis-stopped")

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.5,
    })

    if (initiallyStopped) {
      lenis.stop()
    }

    lenisRef.current = lenis

    function raf(time: number) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }

    rafId = requestAnimationFrame(raf)

    const onScrollTriggerRefresh = () => {
      lenis.resize()
    }

    import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
      if (cancelled) return
      ScrollTrigger.config({ ignoreMobileResize: true })
      scrollTriggerRef.current = ScrollTrigger
      ScrollTrigger.addEventListener("refresh", onScrollTriggerRefresh)
    })

    lenis.on("scroll", () => {
      scrollTriggerRef.current?.update()
    })

    const observer = new MutationObserver(() => {
      if (document.documentElement.classList.contains("lenis-stopped")) {
        lenis.stop()
      } else {
        lenis.start()
      }
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })

    return () => {
      cancelled = true
      scrollTriggerRef.current?.removeEventListener("refresh", onScrollTriggerRefresh)
      scrollTriggerRef.current = null
      observer.disconnect()
      lenis.destroy()
      lenisRef.current = null
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  useEffect(() => {
    lenisRef.current?.resize()

    let pollInterval: ReturnType<typeof setInterval> | null = null
    let settleTimer: ReturnType<typeof setTimeout> | null = null
    let finalizeTimer: ReturnType<typeof setTimeout> | null = null
    let activeRefreshCb: (() => void) | null = null
    let stopFollowListeners: (() => void) | null = null

    const clearPending = () => {
      if (pollInterval !== null) {
        clearInterval(pollInterval)
        pollInterval = null
      }
      if (settleTimer !== null) {
        clearTimeout(settleTimer)
        settleTimer = null
      }
      if (finalizeTimer !== null) {
        clearTimeout(finalizeTimer)
        finalizeTimer = null
      }
      if (activeRefreshCb) {
        scrollTriggerRef.current?.removeEventListener("refresh", activeRefreshCb)
        activeRefreshCb = null
      }
      stopFollowListeners?.()
      stopFollowListeners = null
    }

    const handleAnchorClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!anchor) return
      const href = anchor.getAttribute("href")
      if (!href || href === "#") return
      const targetElement = document.getElementById(href.slice(1))
      if (!targetElement) return

      e.preventDefault()
      scrollElementIntoView(targetElement, lenisRef.current, false)
      window.history.replaceState(null, "", window.location.pathname)
    }

    const followHashTarget = (targetId: string) => {
      let userInteracted = false
      const onUserInteract = () => {
        userInteracted = true
        clearPending()
      }
      window.addEventListener("wheel", onUserInteract, { passive: true })
      window.addEventListener("touchstart", onUserInteract, { passive: true })
      window.addEventListener("keydown", onUserInteract)
      stopFollowListeners = () => {
        window.removeEventListener("wheel", onUserInteract)
        window.removeEventListener("touchstart", onUserInteract)
        window.removeEventListener("keydown", onUserInteract)
      }

      const align = () => {
        if (userInteracted) return
        const el = document.getElementById(targetId)
        if (!el) return
        scrollElementIntoView(el, lenisRef.current, false)
      }

      scrollTriggerRef.current?.refresh()
      align()

      activeRefreshCb = align
      scrollTriggerRef.current?.addEventListener("refresh", activeRefreshCb)

      settleTimer = setTimeout(() => {
        if (scrollTriggerRef.current) {
          scrollTriggerRef.current.refresh()
        } else {
          align()
        }
      }, 350)

      finalizeTimer = setTimeout(() => {
        if (!userInteracted && window.location.hash === `#${targetId}`) {
          window.history.replaceState(null, "", window.location.pathname)
        }
        clearPending()
      }, 900)
    }

    const scrollToHashTarget = () => {
      const hash = window.location.hash
      if (!hash) return

      clearPending()
      const targetId = hash.slice(1)

      if (document.getElementById(targetId)) {
        followHashTarget(targetId)
        return
      }

      let attempts = 0
      pollInterval = setInterval(() => {
        attempts++
        if (document.getElementById(targetId)) {
          if (pollInterval !== null) {
            clearInterval(pollInterval)
            pollInterval = null
          }
          followHashTarget(targetId)
        } else if (attempts > 40) {
          clearPending()
        }
      }, 50)
    }

    const timeoutId = setTimeout(scrollToHashTarget, 100)
    document.addEventListener("click", handleAnchorClick)
    window.addEventListener("hashchange", scrollToHashTarget)

    return () => {
      clearTimeout(timeoutId)
      clearPending()
      document.removeEventListener("click", handleAnchorClick)
      window.removeEventListener("hashchange", scrollToHashTarget)
    }
  }, [pathname])

  return <>{children}</>
}
