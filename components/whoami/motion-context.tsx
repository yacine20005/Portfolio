"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"

interface WhoamiMotionContextValue {
  paused: boolean
  prefersReducedMotion: boolean
  soundEnabled: boolean
  togglePaused: () => void
  setPaused: (next: boolean) => void
  toggleSound: () => void
}

const WhoamiMotionContext = createContext<WhoamiMotionContextValue | undefined>(undefined)

export function WhoamiMotionProvider({ children }: { children: React.ReactNode }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [manualPaused, setManualPaused] = useState<boolean | null>(null)
  const [soundEnabled, setSoundEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setPrefersReducedMotion(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  const paused = manualPaused ?? prefersReducedMotion

  const togglePaused = useCallback(() => {
    setManualPaused((prev) => !(prev ?? prefersReducedMotion))
  }, [prefersReducedMotion])

  const setPaused = useCallback((next: boolean) => {
    setManualPaused(next)
  }, [])

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev)
  }, [])

  return (
    <WhoamiMotionContext.Provider
      value={{
        paused,
        prefersReducedMotion,
        soundEnabled,
        togglePaused,
        setPaused,
        toggleSound,
      }}
    >
      {children}
    </WhoamiMotionContext.Provider>
  )
}

export function useWhoamiMotion() {
  const ctx = useContext(WhoamiMotionContext)
  if (!ctx) {
    throw new Error("useWhoamiMotion must be used within WhoamiMotionProvider")
  }
  return ctx
}
