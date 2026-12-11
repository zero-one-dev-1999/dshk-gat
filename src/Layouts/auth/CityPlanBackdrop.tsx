/**
 * Chap panel foni: bosh reja motivi — ko'chalar to'ri, kvartallar va punktir bilan chizilgan
 * loyiha chegarasi (ariza aynan shu chegarani olib keladi). Rasm fayli emas — SVG, ranglar mavzudan.
 */
export default function CityPlanBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="plan-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="currentColor" strokeWidth="0.5" />
        </pattern>
        <radialGradient id="plan-fade" cx="75%" cy="55%" r="65%">
          <stop offset="0" stopColor="white" stopOpacity="1" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="plan-mask">
          <rect width="800" height="900" fill="url(#plan-fade)" />
        </mask>
      </defs>

      <g mask="url(#plan-mask)" className="text-sidebar-muted">
        <rect width="800" height="900" fill="url(#plan-grid)" opacity="0.18" />

        {/* Asosiy ko'chalar */}
        <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="10" fill="none" strokeLinecap="round">
          <path d="M-20 520 L820 430" />
          <path d="M520 -20 L600 920" />
          <path d="M260 920 Q360 640 820 700" />
        </g>

        {/* Kvartallar */}
        <g fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1">
          <path d="M560 120 L700 108 L712 230 L572 244 Z" />
          <path d="M600 280 L760 264 L772 400 L612 414 Z" />
          <path d="M420 200 L500 192 L510 300 L428 310 Z" />
          <path d="M380 340 L492 328 L500 410 L388 422 Z" />
          <path d="M620 560 L780 545 L790 650 L630 664 Z" />
          <path d="M430 560 L560 548 L566 640 L436 652 Z" />
          <path d="M660 740 L790 730 L796 840 L668 850 Z" />
        </g>
      </g>

      {/* Loyiha chegarasi */}
      <g className="text-sidebar-primary">
        <path
          d="M560 450 L720 438 L748 520 L700 600 L585 612 L548 540 Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        {[
          [560, 450],
          [720, 438],
          [748, 520],
          [700, 600],
          [585, 612],
          [548, 540],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="currentColor" />
        ))}
      </g>
    </svg>
  )
}
