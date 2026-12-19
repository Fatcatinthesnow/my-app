/**
 * Solaris's mark: a dragon in a ring, in fire colors. An original drawing in tribute to Peril
 * from Wings of Fire (not the series' logo, which is Scholastic's).
 */
export function AppLogo() {
  return (
    <svg className="app-logo" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="logo-fire" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="0.55" stopColor="#f0642b" />
          <stop offset="1" stopColor="#c0262d" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="none" stroke="url(#logo-fire)" strokeWidth="3" />
      <g fill="url(#logo-fire)" transform="translate(32 32) scale(0.84) translate(-30 -30)">
        <path opacity="0.5" d="M39 31C40 23 39 16 35 11L34 17C32 16 30 17 28 18C31 21 32 25 32 29Z" />
        <path d="M34 31C33 22 28 14 19 9L21 16C18 15 15 16 12 18C16 20 18 23 19 27C17 27 15 28 13 30C18 31 22 33 25 35Z" />
        <path d="M8 50C12 46 15 41 21 39C27 41 34 42 39 39C42 36 43 32 46 30L54 28C53 26 51 24 48 23L44 16L45 23C41 25 39 29 36 32C31 34 25 34 21 36C16 38 11 43 8 50Z" />
        <path d="M8 50L3 49L5 54L10 52Z" />
        <path d="M24 38C24 42 22 44 19 45L22 47C26 45 28 42 28 39Z" />
        <path d="M36 38C38 41 38 43 36 45L39 47C41 45 42 41 40 37Z" />
      </g>
    </svg>
  )
}
