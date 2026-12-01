"use client";

import { useState } from "react";
import { removeFromQueue, playTrackNow, type Track } from "@/lib/rooms";
import { PlayIcon } from "./Icons";

interface Props {
  code: string;
  queue: Track[];
  currentVideoId: string | null;
  canControl: boolean;
}

export default function QueueList({
  code,
  queue,
  currentVideoId,
  canControl,
}: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (queue.length === 0) {
    return (
      <div className="py-9 text-center"><p className="text-sm font-semibold text-zinc-300">Your queue is empty</p><p className="mt-1 text-sm text-zinc-500">Add a song and it will show up here.</p></div>
    );
  }

  return (
    <ol className="flex flex-col">
      {queue.map((track, i) => (
        <li
          key={`${track.videoId}-${i}`}
          className="group flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-white/[0.07]"
        >
          <span className="w-5 shrink-0 text-center text-sm text-zinc-500">
            {i + 1}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={track.thumbnail}
            alt=""
            className="h-11 w-11 shrink-0 rounded object-cover shadow-md"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {track.title}
            </p>
            <p className="truncate text-xs text-zinc-400">
              {track.author}
              {track.addedByName ? ` · added by ${track.addedByName}` : ""}
            </p>
          </div>
          {canControl && (
            <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <button
                type="button"
                disabled={busyId === track.videoId}
                onClick={async () => {
                  setBusyId(track.videoId);
                  try {
                    await playTrackNow(code, track.videoId);
                  } finally {
                    setBusyId(null);
                  }
                }}
                title="Play now"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
              >
                <PlayIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={busyId === track.videoId}
                onClick={async () => {
                  setBusyId(track.videoId);
                  try {
                    await removeFromQueue(code, track.videoId);
                  } finally {
                    setBusyId(null);
                  }
                }}
                title="Remove from queue"
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>
          )}
          {track.videoId === currentVideoId && (
            <span className="shrink-0 text-[11px] font-semibold text-[#1DB954]">
              NOW
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
