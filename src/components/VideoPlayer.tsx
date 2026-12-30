import { useEffect, useState } from 'react'

export function youtubeThumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
}

export function youtubeWatch(id: string) {
  return `https://www.youtube.com/watch?v=${id}`
}

export function ClipCard({
  id,
  title,
  views,
  onPlay,
}: {
  id: string
  title: string
  views: string
  onPlay: (id: string, title: string) => void
}) {
  const [failed, setFailed] = useState(false)

  return (
    <article className="clip-card">
      <button type="button" className="clip-thumb" onClick={() => onPlay(id, title)} aria-label={`تشغيل ${title}`}>
        {!failed && (
          <img src={youtubeThumb(id)} alt="" loading="lazy" onError={() => setFailed(true)} />
        )}
        <span className="play-btn" aria-hidden="true">▶</span>
      </button>
      <div className="clip-copy">
        <h4>{title}</h4>
        <span>{views}</span>
        <a href={youtubeWatch(id)} target="_blank" rel="noreferrer">شاهد على يوتيوب</a>
      </div>
    </article>
  )
}

export function VideoModal({
  id,
  title,
  onClose,
}: {
  id: string
  title: string
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="video-modal" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="video-backdrop" onClick={onClose} aria-label="إغلاق المشغل" />
      <div className="video-dialog">
        <div className="video-dialog-bar">
          <strong>{title}</strong>
          <button type="button" onClick={onClose}>إغلاق</button>
        </div>
        <div className="video-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <a href={youtubeWatch(id)} target="_blank" rel="noreferrer">شاهد على يوتيوب</a>
      </div>
    </div>
  )
}
