import { useEffect, useRef, useState } from 'react'
import { LINKS, STAGES } from '../data'
import { ClipCard, VideoModal } from './VideoPlayer'

type DoorPhase = 'open' | 'closing' | 'closed' | 'opening'

const CLOSE_MS = 350
const OPEN_MS = 450

export function Elevator() {
  const rootRef = useRef<HTMLElement>(null)
  const [floor, setFloor] = useState(0)
  const [shown, setShown] = useState(0)
  const [phase, setPhase] = useState<DoorPhase>('closed')
  const [playing, setPlaying] = useState<{ id: string; title: string } | null>(null)
  const timers = useRef<number[]>([])
  const reduced = useRef(false)

  const active = STAGES[shown] ?? STAGES[0]

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  function openDoors() {
    if (reduced.current) {
      setPhase('open')
      return
    }
    setPhase('opening')
    later(() => setPhase('open'), OPEN_MS)
  }

  function goTo(next: number) {
    if (next < 0 || next >= STAGES.length || next === floor) return
    if (phase === 'closing' || phase === 'opening') return
    setFloor(next)
    if (reduced.current) {
      setShown(next)
      setPhase('open')
      return
    }
    setPhase('closing')
    later(() => {
      setShown(next)
      setPhase('closed')
      later(() => openDoors(), 80)
    }, CLOSE_MS)
  }

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const node = rootRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPhase((current) => (current === 'closed' ? 'opening' : current))
          later(() => setPhase('open'), reduced.current ? 0 : OPEN_MS)
          observer.disconnect()
        }
      },
      { threshold: 0.28 },
    )
    observer.observe(node)
    const failsafe = window.setTimeout(() => setPhase('open'), 1200)
    return () => {
      observer.disconnect()
      window.clearTimeout(failsafe)
      clearTimers()
    }
  }, [])

  return (
    <section className="elevator section" ref={rootRef} id="المصعد">
      <div className="section-head">
        <p>THE OG ELEVATOR</p>
        <h2>مصعد مسيرة الأوجي</h2>
        <span>قصة المشوار من أول دور إلى القمة. اختر الدور، وشاهد المقاطع داخل الصفحة.</span>
      </div>

      <div className="elevator-shell">
        <div className="elevator-led" aria-live="polite">
          <span className={phase === 'closing' || phase === 'opening' ? 'tick' : ''}>{STAGES[floor]?.floor}</span>
        </div>

        <div className={`elevator-cab phase-${phase}`}>
          <div className="elevator-floor">
            <p className="stage-meta">{active.years} · {active.kicker}</p>
            <h3>{active.title}</h3>
            <ul>
              {active.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <div className="clip-grid">
              {active.clips.map((clip) => (
                <ClipCard
                  key={clip.id}
                  id={clip.id}
                  title={clip.title}
                  views={clip.views}
                  onPlay={(id, title) => setPlaying({ id, title })}
                />
              ))}

              {active.kickLink && (
                <a className="milestone-card" href={LINKS.kick} target="_blank" rel="noreferrer">
                  <strong>قناة Kick</strong>
                  <span>kick.com/ogabdullah</span>
                  <em>افتح البثوث</em>
                </a>
              )}

              {active.sarab && (
                <article className="milestone-card">
                  <strong>#سراب_فالكونز</strong>
                  <span>26 ديسمبر 2026 · خيمة الأوجي جاهزة</span>
                  <em>أول ظهور كصانع محتوى في قناة فالكونز</em>
                </article>
              )}
            </div>

            {active.id === 'records' && (
              <a className="btn btn-gold peak-cta" href="#بطاقة">وصلت للقمة — اصنع بطاقتك 99 ↓</a>
            )}
          </div>

          <div className="elevator-door door-left" aria-hidden="true">
            <span>OG</span>
          </div>
          <div className="elevator-door door-right" aria-hidden="true">
            <span>OG</span>
          </div>
        </div>

        <div className="elevator-panel">
          <div className="floor-buttons" role="group" aria-label="أدوار المصعد">
            {STAGES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={floor === index ? 'active' : ''}
                onClick={() => goTo(index)}
                aria-pressed={floor === index}
              >
                {item.num}
              </button>
            ))}
          </div>
          <div className="elevator-moves">
            <button type="button" className="btn btn-ghost" onClick={() => goTo(floor - 1)} disabled={floor === 0}>
              الدور السابق ▼
            </button>
            <button type="button" className="btn btn-gold" onClick={() => goTo(floor + 1)} disabled={floor === STAGES.length - 1}>
              اصعد للدور التالي ▲
            </button>
          </div>
        </div>
      </div>

      {playing && (
        <VideoModal id={playing.id} title={playing.title} onClose={() => setPlaying(null)} />
      )}
    </section>
  )
}
