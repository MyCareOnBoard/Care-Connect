import { readFileSync } from "node:fs"
import { join } from "node:path"
import { act, render } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GIFT_ICON_RULES } from "../giftIcons"
import { giftMoveFor, hasMove } from "../giftMotions"
import { GiftSplash } from "../GiftSplash"
import { LiveGiftIcon } from "../LiveGiftIcon"

const css = readFileSync(join(process.cwd(), "src", "styles", "gift-motions.css"), "utf8")

describe("how each gift moves", () => {
  it("moves a gift the way the thing itself does", () => {
    expect(giftMoveFor({ label: "Clap" })).toMatchObject({ motion: "clap", shower: "pop" })
    expect(giftMoveFor({ label: "The Talking Drum" })).toMatchObject({ motion: "thump", accent: "note" })
    expect(giftMoveFor({ label: "Lantern" })).toMatchObject({ motion: "swing", shower: "rise" })
    expect(giftMoveFor({ label: "Blue Bird" })).toMatchObject({ motion: "soar", shower: "cross" })
    expect(giftMoveFor({ label: "Bouquet" })).toMatchObject({ accent: "petal", shower: "flutter" })
  })

  // A rule added without a line would quietly rattle like the plain box.
  it("has a motion for every icon outside the top tier", () => {
    expect(GIFT_ICON_RULES.filter((rule) => !rule.legendary && !hasMove(rule.key)).map((rule) => rule.key)).toEqual([])
  })

  it("has styles for every motion and shower in use", () => {
    const moves = GIFT_ICON_RULES.map((rule) => giftMoveFor({ icon: rule.key })).filter((move) => move !== null)
    for (const motion of new Set(moves.map((move) => move.motion))) {
      const name = css.match(new RegExp(`\\.gift-motion-${motion}\\s*\\{ --gift-anim: (\\w+);`))?.[1]
      expect(name, motion).toBeTruthy()
      expect(css, motion).toContain(`@keyframes ${name} {`)
    }
    for (const shower of new Set(moves.map((move) => move.shower))) {
      // Falling is the cowry rain, in index.css.
      if (shower !== "fall") expect(css).toContain(`.gift-shower-${shower} { animation-name:`)
    }
  })

  it("leaves the Special, Premium and Legendary pieces as they were", () => {
    expect(giftMoveFor({ label: "Masquerade Dance" })).toBeNull() // filmed
    expect(giftMoveFor({ label: "The Golden Journey" })).toBeNull() // gold
    expect(giftMoveFor({ label: "Eternal Flame" })).toBeNull() // legendary
    expect(giftMoveFor({ label: "Something New" }, "special_premium")).toBeNull() // by its category
    // The First Flight only borrows the eagle's film.
    expect(giftMoveFor({ label: "The First Flight" })).toMatchObject({ motion: "soar" })
  })

  it("follows the picture when an admin has chosen another icon", () => {
    expect(giftMoveFor({ label: "Clap", icon: "lantern" })).toMatchObject({ motion: "swing" })
    expect(giftMoveFor({ label: "Clap", icon: "🦋" })).toMatchObject({ motion: "hop" })
  })
})

describe("a live gift icon", () => {
  it("loops with its accents when live, and plays once and on hover as a tile", () => {
    const { container, rerender } = render(<LiveGiftIcon gift={{ label: "Drum Beat" }} size={80} accents />)
    expect(container.querySelector(".gift-motion-thump.gift-play-live")).not.toBeNull()
    expect(container.querySelectorAll(".gift-accent-rise")).toHaveLength(5)

    rerender(<LiveGiftIcon gift={{ label: "Drum Beat" }} play="tile" />)
    expect(container.querySelector(".gift-play-once .gift-play-hover")).not.toBeNull()
    expect(container.querySelector(".gift-play-live, .gift-accent")).toBeNull()
  })

  it("keeps the shadow on the ground, outside what moves", () => {
    const { container } = render(<LiveGiftIcon gift={{ label: "Graduation" }} size={80} />)
    const shadows = [...container.querySelectorAll("span")].filter((span) => span.className.includes("bg-black/20"))
    expect(shadows).toHaveLength(1)
    expect(shadows[0].closest(".gift-play-live")).toBeNull()
  })

  it("keeps the float and the wobble for a special", () => {
    const { container, rerender } = render(<LiveGiftIcon gift={{ label: "The Golden Journey" }} accents />)
    expect(container.querySelector(".animate-float-soft")).not.toBeNull()
    expect(container.querySelector(".gift-accent")).toBeNull()
    rerender(<LiveGiftIcon gift={{ label: "The Golden Journey" }} play="tile" />)
    expect(container.querySelector(".cowry-wobble")).not.toBeNull()
  })
})

describe("the shower a gift arrives in", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  function arrive(label: string, direction: "received" | "sent" = "received") {
    render(
      <MemoryRouter>
        <GiftSplash data={{ key: label, gift: { label }, cost: 50, direction }} onDone={vi.fn()} />
      </MemoryRouter>,
    )
  }

  it.each([
    ["Clap", "pop"],
    ["Lantern", "rise"],
    ["Bouquet", "flutter"],
    ["Drum Beat", "bounce"],
    ["Blue Bird", "cross"],
  ])("takes %s across the screen its own way", async (label, shower) => {
    arrive(label)
    expect(document.querySelectorAll(`.gift-shower-${shower}`).length).toBeGreaterThan(10)
    expect(document.querySelector(".cowry-rain-drop")).toBeNull()
    // And it is cleared away after.
    await act(async () => {
      vi.advanceTimersByTime(4000)
    })
    expect(document.querySelector(`.gift-shower-${shower}`)).toBeNull()
  })

  it("still rains a special on its sender's screen", () => {
    arrive("The Golden Journey", "sent")
    expect(document.querySelector(".cowry-rain-drop")).not.toBeNull()
  })
})
