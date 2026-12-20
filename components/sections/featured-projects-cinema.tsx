"use client"

import React, { useEffect, useRef } from "react"
import Link from "next/link"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight } from "lucide-react"
import { useLanguage } from "@/components/providers/language-context"
import { useProjectLinkTransition } from "@/components/transitions/use-project-link"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const pad = (n: number) => String(n).padStart(2, "0")

function withAlpha(rgb: string, alpha: number) {
  return rgb.replace("rgb(", "rgba(").replace(")", `, ${alpha})`)
}

function SplitChars({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span aria-hidden="true">
      {text.split(" ").map((word, wi) => (
        <span
          key={wi}
          className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] mr-[0.22em] last:mr-0"
        >
          {word.split("").map((char, ci) => (
            <span key={ci} className={`inline-block will-change-transform ${className}`}>
              {char}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

export function FeaturedProjectsCinema() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const { dictionary, language } = useLanguage()
  const { featuredProjectsData } = dictionary
  const projects = featuredProjectsData.projects
  const total = projects.length
  const openProject = useProjectLinkTransition()

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    const mm = gsap.matchMedia()

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      stage.dataset.cinema = "on"
      const refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh())

      const q = gsap.utils.selector(stage)
      const panels = q<HTMLElement>(".cinema-panel")
      const intro = q<HTMLElement>(".cinema-intro")[0]
      const rollers = q<HTMLElement>(".cinema-roller")
      const hud = q<HTMLElement>(".cinema-hud")[0]
      const bar = q<HTMLElement>(".cinema-bar")[0]

      // The section title rises as the section scrolls into view.
      gsap.fromTo(
        intro.querySelectorAll(".cinema-intro-char"),
        { yPercent: 110 },
        {
          yPercent: 0,
          stagger: 0.04,
          ease: "power3.out",
          scrollTrigger: { trigger: section, start: "top 85%", end: "top 15%", scrub: 0.6 },
        }
      )

      gsap.set(panels, { clipPath: "inset(100% 6% 0% 6% round 32px)" })
      gsap.set(hud, { autoAlpha: 0 })

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage,
          pin: true,
          start: "top top",
          end: () => `+=${window.innerHeight * total * 1.15}`,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
        },
      })

      const landing: number[] = []

      panels.forEach((panel, i) => {
        const previous = i === 0 ? intro : panels[i - 1]
        const label = `p${i}`
        tl.addLabel(label)

        tl.to(panel, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }, label)
          .fromTo(panel.querySelector(".cinema-inner"), { yPercent: 22 }, { yPercent: 0, duration: 1, ease: "power2.out" }, label)
          .to(previous.querySelector(".cinema-inner"), { scale: 0.9, yPercent: -6, duration: 1, ease: "power2.inOut" }, label)
          .to(previous.querySelector(".cinema-shade"), { opacity: 0.8, duration: 1, ease: "power1.in" }, label)
          .fromTo(
            panel.querySelector(".cinema-icon"),
            { rotate: -28, scale: 1.3 },
            { rotate: 0, scale: 1, duration: 1.4, ease: "power3.out" },
            label
          )
          .fromTo(
            panel.querySelectorAll(".cinema-char"),
            { yPercent: 115 },
            { yPercent: 0, duration: 0.55, stagger: 0.025, ease: "power3.out" },
            `${label}+=0.35`
          )
          .fromTo(
            panel.querySelectorAll(".cinema-meta"),
            { opacity: 0, y: 32, pointerEvents: "none" },
            { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.45, stagger: 0.08, ease: "power2.out" },
            `${label}+=0.6`
          )
          .to(rollers, { yPercent: (-100 * i) / total, duration: 0.5, ease: "power3.inOut" }, `${label}+=0.35`)

        if (i === 0) tl.to(hud, { autoAlpha: 1, duration: 0.4 }, `${label}+=0.5`)

        landing.push(tl.duration())
        // Dwell: let each project hold the screen before the next one rises.
        tl.to({}, { duration: 0.85 })
      })

      // Keyboard users tabbing into a project are scrolled to the moment it fully lands.
      const onFocusIn = (e: FocusEvent) => {
        const panel = (e.target as HTMLElement).closest<HTMLElement>(".cinema-panel")
        const st = tl.scrollTrigger
        if (!panel || !st) return
        const i = panels.indexOf(panel)
        const y = st.start + (landing[i] / tl.duration()) * (st.end - st.start)
        if (Math.abs(window.scrollY - y) > 4) window.scrollTo({ top: y })
      }
      stage.addEventListener("focusin", onFocusIn)

      return () => {
        cancelAnimationFrame(refreshRaf)
        stage.removeEventListener("focusin", onFocusIn)
        delete stage.dataset.cinema
      }
    })

    return () => mm.revert()
  }, [total, language])

  const exploreLabel = language === "fr" ? "Découvrir le projet" : "Explore the project"
  const scrollHint = language === "fr" ? "Faites défiler" : "Keep scrolling"

  return (
    <section id="featured" ref={sectionRef} aria-labelledby="featured-title">
      <div ref={stageRef} className="cinema-stage relative bg-obsidian">
        {/* Intro */}
        <div className="cinema-intro cinema-layer relative overflow-hidden">
          <div className="cinema-inner relative h-full min-h-[100svh] flex flex-col justify-center px-5 md:px-10 mx-auto max-w-[1440px] origin-top">
            <h2
              id="featured-title"
              aria-label={featuredProjectsData.title}
              className="font-inter font-light text-paper tracking-[-0.035em] leading-[0.9] text-[clamp(3.75rem,15vw,12rem)] capitalize"
            >
              <SplitChars text={featuredProjectsData.title} className="cinema-intro-char" />
              <sup className="ml-3 align-super text-[clamp(0.875rem,1.6vw,1.25rem)] font-normal tracking-normal text-felt-gray tabular-nums">
                ({pad(total)})
              </sup>
            </h2>
            <div className="cinema-scroll-hint mt-10 md:mt-14 hidden items-center gap-4 text-caption uppercase tracking-[0.18em] text-felt-gray">
              <span className="relative block h-px w-16 overflow-hidden bg-white/15">
                <span className="cinema-hint-line absolute inset-0 bg-paper" />
              </span>
              {scrollHint}
            </div>
          </div>
          <div className="cinema-shade pointer-events-none absolute inset-0 bg-obsidian opacity-0" />
        </div>

        {/* Projects */}
        {projects.map((project, i) => {
          const { theme } = project
          return (
            <article
              key={project.link}
              className="cinema-panel cinema-layer relative overflow-hidden bg-[#050505]"
              aria-label={`${project.title}, ${i + 1} / ${total}`}
            >
              <div
                className="cinema-inner relative h-full origin-top"
                style={{
                  background: `radial-gradient(ellipse 70% 65% at 78% 38%, ${withAlpha(theme.textColor, 0.2)} 0%, transparent 70%), linear-gradient(160deg, ${theme.gradientFrom} 0%, ${theme.gradientVia} 50%, ${theme.gradientTo} 100%)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="cinema-icon pointer-events-none absolute right-[-18vw] top-[8%] h-[95vw] w-[95vw] opacity-50 md:right-[-4vw] md:top-1/2 md:h-[78vmin] md:w-[78vmin] md:-translate-y-1/2 md:opacity-70 [&_svg]:!h-full [&_svg]:!w-full [&_svg]:[stroke-width:1.25] [&_svg_*]:[vector-effect:non-scaling-stroke] [&_svg[fill=currentColor]]:opacity-20"
                  style={{ color: theme.textColor }}
                >
                  {project.icon}
                </div>

                <div className="relative flex h-full min-h-[100svh] flex-col justify-end px-5 pb-28 pt-28 md:px-10 md:pb-32 mx-auto max-w-[1440px]">
                  <h3
                    aria-label={project.title}
                    className="font-inter font-light leading-[0.88] tracking-[-0.035em] text-[clamp(3.5rem,15vw,10rem)] [text-wrap:balance]"
                    style={{ color: theme.textColor }}
                  >
                    <Link href={project.link} tabIndex={-1} className="cinema-title-link" onClick={(e) => openProject(e, theme.textColor)}>
                      <SplitChars text={project.title} className="cinema-char" />
                    </Link>
                  </h3>

                  <div className="mt-8 grid gap-6 md:mt-12 md:grid-cols-12 md:items-end md:gap-10">
                    <p className="cinema-meta text-body leading-[1.5] text-paper/80 md:col-span-6 lg:col-span-5 max-w-[46ch]">
                      {project.tagline}
                    </p>
                    <ul
                      className="cinema-meta flex flex-wrap gap-x-4 gap-y-1 text-caption uppercase tracking-[0.14em] md:col-span-3 lg:col-span-4"
                      style={{ color: theme.tagColor }}
                      aria-label="Stack"
                    >
                      {project.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                    <div className="cinema-meta md:col-span-3 md:justify-self-end">
                      <Link
                        href={project.link}
                        className="cinema-cta ghost-pill group/cta"
                        onClick={(e) => openProject(e, theme.textColor)}
                        style={{ "--cta-accent": theme.textColor } as React.CSSProperties}
                      >
                        {exploreLabel}
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-500 ease-signature group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
              <div className="cinema-shade pointer-events-none absolute inset-0 bg-obsidian opacity-0" />
            </article>
          )
        })}

        {/* HUD */}
        <div
          aria-hidden="true"
          className="cinema-hud pointer-events-none absolute inset-x-0 bottom-0 z-30 hidden"
        >
          <div className="mx-auto flex w-full max-w-[1440px] items-center gap-5 px-5 pb-7 md:px-10 md:pb-9 text-caption uppercase tracking-[0.18em] text-paper/70 tabular-nums">
            <span className="flex items-center gap-2">
              <span className="relative inline-block h-[1.19em] overflow-hidden text-paper">
                <span className="cinema-roller flex flex-col">
                  {projects.map((_, i) => (
                    <span key={i} className="block h-[1.19em]">{pad(i + 1)}</span>
                  ))}
                </span>
              </span>
              <span>/ {pad(total)}</span>
            </span>
            <span className="relative block h-px flex-1 max-w-[220px] bg-white/15">
              <span className="cinema-bar absolute inset-0 origin-left scale-x-0 bg-paper" />
            </span>
            <span className="ml-auto relative h-[1.19em] overflow-hidden">
              <span className="cinema-roller flex flex-col items-end">
                {projects.map((p) => (
                  <span key={p.link} className="block h-[1.19em]">{p.title}</span>
                ))}
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
