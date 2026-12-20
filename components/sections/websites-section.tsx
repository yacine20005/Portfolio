"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight } from "lucide-react"
import { useLanguage } from "@/components/providers/language-context"
import { Chars } from "@/components/ui/split-chars"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const LIVE_QUERY = "(prefers-reduced-motion: no-preference) and (min-width: 768px) and (min-height: 640px)"
const STATIC_QUERY =
  "(prefers-reduced-motion: no-preference) and (max-width: 767.98px), (prefers-reduced-motion: no-preference) and (max-height: 639.98px)"

const START_SCALE = 0.36
const END_SCALE = 0.5

const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "")

export function WebsitesSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const { dictionary, language } = useLanguage()
  const { websitesData } = dictionary
  const sites = websitesData.projects
  const fr = language === "fr"

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(section)
      gsap.fromTo(
        q(".ws-head-char"),
        { "--wght": 100, yPercent: 60, autoAlpha: 0 },
        {
          "--wght": 400,
          yPercent: 0,
          autoAlpha: 1,
          duration: 1.1,
          stagger: 0.035,
          ease: "power3.out",
          scrollTrigger: { trigger: q(".ws-head")[0], start: "top 85%", toggleActions: "play none none reverse" },
        },
      )
    })

    mm.add(LIVE_QUERY, () => {
      section.dataset.ws = "live"
      const refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh())
      const cleanups: Array<() => void> = []

      section.querySelectorAll<HTMLElement>(".ws-scene").forEach((scene) => {
        const q = gsap.utils.selector(scene)
        const win = q(".ws-window")[0] as HTMLElement
        const view = q(".ws-view")[0] as HTMLElement
        const shot = q(".ws-shot")[0] as HTMLImageElement
        const urlChars = q(".ws-url-char")
        const travel = () => -Math.max(0, shot.offsetHeight - view.clientHeight)
        // Lift the small window so its top edge sits just under the big name.
        const startY = () => win.offsetHeight * (1 - START_SCALE) * 0.5 * 0.62
        const endX = () => -window.innerWidth * 0.205

        gsap.set(urlChars, { autoAlpha: 0 })
        gsap.set(q(".ws-info-char"), { yPercent: 110, "--wght": 100 })
        gsap.set(q(".ws-fade"), { opacity: 0, y: 18, pointerEvents: "none" })

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: scene,
            start: "top 65%",
            end: "bottom bottom",
            scrub: 0.9,
            invalidateOnRefresh: true,
          },
        })

        // 1. the name rises, the window arrives below it
        tl.fromTo(
          q(".ws-name-char"),
          { yPercent: 110, "--wght": 100 },
          { yPercent: 0, "--wght": 300, duration: 0.8, stagger: 0.025, ease: "power3.out" },
          0,
        )
          .fromTo(
            win,
            { scale: START_SCALE, y: () => window.innerHeight * 0.55, opacity: 0, pointerEvents: "none", borderRadius: 36 },
            { y: startY, opacity: 1, pointerEvents: "auto", duration: 1, ease: "power2.out", immediateRender: true },
            0.1,
          )
          // 2. it opens to (almost) the whole screen; the name sinks behind it
          .to(win, { scale: 1, y: 0, borderRadius: 14, duration: 1.2, ease: "power2.inOut" }, 1.2)
          .to(q(".ws-name"), { scale: 0.92, autoAlpha: 0, filter: "blur(8px)", duration: 0.9, ease: "power1.in" }, 1.35)
          .to(urlChars, { autoAlpha: 1, duration: 0.02, stagger: 0.03 }, 1.6)
          // 3. browse the real page
          .to(shot, { y: travel, duration: 3, ease: "power1.inOut" }, 2.5)
          .fromTo(q(".ws-progress-bar"), { scaleY: 0 }, { scaleY: 1, duration: 3, ease: "power1.inOut" }, 2.5)
          // 4. step back: the window parks on the left, the story appears on the right
          .to(shot, { y: 0, duration: 1.1, ease: "power2.inOut" }, 5.6)
          .to(win, { scale: END_SCALE, x: endX, borderRadius: 22, duration: 1.1, ease: "power2.inOut" }, 5.6)
          .to(q(".ws-info-char"), { yPercent: 0, "--wght": 300, duration: 0.7, stagger: 0.02, ease: "power3.out" }, 6.2)
          .to(q(".ws-fade"), { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.6, stagger: 0.12, ease: "power2.out" }, 6.45)
          .to({}, { duration: 0.6 })

        // Keyboard users tabbing into the window or CTA are scrolled to when it is visible.
        const onFocusIn = (e: FocusEvent) => {
          const st = tl.scrollTrigger
          if (!st) return
          const target = e.target as HTMLElement
          const targetTime = target.closest(".ws-info") ? tl.duration() - 0.3 : 2.4
          const y = st.start + (targetTime / tl.duration()) * (st.end - st.start)
          if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y })
        }
        scene.addEventListener("focusin", onFocusIn)
        cleanups.push(() => scene.removeEventListener("focusin", onFocusIn))

        // The image size is only known once decoded.
        if (!shot.complete) {
          const onLoad = () => ScrollTrigger.refresh()
          shot.addEventListener("load", onLoad, { once: true })
          cleanups.push(() => shot.removeEventListener("load", onLoad))
        }
      })

      return () => {
        cancelAnimationFrame(refreshRaf)
        cleanups.forEach((fn) => fn())
        delete section.dataset.ws
      }
    })

    mm.add(STATIC_QUERY, () => {
      const cleanups: Array<() => void> = []
      section.querySelectorAll<HTMLElement>(".ws-scene").forEach((scene) => {
        const q = gsap.utils.selector(scene)
        const view = q(".ws-view")[0] as HTMLElement
        const shot = q(".ws-shot")[0] as HTMLImageElement
        gsap.fromTo(
          shot,
          { y: 0 },
          {
            y: () => -Math.max(0, shot.offsetHeight - view.clientHeight),
            ease: "none",
            scrollTrigger: { trigger: view, start: "top 85%", end: "bottom 15%", scrub: 0.8, invalidateOnRefresh: true },
          },
        )
        gsap.fromTo(
          q(".ws-info-char"),
          { yPercent: 110, "--wght": 100 },
          {
            yPercent: 0,
            "--wght": 300,
            duration: 0.9,
            stagger: 0.025,
            ease: "power3.out",
            scrollTrigger: { trigger: q(".ws-info")[0], start: "top 85%", toggleActions: "play none none reverse" },
          },
        )
        if (!shot.complete) {
          const onLoad = () => ScrollTrigger.refresh()
          shot.addEventListener("load", onLoad, { once: true })
          cleanups.push(() => shot.removeEventListener("load", onLoad))
        }
      })

      return () => {
        cleanups.forEach((fn) => fn())
      }
    })

    return () => mm.revert()
  }, [language])

  return (
    <section id="websites" ref={sectionRef} className="ws relative" aria-labelledby="websites-title">
      <div className="container mx-auto max-w-[1078px] px-5 md:px-10 pt-[46px] md:pt-[92px]">
        <h2
          id="websites-title"
          aria-label={websitesData.title}
          className="ws-head font-inter font-light text-[3.25rem] md:text-[6rem] leading-[0.9] tracking-[-0.035em] text-paper capitalize"
        >
          <Chars text={websitesData.title} className="ws-head-char inline-block" />
        </h2>
      </div>

      <ol className="ws-list">
        {sites.map((site, i) => {
          const live = site.available !== false
          const domain = domainOf(site.link)
          const cta = live ? (fr ? "Visiter le site" : "Visit website") : fr ? "Site indisponible" : "Website unavailable"
          const shotAlt = fr ? `Page d'accueil complète du site ${site.title}` : `Full home page of the ${site.title} website`

          const windowInner = (
            <>
              <span className="ws-bar">
                <span className={`ws-status${live ? "" : " is-off"}`} aria-hidden="true" />
                <span className="ws-url" aria-hidden="true">
                  {Array.from(domain).map((c, ci) => (
                    <span key={ci} className="ws-url-char">
                      {c}
                    </span>
                  ))}
                </span>
                <span className="sr-only">{domain}</span>
                {live && <ArrowUpRight className="ws-bar-icon" aria-hidden="true" />}
              </span>
              <span className="ws-view">
                <img className="ws-shot" src={site.screenPath} alt={shotAlt} loading="lazy" decoding="async" />
              </span>
              <span className="ws-progress" aria-hidden="true">
                <span className="ws-progress-bar" />
              </span>
            </>
          )

          return (
            <li key={site.title} className="ws-scene">
              <div className="ws-stage">
                <p className="ws-name" aria-hidden="true">
                  <Chars text={site.title} className="ws-name-char inline-block" />
                </p>

                {live ? (
                  <a
                    className="ws-window"
                    href={site.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${cta} ${site.title} (${fr ? "nouvel onglet" : "new tab"})`}
                  >
                    {windowInner}
                  </a>
                ) : (
                  <div className="ws-window">{windowInner}</div>
                )}

                <div className="ws-info">
                  <h3 className="ws-info-title" aria-label={site.title}>
                    <Chars text={site.title} className="ws-info-char inline-block" />
                  </h3>
                  <p className="ws-fade ws-domain">{domain}</p>
                  <p className="ws-fade ws-desc">{site.description}</p>
                  <div className="ws-fade">
                    {live ? (
                      <a href={site.link} target="_blank" rel="noopener noreferrer" className="ws-cta">
                        <span>{cta}</span>
                        <ArrowUpRight className="ws-cta-icon" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="ws-cta is-off">{cta}</span>
                    )}
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
