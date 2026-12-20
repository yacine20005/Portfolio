// Zero-dependency Web Audio tactile micro-synth for whoami.yacine-hamadouche.me
// Strictly muted by default until the visitor enables sound in the header.

interface AudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext
}

export interface WhoamiSound {
  playTick: () => void
  playWhoosh: () => void
  playChord: (index: number) => void
  playShockwave: () => void
}

let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  if (sharedCtx) {
    if (sharedCtx.state === "suspended") {
      sharedCtx.resume().catch(() => {})
    }
    return sharedCtx
  }
  const win = window as AudioWindow
  const Ctor = window.AudioContext || win.webkitAudioContext
  if (!Ctor) return null
  try {
    sharedCtx = new Ctor()
    return sharedCtx
  } catch {
    return null
  }
}

export function createWhoamiSound(): WhoamiSound {
  const playTick = () => {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(620, now)
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045)
    gain.gain.setValueAtTime(0.035, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.055)
  }

  const playWhoosh = () => {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    const bufferSize = Math.floor(ctx.sampleRate * 0.22)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(260, now)
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.14)
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.22)
    filter.Q.value = 1.8
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.045, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    noise.start(now)
  }

  const playChord = (index: number) => {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    const roots = [220, 261.63, 293.66, 329.63, 392.0]
    const root = roots[Math.abs(index) % roots.length]
    const ratios = [1, 1.5]
    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i === 0 ? "sine" : "triangle"
      osc.frequency.setValueAtTime(root * ratio, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.03 : 0.014, now + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.3)
    })
  }

  const playShockwave = () => {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.34)
    gain.gain.setValueAtTime(0.07, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.38)
  }

  return { playTick, playWhoosh, playChord, playShockwave }
}

export const whoamiSound: WhoamiSound = createWhoamiSound()
