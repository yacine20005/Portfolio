"use client"

import React, { useRef } from "react"
import { Header } from "@/components/sections/header"
import { Footer } from "@/components/sections/footer"
import { ProjectPreloader } from "@/components/ui/project-preloader"

interface ProjectPageShellProps {
  themeClass: string
  icon: React.ReactNode
  accentColor: string
  title: string
  children: React.ReactNode
}

export function ProjectPageShell({
  themeClass,
  icon,
  accentColor,
  title,
  children,
}: ProjectPageShellProps) {
  const mainRef = useRef<HTMLElement>(null)

  return (
    <div className={`min-h-screen bg-obsidian text-paper overflow-hidden ${themeClass}`}>
      <ProjectPreloader icon={icon} accentColor={accentColor} title={title} mainRef={mainRef} />
      <Header />
      <main ref={mainRef} className="relative z-10">{children}</main>
      <Footer />
    </div>
  )
}
