export interface CounterGeometry {
  /** Counter centre relative to the glyph's advance centre (px). */
  dx: number
  /** Counter centre relative to the baseline (px, negative = above). */
  dy: number
  /** Inner radii of the counter (px). */
  rx: number
  ry: number
}

const SAMPLE_SIZE = 240

/**
 * Rasterises one glyph and scans outward from the centre of its ink to find
 * the hole (the "counter" of an o). Works for any font the page has loaded.
 */
export function measureCounter(glyph: string, fontFamily: string, fontSize: number, weight: number): CounterGeometry | null {
  const canvas = document.createElement("canvas")
  const pad = SAMPLE_SIZE * 0.5
  canvas.width = canvas.height = SAMPLE_SIZE * 2
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null

  ctx.font = `${weight} ${SAMPLE_SIZE}px ${fontFamily}`
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = "#000"
  const baseline = pad + SAMPLE_SIZE
  ctx.fillText(glyph, pad, baseline)
  const advance = ctx.measureText(glyph).width

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const ink = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 127

  let minX = width, maxX = -1, minY = height, maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!ink(x, y)) continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) return null

  const cx = Math.round((minX + maxX) / 2)
  const cy = Math.round((minY + maxY) / 2)
  if (ink(cx, cy)) return null

  let l = cx, r = cx, t = cy, b = cy
  while (l > minX && !ink(l - 1, cy)) l--
  while (r < maxX && !ink(r + 1, cy)) r++
  while (t > minY && !ink(cx, t - 1)) t--
  while (b < maxY && !ink(cx, b + 1)) b++

  if (r - l < 4 || b - t < 4) return null

  const k = fontSize / SAMPLE_SIZE
  return {
    dx: ((l + r) / 2 - (pad + advance / 2)) * k,
    dy: ((t + b) / 2 - baseline) * k,
    rx: ((r - l) / 2) * k,
    ry: ((b - t) / 2) * k,
  }
}
