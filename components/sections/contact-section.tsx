"use client"

import React, { useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useLanguage } from "@/components/providers/language-context"
import { TextReveal } from "@/components/ui/text-reveal"
import { Github, Linkedin, Check, Copy, Mail } from "lucide-react"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Email: Mail,
  GitHub: Github,
  LinkedIn: Linkedin,
}

export function ContactSection() {
  const containerRef = useRef<HTMLDivElement>(null)
  const { dictionary, language } = useLanguage()
  const { contactData } = dictionary
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  const handleCopyEmail = (e: React.MouseEvent, href: string) => {
    if (!navigator.clipboard?.writeText) return
    e.preventDefault()
    const email = href.replace("mailto:", "")
    navigator.clipboard
      .writeText(email)
      .then(() => {
        setCopied(true)
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {
        window.location.href = href
      })
  }

  useEffect(() => {
    const el = containerRef.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const anim = gsap.fromTo(
      el,
      { opacity: 0, y: 25 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 92%", toggleActions: "play none none none" },
      }
    )
    return () => {
      anim.scrollTrigger?.kill()
      anim.kill()
    }
  }, [])

  useEffect(() => {
    const target = document.getElementById("xur-inline-target")
    if (!target || document.getElementById("xur-inline-card-mounted")) return

    const existing =
      (document.getElementById("xur-widget-script") as HTMLScriptElement | null) ??
      document.querySelector<HTMLScriptElement>(
        'script[src*="xur-d449315b4f63.herokuapp.com/static/widget.js"]'
      )

    if (existing?.dataset.state === "loading") return
    if (existing) existing.remove()

    const script = document.createElement("script")
    script.id = "xur-widget-script"
    script.dataset.state = "loading"
    script.src = "https://xur-d449315b4f63.herokuapp.com/static/widget.js"
    script.setAttribute("data-api-key", "portfolio-key")
    script.setAttribute("data-forceddisplaytype", "inline")
    script.setAttribute("data-lang", document.documentElement.lang || "fr")
    script.async = true
    script.onload = () => {
      script.dataset.state = "loaded"
      if (!document.getElementById("xur-inline-target")) script.remove()
    }
    script.onerror = () => {
      script.dataset.state = "error"
    }

    document.body.appendChild(script)

    return () => {
      if (script.dataset.state !== "loading") script.remove()
    }
  }, [])

  return (
    <section
      id="contact"
      className="py-[46px] md:py-[92px]"
    >
      <div className="container mx-auto max-w-[1078px] px-5 md:px-10">
        <TextReveal
          text={contactData.title}
          type="chars"
          className="font-inter font-light text-[2.5rem] md:text-[3.5rem] leading-[0.9] md:leading-[0.95] tracking-tight text-paper capitalize"
        />

        <TextReveal
          text={contactData.subtitle}
          type="words"
          delay={0.1}
          className="text-base md:text-lg leading-[1.6] text-felt-gray mt-6 max-w-[600px]"
          as="p"
        />

        <div
          ref={containerRef}
          className="mt-8 flex flex-wrap gap-4 items-center"
        >
          {contactData.contacts.map((contact, i) => {
            const IconComponent = iconMap[contact.name]
            const isEmail = contact.href.startsWith("mailto:")
            return (
              <a
                key={i}
                href={contact.href}
                target={isEmail ? "_self" : "_blank"}
                rel="noopener noreferrer"
                onClick={isEmail ? (e) => handleCopyEmail(e, contact.href) : undefined}
                className="ghost-pill inline-flex items-center gap-2 group transition-all duration-300"
              >
                {IconComponent && <IconComponent className="h-4 w-4" />}
                <span>
                  {isEmail && copied
                    ? language === "fr"
                      ? "Copié dans le presse-papier !"
                      : "Copied to clipboard!"
                    : contact.buttonText}
                </span>
                {isEmail && (
                  <span className="ml-1 opacity-60 group-hover:opacity-100 transition-opacity">
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </span>
                )}
              </a>
            )
          })}
        </div>

        <div id="chatbot" className="mt-14 pt-10 border-t border-white/10 flex flex-col items-center scroll-mt-24">
          <div className="text-center mb-6 max-w-[600px]">
            <h3 className="font-inter font-light text-2xl md:text-3xl text-paper">
              {language === "fr" ? "Discutez avec mon assistant IA" : "Chat with my AI assistant"}
            </h3>
            <p className="text-sm text-felt-gray mt-2">
              {language === "fr"
                ? "Posez vos questions en temps réel sur mon parcours, mes compétences et mes projets."
                : "Ask questions in real time about my background, skills, and projects."}
            </p>
          </div>
          <div id="xur-inline-target" className="w-full flex justify-center" />
        </div>
      </div>
    </section>
  )
}
