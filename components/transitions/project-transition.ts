"use client"

import { gsap } from "gsap"

/*
 * Project transition engine.
 *
 * Leaving the homepage: a line in the project's accent color is drawn through the
 * clicked title, the color floods out of that line, and the title's letters lift
 * off the panel to become a thin, giant word centered on the color field.
 * Arriving on the project page: the field splits open along the center line and the
 * letters fly into the page's <h1>, thickening from weight 100 to the h1 weight.
 *
 * The overlay is appended to <body> outside React so it survives the route change.
 */

const INK = "#000"
const Z_INDEX = "9990"
const FAILSAFE_MS = 8000
const FALLBACK_FONT = "var(--font-inter), Inter, sans-serif"

type Point = { x: number; y: number; s: number }

interface Stage {
  root: HTMLDivElement
  base: HTMLDivElement
  top: HTMLDivElement
  bottom: HTMLDivElement
  seam: HTMLDivElement
  icon: HTMLDivElement | null
  letters: HTMLSpanElement[]
  /** Where a glyph's ink box sits inside a 100px letter span. */
  unit: { h: number; ox: number; oy: number }
  href: string
  reduced: boolean
  ready: Promise<void>
  arriving: boolean
  timelines: gsap.core.Animation[]
  timers: number[]
  cleanups: (() => void)[]
}

let stage: Stage | null = null

/** Where the homepage was when a project was opened, so browser back lands on the same panel. */
let returnPoint: { anchorId: string; offset: number } | null = null
let lastPopAt = 0
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => (lastPopAt = performance.now()))
}

/** The homepage scroll position to restore, only when it was reached with the back button. */
export function peekReturnPoint() {
  return returnPoint && performance.now() - lastPopAt < 3000 ? returnPoint : null
}

export function clearReturnPoint() {
  returnPoint = null
}

/** Remembers the scroll position relative to a section, which survives height changes above it. */
export function rememberReturnPoint(anchor: HTMLElement | null) {
  returnPoint = anchor?.id ? { anchorId: anchor.id, offset: -anchor.getBoundingClientRect().top } : null
}

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

function div(css: string, parent: HTMLElement) {
  const node = document.createElement("div")
  node.style.cssText = css
  parent.appendChild(node)
  return node
}

function charRects(root: Element): DOMRect[] {
  const rects: DOMRect[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let node = walker.nextNode()
  while (node) {
    const text = node.textContent ?? ""
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      rects.push(range.getBoundingClientRect())
    }
    node = walker.nextNode()
  }
  return rects
}

function destroy() {
  if (!stage) return
  const s = stage
  stage = null
  s.timelines.forEach((t) => t.kill())
  s.timers.forEach((t) => window.clearTimeout(t))
  s.cleanups.forEach((fn) => fn())
  s.root.remove()
  document.documentElement.classList.remove("lenis-stopped", "tr-boot")
}

function fadeOutAndDestroy() {
  if (!stage) return
  const s = stage
  s.timelines.forEach((t) => t.kill())
  s.timelines.push(gsap.to(s.root, { autoAlpha: 0, duration: 0.35, ease: "power2.out", onComplete: destroy }))
}

function buildStage(accent: string, href: string, fontFamily: string): Stage {
  destroy()
  const root = document.createElement("div")
  root.setAttribute("aria-hidden", "true")
  root.className = "tr-root"
  root.style.cssText = `position:fixed;inset:0;z-index:${Z_INDEX};overflow:hidden;pointer-events:auto;contain:strict;`
  const base = div(`position:absolute;inset:0;background:${INK};opacity:0;`, root)
  const top = div(`position:absolute;inset:0;background:${accent};`, root)
  const bottom = div(`position:absolute;inset:0;background:${accent};`, root)
  const seam = div(
    `position:absolute;left:0;right:0;top:50%;height:1px;margin-top:-0.5px;background:${accent};transform:scaleX(0);`,
    root
  )
  document.body.appendChild(root)

  const probe = document.createElement("span")
  probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-family:${fontFamily};font-size:100px;line-height:1;`
  probe.textContent = "H"
  root.appendChild(probe)
  const box = probe.getBoundingClientRect()
  const ink = charRects(probe)[0]
  probe.remove()

  return {
    root,
    base,
    top,
    bottom,
    seam,
    icon: null,
    letters: [],
    unit: { h: ink.height || 121, ox: ink.left - box.left, oy: ink.top - box.top },
    href,
    reduced: prefersReduced(),
    ready: Promise.resolve(),
    arriving: false,
    timelines: [],
    timers: [],
    cleanups: [],
  }
}

function makeLetters(s: Stage, chars: string[], fontFamily: string) {
  s.letters = chars.map((char) => {
    const span = document.createElement("span")
    span.textContent = char
    span.style.cssText = `position:absolute;left:0;top:0;white-space:pre;font-family:${fontFamily};font-size:100px;line-height:1;font-weight:var(--wght,300);transform-origin:0 0;will-change:transform;`
    s.root.appendChild(span)
    return span
  })
}

/** The transform that puts a 100px letter span exactly over a glyph's ink rect. */
function pointFor(s: Stage, r: DOMRect): Point {
  const scale = r.height / s.unit.h
  return { x: r.left - s.unit.ox * scale, y: r.top - s.unit.oy * scale, s: scale }
}

/** Lays the title out as a thin, giant word centered on screen; returns each glyph's ink rect. */
function centerLayout(s: Stage, title: string, fontFamily: string): DOMRect[] {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const words = title.split(/\s+/).filter(Boolean)

  const measure = document.createElement("div")
  measure.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font-family:${fontFamily};font-size:100px;line-height:0.92;letter-spacing:-0.035em;font-weight:100;`
  s.root.appendChild(measure)
  measure.textContent = title
  const lineW = measure.getBoundingClientRect().width
  const wordW = Math.max(
    ...words.map((w) => {
      measure.textContent = w
      return measure.getBoundingClientRect().width
    })
  )

  const avail = vw * 0.86
  const fitLine = (avail / lineW) * 100
  const size = Math.min(fitLine >= vh * 0.14 ? fitLine : (avail / wordW) * 100, vh * 0.3)

  measure.style.cssText = `position:absolute;inset:0;visibility:hidden;display:flex;align-items:center;justify-content:center;padding:0 7vw;text-align:center;font-family:${fontFamily};font-size:${size}px;line-height:0.92;letter-spacing:-0.035em;font-weight:100;`
  measure.textContent = ""
  const inner = document.createElement("div")
  inner.textContent = title
  measure.appendChild(inner)
  const rects = charRects(inner)
  measure.remove()
  return rects
}

function centerIcon(s: Stage, source: Element | null, from: DOMRect | null) {
  const svg = source?.querySelector("svg")
  if (!svg) return
  const size = Math.min(window.innerWidth, window.innerHeight) * 0.78
  const icon = document.createElement("div")
  icon.style.cssText = `position:absolute;left:${(window.innerWidth - size) / 2}px;top:${(window.innerHeight - size) / 2}px;width:${size}px;height:${size}px;color:${INK};opacity:0;`
  s.root.insertBefore(icon, s.seam)
  const clone = svg.cloneNode(true) as SVGElement
  clone.removeAttribute("class")
  clone.setAttribute("width", "100%")
  clone.setAttribute("height", "100%")
  clone.style.cssText = "display:block;width:100%;height:100%;"
  clone.querySelectorAll<SVGElement>("*").forEach((n) => n.setAttribute("vector-effect", "non-scaling-stroke"))
  if (clone.getAttribute("stroke")) clone.setAttribute("stroke-width", "1.25")
  icon.appendChild(clone)
  s.icon = icon

  if (from && from.width > 0) {
    gsap.set(icon, {
      x: from.left + from.width / 2 - window.innerWidth / 2,
      y: from.top + from.height / 2 - window.innerHeight / 2,
      scale: from.width / size,
    })
  }
}

function lockScroll(s: Stage) {
  document.documentElement.classList.add("lenis-stopped")
  const stop = (e: Event) => e.preventDefault()
  window.addEventListener("wheel", stop, { passive: false })
  window.addEventListener("touchmove", stop, { passive: false })
  s.cleanups.push(() => {
    window.removeEventListener("wheel", stop)
    window.removeEventListener("touchmove", stop)
  })
}

/** A click or key press during the sequence plays the rest of it three times faster. */
function speedUpOnInput(s: Stage, tl: gsap.core.Timeline) {
  const fast = () => tl.timeScale(3)
  s.root.addEventListener("pointerdown", fast)
  window.addEventListener("keydown", fast)
  s.cleanups.push(() => window.removeEventListener("keydown", fast))
}

function hideWhileStaged(s: Stage, el: HTMLElement | null) {
  if (!el) return
  el.style.visibility = "hidden"
  s.cleanups.push(() => (el.style.visibility = ""))
}

/* ─────────────────────────── Leaving the homepage ─────────────────────────── */

export interface CoverOptions {
  href: string
  accent: string
  title: string
  /** One element per visible glyph of the title, in reading order. */
  glyphs: HTMLElement[]
  titleEl: HTMLElement | null
  iconEl: HTMLElement | null
  origin: { x: number; y: number } | null
  navigate: (href: string) => void
}

export function coverAndNavigate(o: CoverOptions) {
  if (stage) return
  const fontFamily = o.glyphs[0] ? getComputedStyle(o.glyphs[0]).fontFamily : FALLBACK_FONT
  const s = buildStage(o.accent, o.href, fontFamily)
  stage = s

  const go = () => {
    lockScroll(s)
    o.navigate(o.href)
    s.timers.push(
      window.setTimeout(() => {
        if (stage === s && !s.arriving) fadeOutAndDestroy()
      }, FAILSAFE_MS)
    )
  }
  const onPop = () => {
    if (stage === s && !s.arriving) destroy()
  }
  window.addEventListener("popstate", onPop)
  s.cleanups.push(() => window.removeEventListener("popstate", onPop))

  let done!: () => void
  s.ready = new Promise((r) => (done = r))

  if (s.reduced) {
    gsap.set([s.top, s.bottom], { opacity: 0 })
    s.timelines.push(
      gsap.to([s.top, s.bottom], {
        opacity: 1,
        duration: 0.2,
        ease: "power1.out",
        onComplete: () => {
          done()
          go()
        },
      })
    )
    return
  }

  const vw = window.innerWidth
  const vh = window.innerHeight
  const from = o.glyphs.map((g) => charRects(g)[0])
  makeLetters(s, o.glyphs.map((g) => (g.textContent ?? "").trim()), fontFamily)

  const valid = from.filter((r) => r && r.height > 0)
  const seamY = valid.length
    ? (Math.min(...valid.map((r) => r.top)) + Math.max(...valid.map((r) => r.bottom))) / 2
    : vh / 2
  const originX = o.origin?.x ?? (valid.length ? (valid[0].left + valid[valid.length - 1].right) / 2 : vw / 2)

  s.letters.forEach((l, i) => {
    const r = from[i]
    if (r && r.height > 0) {
      const p = pointFor(s, r)
      gsap.set(l, { x: p.x, y: p.y, scale: p.s, color: o.accent, "--wght": 300 })
    } else {
      gsap.set(l, { autoAlpha: 0 })
    }
  })
  gsap.set([s.top, s.bottom], { clipPath: `inset(${seamY}px 0px ${vh - seamY}px 0px)` })
  gsap.set(s.seam, { top: seamY, transformOrigin: `${originX}px 50%` })

  centerIcon(s, o.iconEl, o.iconEl?.getBoundingClientRect() ?? null)
  if (s.icon && o.iconEl) gsap.set(s.icon, { opacity: getComputedStyle(o.iconEl).opacity, color: o.accent })
  hideWhileStaged(s, o.titleEl)
  hideWhileStaged(s, o.iconEl)

  const targets = centerLayout(s, o.title, fontFamily).map((r) => pointFor(s, r))

  const tl = gsap.timeline({ onComplete: () => done() })
  s.timelines.push(tl)
  speedUpOnInput(s, tl)

  tl.to(s.seam, { scaleX: 1, duration: 0.6, ease: "expo.inOut" }, 0)
    // The halves overlap by a pixel: edge to edge at a fractional y, anti-aliasing leaves a hairline of the page.
    .to(s.top, { clipPath: `inset(0px 0px ${Math.max(0, vh - seamY - 1)}px 0px)`, duration: 0.95, ease: "expo.inOut" }, 0.3)
    .to(s.bottom, { clipPath: `inset(${seamY}px 0px 0px 0px)`, duration: 0.95, ease: "expo.inOut" }, 0.3)
    .to(s.letters, { color: INK, duration: 0.45, ease: "power2.out" }, 0.38)

  if (s.icon) {
    tl.to(s.icon, { x: 0, y: 0, scale: 1, rotate: 40, color: INK, opacity: 0.1, duration: 1.4, ease: "expo.inOut" }, 0.4)
  }

  s.letters.forEach((l, i) => {
    const p = targets[i]
    if (!p) return
    tl.to(l, { x: p.x, y: p.y, scale: p.s, autoAlpha: 1, "--wght": 100, duration: 1.05, ease: "expo.inOut" }, 0.5 + i * 0.035)
  })

  // The screen is fully covered from here: safe to swap the route underneath.
  tl.call(go, undefined, 1.25)
    .set(s.bottom, { clipPath: "inset(0px 0px 0px 0px)" }, 1.25)
    .set(s.seam, { top: vh / 2, backgroundColor: INK, scaleX: 0, transformOrigin: "50% 50%" }, 1.26)
    .to(s.seam, { scaleX: 1, duration: 0.7, ease: "expo.inOut" }, 1.3)
}

/* ─────────────────────────── Arriving on a project page ─────────────────────────── */

export interface ArriveOptions {
  href: string
  accent: string
  title: string
  iconSource: Element | null
  main: HTMLElement | null
}

/** Direct load (or arrival from a link without a cover): build the color field from scratch. */
function introStage(o: ArriveOptions, fontFamily: string): Stage {
  const s = buildStage(o.accent, o.href, fontFamily)
  stage = s
  lockScroll(s)
  document.documentElement.classList.remove("tr-boot")

  let done!: () => void
  s.ready = new Promise((r) => (done = r))
  if (s.reduced) {
    done()
    return s
  }

  const vh = window.innerHeight
  gsap.set(s.base, { opacity: 1 })
  gsap.set([s.top, s.bottom], { clipPath: `inset(${vh / 2}px 0px ${vh / 2}px 0px)` })
  gsap.set(s.seam, { transformOrigin: "50% 50%" })

  makeLetters(s, o.title.replace(/\s+/g, "").split(""), fontFamily)
  const targets = centerLayout(s, o.title, fontFamily).map((r) => pointFor(s, r))
  s.letters.forEach((l, i) => {
    const p = targets[i]
    gsap.set(l, { x: p.x, y: p.y, scale: p.s, color: INK, "--wght": 100, clipPath: "inset(50% -30% 50% -30%)" })
  })
  centerIcon(s, o.iconSource, null)

  const tl = gsap.timeline({ onComplete: () => done() })
  s.timelines.push(tl)
  speedUpOnInput(s, tl)

  tl.to(s.seam, { scaleX: 1, duration: 0.9, ease: "expo.inOut" }, 0.1)
    .to(s.top, { clipPath: `inset(0px 0px ${vh / 2 - 1}px 0px)`, duration: 1, ease: "expo.inOut" }, 0.75)
    .to(s.bottom, { clipPath: `inset(${vh / 2}px 0px 0px 0px)`, duration: 1, ease: "expo.inOut" }, 0.75)
    .to(s.letters, { clipPath: "inset(-20% -30% -20% -30%)", duration: 1.1, stagger: 0.05, ease: "expo.out" }, 1.0)
    .set(s.seam, { backgroundColor: INK, scaleX: 0 }, 1.6)
    .to(s.seam, { scaleX: 1, duration: 0.6, ease: "expo.inOut" }, 1.6)

  if (s.icon) {
    tl.fromTo(s.icon, { rotate: -30, opacity: 0 }, { rotate: 40, opacity: 0.1, duration: 1.8, ease: "expo.out" }, 0.95)
  }
  return s
}

function reveal(s: Stage, o: ArriveOptions) {
  window.scrollTo(0, 0)

  if (s.reduced) {
    s.timelines.push(gsap.to(s.root, { opacity: 0, duration: 0.3, ease: "power1.out", onComplete: destroy }))
    return
  }

  const vh = window.innerHeight
  const h1 = o.main?.querySelector("h1") ?? null
  const rects = h1 ? charRects(h1) : []
  const matches = rects.length > 0 && rects.length === s.letters.length
  const h1Style = h1 ? getComputedStyle(h1) : null
  const weight = Number(h1Style?.fontWeight) || 400
  const color = h1Style?.color ?? "#fff"

  if (matches) hideWhileStaged(s, h1)

  // Whatever the cover started from, the field splits along the center line.
  gsap.set(s.top, { clipPath: `inset(0px 0px ${vh / 2}px 0px)` })
  gsap.set(s.bottom, { clipPath: `inset(${vh / 2}px 0px 0px 0px)` })

  const tl = gsap.timeline({ onComplete: destroy })
  s.timelines.push(tl)
  speedUpOnInput(s, tl)

  tl.to(s.seam, { scaleY: 3, duration: 0.18, ease: "power2.in" })
    .addLabel("split")
    .to(s.top, { yPercent: -100, duration: 1.3, ease: "expo.inOut" }, "split")
    .to(s.bottom, { yPercent: 100, duration: 1.3, ease: "expo.inOut" }, "split")
    .set(s.base, { opacity: 0 }, "split")
    .to(s.seam, { scaleX: 0, autoAlpha: 0, duration: 0.6, ease: "power3.in" }, "split")
    .call(() => document.documentElement.classList.remove("lenis-stopped"), undefined, "split+=0.9")

  if (o.main) {
    const main = o.main
    tl.fromTo(
      main,
      { scale: 1.06, transformOrigin: `50% ${vh / 2}px` },
      { scale: 1, duration: 1.3, ease: "expo.inOut", clearProps: "transform,transformOrigin" },
      "split"
    )
    s.cleanups.push(() => gsap.set(main, { clearProps: "transform,transformOrigin" }))
  }

  if (s.icon) {
    tl.to(s.icon, { scale: 1.6, rotate: 90, opacity: 0, duration: 1, ease: "power2.in" }, "split-=0.1")
  }

  if (matches) {
    const center = (s.letters.length - 1) / 2
    s.letters.forEach((l, i) => {
      const p = pointFor(s, rects[i])
      tl.to(
        l,
        { x: p.x, y: p.y, scale: p.s, color, "--wght": weight, duration: 1.3, ease: "expo.inOut" },
        `split+=${Math.abs(i - center) * 0.03}`
      )
    })
  } else {
    tl.to(s.letters, { autoAlpha: 0, yPercent: -40, duration: 0.6, stagger: 0.02, ease: "power3.in" }, "split")
  }
}

/** Called by every project page once its content is mounted. Safe to call twice (Strict Mode). */
export function arriveOnProject(o: ArriveOptions) {
  if (stage?.arriving && stage.href === o.href) return

  if (stage && stage.href === o.href) {
    const s = stage
    s.arriving = true
    s.timers.forEach((t) => window.clearTimeout(t))
    s.timers = []
    s.ready.then(() => {
      if (stage === s) reveal(s, o)
    })
    return
  }

  destroy()
  if (prefersReduced()) {
    document.documentElement.classList.remove("tr-boot")
    return
  }

  const h1 = o.main?.querySelector("h1")
  const s = introStage(o, h1 ? getComputedStyle(h1).fontFamily : FALLBACK_FONT)
  s.arriving = true
  s.ready.then(() => {
    if (stage === s) reveal(s, o)
  })
}

/** Called when a project page unmounts, so a leftover overlay never covers the next page. */
export function leaveProject(href: string) {
  if (stage?.href === href && stage.arriving) destroy()
}
