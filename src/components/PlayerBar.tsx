"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { CurrentTrack } from "@/lib/rooms";
import type { PlayerHandle } from "./YouTubePlayer";
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon, VolumeIcon } from "./Icons";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

interface Props {
  current: CurrentTrack;
  canControl: boolean;
  playerRef: RefObject<PlayerHandle | null>;
  onPlayPause: (status: "playing" | "paused", position: number) => void;
  onSeek: (position: number) => void;
  onNext: () => void;
}

/** Spotify-style bottom player bar. Volume is per-listener (local only). */
export default function PlayerBar({
  current,
  canControl,
  playerRef,
  onPlayPause,
  onSeek,
  onNext,
}: Props) {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [seeking, setSeeking] = useState(false);
  const seekRef = useRef(0);

  // Poll the local player for progress (does not touch Firestore).
  useEffect(() => {
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      setDuration(p.getDuration() || 0);
      if (!seeking) setPosition(p.getCurrentTime() || 0);
    }, 500);
    return () => clearInterval(id);
  }, [playerRef, seeking]);

  const playing = current.status === "playing";
  const hasTrack = !!current.videoId;

  const handlePlayPause = () => {
    if (!canControl || !hasTrack) return;
    const pos = playerRef.current?.getCurrentTime() ?? position;
    onPlayPause(playing ? "paused" : "playing", pos);
  };

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#000]/95 backdrop-blur-xl">
      <div className="flex h-[92px] items-center gap-3 px-3 sm:gap-4 sm:px-5">
        {/* Track info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none sm:basis-72">
          {current.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.thumbnail}
              alt=""
            className="h-14 w-14 shrink-0 rounded object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-zinc-800 text-lg">
              ♪
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {current.title || "Nothing playing yet"}
            </p>
            <p className="truncate text-xs text-zinc-400">
              {current.author || "Paste a YouTube link to start"}
            </p>
          </div>
        </div>

        {/* Controls + seek */}
        <div className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Restart track"
              disabled={!canControl || !hasTrack}
              onClick={() => {
                playerRef.current?.seekTo(0);
                onSeek(0);
              }}
              className="text-zinc-400 transition hover:text-white disabled:opacity-30"
            >
              <PreviousIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              disabled={!canControl || !hasTrack}
              onClick={handlePlayPause}
              title={canControl ? undefined : "Only DJs can control playback"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-base text-black transition hover:scale-105 disabled:opacity-30"
            >
              {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label="Next track"
              disabled={!canControl || !hasTrack}
              onClick={onNext}
              className="text-zinc-400 transition hover:text-white disabled:opacity-30"
            >
              <NextIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="flex w-full max-w-xl items-center gap-2 text-[11px] text-zinc-400">
            <span className="w-9 text-right tabular-nums">
              {formatTime(position)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(duration, 0)}
              step={0.1}
              value={Math.min(position, Math.max(duration, 0))}
              disabled={!canControl || !hasTrack}
              onChange={(e) => {
                const v = Number(e.target.value);
                seekRef.current = v;
                setSeeking(true);
                setPosition(v);
                playerRef.current?.seekTo(v);
              }}
              onPointerUp={() => {
                if (seeking) {
                  setSeeking(false);
                  onSeek(seekRef.current);
                }
              }}
              onKeyUp={() => {
                if (seeking) {
                  setSeeking(false);
                  onSeek(seekRef.current);
                }
              }}
              className="player-range h-1 flex-1 cursor-pointer accent-white"
              aria-label="Seek"
            />
            <span className="w-9 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Volume (local only) */}
        <div className="hidden basis-56 items-center justify-end gap-2 sm:flex">
          <VolumeIcon className="h-5 w-5 text-zinc-400" />
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              playerRef.current?.setVolume(v);
            }}
            className="h-1 w-24 cursor-pointer accent-white"
            aria-label="Volume"
          />
          {!canControl && (
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
              Listener
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
