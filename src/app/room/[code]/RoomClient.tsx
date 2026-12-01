"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { onSnapshot } from "firebase/firestore";
import { useAuth } from "@/components/AuthProvider";
import AppShell, { saveRecentRoom } from "@/components/AppShell";
import YouTubePlayer, { type PlayerHandle } from "@/components/YouTubePlayer";
import PlayerBar from "@/components/PlayerBar";
import AddTrack from "@/components/AddTrack";
import SearchBox from "@/components/SearchBox";
import QueueList from "@/components/QueueList";
import MembersList from "@/components/MembersList";
import FavoriteButton from "@/components/FavoriteButton";
import { CheckIcon, LinkIcon, MusicIcon, UsersIcon } from "@/components/Icons";
import { recordPlayedTrack } from "@/lib/library";
import {
  roomRef,
  joinRoom,
  touchPresence,
  setPlayback,
  advanceQueue,
  type RoomDoc,
} from "@/lib/rooms";

export default function RoomClient({ code }: { code: string }) {
  const { user, displayName, isRegistered } = useAuth();
  const [room, setRoom] = useState<RoomDoc | null>(null);
  const [error, setError] = useState("");
  const [localPlaying, setLocalPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const playerRef = useRef<PlayerHandle | null>(null);

  const myRole = user && room ? room.members[user.uid]?.role ?? "listener" : "listener";
  const canControl = myRole === "host" || myRole === "dj";
  const isHost = myRole === "host";

  // Join + live-subscribe to the room.
  useEffect(() => {
    if (!user) return;
    let unsub: (() => void) | undefined;
    joinRoom(code, user.uid, displayName)
      .then(() => {
        unsub = onSnapshot(
          roomRef(code),
          (snap) => {
            if (!snap.exists()) {
              setError("This room no longer exists.");
              return;
            }
            const data = snap.data() as RoomDoc;
            setRoom(data);
            saveRecentRoom(code, data.name);
          },
          () => setError("Couldn't load this room — check your connection.")
        );
      })
      .catch((e: Error) => setError(e.message || "Couldn't join this room."));
    return () => unsub?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, code]);

  // Presence heartbeat so the member list shows who is online.
  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => touchPresence(code, user.uid), 30_000);
    return () => clearInterval(id);
  }, [user, code]);

  const handlePlayPause = (status: "playing" | "paused", position: number) => {
    setPlayback(code, { status, position }).catch(() => undefined);
  };
  const handleSeek = (position: number) => {
    setPlayback(code, { position }).catch(() => undefined);
  };
  const handleNext = () => {
    if (canControl) advanceQueue(code).catch(() => undefined);
  };
  const handleEnded = () => {
    if (canControl) advanceQueue(code).catch(() => undefined);
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — user can copy the code instead
    }
  };

  const current = room?.current;
  useEffect(() => {
    if (!user || !isRegistered || !current?.videoId || !localPlaying) return;
    const videoId = current.videoId;
    const timer = setTimeout(() => { recordPlayedTrack(user.uid, {
      videoId,
      title: current.title,
      thumbnail: current.thumbnail,
      author: current.author,
    }).catch(() => undefined); }, 30_000);
    return () => clearTimeout(timer);
  }, [current?.author, current?.thumbnail, current?.title, current?.videoId, isRegistered, user, localPlaying]);
  // Older rooms may contain repeated entries from the previous add flow.
  // Keep the UI clean while new writes are protected transactionally.
  const visibleQueue = room
    ? (room.queue ?? []).filter(
        (track, index, queue) =>
          track.videoId !== current?.videoId &&
          queue.findIndex((item) => item.videoId === track.videoId) === index
      )
    : [];
  const showTapToPlay =
    !!current?.videoId && current.status === "playing" && !localPlaying;

  return (
    <AppShell
      playerBar={
        current ? (
          <PlayerBar
            current={current}
            canControl={canControl}
            playerRef={playerRef}
            onPlayPause={handlePlayPause}
            onSeek={handleSeek}
            onNext={handleNext}
          />
        ) : undefined
      }
    >
      {/* Hidden audio-only YouTube player */}
      {current && (
        <YouTubePlayer
          ref={playerRef}
          current={current}
          onEnded={handleEnded}
          onLocalStateChange={(s) => setLocalPlaying(s === 1)}
        />
      )}

      {error ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-5xl">🎵</p>
          <h1 className="text-2xl font-bold">Couldn&apos;t open this room</h1>
          <p className="text-sm text-zinc-400">{error}</p>
          <Link
            href="/"
            className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black hover:scale-105"
          >
            Back home
          </Link>
        </div>
      ) : !room ? (
        <div className="flex min-h-[60vh] items-center justify-center p-8">
          <p className="animate-pulse text-sm text-zinc-400">
            Joining room {code}…
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-[1240px] pb-8">
          <header className="relative overflow-hidden bg-gradient-to-b from-[#315c45] via-[#243f32] to-[#181818] px-5 pb-7 pt-8 sm:px-8 sm:pt-12">
            {current?.thumbnail && (
              <div className="absolute inset-0 opacity-20 blur-3xl" style={{ backgroundImage: `url(${current.thumbnail})`, backgroundPosition: "center", backgroundSize: "cover" }} />
            )}
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-end">
              {current?.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.thumbnail} alt="" className="aspect-square w-40 rounded-md object-cover shadow-[0_20px_45px_rgba(0,0,0,.55)] sm:w-52" />
              ) : (
                <div className="flex aspect-square w-40 items-center justify-center rounded-md bg-gradient-to-br from-[#1ed760] to-[#07542a] text-black shadow-[0_20px_45px_rgba(0,0,0,.55)] sm:w-52">
                  <MusicIcon className="h-20 w-20" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em]">Live listening room</p>
                <h1 className="mt-2 break-words text-4xl font-black leading-none tracking-[-0.055em] sm:text-6xl">{room.name}</h1>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/80">
                  <span className="flex items-center gap-1.5 font-bold text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-[#1ed760]" />Live sync</span>
                  <span>•</span><span>{Object.keys(room.members).length} listening</span><span>•</span><span className="font-mono tracking-wider">{code}</span>
                </div>
              </div>
              <button type="button" onClick={copyInvite} className="spotify-button bg-black/55 text-white hover:bg-black/80">
                {copied ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
                {copied ? "Link copied" : "Invite friends"}
              </button>
            </div>
          </header>

          <div className="px-4 pt-6 sm:px-8">

          {/* Autoplay blocked — browsers need one tap before audio can start */}
          {showTapToPlay && (
            <button
              type="button"
              onClick={() => playerRef.current?.play()}
              className="spotify-button spotify-button-primary mb-6 w-full"
            >
              ▶ Tap to join the music — your browser blocked autoplay
            </button>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col gap-6">
              {/* Now playing */}
              <section className="spotify-panel overflow-hidden p-5 sm:p-6">
                {current?.videoId ? (
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#1ed760]">Now playing</p>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#1ed760]/10 px-3 py-1 text-xs font-bold text-[#1ed760]">{current.status === "playing" ? "Playing" : "Paused"}</span>
                        <FavoriteButton track={{ videoId: current.videoId, title: current.title, thumbnail: current.thumbnail, author: current.author }} />
                      </div>
                    </div>
                    <h2 className="mt-3 line-clamp-2 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{current.title}</h2>
                    <p className="mt-2 truncate text-base text-zinc-400">{current.author || "YouTube"}</p>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 py-2">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#282828]"><MusicIcon className="h-6 w-6 text-zinc-400" /></span>
                    <div><p className="text-lg font-bold">Nothing playing yet</p><p className="mt-1 text-sm text-zinc-400">Search for a song or paste a YouTube link below.</p></div>
                  </div>
                )}
              </section>

              {/* Add + queue */}
              <section className="spotify-panel p-5 sm:p-6">
                <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Build the vibe</p><h2 className="mt-1 text-xl font-extrabold">Add a song</h2></div>
                {user && isRegistered ? (
                  <>
                    <SearchBox
                      code={code}
                      uid={user.uid}
                      displayName={displayName}
                    />
                    <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-zinc-600">
                      <span className="h-px flex-1 bg-white/10" />
                      or paste a link
                      <span className="h-px flex-1 bg-white/10" />
                    </div>
                    <AddTrack code={code} uid={user.uid} displayName={displayName} />
                  </>
                ) : (
                  <div className="rounded-lg border border-white/10 bg-black/20 p-5 text-center">
                    <p className="font-bold">You&apos;re listening as a guest</p>
                    <p className="mt-1 text-sm text-zinc-400">Create an account to add songs, save favorites and keep your listening history.</p>
                    <Link href="/register" className="spotify-button spotify-button-primary mt-4">Create account</Link>
                  </div>
                )}
                <div className="mb-2 mt-8 flex items-end justify-between border-b border-white/10 pb-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">Queue</p><h3 className="mt-1 text-xl font-extrabold">Up next</h3></div><span className="text-sm text-zinc-400">{visibleQueue.length} songs</span></div>
                <QueueList
                  code={code}
                  queue={visibleQueue}
                  currentVideoId={current?.videoId ?? null}
                  canControl={canControl}
                />
              </section>
            </div>

            {/* Members + roles */}
            <aside className="spotify-panel h-fit p-5 lg:sticky lg:top-5">
              <div className="mb-3 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#282828]"><UsersIcon className="h-5 w-5" /></span><div><h2 className="font-extrabold">Listening now</h2><p className="text-xs text-zinc-400">{Object.keys(room.members).length} in this room</p></div></div>
              <p className="mb-4 border-b border-white/10 pb-4 text-sm leading-relaxed text-zinc-400">
                {isHost
                  ? "You're the host — promote anyone to DJ so they can control the music, or remove them."
                  : "The host decides who can control the music. DJs can play, pause, seek and change songs. Listeners just listen."}
              </p>
              {user && (
                <MembersList
                  code={code}
                  members={room.members}
                  hostId={room.hostId}
                  myUid={user.uid}
                  isHost={isHost}
                />
              )}
            </aside>
          </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
