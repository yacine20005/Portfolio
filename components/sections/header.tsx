"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { useLanguage } from "@/components/providers/language-context"
import { LanguageToggle } from "@/components/ui/language-toggle"
import { ArrowLeft } from "lucide-react"

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpenPathname, setMenuOpenPathname] = useState<string | null>(null)
  const { dictionary, language } = useLanguage()
  const { navLinks } = dictionary
  const pathname = usePathname()
  const isHomePage = pathname === "/"
  const menuOpen = menuOpenPathname === pathname

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const html = document.documentElement
    const wasStopped = html.classList.contains("lenis-stopped")
    const prevOverflow = document.body.style.overflow

    html.classList.add("lenis-stopped")
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpenPathname(null)
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      if (!wasStopped) html.classList.remove("lenis-stopped")
      document.body.style.overflow = prevOverflow
    }
  }, [menuOpen])

  const closeMenu = () => setMenuOpenPathname(null)

  const linkClass =
    "text-caption font-inter font-normal text-felt-gray hover:text-paper transition-colors duration-[0.4s] ease-out py-2 min-h-[44px] inline-flex items-center"

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-[0.8s] ease-signature ${
          scrolled
            ? "bg-obsidian/95 backdrop-blur-md py-3"
            : "bg-transparent py-5"
        }`}
      >
        <div className="mx-auto flex items-center justify-between px-5 md:px-10 max-w-[1078px]">
          <Link
            href="/"
            onClick={closeMenu}
            className="text-base font-inter font-normal text-paper hover:text-felt-gray transition-colors duration-[0.4s] ease-out tracking-tight py-2 min-h-[44px] inline-flex items-center"
          >
            Yacine._
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            {isHomePage ? (
              navLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={closeMenu}
                  className={linkClass}
                >
                  {link.name}
                </a>
              ))
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-caption font-inter font-medium text-paper bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] hover:border-white/30 transition-all duration-300 shadow-sm min-h-[44px]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{language === "fr" ? "Retour au Portfolio" : "Back to Portfolio"}</span>
              </Link>
            )}
            <a href="/whoami" className={linkClass}>
              whoami
            </a>
            <LanguageToggle />
          </nav>

          <button
            onClick={() => setMenuOpenPathname(menuOpen ? null : pathname)}
            className="md:hidden flex flex-col items-center justify-center gap-[5px] p-3 -mr-3 min-h-[44px] min-w-[44px]"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span
              className={`block w-5 h-px bg-felt-gray transition-all duration-[0.4s] ease-signature ${
                menuOpen ? "rotate-45 translate-y-[3px]" : ""
              }`}
            />
            <span
              className={`block w-5 h-px bg-felt-gray transition-all duration-[0.4s] ease-signature ${
                menuOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`block w-5 h-px bg-felt-gray transition-all duration-[0.4s] ease-signature ${
                menuOpen ? "-rotate-45 -translate-y-[3px]" : ""
              }`}
            />
          </button>
        </div>
      </header>

      <div
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={`fixed inset-0 z-30 bg-obsidian/[0.98] backdrop-blur-sm flex flex-col items-center justify-center gap-8 transition-all duration-[0.6s] ease-signature md:hidden ${
          menuOpen
            ? "visible opacity-100 pointer-events-auto"
            : "invisible opacity-0 pointer-events-none"
        }`}
      >
        {isHomePage ? (
          navLinks.map((link, i) => (
            <a
              key={link.id}
              href={link.href}
              onClick={closeMenu}
              className="text-2xl font-inter font-light text-felt-gray hover:text-paper transition-colors duration-[0.4s] ease-out"
              style={{
                transitionDelay: menuOpen ? `${i * 0.05}s` : "0s",
              }}
            >
              {link.name}
            </a>
          ))
        ) : (
          <Link
            href="/"
            onClick={closeMenu}
            className="text-2xl font-inter font-light text-felt-gray hover:text-paper transition-colors duration-[0.4s] ease-out"
          >
            {language === "fr" ? "← Retour au Portfolio" : "← Back to Portfolio"}
          </Link>
        )}

        <div className="flex flex-col items-center gap-6 mt-4">
          <a
            href="/whoami"
            onClick={closeMenu}
            className="text-lg font-inter font-light text-felt-gray hover:text-paper transition-colors duration-[0.4s] ease-out"
          >
            whoami
          </a>
          <a
            href="mailto:ya.hamadouche@gmail.com"
            onClick={closeMenu}
            className="ghost-pill"
          >
            {language === "fr" ? "Me contacter" : "Get in touch"}
          </a>
          <LanguageToggle />
        </div>
      </div>
    </>
  )
}
