"use client"

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react"
import { translations, TranslationDictionary } from "@/lib/translations"

type Language = "fr" | "en"

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  dictionary: TranslationDictionary
}

const STORAGE_KEY = "portfolio-lang"
const listeners = new Set<() => void>()
let memoryLanguage: Language | null = null

function emitLanguageChange() {
  listeners.forEach((listener) => listener())
}

function subscribeLanguage(listener: () => void) {
  listeners.add(listener)
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryLanguage = null
      listener()
    }
  }
  window.addEventListener("storage", handleStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", handleStorage)
  }
}

function getClientLanguage(): Language {
  if (memoryLanguage) return memoryLanguage
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === "fr" || saved === "en") return saved
  } catch {}
  const browserLang = navigator.language?.slice(0, 2).toLowerCase()
  return browserLang === "en" ? "en" : "fr"
}

function getServerLanguage(): Language {
  return "fr"
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getClientLanguage,
    getServerLanguage
  )

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = (lang: Language) => {
    memoryLanguage = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {}
    emitLanguageChange()
  }

  const dictionary = translations[language]

  return (
    <LanguageContext.Provider value={{ language, setLanguage, dictionary }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
