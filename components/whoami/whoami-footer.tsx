"use client"

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react"
import { useLanguage } from "@/components/providers/language-context"
import { useWhoamiMotion } from "@/components/whoami/motion-context"
import {
  buildWordmarkGrid,
  CELL_W_RATIO,
  renderWordmarkAscii,
  type WordmarkGrid,
  type WordmarkShockwave,
} from "@/lib/whoami/ascii-engine"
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

export function WhoamiFooter() {
  const { language } = useLanguage()
  const { paused, soundEnabled } = useWhoamiMotion()
  const fr = language === "fr"

  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const footerRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gridRef = useRef<WordmarkGrid | null>(null)
  const pointerRef = useRef({ x: -999, y: -999 })
  const shockwavesRef = useRef<WordmarkShockwave[]>([])
  const condenseRef = useRef(1)
  const isVisibleRef = useRef(true)

  const portfolioHref = useSyncExternalStore(
    noopSubscribe,
    getPortfolioHref,
    getServerPortfolioHref
  )

  const activeSocials = [
    ...WHOAMI_DATA.links.confirmed,
    ...WHOAMI_DATA.links.optionalSocials.filter((s) => Boolean(s.url)),
  ]

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const footer = footerRef.current
    if (!canvas || !footer) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let cellHeight = 10
    let rafId = 0
    let lastTime = 0
    let elapsed = 0

    const measureCondense = () => {
      if (paused) {
        condenseRef.current = 1
        return
      }
      const rect = footer.getBoundingClientRect()
      const total = Math.max(1, rect.height * 0.72)
      const entered = window.innerHeight - rect.top
      condenseRef.current = Math.max(0, Math.min(1, entered / total))
    }

    const buildGrid = () => {
      const cols = Math.floor(width / (cellHeight * CELL_W_RATIO))
      const rows = Math.floor(height / cellHeight)
      gridRef.current = buildWordmarkGrid(WHOAMI_DATA.identity.asciiSignature, cols, rows)
    }

    const draw = () => {
      if (!width || !height || !gridRef.current) return
      renderWordmarkAscii({
        ctx,
        width,
        height,
        cellHeight,
        grid: gridRef.current,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
        time: elapsed,
        paused,
        condense: condenseRef.current,
        shockwaves: shockwavesRef.current,
      })
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      cellHeight = Math.max(4.4, Math.min(11.5, width / 108))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      buildGrid()
      measureCondense()
      draw()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true
        if (isVisibleRef.current && !paused && rafId === 0) {
          lastTime = 0
          rafId = requestAnimationFrame(loop)
        }
      },
      { threshold: 0.02 }
    )
    visObserver.observe(footer)

    document.fonts?.ready.then(() => {
      if (width && height) {
        buildGrid()
        draw()
      }
    })

    resize()

    const loop = (now: number) => {
      if (!isVisibleRef.current || paused) {
        rafId = 0
        return
      }
      if (lastTime === 0) lastTime = now
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      elapsed += dt

      if (shockwavesRef.current.length > 0) {
        shockwavesRef.current = shockwavesRef.current
          .map((sw) => ({ ...sw, age: sw.age + dt }))
          .filter((sw) => sw.age < 1.2)
      }

      measureCondense()
      draw()
      rafId = requestAnimationFrame(loop)
    }

    if (!paused) {
      rafId = requestAnimationFrame(loop)
    }

    return () => {
      resizeObserver.disconnect()
      visObserver.disconnect()
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [paused])

  const handleCopyEmail = () => {
    if (!navigator.clipboard?.writeText) return
    navigator.clipboard
      .writeText(WHOAMI_DATA.links.email)
      .then(() => {
        setCopied(true)
        if (soundEnabled && !paused) whoamiSound.playTick()
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {})
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointerRef.current.x = e.clientX - rect.left
    pointerRef.current.y = e.clientY - rect.top
  }

  const handlePointerLeave = () => {
    pointerRef.current.x = -999
    pointerRef.current.y = -999
  }

  const handleWordmarkBlast = (e: React.PointerEvent<HTMLDivElement>) => {
    if (paused) return
    const rect = e.currentTarget.getBoundingClientRect()
    shockwavesRef.current.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      age: 0,
    })
    if (shockwavesRef.current.length > 4) shockwavesRef.current.shift()
    if (soundEnabled) whoamiSound.playShockwave()
  }

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: paused ? "auto" : "smooth" })
  }

  return (
    <footer
      ref={footerRef}
      id="liens"
      className="scroll-mt-16 overflow-x-clip bg-[#EAEAE6] px-5 pt-24 pb-14 text-[#0D0D0F] md:px-10 md:pt-32 md:pb-16"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div className="space-y-4">
            <h2 className="text-[clamp(2rem,4vw,3.4rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
              {WHOAMI_DATA.questions.contact[language]}
            </h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href={`mailto:${WHOAMI_DATA.links.email}`}
                className="break-all text-[clamp(1.2rem,2.4vw,2.1rem)] font-medium tracking-[-0.02em] text-[#0D0D0F] underline decoration-[#0D0D0F]/30 underline-offset-8 transition-colors hover:text-[#0032DB] hover:decoration-[#0032DB] sm:break-normal"
              >
                {WHOAMI_DATA.links.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="w-action-link inline-flex min-h-[44px] items-center gap-2 text-[14px] font-medium text-[#4B4B50] hover:text-[#0032DB]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#0032DB]" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span aria-live="polite">
                  {copied ? (fr ? "Copié" : "Copied") : fr ? "Copier" : "Copy"}
                </span>
              </button>
            </div>
          </div>

          <nav
            aria-label={fr ? "Liens sociaux" : "Social links"}
            className="flex flex-wrap items-center gap-6"
          >
            {activeSocials.map((social) => (
              <a
                key={social.id}
                href={social.url!}
                target="_blank"
                rel="noopener noreferrer"
                className="w-action-link group inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-[#0D0D0F] hover:text-[#0032DB]"
              >
                <span>{social.label}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
            ))}
          </nav>
        </div>

        {/* Click/tap radial ASCII shockwave signature */}
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handleWordmarkBlast}
          className="mt-12 h-[96px] w-full cursor-pointer sm:h-[168px] md:mt-16 md:h-[250px]"
          style={{ touchAction: "pan-y" }}
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={WHOAMI_DATA.identity.asciiSignature}
            className="block h-full w-full"
          />
        </div>

        <p className="mt-2 text-center text-[13px] text-[#4B4B50]">
          {fr
            ? "Clique ou tape sur la signature pour déclencher une onde de choc."
            : "Click or tap the signature to trigger a shockwave."}
        </p>

        {/* Discreet closing line staying fully inside whoami's stone + cobalt palette */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <a
            href={portfolioHref}
            className="w-action-link group inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-[#0032DB] hover:text-[#0D0D0F]"
          >
            <span>
              {fr
                ? "Portfolio pro : yacine-hamadouche.me"
                : "Main portfolio: yacine-hamadouche.me"}
            </span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </a>

          <button
            type="button"
            onClick={handleBackToTop}
            className="w-action-link group inline-flex min-h-[44px] items-center gap-2 text-[14px] text-[#4B4B50] hover:text-[#0D0D0F]"
          >
            <span>{fr ? "Haut de page" : "Back to top"}</span>
            <ArrowUp
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </footer>
  )
}
