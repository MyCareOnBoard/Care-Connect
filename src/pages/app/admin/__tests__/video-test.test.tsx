import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import AdminVideoTestPage from "../video-test"

/**
 * The operator console's video test. The media server is not in play here — the SDK is a
 * stand-in — so these cover what the page owns: what it asks the backend for, what it shows
 * once joined, that Leave really leaves, and that a refusal is explained rather than swallowed.
 */

const getVideoTestAccess = vi.hoisted(() => vi.fn())
vi.mock("@/utils/careconnect/services/telehealthService", () => ({ getVideoTestAccess }))
vi.mock("@/utils/auth", () => ({
  useAuthUser: () => ({ user: { uid: "admin1", fullName: "Ada Admin" } }),
  getAuthErrorMessage: (error: { message?: string }) => error?.message ?? "Something went wrong",
}))

const sdk = vi.hoisted(() => {
  const state = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    setMicrophoneEnabled: vi.fn(),
    setCameraEnabled: vi.fn(),
    remoteParticipants: new Map<string, unknown>(),
  }
  class FakeRoom {
    remoteParticipants = state.remoteParticipants
    localParticipant = {
      setMicrophoneEnabled: state.setMicrophoneEnabled,
      setCameraEnabled: state.setCameraEnabled,
      getTrackPublication: () => undefined,
    }
    on() {
      return this
    }
    connect(url: string, token: string) {
      return state.connect(url, token)
    }
    disconnect() {
      return state.disconnect()
    }
  }
  return { state, FakeRoom }
})
vi.mock("livekit-client", () => ({
  Room: sdk.FakeRoom,
  RoomEvent: {},
  Track: { Source: { Camera: "camera" }, Kind: { Video: "video" } },
}))

const ACCESS = {
  serverUrl: "wss://video.test.dev",
  roomName: "test-video",
  identity: "tester-ab12cd",
  token: "jwt",
  expiresAt: Date.now() + 1_800_000,
}

beforeEach(() => {
  vi.clearAllMocks()
  sdk.state.remoteParticipants.clear()
  sdk.state.connect.mockResolvedValue(undefined)
  sdk.state.setMicrophoneEnabled.mockResolvedValue(undefined)
  sdk.state.setCameraEnabled.mockResolvedValue(undefined)
  getVideoTestAccess.mockResolvedValue(ACCESS)
})

describe("Video test page", () => {
  it("asks for a token for the chosen room, name and side", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)

    await user.clear(screen.getByLabelText("Room"))
    await user.type(screen.getByLabelText("Room"), "pair")
    await user.type(screen.getByLabelText("Your name"), "Pat")
    await user.selectOptions(screen.getByLabelText("Join as"), "professional")
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    await waitFor(() =>
      expect(getVideoTestAccess).toHaveBeenCalledWith({ room: "pair", name: "Pat", role: "moderator" }),
    )
  })

  it("uses the signed-in name and the default room when left blank", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))
    await waitFor(() =>
      expect(getVideoTestAccess).toHaveBeenCalledWith({ room: "video", name: "Ada Admin", role: "publisher" }),
    )
  })

  it("connects with the returned address and token, and shows where it joined", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    await waitFor(() => expect(sdk.state.connect).toHaveBeenCalledWith("wss://video.test.dev", "jwt"))
    expect(await screen.findByText("Connected")).toBeInTheDocument()
    expect(screen.getByText("video.test.dev")).toBeInTheDocument()
    expect(screen.getAllByText("test-video").length).toBeGreaterThan(0)
    expect(screen.getByText("tester-ab12cd")).toBeInTheDocument()
    expect(screen.getByText(/Waiting for someone else/)).toBeInTheDocument()
    expect(sdk.state.setMicrophoneEnabled).toHaveBeenCalledWith(true)
    expect(sdk.state.setCameraEnabled).toHaveBeenCalledWith(true)
  })

  it("joins a stream as the host with the client's rights, camera and microphone on", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.selectOptions(screen.getByLabelText("Join as"), "host")
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    await waitFor(() => expect(getVideoTestAccess).toHaveBeenCalledWith(expect.objectContaining({ role: "publisher" })))
    expect(await screen.findByText(/Waiting for viewers to join/)).toBeInTheDocument()
    expect(sdk.state.setMicrophoneEnabled).toHaveBeenCalledWith(true)
    expect(screen.getByRole("button", { name: "Mute" })).toBeInTheDocument()
  })

  it("joins a stream as a viewer: watch only, no camera or microphone asked for", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.selectOptions(screen.getByLabelText("Join as"), "viewer")
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    await waitFor(() => expect(getVideoTestAccess).toHaveBeenCalledWith(expect.objectContaining({ role: "viewer" })))
    expect(await screen.findByText("Connected")).toBeInTheDocument()
    expect(screen.getByText(/Waiting for the host to start/)).toBeInTheDocument()
    expect(sdk.state.setMicrophoneEnabled).not.toHaveBeenCalled()
    expect(sdk.state.setCameraEnabled).not.toHaveBeenCalled()
    expect(screen.queryByRole("button", { name: "Mute" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Camera off" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Leave" })).toBeInTheDocument()
  })

  it("leaves the room and returns to the form on Leave", async () => {
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))
    await user.click(await screen.findByRole("button", { name: "Leave" }))

    expect(sdk.state.disconnect).toHaveBeenCalled()
    expect(await screen.findByRole("button", { name: "Join test room" })).toBeInTheDocument()
  })

  it("explains a refusal instead of swallowing it, and joins nothing", async () => {
    getVideoTestAccess.mockRejectedValue(new Error("Video calling isn't configured."))
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Video calling isn't configured.")
    expect(sdk.state.connect).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Join test room" })).toBeEnabled()
  })

  it("reports a server that cannot be reached, and lets the operator retry", async () => {
    sdk.state.connect.mockRejectedValue(new Error("could not establish signal connection"))
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("could not establish signal connection")
    expect(screen.getByRole("button", { name: "Join test room" })).toBeEnabled()
  })

  it("still joins, audio only, when the camera is blocked", async () => {
    sdk.state.setCameraEnabled.mockRejectedValue(new Error("Permission denied"))
    const user = userEvent.setup()
    render(<AdminVideoTestPage />)
    await user.click(screen.getByRole("button", { name: "Join test room" }))

    expect(await screen.findByRole("status")).toHaveTextContent(/without a camera/)
    expect(screen.getByText("Connected")).toBeInTheDocument()
  })
})
