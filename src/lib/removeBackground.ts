import { FilesetResolver, ImageSegmenter, type ImageSegmenterResult } from '@mediapipe/tasks-vision'

const WASM_ROOT = '/mediapipe/wasm'
// Selfie segmenter gives the cleanest subject edge and stays small enough for iPhone Safari.
const MODEL_PATH = '/mediapipe/selfie_segmenter.tflite'
const MAX_EDGE = 1280
const MIN_FOREGROUND = 0.05

export type CutoutCanvas = HTMLCanvasElement

let segmenterPromise: Promise<ImageSegmenter> | null = null

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('تعذر قراءة الصورة'))
    img.src = src
  })
}

function canvasFromSource(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('تعذر تجهيز الصورة')
  ctx.drawImage(source, 0, 0, width, height)
  return { canvas, ctx }
}

function fitSize(width: number, height: number) {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

function sourceSize(source: CanvasImageSource) {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth || source.width, height: source.naturalHeight || source.height }
  }
  if (source instanceof HTMLCanvasElement) {
    return { width: source.width, height: source.height }
  }
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
    return { width: source.width, height: source.height }
  }
  return { width: 0, height: 0 }
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function blurAlpha(alpha: Float32Array, width: number, height: number, radius: number) {
  if (radius <= 0) return alpha
  const tmp = new Float32Array(alpha.length)
  const out = new Float32Array(alpha.length)
  const span = radius * 2 + 1

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let k = -radius; k <= radius; k++) {
        const xx = Math.min(width - 1, Math.max(0, x + k))
        sum += alpha[y * width + xx]
      }
      tmp[y * width + x] = sum / span
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let k = -radius; k <= radius; k++) {
        const yy = Math.min(height - 1, Math.max(0, y + k))
        sum += tmp[yy * width + x]
      }
      out[y * width + x] = sum / span
    }
  }

  return out
}

function foregroundRatio(alpha: Float32Array) {
  let count = 0
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] >= 0.5) count += 1
  }
  return count / alpha.length
}

function applyAlpha(image: ImageData, alpha: Float32Array) {
  const data = image.data
  for (let i = 0; i < alpha.length; i++) {
    data[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, alpha[i])) * 255)
  }
}

function decontaminateEdges(image: ImageData, width: number, height: number) {
  const data = image.data
  const copy = new Uint8ClampedArray(data)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4
      const a = copy[i + 3]
      if (a < 12 || a > 242) continue
      let r = 0
      let g = 0
      let b = 0
      let w = 0
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const ni = ((y + oy) * width + (x + ox)) * 4
          if (copy[ni + 3] < 220) continue
          r += copy[ni]
          g += copy[ni + 1]
          b += copy[ni + 2]
          w += 1
        }
      }
      if (!w) continue
      data[i] = Math.round(r / w)
      data[i + 1] = Math.round(g / w)
      data[i + 2] = Math.round(b / w)
    }
  }
}

function alreadyTransparent(image: ImageData, width: number, height: number) {
  const data = image.data
  let transparent = 0
  const total = width * height
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] < 16) transparent += 1
  }
  if (transparent / total > 0.08) return true

  const sample = (x0: number, y0: number) => {
    let sum = 0
    let n = 0
    for (let y = y0; y < y0 + 10 && y < height; y++) {
      for (let x = x0; x < x0 + 10 && x < width; x++) {
        sum += data[(y * width + x) * 4 + 3]
        n += 1
      }
    }
    return n ? sum / n : 255
  }

  const corners = [
    sample(0, 0),
    sample(Math.max(0, width - 10), 0),
    sample(0, Math.max(0, height - 10)),
    sample(Math.max(0, width - 10), Math.max(0, height - 10)),
  ]
  return corners.every((value) => value < 28)
}

function personConfidence(result: ImageSegmenterResult) {
  const masks = result.confidenceMasks
  if (!masks?.length) throw new Error('no confidence masks')
  const width = masks[0].width
  const height = masks[0].height
  if (masks.length === 1) {
    return { data: masks[0].getAsFloat32Array().slice(), width, height }
  }
  const background = masks[0].getAsFloat32Array()
  const person = new Float32Array(background.length)
  for (let i = 0; i < background.length; i++) {
    person[i] = 1 - background[i]
  }
  return { data: person, width, height }
}

function upsampleConfidence(
  confidence: Float32Array,
  maskW: number,
  maskH: number,
  width: number,
  height: number,
) {
  if (maskW === width && maskH === height) return confidence
  const src = document.createElement('canvas')
  src.width = maskW
  src.height = maskH
  const sctx = src.getContext('2d')
  if (!sctx) return confidence
  const pixels = sctx.createImageData(maskW, maskH)
  for (let i = 0; i < confidence.length; i++) {
    const value = Math.round(Math.min(1, Math.max(0, confidence[i])) * 255)
    pixels.data[i * 4] = value
    pixels.data[i * 4 + 1] = value
    pixels.data[i * 4 + 2] = value
    pixels.data[i * 4 + 3] = 255
  }
  sctx.putImageData(pixels, 0, 0)

  const dst = document.createElement('canvas')
  dst.width = width
  dst.height = height
  const dctx = dst.getContext('2d', { willReadFrequently: true })
  if (!dctx) return confidence
  dctx.imageSmoothingEnabled = true
  dctx.imageSmoothingQuality = 'high'
  dctx.drawImage(src, 0, 0, width, height)
  const scaled = dctx.getImageData(0, 0, width, height).data
  const out = new Float32Array(width * height)
  for (let i = 0; i < out.length; i++) out[i] = scaled[i * 4] / 255
  return out
}

function refineConfidence(confidence: Float32Array, width: number, height: number) {
  const alpha = new Float32Array(confidence.length)
  for (let i = 0; i < confidence.length; i++) {
    alpha[i] = smoothstep(0.25, 0.75, confidence[i])
  }
  return blurAlpha(keepMainSubject(alpha, width, height), width, height, 1)
}

function keepMainSubject(alpha: Float32Array, width: number, height: number) {
  const total = width * height
  const hard = new Uint8Array(total)
  for (let i = 0; i < total; i++) hard[i] = alpha[i] >= 0.46 ? 1 : 0

  const labels = new Int32Array(total)
  labels.fill(-1)
  const qx = new Int32Array(total)
  const qy = new Int32Array(total)
  let bestLabel = -1
  let bestSize = 0
  let label = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = y * width + x
      if (!hard[start] || labels[start] !== -1) continue
      let head = 0
      let tail = 0
      qx[tail] = x
      qy[tail] = y
      tail += 1
      labels[start] = label
      let size = 0
      while (head < tail) {
        const cx = qx[head]
        const cy = qy[head]
        head += 1
        size += 1
        const next = [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ]
        for (const [nx, ny] of next) {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const ni = ny * width + nx
          if (!hard[ni] || labels[ni] !== -1) continue
          labels[ni] = label
          qx[tail] = nx
          qy[tail] = ny
          tail += 1
        }
      }
      if (size > bestSize) {
        bestSize = size
        bestLabel = label
      }
      label += 1
    }
  }

  const keep = new Uint8Array(total)
  if (bestLabel >= 0) {
    for (let i = 0; i < total; i++) keep[i] = labels[i] === bestLabel ? 1 : 0
    for (let pass = 0; pass < 2; pass++) {
      const next = keep.slice()
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (!keep[y * width + x]) continue
          if (x > 0) next[y * width + x - 1] = 1
          if (x + 1 < width) next[y * width + x + 1] = 1
          if (y > 0) next[(y - 1) * width + x] = 1
          if (y + 1 < height) next[(y + 1) * width + x] = 1
        }
      }
      keep.set(next)
    }
  }

  const cleaned = new Float32Array(total)
  for (let i = 0; i < total; i++) cleaned[i] = keep[i] ? alpha[i] : 0

  // Fill enclosed holes so shirts and scarves stay solid.
  const background = new Uint8Array(total)
  let head = 0
  let tail = 0
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const i = y * width + x
    if (background[i] || cleaned[i] >= 0.46) return
    background[i] = 1
    qx[tail] = x
    qy[tail] = y
    tail += 1
  }
  for (let x = 0; x < width; x++) {
    push(x, 0)
    push(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    push(0, y)
    push(width - 1, y)
  }
  while (head < tail) {
    const cx = qx[head]
    const cy = qy[head]
    head += 1
    push(cx - 1, cy)
    push(cx + 1, cy)
    push(cx, cy - 1)
    push(cx, cy + 1)
  }
  for (let i = 0; i < total; i++) {
    if (!background[i] && cleaned[i] < 0.46) cleaned[i] = 1
  }
  return cleaned
}

function cornerStats(image: ImageData, width: number, height: number) {
  const data = image.data
  const samples: number[][] = []
  const take = (x0: number, y0: number) => {
    for (let y = y0; y < y0 + 12 && y < height; y++) {
      for (let x = x0; x < x0 + 12 && x < width; x++) {
        const i = (y * width + x) * 4
        samples.push([data[i], data[i + 1], data[i + 2]])
      }
    }
  }
  take(0, 0)
  take(Math.max(0, width - 12), 0)
  take(0, Math.max(0, height - 12))
  take(Math.max(0, width - 12), Math.max(0, height - 12))

  const mean = [0, 0, 0]
  for (const sample of samples) {
    mean[0] += sample[0]
    mean[1] += sample[1]
    mean[2] += sample[2]
  }
  mean[0] /= samples.length
  mean[1] /= samples.length
  mean[2] /= samples.length

  let variance = 0
  for (const sample of samples) {
    variance += (sample[0] - mean[0]) ** 2 + (sample[1] - mean[1]) ** 2 + (sample[2] - mean[2]) ** 2
  }
  variance /= samples.length
  return { mean, variance }
}

function fallbackCutout(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const image = ctx.getImageData(0, 0, width, height)
  const { mean, variance } = cornerStats(image, width, height)
  const alpha = new Float32Array(width * height)

  if (variance < 1400) {
    for (let i = 0; i < alpha.length; i++) {
      const p = i * 4
      const dist = Math.hypot(image.data[p] - mean[0], image.data[p + 1] - mean[1], image.data[p + 2] - mean[2])
      alpha[i] = smoothstep(18, 52, dist)
    }
  } else {
    const cx = width / 2
    const cy = height * 0.46
    const rx = width * 0.42
    const ry = height * 0.48
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const nx = (x - cx) / rx
        const ny = (y - cy) / ry
        const d = Math.sqrt(nx * nx + ny * ny)
        alpha[y * width + x] = 1 - smoothstep(0.82, 1.05, d)
      }
    }
  }

  const refined = blurAlpha(alpha, width, height, 1)
  if (foregroundRatio(refined) < MIN_FOREGROUND) {
    const cx = width / 2
    const cy = height * 0.46
    const rx = width * 0.42
    const ry = height * 0.48
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const nx = (x - cx) / rx
        const ny = (y - cy) / ry
        const d = Math.sqrt(nx * nx + ny * ny)
        refined[y * width + x] = 1 - smoothstep(0.82, 1.05, d)
      }
    }
  }

  applyAlpha(image, refined)
  decontaminateEdges(image, width, height)
  ctx.putImageData(image, 0, 0)
}

async function createSegmenter() {
  const vision = await FilesetResolver.forVisionTasks(WASM_ROOT)
  const delegates: Array<'GPU' | 'CPU'> = ['GPU', 'CPU']
  let lastError: unknown
  for (const delegate of delegates) {
    try {
      return await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_PATH,
          delegate,
        },
        runningMode: 'IMAGE',
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      })
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error('تعذر تشغيل قص الخلفية')
}

export function ensureSegmenter() {
  if (!segmenterPromise) {
    segmenterPromise = createSegmenter().catch((error) => {
      segmenterPromise = null
      throw error
    })
  }
  return segmenterPromise
}

function closeResult(result: ImageSegmenterResult) {
  result.confidenceMasks?.forEach((mask) => mask.close())
  result.categoryMask?.close()
  result.close()
}

export async function cutOutPortrait(source: CanvasImageSource): Promise<CutoutCanvas> {
  const raw = sourceSize(source)
  if (!raw.width || !raw.height) throw new Error('تعذر قراءة الصورة')
  const size = fitSize(raw.width, raw.height)
  const { canvas, ctx } = canvasFromSource(source, size.width, size.height)
  const image = ctx.getImageData(0, 0, size.width, size.height)

  if (alreadyTransparent(image, size.width, size.height)) {
    return canvas
  }

  try {
    const segmenter = await ensureSegmenter()
    const result = segmenter.segment(canvas)
    try {
      const mask = personConfidence(result)
      const confidence = upsampleConfidence(mask.data, mask.width, mask.height, size.width, size.height)
      const alpha = refineConfidence(confidence, size.width, size.height)
      if (foregroundRatio(alpha) < MIN_FOREGROUND) {
        fallbackCutout(ctx, size.width, size.height)
        return canvas
      }
      applyAlpha(image, alpha)
      decontaminateEdges(image, size.width, size.height)
      ctx.putImageData(image, 0, 0)
      return canvas
    } finally {
      closeResult(result)
    }
  } catch {
    fallbackCutout(ctx, size.width, size.height)
    return canvas
  }
}

export async function cutOutPortraitFromUrl(src: string) {
  const img = await loadImage(src)
  return cutOutPortrait(img)
}
