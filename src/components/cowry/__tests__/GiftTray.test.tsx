import { fireEvent, render, screen, within } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { GiftTray } from "../GiftTray"
import { getGiftCatalog } from "@/utils/careconnect/services/cowryService"

vi.mock("@/utils/careconnect/services/cowryService", () => ({
  getGiftCatalog: vi.fn(),
  sendGift: vi.fn(),
}))

const catalog = {
  sets: [
    { id: "heritage", label: "Heritage" },
    { id: "premium", label: "Premium" },
  ],
  gifts: [
    { id: "calabash", label: "The Calabash", set: "heritage", cost: 500 },
    { id: "stool", label: "The Golden Stool", set: "heritage", cost: 900 },
    { id: "journey", label: "The Golden Journey", set: "premium", cost: 5000 },
  ],
  purchasedAvailable: 1000,
}

async function openTray() {
  render(
    <MemoryRouter>
      <GiftTray open onOpenChange={vi.fn()} recipientId="u2" recipientName="Ada" />
    </MemoryRouter>,
  )
  return screen.findByRole("button", { name: /The Calabash/ })
}

describe("previewing a treasure before sending it", () => {
  beforeEach(() => {
    vi.mocked(getGiftCatalog).mockResolvedValue(catalog)
  })

  it("shows nothing until a treasure is chosen", async () => {
    await openTray()
    expect(screen.queryByRole("group", { name: /Preview of/ })).toBeNull()
  })

  it("previews the chosen treasure with its name and price", async () => {
    fireEvent.click(await openTray())
    const preview = screen.getByRole("group", { name: "Preview of The Calabash" })
    expect(within(preview).getByText("The Calabash")).toBeInTheDocument()
    expect(within(preview).getByText(/500/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Send The Calabash" })).toBeInTheDocument()
  })

  it("follows the choice to another treasure", async () => {
    fireEvent.click(await openTray())
    fireEvent.click(screen.getByRole("button", { name: /The Golden Stool/ }))
    expect(screen.getByRole("group", { name: "Preview of The Golden Stool" })).toBeInTheDocument()
    expect(screen.queryByRole("group", { name: "Preview of The Calabash" })).toBeNull()
  })

  it("moves each treasure its own way on hover, and keeps the top tier's wiggle", async () => {
    const calabash = await openTray()
    expect(calabash).toHaveClass("cowry-hover")
    expect(calabash.querySelector(".gift-motion-rock.gift-play-hover")).not.toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Premium" }))
    const gold = screen.getByRole("button", { name: /The Golden Journey/ })
    expect(gold).toHaveClass("cowry-hover")
    expect(gold.querySelector(".cowry-wobble")).not.toBeNull()
    expect(gold.querySelector("[class*=gift-motion-]")).toBeNull()

    fireEvent.click(gold)
    const preview = screen.getByRole("group", { name: "Preview of The Golden Journey" })
    expect(preview).toHaveClass("cowry-hover")
    expect(preview.querySelector(".cowry-wobble .animate-float-soft")).not.toBeNull()
  })

  it("keeps the preview and the chosen tile moving, and no other tile", async () => {
    const calabash = await openTray()
    const stool = screen.getByRole("button", { name: /The Golden Stool/ })
    expect(calabash.querySelector(".gift-play-live")).toBeNull()

    fireEvent.click(calabash)
    const preview = screen.getByRole("group", { name: "Preview of The Calabash" })
    expect(preview.querySelector(".gift-motion-rock.gift-play-live")).not.toBeNull()
    expect(preview.querySelector(".gift-accent")).not.toBeNull()
    expect(calabash.querySelector(".gift-play-live")).not.toBeNull()
    // Accents would spill out of a tile and make the grid scroll sideways.
    expect(calabash.querySelector(".gift-accent")).toBeNull()
    expect(stool.querySelector(".gift-play-live")).toBeNull()

    fireEvent.click(stool)
    expect(calabash.querySelector(".gift-play-live")).toBeNull()
    expect(stool.querySelector(".gift-play-live")).not.toBeNull()
  })

  it("previews a treasure the sender cannot afford yet, so they can see what they are saving for", async () => {
    await openTray()
    fireEvent.click(screen.getByRole("button", { name: "Premium" }))
    fireEvent.click(screen.getByRole("button", { name: /The Golden Journey/ }))
    expect(screen.getByRole("group", { name: "Preview of The Golden Journey" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Buy Cowries" })).toBeInTheDocument()
  })
})
