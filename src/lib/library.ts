import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export interface LibraryTrack {
  videoId: string;
  title: string;
  thumbnail: string;
  author: string;
  savedAt?: Timestamp | null;
  playedAt?: Timestamp | null;
}

function trackData(track: LibraryTrack) {
  return {
    videoId: track.videoId,
    title: track.title,
    thumbnail: track.thumbnail,
    author: track.author,
  };
}

export function subscribeToFavorite(uid: string, videoId: string, callback: (saved: boolean) => void) {
  return onSnapshot(
    doc(db, "users", uid, "favorites", videoId),
    (snapshot) => callback(snapshot.exists()),
    () => callback(false)
  );
}

export async function setFavorite(uid: string, track: LibraryTrack, saved: boolean) {
  const ref = doc(db, "users", uid, "favorites", track.videoId);
  if (!saved) return deleteDoc(ref);
  await setDoc(ref, { ...trackData(track), savedAt: serverTimestamp() });
}

export async function recordPlayedTrack(uid: string, track: LibraryTrack) {
  await setDoc(doc(db, "users", uid, "history", track.videoId), {
    ...trackData(track),
    playedAt: serverTimestamp(),
  });
}

export async function importFavoriteTracks(uid: string, tracks: LibraryTrack[]) {
  const uniqueTracks = Array.from(
    new Map(tracks.map((track) => [track.videoId, track])).values()
  );

  for (let offset = 0; offset < uniqueTracks.length; offset += 400) {
    const batch = writeBatch(db);
    for (const track of uniqueTracks.slice(offset, offset + 400)) {
      batch.set(doc(db, "users", uid, "favorites", track.videoId), {
        ...trackData(track),
        savedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  return uniqueTracks.length;
}

export function subscribeToLibrary(uid: string, callback: (favorites: LibraryTrack[], history: LibraryTrack[]) => void) {
  let favorites: LibraryTrack[] = [];
  let history: LibraryTrack[] = [];
  const emit = () => callback(favorites, history);
  const stopFavorites = onSnapshot(
    query(collection(db, "users", uid, "favorites"), orderBy("savedAt", "desc"), limit(12)),
    (snapshot) => { favorites = snapshot.docs.map((item) => item.data() as LibraryTrack); emit(); },
    () => undefined
  );
  const stopHistory = onSnapshot(
    query(collection(db, "users", uid, "history"), orderBy("playedAt", "desc"), limit(12)),
    (snapshot) => { history = snapshot.docs.map((item) => item.data() as LibraryTrack); emit(); },
    () => undefined
  );
  return () => { stopFavorites(); stopHistory(); };
}
