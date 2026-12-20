"use client"

import type React from "react"
import { useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { clearReturnPoint, coverAndNavigate, peekReturnPoint, rememberReturnPoint } from "@/components/transitions/project-transition"

/**
 * Click handler for project links inside a `.cinema-panel`: plays the cover
 * transition, then navigates. Modified clicks keep the browser's default behavior.
 */
export function useProjectLinkTransition() {
  const router = useRouter()

  // Back from a project: once the pinned sections are rebuilt, land on the same panel.
  useEffect(() => {
    const point = peekReturnPoint()
    if (!point) {
      clearReturnPoint()
      return
    }
    const root = document.documentElement
    let userMoved = false
    let pending = 0
    const restore = () => {
      cancelAnimationFrame(pending)
      const anchor = document.getElementById(point.anchorId)
      if (userMoved || !anchor) return
      // Lenis may still be gliding with momentum from the project page; let it settle first.
      if (root.classList.contains("lenis-scrolling")) {
        pending = requestAnimationFrame(restore)
        return
      }
      window.scrollTo(0, anchor.getBoundingClientRect().top + window.scrollY + point.offset)
    }
    const stopRestoring = () => (userMoved = true)
    window.addEventListener("wheel", stopRestoring, { passive: true })
    window.addEventListener("touchstart", stopRestoring, { passive: true })
    window.addEventListener("keydown", stopRestoring)
    // Sections above may still grow (fonts, images): follow each refresh for a moment.
    ScrollTrigger.addEventListener("refresh", restore)
    const stopAt = window.setTimeout(cleanup, 2000)
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        clearReturnPoint()
        ScrollTrigger.refresh()
        restore()
      })
    })
    function cleanup() {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      window.clearTimeout(stopAt)
      ScrollTrigger.removeEventListener("refresh", restore)
      window.removeEventListener("wheel", stopRestoring)
      window.removeEventListener("touchstart", stopRestoring)
      window.removeEventListener("keydown", stopRestoring)
    }
    return cleanup
  }, [])

  return useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, accent: string) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = e.currentTarget
      if (link.target && link.target !== "_self") return
      const panel = link.closest<HTMLElement>(".cinema-panel")
      const href = link.getAttribute("href")
      if (!panel || !href) return

      e.preventDefault()
      link.blur()
      router.prefetch(href)
      rememberReturnPoint(panel.closest("section"))
      const titleEl = panel.querySelector<HTMLElement>("h3")
      coverAndNavigate({
        href,
        accent,
        title: titleEl?.getAttribute("aria-label") ?? link.textContent ?? "",
        glyphs: Array.from(panel.querySelectorAll<HTMLElement>(".cinema-char")),
        titleEl,
        iconEl: panel.querySelector<HTMLElement>(".cinema-icon"),
        origin: e.detail > 0 ? { x: e.clientX, y: e.clientY } : null,
        navigate: (to) => router.push(to),
      })
    },
    [router]
  )
}
