import { useCallback, useEffect, useRef, useState } from "react"
import type { Room } from "livekit-client"
import { Loader2, Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { getAuthErrorMessage, useAuthUser } from "@/utils/auth"
import { getVideoTestAccess } from "@/utils/careconnect/services/telehealthService"

/**
 * Operator console: try the video server without a booking.
 *
 * Joins a throwaway `test-<room>` through the same server, tokens and client library a real
 * visit uses, so a call here says whether the media server is reachable and carrying video.
 * It does not exercise a booking's checks (party, status, join window) — those are the
 * booking route's, and are tested separately.
 *
 * Two people are needed for a real test: open this page in a second tab or on a phone, use
 * the same room name, and join from both.
 *
 * It also tries a live stream: one tab joins as the host (it publishes, like a client) and
 * the rest join as viewers, who only watch — no camera, no microphone, nothing sent back.
 */

type Phase = "idle" | "connecting" | "connected" | "reconnecting"
type TestRole = "publisher" | "moderator" | "viewer"

/**
 * What the operator picks. A client and a stream host are the same thing to the server (both
 * publish), so the page keeps the choice itself and maps it to the role the token carries.
 */
type Side = "client" | "professional" | "host" | "viewer"
const SIDE_ROLE: Record<Side, TestRole> = {
  client: "publisher",
  professional: "moderator",
  host: "publisher",
  viewer: "viewer",
}

const PHASE_LABEL: Record<Phase, string> = {
  idle: "Not connected",
  connecting: "Connecting…",
  connected: "Connected",
  reconnecting: "Reconnecting…",
}

type Joined = { host: string; roomName: string; identity: string; side: Side }

function hostOf(serverUrl: string): string {
  try {
    return new URL(serverUrl).host
  } catch {
    return serverUrl
  }
}

export default function AdminVideoTestPage() {
  const { user } = useAuthUser()
  const [room, setRoom] = useState("video")
  const [name, setName] = useState("")
  const [side, setSide] = useState<Side>("client")
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [joined, setJoined] = useState<Joined | null>(null)
  const [others, setOthers] = useState(0)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)

  const roomRef = useRef<Room | null>(null)
  const remoteRef = useRef<HTMLDivElement>(null)
  const localRef = useRef<HTMLDivElement>(null)

  const clearMedia = useCallback(() => {
    remoteRef.current?.replaceChildren()
    localRef.current?.replaceChildren()
  }, [])

  const leave = useCallback(() => {
    const current = roomRef.current
    roomRef.current = null
    void current?.disconnect()
    clearMedia()
    setPhase("idle")
    setJoined(null)
    setOthers(0)
    setNotice(null)
  }, [clearMedia])

  // Leaving the page must not leave a connected participant behind.
  useEffect(() => leave, [leave])

  const join = async () => {
    if (phase !== "idle") return
    setError(null)
    setNotice(null)
    setPhase("connecting")
    const role = SIDE_ROLE[side]
    try {
      const access = await getVideoTestAccess({
        room: room.trim() || undefined,
        name: name.trim() || user?.fullName || undefined,
        role,
      })
      const { Room: LiveKitRoom, RoomEvent, Track } = await import("livekit-client")

      const lk = new LiveKitRoom({ adaptiveStream: true, dynacast: true })
      roomRef.current = lk

      const countOthers = () => setOthers(lk.remoteParticipants.size)
      const attachLocal = () => {
        const track = lk.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack
        localRef.current?.replaceChildren()
        if (!track) return
        const el = track.attach()
        el.className = "h-full w-full object-cover [transform:scaleX(-1)]"
        localRef.current?.appendChild(el)
      }

      lk.on(RoomEvent.TrackSubscribed, (track) => {
        const el = track.attach()
        if (track.kind === Track.Kind.Video) {
          el.className = "h-full w-full rounded-xl bg-black object-cover"
        }
        remoteRef.current?.appendChild(el)
      })
        .on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()))
        .on(RoomEvent.ParticipantConnected, countOthers)
        .on(RoomEvent.ParticipantDisconnected, countOthers)
        .on(RoomEvent.LocalTrackPublished, attachLocal)
        .on(RoomEvent.LocalTrackUnpublished, attachLocal)
        .on(RoomEvent.Reconnecting, () => setPhase("reconnecting"))
        .on(RoomEvent.Reconnected, () => setPhase("connected"))
        .on(RoomEvent.Disconnected, () => {
          if (roomRef.current !== lk) return // our own leave()
          roomRef.current = null
          clearMedia()
          setPhase("idle")
          setJoined(null)
          setOthers(0)
          setError("The connection to the video server was lost.")
        })

      await lk.connect(access.serverUrl, access.token)
      setJoined({ host: hostOf(access.serverUrl), roomName: access.roomName, identity: access.identity, side })
      setPhase("connected")
      countOthers()

      // A viewer only watches: asking for their camera and microphone would be a permission
      // prompt for something the token would not let them send anyway.
      if (role === "viewer") return

      await lk.localParticipant.setMicrophoneEnabled(true)
      setMicOn(true)
      try {
        await lk.localParticipant.setCameraEnabled(true)
        setCamOn(true)
      } catch {
        setCamOn(false)
        setNotice("Joined without a camera — it was blocked or not found. Audio still works.")
      }
      attachLocal()
    } catch (err) {
      const current = roomRef.current
      roomRef.current = null
      void current?.disconnect()
      clearMedia()
      setPhase("idle")
      setJoined(null)
      setError(getAuthErrorMessage(err))
    }
  }

  const toggleMic = () => {
    const lk = roomRef.current
    if (!lk) return
    const next = !micOn
    setMicOn(next)
    void lk.localParticipant.setMicrophoneEnabled(next).catch(() => setMicOn(!next))
  }

  const toggleCam = () => {
    const lk = roomRef.current
    if (!lk) return
    const next = !camOn
    setCamOn(next)
    void lk.localParticipant
      .setCameraEnabled(next)
      .catch(() => setCamOn(!next))
      .then(() => {
        if (!next) localRef.current?.replaceChildren()
      })
  }

  const live = phase === "connected" || phase === "reconnecting"
  const busy = phase === "connecting"

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#141922]">Video test</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#4f4f4f]">
          Join a throwaway room on the video server, without a booking. Open this page in a second tab or on
          a phone, use the same room name, and join from both to check that you can see and hear each other.
          To try a live stream, join one tab as the host and the others as viewers. The room is always named{" "}
          <code className="rounded bg-gray-100 px-1">test-…</code>, so it can never be a real visit.
        </p>
      </div>

      {!live && (
        <form
          className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault()
            void join()
          }}
        >
          <label className="text-sm font-medium text-[#141922]">
            Room
            <Input
              value={room}
              onChange={(event) => setRoom(event.target.value)}
              placeholder="video"
              maxLength={40}
              disabled={busy}
              className="mt-1"
            />
          </label>
          <label className="text-sm font-medium text-[#141922]">
            Your name
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={user?.fullName || "Test user"}
              maxLength={40}
              disabled={busy}
              className="mt-1"
            />
          </label>
          <label className="text-sm font-medium text-[#141922]">
            Join as
            <select
              value={side}
              onChange={(event) => setSide(event.target.value as Side)}
              disabled={busy}
              className="mt-1 h-9 w-full rounded-md border border-gray-200 bg-white px-3 text-sm"
            >
              <optgroup label="1:1 call">
                <option value="client">Client</option>
                <option value="professional">Professional (can remove people)</option>
              </optgroup>
              <optgroup label="Live stream">
                <option value="host">Host (sends video)</option>
                <option value="viewer">Viewer (watch only)</option>
              </optgroup>
            </select>
          </label>
          <div className="sm:col-span-3">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Video className="size-4" aria-hidden="true" />}
              {busy ? "Connecting…" : "Join test room"}
            </Button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </p>
      )}

      {live && joined && (
        <div className="space-y-4">
          <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 text-sm">
            <div>
              <dt className="text-xs text-[#656f80]">Status</dt>
              <dd
                className={cn(
                  "font-semibold",
                  phase === "connected" ? "text-emerald-700" : "text-amber-700",
                )}
              >
                {PHASE_LABEL[phase]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#656f80]">Server</dt>
              <dd className="font-medium">{joined.host}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#656f80]">Room</dt>
              <dd className="font-medium">{joined.roomName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#656f80]">You are</dt>
              <dd className="font-medium">{joined.identity}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#656f80]">Others in the room</dt>
              <dd className="font-medium">{others}</dd>
            </div>
          </dl>

          <div className="relative aspect-video max-w-3xl overflow-hidden rounded-2xl bg-[#10141a]">
            <div ref={remoteRef} className="h-full w-full" />
            {others === 0 && (
              <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/70">
                {joined.side === "viewer"
                  ? `Waiting for the host to start in ${joined.roomName}…`
                  : joined.side === "host"
                    ? `Live in ${joined.roomName}. Waiting for viewers to join…`
                    : `Waiting for someone else to join ${joined.roomName}…`}
              </p>
            )}
            {joined.side !== "viewer" && (
              <div
                ref={localRef}
                aria-label="Your camera"
                className="absolute bottom-3 right-3 h-24 w-36 overflow-hidden rounded-xl border border-white/20 bg-black/60"
              />
            )}
          </div>

          <div className="flex gap-2">
            {joined.side !== "viewer" && (
              <>
                <Button type="button" variant="outline" onClick={toggleMic} aria-pressed={!micOn}>
                  {micOn ? <Mic className="size-4" aria-hidden="true" /> : <MicOff className="size-4" aria-hidden="true" />}
                  {micOn ? "Mute" : "Unmute"}
                </Button>
                <Button type="button" variant="outline" onClick={toggleCam} aria-pressed={!camOn}>
                  {camOn ? <Video className="size-4" aria-hidden="true" /> : <VideoOff className="size-4" aria-hidden="true" />}
                  {camOn ? "Camera off" : "Camera on"}
                </Button>
              </>
            )}
            <Button type="button" variant="destructive" onClick={leave}>
              <PhoneOff className="size-4" aria-hidden="true" />
              Leave
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
