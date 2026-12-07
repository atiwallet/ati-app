type IconProps = {
  size?: number
  className?: string
  stroke?: string
  strokeWidth?: number
  gradientId?: string
}

const defaults = { size: 20, stroke: 'currentColor', strokeWidth: 1.6 }

const GOLD_STOPS = [
  { offset: '0%', color: '#F0D89A' },
  { offset: '100%', color: '#C08A3E' },
] as const

function GoldGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="12" y1="0" x2="12" y2="24" gradientUnits="userSpaceOnUse">
      {GOLD_STOPS.map(({ offset, color }) => (
        <stop key={offset} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
  )
}

function base(props: IconProps) {
  const size = props.size ?? defaults.size
  const stroke = props.stroke ?? defaults.stroke
  const strokeWidth = props.strokeWidth ?? defaults.strokeWidth
  return { size, stroke, strokeWidth, className: props.className, gradientId: props.gradientId }
}

export function Search(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="11" cy="11" r="6.5" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M16.5 16.5L21 21" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

export function Scan(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 12h14" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

export function Mail(props: IconProps) {
  const { size, stroke, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      {/* rear envelope — upper half peeking top-right */}
      <path
        d="M8 4.5h12v7"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M8 4.5l6 4.2 6-4.2"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* front envelope — full outline */}
      <rect x="3" y="7.5" width="15" height="11.5" stroke={stroke} strokeWidth="2" />
      <path d="M3 9l7.5 5.5L18 9" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

export function Caret(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M8 10l4 4 4-4" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Plus(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 5v14M5 12h14" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

/** Down arrow into tray */
export function Deposit(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 3v11" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M7.5 9.5L12 14l4.5-4.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 17v2.5h14V17" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Gas pump */
export function Pump(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="4" y="3.5" width="10" height="17" stroke={stroke} strokeWidth={strokeWidth} />
      <rect x="6.5" y="6" width="5" height="3.5" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M14 8h2.5a2.5 2.5 0 0 1 2.5 2.5V16a2 2 0 0 0 2 2" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 20.5h10" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

export function Buy(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M3.5 5.5h2l1.2 1.8 1.8 9.2h9.5l2-7.5H8" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10.5" cy="19" r="1.35" fill={stroke} />
      <circle cx="16.5" cy="19" r="1.35" fill={stroke} />
    </svg>
  )
}

/** Diagonal up-right arrow */
export function Send(props: IconProps) {
  const { size, stroke, strokeWidth, className, gradientId } = base(props)
  const paint = gradientId ? `url(#${gradientId})` : stroke
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      {gradientId ? (
        <defs>
          <GoldGradient id={gradientId} />
        </defs>
      ) : null}
      <path d="M7 17L17 7" stroke={paint} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M9 7h8v8" stroke={paint} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Square frame + diamond — brand mark */
export function BrandMark(props: IconProps) {
  const { size, strokeWidth, className, gradientId } = base(props)
  const id = gradientId ?? 'ati-brand-gold'
  const paint = `url(#${id})`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <defs>
        <GoldGradient id={id} />
      </defs>
      <rect x="3" y="3" width="18" height="18" stroke={paint} strokeWidth={strokeWidth} />
      <path d="M12 5.5L18.5 12 12 18.5 5.5 12 12 5.5z" stroke={paint} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  )
}

/** Share / export (box + up arrow) */
export function Share(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 4v10" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M8.5 7.5 12 4l3.5 3.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 12v6.5h12V12" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Three horizontal dots */
export function Dots(props: IconProps) {
  const { size, stroke, className } = base(props)
  const r = 1.5
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="6" cy="12" r={r} fill={stroke} />
      <circle cx="12" cy="12" r={r} fill={stroke} />
      <circle cx="18" cy="12" r={r} fill={stroke} />
    </svg>
  )
}

/** Close / X */
export function Close(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

export function Transfer(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M4 8h13l-2.5-2.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 16H7l2.5 2.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Quantum(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="5" y="7" width="14" height="10" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M8 7V5.5h8V7M9.5 11h5M9.5 14h3" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <circle cx="17" cy="14" r="1.2" fill={stroke} />
    </svg>
  )
}

export function Tunnel(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M4 18c0-5.5 3.5-10 8-10s8 4.5 8 10" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M7 18c0-3.6 2.2-6.5 5-6.5s5 2.9 5 6.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M12 8V4.5M10 5.5l2-2 2 2" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Wallet outline — body + flap + clasp */
export function Topup(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="3" y="8" width="18" height="12" rx="1.5" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M3 10V8.5L12 3.5l9 5V10" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <circle cx="16.5" cy="14" r="1.4" fill={stroke} />
    </svg>
  )
}

/** Two opposing arrows */
export function Swap(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M7 8h11l-2.5-2.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 16H6l2.5 2.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 2×2 outlined squares */
export function More(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  const cells = [
    [5, 5],
    [13, 5],
    [5, 13],
    [13, 13],
  ] as const
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" stroke={stroke} strokeWidth={strokeWidth} />
      ))}
    </svg>
  )
}

export function Home(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M4 11.5L12 4l8 7.5V20H4v-8.5z" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  )
}

export function Explore(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M10 14l1.2-3.8L15 9l-1.2 3.8L10 14z" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  )
}

export function Card(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="3.5" y="6" width="17" height="12" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M3.5 10h17" stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  )
}

export function User(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="9" r="3.2" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M5.5 19c1.4-3 3.7-4.5 6.5-4.5S17.1 16 18.5 19" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

export function TokenCircle(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth={strokeWidth} />
      <circle cx="12" cy="12" r="3.5" stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  )
}

export function TokenDiamond(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 4l8 8-8 8-8-8 8-8z" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  )
}

export function TokenTriangle(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 5l8 14H4L12 5z" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  )
}
