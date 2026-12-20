import { gsap } from "gsap"

let running = false

/**
 * Reverse of the preloader: the black closes back over the page along a white
 * seam, the page is moved to the top while covered, then it splits open again.
 */
export function playSeamReturn(onCovered: () => void) {
  if (running) return
  running = true

  const root = document.createElement("div")
  root.setAttribute("aria-hidden", "true")
  root.style.cssText = "position:fixed;inset:0;z-index:9998;pointer-events:auto;overflow:hidden;"

  const half = (top: boolean) => {
    const el = document.createElement("div")
    el.style.cssText = `position:absolute;left:0;right:0;height:50.5%;background:#000;${top ? "top:0" : "bottom:0"};`
    root.appendChild(el)
    return el
  }
  const topHalf = half(true)
  const bottomHalf = half(false)
  const seam = document.createElement("div")
  seam.style.cssText = "position:absolute;left:0;right:0;top:50%;height:1px;margin-top:-0.5px;background:#fff;"
  root.appendChild(seam)
  document.body.appendChild(root)

  const html = document.documentElement

  gsap.set(topHalf, { yPercent: -101 })
  gsap.set(bottomHalf, { yPercent: 101 })
  gsap.set(seam, { scaleX: 0 })

  const onPopState = () => {
    tl.kill()
    cleanup()
  }

  const cleanup = () => {
    window.removeEventListener("popstate", onPopState)
    root.remove()
    html.classList.remove("lenis-stopped")
    running = false
  }

  const tl = gsap.timeline({ onComplete: cleanup })
  window.addEventListener("popstate", onPopState)

  tl.to(seam, { scaleX: 1, duration: 0.6, ease: "expo.inOut" })
    .to(topHalf, { yPercent: 0, duration: 0.75, ease: "expo.inOut" }, 0.2)
    .to(bottomHalf, { yPercent: 0, duration: 0.75, ease: "expo.inOut" }, 0.2)
    .add(() => {
      html.classList.add("lenis-stopped")
      onCovered()
    })
    .add(() => html.classList.remove("lenis-stopped"), "+=0.12")
    .to(seam, { scaleY: 3, duration: 0.18, ease: "power2.in" })
    .addLabel("split")
    .to(topHalf, { yPercent: -101, duration: 1.2, ease: "expo.inOut" }, "split")
    .to(bottomHalf, { yPercent: 101, duration: 1.2, ease: "expo.inOut" }, "split")
    .to(seam, { scaleX: 0, autoAlpha: 0, duration: 0.6, ease: "power3.in" }, "split")
}
