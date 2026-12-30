import { useEffect, useState } from 'react'
import { CardStudio } from './components/CardStudio'
import { Elevator } from './components/Elevator'
import { LINKS, NAV } from './data'

function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('in')
        })
      },
      { threshold: 0.16 },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])
}

function OgCrest() {
  return (
    <div className="og-crest" aria-hidden="true">
      <svg viewBox="0 0 220 250" role="img">
        <defs>
          <linearGradient id="crestGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff4c4" />
            <stop offset="42%" stopColor="#e8c55a" />
            <stop offset="100%" stopColor="#8d6a1e" />
          </linearGradient>
          <linearGradient id="crestEmerald" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#0d3a24" />
            <stop offset="100%" stopColor="#04140c" />
          </linearGradient>
          <filter id="crestGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M110 12 L196 42 V118 C196 176 158 214 110 238 C62 214 24 176 24 118 V42 Z"
          fill="url(#crestEmerald)"
          stroke="url(#crestGold)"
          strokeWidth="7"
          filter="url(#crestGlow)"
        />
        <path
          d="M110 28 L180 52 V116 C180 164 150 196 110 216 C70 196 40 164 40 116 V52 Z"
          fill="none"
          stroke="rgba(0, 210, 106, 0.55)"
          strokeWidth="2"
        />
        <text
          x="110"
          y="148"
          textAnchor="middle"
          fill="url(#crestGold)"
          fontFamily="Outfit, sans-serif"
          fontSize="72"
          fontWeight="800"
          letterSpacing="2"
        >
          OG
        </text>
      </svg>
    </div>
  )
}

export default function App() {
  const [progress, setProgress] = useState(0)
  useReveal()

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const hash = decodeURIComponent(window.location.hash.replace('#', ''))
    if (hash) {
      const jump = () => document.getElementById(hash)?.scrollIntoView({ block: 'start' })
      window.requestAnimationFrame(jump)
      window.setTimeout(jump, 250)
    }
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#البداية">
            <b>OG</b>
            <span>مسيرة الأوجي</span>
          </a>
          <nav className="nav-links" aria-label="أقسام الموقع">
            {NAV.map((item) => (
              <a key={item.id} href={`#${item.id}`}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="hero wrap" id="البداية">
          <div className="hero-grid">
            <div>
              <div className="eyebrow">OG EVOLUTION · مسيرة عبدالله الأوجي</div>
              <h1>
                <em>OG EVOLUTION</em>
                <span>مسيرة عبدالله الأوجي</span>
              </h1>
              <p className="lead">
                ادخل المصعد وشاهد المشوار دوراً بعد دور، أو اصنع بطاقة الـ 99 باسمك وصورتك.
              </p>
              <div className="cta-row">
                <a className="btn btn-gold" href="#المصعد">ادخل المصعد</a>
                <a className="btn btn-ghost" href="#بطاقة">اصنع بطاقة 99</a>
              </div>
            </div>
            <figure className="portrait">
              <div className="portrait-frame">
                <img src="/og-avatar.jpg" alt="عبدالله الأوجي بوشاح الأهلي الأخضر والأبيض" />
                <figcaption className="portrait-badge">99 OVR</figcaption>
              </div>
            </figure>
          </div>
        </section>

        <div className="wrap reveal">
          <Elevator />
        </div>

        <section className="section wrap reveal" id="بطاقة">
          <div className="section-head">
            <p dir="ltr">99 OVR STUDIO</p>
            <h2>استوديو بطاقة الـ 99</h2>
            <span>ارفع صورتك، اكتب اسمك، واختر عادي أو ثلج. التقييم ثابت على 99.</span>
          </div>
          <CardStudio />
        </section>

        <section className="finale reveal" id="النهاية">
          <div className="wrap finale-inner">
            <OgCrest />
            <p className="finale-kicker">OG EVOLUTION</p>
            <h2 className="finale-end">THE END</h2>
            <p className="finale-line">مسيرة عبدالله الأوجي</p>
            <div className="finale-links">
              <a href={LINKS.x} target="_blank" rel="noreferrer">X</a>
              <a href={LINKS.youtube} target="_blank" rel="noreferrer">YouTube</a>
              <a href={LINKS.kick} target="_blank" rel="noreferrer">Kick</a>
            </div>
            <p className="finale-credit">
              تصميم وفكرة:{' '}
              <a href={LINKS.creator} target="_blank" rel="noreferrer" dir="ltr">@3_zhh3</a>
            </p>
          </div>
        </section>
      </main>
    </>
  )
}
