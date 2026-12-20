"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useLanguage } from "@/components/providers/language-context"
import { ArrowUp, ArrowUpRight, Check, Copy, Github, Linkedin } from "lucide-react"
import { FooterWordmark } from "@/components/footer/footer-wordmark"
import { playSeamReturn } from "@/components/footer/seam-return"

const EMAIL = "ya.hamadouche@gmail.com"
const FOCUS =
  "rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-paper"

export function Footer() {
  const currentYear = new Date().getFullYear()
  const { dictionary, language } = useLanguage()
  const { footerData, navLinks } = dictionary
  const pathname = usePathname()
  const isHomePage = pathname === "/"
  const fr = language === "fr"

  const [copiedEmail, setCopiedEmail] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current)
  }, [])

  const handleCopyEmail = () => {
    if (!navigator.clipboard?.writeText) return
    navigator.clipboard
      .writeText(EMAIL)
      .then(() => {
        setCopiedEmail(true)
        if (copyTimer.current) clearTimeout(copyTimer.current)
        copyTimer.current = setTimeout(() => setCopiedEmail(false), 2000)
      })
      .catch(() => {})
  }

  const handleScrollTop = () => {
    const jumpToTop = () => {
      window.scrollTo({ top: 0, behavior: "auto" })
      document.querySelector<HTMLElement>("header a, header button")?.focus({ preventScroll: true })
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      jumpToTop()
      return
    }
    playSeamReturn(jumpToTop)
  }

  const copyrightText = footerData.copyright.replace("{year}", currentYear.toString())
  const linkClass = `group relative inline-flex w-fit items-center gap-2 py-1 text-felt-gray transition-colors duration-300 hover:text-paper ${FOCUS}`

  return (
    <footer className="relative z-10 flex min-h-[100svh] flex-col justify-between overflow-hidden bg-obsidian pt-24 text-paper md:pt-32">
      <div className="grid grid-cols-1 gap-12 px-5 md:grid-cols-12 md:gap-6 md:px-10">
        <div className="md:col-span-7">
          <a
            href={`mailto:${EMAIL}`}
            className={`group relative inline-block font-inter font-light leading-[1] tracking-[-0.03em] text-[clamp(1.6rem,3.8vw,4.25rem)] text-paper break-all sm:break-normal ${FOCUS}`}
          >
            {EMAIL}
            <span className="absolute -bottom-1 left-0 h-px w-full origin-right scale-x-0 bg-paper transition-transform duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:origin-left group-hover:scale-x-100" />
          </a>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="text-sm text-felt-gray">{footerData.title}</p>
            <button
              type="button"
              onClick={handleCopyEmail}
              className={`inline-flex items-center gap-2 py-1 text-caption uppercase tracking-[0.18em] text-paper/70 transition-colors hover:text-paper ${FOCUS}`}
            >
              {copiedEmail ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span aria-live="polite">
                {copiedEmail ? (fr ? "Copié" : "Copied") : fr ? "Copier l'email" : "Copy email"}
              </span>
            </button>
          </div>
        </div>

        <nav aria-label={fr ? "Pied de page" : "Footer"} className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:col-span-3 md:col-start-8">
          <Link href="/" className={`${linkClass} col-span-2 mb-2 font-semibold text-paper`}>
            {footerData.name}
          </Link>
          {isHomePage ? (
            navLinks.map((link) => (
              <a key={link.id} href={link.href} className={linkClass}>
                {link.name}
              </a>
            ))
          ) : (
            <Link href="/" className={`${linkClass} col-span-2`}>
              {fr ? "Retour au Portfolio" : "Back to Portfolio"}
            </Link>
          )}
        </nav>

        <div className="flex flex-row gap-6 text-sm md:col-span-2 md:flex-col md:items-end md:gap-1">
          <a href="https://github.com/yacine20005" target="_blank" rel="noopener noreferrer" className={linkClass}>
            <Github className="h-4 w-4" />
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
          <a href="https://linkedin.com/in/yacine-hamadouche" target="_blank" rel="noopener noreferrer" className={linkClass}>
            <Linkedin className="h-4 w-4" />
            <span>LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
          <a href="/whoami" className={linkClass}>
            <span>whoami</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>

      <div className="mt-20">
        <FooterWordmark />
        <div className="flex flex-col gap-4 px-5 pb-6 pt-5 text-caption uppercase tracking-[0.18em] text-paper/50 md:flex-row md:items-center md:justify-between md:px-10 md:pb-8">
          <p suppressHydrationWarning>{copyrightText}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/mentions-legales" className={`py-1 transition-colors hover:text-paper ${FOCUS}`}>
              {fr ? "Mentions légales" : "Legal notice"}
            </Link>
            <Link href="/politique-de-confidentialite" className={`py-1 transition-colors hover:text-paper ${FOCUS}`}>
              {fr ? "Confidentialité" : "Privacy policy"}
            </Link>
            <button
              type="button"
              onClick={handleScrollTop}
              className={`group inline-flex items-center gap-2 py-1 uppercase tracking-[0.18em] text-paper ${FOCUS}`}
            >
              <span>{fr ? "Retour en haut" : "Back to top"}</span>
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:-translate-y-1" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
