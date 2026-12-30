import {
  CARD_H,
  CARD_STATS,
  CARD_W,
  CONTENTS,
  ERAS,
  type CardModel,
  type CardStyle,
} from './cardTypes'

interface Theme {
  ink: string
  mute: string
  rating: string
  position: string
  fade: string
  scrim: boolean
}

const THEMES: Record<CardStyle, Theme> = {
  classic: {
    ink: '#2B1F06',
    mute: 'rgba(43, 31, 6, 0.78)',
    rating: '#2B1F06',
    position: '#2B1F06',
    fade: 'rgba(176, 132, 42, 0.92)',
    scrim: false,
  },
  ice: {
    ink: '#FFFFFF',
    mute: '#A8ECFF',
    rating: '#FFFFFF',
    position: '#A8ECFF',
    fade: 'rgba(6, 16, 38, 0.92)',
    scrim: true,
  },
}

const TEMPLATE_SRC: Record<CardStyle, string> = {
  classic: '/cards/fc-gold-template.png',
  ice: '/cards/fc-ice-template.png',
}

const templates: Partial<Record<CardStyle, HTMLImageElement>> = {}
let templatesPromise: Promise<void> | null = null

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`تعذر تحميل قالب البطاقة: ${src}`))
    img.src = src
  })
}

export function ensureCardTemplates() {
  if (!templatesPromise) {
    templatesPromise = Promise.all([
      loadImage(TEMPLATE_SRC.classic),
      loadImage(TEMPLATE_SRC.ice),
    ]).then(([gold, ice]) => {
      templates.classic = gold
      templates.ice = ice
    })
  }
  return templatesPromise
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
) {
  const scale = Math.max(w / img.width, h / img.height) * zoom
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = x + (w - dw) / 2 + (offsetX / 100) * w * 0.28
  const dy = y + (h - dh) / 2 + (offsetY / 100) * h * 0.28
  ctx.drawImage(img, dx, dy, dw, dh)
}

function maskedLayer(
  template: HTMLImageElement,
  paint: (layer: CanvasRenderingContext2D) => void,
) {
  const off = document.createElement('canvas')
  off.width = CARD_W
  off.height = CARD_H
  const layer = off.getContext('2d')
  if (!layer) return off
  paint(layer)
  layer.globalCompositeOperation = 'destination-in'
  layer.drawImage(template, 0, 0, CARD_W, CARD_H)
  return off
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  model: CardModel,
  theme: Theme,
  template: HTMLImageElement,
) {
  const ice = model.style === 'ice'
  const px = ice ? 248 : 300
  const py = ice ? 168 : 142
  const pw = ice ? 620 : 640
  const ph = ice ? 640 : 620

  const portrait = maskedLayer(template, (layer) => {
    layer.save()
    layer.beginPath()
    layer.rect(px, py, pw, ph)
    layer.clip()

    if (model.avatar) {
      drawCover(layer, model.avatar, px, py, pw, ph, model.zoom, model.offsetX, model.offsetY)
    } else {
      layer.fillStyle = ice ? 'rgba(8, 22, 48, 0.18)' : 'rgba(120, 84, 18, 0.08)'
      layer.fillRect(px, py, pw, ph)
      layer.fillStyle = theme.mute
      layer.font = '700 34px "IBM Plex Sans Arabic", sans-serif'
      layer.textAlign = 'center'
      layer.direction = 'rtl'
      layer.fillText('ارفع صورتك', px + pw / 2, py + ph * 0.42)
    }
    layer.restore()

    layer.globalCompositeOperation = 'destination-in'
    const vertical = layer.createLinearGradient(0, py, 0, py + ph)
    vertical.addColorStop(0, 'rgba(0,0,0,0)')
    vertical.addColorStop(0.08, 'rgba(0,0,0,1)')
    vertical.addColorStop(0.58, 'rgba(0,0,0,1)')
    vertical.addColorStop(0.84, 'rgba(0,0,0,0.42)')
    vertical.addColorStop(1, 'rgba(0,0,0,0)')
    layer.fillStyle = vertical
    layer.fillRect(px, py, pw, ph)

    const horizontal = layer.createLinearGradient(px, 0, px + pw, 0)
    horizontal.addColorStop(0, 'rgba(0,0,0,0)')
    horizontal.addColorStop(0.12, 'rgba(0,0,0,1)')
    horizontal.addColorStop(0.88, 'rgba(0,0,0,1)')
    horizontal.addColorStop(1, 'rgba(0,0,0,0)')
    layer.fillStyle = horizontal
    layer.fillRect(px, py, pw, ph)
    layer.globalCompositeOperation = 'source-over'
  })

  ctx.drawImage(portrait, 0, 0)

  const blend = maskedLayer(template, (layer) => {
    const fade = layer.createLinearGradient(0, py + ph * 0.5, 0, py + ph + 70)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(0.72, theme.fade)
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    layer.fillStyle = fade
    layer.fillRect(0, py + ph * 0.48, CARD_W, ph * 0.7)

    layer.globalCompositeOperation = 'destination-in'
    const side = layer.createLinearGradient(px - 30, 0, px + pw + 30, 0)
    side.addColorStop(0, 'rgba(0,0,0,0)')
    side.addColorStop(0.18, 'rgba(0,0,0,1)')
    side.addColorStop(0.82, 'rgba(0,0,0,1)')
    side.addColorStop(1, 'rgba(0,0,0,0)')
    layer.fillStyle = side
    layer.fillRect(0, py, CARD_W, ph + 90)
    layer.globalCompositeOperation = 'source-over'
  })
  ctx.drawImage(blend, 0, 0)
}

function drawIceScrim(ctx: CanvasRenderingContext2D, template: HTMLImageElement) {
  const scrim = maskedLayer(template, (layer) => {
    const frost = layer.createRadialGradient(540, 1040, 30, 540, 980, 560)
    frost.addColorStop(0, 'rgba(3, 10, 24, 0.84)')
    frost.addColorStop(0.48, 'rgba(5, 14, 34, 0.66)')
    frost.addColorStop(0.78, 'rgba(6, 16, 38, 0.28)')
    frost.addColorStop(1, 'rgba(4, 12, 28, 0)')
    layer.fillStyle = frost
    layer.fillRect(0, 600, CARD_W, 720)

    const wash = layer.createLinearGradient(0, 640, 0, 900)
    wash.addColorStop(0, 'rgba(4, 12, 28, 0)')
    wash.addColorStop(1, 'rgba(4, 12, 28, 0.22)')
    layer.fillStyle = wash
    layer.fillRect(0, 640, CARD_W, 280)

    layer.globalCompositeOperation = 'destination-in'
    const side = layer.createLinearGradient(130, 0, 950, 0)
    side.addColorStop(0, 'rgba(0,0,0,0)')
    side.addColorStop(0.16, 'rgba(0,0,0,1)')
    side.addColorStop(0.84, 'rgba(0,0,0,1)')
    side.addColorStop(1, 'rgba(0,0,0,0)')
    layer.fillStyle = side
    layer.fillRect(0, 600, CARD_W, 720)
    layer.globalCompositeOperation = 'source-over'
  })
  ctx.drawImage(scrim, 0, 0)
}

function fitName(ctx: CanvasRenderingContext2D, name: string, maxWidth: number) {
  let size = 58
  ctx.font = `800 ${size}px "IBM Plex Sans Arabic", Outfit, sans-serif`
  while (size > 28 && ctx.measureText(name).width > maxWidth) {
    size -= 2
    ctx.font = `800 ${size}px "IBM Plex Sans Arabic", Outfit, sans-serif`
  }
  return size
}

function drawSaudiBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, 48, 32)
  ctx.fillStyle = '#0B6B3A'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.fillStyle = '#F4FAF6'
  ctx.fillRect(x + 7, y + 11, 34, 2.2)
  ctx.fillRect(x + 11, y + 21, 26, 2.3)
  ctx.beginPath()
  ctx.moveTo(x + 36, y + 19.5)
  ctx.lineTo(x + 42, y + 22.4)
  ctx.lineTo(x + 36, y + 25.3)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawOgBadge(ctx: CanvasRenderingContext2D, x: number, y: number, ice: boolean) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, 20, 0, Math.PI * 2)
  ctx.fillStyle = ice ? '#0E2A4E' : '#3D2D0A'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = ice ? '#A8ECFF' : '#6A4E12'
  ctx.stroke()
  ctx.fillStyle = ice ? '#FFFFFF' : '#F7E38D'
  ctx.font = '800 13px Outfit, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = 'ltr'
  ctx.fillText('OG', x, y + 1)
  ctx.restore()
}

function drawFalconBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y - 20)
  ctx.lineTo(x + 18, y - 11)
  ctx.lineTo(x + 14, y + 11)
  ctx.lineTo(x, y + 20)
  ctx.lineTo(x - 14, y + 11)
  ctx.lineTo(x - 18, y - 11)
  ctx.closePath()
  ctx.fillStyle = '#0E7A45'
  ctx.fill()
  ctx.strokeStyle = '#D7F5E4'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#E8FFF2'
  ctx.beginPath()
  ctx.moveTo(x, y - 7)
  ctx.lineTo(x + 9, y + 5)
  ctx.lineTo(x, y + 2)
  ctx.lineTo(x - 9, y + 5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function drawCard(canvas: HTMLCanvasElement, model: CardModel) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  canvas.width = CARD_W
  canvas.height = CARD_H
  ctx.clearRect(0, 0, CARD_W, CARD_H)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const template = templates[model.style]
  if (!template) return

  const theme = THEMES[model.style]
  const era = ERAS.find((item) => item.id === model.era) ?? ERAS[0]
  const content = CONTENTS.find((item) => item.id === model.content) ?? CONTENTS[0]
  const displayName = model.name.trim() || 'اسمك هنا'
  const ice = model.style === 'ice'

  ctx.drawImage(template, 0, 0, CARD_W, CARD_H)
  drawPortrait(ctx, model, theme, template)
  if (theme.scrim) drawIceScrim(ctx, template)

  const ratingX = ice ? 236 : 214
  const ratingY = ice ? 292 : 286

  ctx.save()
  if (ice) {
    ctx.shadowColor = 'rgba(168, 236, 255, 0.55)'
    ctx.shadowBlur = 16
  }
  ctx.direction = 'ltr'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = theme.rating
  ctx.font = '800 108px Outfit, sans-serif'
  ctx.fillText('99', ratingX, ratingY)
  ctx.shadowBlur = 0
  ctx.fillStyle = theme.position
  ctx.font = '800 32px Outfit, sans-serif'
  ctx.fillText(model.position, ratingX, ratingY + 42)
  ctx.restore()

  const nameY = ice ? 868 : 902
  const eraY = ice ? 908 : 940
  const statLabelY = ice ? 978 : 996
  const statValueY = ice ? 1026 : 1042
  const badgeY = ice ? 1104 : 1104
  const creditY = ice ? 1164 : 1152

  ctx.fillStyle = theme.ink
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  if (ice) {
    ctx.shadowColor = 'rgba(0, 8, 24, 0.7)'
    ctx.shadowBlur = 10
  }
  const nameSize = fitName(ctx, displayName, ice ? 640 : 700)
  ctx.font = `800 ${nameSize}px "IBM Plex Sans Arabic", Outfit, sans-serif`
  ctx.fillText(displayName, CARD_W / 2, nameY)

  ctx.shadowBlur = 0
  ctx.fillStyle = theme.mute
  ctx.direction = 'ltr'
  ctx.font = '700 18px Outfit, sans-serif'
  ctx.fillText(`${era.ribbon}  ·  ${content.label}`, CARD_W / 2, eraY)

  const left = ice ? 214 : 196
  const right = ice ? 866 : 884
  const colW = (right - left) / CARD_STATS.length
  CARD_STATS.forEach((stat, index) => {
    const cx = left + colW * index + colW / 2
    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.fillStyle = theme.mute
    ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif'
    ctx.fillText(stat.label, cx, statLabelY)
    ctx.direction = 'ltr'
    ctx.fillStyle = theme.ink
    ctx.font = '800 40px Outfit, sans-serif'
    ctx.fillText(stat.value, cx, statValueY)
  })

  drawSaudiBadge(ctx, CARD_W / 2 - 92, badgeY - 16)
  drawOgBadge(ctx, CARD_W / 2, badgeY, ice)
  drawFalconBadge(ctx, CARD_W / 2 + 86, badgeY)

  ctx.direction = 'ltr'
  ctx.textAlign = 'center'
  ctx.fillStyle = theme.mute
  ctx.font = '600 16px Outfit, sans-serif'
  ctx.fillText('@3_zhh3', CARD_W / 2, creditY)
}

export async function ensureCardFonts() {
  if (!document.fonts) return
  await Promise.all([
    document.fonts.load('800 108px Outfit'),
    document.fonts.load('800 58px "IBM Plex Sans Arabic"'),
    document.fonts.load('700 22px "IBM Plex Sans Arabic"'),
  ])
  await document.fonts.ready
}
