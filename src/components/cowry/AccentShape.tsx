import type { GiftAccent } from "@/components/cowry/giftMotions"

/** One small thing coming off a gift: a note, a petal, a curl of steam. Fills its parent. */
export function AccentShape({ kind, color }: { kind: GiftAccent; color: string }) {
  return (
    <svg viewBox="0 0 20 20" className="block size-full overflow-visible" aria-hidden="true">
      {shape(kind, color)}
    </svg>
  )
}

function shape(kind: GiftAccent, color: string) {
  switch (kind) {
    case "heart":
      return <path d="M10 18 C 4 13.5, 1 10.5, 1 6.8 C 1 3.8, 3.3 2, 5.6 2 C 7.6 2, 9.2 3.2, 10 5 C 10.8 3.2, 12.4 2, 14.4 2 C 16.7 2, 19 3.8, 19 6.8 C 19 10.5, 16 13.5, 10 18 Z" fill={color} />
    case "note":
      return (
        <>
          <ellipse cx="6" cy="16" rx="4.2" ry="3.2" fill={color} transform="rotate(-18 6 16)" />
          <path d="M9.4 15.4 L9.4 1.5 C 11 5, 16 5, 15.6 10.5" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )
    case "petal":
      return <path d="M10 1 C 17 5, 18 13, 10 19 C 2 13, 3 5, 10 1 Z" fill={color} />
    case "leaf":
      return (
        <>
          <path d="M2 18 C 1 7, 8 1, 19 1 C 19 12, 13 19, 2 18 Z" fill={color} />
          <path d="M3 17 L13.5 6.5" stroke="#14532d" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )
    case "drop":
      return (
        <>
          <path d="M10 1 C 14 7, 17 9.5, 17 13 A 7 6.5 0 0 1 3 13 C 3 9.5, 6 7, 10 1 Z" fill={color} />
          <ellipse cx="7.4" cy="12.5" rx="1.5" ry="2.4" fill="#ffffff" opacity="0.7" />
        </>
      )
    case "steam":
      return <path d="M10 20 C 4 15, 16 12, 10 7 C 7.5 4.6, 9 2, 10 0" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
    case "ember":
      return <path d="M10 1 C 12 6, 17 8, 15.5 13.5 C 14.5 17.5, 12 19, 10 19 C 8 19, 5.5 17.5, 4.5 13.5 C 4 10, 8 8, 10 1 Z" fill={color} />
    case "confetti":
      return <rect x="5" y="2" width="10" height="16" rx="2" fill={color} />
    case "ray":
      return <path d="M10 0 L12.6 17 A 2.6 2.6 0 0 1 7.4 17 Z" fill={color} />
    default:
      return <path d="M10 0 L12.2 7.8 L20 10 L12.2 12.2 L10 20 L7.8 12.2 L0 10 L7.8 7.8 Z" fill={color} />
  }
}
