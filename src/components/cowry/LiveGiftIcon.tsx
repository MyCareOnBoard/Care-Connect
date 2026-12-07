import type { CSSProperties } from "react"
import { GiftIcon, GroundShadow } from "@/components/cowry/GiftIcon"
import { AccentShape } from "@/components/cowry/AccentShape"
import { ACCENT_COLORS } from "@/components/cowry/accentColors"
import { giftMoveFor, type GiftAccent } from "@/components/cowry/giftMotions"
import { resolveGiftIcon, type GiftLike } from "@/components/cowry/giftIcons"
import { cn } from "@/lib/utils"

/**
 * A gift's icon, moving the way the thing itself does (giftMotions.ts says which way).
 *
 *   live — moving for as long as it is shown: the chosen gift, a gift just sent or received.
 *   tile — one of many: plays once as it appears, then again under the pointer or keyboard
 *          (inside a `cowry-hover` parent). A whole grid in constant motion is unreadable.
 *
 * The Special, Premium and Legendary pieces keep what they had: a soft float when live, the
 * wobble as a tile. Everything holds still under reduced motion (styles/gift-motions.css).
 */
export function LiveGiftIcon({
  gift,
  set,
  size = 20,
  play = "live",
  accents = false,
  special = false,
  index = 0,
  className,
}: {
  gift: GiftLike | null | undefined
  /** Its category, when known: one filed under Special or Premium is left as it was. */
  set?: string | null
  size?: number
  play?: "live" | "tile"
  /** Notes, steam, petals coming off it. Needs about half the icon's size of room around it. */
  accents?: boolean
  /** Treat it as one of the top tier whatever it is called. */
  special?: boolean
  /** Its place among the tiles, so they play one after another. */
  index?: number
  className?: string
}) {
  const move = special ? null : giftMoveFor(gift, set)
  const box = "relative inline-flex shrink-0 items-center justify-center"

  if (!move) {
    return (
      <span className={cn(box, play === "live" ? "animate-float-soft" : "cowry-wobble", className)}>
        <GiftIcon gift={gift} size={size} />
      </span>
    )
  }

  const motion = `gift-motion-${move.motion}`
  // The shadow stays where it is while the icon hops and swings above it. The shells are drawn
  // with a shadow of their own.
  const resolved = resolveGiftIcon(gift)
  const ownShadow = resolved.kind === "rule" && (resolved.rule.icon === "cowry" || resolved.rule.icon === "cowry-throne")
  const ground = ownShadow ? null : <GroundShadow size={size} />

  if (play === "tile") {
    // Two elements, as one element runs one animation: the first play, and the hover.
    return (
      <span className={cn(box, className)}>
        {ground}
        <span
          className={cn(box, motion, "gift-play-once")}
          style={{ "--gift-delay": `${0.25 + Math.min(index, 11) * 0.09}s` } as CSSProperties}
        >
          <span className={cn(box, motion, "gift-play-hover")}>
            <GiftIcon gift={gift} size={size} lifted />
          </span>
        </span>
      </span>
    )
  }

  return (
    <span className={cn(box, className)}>
      {ground}
      <span className={cn(box, motion, "gift-play-live")}>
        <GiftIcon gift={gift} size={size} lifted />
      </span>
      {accents && <Accents kind={move.accent} size={size} />}
    </span>
  )
}

/** Which way each accent leaves the icon. */
const PATHS: Record<GiftAccent, "rise" | "fall" | "burst"> = {
  spark: "burst",
  ray: "burst",
  confetti: "burst",
  heart: "rise",
  note: "rise",
  steam: "rise",
  ember: "rise",
  petal: "fall",
  leaf: "fall",
  drop: "fall",
}

/** Where each sits across the icon (%), how big (of the icon), and when in the cycle. */
const SPOTS = [
  { x: 24, scale: 0.2, at: 0 },
  { x: 76, scale: 0.24, at: 0.45 },
  { x: 48, scale: 0.17, at: 0.9 },
  { x: 10, scale: 0.15, at: 1.35 },
  { x: 90, scale: 0.18, at: 1.8 },
]

/** Placed by hand rather than at random, so the icon looks the same on every render. */
function Accents({ kind, size }: { kind: GiftAccent; size: number }) {
  const path = PATHS[kind]
  const colors = ACCENT_COLORS[kind]
  const tumbles = kind === "petal" || kind === "leaf" || kind === "confetti"
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden="true">
      {SPOTS.map((spot, i) => {
        const px = Math.max(5, size * spot.scale)
        // Bursts leave the middle in five directions; the rest drift a little as they go.
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / SPOTS.length
        const dx = path === "burst" ? Math.cos(angle) * size * 0.72 : (i % 2 ? 1 : -1) * size * 0.14
        const dy = path === "burst" ? Math.sin(angle) * size * 0.62 : (path === "rise" ? -1 : 1) * size * 0.55
        return (
          <span
            key={i}
            className={`gift-accent gift-accent-${path}`}
            style={
              {
                left: path === "burst" ? "50%" : `${spot.x}%`,
                top: path === "burst" ? "50%" : path === "rise" ? "22%" : "48%",
                width: px,
                height: px,
                "--accent-dx": `${dx}px`,
                "--accent-dy": `${dy}px`,
                // A ray points the way it flies.
                "--accent-turn": kind === "ray" ? `${(angle * 180) / Math.PI + 90}deg` : "0deg",
                "--accent-spin": tumbles ? `${i % 2 ? 160 : -160}deg` : "0deg",
                // Claps and sparks go off together; the others come one by one.
                animationDelay: `${path === "burst" ? (i % 2) * 0.12 : spot.at}s`,
              } as CSSProperties
            }
          >
            <AccentShape kind={kind} color={colors[i % colors.length]} />
          </span>
        )
      })}
    </span>
  )
}
