import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { drawCard, ensureCardFonts, ensureCardTemplates } from '../lib/drawCard'
import {
  CONTENTS,
  ERAS,
  POSITIONS,
  type CardContent,
  type CardEra,
  type CardModel,
  type CardPosition,
  type CardStyle,
} from '../lib/cardTypes'
import { cutOutPortrait, cutOutPortraitFromUrl, ensureSegmenter } from '../lib/removeBackground'

const MAX_BYTES = 8 * 1024 * 1024

export function CardStudio() {
  const previewRef = useRef<HTMLCanvasElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const objectUrl = useRef<string | null>(null)
  const cutGeneration = useRef(0)

  const [style, setStyle] = useState<CardStyle>('classic')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<HTMLCanvasElement | null>(null)
  const [defaultAvatar, setDefaultAvatar] = useState<HTMLCanvasElement | null>(null)
  const [position, setPosition] = useState<CardPosition>('OG')
  const [era, setEra] = useState<CardEra>('falcon')
  const [content, setContent] = useState<CardContent>('nosales')
  const [error, setError] = useState('')
  const [missingAvatar, setMissingAvatar] = useState(false)
  const [missingName, setMissingName] = useState(false)
  const [fontsReady, setFontsReady] = useState(false)
  const [cutting, setCutting] = useState(true)

  const previewAvatar = avatar ?? defaultAvatar

  const model: CardModel = useMemo(
    () => ({ name, avatar: previewAvatar, position, era, content, style }),
    [name, previewAvatar, position, era, content, style],
  )

  useEffect(() => {
    let alive = true
    Promise.all([ensureCardFonts(), ensureCardTemplates()])
      .then(() => {
        if (alive) setFontsReady(true)
      })
      .catch(() => {
        if (alive) setError('تعذر تحميل قالب البطاقة. حدّث الصفحة وحاول مرة ثانية.')
      })

    ensureSegmenter().catch(() => {
      // Upload still works through the local fallback if the model cannot start.
    })

    cutOutPortraitFromUrl('/og-avatar.jpg')
      .then((cutout) => {
        if (alive) setDefaultAvatar(cutout)
      })
      .catch(() => {
        if (alive) setError('تعذر تجهيز الصورة الافتراضية.')
      })
      .finally(() => {
        if (alive) setCutting(false)
      })

    return () => {
      alive = false
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    }
  }, [])

  useEffect(() => {
    const canvas = previewRef.current
    if (!canvas || !fontsReady) return
    drawCard(canvas, model)
  }, [model, fontsReady])

  function loadFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('الملف لازم يكون صورة. اختر صورة من الجوال أو الجهاز.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('الصورة كبيرة. اختر صورة أصغر من 8 ميغابايت.')
      return
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    const url = URL.createObjectURL(file)
    objectUrl.current = url
    const img = new Image()
    const generation = ++cutGeneration.current
    setCutting(true)
    img.onload = () => {
      cutOutPortrait(img)
        .then((cutout) => {
          if (generation !== cutGeneration.current) return
          setAvatar(cutout)
          setMissingAvatar(false)
          setError('')
        })
        .catch(() => {
          if (generation !== cutGeneration.current) return
          setError('ما قدرت أقص خلفية الصورة. جرّب صورة ثانية.')
        })
        .finally(() => {
          if (generation === cutGeneration.current) setCutting(false)
        })
    }
    img.onerror = () => {
      if (generation !== cutGeneration.current) return
      setCutting(false)
      setError('ما قدرت أقرأ الصورة. جرّب صورة ثانية.')
    }
    img.src = url
  }

  function validate() {
    const noAvatar = !avatar
    const noName = name.trim().length < 2
    setMissingAvatar(noAvatar)
    setMissingName(noName)
    if (noAvatar && noName) {
      setError('لازم ترفع الأفتار وتكتب الاسم قبل تحميل البطاقة. التقييم ثابت: 99.')
      return false
    }
    if (noAvatar) {
      setError('ارفع صورتك أولاً. الأفتار مطلوب عشان تظهر في بطاقة الـ 99.')
      return false
    }
    if (noName) {
      setError('اكتب اسمك أو معرفك في X. الاسم مطلوب على البطاقة.')
      return false
    }
    setError('')
    return true
  }

  async function downloadCard() {
    if (cutting) {
      setError('انتظر لين يخلص قص الخلفية.')
      return
    }
    if (!validate() || !avatar) return
    await Promise.all([ensureCardFonts(), ensureCardTemplates()])
    const canvas = document.createElement('canvas')
    drawCard(canvas, { ...model, avatar, name: name.trim() })
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) {
      setError('تعذر تجهيز الصورة. حاول مرة ثانية.')
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `og-99-${style}.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  function shareOnX() {
    if (!validate()) return
    const text = `صنعت بطاقتي 99 OVR في مسيرة الأوجي — OG EVOLUTION 💚\nاصنع بطاقتك بعد: ${window.location.href}`
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function onTilt(event: PointerEvent<HTMLDivElement>) {
    const node = tiltRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    const rotateY = (x - 0.5) * 16
    const rotateX = (0.5 - y) * 14
    node.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
  }

  function resetTilt() {
    if (tiltRef.current) tiltRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)'
  }

  return (
    <div className="studio">
      <div className="panel">
        <div className="edition" role="group" aria-label="نسخة البطاقة">
          <button
            type="button"
            className={style === 'classic' ? 'active classic' : ''}
            onClick={() => setStyle('classic')}
          >
            <strong>عادي</strong>
            <span>بطاقة ذهبية نادرة</span>
          </button>
          <button
            type="button"
            className={style === 'ice' ? 'active ice' : ''}
            onClick={() => setStyle('ice')}
          >
            <strong>ثلج 🥶</strong>
            <span>نسخة Versus Ice الجليدية</span>
          </button>
        </div>

        <div className={`field ${missingAvatar ? 'invalid' : ''}`}>
          <label>
            الأفتار <span className="req">مطلوب</span>
          </label>
          <div
            className={`drop ${missingAvatar ? 'invalid' : ''}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              loadFile(event.dataTransfer.files[0])
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') fileRef.current?.click()
            }}
          >
            <strong>{avatar ? 'تم رفع صورتك — اضغط للتغيير' : 'ارفع صورتك من الجوال أو الجهاز'}</strong>
            اسحب الصورة هنا أو اضغط للاختيار
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => loadFile(event.target.files?.[0])}
          />
          {cutting && (
            <div className="cut-status" role="status">
              جاري قص الخلفية تلقائياً...
            </div>
          )}
        </div>

        <div className={`field ${missingName ? 'invalid' : ''}`}>
          <label htmlFor="card-name">
            الاسم أو المعرف <span className="req">مطلوب</span>
          </label>
          <input
            id="card-name"
            type="text"
            maxLength={28}
            placeholder="مثال: أبو فهد أو @handle"
            value={name}
            onChange={(event) => {
              const next = event.target.value
              setName(next)
              if (next.trim().length >= 2) {
                setMissingName(false)
                if (avatar) setError('')
              }
            }}
          />
        </div>

        <div className="field">
          <label>من أي مرحلة عرفت الأوجي؟</label>
          <div className="chips">
            {ERAS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={era === item.id ? 'active' : ''}
                onClick={() => setEra(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>اللقب / المركز</label>
          <div className="chips">
            {POSITIONS.map((item) => (
              <button
                key={item}
                type="button"
                className={position === item ? 'active' : ''}
                onClick={() => setPosition(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>المحتوى المفضل</label>
          <div className="chips">
            {CONTENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={content === item.id ? 'active' : ''}
                onClick={() => setContent(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="alert" role="alert">{error}</div>}

        <div className="actions">
          <button type="button" className="btn btn-gold" onClick={downloadCard}>
            تحميل البطاقة PNG
          </button>
          <button type="button" className="btn btn-ghost" onClick={shareOnX}>
            مشاركة على X
          </button>
        </div>
      </div>

      <div className="preview-col">
        <div className="stage-3d">
          <div
            ref={tiltRef}
            className="card-tilt"
            onPointerMove={onTilt}
            onPointerLeave={resetTilt}
          >
            <canvas ref={previewRef} width={1080} height={1440} aria-label="معاينة بطاقة 99" />
          </div>
        </div>
        <p className="hint">حرّك البطاقة أو المسها عشان تشوف الميلان واللمعة. التقييم ثابت: 99.</p>
      </div>
    </div>
  )
}
