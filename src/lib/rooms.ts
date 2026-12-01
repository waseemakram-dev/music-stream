import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  serverTimestamp,
  Timestamp,
  runTransaction,
} from "firebase/firestore";
import { auth, db } from "./firebase";

export type Role = "host" | "dj" | "listener";

export interface Track {
  videoId: string;
  title: string;
  thumbnail: string;
  author: string;
  addedBy: string;
  addedByName: string;
}

export interface CurrentTrack {
  videoId: string | null;
  title: string;
  thumbnail: string;
  author: string;
  /** 'playing' | 'paused' */
  status: "playing" | "paused";
  /** position (seconds) at updatedAt */
  position: number;
  updatedAt: Timestamp | null;
}

export interface Member {
  name: string;
  role: Role;
  lastSeen: Timestamp | null;
}

export interface RoomDoc {
  name: string;
  code: string;
  hostId: string;
  createdAt: Timestamp | null;
  current: CurrentTrack;
  queue: Track[];
  members: Record<string, Member>;
}

export class DuplicateTrackError extends Error {
  constructor() {
    super("This song is already playing or waiting in the queue.");
    this.name = "DuplicateTrackError";
  }
}

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function roomRef(code: string) {
  return doc(db, "rooms", code.toUpperCase());
}

/** Creates a room and returns its code. Retries on the rare code collision. */
export async function createRoom(
  uid: string,
  displayName: string,
  roomName: string
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error("Create an account before starting a room.");
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();
    const ref = roomRef(code);
    const snap = await getDoc(ref);
    if (snap.exists()) continue;
    const room: RoomDoc = {
      name: roomName.trim() || `${displayName}'s room`,
      code,
      hostId: uid,
      createdAt: serverTimestamp() as Timestamp,
      current: {
        videoId: null,
        title: "",
        thumbnail: "",
        author: "",
        status: "paused",
        position: 0,
        updatedAt: null,
      },
      queue: [],
      members: {
        [uid]: { name: displayName, role: "host", lastSeen: serverTimestamp() as Timestamp },
      },
    };
    await setDoc(ref, room);
    return code;
  }
  throw new Error("Could not create a room, please try again");
}

/** Adds/updates the caller's membership in a room. */
export async function joinRoom(code: string, uid: string, displayName: string) {
  const ref = roomRef(code);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Room not found — check the code");
  const data = snap.data() as RoomDoc;
  const role: Role = data.hostId === uid ? "host" : "listener";
  await updateDoc(ref, {
    [`members.${uid}`]: {
      name: displayName,
      role: data.members?.[uid]?.role ?? role,
      lastSeen: serverTimestamp(),
    },
  });
  return data;
}

/** Heartbeat so the member list can show who is online. */
export async function touchPresence(code: string, uid: string) {
  await updateDoc(roomRef(code), {
    [`members.${uid}.lastSeen`]: serverTimestamp(),
  }).catch(() => undefined);
}

/** Host/DJ: update the shared playback state. */
export async function setPlayback(
  code: string,
  patch: Partial<Pick<CurrentTrack, "status" | "position" | "videoId" | "title" | "thumbnail" | "author">>
) {
  const updates: Record<string, unknown> = { "current.updatedAt": serverTimestamp() };
  for (const [key, value] of Object.entries(patch)) {
    updates[`current.${key}`] = value;
  }
  await updateDoc(roomRef(code), updates);
}

/** Anyone can add to the queue. If nothing is playing, it becomes the current track (paused). */
export async function addTrackToQueue(code: string, track: Track) {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error("Create an account to add songs.");
  }
  const ref = roomRef(code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Room not found");
    const data = snap.data() as RoomDoc;
    const existingQueue = data.queue ?? [];
    if (
      data.current?.videoId === track.videoId ||
      existingQueue.some((item) => item.videoId === track.videoId)
    ) {
      throw new DuplicateTrackError();
    }

    if (!data.current?.videoId) {
      tx.update(ref, {
        // The first song becomes the current track; it must not also be queued.
        queue: existingQueue,
        current: {
          videoId: track.videoId,
          title: track.title,
          thumbnail: track.thumbnail,
          author: track.author,
          status: "paused",
          position: 0,
          updatedAt: serverTimestamp(),
        },
      });
    } else {
      tx.update(ref, { queue: [...existingQueue, track] });
    }
  });
}

/** Host/DJ: play a queued track right now (removes it from the queue). */
export async function playTrackNow(code: string, videoId: string) {
  const ref = roomRef(code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Room not found");
    const data = snap.data() as RoomDoc;
    const queue = [...(data.queue ?? [])];
    const idx = queue.findIndex((t) => t.videoId === videoId);
    const track = idx >= 0 ? queue.splice(idx, 1)[0] : undefined;
    tx.update(ref, {
      queue,
      current: {
        videoId,
        title: track?.title ?? "YouTube video",
        thumbnail:
          track?.thumbnail ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        author: track?.author ?? "",
        status: "playing",
        position: 0,
        updatedAt: serverTimestamp(),
      },
    });
  });
}

/** Host/DJ: remove a track from the queue. */
export async function removeFromQueue(code: string, videoId: string) {
  const ref = roomRef(code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const data = snap.data() as RoomDoc;
    tx.update(ref, {
      queue: (data.queue ?? []).filter((t) => t.videoId !== videoId),
    });
  });
}

/** Called when the current track ends — moves the next queued track up. */
export async function advanceQueue(code: string) {
  const ref = roomRef(code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const data = snap.data() as RoomDoc;
    const queue = [...(data.queue ?? [])];
    const next = queue.shift();
    if (next) {
      tx.update(ref, {
        queue,
        current: {
          videoId: next.videoId,
          title: next.title,
          thumbnail: next.thumbnail,
          author: next.author,
          status: "playing",
          position: 0,
          updatedAt: serverTimestamp(),
        },
      });
    } else {
      tx.update(ref, {
        current: { ...data.current, status: "paused", updatedAt: serverTimestamp() },
      });
    }
  });
}

/** Host only: change a member's role. */
export async function setMemberRole(code: string, targetUid: string, role: Role) {
  await updateDoc(roomRef(code), { [`members.${targetUid}.role`]: role });
}

/** Host only: kick a member out of the room list. */
export async function removeMember(code: string, targetUid: string) {
  await updateDoc(roomRef(code), { [`members.${targetUid}`]: deleteField() });
}
