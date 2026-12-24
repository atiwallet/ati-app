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
      <path
        d="M21 3 10.5 13.5"
        stroke={paint}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 3 14.2 21l-3.7-7.5L3 9.8 21 3Z"
        stroke={paint}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Share nodes, matching the home header mark */
export function ShareNodes(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="6" cy="12" r="2.2" stroke={stroke} strokeWidth={strokeWidth} />
      <circle cx="17.5" cy="6.5" r="2.2" stroke={stroke} strokeWidth={strokeWidth} />
      <circle cx="17.5" cy="17.5" r="2.2" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M8 11.1 15.4 7.4M8 12.9l7.4 3.7" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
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

/** Shield outline for defense grouping */
export function Shield(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 3.5 5 6.5v6.2c0 4.2 2.9 8.1 7 9.3 4.1-1.2 7-5.1 7-9.3V6.5L12 3.5z"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Plus in circle for advanced group */
export function PlusBadge(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="12" r="8.5" stroke={stroke} strokeWidth={strokeWidth} />
      <path d="M12 8.5v7M8.5 12h7" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

/** Two opposing diagonal arrows */
export function More(props: IconProps) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M5 11.5 12 4.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M7.6 4.5H12V8.9" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 12.5 12 19.5" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M16.4 19.5H12V15.1" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Home(props: IconProps & { filled?: boolean }) {
  const { size, stroke, strokeWidth, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M4 11.5L12 4l8 7.5V20H4v-8.5z"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={props.filled ? stroke : 'none'}
      />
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
  const { size, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#26A17B" />
      <path
        fill="#FFF"
        d="M17.922 17.383v-.002c-.11.008-.677.042-1.942.042-1.01 0-1.721-.03-1.971-.042v.003c-3.888-.171-6.79-.848-6.79-1.658 0-.809 2.902-1.486 6.79-1.66v2.644c.254.018.982.061 1.988.061 1.207 0 1.812-.05 1.925-.06v-2.643c3.88.173 6.775.85 6.775 1.658 0 .81-2.895 1.485-6.775 1.657m0-3.59v-2.366h5.414V7.819H8.595v3.608h5.414v2.365c-4.4.202-7.709 1.074-7.709 2.118 0 1.044 3.309 1.915 7.709 2.118v7.582h3.913v-7.584c4.393-.202 7.694-1.073 7.694-2.116 0-1.043-3.301-1.914-7.694-2.117"
      />
    </svg>
  )
}

export function TokenDiamond(props: IconProps) {
  const { size, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#F7931A" />
      <path
        fill="#FFF"
        d="M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z"
      />
    </svg>
  )
}

export function TokenTriangle(props: IconProps) {
  const { size, className } = base(props)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#627EEA" />
      <g fill="#FFF">
        <path fillOpacity="0.602" d="M16.498 4v8.87l7.497 3.35z" />
        <path d="M16.498 4L9 16.22l7.498-3.35z" />
        <path fillOpacity="0.602" d="M16.498 21.968v6.027L24 17.616z" />
        <path d="M16.498 27.995v-6.028L9 17.616z" />
        <path fillOpacity="0.2" d="M16.498 20.573l7.497-4.353-7.497-3.348z" />
        <path fillOpacity="0.602" d="M9 16.22l7.498 4.353v-7.701z" />
      </g>
    </svg>
  )
}
