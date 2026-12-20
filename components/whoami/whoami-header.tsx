"use client"

import React, { useEffect, useState, useSyncExternalStore } from "react"
import { ArrowUpRight, Menu, Pause, Play, Volume2, VolumeX, X } from "lucide-react"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import { whoamiSound } from "@/lib/whoami/sound-engine"
import { WHOAMI_DATA } from "@/lib/whoami-data"

const noopSubscribe = () => () => {}

function getPortfolioHref(): string {
  return window.location.hostname.startsWith("whoami.")
    ? WHOAMI_DATA.identity.portfolioUrlProd
    : "/"
}

function getServerPortfolioHref(): string {
  return "/"
}

interface WhoamiHeaderProps {
  activeSection: string
  onCobalt?: boolean
}

export function WhoamiHeader({ activeSection, onCobalt = false }: WhoamiHeaderProps) {
  const { language, setLanguage } = useLanguage()
  const { paused, togglePaused, soundEnabled, toggleSound } = useWhoamiMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const portfolioHref = useSyncExternalStore(
    noopSubscribe,
    getPortfolioHref,
    getServerPortfolioHref
  )
  const fr = language === "fr"

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  const navItems = [
    { id: "qui", label: fr ? "Identité" : "Identity" },
    { id: "garage", label: fr ? "Garage" : "Garage" },
    { id: "reves", label: fr ? "Rêves" : "Dreams" },
    { id: "culture", label: fr ? "Culture" : "Culture" },
  ]

  const fg = onCobalt ? "text-[#F5F5F3]" : "text-[#0D0D0F]"
  const fgMuted = onCobalt
    ? "text-[#F5F5F3]/75 hover:text-[#F5F5F3]"
    : "text-[#4B4B50] hover:text-[#0D0D0F]"
  const surfaceBg = onCobalt ? "bg-[#0032DB]" : "bg-[#F5F5F3]"

  const handleSoundToggle = () => {
    const next = !soundEnabled
    toggleSound()
    if (next && !paused) {
      whoamiSound.playTick()
    }
  }

  return (
    <>
      <a href="#main-content" className="w-skip-link">
        {fr ? "Aller au contenu" : "Skip to content"}
      </a>

      <header
        data-theme={onCobalt ? "cobalt" : undefined}
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${surfaceBg}`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10">
          <a
            href="#identite"
            className={`w-action-link inline-flex min-h-[44px] items-center text-[15px] font-semibold tracking-[-0.02em] ${fg}`}
          >
            {WHOAMI_DATA.identity.handle}
          </a>

          <nav
            aria-label={fr ? "Navigation principale" : "Primary navigation"}
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`w-action-link inline-flex min-h-[44px] items-center text-[15px] ${
                    isActive
                      ? `${fg} font-semibold underline decoration-2 underline-offset-8`
                      : fgMuted
                  }`}
                >
                  {item.label}
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-2 md:gap-4">
            <button
              type="button"
              onClick={handleSoundToggle}
              aria-pressed={soundEnabled}
              aria-label={
                soundEnabled
                  ? fr
                    ? "Couper le son"
                    : "Mute sound"
                  : fr
                    ? "Activer le son"
                    : "Enable sound"
              }
              className={`w-action-link inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 text-[14px] ${
                soundEnabled ? (onCobalt ? "font-semibold text-[#F5F5F3]" : "font-semibold text-[#0032DB]") : fgMuted
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{fr ? "Son" : "Sound"}</span>
            </button>

            <button
              type="button"
              onClick={togglePaused}
              aria-label={
                paused
                  ? fr
                    ? "Relancer les animations"
                    : "Resume animations"
                  : fr
                    ? "Mettre en pause les animations"
                    : "Pause animations"
              }
              className={`w-action-link inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 text-[14px] ${fgMuted}`}
            >
              {paused ? (
                <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {paused ? (fr ? "Lire" : "Play") : "Pause"}
              </span>
            </button>

            <div
              role="group"
              aria-label={fr ? "Langue" : "Language"}
              className="flex items-center gap-1.5 text-[14px]"
            >
              <button
                type="button"
                onClick={() => setLanguage("fr")}
                aria-pressed={language === "fr"}
                className={`w-action-link min-h-[44px] px-1 ${
                  language === "fr" ? `${fg} font-semibold` : fgMuted
                }`}
              >
                Fr
              </button>
              <span className={`opacity-35 ${fg}`} aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={`w-action-link min-h-[44px] px-1 ${
                  language === "en" ? `${fg} font-semibold` : fgMuted
                }`}
              >
                En
              </button>
            </div>

            <a
              href={portfolioHref}
              className={`w-action-link hidden min-h-[44px] items-center gap-1 text-[15px] font-medium md:inline-flex ${
                onCobalt
                  ? "text-[#F5F5F3] hover:opacity-80"
                  : "text-[#0032DB] hover:text-[#0D0D0F]"
              }`}
            >
              <span>Portfolio</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="whoami-menu"
              aria-label={
                menuOpen
                  ? fr
                    ? "Fermer le menu"
                    : "Close menu"
                  : fr
                    ? "Ouvrir le menu"
                    : "Open menu"
              }
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center md:hidden ${fg}`}
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <div
        id="whoami-menu"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={`fixed inset-0 z-30 flex flex-col justify-between bg-[#0D0D0F] px-6 pb-10 pt-28 text-[#F5F5F3] transition-opacity duration-300 md:hidden ${
          menuOpen ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"
        }`}
      >
        <nav aria-label={fr ? "Menu mobile" : "Mobile menu"} className="flex flex-col gap-5">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => setMenuOpen(false)}
              className="text-[clamp(2.25rem,11vw,3.5rem)] font-bold leading-none tracking-[-0.03em] text-[#F5F5F3]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href={portfolioHref}
          onClick={() => setMenuOpen(false)}
          className="inline-flex min-h-[52px] w-fit items-center gap-2 bg-[#0032DB] px-6 text-base font-medium text-[#F5F5F3]"
        >
          <span>{fr ? "Ouvrir le portfolio pro" : "Open main portfolio"}</span>
          <ArrowUpRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </a>
      </div>
    </>
  )
}
