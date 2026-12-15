"use client"

import { useState, useEffect } from "react"
import { AboutSection } from "@/components/sections/about-section"
import { ContactSection } from "@/components/sections/contact-section"
import { ExperienceSection } from "@/components/sections/experience-section"
import { Footer } from "@/components/sections/footer"
import { Header } from "@/components/sections/header"
import { HeroSection } from "@/components/sections/hero-section"
import { ProjectsSection } from "@/components/sections/projects-section"
import { WebsitesSection } from "@/components/sections/websites-section"
import { SkillsSection } from "@/components/sections/skills-section"
import { FeaturedProjectsCinema } from "@/components/sections/featured-projects-cinema"
import { Preloader } from "@/components/ui/preloader"
import { hasPreloaderRun, setPreloaderHasRun } from "@/lib/preloader-state"

export default function Home() {
  const [loading, setLoading] = useState(() => !hasPreloaderRun())
  const [revealed, setRevealed] = useState(() => hasPreloaderRun())

  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.location.hash) {
      document.documentElement.classList.remove("preloader-lock", "lenis-stopped")
      setLoading(false)
      setRevealed(true)
      setPreloaderHasRun(true)
    } else if (loading) {
      window.scrollTo(0, 0)
    }
  }, [loading])

  return (
    <div className="min-h-screen bg-obsidian text-paper overflow-hidden">
      {loading && (
        <Preloader
          onReveal={() => setRevealed(true)}
          onComplete={() => {
            setLoading(false)
            setPreloaderHasRun(true)
          }}
        />
      )}
      <Header />
      <main>
        <HeroSection startAnimation={revealed} />
        <AboutSection />
        <SkillsSection />
        <FeaturedProjectsCinema />
        <WebsitesSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  )
}
