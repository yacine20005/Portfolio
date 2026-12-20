// Real-time 60fps ASCII graphics engine for whoami.yacine-hamadouche.me (V4)
// Pure Canvas 2D: Hero signal-lock + 3D wave terrain + fluid wake,
// Act 1 interactive espresso steam with cross-wind physics,
// Garage orthographic side-profile morph + Sobel blueprint + aerodynamic wind-tunnel streamlines + X-Ray shockwave,
// Full-bleed interactive Klein Cobalt Dreams (Monaco pace, Miami ripples, live Snowboard powder carving, Silicon Valley arcs),
// 9 individual Culture ASCII worlds (3 music, 3 games, 3 cinema),
// and click-shockwave particle ASCII wordmark.

import type { CultureItemAsciiId, DreamSceneId } from "@/lib/whoami-data"

export type GarageRenderMode = "engraving" | "aero" | "edge"

export const ASCII_PALETTE = {
  ground: "#F5F5F3",
  surface: "#EAEAE6",
  ink: "#0D0D0F",
  inkSoft: "#2E2E33",
  inkMid: "#5D5D64",
  inkLight: "#96969C",
  inkGhost: "#C9C9CE",
  cobalt: "#0032DB",
  cobaltBright: "#2D5CFF",
  white: "#F5F5F3",
  whiteMid: "rgba(245, 245, 243, 0.58)",
  whiteDim: "rgba(245, 245, 243, 0.22)",
} as const

export const RAMPS = {
  ink: " .,:;-~=+*x#%@",
  fluid: " ·,:;-~=+*x#%@",
  ridge: " .,:;irsXA253hMHGS#9B&@",
  blocks: " ·░▒▓█",
  edge: "-/|\\+:",
  scramble: "01/#+=*:-~X@%",
} as const

export const CELL_W_RATIO = 0.62
const CANVAS_MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

function hash2D(x: number, y: number, tick: number): number {
  let n = x * 374761393 + y * 668265263 + tick * 2147483647
  n = (n ^ (n >> 13)) * 1274126177
  return ((n ^ (n >> 16)) >>> 0) / 4294967295
}

function edgeChar(angle: number, mag: number): string {
  const deg = ((((angle + Math.PI / 2) * 180) / Math.PI) % 180 + 180) % 180
  if (mag > 0.7 && (deg < 18 || deg > 162)) return "="
  if (deg < 22.5 || deg >= 157.5) return "-"
  if (deg < 67.5) return "/"
  if (deg < 112.5) return "|"
  return "\\"
}

// ── 1. Rich 3D ASCII Undulating Wave Terrain + Signal Lock + Fluid Wake (Hero) ──

export interface FluidFieldState {
  cols: number
  rows: number
  wake: Float32Array
  scratch: Float32Array
}

export function createFluidFieldState(cols: number, rows: number): FluidFieldState {
  const safeCols = Math.max(16, Math.floor(cols))
  const safeRows = Math.max(12, Math.floor(rows))
  return {
    cols: safeCols,
    rows: safeRows,
    wake: new Float32Array(safeCols * safeRows),
    scratch: new Float32Array(safeCols * safeRows),
  }
}

export function injectFluidWake(
  state: FluidFieldState,
  nx: number,
  ny: number,
  strength: number,
  radiusCells = 4.5
) {
  const cx = nx * state.cols
  const cy = ny * state.rows
  const minX = Math.max(0, Math.floor(cx - radiusCells))
  const maxX = Math.min(state.cols - 1, Math.ceil(cx + radiusCells))
  const minY = Math.max(0, Math.floor(cy - radiusCells))
  const maxY = Math.min(state.rows - 1, Math.ceil(cy + radiusCells))

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dist = Math.hypot(x - cx, (y - cy) * 1.1)
      if (dist >= radiusCells) continue
      const falloff = 1 - dist / radiusCells
      const idx = y * state.cols + x
      state.wake[idx] = Math.min(1.5, state.wake[idx] + falloff * falloff * strength)
    }
  }
}

export function stepFluidWake(state: FluidFieldState, dt: number) {
  const { cols, rows, wake, scratch } = state
  const decay = Math.exp(-dt * 2.05)
  for (let y = 0; y < rows; y++) {
    const up = Math.max(0, y - 1) * cols
    const mid = y * cols
    const down = Math.min(rows - 1, y + 1) * cols
    for (let x = 0; x < cols; x++) {
      const left = Math.max(0, x - 1)
      const right = Math.min(cols - 1, x + 1)
      const avg =
        (wake[mid + x] * 4 +
          wake[mid + left] +
          wake[mid + right] +
          wake[up + x] +
          wake[down + x]) /
        8
      scratch[mid + x] = avg * decay
    }
  }
  wake.set(scratch)
}

export function renderFluidAsciiHero({
  ctx,
  width,
  height,
  cellHeight,
  state,
  time,
  scrollOut,
  signalLock = 1,
  scrollVelocity = 0,
  paused,
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  cellHeight: number
  state: FluidFieldState
  time: number
  scrollOut: number
  signalLock?: number // 0 = cobalt ASCII ignition burst, 1 = crisp calm horizon
  scrollVelocity?: number
  paused: boolean
}) {
  const cellWidth = cellHeight * CELL_W_RATIO
  const { cols, rows, wake } = state
  const ramp = RAMPS.fluid
  const rampLast = ramp.length - 1
  const isMobile = width < 640

  ctx.fillStyle = ASCII_PALETTE.ground
  ctx.fillRect(0, 0, width, height)

  ctx.font = `600 ${cellHeight * 0.96}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  const t = paused ? 1.8 : time
  const warpSpeed = 1 + scrollOut * 5.2
  const driftZ = t * 1.15 + scrollOut * 8.5
  const lockNoise = paused ? 0 : Math.pow(Math.max(0, 1 - signalLock), 1.65)
  const shearAmp = paused ? 0 : Math.max(-0.28, Math.min(0.28, scrollVelocity * 0.0005))
  const lockTick = Math.floor(t * 18)

  for (let y = 0; y < rows; y++) {
    const ny = y / rows
    const py = (y + 0.5) * cellHeight
    const rowShear = Math.sin(ny * 12 + t * 5) * shearAmp

    const isTopField = ny < 0.34
    const isBottomField = ny > 0.65
    const bandIntensity = isTopField
      ? Math.pow(1 - ny / 0.34, 1.05)
      : isBottomField
        ? Math.pow((ny - 0.65) / 0.35, 1.05)
        : 0

    for (let x = 0; x < cols; x++) {
      const nx = x / cols
      const idx = y * cols + x

      const pxNorm = (nx - 0.5 + rowShear) * 2
      const perspDepth = isTopField
        ? 1 / Math.max(0.18, 0.38 - ny)
        : isBottomField
          ? 1 / Math.max(0.18, ny - 0.61)
          : 0

      let terrain = 0
      let isCrest = false
      if (bandIntensity > 0.02) {
        const u = pxNorm * (1.2 + perspDepth * 0.42)
        const v = perspDepth * 0.95 - driftZ * 0.55 * (isTopField ? -1 : 1)
        const h1 = Math.sin(u * 2.8 + Math.cos(v * 1.35) * 1.2)
        const h2 = Math.cos(v * 2.4 + Math.sin(u * 1.9 + t * 0.4 * warpSpeed) * 1.1)
        const contour = Math.sin((h1 + h2) * 3.1)
        if (contour > 0.15) {
          terrain = ((contour - 0.15) / 0.85) * bandIntensity * 0.96
          isCrest = contour > 0.86 && bandIntensity > 0.36
        }
      }

      const centerHalo =
        Math.abs(ny - 0.48) < 0.13 && Math.abs(nx - 0.5) < 0.39 ? 0.08 : 1
      const localProseMaskX = Math.max(
        0,
        Math.min(1, ((isMobile ? 0.98 : 0.45) - nx) / 0.13)
      )
      const localProseMaskY = Math.max(
        0,
        Math.min(1, (ny - (isMobile ? 0.65 : 0.7)) / 0.1)
      )
      const quietFactor =
        (1 - localProseMaskX * localProseMaskY * 0.95) * (lockNoise > 0.25 ? 1 : centerHalo)

      const w = wake[idx] * (0.3 + 0.7 * (1 - localProseMaskX * localProseMaskY * 0.85))
      const lockBurst =
        lockNoise > 0.01 && hash2D(x, y, lockTick) > 0.92 - lockNoise * 0.72
          ? lockNoise * 0.95
          : 0
      const val = Math.min(1, terrain * quietFactor + w * 0.98 + lockBurst)
      if (val < 0.09) continue

      const px = (x + 0.5) * cellWidth
      if (lockBurst > 0.28) {
        const scr = RAMPS.scramble
        ctx.fillStyle =
          lockBurst > 0.52 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.cobaltBright
        ctx.fillText(scr[Math.floor(hash2D(x, y, lockTick + 3) * scr.length)], px, py)
        continue
      }

      const charIdx = Math.max(1, Math.min(rampLast, Math.round(val * rampLast)))
      const ch = ramp[charIdx]

      if (w > 0.3 || (isCrest && quietFactor > 0.55)) {
        ctx.fillStyle = ASCII_PALETTE.cobalt
      } else if (w > 0.11) {
        ctx.fillStyle = ASCII_PALETTE.cobaltBright
      } else if (val > 0.62) {
        ctx.fillStyle = ASCII_PALETTE.ink
      } else if (val > 0.38) {
        ctx.fillStyle = ASCII_PALETTE.inkSoft
      } else if (val > 0.2) {
        ctx.fillStyle = ASCII_PALETTE.inkMid
      } else {
        ctx.fillStyle = ASCII_PALETTE.inkGhost
      }

      ctx.fillText(ch, px, py)
    }
  }
}

// ── 2. Act 1: Interactive Architectural Espresso Cup & Cross-Wind Steam ────────

export function renderIdentityCaffeineAscii({
  ctx,
  width,
  height,
  time,
  windX,
  gustEnergy,
  pointerY,
  paused,
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  time: number
  windX: number // -1..1 horizontal breeze controlled by cursor/facts
  gustEnergy: number // 0..1 extra curl turbulence
  pointerY: number // 0..1 or -1
  paused: boolean
}) {
  ctx.fillStyle = ASCII_PALETTE.surface
  ctx.fillRect(0, 0, width, height)

  const cellHeight = width < 520 ? 10 : 12.5
  const cellWidth = cellHeight * CELL_W_RATIO
  const cols = Math.floor(width / cellWidth)
  const rows = Math.floor(height / cellHeight)
  const t = paused ? 1.2 : time
  const cx = Math.floor(cols * 0.5)
  const cupTopRow = Math.floor(rows * 0.6)
  const cupBottomRow = Math.floor(rows * 0.87)
  const cupHalfW = Math.max(9, Math.min(20, Math.floor(cols * 0.14)))
  const saucerRow = cupBottomRow + 1
  const pyBias = pointerY >= 0 ? (0.5 - pointerY) * 0.35 : 0

  ctx.font = `600 ${cellHeight * 0.98}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  // Subtle ambient drafting grid dots across the stone background.
  ctx.fillStyle = "rgba(13, 13, 15, 0.1)"
  for (let y = 1; y < rows; y += 3) {
    for (let x = 2; x < cols; x += 6) {
      if ((x + y) % 12 === 0) {
        ctx.fillText("·", (x + 0.5) * cellWidth, (y + 0.5) * cellHeight)
      }
    }
  }

  // Rising laminar ASCII steam plumes bent smoothly by cursor cross-wind!
  const steamStrands = [-0.62, -0.32, 0, 0.32, 0.62]
  const steamChars = "~)(sS:"
  const windPush = windX * (1 + gustEnergy * 0.9) * (cols * 0.22)

  for (let s = 0; s < steamStrands.length; s++) {
    const baseCol = cx + steamStrands[s] * cupHalfW
    for (let y = cupTopRow - 1; y >= 1; y--) {
      const hFrac = (cupTopRow - y) / Math.max(1, cupTopRow - 1)
      const sway =
        Math.sin(hFrac * (7.5 + pyBias * 2) - t * (2.6 + gustEnergy * 1.4) + s * 1.35) *
          (1.6 + hFrac * (2.4 + gustEnergy * 2.2)) +
        windPush * Math.pow(hFrac, 1.55)
      const drawCol = Math.round(baseCol + sway)
      if (drawCol < 1 || drawCol >= cols - 1) continue

      const alpha = (1 - Math.pow(hFrac, 1.65)) * (s === 2 ? 0.96 : 0.72)
      const isCobalt =
        (Math.abs(windX) > 0.18 || gustEnergy > 0.25) &&
        hFrac > 0.18 &&
        (s === 2 || Math.sin(y * 0.7 - t * 4 + s) > 0.35)

      ctx.fillStyle = isCobalt
        ? `rgba(0, 50, 219, ${Math.max(0.25, alpha).toFixed(2)})`
        : `rgba(13, 13, 15, ${Math.max(0.18, alpha).toFixed(2)})`
      const charIdx = Math.floor(Math.abs(y * 0.7 + t * 5 + s)) % steamChars.length
      ctx.fillText(steamChars[charIdx], (drawCol + 0.5) * cellWidth, (y + 0.5) * cellHeight)

      // Occasional drifting ember/steam droplet along wind tail.
      if (hFrac > 0.38 && hash2D(s, y, Math.floor(t * 7)) > 0.84) {
        const dropX = drawCol + (windX >= 0 ? 2 : -2)
        if (dropX > 0 && dropX < cols) {
          ctx.fillStyle = isCobalt ? ASCII_PALETTE.cobaltBright : ASCII_PALETTE.inkLight
          ctx.fillText("·", (dropX + 0.5) * cellWidth, (y + 0.5) * cellHeight)
        }
      }
    }
  }

  // Architectural espresso cup + crema surface + sculpted handle + saucer.
  for (let y = cupTopRow; y <= cupBottomRow; y++) {
    const vFrac = (y - cupTopRow) / Math.max(1, cupBottomRow - cupTopRow)
    const halfW = Math.round(cupHalfW * (1 - Math.pow(vFrac, 2.2) * 0.28))
    for (let x = cx - halfW; x <= cx + halfW; x++) {
      if (x < 0 || x >= cols) continue
      const onRim = y === cupTopRow
      const onLeftEdge = x === cx - halfW
      const onRightEdge = x === cx + halfW
      const onBottom = y === cupBottomRow
      const px = (x + 0.5) * cellWidth
      const py = (y + 0.5) * cellHeight

      if (onRim) {
        ctx.fillStyle = ASCII_PALETTE.ink
        ctx.fillText(x === cx - halfW || x === cx + halfW ? "+" : "=", px, py)
      } else if (y === cupTopRow + 1) {
        // Hot dark espresso crema line!
        const ripple = Math.sin(x * 0.65 - t * 3.2) > 0.25
        ctx.fillStyle = ripple ? ASCII_PALETTE.cobalt : ASCII_PALETTE.inkSoft
        ctx.fillText(ripple ? "~" : "-", px, py)
      } else if (onLeftEdge || onRightEdge) {
        ctx.fillStyle = ASCII_PALETTE.ink
        ctx.fillText(onLeftEdge ? "\\" : "/", px, py)
      } else if (onBottom) {
        ctx.fillStyle = ASCII_PALETTE.ink
        ctx.fillText("_", px, py)
      } else {
        // Ceramic shading across the cup belly.
        const u = (x - (cx - halfW)) / Math.max(1, halfW * 2)
        const lit = Math.abs(u - 0.3) < 0.16
        ctx.fillStyle = u > 0.62 ? ASCII_PALETTE.ink : lit ? ASCII_PALETTE.inkLight : ASCII_PALETTE.inkMid
        ctx.fillText(u > 0.72 ? "▓" : u > 0.48 ? "▒" : lit ? "·" : ":", px, py)
      }
    }

    // Espresso handle on the right side.
    if (vFrac > 0.16 && vFrac < 0.78) {
      const hArc = Math.sin(((vFrac - 0.16) / 0.62) * Math.PI)
      const hCol = cx + halfW + Math.round(1 + hArc * 4.5)
      if (hCol < cols) {
        ctx.fillStyle = ASCII_PALETTE.ink
        ctx.fillText(hArc > 0.85 ? "]" : ")", (hCol + 0.5) * cellWidth, (y + 0.5) * cellHeight)
      }
    }
  }

  // Flat saucer baseline below cup.
  if (saucerRow < rows) {
    const saucerHalf = cupHalfW + 5
    for (let x = cx - saucerHalf; x <= cx + saucerHalf; x++) {
      if (x < 0 || x >= cols) continue
      const onTip = x === cx - saucerHalf || x === cx + saucerHalf
      ctx.fillStyle = onTip ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
      ctx.fillText(onTip ? "═" : "█", (x + 0.5) * cellWidth, (saucerRow + 0.5) * cellHeight)
    }
  }
}

// ── 3. Orthographic Side-Profile Car Morph + Wind Tunnel + X-Ray Lens (Garage) ──

export interface AsciiImageField {
  cols: number
  rows: number
  darkness: Float32Array
  gradMag: Float32Array
  gradAngle: Float32Array
  topSurface: Float32Array // row index (float) of top car silhouette per column, or -1
  groundRow: number
  noseCol: number
  tailCol: number
  drawBox: { x: number; y: number; w: number; h: number }
}

export function computeImageDrawBox(
  imgW: number,
  imgH: number,
  stageW: number,
  stageH: number,
  maxWidthFrac = 0.86,
  maxHeightFrac = 0.72,
  centerYFrac = 0.5
) {
  const imgAspect = imgW / imgH
  let w = stageW * maxWidthFrac
  let h = w / imgAspect
  if (h > stageH * maxHeightFrac) {
    h = stageH * maxHeightFrac
    w = h * imgAspect
  }
  return {
    x: (stageW - w) / 2,
    y: stageH * centerYFrac - h / 2,
    w,
    h,
  }
}

export function sampleImageForStage(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  stageW: number,
  stageH: number,
  centerYFrac = 0.5
): AsciiImageField {
  const safeCols = Math.max(16, Math.floor(cols))
  const safeRows = Math.max(10, Math.floor(rows))
  const size = safeCols * safeRows

  const darkness = new Float32Array(size)
  const gradMag = new Float32Array(size)
  const gradAngle = new Float32Array(size)
  const topSurface = new Float32Array(safeCols).fill(-1)

  const box = computeImageDrawBox(
    img.naturalWidth || 16,
    img.naturalHeight || 9,
    stageW,
    stageH,
    stageW < 640 ? 0.96 : 0.88,
    stageW < 640 ? 0.92 : 0.76,
    centerYFrac
  )

  if (!img.naturalWidth || !img.naturalHeight) {
    return {
      cols: safeCols,
      rows: safeRows,
      darkness,
      gradMag,
      gradAngle,
      topSurface,
      groundRow: Math.floor(safeRows * 0.78),
      noseCol: Math.floor(safeCols * 0.85),
      tailCol: Math.floor(safeCols * 0.15),
      drawBox: box,
    }
  }

  const off = document.createElement("canvas")
  off.width = safeCols
  off.height = safeRows
  const ctx = off.getContext("2d", { willReadFrequently: true })
  if (!ctx) {
    return {
      cols: safeCols,
      rows: safeRows,
      darkness,
      gradMag,
      gradAngle,
      topSurface,
      groundRow: Math.floor(safeRows * 0.78),
      noseCol: Math.floor(safeCols * 0.85),
      tailCol: Math.floor(safeCols * 0.15),
      drawBox: box,
    }
  }

  ctx.fillStyle = "#F5F5F3"
  ctx.fillRect(0, 0, safeCols, safeRows)

  const sx = (box.x / stageW) * safeCols
  const sy = (box.y / stageH) * safeRows
  const sw = (box.w / stageW) * safeCols
  const sh = (box.h / stageH) * safeRows
  ctx.drawImage(img, sx, sy, sw, sh)

  const pixels = ctx.getImageData(0, 0, safeCols, safeRows).data
  const raw = new Float32Array(size)
  let minD = 1
  let maxD = 0

  for (let i = 0; i < size; i++) {
    const p = i * 4
    const lum = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255
    const d = 1 - lum
    raw[i] = d
    if (d < minD) minD = d
    if (d > maxD) maxD = d
  }

  const span = Math.max(0.28, maxD - minD)
  for (let i = 0; i < size; i++) {
    const norm = Math.max(0, Math.min(1, (raw[i] - minD - 0.068) / (span * 0.87)))
    darkness[i] = Math.pow(norm, 0.9)
  }

  const at = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(safeCols - 1, x))
    const cy = Math.max(0, Math.min(safeRows - 1, y))
    return darkness[cy * safeCols + cx]
  }

  for (let y = 0; y < safeRows; y++) {
    for (let x = 0; x < safeCols; x++) {
      const gx =
        -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) +
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)
      const gy =
        -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) +
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)
      const idx = y * safeCols + x
      gradMag[idx] = Math.min(1, Math.hypot(gx, gy) * 1.18)
      gradAngle[idx] = Math.atan2(gy, gx)
    }
  }

  // Extract top aerodynamic silhouette curve per column + ground contact row.
  const rawTop = new Float32Array(safeCols).fill(-1)
  let tailCol = safeCols
  let noseCol = 0
  let groundRow = 0

  for (let x = 0; x < safeCols; x++) {
    for (let y = 0; y < safeRows; y++) {
      const d = darkness[y * safeCols + x]
      const m = gradMag[y * safeCols + x]
      if (d > 0.16 || m > 0.25) {
        if (rawTop[x] < 0) {
          rawTop[x] = y
          if (x < tailCol) tailCol = x
          if (x > noseCol) noseCol = x
        }
        if (d > 0.42 && y > groundRow) groundRow = y
      }
    }
  }

  // 3-tap box smooth so streamlines glide fluidly over the roof, windshield & rear wing.
  for (let x = 0; x < safeCols; x++) {
    if (rawTop[x] < 0) continue
    let sum = 0
    let count = 0
    for (let k = -2; k <= 2; k++) {
      const nx = x + k
      if (nx >= 0 && nx < safeCols && rawTop[nx] >= 0) {
        sum += rawTop[nx]
        count++
      }
    }
    topSurface[x] = count > 0 ? sum / count : rawTop[x]
  }

  return {
    cols: safeCols,
    rows: safeRows,
    darkness,
    gradMag,
    gradAngle,
    topSurface,
    groundRow: groundRow || Math.floor(safeRows * 0.78),
    noseCol: noseCol > tailCol ? noseCol : Math.floor(safeCols * 0.85),
    tailCol: tailCol < safeCols ? tailCol : Math.floor(safeCols * 0.15),
    drawBox: box,
  }
}

export function renderGarageCinemaFrame({
  ctx,
  width,
  height,
  cellHeight,
  fieldA,
  fieldB,
  blend,
  mode,
  time,
  lensX,
  lensY,
  lensRadius,
  paused,
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  cellHeight: number
  fieldA: AsciiImageField
  fieldB: AsciiImageField | null
  blend: number
  mode: GarageRenderMode
  time: number
  lensX: number
  lensY: number
  lensRadius: number
  paused: boolean
}) {
  ctx.clearRect(0, 0, width, height)

  const cellWidth = cellHeight * CELL_W_RATIO
  const { cols, rows } = fieldA
  const ramp = RAMPS.ink
  const rampLast = ramp.length - 1
  const scramble = RAMPS.scramble
  const tick = paused ? 0 : Math.floor(time * 12)
  const canMorph =
    fieldB !== null &&
    fieldB.cols === cols &&
    fieldB.rows === rows
  const isMorphing = canMorph && blend > 0.01 && blend < 0.99
  const lensActive = lensRadius > 8
  const isShockwave = lensRadius > Math.max(width, height) * 0.34

  ctx.font = `500 ${cellHeight * 1.02}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  // Subtle locked ground datum line under the tires so alignment feels engineered.
  const gRow =
    canMorph && fieldB
      ? Math.round(fieldA.groundRow * (1 - blend) + fieldB.groundRow * blend)
      : fieldA.groundRow
  const groundY = (gRow + 0.65) * cellHeight
  ctx.fillStyle = "rgba(13, 13, 15, 0.16)"
  for (let x = 2; x < cols - 2; x += 2) {
    const px = (x + 0.5) * cellWidth
    if (lensActive && Math.hypot(px - lensX, groundY - lensY) < lensRadius) continue
    ctx.fillText("-", px, groundY)
  }

  for (let y = 0; y < rows; y++) {
    const py = (y + 0.5) * cellHeight
    const ny = y / rows

    for (let x = 0; x < cols; x++) {
      const px = (x + 0.5) * cellWidth
      const nx = x / cols
      const idx = y * cols + x

      let distToLens = Infinity
      if (lensActive) {
        distToLens = Math.hypot(px - lensX, py - lensY)
        if (distToLens < lensRadius - cellHeight * 0.7) {
          continue
        }
      }

      let d = fieldA.darkness[idx]
      let mag = fieldA.gradMag[idx]
      let angle = fieldA.gradAngle[idx]
      let onMorphFront = false

      if (canMorph && fieldB && blend >= 0.99) {
        d = fieldB.darkness[idx]
        mag = fieldB.gradMag[idx]
        angle = fieldB.gradAngle[idx]
      } else if (isMorphing && fieldB) {
        // Horizontal sweep from front nose (right) to rear tail (left) matching right-facing direction!
        const wave = 1 - nx * 0.88 - ny * 0.12
        const localThreshold = blend * 1.24 - 0.12
        const diff = wave - localThreshold
        if (diff < -0.075) {
          d = fieldB.darkness[idx]
          mag = fieldB.gradMag[idx]
          angle = fieldB.gradAngle[idx]
        } else if (diff < 0.075) {
          const mix = 1 - (diff + 0.075) / 0.15
          d = fieldA.darkness[idx] * (1 - mix) + fieldB.darkness[idx] * mix
          mag = fieldA.gradMag[idx] * (1 - mix) + fieldB.gradMag[idx] * mix
          angle = fieldB.gradAngle[idx]
          onMorphFront = true
        }
      }

      const rimThickness = isShockwave ? cellHeight * 2.2 : cellHeight * 1.25
      const onLensRim =
        lensActive &&
        distToLens <= lensRadius + rimThickness &&
        distToLens >= lensRadius - cellHeight * 0.7
      if (onLensRim) {
        if (d > 0.05 || mag > 0.14 || hash2D(x, y, tick) > (isShockwave ? 0.34 : 0.48)) {
          ctx.fillStyle = ASCII_PALETTE.cobalt
          ctx.fillText(
            mag > 0.2 ? edgeChar(angle, mag) : isShockwave ? "#" : "+",
            px,
            py
          )
        }
        continue
      }

      const shimmer = paused ? 0 : Math.sin(nx * 5.2 - time * 1.3 + ny * 1.2) * 0.032

      if (onMorphFront) {
        if (d > 0.05 || mag > 0.14 || hash2D(x, y, tick + 5) > 0.6) {
          ctx.fillStyle =
            Math.abs(Math.sin(x * 0.4 + y * 0.2 + tick)) > 0.35
              ? ASCII_PALETTE.cobalt
              : ASCII_PALETTE.ink
          ctx.fillText(
            scramble[Math.floor(hash2D(x, y, tick) * scramble.length)],
            px,
            py
          )
        }
        continue
      }

      if (mode === "edge") {
        if (mag > 0.125) {
          const ch = edgeChar(angle, mag)
          ctx.fillStyle =
            mag > 0.76
              ? ASCII_PALETTE.cobalt
              : mag > 0.36
                ? ASCII_PALETTE.ink
                : ASCII_PALETTE.inkSoft
          ctx.fillText(ch, px, py)
        } else if (d > 0.56) {
          ctx.fillStyle = ASCII_PALETTE.inkLight
          ctx.fillText(d > 0.8 ? "+" : ".", px, py)
        }
        continue
      }

      if (mode === "aero") {
        // High-precision dark silhouette blueprint beneath the cobalt wind-tunnel streamlines.
        if (mag > 0.15) {
          ctx.fillStyle = mag > 0.6 ? ASCII_PALETTE.ink : ASCII_PALETTE.inkSoft
          ctx.fillText(edgeChar(angle, mag), px, py)
        } else if (d > 0.35) {
          ctx.fillStyle = d > 0.72 ? ASCII_PALETTE.inkMid : ASCII_PALETTE.inkGhost
          ctx.fillText(d > 0.72 ? "▒" : "·", px, py)
        }
        continue
      }

      const adj = d > 0.06 ? Math.max(0, Math.min(1, d + shimmer)) : 0
      if (adj < 0.082 && mag < 0.24) continue

      const blended = Math.min(1, adj * 0.96 + mag * 0.25)
      const rIdx = Math.max(1, Math.min(rampLast, Math.round(blended * rampLast)))
      const ch = ramp[rIdx]

      if (blended > 0.74) {
        ctx.fillStyle = ASCII_PALETTE.ink
      } else if (blended > 0.45) {
        ctx.fillStyle = ASCII_PALETTE.inkSoft
      } else if (blended > 0.22) {
        ctx.fillStyle = ASCII_PALETTE.inkMid
      } else {
        ctx.fillStyle = ASCII_PALETTE.inkLight
      }

      ctx.fillText(ch, px, py)
    }
  }

  // Real-time aerodynamic ASCII Wind-Tunnel Streamlines (flow rushing RIGHT -> LEFT over car profile!).
  if (mode === "aero") {
    const t = paused ? 1.0 : time
    const blendedTail =
      canMorph && fieldB
        ? Math.round(fieldA.tailCol * (1 - blend) + fieldB.tailCol * blend)
        : fieldA.tailCol
    const blendedNose =
      canMorph && fieldB
        ? Math.round(fieldA.noseCol * (1 - blend) + fieldB.noseCol * blend)
        : fieldA.noseCol

    const getSurfaceRow = (x: number): number => {
      const cx = Math.max(0, Math.min(cols - 1, x))
      const sA = fieldA.topSurface[cx]
      if (!canMorph || !fieldB) return sA
      const sB = fieldB.topSurface[cx]
      if (sA < 0 && sB < 0) return -1
      if (sA < 0) return sB
      if (sB < 0) return sA
      return sA * (1 - blend) + sB * blend
    }

    const lines = 11
    const baseGap = Math.max(1.3, (rows * 0.34) / lines)
    ctx.font = `700 ${cellHeight * 1.02}px ${CANVAS_MONO_STACK}`

    for (let l = 0; l < lines; l++) {
      const clearance = 0.8 + l * baseGap
      const speed = 34 + (lines - l) * 3.2
      const headOffset = (t * speed + l * 11) % 14
      let prevY = -1

      for (let x = cols - 1; x >= 0; x--) {
        // Compute natural undisturbed air height near ground datum.
        const freeRow = gRow - 1.2 - l * baseGap * 1.18
        let targetRow = freeRow
        let inWake = false
        let onWing = false

        const surf = getSurfaceRow(x)
        if (surf >= 0) {
          // Deflect upward smoothly hugging the roof, windshield & rear wing!
          const influence = Math.max(0, 1 - l / (lines * 1.15))
          const deflected = surf - 1.15 - clearance * (0.42 + (l / lines) * 0.65)
          targetRow = Math.min(freeRow, deflected * influence + freeRow * (1 - influence))
          if (x < blendedTail + 6) onWing = true
        } else if (x > blendedNose && x < blendedNose + 14) {
          // Gentle nose bow-wave lift ahead of the bumper.
          const aheadFrac = 1 - (x - blendedNose) / 14
          const noseSurf = getSurfaceRow(blendedNose)
          if (noseSurf >= 0) {
            const lift = Math.max(0, (freeRow - (noseSurf - clearance * 0.5)) * aheadFrac * aheadFrac * 0.6)
            targetRow = freeRow - lift
          }
        } else if (x < blendedTail) {
          // Swirling turbulent wake vortices trailing behind the rear tail / K39 wing!
          inWake = true
          const wakeDist = (blendedTail - x) / Math.max(1, blendedTail)
          const tailSurf = getSurfaceRow(blendedTail + 2)
          const anchor = tailSurf >= 0 ? tailSurf - 0.5 : freeRow
          const vortex =
            Math.sin((blendedTail - x) * 0.42 - t * 9.5 + l * 1.15) *
            (1.1 + wakeDist * 2.8) *
            Math.max(0.25, 1 - l / lines)
          targetRow =
            anchor * Math.exp(-wakeDist * 1.6) +
            freeRow * (1 - Math.exp(-wakeDist * 1.6)) -
            clearance * 0.48 +
            vortex
        }

        if (targetRow < 0.5 || targetRow > rows - 1) continue
        const px = (x + 0.5) * cellWidth
        const py = (targetRow + 0.5) * cellHeight
        if (lensActive && Math.hypot(px - lensX, py - lensY) < lensRadius + cellHeight) {
          prevY = targetRow
          continue
        }

        const slope = prevY >= 0 ? targetRow - prevY : 0
        prevY = targetRow

        const pulse = (cols - x + headOffset) % 14
        const isPacket = pulse < 4
        const ch = inWake
          ? pulse < 2
            ? "~"
            : pulse % 2 === 0
              ? "@"
              : ":"
          : onWing
            ? "^"
            : slope < -0.18
              ? "\\"
              : slope > 0.18
                ? "/"
                : isPacket
                  ? "<"
                  : "="

        if (isPacket || onWing) {
          ctx.fillStyle = ASCII_PALETTE.cobalt
        } else if (inWake) {
          ctx.fillStyle = pulse < 6 ? ASCII_PALETTE.cobaltBright : ASCII_PALETTE.inkMid
        } else {
          ctx.fillStyle = "rgba(0, 50, 219, 0.36)"
        }
        ctx.fillText(ch, px, py)
      }
    }
  }
}

// ── 4. Full-Bleed Interactive Klein Cobalt ASCII Scenes (Dreams) ─────────────

const MONACO_POINTS: Array<[number, number, string?]> = [
  [0.24, 0.81, "START"],
  [0.20, 0.72],
  [0.16, 0.59],
  [0.14, 0.44, "STE-DEVOTE"],
  [0.18, 0.32],
  [0.27, 0.25],
  [0.37, 0.20],
  [0.49, 0.16, "CASINO"],
  [0.61, 0.16],
  [0.72, 0.21],
  [0.80, 0.27, "MIRABEAU"],
  [0.84, 0.35],
  [0.87, 0.43, "HAIRPIN"],
  [0.81, 0.46],
  [0.74, 0.42],
  [0.71, 0.36],
  [0.77, 0.33],
  [0.85, 0.37],
  [0.88, 0.48],
  [0.85, 0.58, "TUNNEL"],
  [0.76, 0.63],
  [0.65, 0.65],
  [0.54, 0.66, "CHICANE"],
  [0.47, 0.61],
  [0.41, 0.66],
  [0.38, 0.74, "TABAC"],
  [0.46, 0.79, "SWIMMING POOL"],
  [0.56, 0.77],
  [0.62, 0.82],
  [0.52, 0.87],
  [0.39, 0.86, "RASCASSE"],
  [0.30, 0.86],
]

function sampleClosedSpline(
  points: Array<[number, number, string?]>,
  samples = 300
): Array<[number, number]> {
  const out: Array<[number, number]> = []
  const n = points.length
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * n
    const idx = Math.floor(t)
    const u = t - idx
    const p0 = points[(idx - 1 + n) % n]
    const p1 = points[idx % n]
    const p2 = points[(idx + 1) % n]
    const p3 = points[(idx + 2) % n]
    const u2 = u * u
    const u3 = u2 * u
    const x =
      0.5 *
      (2 * p1[0] +
        (-p0[0] + p2[0]) * u +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
    const y =
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * u +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
    out.push([x, y])
  }
  return out
}

const MONACO_SPLINE = sampleClosedSpline(MONACO_POINTS, 300)

export interface CarveTrailPoint {
  x: number // normalized 0..1 inside canvas
  y: number // normalized 0..1 inside canvas
}

export function renderDreamAsciiScene({
  ctx,
  width,
  height,
  scene,
  time,
  pointerX,
  pointerY,
  paused,
  carveTrail = [],
  topPadFrac = 0.08,
  botPadFrac = 0.14,
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  scene: DreamSceneId
  time: number
  pointerX: number
  pointerY: number
  paused: boolean
  carveTrail?: CarveTrailPoint[]
  topPadFrac?: number
  botPadFrac?: number
}) {
  ctx.fillStyle = ASCII_PALETTE.cobalt
  ctx.fillRect(0, 0, width, height)

  const cellHeight = width < 520 ? 10.5 : 12
  const cellWidth = cellHeight * CELL_W_RATIO
  const cols = Math.floor(width / cellWidth)
  const rows = Math.floor(height / cellHeight)
  const t = paused ? 1.4 : time
  const pxBias = pointerX >= 0 ? (pointerX - 0.5) * 0.14 : 0
  const pyBias = pointerY >= 0 ? (pointerY - 0.5) * 0.1 : 0

  ctx.font = `500 ${cellHeight * 0.98}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  if (scene === "monaco-gp") {
    // Full-bleed harbor shimmer + twin racing tracers reacting to cursor pace!
    ctx.fillStyle = "rgba(245, 245, 243, 0.14)"
    for (let y = 0; y < rows; y += 2) {
      const ny = y / rows
      for (let x = 0; x < cols; x += 2) {
        const nx = x / cols
        const wave = Math.sin(nx * 16 + t * 0.9) * Math.cos(ny * 10 - t * 0.6)
        if (wave > 0.66) {
          ctx.fillText("·", (x + 0.5) * cellWidth, (y + 0.5) * cellHeight)
        }
      }
    }

    const padX = cols * 0.12
    const padTop = rows * (topPadFrac + 0.04)
    const padBot = rows * (botPadFrac + 0.04)
    const usableW = cols - padX * 2
    const usableH = rows - padTop - padBot
    const paceBoost = pointerX >= 0 ? 1 + Math.abs(pointerX - 0.5) * 0.9 : 1

    const head1 = Math.floor(((t * 0.15 * paceBoost) % 1) * MONACO_SPLINE.length)
    const head2 = (head1 + Math.floor(MONACO_SPLINE.length * 0.42)) % MONACO_SPLINE.length
    const trailLen = 38

    for (let i = 0; i < MONACO_SPLINE.length; i++) {
      const [sx, sy] = MONACO_SPLINE[i]
      const cx = Math.round(padX + (sx + pxBias * 0.18) * usableW)
      const cy = Math.round(padTop + (sy + pyBias * 0.18) * usableH)

      const behind1 = (head1 - i + MONACO_SPLINE.length) % MONACO_SPLINE.length
      const behind2 = (head2 - i + MONACO_SPLINE.length) % MONACO_SPLINE.length
      const lead = behind1 < 3 || behind2 < 3
      const onTrail = behind1 < trailLen || behind2 < trailLen * 0.72

      if (lead) {
        ctx.fillStyle = "#FFFFFF"
        ctx.fillText("@", (cx + 0.5) * cellWidth, (cy + 0.5) * cellHeight)
        ctx.fillText("▓", (cx + 1.5) * cellWidth, (cy + 0.5) * cellHeight)
        ctx.fillText("▓", (cx - 0.5) * cellWidth, (cy + 0.5) * cellHeight)
      } else if (onTrail) {
        const b = behind1 < trailLen ? behind1 / trailLen : behind2 / (trailLen * 0.72)
        const fade = 1 - b
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + fade * 0.55).toFixed(2)})`
        ctx.fillText(fade > 0.52 ? "█" : "▒", (cx + 0.5) * cellWidth, (cy + 0.5) * cellHeight)
      } else {
        ctx.fillStyle = i % 3 === 0 ? "rgba(245, 245, 243, 0.88)" : "rgba(245, 245, 243, 0.44)"
        ctx.fillText(i % 2 === 0 ? "+" : ":", (cx + 0.5) * cellWidth, (cy + 0.5) * cellHeight)
      }
    }

    ctx.font = `700 ${Math.max(9.5, Math.min(12, cellHeight * 0.88))}px ${CANVAS_MONO_STACK}`
    ctx.fillStyle = "#FFFFFF"
    const LABEL_OFFSETS: Record<string, [number, number]> = {
      START: [-3.4, 0.9],
      "STE-DEVOTE": [-4.8, -1.7],
      CASINO: [0, -2.0],
      MIRABEAU: [3.6, -1.8],
      HAIRPIN: [4.0, 0.2],
      TUNNEL: [3.2, 1.9],
      CHICANE: [0, -2.0],
      TABAC: [-3.2, -1.1],
      "SWIMMING POOL": [0.5, 2.0],
      RASCASSE: [0, 2.0],
    }
    MONACO_POINTS.forEach(([sx, sy, label]) => {
      if (!label) return
      const [ox, oy] = LABEL_OFFSETS[label] ?? [0, -1.6]
      const tx = (padX + (sx + pxBias * 0.18) * usableW + ox) * cellWidth
      const ty = (padTop + (sy + pyBias * 0.18) * usableH + oy) * cellHeight
      ctx.fillText(
        label,
        Math.max(44, Math.min(width - 44, tx)),
        Math.max(cellHeight + 12, Math.min(height - cellHeight - 12, ty))
      )
    })
    return
  }

  if (scene === "miami") {
    const ramp = " ·~-=+*#%@"
    const maxR = ramp.length - 1
    const sunX = 0.62 + pxBias * 0.4
    const sunY = 0.34 + pyBias * 0.2
    const leftPalm = 0.2
    const rightPalm = 0.84

    for (let y = 0; y < rows; y++) {
      const ny = y / rows
      const py = (y + 0.5) * cellHeight
      for (let x = 0; x < cols; x++) {
        const px = (x + 0.5) * cellWidth
        const nx = x / cols

        const sDist = Math.hypot((nx - sunX) * (width / Math.max(1, height)) * 0.78, ny - sunY)
        if (sDist < 0.21 && ny < 0.58) {
          const slice = ny < 0.36 || Math.sin(ny * 82 - t * 2.2) > -0.2
          if (slice) {
            ctx.fillStyle = sDist < 0.13 ? "#FFFFFF" : "rgba(245, 245, 243, 0.78)"
            ctx.fillText(sDist < 0.12 ? "█" : "▒", px, py)
            continue
          }
        }

        // Dual swaying palms flanking the Art Deco horizon.
        const drawPalm = (baseX: number, lean: number, phase: number, topY: number) => {
          const tx =
            baseX +
            Math.sin(ny * 3.1) * lean +
            Math.sin(t * 0.9 + phase) * (1 - ny) * 0.015
          if (ny > topY && ny < 0.86 && Math.abs(nx - tx) < 0.011) {
            ctx.fillStyle = "rgba(245, 245, 243, 0.95)"
            ctx.fillText("#", px, py)
            return true
          }
          const cDist = Math.hypot((nx - tx) * (width / Math.max(1, height)) * 0.7, ny - topY)
          if (cDist < 0.16 && cDist > 0.01) {
            const ang = Math.atan2(ny - topY, (nx - tx) * 1.4)
            const frond = Math.cos(ang * 5 + Math.sin(t * 0.85 + phase) * 0.18)
            if (frond > 0.64) {
              ctx.fillStyle = "#FFFFFF"
              ctx.fillText("*", px, py)
              return true
            }
          }
          return false
        }

        if (drawPalm(leftPalm, 0.045, 0, 0.28) || drawPalm(rightPalm, -0.04, 1.4, 0.36)) {
          continue
        }

        if (ny >= 0.56) {
          const depth = (ny - 0.56) / 0.44
          const w = Math.sin(nx * 16 + t * 1.6 + ny * 22) * 0.5 + 0.5
          const reflect = Math.exp(-Math.pow((nx - sunX) * 4.5, 2)) * 0.62
          let ripple = 0
          if (pointerX >= 0 && pointerY >= 0.5) {
            const rd = Math.hypot((nx - pointerX) * 1.8, ny - pointerY)
            if (rd < 0.28) {
              ripple = Math.max(0, Math.sin(rd * 46 - t * 8.5)) * (1 - rd / 0.28) * 0.85
            }
          }
          const v = Math.min(1, w * 0.38 + reflect + depth * 0.22 + ripple)
          if (v > 0.25) {
            ctx.fillStyle = ripple > 0.25 || v > 0.72 ? "#FFFFFF" : "rgba(245, 245, 243, 0.52)"
            ctx.fillText(ripple > 0.35 ? "█" : ramp[Math.round(v * maxR)], px, py)
          }
        }
      }
    }
    return
  }

  if (scene === "snowboard") {
    // 3D shaded alpine peaks + wind-blown snow + LIVE pointer powder carving trail!
    const windShift = pointerX >= 0 ? (pointerX - 0.5) * 9 : 0
    for (let y = 0; y < rows; y++) {
      const ny = y / rows
      const py = (y + 0.5) * cellHeight
      for (let x = 0; x < cols; x++) {
        const px = (x + 0.5) * cellWidth
        const nx = x / cols

        const sx = ((x - Math.round(t * windShift)) % cols + cols) % cols
        const snowSeed = hash2D(sx, ((Math.floor(y - t * 6.5) % rows) + rows) % rows, 9)
        if (snowSeed > 0.991) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.88)"
          ctx.fillText("*", px, py)
          continue
        }

        const farPeak =
          0.34 -
          Math.exp(-Math.pow((nx - 0.25 + pxBias * 0.2) * 4.2, 2)) * 0.22 -
          Math.exp(-Math.pow((nx - 0.8 + pxBias * 0.15) * 3.6, 2)) * 0.25
        const midPeak =
          0.49 -
          Math.exp(-Math.pow((nx - 0.52 + pxBias * 0.3) * 2.9, 2)) * 0.33 +
          Math.sin(nx * 18) * 0.014
        const nearSlope = 0.62 + (nx - 0.18) * 0.16 + Math.sin(nx * 6 + t * 0.4) * 0.025

        if (ny > nearSlope) {
          const d = (ny - nearSlope) / 0.38
          const autoCarve =
            0.3 + (ny - 0.56) * 0.85 + Math.sin((ny - t * 0.18) * 18) * 0.075
          const onAutoCarve = carveTrail.length < 3 && Math.abs(nx - autoCarve) < 0.025
          if (onAutoCarve) {
            ctx.fillStyle = "#FFFFFF"
            ctx.fillText(hash2D(x, y, Math.floor(t * 8)) > 0.45 ? "█" : "▓", px, py)
          } else {
            ctx.fillStyle = `rgba(245, 245, 243, ${(0.22 + d * 0.36).toFixed(2)})`
            ctx.fillText(d > 0.55 ? "=" : "-", px, py)
          }
        } else if (ny > midPeak) {
          const isLit = nx < 0.52 + pxBias * 0.3
          const edge = Math.abs(ny - midPeak) < 0.024
          if (edge) {
            ctx.fillStyle = "#FFFFFF"
            ctx.fillText("█", px, py)
          } else if (isLit) {
            const fade = Math.max(0.25, 1 - (ny - midPeak) * 2.0)
            ctx.fillStyle = `rgba(245, 245, 243, ${(fade * 0.85).toFixed(2)})`
            ctx.fillText(fade > 0.6 ? "▓" : "▒", px, py)
          } else {
            ctx.fillStyle = "rgba(245, 245, 243, 0.28)"
            ctx.fillText((x + y) % 2 === 0 ? ":" : "░", px, py)
          }
        } else if (ny > farPeak) {
          ctx.fillStyle =
            Math.abs(ny - farPeak) < 0.02
              ? "rgba(255, 255, 255, 0.8)"
              : "rgba(245, 245, 243, 0.22)"
          ctx.fillText(Math.abs(ny - farPeak) < 0.02 ? "^" : "·", px, py)
        }
      }
    }

    // Draw visitor's live carved powder trail on top of the mountain!
    if (carveTrail.length > 0) {
      ctx.font = `700 ${cellHeight * 1.05}px ${CANVAS_MONO_STACK}`
      for (let i = 0; i < carveTrail.length; i++) {
        const pt = carveTrail[i]
        const ageFrac = i / Math.max(1, carveTrail.length - 1)
        const gx = Math.round(pt.x * cols)
        const gy = Math.round(pt.y * rows)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.3 + ageFrac * 0.7).toFixed(2)})`
        ctx.fillText(ageFrac > 0.65 ? "█" : ageFrac > 0.35 ? "▓" : "▒", (gx + 0.5) * cellWidth, (gy + 0.5) * cellHeight)
        if (ageFrac > 0.72) {
          ctx.fillText("*", (gx + 1.5) * cellWidth, (gy - 0.5) * cellHeight)
        }
      }
    }
    return
  }

  // silicon-valley: Twin Golden Gate towers + bay pulses + live signal arcs to pointer!
  const t1x = 0.3 + pxBias * 0.1
  const t2x = 0.7 + pxBias * 0.1
  const towerHeight = 0.2
  const deckY = 0.62

  for (let y = 0; y < rows; y++) {
    const ny = y / rows
    const py = (y + 0.5) * cellHeight
    for (let x = 0; x < cols; x++) {
      const px = (x + 0.5) * cellWidth
      const nx = x / cols

      const d1 = Math.abs(nx - t1x)
      const d2 = Math.abs(nx - t2x)
      const onTower = (d1 < 0.022 || d2 < 0.022) && ny >= towerHeight && ny <= 0.88
      const onStrut =
        (d1 < 0.042 || d2 < 0.042) &&
        ny >= towerHeight &&
        ny <= deckY &&
        (Math.abs(ny - 0.28) < 0.02 || Math.abs(ny - 0.42) < 0.02)

      const midSpan = Math.abs(nx - (t1x + t2x) / 2) / ((t2x - t1x) / 2)
      const cableY =
        nx >= t1x && nx <= t2x
          ? towerHeight + (1 - Math.pow(midSpan, 1.9)) * 0.35
          : deckY -
            Math.max(0, 1 - Math.min(Math.abs(nx - t1x), Math.abs(nx - t2x)) / 0.26) * 0.42
      const onCable = Math.abs(ny - cableY) < 0.019
      const onDeck = Math.abs(ny - deckY) < 0.018
      const onSuspender = ny > cableY && ny < deckY && x % 4 === 0 && nx > 0.06 && nx < 0.94

      if (onTower || onStrut) {
        ctx.fillStyle = "#FFFFFF"
        ctx.fillText(onTower ? "█" : "▓", px, py)
      } else if (onCable || onDeck) {
        ctx.fillStyle = "#FFFFFF"
        ctx.fillText(onDeck ? "=" : "*", px, py)
      } else if (onSuspender) {
        ctx.fillStyle = "rgba(245, 245, 243, 0.5)"
        ctx.fillText("|", px, py)
      } else if (ny > 0.66) {
        const pulse = Math.sin(Math.hypot(nx - 0.5, ny - 0.62) * 20 - t * 3.2)
        if (pulse > 0.55) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.72)"
          ctx.fillText("+", px, py)
        } else if (pulse > 0.1 && (x + y) % 2 === 0) {
          ctx.fillStyle = "rgba(245, 245, 243, 0.26)"
          ctx.fillText("·", px, py)
        }
      }
    }
  }

  // Live ASCII signal arcs leaping from the tower antennas toward the visitor's cursor!
  if (pointerX >= 0 && pointerY >= 0 && pointerY < 0.75) {
    const anchors: Array<[number, number]> = [
      [t1x, towerHeight],
      [t2x, towerHeight],
    ]
    ctx.font = `700 ${cellHeight * 0.98}px ${CANVAS_MONO_STACK}`
    anchors.forEach(([ax, ay]) => {
      const steps = 22
      for (let i = 1; i < steps; i++) {
        const u = i / steps
        const arcY = ay + (pointerY - ay) * u - Math.sin(u * Math.PI) * 0.08
        const arcX = ax + (pointerX - ax) * u
        const packet = Math.abs(Math.sin(u * 12 - t * 6.5)) > 0.55
        if (!packet && i % 2 !== 0) continue
        ctx.fillStyle = packet ? "#FFFFFF" : "rgba(255, 255, 255, 0.45)"
        ctx.fillText(packet ? "@" : "·", arcX * width, arcY * height)
      }
    })
  }
}

// ── 5. Nine Individual Full-Bleed Culture ASCII Worlds ───────────────────────

const OCTA_VERTS: Array<[number, number, number]> = [
  [0, 1.15, 0],
  [0, -1.15, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
]
const OCTA_EDGES: Array<[number, number]> = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
]

export function renderCultureItemAscii({
  ctx,
  width,
  height,
  itemId,
  time,
  pointerX,
  pointerY,
  paused,
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  itemId: CultureItemAsciiId
  time: number
  pointerX: number
  pointerY: number
  paused: boolean
}) {
  ctx.fillStyle = ASCII_PALETTE.surface
  ctx.fillRect(0, 0, width, height)

  const cellHeight = width < 520 ? 10.5 : 12.5
  const cellWidth = cellHeight * CELL_W_RATIO
  const cols = Math.floor(width / cellWidth)
  const rows = Math.floor(height / cellHeight)
  const t = paused ? 1.6 : time
  const ox = pointerX >= 0 ? (pointerX - 0.5) * 0.4 : 0
  const oy = pointerY >= 0 ? (pointerY - 0.5) * 0.4 : 0

  ctx.font = `600 ${cellHeight * 0.96}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  // MUSIC 1: Don Toliver — Rolling nocturnal sub-bass dunes & slow harmonic halos
  if (itemId === "don-toliver") {
    for (let y = 0; y < rows; y++) {
      const ny = y / rows
      const py = (y + 0.5) * cellHeight
      for (let x = 0; x < cols; x++) {
        const nx = x / cols
        const px = (x + 0.5) * cellWidth
        const dist = Math.hypot((nx - 0.5 - ox * 0.3) * 1.9, ny - 0.36 - oy * 0.2)
        const moon = Math.abs(Math.sin(dist * 14 - t * 1.25))
        if (dist < 0.72 && moon > 0.88) {
          ctx.fillStyle = dist < 0.28 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.inkGhost
          ctx.fillText(dist < 0.28 ? "o" : "·", px, py)
          continue
        }
        const ridge =
          0.56 +
          Math.sin(nx * 6.5 - t * 0.75 + ox * 3) * 0.14 +
          Math.cos(nx * 14 + t * 1.1) * 0.055
        if (ny > ridge) {
          const depth = (ny - ridge) / 0.44
          const bassBeat = Math.sin(nx * 10 - t * 2.2) > 0.65
          ctx.fillStyle = bassBeat || Math.abs(ny - ridge) < 0.03 ? ASCII_PALETTE.cobalt : depth > 0.55 ? ASCII_PALETTE.ink : ASCII_PALETTE.inkMid
          ctx.fillText(Math.abs(ny - ridge) < 0.03 ? "═" : bassBeat ? "▓" : depth > 0.4 ? "▒" : "~", px, py)
        }
      }
    }
    return
  }

  // MUSIC 2: Lil Tecca — Crisp high-tempo symmetric 36-band equalizer bars
  if (itemId === "lil-tecca") {
    const bars = Math.min(36, Math.max(18, Math.floor(cols / 2.2)))
    const gap = cols / bars
    const mid = Math.floor(rows / 2)
    for (let b = 0; b < bars; b++) {
      const sym = Math.abs(b / (bars - 1) - 0.5) * 2
      const env = 1 - sym * 0.55
      const punch =
        Math.abs(Math.sin(b * 0.95 + t * 5.8 + ox * 5)) * 0.62 +
        Math.abs(Math.cos(b * 1.9 - t * 7.2)) * 0.38
      const halfH = Math.max(2, Math.round(punch * env * rows * 0.44))
      const bx = Math.floor((b + 0.5) * gap)
      for (let d = -halfH; d <= halfH; d++) {
        const y = mid + d
        if (y < 0 || y >= rows) continue
        const frac = Math.abs(d) / halfH
        ctx.fillStyle = frac > 0.8 || frac < 0.16 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
        ctx.fillText(frac > 0.8 ? "█" : frac > 0.4 ? "▓" : "=", (bx + 0.5) * cellWidth, (y + 0.5) * cellHeight)
      }
    }
    return
  }

  // MUSIC 3: Quadeca — Spinning ASCII vinyl platter + orchestral wave interference
  if (itemId === "quadeca") {
    const aspect = (width / Math.max(1, height)) * 0.64
    for (let y = 0; y < rows; y++) {
      const ny = (y / rows - 0.5) * 2
      for (let x = 0; x < cols; x++) {
        const nx = (x / cols - 0.5) * 2 * aspect
        const r = Math.hypot(nx, ny)
        const ang = Math.atan2(ny, nx)
        const px = (x + 0.5) * cellWidth
        const py = (y + 0.5) * cellHeight
        if (r < 0.86 && r > 0.16) {
          const groove = Math.sin(r * 42)
          const sheen = Math.cos(ang * 2 - t * 2.2 + ox * 4)
          if (groove > 0.35) {
            ctx.fillStyle = sheen > 0.68 ? ASCII_PALETTE.cobalt : r > 0.58 ? ASCII_PALETTE.ink : ASCII_PALETTE.inkMid
            ctx.fillText(sheen > 0.72 ? "#" : Math.abs(nx) > Math.abs(ny) ? "|" : "-", px, py)
          }
        } else if (r <= 0.16 && r > 0.04) {
          ctx.fillStyle = ASCII_PALETTE.cobalt
          ctx.fillText("@", px, py)
        } else if (r >= 0.94 && r < 1.38) {
          const arc = Math.sin(ang * 12 + t * 1.4) * Math.sin(r * 16 - t * 3.1)
          if (arc > 0.65) {
            ctx.fillStyle = ASCII_PALETTE.inkLight
            ctx.fillText("+", px, py)
          }
        }
      }
    }
    return
  }

  // GAMES 1: Destiny 2 — Rotating 3D octahedron Ghost + orbital starfield
  if (itemId === "destiny-2") {
    for (let y = 0; y < rows; y++) {
      const ny = (y / rows - 0.5) * 2
      for (let x = 0; x < cols; x++) {
        const nx = ((x / cols - 0.5) * 2) * (width / Math.max(1, height)) * 0.65
        const r = Math.hypot(nx, ny)
        const ring = Math.sin(r * 12 - t * 2.0)
        if (Math.abs(ring) > 0.9 && r > 0.36) {
          ctx.fillStyle = ring > 0 ? ASCII_PALETTE.inkMid : ASCII_PALETTE.inkGhost
          ctx.fillText(ring > 0 ? "+" : "-", (x + 0.5) * cellWidth, (y + 0.5) * cellHeight)
        }
      }
    }
    const ax = t * 0.7 + oy * 2
    const ay = t * 1.05 + ox * 2.5
    const cosX = Math.cos(ax), sinX = Math.sin(ax)
    const cosY = Math.cos(ay), sinY = Math.sin(ay)
    const scale = Math.min(width, height) * 0.36
    const proj = OCTA_VERTS.map(([vx, vy, vz]) => {
      const x1 = vx * cosY + vz * sinY
      const z1 = -vx * sinY + vz * cosY
      const y2 = vy * cosX - z1 * sinX
      const z2 = vy * sinX + z1 * cosX
      const p = 1 / (2.7 + z2)
      return [width / 2 + x1 * scale * p * 2.2, height / 2 - y2 * scale * p * 2.2] as [number, number]
    })
    OCTA_EDGES.forEach(([a, b]) => {
      const [x0, y0] = proj[a]
      const [x1, y1] = proj[b]
      const steps = 20
      for (let s = 0; s <= steps; s++) {
        const u = s / steps
        const gx = Math.round((x0 + (x1 - x0) * u) / cellWidth)
        const gy = Math.round((y0 + (y1 - y0) * u) / cellHeight)
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue
        ctx.fillStyle = s === 0 || s === steps ? ASCII_PALETTE.ink : ASCII_PALETTE.cobalt
        ctx.fillText(s === 0 || s === steps ? "@" : "#", (gx + 0.5) * cellWidth, (gy + 0.5) * cellHeight)
      }
    })
    return
  }

  // GAMES 2: Need for Speed Heat — Perspective Palm City midnight highway grid
  if (itemId === "nfs-heat") {
    const horizon = Math.floor(rows * 0.42)
    const vanishX = cols * (0.5 + ox * 0.35)
    for (let y = 0; y < rows; y++) {
      const py = (y + 0.5) * cellHeight
      if (y < horizon) {
        // City skyline blocks on horizon.
        for (let x = 0; x < cols; x++) {
          const bH = Math.floor((Math.sin(x * 0.48) * 0.5 + 0.5) * 6 + Math.cos(x * 1.1) * 3)
          if (y >= horizon - bH && y < horizon) {
            ctx.fillStyle = y === horizon - bH ? ASCII_PALETTE.cobalt : ASCII_PALETTE.inkGhost
            ctx.fillText(y === horizon - bH ? "═" : "░", (x + 0.5) * cellWidth, py)
          }
        }
        continue
      }
      const depth = (y - horizon) / Math.max(1, rows - horizon)
      const zBand = Math.sin(4.2 / Math.max(0.08, depth) - t * 6.5)
      for (let x = 0; x < cols; x++) {
        const dx = (x - vanishX) / Math.max(0.08, depth * 0.9 + 0.08)
        const onLane = Math.abs(Math.abs(dx) - cols * 0.16) < 1.2 || Math.abs(Math.abs(dx) - cols * 0.36) < 1.2
        const onCenter = Math.abs(dx) < 0.8 && zBand > 0
        if (onLane) {
          ctx.fillStyle = Math.abs(dx) > cols * 0.25 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
          ctx.fillText(dx < 0 ? "/" : "\\", (x + 0.5) * cellWidth, py)
        } else if (onCenter) {
          ctx.fillStyle = ASCII_PALETTE.cobalt
          ctx.fillText("█", (x + 0.5) * cellWidth, py)
        } else if (zBand > 0.78 && x % 2 === 0) {
          ctx.fillStyle = ASCII_PALETTE.inkLight
          ctx.fillText("-", (x + 0.5) * cellWidth, py)
        }
      }
    }
    return
  }

  // GAMES 3: Warframe — Kinetic 3D spiral blade vortex reacting to pointer
  if (itemId === "warframe") {
    const aspect = (width / Math.max(1, height)) * 0.62
    for (let y = 0; y < rows; y++) {
      const ny = (y / rows - 0.5) * 2
      for (let x = 0; x < cols; x++) {
        const nx = (x / cols - 0.5) * 2 * aspect
        const r = Math.hypot(nx, ny)
        if (r < 0.08 || r > 1.25) continue
        const ang = Math.atan2(ny, nx)
        const spiral = Math.sin(ang * 4 - r * 7.5 + t * 4.2 + ox * 4)
        if (spiral > 0.82) {
          ctx.fillStyle = r < 0.6 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
          ctx.fillText(r < 0.45 ? "#" : spiral > 0.94 ? "/" : "=", (x + 0.5) * cellWidth, (y + 0.5) * cellHeight)
        }
      }
    }
    return
  }

  // CINEMA 1: Cars — Desert Route 66 mesas + banked oval speedway streaks
  if (itemId === "cars") {
    const horizon = Math.floor(rows * 0.56)
    for (let y = 0; y < rows; y++) {
      const ny = y / rows
      const py = (y + 0.5) * cellHeight
      if (y < horizon) {
        for (let x = 0; x < cols; x++) {
          const nx = x / cols
          const mesa =
            0.56 -
            Math.max(0, Math.min(0.18, Math.sin(nx * 5.2) * 0.22 + 0.04)) -
            Math.max(0, Math.min(0.14, Math.cos(nx * 9.5 + 1.2) * 0.16))
          if (ny >= mesa) {
            ctx.fillStyle = Math.abs(ny - mesa) < 0.03 ? ASCII_PALETTE.ink : ASCII_PALETTE.inkLight
            ctx.fillText(Math.abs(ny - mesa) < 0.03 ? "_" : ":", (x + 0.5) * cellWidth, py)
          }
        }
      } else {
        for (let x = 0; x < cols; x++) {
          const lane = (y - horizon) % 3 === 0
          const dash = ((x + Math.floor(t * (18 + (y - horizon) * 3))) % 14) < 5
          if (lane && dash) {
            ctx.fillStyle = y === horizon + 3 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
            ctx.fillText(y === horizon + 3 ? ">" : "=", (x + 0.5) * cellWidth, py)
          } else if (hash2D(x, y, 2) > 0.965) {
            ctx.fillStyle = ASCII_PALETTE.inkGhost
            ctx.fillText("-", (x + 0.5) * cellWidth, py)
          }
        }
      }
    }
    return
  }

  // CINEMA 2: Baby Driver — 124 BPM rhythmic chase tunnel + film sprockets
  if (itemId === "baby-driver") {
    const cx = cols / 2 + ox * cols * 0.3
    const cy = rows / 2 + oy * rows * 0.25
    const topRail = Math.floor(rows * 0.08)
    const botRail = Math.floor(rows * 0.92)
    const bpmPulse = Math.pow(Math.abs(Math.sin(t * Math.PI * (124 / 60))), 4)

    for (let y = 0; y < rows; y++) {
      const py = (y + 0.5) * cellHeight
      if (y === topRail || y === botRail) {
        for (let x = 0; x < cols; x++) {
          const sprocket = Math.floor(x + t * 16) % 8 < 3
          ctx.fillStyle = sprocket ? ASCII_PALETTE.ink : ASCII_PALETTE.inkGhost
          ctx.fillText(sprocket ? "█" : "-", (x + 0.5) * cellWidth, py)
        }
        continue
      }
      if (y < topRail || y > botRail) continue

      for (let x = 0; x < cols; x++) {
        const dx = (x - cx) * CELL_W_RATIO
        const dy = y - cy
        const dist = Math.hypot(dx, dy)
        if (dist < 2.0) continue
        const ang = Math.atan2(dy, dx)
        const ray = Math.abs(Math.sin(ang * 12))
        const warpRing = Math.sin(14 / Math.max(0.8, dist * 0.24) - t * 5.2)
        if (ray > 0.96 - bpmPulse * 0.025 && dist > 3.2) {
          ctx.fillStyle = dist > 16 && bpmPulse < 0.5 ? ASCII_PALETTE.ink : ASCII_PALETTE.cobalt
          ctx.fillText(
            Math.abs(dx) > Math.abs(dy) * 1.4
              ? "-"
              : Math.abs(dy) > Math.abs(dx) * 1.4
                ? "|"
                : ang > 0
                  ? "\\"
                  : "/",
            (x + 0.5) * cellWidth,
            py
          )
        } else if (warpRing > 0.87 && (x + y) % 2 === 0) {
          ctx.fillStyle = dist > 13 ? ASCII_PALETTE.inkMid : ASCII_PALETTE.cobalt
          ctx.fillText(warpRing > 0.94 ? "#" : "+", (x + 0.5) * cellWidth, py)
        }
      }
    }
    return
  }

  // CINEMA 3: The Social Network — Live connected ASCII graph nodes & code pulses
  const nodeCount = 12
  const nodes: Array<[number, number]> = []
  for (let i = 0; i < nodeCount; i++) {
    const baseAngle = (i / nodeCount) * Math.PI * 2 + t * 0.14
    const rx = 0.36 + Math.sin(i * 1.7 + t * 0.4) * 0.08
    const ry = 0.32 + Math.cos(i * 2.1 - t * 0.35) * 0.09
    nodes.push([
      0.5 + Math.cos(baseAngle) * rx + ox * 0.2,
      0.5 + Math.sin(baseAngle) * ry + oy * 0.2,
    ])
  }
  if (pointerX >= 0 && pointerY >= 0) {
    nodes.push([pointerX, pointerY])
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const [x0, y0] = nodes[i]
      const [x1, y1] = nodes[j]
      const dist = Math.hypot(x1 - x0, y1 - y0)
      if (dist > 0.42 && j !== nodes.length - 1) continue
      if (j === nodes.length - 1 && dist > 0.35) continue
      const steps = 16
      for (let s = 1; s < steps; s++) {
        const u = s / steps
        const gx = Math.round((x0 + (x1 - x0) * u) * cols)
        const gy = Math.round((y0 + (y1 - y0) * u) * rows)
        const pulse = Math.abs(Math.sin(u * 10 - t * 5 + i + j)) > 0.8
        if (!pulse && s % 2 === 1) continue
        ctx.fillStyle = pulse ? ASCII_PALETTE.cobalt : ASCII_PALETTE.inkGhost
        ctx.fillText(pulse ? "1" : "·", (gx + 0.5) * cellWidth, (gy + 0.5) * cellHeight)
      }
    }
  }

  ctx.font = `700 ${cellHeight * 1.04}px ${CANVAS_MONO_STACK}`
  nodes.forEach(([nx, ny], i) => {
    const gx = Math.round(nx * cols)
    const gy = Math.round(ny * rows)
    const isPointerNode = pointerX >= 0 && i === nodes.length - 1
    ctx.fillStyle = isPointerNode || i % 3 === 0 ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
    ctx.fillText(isPointerNode ? "[@]" : "[#]", (gx + 0.5) * cellWidth, (gy + 0.5) * cellHeight)
  })
}

// ── 6. Scroll-Condensing + Click-Shockwave Particle ASCII Wordmark (Footer) ──

export interface WordmarkGrid {
  cols: number
  rows: number
  inkMask: Uint8Array
}

export interface WordmarkShockwave {
  x: number
  y: number
  age: number // seconds since click/tap
}

export function buildWordmarkGrid(text: string, cols: number, rows: number): WordmarkGrid {
  const safeCols = Math.max(24, Math.floor(cols))
  const safeRows = Math.max(10, Math.floor(rows))
  const off = document.createElement("canvas")
  off.width = safeCols
  off.height = safeRows
  const ctx = off.getContext("2d", { willReadFrequently: true })
  const mask = new Uint8Array(safeCols * safeRows)
  if (!ctx) return { cols: safeCols, rows: safeRows, inkMask: mask }

  ctx.fillStyle = "#FFFFFF"
  ctx.fillRect(0, 0, safeCols, safeRows)
  ctx.fillStyle = "#000000"
  const fontSize = Math.min(safeRows * 0.96, (safeCols / Math.max(1, text.length)) * 1.62)
  ctx.font = `900 ${fontSize}px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"
  ctx.fillText(text, safeCols / 2, safeRows / 2 + fontSize * 0.04)

  const data = ctx.getImageData(0, 0, safeCols, safeRows).data
  for (let i = 0; i < safeCols * safeRows; i++) {
    mask[i] = data[i * 4] < 175 ? 1 : 0
  }
  return { cols: safeCols, rows: safeRows, inkMask: mask }
}

export function renderWordmarkAscii({
  ctx,
  width,
  height,
  cellHeight,
  grid,
  pointerX,
  pointerY,
  time,
  paused,
  condense = 1,
  shockwaves = [],
}: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  cellHeight: number
  grid: WordmarkGrid
  pointerX: number
  pointerY: number
  time: number
  paused: boolean
  condense?: number
  shockwaves?: WordmarkShockwave[]
}) {
  ctx.fillStyle = ASCII_PALETTE.surface
  ctx.fillRect(0, 0, width, height)

  const cellWidth = cellHeight * CELL_W_RATIO
  const { cols, rows, inkMask } = grid
  const offsetX = (width - cols * cellWidth) / 2
  const offsetY = (height - rows * cellHeight) / 2
  const tick = paused ? 0 : Math.floor(time * 9)
  const chars = "#%@*+"
  const pActive = pointerX >= 0 && pointerY >= 0 && condense > 0.9
  const scatterAmt = paused ? 0 : Math.pow(Math.max(0, 1 - condense), 1.9)

  ctx.font = `700 ${cellHeight * 1.05}px ${CANVAS_MONO_STACK}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  for (let y = 0; y < rows; y++) {
    const py = offsetY + (y + 0.5) * cellHeight
    for (let x = 0; x < cols; x++) {
      if (!inkMask[y * cols + x]) continue
      let px = offsetX + (x + 0.5) * cellWidth
      let drawY = py
      let isHot = false

      if (scatterAmt > 0.005) {
        const randX = hash2D(x, y, 3) - 0.5
        const randY = hash2D(x, y, 17) - 0.5
        px += randX * width * 0.42 * scatterAmt
        drawY += (randY * height * 1.85 - 55) * scatterAmt
        isHot = Math.abs(randX) > 0.34
      }

      if (pActive && !paused) {
        const dx = px - pointerX
        const dy = drawY - pointerY
        const dist = Math.hypot(dx, dy)
        if (dist < 115) {
          const force = 1 - dist / 115
          px += (dx / Math.max(1, dist)) * force * 20
          drawY += (dy / Math.max(1, dist)) * force * 14
          isHot = force > 0.25
        }
      }

      // Click / tap radial shockwaves!
      if (!paused && shockwaves.length > 0) {
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s]
          const ringR = sw.age * width * 0.85
          const dx = px - sw.x
          const dy = drawY - sw.y
          const dist = Math.hypot(dx, dy)
          const band = Math.abs(dist - ringR)
          const life = Math.max(0, 1 - sw.age / 1.15)
          if (band < 68 && life > 0) {
            const push = (1 - band / 68) * life * 38
            px += (dx / Math.max(1, dist)) * push
            drawY += (dy / Math.max(1, dist)) * push * 0.72
            isHot = true
          }
        }
      }

      const glyphIdx = Math.floor(hash2D(x, y, isHot ? tick : 0) * chars.length)
      ctx.fillStyle = isHot ? ASCII_PALETTE.cobalt : ASCII_PALETTE.ink
      ctx.fillText(chars[glyphIdx], px, drawY)
    }
  }
}
