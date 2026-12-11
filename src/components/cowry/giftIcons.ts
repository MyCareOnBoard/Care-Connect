import {
  Anchor,
  Apple,
  Award,
  Bird,
  Cake,
  CakeSlice,
  Candy,
  Car,
  Castle,
  Cherry,
  Citrus,
  Clover,
  Coffee,
  Coins,
  Cookie,
  Crown,
  Droplet,
  Drum,
  Egg,
  Feather,
  Fish,
  Flame,
  Flower2,
  Gem,
  Globe,
  Grape,
  Guitar,
  HandHeart,
  Heart,
  HeartPulse,
  IceCreamCone,
  Key,
  Leaf,
  Medal,
  Mic,
  Moon,
  Mountain,
  Music,
  PartyPopper,
  PawPrint,
  Pill,
  Pizza,
  Plane,
  Popcorn,
  Rabbit,
  Rainbow,
  Ribbon,
  Rocket,
  Sailboat,
  Snowflake,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  TreePalm,
  Trophy,
  Turtle,
  Umbrella,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { TreasureChest } from "@/components/cowry/TreasureChest"
import type { TreasureArtKind } from "@/components/cowry/TreasureArt"

/**
 * Which icon each gift wears.
 *
 * THIS IS THE FILE TO EDIT when gifts are added or renamed. Gift names come from the
 * backend catalogue, so a gift is matched to an icon by the words in its name (or id):
 * "Water Drop" finds `water`, "Rose Bouquet" finds `rose`, "Cowry Shell" finds `cowry`.
 *
 *   - To change a gift's icon, move its word to another rule, or add a rule above the one
 *     it currently matches (the first matching rule wins).
 *   - To add an icon, add a rule: the words to match, a lucide icon (https://lucide.dev)
 *     or one of the drawn ones ("cowry", "eagle"), a colour, and its form (below).
 *   - A gift can also have its own full-screen arrival — see giftAnimations.ts.
 *   - Every icon is drawn in 3D to match the cowry. `form: "solid"` shades the shape itself
 *     — right for closed shapes like a heart, drop or gem. Anything drawn in lines (a
 *     stethoscope, music notes) would fill oddly, so the default sits it on a glossy 3D coin
 *     in its colour instead. When adding an icon, try "solid"; if it looks blotchy, drop it.
 *   - Words match whole words, plurals included ("star" finds "Stars", not "Starfish").
 *     End a word with * to match its start instead ("celebrat*" finds "Celebration").
 *   - A gift that matches nothing gets the plain gift box, so a new gift is never iconless.
 *
 * The backend can also choose for itself: a catalogue item with an `icon` field set to one
 * of the rule keys below ("drop", "flower", …) — or to an emoji — overrides the matching,
 * so an icon can be changed without a release.
 */

export interface GiftIconRule {
  /** Stable name, usable as `icon` in the catalogue. */
  key: string
  /** Words in the gift's name or id that select this icon. Lowercase. */
  match: string[]
  /** A lucide icon, or one of the hand-drawn ones. */
  icon: LucideIcon | "cowry" | "eagle" | "lion" | "pearl" | "cowry-throne" | "art"
  /** Which drawn Premium piece, when `icon` is "art" — see TreasureArt. */
  art?: TreasureArtKind
  /** A finish for the drawn cowry: silver or diamond instead of its natural ivory and gold. */
  tint?: "silver" | "diamond"
  /** Legendary gifts sit on a gold-rimmed coin with a moving shine — see GiftIcon. */
  legendary?: boolean
  /**
   * The piece's own photograph (the Specials). Its name then wins over a catalogue `icon`
   * override, so an emoji or older icon set on the gift cannot hide the photo.
   */
  photo?: boolean
  /** The base colour; highlights and shadows are worked out from it. */
  color: string
  /** "solid" shades the shape itself; the default puts the icon on a 3D coin. */
  form?: "solid" | "coin"
}

export const GIFT_ICON_RULES: GiftIconRule[] = [
  /* ── Treasures ──────────────────────────────────────────────────────────────
     First of all, so a Treasure's own name always wins: "The Harvest Basket" is a basket of
     food, not the Earth Harvest legendary, and "The Golden Sunset" is not the old Sunrise.
     None is legendary and none has a full-screen arrival yet — those come with the new
     legendary tier. Prices are the admin's; only names are matched here. */

  // Wellness & Emotion
  { key: "new-dawn", match: ["new dawn"], icon: "art", art: "new-dawn", color: "#f59e0b" },
  { key: "strong-root", match: ["strong root", "strong roots"], icon: "art", art: "strong-root", color: "#4d7c0f" },
  { key: "calm-water", match: ["calm water", "calm waters"], icon: "art", art: "calm-water", color: "#0ea5e9" },
  { key: "open-hand", match: ["open hand"], icon: "art", art: "open-hand", color: "#e0a93a" },
  { key: "family-basket", match: ["family basket"], icon: "art", art: "family-basket", color: "#0d9488" },
  { key: "light-within", match: ["light within"], icon: "art", art: "light-within", color: "#eab308" },
  { key: "safe-harbour", match: ["safe harbour", "safe harbor"], icon: "art", art: "safe-harbour", color: "#1e5b8a" },

  // Heritage
  { key: "calabash", match: ["calabash"], icon: "art", art: "calabash", color: "#b8834a" },
  { key: "heritage-basket", match: ["heritage basket"], icon: "art", art: "heritage-basket", color: "#a16207" },
  { key: "village-lantern", match: ["village lantern"], icon: "art", art: "village-lantern", color: "#e0a93a" },
  { key: "story-fire", match: ["story fire"], icon: "art", art: "story-fire", color: "#ea580c" },
  { key: "ancestral-pattern", match: ["ancestral pattern"], icon: "art", art: "ancestral-pattern", color: "#9a3412" },
  { key: "golden-stool", match: ["golden stool"], icon: "art", art: "golden-stool", color: "#d4a017" },

  // Food & Table
  { key: "shared-bowl", match: ["shared bowl"], icon: "art", art: "shared-bowl", color: "#e4572e" },
  { key: "jollof-table", match: ["jollof table"], icon: "art", art: "jollof-table", color: "#dc2626" },
  { key: "morning-akara", match: ["morning akara", "akara"], icon: "art", art: "morning-akara", color: "#c2410c" },
  { key: "family-pot", match: ["family pot"], icon: "art", art: "family-pot", color: "#57534e" },
  { key: "harvest-basket", match: ["harvest basket"], icon: "art", art: "harvest-basket", color: "#ca8a04" },
  { key: "spice-trail", match: ["spice trail"], icon: "art", art: "spice-trail", color: "#b45309" },
  { key: "tea-circle", match: ["tea circle"], icon: "art", art: "tea-circle", color: "#78350f" },

  // Achievement
  { key: "barefoot-victory", match: ["barefoot victory"], icon: "art", art: "barefoot-victory", color: "#a855f7" },
  { key: "first-flight", match: ["first flight"], icon: "art", art: "first-flight", color: "#0d8de0" },
  { key: "breakthrough", match: ["breakthrough"], icon: "art", art: "breakthrough", color: "#f59e0b" },
  { key: "golden-mile", match: ["golden mile"], icon: "art", art: "golden-mile", color: "#d4a017" },
  { key: "open-door", match: ["open door"], icon: "art", art: "open-door", color: "#0f766e" },
  // Before "legacy" on its own, so the tree is the tree.
  { key: "legacy-tree", match: ["legacy tree"], icon: "art", art: "legacy-tree", color: "#d4a017", legendary: true },
  { key: "legacy", match: ["legacy"], icon: "art", art: "legacy", color: "#7c2d12" },

  // Nature
  // The Special "Baobab Tree", filmed, before the everyday "The Baobab" — see the Specials below.
  { key: "baobab-tree", match: ["baobab tree"], icon: "art", art: "baobab-tree", color: "#65a30d", photo: true },
  { key: "baobab", match: ["baobab"], icon: "art", art: "baobab", color: "#65a30d" },
  { key: "golden-sunset", match: ["golden sunset"], icon: "art", art: "golden-sunset", color: "#ea580c" },
  { key: "first-rain", match: ["first rain"], icon: "art", art: "first-rain", color: "#2563eb" },
  { key: "rising-moon", match: ["rising moon"], icon: "art", art: "rising-moon", color: "#6366f1" },
  { key: "golden-savannah", match: ["golden savannah", "savannah", "savanna"], icon: "art", art: "golden-savannah", color: "#ca8a04" },
  { key: "ocean-breeze", match: ["ocean breeze"], icon: "art", art: "ocean-breeze", color: "#0891b2" },

  // Music & Expression
  { key: "rhythm", match: ["rhythm"], icon: "art", art: "rhythm", color: "#7c3aed" },
  { key: "dancing-shadow", match: ["dancing shadow"], icon: "art", art: "dancing-shadow", color: "#334155" },
  { key: "voice", match: ["the voice", "voice"], icon: "art", art: "voice", color: "#6366f1" },
  { key: "painters-sun", match: ["painter's sun", "painters sun", "painter s sun"], icon: "art", art: "painters-sun", color: "#f97316" },
  { key: "storyteller", match: ["storyteller", "story teller"], icon: "art", art: "storyteller", color: "#9a3412" },

  // Human Connection
  { key: "thank-you", match: ["thank you"], icon: "art", art: "thank-you", color: "#00b4b8" },
  { key: "friendship-thread", match: ["friendship thread"], icon: "art", art: "friendship-thread", color: "#db2777" },
  { key: "warm-embrace", match: ["warm embrace"], icon: "art", art: "warm-embrace", color: "#e11d48" },
  { key: "helping-hand", match: ["helping hand"], icon: "art", art: "helping-hand", color: "#0d9488" },
  { key: "welcome", match: ["the welcome", "welcome"], icon: "art", art: "welcome", color: "#0ea5e9" },

  // Celebrations — ahead of the general cake and party rules below, so "Happy Birthday" is
  // the birthday cake Treasure rather than a plain cake icon.
  { key: "anniversary", match: ["anniversary", "anniversaries"], icon: "art", art: "anniversary", color: "#e11d48" },
  { key: "birthday", match: ["birthday", "happy birthday"], icon: "art", art: "birthday", color: "#ec4899" },
  { key: "new-baby", match: ["new baby", "baby", "newborn", "new born"], icon: "art", art: "new-baby", color: "#38bdf8" },
  { key: "new-home", match: ["new home", "new house", "housewarming", "house warming"], icon: "art", art: "new-home", color: "#14b8a6" },
  { key: "new-job", match: ["new job", "new role", "new position", "promotion"], icon: "art", art: "new-job", color: "#b45309" },
  { key: "graduation", match: ["graduation", "graduate", "graduating"], icon: "art", art: "graduation", color: "#334155" },
  { key: "wedding", match: ["wedding", "marriage", "just married"], icon: "art", art: "wedding", color: "#f59e0b" },

  // Premium — drawn in gold (TreasureArt), with the gold rim and shine the top tier wears.
  { key: "golden-journey", match: ["golden journey"], icon: "art", art: "golden-journey", color: "#d4a017", legendary: true },
  { key: "54-horizons", match: ["54 horizons", "horizons"], icon: "art", art: "54-horizons", color: "#d4a017", legendary: true },
  { key: "time-capsule", match: ["time capsule"], icon: "art", art: "time-capsule", color: "#d4a017", legendary: true },
  { key: "golden-memory", match: ["golden memory"], icon: "art", art: "golden-memory", color: "#d4a017", legendary: true },
  { key: "timeless-treasure", match: ["timeless treasure"], icon: "art", art: "timeless-treasure", color: "#d4a017", legendary: true },

  // Treasures with no drawn scene of their own (giftIllustrations.tsx). Mbira and Oldowan
  // arrive with their films (giftVideos.ts), and their names match the same way here.
  // "Thumb piano" is the mbira's other name: up here, it never reaches the thumbs-up rule.
  { key: "mbira", match: ["mbira*", "thumb piano", "kalimba"], icon: "art", art: "mbira", color: "#a16207" },
  { key: "oldowan-chopper", match: ["oldowan*", "stone chopper"], icon: "art", art: "oldowan-chopper", color: "#8a7a6b" },
  { key: "healing-horizon", match: ["healing horizon"], icon: "art", art: "healing-horizon", color: "#14b8a6" },
  { key: "breath-of-morning", match: ["breath of morning", "morning breath"], icon: "art", art: "breath-of-morning", color: "#38bdf8" },
  // Filmed Treasures, matched by the same words as their films (giftVideos.ts). Up here, so
  // "Royal" in two of the names never reaches the general crown rule.
  { key: "nubian-jewellery", match: ["nubian royal", "nubian jewel*"], icon: "art", art: "nubian-jewellery", color: "#0d9488" },
  { key: "mossi-horseman", match: ["mossi*"], icon: "art", art: "mossi-horseman", color: "#b87333" },
  { key: "swahili-incense-burner", match: ["swahili brass", "brass incense", "incense burner*"], icon: "art", art: "swahili-incense-burner", color: "#d4a537" },
  { key: "kissi-figure", match: ["kissi"], icon: "art", art: "kissi-figure", color: "#7d8b74" },
  { key: "fontomfrom-drum", match: ["fontomfrom*", "fontonfrom*"], icon: "art", art: "fontomfrom-drum", color: "#b45309" },
  // Every spelling its film answers to.
  { key: "assegai-spear", match: ["assegai", "assagai", "assigai"], icon: "art", art: "assegai-spear", color: "#475569" },
  { key: "timbuktu-manuscripts", match: ["timbuktu*", "tombouctou"], icon: "art", art: "timbuktu-manuscripts", color: "#a16207" },
  // Up here, so "Masquerade Dance" is the masquerade, not the Victory Dance.
  { key: "masquerade", match: ["masquerade*"], icon: "art", art: "masquerade", color: "#dc2626" },
  // Specials worn as photographs of the piece, matched by the same words as their films.
  // (The Baobab Tree is with the Nature Treasures, ahead of the everyday baobab.)
  { key: "masai-shield", match: ["masai*", "maasai*"], icon: "art", art: "masai-shield", color: "#b91c1c", photo: true },
  { key: "dzimba-stone-house", match: ["dzimba*", "stone house", "stone houses", "great zimbabwe"], icon: "art", art: "dzimba-stone-house", color: "#8a7a6b", photo: true },
  { key: "queen-edea-mask", match: ["edea", "idia"], icon: "art", art: "queen-edea-mask", color: "#334155", photo: true },
  { key: "nok-terracotta", match: ["nok", "terracotta", "terracata"], icon: "art", art: "nok-terracotta", color: "#c2703d", photo: true },

  /* ── The catalogue, by name ────────────────────────────────────────────────
     First, so an exact gift name always wins over the general word rules further down
     ("Fire Works" is fireworks, not fire; "Thunder Staff" is thunder, not a staff). Each is
     drawn as what it is called (giftIllustrations.tsx) rather than taken from the icon set. */

  // Everyday
  { key: "clap", match: ["clap", "claps", "applause"], icon: "art", art: "clap", color: "#f59e0b" },
  { key: "thumbs-up", match: ["thumbs up", "thumb up", "thumb"], icon: "art", art: "thumbs-up", color: "#0d8de0" },
  { key: "smile", match: ["smile", "smiley"], icon: "art", art: "smile", color: "#f5b301" },
  { key: "kola-nut", match: ["kola nut", "kola", "nut"], icon: "art", art: "kola-nut", color: "#b8834a" },
  { key: "sunrise", match: ["sunrise", "sunset", "dawn"], icon: "art", art: "sunrise", color: "#f97316" },
  { key: "handshake", match: ["handshake"], icon: "art", art: "handshake", color: "#00a3a7" },

  // Warm
  { key: "bouquet", match: ["bouquet"], icon: "art", art: "bouquet", color: "#e0559a" },
  { key: "jollof", match: ["jollof plate", "jollof", "rice"], icon: "art", art: "jollof", color: "#e4572e" },
  { key: "aso-oke", match: ["aso oke", "asooke", "fabric", "cloth"], icon: "art", art: "aso-oke", color: "#7a4fd1" },
  { key: "talking-drum", match: ["talking drum"], icon: "art", art: "talking-drum", color: "#a8641a" },
  { key: "gele", match: ["gele", "headtie", "head tie", "headwrap"], icon: "art", art: "gele", color: "#c026d3" },
  { key: "palm-tree", match: ["palm tree"], icon: "art", art: "palm-tree", color: "#2f9e5b" },
  { key: "lantern", match: ["lantern"], icon: "art", art: "lantern", color: "#e0a93a" },
  { key: "drum-beat", match: ["drum beat"], icon: "art", art: "drum-beat", color: "#6366f1" },
  { key: "hibiscus", match: ["hibiscus"], icon: "art", art: "hibiscus", color: "#e11d48" },

  // Bold
  { key: "fireworks", match: ["fire works", "fireworks", "firework"], icon: "art", art: "fireworks", color: "#ec4899" },
  { key: "bronze-head", match: ["bronze head", "ife head"], icon: "art", art: "bronze-head", color: "#b87333" },
  { key: "harmattan", match: ["harmattan wind", "harmattan", "wind"], icon: "art", art: "harmattan", color: "#8a9bb0" },
  { key: "market-day", match: ["market day", "market"], icon: "art", art: "market-day", color: "#ef7a6b" },
  { key: "golden-staff", match: ["golden staff"], icon: "art", art: "golden-staff", color: "#d4a017" },
  { key: "victory-dance", match: ["victory dance", "victory", "dance"], icon: "art", art: "victory-dance", color: "#a855f7" },

  // Rare
  { key: "zuma-rock", match: ["zuma rock", "rock"], icon: "art", art: "zuma-rock", color: "#8a7a6b" },
  { key: "river-niger", match: ["river niger", "river"], icon: "art", art: "river-niger", color: "#0d8de0" },
  { key: "coral-beads", match: ["coral beads", "coral", "beads"], icon: "art", art: "coral-beads", color: "#ff6f61" },
  { key: "benin-bronze", match: ["benin bronze", "bronze"], icon: "art", art: "benin-bronze", color: "#b87333" },
  { key: "hornbill", match: ["great hornbill", "hornbill", "horn bill"], icon: "art", art: "hornbill", color: "#e0a93a" },
  { key: "silver-cowry", match: ["silver cowry"], icon: "cowry", tint: "silver", color: "#9aa4b2" },
  { key: "diamond-cowry", match: ["diamond cowry"], icon: "cowry", tint: "diamond", color: "#5ad1e6" },
  { key: "sapphire-tide", match: ["sapphire tide", "sapphire", "tide"], icon: "art", art: "sapphire-tide", color: "#1d4ed8" },
  { key: "emerald-grove", match: ["emerald grove", "emerald", "grove"], icon: "art", art: "emerald-grove", color: "#059669" },

  // Legendary — on a warm gold glow, given the most presence in the tray, and each arriving
  // with a full-screen moment of its own (giftAnimations.ts).
  { key: "blooming-rose", match: ["blooming rose"], icon: "art", art: "blooming-rose", color: "#e11d48", legendary: true },
  { key: "eternal-flame", match: ["eternal flame"], icon: "art", art: "eternal-flame", color: "#f97316", legendary: true },
  { key: "rising-sun", match: ["rising sun"], icon: "art", art: "rising-sun", color: "#f59e0b", legendary: true },
  // Ancestral Mark, Phoenix Rise, Ocean Pearl and Cowry Throne are out of the Legendary tier
  // for now: their own icons, without the legendary glow.
  { key: "ancestral-mark", match: ["ancestral mark", "ancestral"], icon: "art", art: "ancestral-mark", color: "#c8963e" },
  { key: "thunder-staff", match: ["thunder staff", "thunder"], icon: "art", art: "thunder-staff", color: "#7c3aed", legendary: true },
  { key: "city-of-lights", match: ["city of lights", "city of light"], icon: "art", art: "city-of-lights", color: "#f59e0b", legendary: true },
  { key: "phoenix-rise", match: ["phoenix rise", "phoenix"], icon: "art", art: "phoenix-rise", color: "#ef4444" },
  { key: "ocean-pearl", match: ["ocean pearl", "pearl"], icon: "pearl", color: "#c7b8e6" },
  { key: "cowry-throne", match: ["cowry throne", "throne"], icon: "cowry-throne", color: "#c8963e" },
  // Earth Harvest (100,000): rain on the earth and new growth rising.
  { key: "earth-harvest", match: ["earth harvest", "harvest rain", "harvest"], icon: "art", art: "earth-harvest", color: "#16a34a", legendary: true },
  // Golden Lion (90,000). Golden Eagle (80,000) is the eagle rule below.
  { key: "king-lion", match: ["golden lion king", "golden lion", "lion king", "king lion"], icon: "lion", color: "#d99a3c", legendary: true },

  /* ── General word rules, for anything not named above ───────────────────── */
  { key: "cowry", match: ["cowry", "cowrie"], icon: "cowry", color: "#c8963e" },
  // Before the general bird rule, so an eagle is the drawn eagle rather than a small bird.
  { key: "eagle", match: ["eagle", "hawk", "falcon"], icon: "eagle", color: "#c8963e", legendary: true },
  { key: "drop", match: ["water", "drop", "droplet", "dew", "raindrop"], icon: Droplet, color: "#2f8fde", form: "solid" },
  { key: "flower", match: ["flower", "rose", "bouquet", "blossom", "tulip", "lily", "daisy"], icon: Flower2, color: "#e0559a" },
  { key: "heart", match: ["heart", "love"], icon: Heart, color: "#ff3e66", form: "solid" },
  { key: "star", match: ["star"], icon: Star, color: "#f5b301", form: "solid" },
  { key: "sun", match: ["sun", "sunshine"], icon: Sun, color: "#f59e0b", form: "solid" },
  { key: "moon", match: ["moon"], icon: Moon, color: "#8b7fd8", form: "solid" },
  { key: "sparkle", match: ["sparkle", "glitter", "shine", "magic"], icon: Sparkles, color: "#e0a93a", form: "solid" },
  { key: "coffee", match: ["coffee", "tea", "cup", "latte"], icon: Coffee, color: "#8a5a2b" },
  { key: "cake", match: ["cake", "cupcake"], icon: Cake, color: "#e879a6" },
  { key: "ice-cream", match: ["ice cream", "icecream", "gelato"], icon: IceCreamCone, color: "#f59ec4" },
  { key: "candy", match: ["candy", "sweet", "lollipop", "chocolate"], icon: Candy, color: "#ec4899" },
  { key: "apple", match: ["apple", "fruit"], icon: Apple, color: "#e0443a", form: "solid" },
  { key: "leaf", match: ["leaf", "plant", "tree", "palm", "seed", "sprout"], icon: Leaf, color: "#3fa45c", form: "solid" },
  { key: "fire", match: ["fire", "flame", "hot"], icon: Flame, color: "#f97316", form: "solid" },
  { key: "bolt", match: ["bolt", "lightning", "energy", "power", "zap"], icon: Zap, color: "#f5b301", form: "solid" },
  { key: "rocket", match: ["rocket", "launch"], icon: Rocket, color: "#6366f1" },
  { key: "trophy", match: ["trophy", "champion", "winner"], icon: Trophy, color: "#e0a93a" },
  { key: "medal", match: ["medal", "award", "badge"], icon: Medal, color: "#d4a017" },
  { key: "crown", match: ["crown", "king", "queen", "royal"], icon: Crown, color: "#e0a93a", form: "solid" },
  { key: "gem", match: ["diamond", "gem", "jewel", "crystal"], icon: Gem, color: "#22b8cf", form: "solid" },
  { key: "gold", match: ["gold", "coin", "treasure"], icon: Coins, color: "#d4a017" },
  { key: "party", match: ["party", "balloon", "confetti", "celebrat*"], icon: PartyPopper, color: "#a855f7" },
  { key: "rainbow", match: ["rainbow"], icon: Rainbow, color: "#f97316" },
  { key: "music", match: ["music", "song", "note", "melody"], icon: Music, color: "#6366f1" },
  { key: "stethoscope", match: ["stethoscope", "doctor"], icon: Stethoscope, color: "#00b4b8" },
  { key: "pulse", match: ["pulse", "health", "care", "nurse", "heal"], icon: HeartPulse, color: "#ff3e66" },
  { key: "pill", match: ["pill", "medicine", "vitamin"], icon: Pill, color: "#8b5cf6" },
  { key: "thanks", match: ["thank", "clap", "applause", "hands", "grateful", "kind"], icon: HandHeart, color: "#00b4b8" },

  /* Animals and birds. */
  { key: "bird", match: ["bird", "dove", "parrot", "peacock", "swan", "robin", "sparrow"], icon: Bird, color: "#5a8dee" },
  { key: "feather", match: ["feather", "plume"], icon: Feather, color: "#a782d8" },
  { key: "big-cat", match: ["lion", "tiger", "leopard", "cheetah", "paw", "elephant", "bear"], icon: PawPrint, color: "#d97a2b" },
  { key: "rabbit", match: ["rabbit", "bunny"], icon: Rabbit, color: "#e879a6" },
  { key: "turtle", match: ["turtle", "tortoise"], icon: Turtle, color: "#3fa45c" },
  { key: "fish", match: ["fish", "dolphin", "whale"], icon: Fish, color: "#2f8fde", form: "solid" },
  { key: "egg", match: ["egg"], icon: Egg, color: "#e0b872", form: "solid" },
  { key: "shell", match: ["shell", "seashell"], icon: "cowry", color: "#c8963e" },

  /* Nature and weather. */
  { key: "palm", match: ["palm", "coconut", "island"], icon: TreePalm, color: "#3fa45c" },
  { key: "clover", match: ["clover", "luck", "lucky"], icon: Clover, color: "#1f9c4c" },
  { key: "mountain", match: ["mountain", "summit", "peak"], icon: Mountain, color: "#5a6b7d" },
  { key: "snow", match: ["snow", "snowflake", "frost", "ice"], icon: Snowflake, color: "#5ab8f5" },
  { key: "umbrella", match: ["umbrella"], icon: Umbrella, color: "#6366f1" },

  /* Food and treats. */
  { key: "cake-slice", match: ["slice", "pastry", "dessert"], icon: CakeSlice, color: "#e879a6" },
  { key: "cookie", match: ["cookie", "biscuit"], icon: Cookie, color: "#b8834a" },
  { key: "pizza", match: ["pizza"], icon: Pizza, color: "#e0a93a" },
  { key: "popcorn", match: ["popcorn", "movie", "cinema"], icon: Popcorn, color: "#ef7a6b" },
  { key: "cherry", match: ["cherry", "cherries", "berry", "berries"], icon: Cherry, color: "#d8442a" },
  { key: "grape", match: ["grape", "grapes"], icon: Grape, color: "#8b5cf6" },
  { key: "citrus", match: ["orange", "lemon", "lime", "citrus", "mango"], icon: Citrus, color: "#f59e0b" },

  /* Music and celebration. */
  { key: "drum", match: ["drum", "talking drum", "beat"], icon: Drum, color: "#b8834a" },
  { key: "guitar", match: ["guitar"], icon: Guitar, color: "#d97a2b" },
  { key: "mic", match: ["mic", "microphone", "karaoke", "shoutout", "shout"], icon: Mic, color: "#6366f1" },
  { key: "ribbon", match: ["ribbon", "bow"], icon: Ribbon, color: "#e0559a" },
  { key: "award", match: ["honour", "honor", "prize", "recognition"], icon: Award, color: "#d4a017" },

  /* Grand gestures. */
  { key: "castle", match: ["castle", "palace", "kingdom"], icon: Castle, color: "#8b7fd8" },
  { key: "car", match: ["car", "ride", "sportscar"], icon: Car, color: "#ef4444" },
  { key: "plane", match: ["plane", "jet", "flight", "trip"], icon: Plane, color: "#0d8de0" },
  { key: "boat", match: ["yacht", "boat", "sailboat", "cruise"], icon: Sailboat, color: "#2f8fde" },
  { key: "anchor", match: ["anchor", "harbour", "harbor"], icon: Anchor, color: "#1e5b8a" },
  { key: "globe", match: ["globe", "world", "earth"], icon: Globe, color: "#1f9c4c" },
  { key: "key", match: ["key", "keys"], icon: Key, color: "#d4a017" },
]

const FALLBACK: GiftIconRule = { key: "gift", match: [], icon: TreasureChest, color: "#00b4b8" }

/** What a gift is drawn as: a rule's icon, or an emoji the backend chose. */
export type ResolvedGiftIcon =
  | { kind: "rule"; rule: GiftIconRule }
  | { kind: "emoji"; emoji: string; color: string }

/** Anything that names a gift: a catalogue item, a received gift, or a hold. */
export interface GiftLike {
  id?: string | null
  label?: string | null
  /** Optional backend override: a rule key, or an emoji. */
  icon?: string | null
}

/** Whole word (plurals allowed), or a word start when it ends in "*". */
function wordPattern(word: string): RegExp {
  const prefix = word.endsWith("*")
  const escaped = (prefix ? word.slice(0, -1) : word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(prefix ? `[^a-z]${escaped}` : `[^a-z]${escaped}(?:s|es)?(?=[^a-z])`)
}

const RULES_BY_KEY = new Map(GIFT_ICON_RULES.map((rule) => [rule.key, rule]))

/** Anything that is not plain ASCII text is taken for an emoji. */
const looksLikeEmoji = (value: string) => value.length <= 8 && /[^ -~]/.test(value)

export function resolveGiftIcon(gift: GiftLike | null | undefined): ResolvedGiftIcon {
  const byName = matchGiftByName(gift)
  if (byName?.photo) return { kind: "rule", rule: byName }

  const override = gift?.icon?.trim()
  if (override) {
    const rule = RULES_BY_KEY.get(override.toLowerCase())
    if (rule) return { kind: "rule", rule }
    if (looksLikeEmoji(override)) return { kind: "emoji", emoji: override, color: FALLBACK.color }
  }

  return { kind: "rule", rule: byName ?? FALLBACK }
}

/**
 * The rule a gift's own words select — its name and id — ignoring any icon override.
 *
 * What a gift *is* (and so how it arrives) comes from here; an override only changes the
 * picture. Otherwise choosing a different icon for "Earth Harvest" would quietly cost it
 * its full-screen arrival.
 */
export function matchGiftByName(gift: GiftLike | null | undefined): GiftIconRule | null {
  // The name first, the id only if the name says nothing. An id cannot change once a gift is
  // saved, so a gift renamed in the catalogue keeps its old id — "Earth Harvest" stored as
  // cowry_throne — and reading the two together let the old id win.
  return matchWords(gift?.label ?? "") ?? matchWords((gift?.id ?? "").replace(/[_\-.]+/g, " "))
}

function matchWords(words: string): GiftIconRule | null {
  const text = ` ${words} `.toLowerCase()
  if (!text.trim()) return null
  for (const rule of GIFT_ICON_RULES) {
    if (rule.match.some((word) => wordPattern(word).test(text))) return rule
  }
  return null
}

/**
 * Whether a gift's name — or its id, if the name says nothing — has any of these words, by
 * the same rules as the icons. For lists keyed by name rather than by icon (giftVideos.ts).
 */
export function giftNameHas(gift: GiftLike | null | undefined, words: string[]): boolean {
  const has = (value: string) => {
    const text = ` ${value} `.toLowerCase()
    return Boolean(text.trim()) && words.some((word) => wordPattern(word).test(text))
  }
  const label = gift?.label ?? ""
  return label.trim() ? has(label) : has((gift?.id ?? "").replace(/[_\-.]+/g, " "))
}

/** The rule an icon override names, if it names one ("earth-harvest", "flower"…). */
export function overrideRule(gift: GiftLike | null | undefined): GiftIconRule | null {
  const override = gift?.icon?.trim().toLowerCase()
  return override ? RULES_BY_KEY.get(override) ?? null : null
}

/** The colour that goes with a gift's icon. */
export function giftColor(gift: GiftLike | null | undefined): string {
  const resolved = resolveGiftIcon(gift)
  return resolved.kind === "rule" ? resolved.rule.color : resolved.color
}
