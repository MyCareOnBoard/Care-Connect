import { useCallback, useEffect, useRef, useState } from "react"
// Types only. The SDK itself is imported dynamically below — see the note on the effect.
import type { Room } from "livekit-client"
import { Maximize2, Mic, MicOff, Minus, PhoneOff, Video, VideoOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  CallClientRecordsButton,
  CallFollowUpButton,
  CallRecordButton,
} from "@/components/professional/CallRecordButton"
import { getInitials } from "@/lib/utils"
import { getAuthErrorMessage } from "@/utils/auth"
import { getVideoRoom } from "@/utils/careconnect/services/telehealthService"
import type { TelehealthBooking } from "@/utils/careconnect/types"

/** What the participant is told about the connection, in the order it normally moves. */
type CallState = "connecting" | "connected" | "reconnecting"

/**
 * Why a remote tile has no picture. Two different situations that look identical on screen
 * and must not be described identically: "Camera off" is wrong and mildly alarming when
 * what actually happened is that the connection got too weak to carry video.
 */
type VideoOffReason = "camera" | "quality"

/**
 * What we track about someone else in the call.
 *
 * Held in state rather than read off the SDK's participant objects on render, because those
 * objects mutate in place and React does not re-render for that: the camera going off
 * changes the participant, and only an event handler writing to state can make the screen
 * follow.
 */
type RemoteStream = {
  streamId: string
  /** The display name the server put in their token, if any. */
  name: string
  /** Null while video is flowing. */
  videoOff: VideoOffReason | null
}

/**
 * Turn an SDK or browser error into something a participant can act on.
 *
 * The raw messages are written for developers, and the failures that actually happen in the
 * field — a blocked camera permission, an expired token, a server that cannot be reached —
 * each need the *user* to do something specific. Errors are recognised by their `name` and
 * `reason` rather than by class, because the SDK is loaded lazily and the class is not
 * available where this runs. Anything unrecognised falls through to its own message rather
 * than being flattened into "something went wrong", which is easier to report.
 */
function callErrorMessage(
  error: { name?: string; message?: string; reason?: number; status?: number } | undefined,
): string {
  switch (error?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "Your browser blocked access to the microphone or camera. Allow it in the address bar, then rejoin."
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No microphone or camera was found on this device."
    case "NotReadableError":
    case "TrackStartError":
      return "Your microphone or camera is being used by another app. Close it, then rejoin."
    case "ConnectionError":
      // reason 0 is NotAllowed: the server refused the token, which here means it expired.
      if (error.reason === 0 || error.status === 401 || error.status === 403) {
        return "This call link has expired. Close this and rejoin from the booking."
      }
      return "Couldn't reach the call server. Check your connection and rejoin."
    default:
      return error?.message || "The call ended unexpectedly."
  }
}

/** True for the device errors where carrying on without video is the right response. */
function isCameraUnavailable(error: { name?: string } | undefined): boolean {
  return (
    error?.name === "NotAllowedError" ||
    error?.name === "PermissionDeniedError" ||
    error?.name === "NotFoundError" ||
    error?.name === "DevicesNotFoundError" ||
    error?.name === "NotReadableError" ||
    error?.name === "TrackStartError"
  )
}

/**
 * Video call for a booking, on our own LiveKit server.
 *
 * Replaces the Vonage embed. The server hands this component a room address and a token and
 * nothing else; every control on this screen is ours to draw. It is kept deliberately
 * minimal for a 1:1 clinical visit: the other party, your own preview, mic and camera,
 * leave. No chat, no screen share, no participant list, because nothing in a telehealth
 * visit needs them and each one is another surface to get wrong.
 *
 * Two choices here are about bandwidth, which is what the media server bills for and what
 * many of our users' connections are short of: video is capped at a modest bitrate and sent
 * at several quality levels so a weak link steps down instead of freezing, and a camera that
 * cannot start leaves the call going with audio only rather than failing it.
 *
 * The room is named from the booking, so rejoining needs nothing but a fresh token.
 */
export function VideoCallFrame({
  booking,
  canManage,
  compact = false,
  onToggleCompact,
  onWriteRecord,
  onProposeFollowUp,
  onViewRecords,
  onLeave,
}: {
  booking: TelehealthBooking
  /** True for the professional/agency side, which is the side that documents the visit. */
  canManage: boolean
  /**
   * Render as a thumbnail rather than a full screen.
   *
   * A prop rather than a separate component, and toggled without remounting anything,
   * because remounting is exactly what minimizing must not do: the room and its tracks live
   * in this component's refs, so a second instance would tear down the call it is meant to
   * preserve.
   */
  compact?: boolean
  /** Omitted where there is nowhere to minimize to, which hides the control. */
  onToggleCompact?: () => void
  onWriteRecord?: (booking: TelehealthBooking) => void
  /** Arrange the next visit without leaving the call. */
  onProposeFollowUp?: (booking: TelehealthBooking) => void
  /**
   * Open the client's record history. Expected to minimize the call before navigating —
   * the frame does not navigate itself, so whoever owns the call decides what surviving a
   * route change means.
   */
  onViewRecords?: (booking: TelehealthBooking) => void
  /** Called when the participant leaves, or is disconnected with no way back. */
  onLeave: () => void
}) {
  const bookingId = booking.id
  const publisherName = (canManage ? booking.professionalName : booking.clientName) || undefined
  const remoteRef = useRef<HTMLDivElement>(null)
  const localRef = useRef<HTMLDivElement>(null)
  const roomRef = useRef<Room | null>(null)
  const onLeaveRef = useRef(onLeave)
  onLeaveRef.current = onLeave

  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [audioBlocked, setAudioBlocked] = useState(false)
  const [state, setState] = useState<CallState>("connecting")
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([])
  const [micOn, setMicOn] = useState(true)
  const [cameraOn, setCameraOn] = useState(true)

  useEffect(() => {
    // Guards the whole async path: the dialog can close mid-connect, and StrictMode runs
    // this effect twice in development. Without it the second run leaves a live room
    // publishing from a component nobody is looking at.
    let cancelled = false
    // Held here so cleanup clears the same elements this run filled, not whatever the refs
    // point at by then.
    const remoteContainer = remoteRef.current
    const localContainer = localRef.current

    const connect = async () => {
      try {
        // The client SDK is large, and this is the only screen that needs it — a static
        // import pulls it into the chunk behind the schedule, making every professional
        // download a video stack to look at their day. Loaded in parallel with the token
        // request so the split costs no extra wait.
        const [access, sdk] = await Promise.all([getVideoRoom(bookingId), import("livekit-client")])
        const { Room, RoomEvent, Track, DisconnectReason, VideoPresets } = sdk
        const remoteEl = remoteRef.current
        const localEl = localRef.current
        if (cancelled || !remoteEl || !localEl) return

        const room = new Room({
          // Only subscribe to the quality the tile can actually show, and stop sending
          // layers nobody is receiving. Both save the server's outbound bandwidth.
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: { resolution: VideoPresets.h720.resolution },
          audioCaptureDefaults: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          publishDefaults: {
            // The ceiling for the top layer. A 720p face-and-shoulders picture looks fine at
            // this rate; more would only spend bandwidth on detail nobody needs.
            videoEncoding: { maxBitrate: 900_000, maxFramerate: 24 },
            // Lower layers the server can fall back to when the other side's link is weak.
            videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
            dtx: true,
            red: true,
          },
        })
        roomRef.current = room

        // Rebuild the list of other participants from the room. Simpler and safer than
        // patching it event by event: every event below that could change what the screen
        // shows just calls this.
        const refreshRemote = () => {
          if (cancelled) return
          const next: RemoteStream[] = []
          room.remoteParticipants.forEach((participant) => {
            const camera = participant.getTrackPublication(Track.Source.Camera)
            let videoOff: VideoOffReason | null = null
            if (!camera || camera.isMuted) {
              videoOff = "camera"
            } else if (
              camera.isSubscribed &&
              camera.videoTrack?.streamState === Track.StreamState.Paused
            ) {
              // Subscribed and unmuted but not flowing: the server paused it because the
              // connection cannot carry it, which is not the same as the camera being off.
              videoOff = "quality"
            }
            next.push({
              streamId: participant.sid,
              name: participant.name || "",
              videoOff,
            })
          })
          setRemoteStreams(next)
        }

        const attachLocalPreview = () => {
          if (cancelled) return
          const track = room.localParticipant.getTrackPublication(Track.Source.Camera)?.videoTrack
          localEl.replaceChildren()
          if (!track) return
          const el = track.attach()
          // Only the local preview is mirrored — it is your own reflection, and an
          // unmirrored one reads as reversed. The remote tile must not be.
          el.style.cssText = "width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"
          localEl.appendChild(el)
        }

        room
          .on(RoomEvent.TrackSubscribed, (track) => {
            if (cancelled) return
            const el = track.attach()
            if (track.kind === Track.Kind.Video) {
              el.style.cssText = "width:100%;height:100%;object-fit:cover"
            }
            // Audio elements are appended too: an element outside the document can be
            // refused by the browser's autoplay rules, and is easy to lose track of.
            remoteEl.appendChild(el)
            refreshRemote()
          })
          .on(RoomEvent.TrackUnsubscribed, (track) => {
            track.detach().forEach((el) => el.remove())
            refreshRemote()
          })
          .on(RoomEvent.TrackMuted, refreshRemote)
          .on(RoomEvent.TrackUnmuted, refreshRemote)
          .on(RoomEvent.TrackPublished, refreshRemote)
          .on(RoomEvent.TrackUnpublished, refreshRemote)
          .on(RoomEvent.TrackStreamStateChanged, refreshRemote)
          .on(RoomEvent.ParticipantConnected, refreshRemote)
          .on(RoomEvent.ParticipantDisconnected, refreshRemote)
          .on(RoomEvent.LocalTrackPublished, attachLocalPreview)
          .on(RoomEvent.LocalTrackUnpublished, attachLocalPreview)
          // The SDK reconnects on its own, so these two only change what the user is told.
          .on(RoomEvent.Reconnecting, () => {
            if (!cancelled) setState("reconnecting")
          })
          .on(RoomEvent.Reconnected, () => {
            if (!cancelled) setState("connected")
          })
          .on(RoomEvent.AudioPlaybackStatusChanged, () => {
            if (!cancelled) setAudioBlocked(!room.canPlaybackAudio)
          })
          .on(RoomEvent.Disconnected, (reason) => {
            // Our own cleanup disconnect also lands here; `cancelled` is already set by
            // then, so it cannot fire a leave for a component that is unmounting anyway.
            if (cancelled) return
            if (
              reason === DisconnectReason.CLIENT_INITIATED ||
              reason === DisconnectReason.PARTICIPANT_REMOVED ||
              reason === DisconnectReason.ROOM_DELETED
            ) {
              onLeaveRef.current()
              return
            }
            setError("The connection to the call was lost.")
          })

        await room.connect(access.serverUrl, access.token)
        if (cancelled) {
          void room.disconnect()
          return
        }
        setState("connected")
        refreshRemote()

        // The microphone is the call; the camera is a bonus. A refused or missing microphone
        // ends the join with a message, but a camera that will not start leaves the call
        // going with audio only, which on a weak connection is often the better call anyway.
        await room.localParticipant.setMicrophoneEnabled(true)
        if (cancelled) return
        try {
          await room.localParticipant.setCameraEnabled(true)
        } catch (cameraError) {
          if (cancelled) return
          if (!isCameraUnavailable(cameraError as { name?: string })) throw cameraError
          setCameraOn(false)
          setNotice("Your camera isn't available, so you've joined with audio only.")
        }
        attachLocalPreview()
        setAudioBlocked(!room.canPlaybackAudio)
      } catch (requestError) {
        if (cancelled) return
        // Two error shapes arrive here: an axios rejection from /video-room, and an SDK or
        // browser error from connect or the devices. The latter carries a `name`, which is
        // what makes the actionable messages above possible.
        const name = (requestError as { name?: string } | undefined)?.name
        const isAxios = (requestError as { isAxiosError?: boolean } | undefined)?.isAxiosError
        setError(
          !isAxios && typeof name === "string" && name !== "Error"
            ? callErrorMessage(requestError as { name: string; message?: string })
            : getAuthErrorMessage(requestError),
        )
      }
    }

    void connect()

    return () => {
      cancelled = true
      // Disconnecting stops our tracks and drops every subscription with them, so nothing
      // has to be unpublished by hand. The tracked participants are reset so a rejoin does
      // not start out believing the other side is already here.
      const room = roomRef.current
      roomRef.current = null
      if (room) {
        room.removeAllListeners()
        void room.disconnect()
      }
      remoteContainer?.replaceChildren()
      localContainer?.replaceChildren()
      setRemoteStreams([])
    }
  }, [bookingId, publisherName])

  const toggleMic = useCallback(() => {
    const room = roomRef.current
    if (!room) return
    setMicOn((on) => {
      void room.localParticipant.setMicrophoneEnabled(!on).catch(() => setMicOn(on))
      return !on
    })
  }, [])

  const toggleCamera = useCallback(() => {
    const room = roomRef.current
    if (!room) return
    setCameraOn((on) => {
      void room.localParticipant
        .setCameraEnabled(!on)
        .then(() => setNotice(null))
        .catch(() => {
          // Turning the camera on can fail where turning it off cannot: the permission may
          // still be blocked. Put the button back and say why.
          setCameraOn(on)
          setNotice("Your camera isn't available. Check your browser's permissions.")
        })
      return !on
    })
  }, [])

  const startAudio = useCallback(() => {
    void roomRef.current?.startAudio().then(() => setAudioBlocked(false))
  }, [])

  if (error) {
    return (
      <div
        className={`flex flex-1 flex-col items-center justify-center gap-3 bg-[#1f2430] text-center ${
          compact ? "px-3 py-4" : "gap-4 px-6 py-16"
        }`}
      >
        <p className={compact ? "text-xs text-white/80" : "text-sm text-white/80"}>{error}</p>
        {compact ? (
          <button
            type="button"
            onClick={onLeave}
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            Close
          </button>
        ) : (
          <Button type="button" variant="outline" onClick={onLeave}>
            Back to booking
          </Button>
        )}
      </div>
    )
  }

  const otherParty =
    (canManage ? booking.clientName : booking.professionalName) || "Care Connect user"
  const selfName = publisherName || "You"

  // Only meaningful for the 1:1 visit this screen is built for: with one remote stream the
  // whole area belongs to that person, so the placeholder can cover it. A third party would
  // make "whose camera is off" ambiguous, and the SDK's own per-tile handling is left to it.
  const soleRemote = remoteStreams.length === 1 ? remoteStreams[0] : null
  const remoteVideoOff = soleRemote?.videoOff ?? null

  // A 44px control is a comfortable touch target and far too big for a 256px tile; both
  // sizes are named once here so the buttons below stay readable.
  const controlSize = compact ? "size-8" : "size-11"
  const iconSize = compact ? "size-3.5" : "size-4"

  return (
    <>
      <div className="relative flex-1 overflow-hidden bg-[#1f2430]">
        {/* The remote stream is subscribed straight into this element. A grid rather than a
            single slot so a third party joining lays out instead of stacking. */}
        <div
          ref={remoteRef}
          className={`grid h-full w-full ${remoteStreams.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
        />

        {/* Three states share this spot, and they are genuinely different situations: not
            connected yet, connected but alone, and connected to someone whose camera is
            off. The last one used to be an unexplained black rectangle — the same avatar
            the waiting state uses says who is there and that the call is fine. */}
        {(remoteStreams.length === 0 || remoteVideoOff) && (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center bg-[#1f2430] px-3 text-center ${
              compact ? "gap-2" : "gap-4"
            }`}
          >
            <span
              className={`flex items-center justify-center rounded-full bg-[#00b4b8] font-semibold text-white ${
                compact ? "size-10 text-sm" : "size-20 text-xl"
              }`}
            >
              {getInitials(soleRemote?.name || otherParty)}
            </span>
            {remoteVideoOff ? (
              <div className="max-w-full">
                <p
                  className={`truncate font-semibold text-white ${compact ? "text-xs" : "text-base"}`}
                >
                  {soleRemote?.name || otherParty}
                </p>
                <p className={`mt-1 text-white/60 ${compact ? "text-[11px]" : "text-sm"}`}>
                  {remoteVideoOff === "camera"
                    ? "Camera off"
                    : compact
                      ? "Weak connection"
                      : "Video paused — the connection is weak"}
                </p>
              </div>
            ) : (
              <p className={`text-white/70 ${compact ? "text-[11px]" : "text-sm"}`}>
                {state === "connecting"
                  ? "Connecting…"
                  : compact
                    ? "Waiting…"
                    : `Waiting for ${otherParty} to join…`}
              </p>
            )}
          </div>
        )}

        {/* Who you are looking at, while you can see them. Top-left keeps it clear of the
            reconnect pill at top-centre and the self-view at bottom-right; it is suppressed
            when the placeholder is up, since that already names them in full. */}
        {soleRemote && !remoteVideoOff && (
          <p className="absolute left-3 top-3 z-20 max-w-[60%] truncate rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {soleRemote.name || otherParty}
          </p>
        )}

        {state === "reconnecting" && (
          <p className="absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-[#d8442a] px-3 py-1 text-xs font-semibold text-white shadow-lg">
            Reconnecting…
          </p>
        )}

        {/* Two things the participant has to be told that are not errors: they are in the
            call without video, or the browser is holding back the other side's sound until
            they tap. Kept out of the way of the reconnect pill, and dropped from the
            thumbnail where there is no room to read them. */}
        {!compact && notice && state !== "reconnecting" && (
          <p className="absolute left-1/2 top-3 z-20 max-w-[90%] -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-center text-xs text-white backdrop-blur-sm">
            {notice}
          </p>
        )}
        {audioBlocked && (
          <button
            type="button"
            onClick={startAudio}
            className={`absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#00b4b8] font-semibold text-white shadow-lg ${
              compact ? "top-2 px-2 py-1 text-[11px]" : "top-14 px-4 py-2 text-sm"
            }`}
          >
            {compact ? "Sound" : "Tap to turn on sound"}
          </button>
        )}

        {/* Own preview, corner-pinned and small: it is a check that you are on camera, not
            something to watch. With the camera off the video element is hidden rather than
            removed — destroying it would drop the published stream — and the tile names you
            instead, so it reads as "you, camera off" rather than as a dead black square. */}
        <div
          className={`absolute bottom-3 right-3 z-10 overflow-hidden rounded-xl bg-[#2a3040] ring-1 ring-white/15 ${
            // Hidden rather than unmounted in the thumbnail: there is no room for it, but
            // the publisher's video element lives in here and removing it would stop
            // publishing — the other party would watch you disappear as you minimized.
            compact ? "invisible h-px w-px" : "h-24 w-32 sm:h-28 sm:w-44"
          }`}
        >
          <div ref={localRef} className={`h-full w-full ${cameraOn ? "" : "invisible"}`} />
          {!cameraOn && !compact && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-2">
              <span className="flex size-9 items-center justify-center rounded-full bg-[#00b4b8] text-xs font-semibold text-white">
                {getInitials(selfName)}
              </span>
              <span className="max-w-full truncate text-[11px] text-white/70">You</span>
            </div>
          )}
        </div>
      </div>

      <div
        className={`flex flex-wrap items-center justify-center bg-black ${
          compact ? "gap-1.5 px-2 py-2" : "gap-3 px-4 py-3"
        }`}
      >
        <button
          type="button"
          onClick={toggleMic}
          aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
          aria-pressed={!micOn}
          className={`${controlSize} flex items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 ${
            micOn ? "bg-white/10 hover:bg-white/20" : "bg-[#d8442a]"
          }`}
        >
          {micOn ? <Mic className={iconSize} /> : <MicOff className={iconSize} />}
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          aria-label={cameraOn ? "Turn off camera" : "Turn on camera"}
          aria-pressed={!cameraOn}
          className={`${controlSize} flex items-center justify-center rounded-full text-white transition-transform hover:scale-105 active:scale-95 ${
            cameraOn ? "bg-white/10 hover:bg-white/20" : "bg-[#d8442a]"
          }`}
        >
          {cameraOn ? <Video className={iconSize} /> : <VideoOff className={iconSize} />}
        </button>

        {/* Documenting while the visit is happening — the reason this frame carries controls
            of its own rather than handing the whole strip to the call. Dropped from the
            thumbnail: both open a dialog that would cover the tile you just shrank, and
            expanding first is one click either way. */}
        {!compact && canManage && onWriteRecord && (
          <CallRecordButton booking={booking} onWriteRecord={onWriteRecord} />
        )}
        {!compact && canManage && onProposeFollowUp && (
          <CallFollowUpButton booking={booking} onProposeFollowUp={onProposeFollowUp} />
        )}
        {!compact && canManage && onViewRecords && (
          <CallClientRecordsButton booking={booking} onViewRecords={onViewRecords} />
        )}

        {onToggleCompact && (
          <button
            type="button"
            onClick={onToggleCompact}
            aria-label={compact ? "Expand the call" : "Minimize the call and keep it running"}
            title={
              compact ? "Expand the call" : "Minimize — the call keeps running as you move around"
            }
            className={`${controlSize} flex items-center justify-center rounded-full bg-white/10 text-white transition-transform hover:scale-105 hover:bg-white/20 active:scale-95`}
          >
            {compact ? <Maximize2 className={iconSize} /> : <Minus className={iconSize} />}
          </button>
        )}

        <button
          type="button"
          onClick={onLeave}
          aria-label="End call"
          className={`${controlSize} flex items-center justify-center rounded-full bg-[#ff3e66] text-white transition-transform hover:scale-105 active:scale-95`}
        >
          <PhoneOff className={iconSize} />
        </button>
      </div>
    </>
  )
}
