import { useEffect, useId, useRef, useState } from "react"
import arm from "@/assets/imgs/treasures/story-fire-arm.webp"
import ground from "@/assets/imgs/treasures/story-fire-ground.webp"
import hearth from "@/assets/imgs/treasures/story-fire-hearth.webp"
import people from "@/assets/imgs/treasures/story-fire-people.webp"
import { Particles } from "@/components/cowry/moments/scene/SceneParts"
import { lightFire } from "@/components/cowry/moments/scene/fireShader"
import { flySparks } from "@/components/cowry/moments/scene/fireSparks"
import { moving, scatter, useStill } from "@/components/cowry/moments/scene/sceneKit"

/**
 * The Story Fire's scene: a wood fire at night, an elder telling the story, the others
 * gathered round to listen.
 *
 * The people, the hearth and the ground are pictures (assets/imgs/treasures), already lit by
 * a lamp where the fire burns: warm on the side facing it, dark on the other. They are drawn
 * in the SVGs in its `source` folder; lighting them here, live, froze the opening on slower
 * laptops. To change one, edit its SVG and export it again at the size it is now.
 *
 * Each lit picture lies over a dim copy of itself and flickers, so the firelight moves.
 *
 * Drawn on a stage 1000 × 620 with the fire at its middle (500, 505). The stage is sized
 * from the screen, and on a phone the outermost listeners are simply out of frame.
 */

const STAGE = { width: "min(165vw, 128vh)", aspectRatio: "1000 / 620" }

/* ── The night ───────────────────────────────────────────────────────────── */

/** Fine stars, the few bright ones twinkling, and the Milky Way across them. */
function NightSky() {
  const still = useStill()
  const stars = scatter(150, 41, (r) => ({ x: r() * 100, y: r() * 68, size: 0.7 + r() ** 5 * 2.4, light: 0.25 + r() * 0.65, speed: 2.4 + r() * 2.6, color: r() > 0.2 ? "#e8eeff" : "#ffe9cf" }))
  const bright = stars.filter((star) => star.size > 1.6)
  return (
    <>
      <div
        className="animate-fadeIn absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 24% at 62% 20%, rgba(140,150,205,0.13), transparent), radial-gradient(ellipse 60% 20% at 34% 36%, rgba(130,120,180,0.1), transparent), linear-gradient(180deg,#03050e 0%,#070c1d 38%,#101629 62%,#1d1a24 78%)",
        }}
      >
        <svg className="absolute inset-0 size-full" aria-hidden="true">
          {stars.map((star, i) => star.size <= 1.6 && <circle key={i} cx={`${star.x}%`} cy={`${star.y}%`} r={star.size / 2} fill={star.color} opacity={star.light} />)}
        </svg>
      </div>
      {bright.map((star) => (
        <span
          key={star.x}
          className={`absolute rounded-full ${moving(still, "scene-twinkle")}`}
          style={{ left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size, background: star.color, animationDuration: `${star.speed}s` }}
        />
      ))}
    </>
  )
}

/** Trees and a homestead against the sky. */
function FarLand() {
  return (
    <svg viewBox="0 0 2000 300" className="absolute bottom-[45%] left-1/2 w-[200%] max-w-none -translate-x-1/2" aria-hidden="true">
      <g fill="#0a0d16">
        <path d="M0 262 C 200 246, 420 258, 640 250 C 900 240, 1180 256, 1400 248 C 1640 240, 1840 254, 2000 246 L2000 300 L0 300 Z" />
        {/* A baobab. */}
        <path d="M612 262 C 622 228, 620 196, 612 168 C 596 160, 574 156, 552 158 C 570 150, 590 148, 606 152 C 598 136, 582 124, 562 118 C 584 116, 604 126, 616 142 C 616 122, 610 104, 598 90 C 616 98, 628 118, 632 138 C 638 116, 650 98, 668 88 C 658 106, 652 124, 652 142 C 664 126, 684 116, 706 118 C 686 126, 670 138, 662 154 C 680 148, 702 150, 720 160 C 698 158, 676 162, 660 172 C 654 198, 654 230, 666 262 Z" />
        {[[552, 154, 30, 11], [566, 114, 34, 13], [600, 88, 30, 12], [640, 78, 32, 12], [672, 88, 30, 12], [704, 114, 34, 13], [720, 156, 30, 11], [634, 104, 44, 14]].map(([cx, cy, rx, ry]) => (
          <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
        ))}
        {/* Two thatched houses. */}
        <path d="M1262 254 L1262 214 L1342 214 L1342 254 Z M1246 218 C 1272 200, 1290 182, 1302 164 C 1314 182, 1332 200, 1358 218 Z" />
        <path d="M1372 254 L1372 224 L1432 224 L1432 254 Z M1360 227 C 1380 212, 1394 200, 1402 186 C 1410 200, 1424 212, 1444 227 Z" />
        {/* Acacias, flat-topped. */}
        <path d="M1582 254 C 1588 224, 1590 200, 1578 176 L1584 174 C 1592 186, 1594 196, 1595 206 C 1600 192, 1608 182, 1622 172 L1626 176 C 1608 194, 1602 222, 1604 254 Z" />
        <path d="M1506 176 C 1530 154, 1576 146, 1612 150 C 1650 152, 1684 164, 1696 178 C 1660 172, 1640 180, 1600 178 C 1566 180, 1540 172, 1506 176 Z" />
        <path d="M318 258 C 322 236, 322 218, 314 202 L319 200 C 326 210, 328 220, 328 226 C 332 214, 340 206, 350 200 L353 204 C 340 216, 334 236, 336 258 Z" />
        <path d="M262 204 C 282 186, 316 180, 344 183 C 372 185, 396 194, 406 206 C 378 200, 362 207, 332 205 C 306 207, 286 201, 262 204 Z" />
      </g>
      <path d="M1296 254 L1296 230 C 1296 224, 1308 224, 1308 230 L1308 254 Z" fill="#b45309" opacity="0.55" />
    </svg>
  )
}

/* ── Firelight ───────────────────────────────────────────────────────────── */

/** Where a picture lies on the stage: left, top, width and height. */
type Box = readonly [number, number, number, number]

/** Everyone, with the coals, the logs and the stones behind the fire. */
const PEOPLE: Box = [0, 230, 1000, 340]
const ARM: Box = [190, 310, 160, 120]
/** The logs and stones in front of it. */
const HEARTH: Box = [310, 470, 380, 100]
const GROUND: Box = [-200, 335, 1400, 420]

const place = ([x, y, width, height]: Box) => ({ left: `${x / 10}%`, top: `${y / 6.2}%`, width: `${width / 10}%`, height: `${height / 6.2}%` })

/** Something in the firelight: dim under the night sky, and lit, flickering, over it. */
function Firelit({ src, box }: { src: string; box: Box }) {
  const still = useStill()
  const picture = "absolute inset-0 size-full max-w-none"
  return (
    <div className="absolute" style={place(box)}>
      <img src={src} alt="" className={picture} style={{ filter: "brightness(0.13)" }} />
      <div className={`absolute inset-0 ${moving(still, "fire-catch")}`}>
        <img src={src} alt="" className={`${picture} ${moving(still, "fire-light")}`} />
      </div>
    </div>
  )
}

/* ── The fire ────────────────────────────────────────────────────────────── */

const DRAWN_FLAMES = [
  "M200 456 C 120 440, 120 340, 172 270 C 196 230, 178 170, 214 90 C 218 180, 264 220, 270 300 C 284 380, 264 446, 200 456 Z",
  "M140 456 C 84 440, 88 370, 120 330 C 136 304, 126 270, 146 232 C 152 290, 184 320, 186 370 C 190 420, 172 452, 140 456 Z",
  "M262 456 C 214 446, 214 380, 244 346 C 262 322, 254 290, 276 256 C 280 306, 312 330, 314 380 C 316 426, 298 454, 262 456 Z",
]

/** Drawn flames, for a browser without WebGL. */
function DrawnFlames({ id }: { id: string }) {
  const still = useStill()
  return (
    <svg viewBox="0 0 400 480" className="absolute inset-0 size-full overflow-visible blur-[2px]" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-drawn`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ffe9a8" />
          <stop offset="35%" stopColor="#fb923c" />
          <stop offset="75%" stopColor="#dc2626" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
        </linearGradient>
      </defs>
      {DRAWN_FLAMES.map((d, i) => (
        <path key={d} d={d} fill={`url(#${id}-drawn)`} className={moving(still, "fire-drawn")} style={{ animationDelay: `${i * -0.37}s`, animationDuration: `${0.9 + i * 0.23}s` }} opacity="0.85" />
      ))}
    </svg>
  )
}

function Fire({ id }: { id: string }) {
  const still = useStill()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    if (!canvas.current) return
    return lightFire(canvas.current, still, () => setDrawn(true))
  }, [still])

  // The canvas is a fixed size, stretched to fit: fire is soft, and this keeps it quick on a phone.
  return (
    <div className="absolute" style={{ left: "31%", width: "38%", bottom: "15.6%", aspectRatio: "400 / 480" }}>
      {drawn ? <DrawnFlames id={id} /> : <canvas ref={canvas} width={480} height={576} className="absolute inset-0 size-full" aria-hidden="true" />}
    </div>
  )
}

/* ── The scene ───────────────────────────────────────────────────────────── */

/** Sparks over the whole screen, on one canvas, adding their light to what is behind them. */
function Sparks() {
  const still = useStill()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current && !still) return flySparks(canvas.current)
  }, [still])
  return <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full mix-blend-screen" aria-hidden="true" />
}

export function StoryFireScene() {
  const still = useStill()
  const id = useId().replace(/:/g, "")

  return (
    <>
      <NightSky />
      <div className="absolute bottom-[7vh] left-1/2 -translate-x-1/2" style={STAGE}>
        <FarLand />

        {/* The ground, running on to the edges of the screen, and the light lying on it. */}
        <div className="absolute left-1/2 top-[54%] h-[70vh] w-screen -translate-x-1/2" style={{ background: "linear-gradient(180deg,#0b0a0d 0%,#0d0908 22%,#080504 100%)" }} />
        <div className={`absolute inset-0 ${moving(still, "fire-catch")}`}>
          <div
            className={`absolute left-[-35%] top-[55%] h-[62%] w-[170%] ${moving(still, "fire-light")}`}
            style={{ background: "radial-gradient(ellipse 50% 50% at 50% 44%, rgba(226,112,38,0.72) 0%, rgba(158,66,20,0.5) 24%, rgba(84,34,12,0.32) 50%, transparent 100%)" }}
          />
          <div
            className={`absolute left-[-10%] top-[-30%] h-[150%] w-[120%] ${moving(still, "fire-light")}`}
            style={{ background: "radial-gradient(circle at 50% 62%, rgba(255,128,44,0.26) 0%, rgba(214,84,24,0.1) 34%, transparent 62%)" }}
          />
        </div>
        {/* The unevenness of it, and the shadows people throw. */}
        <img src={ground} alt="" className="absolute max-w-none" style={place(GROUND)} />

        {/* The elder's arm is apart from the rest, so the hand can shape the story. */}
        <Firelit src={people} box={PEOPLE} />
        <div className={`absolute inset-0 ${moving(still, "fire-tell")}`} style={{ transformOrigin: "23% 56%" }}>
          <Firelit src={arm} box={ARM} />
        </div>

        <Fire id={id} />
        <Firelit src={hearth} box={HEARTH} />
      </div>

      {/* Darker toward the corners, as the eye sees it beside a fire. */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 62%, transparent 45%, rgba(2,3,8,0.6) 100%)" }} />

      {/* Smoke, then sparks: a few all the time, and a shower of them when a log settles. */}
      <Particles
        way="up"
        count={7}
        seed={51}
        from={{ x: 50, y: 50, spread: 3 }}
        distance={[34, 60]}
        size={[80, 140]}
        duration={[3, 4.4]}
        delay={[0.4, 2.6]}
        wander={9}
        opacity={0.6}
        render={() => <span className="fire-smoke block size-full rounded-full" />}
      />
      <Sparks />
    </>
  )
}
