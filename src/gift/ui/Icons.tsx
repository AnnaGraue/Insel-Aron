import type { ReactNode } from 'react'

/** Eigene kleine Zeichnungen für alles, was man finden und benutzen kann. */
const FISH_COLORS: Record<string, [string, string]> = {
  rotfeder: ['#c9d6e4', '#e8564a'],
  barsch: ['#9bbf7a', '#e8873a'],
  forelle: ['#b9c8a0', '#e58fa0'],
  karpfen: ['#c9a25e', '#a87f3c'],
  hecht: ['#7fa07a', '#5d7d5a'],
  goldfisch: ['#ffb13d', '#ff7a2f'],
  herzfisch: ['#ff7c93', '#ff4f6d'],
}

function fish(kind: string, dim: boolean) {
  const [body, fin] = dim ? ['#d8cdb6', '#c9bda4'] : (FISH_COLORS[kind] ?? FISH_COLORS.barsch)
  return (
    <>
      <path d="M40 24c-3-3-6-8-6-8l-2 5c-4-5-10-8-16-8C9 13 4 19 3 24c1 5 6 11 13 11 6 0 12-3 16-8l2 5s3-5 6-8Z" fill={body} transform="translate(2 0)" />
      <path d="M17 13c3-4 9-4 11-2l-3 5ZM18 35c2 3 6 3 8 1l-3-4Z" fill={fin} transform="translate(2 0)" />
      <path d="M42 24c-3-3-6-8-6-8l-3 8 3 8s3-5 6-8Z" fill={fin} />
      {!dim && <circle cx="11.5" cy="22" r="2.1" fill="#3a2a22" />}
      {!dim && <circle cx="12.2" cy="21.3" r="0.7" fill="#fff" />}
      {kind === 'herzfisch' && !dim && <path d="M22 28c-3-2.6-5-4.4-5-6.6 0-1.6 1.2-2.6 2.5-2.6 1 0 1.9.5 2.5 1.5.6-1 1.5-1.5 2.5-1.5 1.3 0 2.5 1 2.5 2.6 0 2.2-2 4-5 6.6Z" fill="#fff" />}
      {kind === 'barsch' && !dim && <path d="M17 15v18M22 14v20M27 16v16" stroke="#5d7d5a" strokeWidth="1.6" opacity=".55" />}
      {kind === 'forelle' && !dim && [16, 21, 26, 19, 24].map((x, i) => <circle key={i} cx={x} cy={i < 3 ? 20 : 27} r="1" fill="#7a5a4a" opacity=".6" />)}
    </>
  )
}

const DRAW: Record<string, ReactNode> = {
  giesskanne: (
    <>
      <path d="M13 20h18v17a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3Z" fill="#5fb8c9" />
      <path d="M31 27 43 16l2 2-11 15Z" fill="#5fb8c9" />
      <path d="M41 12l7 7" stroke="#3f95a8" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 24C6 24 5 36 13 36" fill="none" stroke="#3f95a8" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M15 20c0-8 14-8 14 0" fill="none" stroke="#3f95a8" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="13" y="19" width="18" height="3.5" rx="1.7" fill="#3f95a8" />
    </>
  ),
  angel: (
    <>
      <path d="M9 42 38 6" stroke="#a8713f" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M9 42l6-7.5" stroke="#d9b98a" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="18.5" cy="33.5" r="4" fill="#e8564a" />
      <path d="M38 6v22" stroke="#8a8f96" strokeWidth="1.3" />
      <circle cx="38" cy="32" r="4.2" fill="#fff" stroke="#e8564a" strokeWidth="1" />
      <path d="M33.8 32a4.2 4.2 0 0 1 8.4 0Z" fill="#e8564a" />
    </>
  ),
  schaufel: (
    <>
      <path d="M33 7 19 27" stroke="#c98b4a" strokeWidth="4" strokeLinecap="round" />
      <path d="M29 5l8 5" stroke="#a8713f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M11 26c4-2 10 2 12 6l-9 11c-6-3-8-10-3-17Z" fill="#c9d0d8" />
      <path d="M13 29c3-1 6 1 8 4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
    </>
  ),
  apfel: (
    <>
      <path d="M24 15c-4-4-15-2-15 10 0 9 6 16 11 16 2 0 3-1 4-1s2 1 4 1c5 0 11-7 11-16 0-12-11-14-15-10Z" fill="#e8473f" />
      <path d="M24 15c0-4 1-7 4-9" fill="none" stroke="#7d5a3c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M27 9c3-4 9-3 10 0-3 3-8 3-10 0Z" fill="#62b344" />
      <path d="M14 23c0-4 2-6 5-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".6" />
    </>
  ),
  muschel: (
    <>
      <path d="M24 40C10 38 4 28 7 18 10 9 18 6 24 6s14 3 17 12c3 10-3 20-17 22Z" fill="#ffd9c7" />
      <path d="M24 40 12 12M24 40 19 8M24 40V6M24 40 29 8M24 40 36 12M24 40 8 22M24 40 40 22" stroke="#f0a98c" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 39h14l-2 4H19Z" fill="#f0a98c" />
    </>
  ),
  blume: (
    <>
      <path d="M24 44V24" stroke="#5aa83c" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M24 36c-6 0-9-3-10-7 5-1 9 2 10 7ZM24 33c6 0 9-3 10-7-5-1-9 2-10 7Z" fill="#62b344" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="24" cy="8.5" rx="5.2" ry="7" fill="#ff9fbf" transform={`rotate(${a} 24 17)`} />
      ))}
      <circle cx="24" cy="17" r="4.6" fill="#ffd23f" />
    </>
  ),
  samen: (
    <>
      <path d="M12 8h24l2 32H10Z" fill="#fff3d6" stroke="#d9c28f" strokeWidth="1.5" />
      <path d="M12 8h24l.5 7h-25Z" fill="#8fd16a" />
      <path d="M24 34V24" stroke="#5aa83c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 27c-5 0-7-2-7-5 4-1 7 1 7 5ZM24 25c5 0 7-2 7-5-4-1-7 1-7 5Z" fill="#62b344" />
    </>
  ),
  bagel: (
    <>
      <path d="M6 30c0-9 8-14 18-14s18 5 18 14c0 6-8 9-18 9S6 36 6 30Z" fill="#c98b4a" />
      <path d="M8 26c0-10 7-16 16-16s16 6 16 16c-3 4-9 5-16 5s-13-1-16-5Z" fill="#e0a85e" />
      <path d="M7 28c4 4 10 5 17 5s13-1 17-5" stroke="#fffaf0" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <ellipse cx="24" cy="17" rx="4.5" ry="2.2" fill="#b9783f" />
      <path d="M15 17l1.6-1M31 15l1.6 1M19 12.5l1.4.8M28 21l1.6-.6M14 22l1.4.6" stroke="#fff3d6" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  stiefel: (
    <>
      <path d="M15 6h13v21c5 1 13 4 13 10v3H15Z" fill="#8a6a4a" />
      <path d="M15 40h26v3H15Z" fill="#5a4630" />
      <path d="M15 12h13" stroke="#5a4630" strokeWidth="2.4" />
      <path d="M22 26l5 2M21 31l5 2" stroke="#d9c7a5" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  flasche: (
    <>
      <path d="M19 5h10v8c5 3 7 6 7 11v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V24c0-5 2-8 7-11Z" fill="#9fd9c0" opacity=".85" />
      <rect x="19" y="3" width="10" height="5" rx="1.5" fill="#b98a5a" />
      <rect x="17" y="22" width="14" height="15" rx="2" fill="#fff8e4" />
      <path d="M24 33.5c-2.3-1.9-3.8-3.2-3.8-4.8 0-1.1.9-1.9 1.9-1.9.8 0 1.4.4 1.9 1.1.5-.7 1.1-1.1 1.9-1.1 1 0 1.9.8 1.9 1.9 0 1.6-1.5 2.9-3.8 4.8Z" fill="#ff4f6d" />
    </>
  ),
  zettel: (
    <>
      <path d="M10 7h22l7 7v27H10Z" fill="#fff8e4" stroke="#d9c7a5" strokeWidth="1.5" />
      <path d="M32 7v7h7" fill="#f0e2c0" />
      <path d="M15 19h17M15 25h18M15 31h11" stroke="#c9b48a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 38.5c-2.3-1.9-3.8-3.2-3.8-4.8 0-1.1.9-1.9 1.9-1.9.8 0 1.4.4 1.9 1.1.5-.7 1.1-1.1 1.9-1.1 1 0 1.9.8 1.9 1.9 0 1.6-1.5 2.9-3.8 4.8Z" fill="#ff4f6d" />
    </>
  ),
  baum: (
    <>
      <rect x="21" y="27" width="6" height="16" rx="2" fill="#a8713f" />
      <circle cx="24" cy="18" r="13" fill="#7fcf63" />
      <circle cx="15" cy="24" r="7" fill="#6fbf5a" />
      <circle cx="33" cy="24" r="7" fill="#6fbf5a" />
    </>
  ),
  stempel: (
    <>
      <circle cx="24" cy="24" r="18" fill="none" stroke="#ff4f6d" strokeWidth="3" strokeDasharray="5 3" />
      <path d="M24 34c-6-5-10-8.5-10-13 0-3 2.3-5 5-5 2 0 3.8 1 5 3 1.2-2 3-3 5-3 2.7 0 5 2 5 5 0 4.5-4 8-10 13Z" fill="#ff4f6d" />
    </>
  ),
  geschenk: (
    <>
      <rect x="8" y="20" width="32" height="22" rx="3" fill="#ff8fa6" />
      <rect x="6" y="14" width="36" height="8" rx="2.5" fill="#ff4f6d" />
      <rect x="21" y="14" width="6" height="28" fill="#ffd23f" />
      <path d="M24 14c-4-9-13-7-11-2 1 3 7 3 11 2ZM24 14c4-9 13-7 11-2-1 3-7 3-11 2Z" fill="#ffd23f" />
    </>
  ),
  tasche: (
    <>
      <path d="M9 19h30l-2 20a4 4 0 0 1-4 3.5H15A4 4 0 0 1 11 39Z" fill="#c98b4a" />
      <path d="M9 19h30v6c-8 5-22 5-30 0Z" fill="#a8713f" />
      <path d="M16 19c0-12 16-12 16 0" fill="none" stroke="#a8713f" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="21" y="23" width="6" height="7" rx="2" fill="#ffd23f" />
    </>
  ),
  schnecke: (
    <>
      <path d="M8 30c0-12 9-21 20-21 8 0 13 6 13 13 0 10-8 17-17 17H12c-3 0-4-4-4-9Z" fill="#f3c9a0" />
      <path d="M27 31c-5 0-8-4-8-8s3-7 7-7 6 3 6 6-2 4-4 4-3-1-3-3" fill="none" stroke="#c98b5a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M12 39h26l4 3H9Z" fill="#e0a878" />
    </>
  ),
  seestern: (
    <>
      <path d="M24 4l5.2 12.6 13.6 1.2-10.3 9 3.2 13.4L24 33l-11.7 7.2 3.2-13.4-10.3-9 13.6-1.2Z" fill="#ff9a62" stroke="#f07c3e" strokeWidth="1.6" strokeLinejoin="round" />
      {[[24, 13], [24, 22], [17, 21], [31, 21], [20, 30], [28, 30]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.5" fill="#ffd9b8" />
      ))}
    </>
  ),
  seeglas: (
    <>
      <path d="M12 16c6-8 18-9 25-2 5 6 3 17-4 22-7 4-18 3-22-4-3-5-2-11 1-16Z" fill="#8fdcc8" opacity=".9" />
      <path d="M17 19c4-4 10-5 14-3" fill="none" stroke="#e9fff8" strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
    </>
  ),
  treibholz: (
    <>
      <path d="M5 30c8-6 16-2 24-6 5-2 9-6 14-5l1 6c-6 1-9 5-15 7-8 3-15 0-22 5Z" fill="#c9a983" />
      <path d="M22 25l-4-9M33 22l5-8" stroke="#b08e68" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M11 31c6-3 12-1 18-3" fill="none" stroke="#a5825c" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  perle: (
    <>
      <path d="M5 25c3 11 12 17 19 17s16-6 19-17c-6 3-13 4-19 4S11 28 5 25Z" fill="#f0a98c" />
      <path d="M5 23C8 12 16 7 24 7s16 5 19 16c-6 3-13 4-19 4S11 26 5 23Z" fill="#ffd9c7" />
      <circle cx="24" cy="27" r="7.5" fill="#fffaf3" stroke="#e6d7e8" strokeWidth="1.2" />
      <circle cx="21.5" cy="24.5" r="2.2" fill="#fff" />
    </>
  ),
  feder: (
    <>
      <path d="M38 6C24 8 12 18 11 34l4 2c14-2 23-14 23-30Z" fill="#fdfdfb" stroke="#cfd9e2" strokeWidth="1.5" />
      <path d="M36 9 8 43" stroke="#a9b8c6" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M27 14l-5 9M32 20l-9 8M20 20l-3 9" stroke="#cfd9e2" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  pilz: (
    <>
      <path d="M19 26h10l2 14a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4Z" fill="#fff3dc" />
      <path d="M5 26C5 14 14 6 24 6s19 8 19 20c0 3-38 3-38 0Z" fill="#e8564a" />
      <circle cx="16" cy="17" r="3.2" fill="#fff" />
      <circle cx="29" cy="13" r="2.6" fill="#fff" />
      <circle cx="34" cy="21" r="2.2" fill="#fff" />
    </>
  ),
  kleeblatt: (
    <>
      <path d="M24 26v17" stroke="#3f9a3c" strokeWidth="3" strokeLinecap="round" />
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d="M24 24c-7-3-9-9-6-12 2-2 5-1 6 1 1-2 4-3 6-1 3 3 1 9-6 12Z" fill="#4fb84a" transform={`rotate(${a} 24 24)`} />
      ))}
    </>
  ),
  zapfen: (
    <>
      <path d="M24 5c8 4 12 12 12 20S31 42 24 44c-7-2-12-11-12-19S16 9 24 5Z" fill="#a8713f" />
      <path d="M14 18c7 4 13 4 20 0M12 26c8 5 16 5 24 0M14 34c7 4 13 4 20 0" fill="none" stroke="#7d5230" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 5V2" stroke="#7d5230" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  welle: (
    <>
      <circle cx="24" cy="24" r="20" fill="#bfe8fb" />
      <path d="M6 22c5-7 10-7 14 0s9 7 14 0 6-5 9-2" fill="none" stroke="#3b8fe3" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M8 32c4-5 8-5 12 0s8 5 12 0 6-3 8-1" fill="none" stroke="#69c3ee" strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  herz: (
    <>
      <path d="M24 5l5.4 11.6 12.6 1.6-9.3 8.7 2.4 12.6L24 33.3 12.9 39.5l2.4-12.6-9.3-8.7 12.6-1.6Z" fill="#ffd23f" stroke="#f6a23a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17.5 17.5l3-5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
    </>
  ),
  polaroid: (
    <>
      <rect x="9" y="6" width="30" height="36" rx="3" fill="#fff" stroke="#e3d6b8" strokeWidth="1.5" transform="rotate(-5 24 24)" />
      <rect x="12.5" y="10" width="23" height="20" rx="1.5" fill="#ffd23f" transform="rotate(-5 24 24)" />
      <path d="M24 26.5c-3.400-2.800-5.600-4.800-5.600-7.200 0-1.700 1.300-2.900 2.800-2.900 1.100 0 2.100.6 2.800 1.700.7-1.100 1.700-1.700 2.800-1.700 1.5 0 2.800 1.200 2.800 2.900 0 2.400-2.200 4.400-5.600 7.200Z" fill="#ff4f6d" transform="rotate(-5 24 24)" />
    </>
  ),
  tuer: (
    <>
      <path d="M11 44V14C11 7 17 4 24 4s13 3 13 10v30Z" fill="#c98b4a" />
      <path d="M15 44V15c0-5 4-7 9-7s9 2 9 7v29Z" fill="#e0a85e" />
      <circle cx="29.5" cy="27" r="2.2" fill="#ffd23f" />
      <rect x="8" y="42" width="32" height="3.5" rx="1.5" fill="#a8713f" />
    </>
  ),
  sprechen: (
    <>
      <path d="M8 13a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v13a6 6 0 0 1-6 6H24l-9 8v-8h-1a6 6 0 0 1-6-6Z" fill="#fff" stroke="#e3c98f" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="17" cy="19.5" r="2.7" fill="#ff8a3d" />
      <circle cx="24" cy="19.5" r="2.7" fill="#ff8a3d" />
      <circle cx="31" cy="19.5" r="2.7" fill="#ff8a3d" />
    </>
  ),
  kopfstand: (
    <>
      <path d="M6 44h36" stroke="#8fd16a" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M24 30 13 40M24 30l11 10" stroke="#f6cfae" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M24 17 17 5M24 17l7-12" stroke="#6b5434" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M24 31V18" stroke="#3b8fe3" strokeWidth="8" strokeLinecap="round" />
      <circle cx="24" cy="37" r="6" fill="#f6cfae" />
    </>
  ),
  kuss: (
    <>
      <path d="M16 28V13a3 3 0 0 1 6 0v8-14a3 3 0 0 1 6 0v14-10a3 3 0 0 1 6 0v12-5a3 3 0 0 1 6 0v10c0 9-5 14-13 14-7 0-11-4-14-10l-5-8c-1-3 2-5 4-3Z" fill="#f6cfae" stroke="#d9a47c" strokeWidth="1.5" />
      <path d="M9 9l-3-3M14 6l-1-4M5 15l-4-1" stroke="#f6a23a" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  umarmen: (
    <>
      <path d="M5 43c0-10 5-17 12-17h14c7 0 12 7 12 17Z" fill="#ff8a3d" />
      <path d="M24 26v17" stroke="#e06f2a" strokeWidth="2" />
      <circle cx="16.5" cy="17" r="7.4" fill="#f6cfae" />
      <circle cx="31.5" cy="17" r="7.4" fill="#f6cfae" />
      <path d="M10 35c7 3.5 20 3.5 28 0" stroke="#fff8e4" strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <path d="M24 10.5c-2.4-2-4-3.4-4-5.1 0-1.2.9-2 2-2 .8 0 1.5.4 2 1.2.5-.8 1.2-1.2 2-1.2 1.1 0 2 .8 2 2 0 1.7-1.6 3.1-4 5.1Z" fill="#ff4f6d" />
    </>
  ),
  bank: (
    <>
      <circle cx="38" cy="9" r="5.5" fill="#ffd23f" />
      <path d="M11 30v11M37 30v11M11 18v-4M37 18v-4" stroke="#a8713f" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="6" y="17" width="36" height="5.5" rx="2.7" fill="#c98b4a" />
      <rect x="6" y="26" width="36" height="5.5" rx="2.7" fill="#e0a85e" />
    </>
  ),
  note: (
    <>
      <path d="M19 34V11l19-4v23" fill="none" stroke="#6b5434" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round" />
      <ellipse cx="13.5" cy="35" rx="6.2" ry="4.8" fill="#ff4f6d" />
      <ellipse cx="32.5" cy="31" rx="6.2" ry="4.8" fill="#ff4f6d" />
    </>
  ),
  kamera: (
    <>
      <path d="M16 14l3-6h10l3 6Z" fill="#6b5434" />
      <rect x="5" y="13" width="38" height="27" rx="7" fill="#6b5434" />
      <circle cx="24" cy="26.5" r="9.5" fill="#fff8e4" />
      <circle cx="24" cy="26.5" r="6" fill="#3b8fe3" />
      <circle cx="22" cy="24.5" r="1.9" fill="#fff" />
      <circle cx="37" cy="19" r="2" fill="#ffd23f" />
    </>
  ),
  schatz: (
    <>
      <path d="M6 22c0-8 5-12 18-12s18 4 18 12Z" fill="#c98b4a" />
      <rect x="6" y="22" width="36" height="19" rx="3.5" fill="#a8713f" />
      <path d="M14 10.8V41M34 10.8V41" stroke="#ffd23f" strokeWidth="3.6" />
      <rect x="6" y="20.5" width="36" height="3.6" fill="#ffd23f" />
      <rect x="19.5" y="18.5" width="9" height="11" rx="2.8" fill="#ffd23f" stroke="#c99a1e" strokeWidth="1.2" />
      <circle cx="24" cy="23.5" r="1.7" fill="#6b5434" />
    </>
  ),
  schluessel: (
    <>
      <path d="M21.5 23.5 40 42M33.5 35.5l5-5M28.5 30.5l4-4" stroke="#f2b51c" strokeWidth="5" strokeLinecap="round" />
      <circle cx="15" cy="17" r="9" fill="none" stroke="#ffc93a" strokeWidth="5.6" />
      <path d="M9.5 13c1.5-2.6 4-4 6.5-3.8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".8" />
    </>
  ),
  berg: (
    <>
      <circle cx="38" cy="10" r="5.5" fill="#ffd23f" />
      <path d="M2 41 18 11l8.5 14 5-7L46 41Z" fill="#8fb39a" />
      <path d="M18 11l-5.2 9.8 5.2-2.6 4 3 3.2-1.4Z" fill="#fff" />
      <path d="M2 41h44" stroke="#6f9a7e" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  schloss: (
    <>
      <path d="M16 22v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#b3a682" strokeWidth="4.6" />
      <rect x="10" y="21" width="28" height="21" rx="6" fill="#cbbf9f" />
      <circle cx="24" cy="30" r="3.2" fill="#8a7d5c" />
      <path d="M24 31v5" stroke="#8a7d5c" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  freunde: (
    <>
      <circle cx="16" cy="16" r="7" fill="#f6cfae" />
      <circle cx="32" cy="16" r="7" fill="#e9b98f" />
      <path d="M4 42c0-9 5-15 12-15s12 6 12 15Z" fill="#3b8fe3" />
      <path d="M20 42c0-9 5-15 12-15s12 6 12 15Z" fill="#8fd16a" />
    </>
  ),
  rechnen: (
    <>
      <rect x="9" y="6" width="30" height="36" rx="3" fill="#fff8e4" stroke="#c9ced6" strokeWidth="2" />
      <path d="M14 14h20M14 20h20M14 26h20M14 32h20" stroke="#bfe6f2" strokeWidth="1.5" />
      <text x="24" y="30" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3a2c28" fontFamily="Fredoka, sans-serif">
        2+3
      </text>
      <rect x="30" y="34" width="12" height="4" rx="2" fill="#ffd23f" transform="rotate(-40 36 36)" />
    </>
  ),
  buch: (
    <>
      <path d="M8 10h14a4 4 0 0 1 4 4v26a4 4 0 0 0-4-4H8Z" fill="#fff8e4" stroke="#c98f55" strokeWidth="2" />
      <path d="M40 10H26a4 4 0 0 0-4 4v26a4 4 0 0 1 4-4h14Z" fill="#fff8e4" stroke="#c98f55" strokeWidth="2" />
      <path d="M12 17h8M12 22h8M12 27h8M28 17h8M28 22h8M28 27h8" stroke="#bfe6f2" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M31 33l-3 5 5-2Z" fill="#ff4f6d" />
    </>
  ),
  witz: (
    <>
      <circle cx="24" cy="24" r="17" fill="#ffd23f" />
      <circle cx="17" cy="20" r="2.4" fill="#3a2c28" />
      <circle cx="31" cy="20" r="2.4" fill="#3a2c28" />
      <path d="M14 28c3 7 17 7 20 0Z" fill="#3a2c28" />
      <path d="M17 30c3 3 11 3 14 0" fill="#ff4f6d" />
      <path d="M38 9l2-4M42 14l4-2" stroke="#ff8a3d" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  boot: (
    <>
      <path d="M6 30h36l-5 9H11Z" fill="#c98f55" />
      <path d="M6 30h36" stroke="#8a5f3c" strokeWidth="2" />
      <path d="M24 8v22" stroke="#5a4634" strokeWidth="2.5" />
      <path d="M24 10l14 16H24Z" fill="#fff8e4" />
      <path d="M22 14 12 26h10Z" fill="#ff8a3d" />
      <path d="M4 41c4 3 8 3 12 0s8-3 12 0 8 3 12 0" fill="none" stroke="#4fd1ff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  teil: (
    <>
      <circle cx="24" cy="24" r="13" fill="#8f959e" />
      <circle cx="24" cy="24" r="5" fill="#fff8e4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x="21" y="5" width="6" height="8" rx="2" fill="#8f959e" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="37" cy="37" r="6" fill="#c9ced6" stroke="#5a5f68" strokeWidth="2" />
      <path d="M34 37h6M37 34v6" stroke="#5a5f68" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'plan:lichter': (
    <>
      <path d="M4 12c10 10 30 10 40 0" fill="none" stroke="#3b3b3b" strokeWidth="2.2" />
      <rect x="9" y="15" width="4" height="4" rx="1" fill="#5a5f68" />
      <rect x="22" y="17.5" width="4" height="4" rx="1" fill="#5a5f68" />
      <rect x="35" y="15" width="4" height="4" rx="1" fill="#5a5f68" />
      <ellipse cx="11" cy="26" rx="5" ry="7" fill="#ff4f6d" />
      <ellipse cx="24" cy="28" rx="5" ry="7" fill="#ffd23f" />
      <ellipse cx="37" cy="26" rx="5" ry="7" fill="#4fd1ff" />
      <path d="M9 22l-1 2M22 24l-1 2M35 22l-1 2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
      <path d="M11 38l2-3M24 40l2-3M37 38l2-3" stroke="#ffd23f" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
    </>
  ),
  'plan:roller': (
    <>
      <circle cx="12" cy="36" r="5" fill="none" stroke="#2f2c2a" strokeWidth="4" />
      <circle cx="37" cy="36" r="5" fill="none" stroke="#2f2c2a" strokeWidth="4" />
      <path d="M12 31h20" stroke="#39ff14" strokeWidth="5" strokeLinecap="round" />
      <path d="M34 31 38 10" stroke="#39ff14" strokeWidth="4" strokeLinecap="round" />
      <path d="M31 10h12" stroke="#2f2c2a" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 31v-8h8" fill="none" stroke="#2f2c2a" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'plan:schnee': (
    <>
      <rect x="14" y="16" width="22" height="14" rx="3" fill="#ff9a1f" />
      <rect x="22" y="9" width="10" height="8" rx="2" fill="#2f2c2a" />
      <circle cx="19" cy="34" r="5" fill="#2f2c2a" />
      <circle cx="33" cy="34" r="5" fill="#2f2c2a" />
      <path d="M8 18v16l6-3V21Z" fill="#ffd23f" />
      <circle cx="5" cy="14" r="2" fill="#fff" />
      <circle cx="9" cy="10" r="2" fill="#fff" />
      <circle cx="4" cy="22" r="1.5" fill="#fff" />
    </>
  ),
  muell: (
    <>
      <path d="M14 18h20l-2 22H16Z" fill="#8f959e" />
      <rect x="11" y="13" width="26" height="5" rx="2" fill="#5a5f68" />
      <rect x="20" y="8" width="8" height="5" rx="1.5" fill="#5a5f68" />
      <path d="M20 22v14M24 22v14M28 22v14" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".6" />
    </>
  ),
  motorrad: (
    <>
      <circle cx="13" cy="33" r="7" fill="none" stroke="#2f2c2a" strokeWidth="4" />
      <circle cx="35" cy="33" r="7" fill="none" stroke="#2f2c2a" strokeWidth="4" />
      <path d="M13 33l8-12h8l6 12" fill="none" stroke="#4a4f58" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M18 21h14l3 6H15Z" fill="#3b8fe3" />
      <path d="M30 13l6 8" stroke="#4a4f58" strokeWidth="3" strokeLinecap="round" />
      <rect x="20" y="15" width="12" height="5" rx="2.5" fill="#2f2c2a" />
    </>
  ),
  stern: (
    <>
      <path d="M24 5l5.4 11.6 12.6 1.6-9.3 8.7 2.4 12.6L24 33.300000000000004 12.9 39.5l2.4-12.6-9.3-8.7 12.6-1.6Z" fill="#ffd23f" stroke="#f6a23a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17.5 17.5l3-5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
    </>
  ),
  brief: (
    <>
      <rect x="5" y="11" width="38" height="27" rx="4" fill="#fff8e4" stroke="#d9c7a5" strokeWidth="1.5" />
      <path d="M6 14l18 13 18-13" fill="none" stroke="#d9c7a5" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 36l13-11M42 36 29 25" stroke="#e8d9b8" strokeWidth="1.6" />
      <circle cx="24" cy="27" r="7.5" fill="#ff4f6d" />
      <path d="M24 31.5c-2.6-2.1-4.2-3.6-4.2-5.4 0-1.2 1-2.1 2.1-2.1.9 0 1.6.5 2.1 1.2.5-.7 1.2-1.2 2.1-1.2 1.1 0 2.1.9 2.1 2.1 0 1.8-1.6 3.3-4.2 5.4Z" fill="#fff" />
    </>
  ),
  hand: (
    <>
      <path d="M14 26V13a3 3 0 0 1 6 0v8-13a3 3 0 0 1 6 0v12-10a3 3 0 0 1 6 0v12-6a3 3 0 0 1 6 0v12c0 9-5 14-13 14-7 0-11-4-14-10l-5-9c-1-3 2-5 4-3Z" fill="#f6cfae" stroke="#d9a47c" strokeWidth="1.5" />
    </>
  ),
  taler: (
    <>
      <circle cx="24" cy="25.5" r="17" fill="#d99a00" />
      <circle cx="24" cy="23" r="17" fill="#ffd23f" />
      <circle cx="24" cy="23" r="12.5" fill="none" stroke="#f0b000" strokeWidth="2" />
      <path d="M24 31c-4.200-3.400-6.800-5.800-6.800-8.700 0-2 1.600-3.400 3.400-3.400 1.400 0 2.600.7 3.400 2 .8-1.300 2-2 3.400-2 1.800 0 3.400 1.400 3.400 3.400 0 2.900-2.600 5.300-6.800 8.700Z" fill="#ff4f6d" />
      <path d="M13 17c2-4 6-6.500 10-6.500" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
    </>
  ),
  gutschein: (
    <>
      <path d="M5 14a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v6a4 4 0 0 0 0 8v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a4 4 0 0 0 0-8Z" fill="#fff8e4" stroke="#e3c98f" strokeWidth="1.6" />
      <path d="M31 12v24" stroke="#e3c98f" strokeWidth="1.6" strokeDasharray="2.500 2.500" />
      <path d="M19 30.500c-4.200-3.400-6.800-5.800-6.800-8.700 0-2 1.600-3.400 3.400-3.400 1.400 0 2.600.7 3.400 2 .8-1.300 2-2 3.400-2 1.800 0 3.400 1.400 3.400 3.400 0 2.900-2.600 5.300-6.800 8.700Z" fill="#ff4f6d" />
      <path d="M35 19l1 2.600 2.600 1-2.600 1-1 2.600-1-2.600-2.600-1 2.600-1Z" fill="#ffd23f" />
    </>
  ),
  unkraut: (
    <>
      <ellipse cx="24" cy="40" rx="14" ry="4" fill="#8a5f3c" />
      <path d="M24 40C23 30 17 26 10 24c3 6 6 10 14 16ZM24 40c1-12 7-18 15-22-1 9-6 16-15 22ZM24 40c-1-13-2-20-1-30 5 8 5 19 1 30Z" fill="#6aa84f" />
      <path d="M24 40c-3-8-9-14-16-13M24 40c2-9 8-16 15-22" fill="none" stroke="#4f8a3a" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  gemuese: (
    <>
      <path d="M16 20c6-3 14-1 17 4 2 5-9 17-17 20-3-6-4-19 0-24Z" fill="#ff8a3d" transform="rotate(18 24 30)" />
      <path d="M22 27l5 2M20 33l5 2" stroke="#e06a1c" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M27 17c-2-6-1-10 2-13 2 4 2 8 0 13ZM29 18c2-5 6-8 11-8-1 5-5 8-11 8ZM26 18c-4-4-9-5-13-3 3 4 8 5 13 3Z" fill="#6aa84f" />
    </>
  ),
  ei: (
    <>
      <path d="M24 6c8 0 13 12 13 21 0 8-5.500 14-13 14s-13-6-13-14C11 18 16 6 24 6Z" fill="#fff3df" stroke="#e3c9a0" strokeWidth="1.600" />
      <path d="M17 20c1-4 3-7 6-8" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
  kakao: (
    <>
      <path d="M19 12c-2-3 2-4.500 0-7.500M27 12c-2-3 2-4.500 0-7.500" fill="none" stroke="#d9c7a5" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M9 17h28v14c0 7-5.500 11-14 11S9 38 9 31Z" fill="#ff6f88" />
      <path d="M37 21c7-1 8 11 0 12" fill="none" stroke="#ff6f88" strokeWidth="3.600" strokeLinecap="round" />
      <ellipse cx="23" cy="17.500" rx="13.500" ry="3.600" fill="#7a4a2a" />
      <circle cx="19" cy="17" r="2.400" fill="#fff8e4" />
      <circle cx="25.500" cy="18" r="2" fill="#fff8e4" />
    </>
  ),
  'plan:chips': (
    <>
      <path d="M8 24h32l-4 16a4 4 0 0 1-4 3H16a4 4 0 0 1-4-3Z" fill="#ff6f88" />
      <path d="M8 24h32" stroke="#e0486a" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 23c0-6 5-8 8-5 1-6 9-6 10 0 4-3 8 0 7 5Z" fill="#ffd23f" />
      <path d="M17 19c2-1 4 0 5 2M27 17c2 0 3 2 3 4" fill="none" stroke="#e0a800" strokeWidth="1.600" strokeLinecap="round" />
    </>
  ),
  'plan:stange': (
    <>
      <rect x="22" y="4" width="4" height="38" rx="2" fill="#c9d0d8" />
      <rect x="22.800" y="4" width="1.200" height="38" rx=".6" fill="#fff" opacity=".8" />
      <ellipse cx="24" cy="42" rx="11" ry="3" fill="#8a8f96" />
      <path d="M33 14l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200ZM12 22l.9 2.300 2.300.9-2.300.9-.9 2.300-.9-2.300-2.300-.9 2.300-.9Z" fill="#ffd23f" />
    </>
  ),
  'plan:huehner': (
    <>
      <ellipse cx="22" cy="29" rx="13" ry="11" fill="#fff8e4" stroke="#e3c9a0" strokeWidth="1.400" />
      <circle cx="33" cy="17" r="7" fill="#fff8e4" stroke="#e3c9a0" strokeWidth="1.400" />
      <path d="M30 10c1-3 3-3 4-1 1-2 4-1 3 2Z" fill="#e8564a" />
      <path d="M39.500 17l5 1.500-5 2Z" fill="#ff8a3d" />
      <circle cx="35" cy="16" r="1.300" fill="#3a2a22" />
      <path d="M9 27c-4-2-5-6-3-9 3 1 5 4 5 7Z" fill="#fff8e4" stroke="#e3c9a0" strokeWidth="1.400" />
      <path d="M19 40v4M25 40v4" stroke="#ff8a3d" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  'plan:segelboot': (
    <>
      <path d="M6 33h36l-5 8H12Z" fill="#c98b4a" />
      <path d="M24 5v27" stroke="#8a5f3c" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M26 7c8 5 12 13 13 23H26Z" fill="#fff8e4" stroke="#e3c98f" strokeWidth="1.200" />
      <path d="M22 11c-6 5-9 11-10 19h10Z" fill="#ff6f88" />
      <path d="M4 44c4-3 7-3 11 0s7 3 11 0 7-3 11 0 5 2 7 1" fill="none" stroke="#3b8fe3" strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
  'plan:balkon': (
    <>
      <rect x="6" y="26" width="36" height="9" rx="3" fill="#e08a5b" />
      <path d="M6 38h36M10 35v9M24 35v9M38 35v9" stroke="#4a6355" strokeWidth="2.600" strokeLinecap="round" />
      <path d="M13 26v-7M24 26V15M35 26v-8" stroke="#5fb06a" strokeWidth="2.400" strokeLinecap="round" />
      <circle cx="13" cy="16" r="5" fill="#ff4f6d" />
      <circle cx="24" cy="11" r="5.500" fill="#ffd23f" />
      <circle cx="35" cy="15" r="5" fill="#b79cff" />
      <circle cx="13" cy="16" r="1.800" fill="#fff8e4" />
      <circle cx="24" cy="11" r="2" fill="#ff8a3d" />
      <circle cx="35" cy="15" r="1.800" fill="#fff8e4" />
    </>
  ),
  'plan:musikzimmer': (
    <>
      <path d="M18 34V10l20-4v24" fill="none" stroke="#3b8fe3" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 17l20-4" stroke="#3b8fe3" strokeWidth="3.400" strokeLinecap="round" />
      <ellipse cx="13" cy="35" rx="6.500" ry="5" fill="#ff6f88" />
      <ellipse cx="33" cy="31" rx="6.500" ry="5" fill="#ff6f88" />
      <path d="M40 36l.9 2.300 2.300.9-2.300.9-.9 2.300-.9-2.300-2.300-.9 2.300-.9Z" fill="#ffd23f" />
    </>
  ),
  'plan:zuerich': (
    <>
      <path d="M5 24L24 7l19 17" fill="none" stroke="#c9735a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 22v19h28V22L24 10Z" fill="#fff3da" stroke="#e3c98f" strokeWidth="1.400" />
      <path d="M24 37c-7-5-9-8-9-11a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 33 26c0 3-2 6-9 11Z" fill="#ff4f6d" />
    </>
  ),
  'plan:weltreise': (
    <>
      <rect x="8" y="15" width="32" height="26" rx="5" fill="#c98b4a" />
      <path d="M18 15v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4" fill="none" stroke="#8a5f3c" strokeWidth="3" />
      <path d="M8 26h32" stroke="#8a5f3c" strokeWidth="2.400" />
      <rect x="21" y="23" width="6" height="6" rx="1.500" fill="#ffd23f" />
      <circle cx="15" cy="34" r="3.400" fill="#ff4f6d" />
      <rect x="29" y="31" width="7" height="5" rx="1" fill="#69c3ee" transform="rotate(-10 32 33)" />
    </>
  ),
}

/** Medaille: Band und runde Scheibe in Bronze, Silber oder Gold */
const medal = (grade: string) => {
  const c = grade === 'gold' ? '#ffd23f' : grade === 'silber' ? '#c9ced6' : '#c9743f'
  const d = grade === 'gold' ? '#d99a00' : grade === 'silber' ? '#8a94a3' : '#8a4a24'
  return (
    <>
      <path d="M17 4l7 14 7-14" fill="none" stroke="#d9534a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="30" r="13" fill={c} stroke={d} strokeWidth="2" />
      <circle cx="24" cy="30" r="7" fill="none" stroke={d} strokeWidth="1.5" opacity="0.6" />
      <path d="M16 24l3-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
    </>
  )
}

export function Icon({ id, size = 40, dim = false }: { id: string; size?: number; dim?: boolean }) {
  const isFish = id.startsWith('fisch:')
  const isMedal = id.startsWith('medaille:')
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden style={dim && !isFish ? { filter: 'grayscale(1)', opacity: 0.35 } : undefined}>
      {isFish ? fish(id.slice(6), dim) : isMedal ? medal(id.slice(9)) : (DRAW[id] ?? DRAW[id === 'plan:kakao' ? 'kakao' : 'geschenk'])}
    </svg>
  )
}
