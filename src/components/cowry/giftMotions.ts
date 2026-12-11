import { matchGiftByName, resolveGiftIcon, type GiftLike } from "@/components/cowry/giftIcons"
import { hasFilmOfItsOwn } from "@/components/cowry/giftVideos"

/**
 * How each gift's icon moves, and how it showers down when it arrives.
 *
 * THIS IS THE FILE TO EDIT to change either. One line per icon rule (giftIcons.ts):
 *
 *   motion  what the icon does when it is alive — a drum thumps, a lantern swings, a flame
 *           flickers. Drawn in styles/gift-motions.css, each with a rest between plays.
 *   accent  what comes off it, at the sizes that have room: notes, steam, petals, embers.
 *   shower  how it crosses the screen on arrival, in place of everything falling alike.
 *
 * The Special, Premium and Legendary pieces are left out on purpose: they have films, gold
 * scenes and the moving shine, and keep the quiet float they had.
 */

export type GiftMotion =
  | "clap" // two quick squeezes together
  | "nod" // a tip forward and back
  | "shake" // up and down, as hands are shaken
  | "thump" // struck from above, squashing onto the ground
  | "beat" // a heart's double beat
  | "bloom" // opens out, and settles
  | "swing" // hung from its top
  | "sway" // rooted at its foot
  | "rock" // tips side to side on its base
  | "flicker" // a flame
  | "glow" // swells and brightens
  | "bob" // afloat
  | "gust" // blown sideways, and back
  | "soar" // climbs, banks, glides down
  | "rise" // comes up over the horizon
  | "hop" // squash, jump, land
  | "toss" // thrown up, turning, and caught
  | "cheer" // raised and waved
  | "turn" // turns once on its axis, like a coin
  | "shimmer" // tilts to catch the light
  | "simmer" // rattles gently on the heat
  | "zap" // a jolt
  | "rumble" // a low, heavy shake

export type GiftAccent = "spark" | "ray" | "heart" | "note" | "petal" | "leaf" | "drop" | "steam" | "ember" | "confetti"

export type GiftShower =
  | "fall" // straight down, tumbling
  | "flutter" // down slowly, side to side
  | "rise" // up from the bottom
  | "pop" // popping up all over
  | "bounce" // dropped, and bouncing
  | "cross" // across, left to right

export interface GiftMove {
  motion: GiftMotion
  accent: GiftAccent
  shower: GiftShower
}

type Line = [GiftMotion, GiftAccent, GiftShower]

const MOVES: Record<string, Line> = {
  /* Wellness & Emotion */
  "new-dawn": ["rise", "spark", "rise"],
  "strong-root": ["sway", "leaf", "flutter"],
  "calm-water": ["bob", "drop", "fall"],
  "open-hand": ["bloom", "heart", "rise"],
  "family-basket": ["rock", "heart", "bounce"],
  "light-within": ["glow", "spark", "rise"],
  "safe-harbour": ["glow", "spark", "pop"],
  /* Heritage */
  "talking-drum": ["thump", "note", "bounce"],
  calabash: ["rock", "drop", "bounce"],
  "heritage-basket": ["rock", "spark", "bounce"],
  "village-lantern": ["swing", "ember", "rise"],
  "story-fire": ["flicker", "ember", "rise"],
  "ancestral-pattern": ["shimmer", "spark", "flutter"],
  "golden-stool": ["shimmer", "spark", "fall"],
  /* Food & Table */
  "shared-bowl": ["simmer", "steam", "bounce"],
  "jollof-table": ["simmer", "steam", "bounce"],
  "morning-akara": ["simmer", "steam", "bounce"],
  "family-pot": ["simmer", "steam", "bounce"],
  "harvest-basket": ["rock", "leaf", "bounce"],
  "spice-trail": ["gust", "spark", "flutter"],
  "tea-circle": ["simmer", "steam", "rise"],
  /* Achievement */
  "barefoot-victory": ["hop", "confetti", "pop"],
  "first-flight": ["soar", "spark", "cross"],
  breakthrough: ["zap", "spark", "pop"],
  "golden-mile": ["glow", "confetti", "pop"],
  "open-door": ["glow", "spark", "pop"],
  legacy: ["glow", "spark", "fall"],
  /* Nature */
  baobab: ["sway", "leaf", "flutter"],
  "golden-sunset": ["rise", "spark", "rise"],
  "first-rain": ["bob", "drop", "fall"],
  "rising-moon": ["rise", "spark", "rise"],
  "golden-savannah": ["sway", "leaf", "flutter"],
  "ocean-breeze": ["gust", "drop", "cross"],
  /* Music & Expression */
  rhythm: ["thump", "note", "pop"],
  "dancing-shadow": ["hop", "note", "pop"],
  voice: ["beat", "note", "rise"],
  "painters-sun": ["glow", "confetti", "pop"],
  storyteller: ["nod", "spark", "flutter"],
  /* Human Connection */
  "thank-you": ["bloom", "heart", "rise"],
  "friendship-thread": ["rock", "heart", "flutter"],
  "warm-embrace": ["bloom", "heart", "rise"],
  "helping-hand": ["shake", "heart", "pop"],
  welcome: ["beat", "heart", "pop"],
  /* Celebrations */
  anniversary: ["bloom", "heart", "rise"],
  birthday: ["cheer", "confetti", "pop"],
  "new-baby": ["rock", "heart", "flutter"],
  "new-home": ["hop", "confetti", "bounce"],
  "new-job": ["cheer", "confetti", "pop"],
  graduation: ["toss", "confetti", "rise"],
  wedding: ["shimmer", "heart", "flutter"],
  /* Treasures with no scene of their own. The filmed ones are Specials and keep their float;
     their lines are for a gift that only borrows the picture. */
  mbira: ["thump", "note", "bounce"],
  "oldowan-chopper": ["rumble", "spark", "fall"],
  "healing-horizon": ["rise", "spark", "rise"],
  "breath-of-morning": ["gust", "petal", "flutter"],
  "nubian-jewellery": ["shimmer", "spark", "fall"],
  "mossi-horseman": ["hop", "spark", "cross"],
  "swahili-incense-burner": ["swing", "steam", "rise"],
  "kissi-figure": ["shimmer", "spark", "fall"],
  "fontomfrom-drum": ["thump", "note", "bounce"],
  "assegai-spear": ["shimmer", "spark", "cross"],
  "timbuktu-manuscripts": ["gust", "spark", "flutter"],
  masquerade: ["hop", "confetti", "pop"],
  "baobab-tree": ["sway", "leaf", "flutter"],
  "masai-shield": ["shimmer", "spark", "cross"],
  "dzimba-stone-house": ["rumble", "spark", "fall"],
  "queen-edea-mask": ["shimmer", "spark", "fall"],
  "nok-terracotta": ["shimmer", "spark", "fall"],

  /* Everyday */
  clap: ["clap", "ray", "pop"],
  "thumbs-up": ["nod", "spark", "pop"],
  smile: ["hop", "heart", "pop"],
  "kola-nut": ["rock", "spark", "bounce"],
  sunrise: ["rise", "spark", "rise"],
  handshake: ["shake", "heart", "pop"],
  /* Warm */
  bouquet: ["sway", "petal", "flutter"],
  jollof: ["simmer", "steam", "bounce"],
  "aso-oke": ["gust", "spark", "flutter"],
  gele: ["nod", "spark", "flutter"],
  "palm-tree": ["sway", "leaf", "flutter"],
  lantern: ["swing", "ember", "rise"],
  "drum-beat": ["thump", "note", "bounce"],
  hibiscus: ["bloom", "petal", "flutter"],
  /* Bold */
  fireworks: ["glow", "confetti", "pop"],
  "bronze-head": ["shimmer", "spark", "fall"],
  harmattan: ["gust", "leaf", "cross"],
  "market-day": ["rock", "confetti", "bounce"],
  "golden-staff": ["cheer", "spark", "fall"],
  "victory-dance": ["hop", "confetti", "pop"],
  /* Rare */
  "zuma-rock": ["rumble", "leaf", "bounce"],
  "river-niger": ["bob", "drop", "cross"],
  "coral-beads": ["swing", "spark", "fall"],
  "benin-bronze": ["shimmer", "spark", "fall"],
  // Perched on its branch, so it nods rather than flies.
  hornbill: ["nod", "leaf", "flutter"],
  "silver-cowry": ["turn", "spark", "fall"],
  "diamond-cowry": ["turn", "spark", "fall"],
  "sapphire-tide": ["bob", "drop", "fall"],
  "emerald-grove": ["sway", "leaf", "flutter"],
  /* Once Legendary, now ordinary gifts */
  "ancestral-mark": ["shimmer", "ember", "fall"],
  "phoenix-rise": ["soar", "ember", "rise"],
  "ocean-pearl": ["shimmer", "drop", "rise"],
  "cowry-throne": ["cheer", "spark", "fall"],

  /* The general word rules */
  cowry: ["turn", "spark", "fall"],
  drop: ["bob", "drop", "fall"],
  flower: ["sway", "petal", "flutter"],
  heart: ["beat", "heart", "rise"],
  star: ["turn", "spark", "fall"],
  sun: ["glow", "spark", "rise"],
  moon: ["rise", "spark", "rise"],
  sparkle: ["glow", "spark", "pop"],
  coffee: ["simmer", "steam", "rise"],
  cake: ["cheer", "confetti", "pop"],
  "ice-cream": ["rock", "spark", "pop"],
  candy: ["rock", "confetti", "bounce"],
  apple: ["hop", "leaf", "bounce"],
  leaf: ["sway", "leaf", "flutter"],
  fire: ["flicker", "ember", "rise"],
  bolt: ["zap", "spark", "fall"],
  rocket: ["soar", "ember", "rise"],
  trophy: ["cheer", "confetti", "pop"],
  medal: ["swing", "spark", "fall"],
  crown: ["shimmer", "spark", "fall"],
  gem: ["shimmer", "spark", "fall"],
  gold: ["turn", "spark", "bounce"],
  party: ["cheer", "confetti", "pop"],
  rainbow: ["glow", "drop", "rise"],
  music: ["hop", "note", "rise"],
  stethoscope: ["swing", "heart", "fall"],
  pulse: ["beat", "heart", "rise"],
  pill: ["rock", "spark", "bounce"],
  thanks: ["bloom", "heart", "rise"],
  bird: ["soar", "leaf", "cross"],
  feather: ["gust", "spark", "flutter"],
  "big-cat": ["hop", "spark", "pop"],
  rabbit: ["hop", "leaf", "bounce"],
  turtle: ["rock", "drop", "cross"],
  fish: ["bob", "drop", "cross"],
  egg: ["rock", "spark", "bounce"],
  shell: ["turn", "drop", "fall"],
  palm: ["sway", "leaf", "flutter"],
  clover: ["turn", "leaf", "flutter"],
  mountain: ["rumble", "spark", "bounce"],
  snow: ["turn", "spark", "flutter"],
  umbrella: ["sway", "drop", "fall"],
  "cake-slice": ["hop", "confetti", "pop"],
  cookie: ["rock", "spark", "bounce"],
  pizza: ["simmer", "steam", "bounce"],
  popcorn: ["hop", "confetti", "bounce"],
  cherry: ["swing", "petal", "bounce"],
  grape: ["swing", "leaf", "bounce"],
  citrus: ["hop", "drop", "bounce"],
  drum: ["thump", "note", "bounce"],
  guitar: ["rock", "note", "pop"],
  mic: ["beat", "note", "pop"],
  ribbon: ["gust", "confetti", "flutter"],
  award: ["cheer", "confetti", "pop"],
  castle: ["glow", "spark", "rise"],
  car: ["rumble", "spark", "cross"],
  plane: ["soar", "spark", "cross"],
  boat: ["bob", "drop", "cross"],
  anchor: ["swing", "drop", "fall"],
  globe: ["turn", "spark", "fall"],
  key: ["swing", "spark", "fall"],
  // The plain treasure box, for a name nothing matches: it rattles, with something inside.
  gift: ["rumble", "spark", "bounce"],
}

/** An emoji the backend chose: anything at all, so a motion that suits anything. */
const EMOJI_MOVE: Line = ["hop", "spark", "pop"]

/** Whether a gift is one of the Special, Premium or Legendary pieces, by name or category. */
export function isSpecialGift(gift: GiftLike | null | undefined, set?: string | null): boolean {
  if (/(^|[^a-z])(special|premium|legendary)([^a-z]|$)/i.test(set ?? "")) return true
  return Boolean(matchGiftByName(gift)?.legendary) || hasFilmOfItsOwn(gift)
}

/**
 * How a gift moves, or null for the pieces left as they were. By the picture it wears, not
 * its name: a gift given the lantern's icon should swing like the lantern it shows.
 */
export function giftMoveFor(gift: GiftLike | null | undefined, set?: string | null): GiftMove | null {
  if (isSpecialGift(gift, set)) return null
  const resolved = resolveGiftIcon(gift)
  if (resolved.kind === "rule" && resolved.rule.legendary) return null
  const [motion, accent, shower] = resolved.kind === "emoji" ? EMOJI_MOVE : (MOVES[resolved.rule.key] ?? MOVES.gift)
  return { motion, accent, shower }
}

/** Whether an icon rule has a line above. A rule added without one moves like the box. */
export function hasMove(ruleKey: string): boolean {
  return ruleKey in MOVES
}
