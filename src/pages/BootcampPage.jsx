import { useEffect, useMemo, useRef, useState } from 'react'
import { useHideSiteChrome } from '../context/ChromeVisibilityContext.jsx'
import './bootcamp.css'

// ---- Content (supplied by the organisers — do not extend) -----------------
const NOTICE =
  'The students who attend the workshop in person are the only students who will be getting bonus attendance'
const FORM_URL = 'https://forms.gle/Y54zBpkJvRaNdFGw6'
const DEADLINE_ISO = '2026-12-04T23:59:00+05:30'
const DEADLINE_MS = new Date(DEADLINE_ISO).getTime()
const PAGE_TITLE = 'Global Entrepreneurship Bootcamp 2026 — From Ideas to Venture'
const PAGE_DESC =
  'Have a startup idea? Join the 4-week online accelerator for early-stage founders. Register by 4th December 2026, 11:59 PM IST.'
const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap'

// Logo files live in /public/bootcamp/ (served at /bootcamp/<file>). Unaltered.
const LOGOS = [
  { file: 'ef-hult-prize.png', name: 'EF Hult Prize' },
  { file: 'gcec-global-foundation.png', name: 'GCEC Global Foundation Incubation Center' },
  { file: 'iit-bombay.png', name: 'IIT Bombay' },
  { file: 'institutions-innovation-council.png', name: "Institution's Innovation Council" },
]

const MISSIONS = [
  'Learn from IIT/IIM faculties, industry experts, founders and VCs',
  'Finish with a validated business model and a powerful venture pitch deck',
  'Earn official certificates from IIT Bombay and Hult Prize India',
]
const STEPS = ['4 Live Sessions', 'Hands-On Assignments', 'Practical Entrepreneurial Learning']

const FLIP_MS = 600
const TILT_MAX_DEG = 9
const PARALLAX_MAX_PX = 1200
const SKYLINE_SEED = 42

// ---- Helpers ---------------------------------------------------------------
function mulberry32(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildSkyline(seed, { minH, maxH, minW, maxW, width, lit }) {
  const rnd = mulberry32(seed)
  const out = []
  let x = -20
  while (x < width) {
    const w = minW + rnd() * (maxW - minW)
    const h = minH + rnd() * (maxH - minH)
    const windows = []
    if (lit) {
      for (let wy = 14; wy < h - 8; wy += 14) {
        for (let wx = 6; wx < w - 8; wx += 12) {
          if (rnd() > 0.82) windows.push([wx, wy])
        }
      }
    }
    out.push({ x, w, h, windows, antenna: rnd() > 0.8 })
    x += w + rnd() * 6
  }
  return out
}

function Skyline({ layout, height, fill, windowFill, id }) {
  return (
    <svg
      className="bc-skyline"
      viewBox={`0 0 1440 ${height}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <g fill={fill}>
        {layout.map((b, i) => (
          <g key={`${id}${i}`} transform={`translate(${b.x} ${height - b.h})`}>
            <rect width={b.w} height={b.h + 2} />
            {b.antenna && <rect x={b.w / 2 - 1} y={-18} width="2" height="18" />}
            {windowFill &&
              b.windows.map(([wx, wy], j) => (
                <rect key={j} x={wx} y={wy} width="4" height="6" fill={windowFill} opacity="0.85" />
              ))}
          </g>
        ))}
      </g>
    </svg>
  )
}

function Palm({ className }) {
  const fronds = [-75, -45, -15, 15, 45, 75, 110, -110]
  return (
    <svg className={className} viewBox="-160 -170 320 520" aria-hidden="true" focusable="false">
      <path d="M-6 350 C-2 220 14 110 6 0 L18 0 C28 110 14 230 22 350Z" fill="#12031f" />
      {fronds.map((deg) => (
        <path
          key={deg}
          transform={`rotate(${deg})`}
          d="M0 0 C34 -64 104 -78 150 -30 C108 -52 48 -44 0 0Z"
          fill="#12031f"
        />
      ))}
    </svg>
  )
}

function useClosed() {
  const [closed, setClosed] = useState(() => Date.now() >= DEADLINE_MS)
  useEffect(() => {
    const id = setInterval(() => setClosed(Date.now() >= DEADLINE_MS), 1000)
    return () => clearInterval(id)
  }, [])
  return closed
}

function useReducedMotion() {
  return useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )
}

// ---- Countdown -------------------------------------------------------------
function FlipUnit({ value, label, animate }) {
  const [prev, setPrev] = useState(value)
  const [flipKey, setFlipKey] = useState(0)
  const last = useRef(value)

  useEffect(() => {
    if (value === last.current) return undefined
    const old = last.current
    last.current = value
    if (!animate) {
      setPrev(value)
      return undefined
    }
    setPrev(old)
    setFlipKey((k) => k + 1)
    const t = setTimeout(() => setPrev(value), FLIP_MS)
    return () => clearTimeout(t)
  }, [value, animate])

  const flipping = prev !== value
  return (
    <div className="bc-unit">
      <div className="bc-flip" aria-hidden="true">
        <div className="bc-half bc-top"><span>{value}</span></div>
        <div className="bc-half bc-bottom"><span>{prev}</span></div>
        {flipping && (
          <>
            <div key={`t${flipKey}`} className="bc-half bc-top bc-flap-top"><span>{prev}</span></div>
            <div key={`b${flipKey}`} className="bc-half bc-bottom bc-flap-bottom"><span>{value}</span></div>
          </>
        )}
        <i className="bc-hinge" />
      </div>
      <span className="bc-unit-label">{label}</span>
    </div>
  )
}

function Countdown({ reduced }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const left = Math.max(0, DEADLINE_MS - now)
  const s = Math.floor(left / 1000)
  const pad = (n) => String(n).padStart(2, '0')
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return (
    <div
      className="bc-countdown"
      role="timer"
      aria-label={`${d} days, ${h} hours and ${m} minutes left to register`}
    >
      <FlipUnit value={pad(d)} label="Days" animate={!reduced} />
      <FlipUnit value={pad(h)} label="Hours" animate={!reduced} />
      <FlipUnit value={pad(m)} label="Mins" animate={!reduced} />
      <FlipUnit value={pad(sec)} label="Secs" animate={!reduced} />
    </div>
  )
}

// ---- Buttons ---------------------------------------------------------------
function RegisterButton({ closed, className, innerRef, children }) {
  if (closed) {
    return (
      <button type="button" className={`${className} is-closed`} disabled ref={innerRef}>
        Registrations Closed
      </button>
    )
  }
  return (
    <a className={className} href={FORM_URL} target="_blank" rel="noopener noreferrer" ref={innerRef}>
      {children}
    </a>
  )
}

function Logo({ file, name }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="bc-logo-missing">{name}</span>
  return (
    <img
      src={`/bootcamp/${file}`}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

// ---- Page ------------------------------------------------------------------
export default function BootcampPage() {
  useHideSiteChrome(true)
  const closed = useClosed()
  const reduced = useReducedMotion()
  const rootRef = useRef(null)
  const heroRef = useRef(null)
  const ctaRef = useRef(null)
  const heroCtaRef = useRef(null)
  const [ctaVisible, setCtaVisible] = useState(false)
  const [accepted, setAccepted] = useState([])
  const [activeStep, setActiveStep] = useState(0)

  const far = useMemo(
    () => buildSkyline(SKYLINE_SEED, { minH: 60, maxH: 170, minW: 26, maxW: 54, width: 1480, lit: false }),
    [],
  )
  const near = useMemo(
    () => buildSkyline(SKYLINE_SEED + 1, { minH: 70, maxH: 210, minW: 40, maxW: 86, width: 1480, lit: true }),
    [],
  )

  // Head tags: title, description, Open Graph. Restored on unmount.
  useEffect(() => {
    const prevTitle = document.title
    document.title = PAGE_TITLE
    const added = []
    const setMeta = (attr, key, content) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
        added.push(el)
      }
      el.setAttribute('content', content)
    }
    setMeta('name', 'description', PAGE_DESC)
    setMeta('property', 'og:title', PAGE_TITLE)
    setMeta('property', 'og:description', PAGE_DESC)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:url', `${window.location.origin}/bootcamp`)
    setMeta('name', 'theme-color', '#12033a')
    const font = document.createElement('link')
    font.rel = 'stylesheet'
    font.href = FONT_HREF
    document.head.appendChild(font)
    return () => {
      document.title = prevTitle
      added.forEach((el) => el.remove())
      font.remove()
    }
  }, [])

  // Parallax (scroll) + pointer/touch glow. One rAF each, transform/opacity only.
  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return undefined
    let raf = 0
    let sy = 0
    const onScroll = () => {
      sy = Math.min(window.scrollY, PARALLAX_MAX_PX)
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0
          root.style.setProperty('--sy', String(sy))
        })
      }
    }
    let graf = 0
    let gx = 0
    let gy = 0
    const onPointer = (e) => {
      gx = e.clientX
      gy = e.clientY
      root.classList.add('glow-on')
      if (!graf) {
        graf = requestAnimationFrame(() => {
          graf = 0
          root.style.setProperty('--gx', `${gx}px`)
          root.style.setProperty('--gy', `${gy}px`)
        })
      }
    }
    const onLeave = () => root.classList.remove('glow-on')
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(graf)
    }
  }, [reduced])

  // Scroll reveals + sticky bar visibility.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const items = root.querySelectorAll('.bc-reveal')
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'))
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in')
            io.unobserve(en.target)
          }
        })
      },
      { threshold: 0.15 },
    )
    items.forEach((el) => io.observe(el))
    // Sticky bar hides while either main Register button is on screen.
    const seen = new Set()
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)))
        setCtaVisible(seen.size > 0)
      },
      { threshold: 0.2 },
    )
    ;[ctaRef.current, heroCtaRef.current].forEach((el) => el && cio.observe(el))
    return () => {
      io.disconnect()
      cio.disconnect()
    }
  }, [closed])

  const onTilt = (e) => {
    if (reduced || e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${((0.5 - py) * 2 * TILT_MAX_DEG).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((px - 0.5) * 2 * TILT_MAX_DEG).toFixed(2)}deg`)
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
  }
  const onTiltEnd = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  }
  const toggleMission = (i) =>
    setAccepted((a) => (a.includes(i) ? a.filter((n) => n !== i) : [...a, i]))

  return (
    <div className={`bc ${closed ? 'is-closed-page' : ''}`} ref={rootRef}>
      <div className="bc-glow" aria-hidden="true" />

      <p className="bc-notice" role="note">
        <span className="bc-notice-tag">NOTICE</span>
        {NOTICE}
      </p>

      <header className="bc-logos" aria-label="Organising partners">
        <ul>
          {LOGOS.map((l) => (
            <li key={l.file}>
              <Logo {...l} />
            </li>
          ))}
        </ul>
      </header>

      <section className="bc-hero" ref={heroRef}>
        <div className="bc-sky" aria-hidden="true" />
        <div className="bc-stars" aria-hidden="true" />
        <div className="bc-layer bc-sun-layer" aria-hidden="true">
          <svg className="bc-sun" viewBox="0 0 400 400" focusable="false">
            <defs>
              <linearGradient id="sunG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffe45c" />
                <stop offset="0.5" stopColor="#ff8a1f" />
                <stop offset="1" stopColor="#ff2e93" />
              </linearGradient>
              <mask id="sunM">
                <rect width="400" height="400" fill="#fff" />
                {[
                  [236, 6], [262, 10], [288, 14], [316, 18], [346, 24], [378, 30],
                ].map(([y, h]) => (
                  <rect key={y} x="0" y={y} width="400" height={h} fill="#000" />
                ))}
              </mask>
            </defs>
            <circle cx="200" cy="200" r="190" fill="url(#sunG)" mask="url(#sunM)" />
          </svg>
        </div>
        <div className="bc-layer bc-far" aria-hidden="true">
          <Skyline layout={far} height={190} fill="#4a1272" id="f" />
        </div>
        <div className="bc-layer bc-near" aria-hidden="true">
          <Skyline layout={near} height={230} fill="#1b0636" windowFill="#19e3d2" id="n" />
        </div>
        <div className="bc-layer bc-palms" aria-hidden="true">
          <Palm className="bc-palm bc-palm-l" />
          <Palm className="bc-palm bc-palm-r" />
        </div>

        <div className="bc-hero-copy">
          <p className="bc-eyebrow bc-reveal">4-Week Online Accelerator for early-stage founders</p>
          <h1 className="bc-reveal">
            <span className="bc-h1-top">Global Entrepreneurship</span>
            <span className="bc-h1-main">Bootcamp</span>
            <span className="bc-h1-year">2026</span>
          </h1>
          <p className="bc-tagline bc-reveal">From Ideas to Venture — Finish 2026 as a Founder</p>
          <p className="bc-lede bc-reveal">
            Have a startup idea? This is your opportunity to turn it into reality.
          </p>

          <div className="bc-clock bc-reveal">
            <RegisterButton closed={closed} className="bc-btn bc-btn-hero" innerRef={heroCtaRef}>
              Register Now
            </RegisterButton>
            {!closed && (
              <>
                <p className="bc-clock-label">Registration closes in</p>
                <Countdown reduced={reduced} />
              </>
            )}
          </div>
        </div>
      </section>

      <main>
        <section className="bc-section" aria-labelledby="why">
          <p className="bc-kicker bc-reveal">Mission select</p>
          <h2 id="why" className="bc-reveal">Why Join</h2>
          <ul className="bc-missions">
            {MISSIONS.map((text, i) => {
              const on = accepted.includes(i)
              return (
                <li key={text} className="bc-reveal" style={{ '--d': `${i * 110}ms` }}>
                  <button
                    type="button"
                    className={`bc-mission ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    onPointerMove={onTilt}
                    onPointerLeave={onTiltEnd}
                    onClick={() => toggleMission(i)}
                  >
                    <span className="bc-mission-no">Mission 0{i + 1}</span>
                    <span className="bc-mission-text">{text}</span>
                    <span className="bc-mission-state">{on ? '✓ Accepted' : 'Tap to accept'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="bc-section" aria-labelledby="prog">
          <p className="bc-kicker bc-reveal">Your route</p>
          <h2 id="prog" className="bc-reveal">Programme Highlights</h2>
          <ol className="bc-track">
            {STEPS.map((text, i) => (
              <li key={text} className="bc-reveal" style={{ '--d': `${i * 160}ms` }}>
                <button
                  type="button"
                  className={`bc-step ${activeStep === i ? 'active' : ''}`}
                  aria-pressed={activeStep === i}
                  onClick={() => setActiveStep(i)}
                >
                  <span className="bc-node">{i + 1}</span>
                  <span className="bc-step-body">
                    <span className="bc-step-no">Stage {i + 1}</span>
                    <span className="bc-step-text">{text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="bc-final" aria-labelledby="reg">
          <h2 id="reg" className="bc-reveal">
            {closed ? 'Registrations Closed' : 'Last Date to Register'}
          </h2>
          <p className="bc-deadline bc-reveal">
            Last Date to Register: 4th December 2026, 11:59 PM IST
          </p>
          <div className="bc-reveal">
            <RegisterButton closed={closed} className="bc-btn bc-btn-xl" innerRef={ctaRef}>
              Register Now
            </RegisterButton>
          </div>
        </section>
      </main>

      <div className={`bc-sticky ${ctaVisible ? 'hide' : ''}`}>
        <RegisterButton closed={closed} className="bc-btn bc-btn-slim">
          Register Now
        </RegisterButton>
      </div>
    </div>
  )
}
