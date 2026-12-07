import { useMemo, type CSSProperties, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"
import { CowryIcon } from "@/components/cowry/CowryIcon"
import type { GiftShower } from "@/components/cowry/giftMotions"

/** How long the rain runs before it should be removed. Longest drop is duration + delay. */
export const RAIN_MS = 3400
const RAIN_DROPS = 28

interface IconRainProps {
  /** Changes on every shower, so each one gets fresh positions. */
  seed: number
  drops?: number
  /** Draws one falling item at the given pixel size. */
  renderDrop: (size: number) => ReactNode
  /** Smallest and largest drop, in pixels. */
  sizeRange?: [number, number]
  /** How the drops cross the screen (giftMotions.ts). Falling, unless the gift says otherwise. */
  shower?: GiftShower
}

/** Shortest drop and the spread above it, in seconds: a petal takes its time, a pop does not. */
const DURATIONS: Record<GiftShower, [number, number]> = {
  fall: [1.6, 1.2],
  flutter: [2.2, 0.6],
  rise: [1.9, 0.8],
  pop: [1.3, 0.7],
  bounce: [1.9, 0.7],
  cross: [1.8, 0.9],
}

/**
 * Anything showering across the whole screen — Cowry shells, or a gift's own icon.
 *
 * Portalled to the body so a dialog's rounded, clipped box does not cut the rain off at
 * its edges. Pointer-events are off: it is weather, not something to click.
 */
export function IconRain({ seed, drops: count = RAIN_DROPS, renderDrop, sizeRange = [18, 44], shower = "fall" }: IconRainProps) {
  const [minSize, maxSize] = sizeRange
  const drops = useMemo(() => {
    const [shortest, spread] = DURATIONS[shower]
    return Array.from({ length: count }, (_, i) => ({
      id: `${seed}-${i}`,
      left: Math.random() * 100,
      top: 6 + Math.random() * 78,
      floor: 80 + Math.random() * 9,
      size: Math.round(minSize + Math.random() * (maxSize - minSize)),
      // Pops go on going off through the moment; the rest arrive as one shower.
      delay: Math.random() * (shower === "pop" ? 1.7 : shower === "fall" ? 1.1 : 0.9),
      duration: shortest + Math.random() * spread,
      drift: (Math.random() - 0.5) * 18,
      sway: (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 5),
      spinFrom: Math.random() * 360,
      spin: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
    }))
  }, [seed, count, minSize, maxSize, shower])

  return createPortal(
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-60" aria-hidden="true">
      {drops.map((drop) => (
        <span
          key={drop.id}
          className={cn(shower === "fall" ? "cowry-rain-drop" : `gift-shower-${shower}`, "drop-shadow-[0_6px_8px_rgba(0,0,0,0.25)]")}
          style={
            {
              // Crossing drops all start off the left edge, spread down the screen instead.
              left: shower === "cross" ? undefined : `${drop.left}%`,
              "--shower-top": `${drop.top}%`,
              "--shower-floor": `${drop.floor}vh`,
              "--shower-sway": `${drop.sway}vw`,
              "--cowry-rain-dur": `${drop.duration}s`,
              "--cowry-rain-delay": `${drop.delay}s`,
              "--cowry-rain-dx": `${drop.drift}vw`,
              "--cowry-rain-r0": `${drop.spinFrom}deg`,
              "--cowry-rain-r1": `${drop.spinFrom + drop.spin}deg`,
            } as CSSProperties
          }
        >
          {renderDrop(drop.size)}
        </span>
      ))}
    </div>,
    document.body,
  )
}

/** Cowry shells falling across the whole screen. */
export function CowryRain({ seed, drops }: { seed: number; drops?: number }) {
  return <IconRain seed={seed} drops={drops} renderDrop={(size) => <CowryIcon size={size} />} />
}
