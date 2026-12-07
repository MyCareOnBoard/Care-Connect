import type { GiftAccent } from "@/components/cowry/giftMotions"

/** The colours each accent comes in. Mid-tones, to show on a white card and a dark one. */
export const ACCENT_COLORS: Record<GiftAccent, string[]> = {
  spark: ["#f5b82e", "#fbd35f", "#f59e0b"],
  ray: ["#f59e0b", "#fbbf24"],
  heart: ["#f43f5e", "#fb7185", "#ec4899"],
  note: ["#7c3aed", "#0ea5a8", "#db2777"],
  petal: ["#f472b6", "#fb7185", "#f9a8d4"],
  leaf: ["#22a352", "#65a30d", "#4ade80"],
  drop: ["#38bdf8", "#0ea5e9", "#7dd3fc"],
  steam: ["#b6c0cb", "#c6ced7"],
  ember: ["#f97316", "#fbbf24", "#ef4444"],
  confetti: ["#f43f5e", "#f5b82e", "#22c55e", "#3b82f6", "#a855f7"],
}
