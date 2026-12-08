import { between, scatter } from "@/components/cowry/moments/scene/sceneKit"

/**
 * The sparks that leave The Story Fire (StoryFire.tsx): thrown up white-hot, slowing and
 * curling on the hot air, cooling to red as they go out. All on one canvas, since eighty
 * moving elements made the scene stutter.
 *
 * Each spark's whole flight is worked out from its age, so nothing is kept between frames.
 */

interface Spark {
  /** Seconds after the scene opens, and how long it lasts. */
  born: number
  life: number
  /** Where it leaves the fire, how far it drifts and curls, in parts of the fire's width. */
  from: number
  drift: number
  curl: number
  turns: number
  phase: number
  /** How high it gets, in parts of the screen. */
  rise: number
  size: number
}

const throwSparks = (count: number, seed: number, born: readonly [number, number], drift: number, rise: readonly [number, number]): Spark[] =>
  scatter(count, seed, (r) => ({
    born: between(r, born),
    life: between(r, [1.1, 2.8]),
    from: (r() - 0.5) * 0.7,
    drift: (r() - 0.42) * 2 * drift,
    curl: between(r, [0.04, 0.2]),
    turns: between(r, [4, 11]),
    phase: r() * Math.PI * 2,
    rise: between(r, rise),
    size: between(r, [0.7, 1.9]),
  }))

const SPARKS = [
  ...throwSparks(54, 63, [0.2, 4.4], 0.8, [0.22, 0.62]),
  // A log settles and throws up a shower of them.
  ...throwSparks(44, 29, [2.1, 2.4], 1.3, [0.16, 0.5]),
]

/** A glowing dot, drawn once and stamped for every spark. */
function dot(core: string, glow: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext("2d")
  if (ctx) {
    const light = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    light.addColorStop(0, core)
    light.addColorStop(0.18, core)
    light.addColorStop(0.3, glow)
    light.addColorStop(1, "rgba(120, 30, 0, 0)")
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 32, 32)
  }
  return canvas
}

/** Send the sparks up from the fire, two thirds of the way down the canvas. Returns how to stop. */
export function flySparks(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return () => {}
  const width = (canvas.width = canvas.clientWidth)
  const height = (canvas.height = canvas.clientHeight)
  const fire = Math.min(width * 0.4, height * 0.3)
  const hot = dot("#fff1c9", "rgba(255, 160, 60, 0.45)")
  const cool = dot("#f2661a", "rgba(220, 70, 10, 0.35)")
  ctx.globalCompositeOperation = "lighter"

  let frame = 0
  let start: number | null = null
  const tick = (now: number) => {
    start ??= now
    const seconds = (now - start) / 1000
    ctx.clearRect(0, 0, width, height)
    for (const spark of SPARKS) {
      const age = (seconds - spark.born) / spark.life
      if (age <= 0 || age >= 1) continue
      const climbed = 1 - (1 - age) ** 1.8
      const x = width / 2 + fire * (spark.from * (1 - age * 0.4) + spark.drift * age * age + spark.curl * age * Math.sin(spark.phase + age * spark.turns))
      const y = height * (0.7 - spark.rise * climbed)
      const size = spark.size * (1 - age * 0.45) * 7
      // It gutters as it burns out.
      const light = Math.min(1, age * 12) * (1 - age ** 3) * (0.75 + 0.25 * Math.sin(spark.phase + seconds * 23))
      ctx.globalAlpha = light * (1 - age)
      ctx.drawImage(hot, x - size / 2, y - size / 2, size, size)
      ctx.globalAlpha = light * Math.min(1, age * 1.6)
      ctx.drawImage(cool, x - size / 2, y - size / 2, size, size)
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
