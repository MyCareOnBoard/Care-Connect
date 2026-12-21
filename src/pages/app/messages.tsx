import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { collection, limit as fsLimit, onSnapshot, orderBy, query, where, type DocumentData } from "firebase/firestore"
import { CheckCheck, ChevronLeft, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ChatThread, type ChatMessage } from "@/components/app/ChatThread"
import { SwipeRow } from "@/components/app/SwipeRow"
import { db } from "@/lib/firestore"
import { cn, getInitials } from "@/lib/utils"
import { getAuthErrorMessage, useAuthUser } from "@/utils/auth"
import { toDate } from "@/utils/careconnect/types"
import {
  deleteConversation,
  getConversation,
  markRead,
  sendMessage,
  startConversation,
  uploadMessageAttachment,
  type CareConnectConversation,
} from "@/utils/careconnect/services/messagesService"

const CONVERSATIONS = "careconnectConversations"
const AVATAR_COLORS = ["bg-[#00b4b8]", "bg-[#0d8de0]", "bg-[#ffc95c]", "bg-[#a782d8]", "bg-[#10ad58]", "bg-[#ff3e66]"]
const colorFor = (id: string) => AVATAR_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length]

/**
 * Deleting a conversation is per-participant and lives on the document as
 * `deletedFor.<uid>` (see the backend's conversation.schema.js). The list and the message
 * thread both come from live Firestore snapshots rather than the REST list, so the same
 * clearance rule has to be applied here too — server-side filtering alone wouldn't reach
 * the live view.
 */
function clearedAtMillis(data: DocumentData | undefined, uid: string): number {
  return toDate((data?.deletedFor?.[uid] ?? null) as never)?.getTime() ?? 0
}

/** Hidden only while nothing has been said since this user cleared the thread. */
function isClearedFor(data: DocumentData, uid: string): boolean {
  const clearedAt = clearedAtMillis(data, uid)
  if (!clearedAt) return false
  return (toDate(data.lastMessageAt as never)?.getTime() ?? 0) <= clearedAt
}

function formatTime(value: unknown): string {
  const date = toDate(value as never)
  if (!date) return ""
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
}

/** Map a live conversation doc to the UI shape (participant from denormalized details). */
function mapConversationDoc(id: string, data: DocumentData, myUid: string): CareConnectConversation {
  const participantIds: string[] = data.participantIds || []
  const otherUid = participantIds.find((pid) => pid !== myUid)
  const details = otherUid ? (data.participantDetails || {})[otherUid] : null
  return {
    id,
    participantIds,
    participant: otherUid
      ? { uid: otherUid, name: details?.name || "Care Connect user", photo: details?.photo ?? null, subtitle: details?.subtitle ?? null }
      : null,
    lastMessage: data.lastMessage ?? null,
    lastMessageAt: data.lastMessageAt ?? null,
    unread: (data.unreadCount && data.unreadCount[myUid]) || 0,
  }
}

/**
 * Whether the other person has read everything in the thread. The conversation keeps an
 * unread count per participant, and theirs drops to zero when they open it — so a zero
 * there means your latest message has been seen. Undefined when the count is not there.
 */
function otherHasRead(data: DocumentData, myUid: string): boolean | undefined {
  const otherUid = ((data.participantIds || []) as string[]).find((pid) => pid !== myUid)
  const count = otherUid ? data.unreadCount?.[otherUid] : undefined
  return typeof count === "number" ? count === 0 : undefined
}

function MessagesSkeleton() {
  return (
    <div className="flex h-[calc(100vh-72px-var(--app-bottom-inset,0px))] gap-4 p-5 sm:p-8">
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="w-full h-10" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
      <Skeleton className="flex-1 hidden rounded-xl sm:block" />
    </div>
  )
}

export default function MessagesPage() {
  const { user } = useAuthUser()
  const myUid = user?.uid
  const [searchParams] = useSearchParams()
  const toUid = searchParams.get("to")

  const [conversations, setConversations] = useState<CareConnectConversation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  // Which conversation's messages have arrived; anything else is still loading.
  const [loadedThreadId, setLoadedThreadId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Below lg, list and chat are mutually exclusive full-screen views; at lg+ both show side-by-side regardless.
  const [mobileView, setMobileView] = useState<"list" | "chat">("list")
  const [conversationSearch, setConversationSearch] = useState("")
  // Clearance instant per conversation. A thread that resurfaced after being cleared is
  // back in the list, but the messages from before the clear must stay gone.
  const [clearedByConversation, setClearedByConversation] = useState<Record<string, number>>({})
  // Per conversation: has the other person read it all? Drives "Seen" under your last message.
  const [seenByConversation, setSeenByConversation] = useState<Record<string, boolean | undefined>>({})
  const handledToRef = useRef(false)
  // Conversations whose other participant has turned messages off.
  const [blocked, setBlocked] = useState<Record<string, boolean>>({})

  // The server still refuses the send if this check fails, so a failure leaves the composer on.
  const checkCanSend = useCallback((id: string) => {
    getConversation(id)
      .then((conversation) => setBlocked((prev) => ({ ...prev, [id]: conversation.canSend === false })))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    if (selectedId) checkCanSend(selectedId)
  }, [selectedId, checkCanSend])

  const openConversation = (id: string) => {
    setSelectedId(id)
    setMobileView("chat")
  }

  const mapMessage = useCallback(
    (id: string, m: DocumentData): ChatMessage => ({
      id,
      from: m.senderId === myUid ? "me" : "them",
      text: m.content || "",
      time: formatTime(m.createdAt),
      sentAt: toDate(m.createdAt as never),
      attachments: m.attachments,
    }),
    [myUid],
  )

  // Live conversation list (Firestore onSnapshot).
  useEffect(() => {
    if (!myUid) return
    const q = query(
      collection(db, CONVERSATIONS),
      where("participantIds", "array-contains", myUid),
      orderBy("updatedAt", "desc"),
      fsLimit(50),
    )
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setClearedByConversation(
          Object.fromEntries(
            snapshot.docs
              .map((doc) => [doc.id, clearedAtMillis(doc.data(), myUid)] as const)
              .filter(([, cleared]) => cleared > 0),
          ),
        )
        setSeenByConversation(
          Object.fromEntries(snapshot.docs.map((doc) => [doc.id, otherHasRead(doc.data(), myUid)])),
        )
        const list = snapshot.docs
          .filter((doc) => !isClearedFor(doc.data(), myUid))
          .map((doc) => mapConversationDoc(doc.id, doc.data(), myUid))
        setConversations(list)
        setSelectedId((prev) => prev ?? list[0]?.id ?? null)
        setLoading(false)
      },
      (error) => {
        console.error("conversations subscription error:", error)
        setLoading(false)
      },
    )
    return () => unsubscribe()
  }, [myUid])

  // Deep-link: open/create a DM with ?to=<uid> (write via backend; the snapshot then shows it).
  useEffect(() => {
    if (!myUid || !toUid || handledToRef.current) return
    handledToRef.current = true
    ;(async () => {
      try {
        const conv = await startConversation(toUid)
        openConversation(conv.id)
      } catch (error) {
        toast.error(getAuthErrorMessage(error))
      }
    })()
  }, [myUid, toUid])

  // Live messages for the selected conversation; mark it read on open.
  useEffect(() => {
    if (!myUid || !selectedId) {
      setMessages([])
      return
    }
    markRead(selectedId).catch(() => undefined)
    const q = query(
      collection(db, CONVERSATIONS, selectedId, "messages"),
      where("participantIds", "array-contains", myUid),
      orderBy("createdAt", "desc"),
      fsLimit(50),
    )
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const cleared = clearedByConversation[selectedId] ?? 0
        const msgs = snapshot.docs
          .filter(
            (doc) =>
              !cleared || (toDate(doc.data().createdAt as never)?.getTime() ?? 0) > cleared,
          )
          .map((doc) => mapMessage(doc.id, doc.data()))
          .reverse()
        setMessages(msgs)
        setLoadedThreadId(selectedId)
        // A message may have arrived for the open thread — clear its unread.
        markRead(selectedId).catch(() => undefined)
      },
      (error) => console.error("messages subscription error:", error),
    )
    return () => unsubscribe()
  }, [myUid, selectedId, mapMessage, clearedByConversation])

  if (loading) return <MessagesSkeleton />

  const selected = conversations.find((conversation) => conversation.id === selectedId) ?? null

  // The snapshot already excludes cleared threads.
  const activeConversations = conversations
  const visibleConversations = conversationSearch
    ? activeConversations.filter((conversation) => {
        const term = conversationSearch.toLowerCase()
        return (
          (conversation.participant?.name || "").toLowerCase().includes(term) ||
          (conversation.lastMessage || "").toLowerCase().includes(term)
        )
      })
    : activeConversations

  const handleDeleteConversation = async (id: string) => {
    if (!myUid) return
    if (
      !window.confirm(
        "Delete this conversation? It will be removed from your list. The other person keeps their copy.",
      )
    )
      return
    try {
      await deleteConversation(id)
      // The conversations snapshot drops it once `deletedFor` lands.
      if (selectedId === id) {
        setSelectedId(null)
        setMobileView("list")
      }
      toast.success("Conversation deleted")
    } catch (error) {
      toast.error(getAuthErrorMessage(error))
    }
  }

  // A failed send keeps what was written: the error carries a Retry that sends it again, to
  // the same conversation even if another one has been opened since.
  const handleSend = async (text: string, conversationId = selectedId) => {
    if (!conversationId) return
    try {
      await sendMessage(conversationId, { content: text })
      // Rendered by the messages onSnapshot.
    } catch (error) {
      checkCanSend(conversationId)
      toast.error("Couldn't send your message", {
        description: getAuthErrorMessage(error),
        action: { label: "Retry", onClick: () => void handleSend(text, conversationId) },
      })
    }
  }

  const handleAttach = async (file: File, conversationId = selectedId) => {
    if (!conversationId) return
    try {
      const url = await uploadMessageAttachment(file)
      const type = file.type.startsWith("image/") ? "image" : "file"
      await sendMessage(conversationId, { attachments: [{ type, url, name: file.name }] })
    } catch (error) {
      checkCanSend(conversationId)
      toast.error(`Couldn't send ${file.name}`, {
        description: getAuthErrorMessage(error),
        action: { label: "Retry", onClick: () => void handleAttach(file, conversationId) },
      })
    }
  }

  return (
    <div
      className={cn(
        "animate-fade-in-up flex h-[calc(100vh-72px-var(--app-bottom-inset,0px))] flex-col lg:flex-row lg:gap-4 lg:p-8",
        mobileView === "chat" ? "gap-0 p-0" : "gap-4 p-5 sm:p-8"
      )}
    >
      <aside
        className={cn(
          "w-full shrink-0 flex-col overflow-hidden border-white/60 bg-white/80 backdrop-blur-md lg:flex lg:max-w-sm lg:rounded-2xl lg:border lg:shadow-[0_4px_20px_rgba(16,20,26,0.05)]",
          mobileView === "chat" ? "hidden" : "flex rounded-2xl border shadow-[0_4px_20px_rgba(16,20,26,0.05)]"
        )}
      >
        <div className="relative p-4 pb-3">
          <Search className="absolute left-7 top-1/2 size-4 -translate-y-1/2 text-[#8a8f98]" />
          <Input
            value={conversationSearch}
            onChange={(event) => setConversationSearch(event.target.value)}
            placeholder="Search here"
            className="border-[#e2e2e2] bg-white pl-9 shadow-[0_1px_4px_rgba(16,20,26,0.04)]"
          />
        </div>

        <div className="flex-1 min-h-0 px-2 pb-2 space-y-1 overflow-y-auto">
          {activeConversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-[#657080]">No conversations yet.</p>
          ) : visibleConversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-[#657080]">No conversations match your search.</p>
          ) : (
            visibleConversations.map((conversation) => {
              const name = conversation.participant?.name || "Care Connect user"
              return (
                // On phones: swipe left to delete, swipe right to mark it read.
                <SwipeRow
                  key={conversation.id}
                  left={{
                    label: "Delete",
                    icon: <Trash2 className="size-5" aria-hidden="true" />,
                    className: "bg-[#ff3e66]",
                    onAction: () => void handleDeleteConversation(conversation.id),
                  }}
                  right={
                    conversation.unread > 0
                      ? {
                          label: "Mark read",
                          icon: <CheckCheck className="size-5" aria-hidden="true" />,
                          className: "bg-[#00b4b8]",
                          onAction: () => {
                            markRead(conversation.id).catch(() => toast.error("Couldn't mark it read. Try again."))
                          },
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => openConversation(conversation.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl p-3 text-left transition-all duration-200",
                      conversation.id === selectedId
                        ? "bg-white shadow-[0_4px_14px_rgba(16,20,26,0.1)] hover:-translate-y-0.5 hover:bg-[#e0f7fa] active:bg-[#b2f5f8] cursor-pointer"
                        : "hover:-translate-y-0.5 hover:bg-[#e0f7fa] active:bg-[#b2f5f8] cursor-pointer transition-colors hover:shadow-[0_4px_12px_rgba(16,20,26,0.06)]"
                    )}
                  >
                    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-[0_2px_6px_rgba(16,20,26,0.15)]", colorFor(conversation.id))}>
                      {getInitials(name)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold truncate">{name}</p>
                        <span className="shrink-0 text-xs text-[#8a8f98]">{formatTime(conversation.lastMessageAt)}</span>
                      </div>
                      <p className="mt-1 truncate text-sm text-[#657080]">{conversation.lastMessage || "No messages yet"}</p>
                    </div>
                    {conversation.unread > 0 && (
                      <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#00b4b8] text-xs font-semibold text-white shadow-[0_2px_6px_rgba(0,180,184,0.4)]">
                        {conversation.unread}
                      </span>
                    )}
                  </button>
                </SwipeRow>
              )
            })
          )}
        </div>
      </aside>

      <main
        className={cn(
          "min-h-0 flex-1 overflow-hidden bg-white/80 backdrop-blur-md lg:block lg:rounded-2xl lg:border lg:border-white/60 lg:shadow-[0_4px_20px_rgba(16,20,26,0.05)]",
          mobileView === "list" ? "hidden" : "block"
        )}
      >
        {selected ? (
          <ChatThread
            // One thread per conversation: switching opens the new one at its latest message.
            key={selected.id}
            messages={loadedThreadId === selected.id ? messages : []}
            onSend={(text) => void handleSend(text)}
            onAttach={(file) => void handleAttach(file)}
            seen={seenByConversation[selected.id]}
            blockedReason={blocked[selected.id] ? "This person isn't accepting messages." : undefined}
            loading={loadedThreadId !== selected.id}
            className="h-full"
            header={
              <header className="flex items-center justify-between border-b border-[#eef1f3] bg-white/60 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Back to conversations"
                    onClick={() => setMobileView("list")}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full transition hover:bg-[#f2f6f8] hover:shadow-[0_2px_8px_rgba(16,20,26,0.08)] lg:hidden"
                  >
                    <ChevronLeft className="cursor-pointer size-5" />
                  </button>
                  <span className={cn("flex size-10 items-center justify-center rounded-full text-sm font-bold text-white shadow-[0_2px_6px_rgba(16,20,26,0.15)]", colorFor(selected.id))}>
                    {getInitials(selected.participant?.name || "?")}
                  </span>
                  <div>
                    <p className="font-bold">{selected.participant?.name || "Care Connect user"}</p>
                    <p className="text-sm text-[#657080]">{selected.participant?.subtitle || ""}</p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={() => void handleDeleteConversation(selected.id)}
                  className="flex size-9 items-center justify-center rounded-full text-[#ff3e66] transition hover:bg-[#fff1f4] hover:shadow-[0_2px_8px_rgba(16,20,26,0.08)]"
                >
                  <Trash2 className="size-5" />
                </button>
              </header>
            }
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#8a8f98]">
            Select a conversation to start messaging.
          </div>
        )}
      </main>
    </div>
  )
}
