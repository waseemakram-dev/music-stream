"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell, { getRecentRooms, saveRecentRoom } from "./AppShell";
import { useAuth } from "./AuthProvider";
import { MusicIcon, PlusIcon, UsersIcon } from "./Icons";
import { createRoom, joinRoom } from "@/lib/rooms";
import { subscribeToLibrary, type LibraryTrack } from "@/lib/library";
import YouTubeImport from "./YouTubeImport";

function TrackGrid({ title, tracks, empty }: { title: string; tracks: LibraryTrack[]; empty: string }) {
  return (
    <section className="mt-9">
      <div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-extrabold tracking-tight">{title}</h2><span className="text-sm text-zinc-500">{tracks.length ? `${tracks.length} songs` : ""}</span></div>
      {tracks.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {tracks.map((track) => (
            <article key={track.videoId} className="group min-w-0 rounded-lg bg-[#181818] p-3 transition hover:bg-[#282828]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={track.thumbnail} alt="" className="aspect-square w-full rounded-md object-cover shadow-xl" />
              <p className="mt-3 truncate text-sm font-bold">{track.title}</p><p className="mt-1 truncate text-xs text-zinc-400">{track.author || "YouTube"}</p>
            </article>
          ))}
        </div>
      ) : <div className="rounded-lg border border-dashed border-white/15 px-5 py-8 text-center text-sm text-zinc-500">{empty}</div>}
    </section>
  );
}

export default function DashboardClient() {
  const router = useRouter();
  const { user, displayName, setDisplayName } = useAuth();
  const [roomName, setRoomName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<{ code: string; name: string }[]>([]);
  const [favorites, setFavorites] = useState<LibraryTrack[]>([]);
  const [history, setHistory] = useState<LibraryTrack[]>([]);

  useEffect(() => { queueMicrotask(() => setRecent(getRecentRooms())); }, []);
  useEffect(() => {
    if (!user || user.isAnonymous) return;
    return subscribeToLibrary(user.uid, (nextFavorites, nextHistory) => { setFavorites(nextFavorites); setHistory(nextHistory); });
  }, [user]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault(); if (!user || busy) return; setBusy("create"); setError("");
    try { const code = await createRoom(user.uid, displayName, roomName); saveRecentRoom(code, roomName.trim() || `${displayName}'s room`); router.push(`/room/${code}`); }
    catch (err) { setError(err instanceof Error ? err.message : "Couldn't create the room."); setBusy(null); }
  };
  const join = async (event: React.FormEvent) => {
    event.preventDefault(); if (!user || busy) return; setBusy("join"); setError("");
    try { const code = joinCode.trim().toUpperCase(); const room = await joinRoom(code, user.uid, displayName); saveRecentRoom(code, room.name); router.push(`/room/${code}`); }
    catch (err) { setError(err instanceof Error ? err.message : "Couldn't join that room."); setBusy(null); }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1240px] px-4 pb-14 pt-7 sm:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold text-[#1ed760]">Your listening space</p><h1 className="mt-1 text-4xl font-black tracking-[-0.045em] sm:text-5xl">Good to see you, {displayName}.</h1><p className="mt-3 text-zinc-400">Start a room or pick up where you left off.</p></div>
          <label className="w-full sm:w-60"><span className="mb-1.5 block text-xs font-bold text-zinc-400">DISPLAY NAME</span><input className="spotify-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={24} /></label>
        </header>

        <section id="create" className="mt-8 grid scroll-mt-8 gap-4 lg:grid-cols-2">
          <form onSubmit={create} className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#1f6b3d] to-[#123321] p-6 sm:p-7">
            <PlusIcon className="h-8 w-8" /><h2 className="mt-5 text-2xl font-extrabold">Create a room</h2><p className="mt-1 text-sm text-white/70">Host a new live session and invite your friends.</p>
            <input className="spotify-input mt-6 bg-black/30" value={roomName} onChange={(e) => setRoomName(e.target.value)} maxLength={40} placeholder="Room name (optional)" />
            <button className="spotify-button spotify-button-secondary mt-3 w-full" disabled={!!busy}>{busy === "create" ? "Creating…" : "Create room"}</button>
          </form>
          <form onSubmit={join} className="spotify-panel p-6 sm:p-7">
            <UsersIcon className="h-8 w-8 text-[#1ed760]" /><h2 className="mt-5 text-2xl font-extrabold">Join a room</h2><p className="mt-1 text-sm text-zinc-400">Use the six-character code from your invite.</p>
            <input className="spotify-input mt-6 uppercase tracking-[.22em]" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ROOM CODE" />
            <button className="spotify-button spotify-button-primary mt-3 w-full" disabled={!!busy || joinCode.trim().length < 4}>{busy === "join" ? "Joining…" : "Join room"}</button>
          </form>
        </section>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

        {recent.length > 0 && <section className="mt-9"><h2 className="mb-4 text-2xl font-extrabold">Recent rooms</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{recent.map((room) => <Link key={room.code} href={`/room/${room.code}`} className="flex items-center gap-3 rounded-lg bg-[#181818] p-3 transition hover:bg-[#282828]"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#1ed760] to-[#07542a] text-black"><MusicIcon className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-bold">{room.name}</span><span className="text-xs text-zinc-400">Room · {room.code}</span></span></Link>)}</div></section>}

        {user && !user.isAnonymous && <YouTubeImport uid={user.uid} />}

        <TrackGrid title="Your favorites" tracks={favorites} empty="Songs you favorite in a room will appear here." />
        <TrackGrid title="Recently played" tracks={history} empty="Your listening history will appear after you play a song." />
      </div>
    </AppShell>
  );
}
