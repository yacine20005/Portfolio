"use client"

import React, { useLayoutEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { arriveOnProject, leaveProject } from "@/components/transitions/project-transition"

interface ProjectPreloaderProps {
  icon: React.ReactNode
  accentColor: string
  title: string
  /** The page's <main>; its <h1> is where the title letters land. */
  mainRef: React.RefObject<HTMLElement | null>
}

/**
 * Plays the arrival on a project page: either finishes the cover started from the
 * homepage, or (direct load) draws the color field from scratch, then opens it onto the page.
 */
export function ProjectPreloader({ icon, accentColor, title, mainRef }: ProjectPreloaderProps) {
  const iconRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const mounted = useRef(false)

  useLayoutEffect(() => {
    mounted.current = true
    arriveOnProject({
      href: pathname,
      accent: accentColor,
      title,
      iconSource: iconRef.current,
      main: mainRef.current,
    })
    return () => {
      mounted.current = false
      // Strict Mode remounts synchronously; only a real unmount tears the overlay down.
      queueMicrotask(() => {
        if (!mounted.current) leaveProject(pathname)
      })
    }
  }, [pathname, accentColor, title, mainRef])

  return (
    <div ref={iconRef} aria-hidden="true" hidden>
      {icon}
    </div>
  )
}
