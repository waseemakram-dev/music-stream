"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { setFavorite, subscribeToFavorite, type LibraryTrack } from "@/lib/library";

export default function FavoriteButton({ track }: { track: LibraryTrack }) {
  const { user, isRegistered } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !isRegistered || !track.videoId) return;
    return subscribeToFavorite(user.uid, track.videoId, setSaved);
  }, [isRegistered, track.videoId, user]);

  if (!isRegistered) {
    return <Link href="/register" className="rounded-full border border-white/30 px-4 py-2 text-xs font-bold text-white transition hover:border-white">Create account to save</Link>;
  }

  return (
    <button
      type="button"
      disabled={busy || !user}
      onClick={async () => {
        if (!user || busy) return;
        setBusy(true);
        try { await setFavorite(user.uid, track, !saved); } finally { setBusy(false); }
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full border transition hover:scale-105 ${saved ? "border-[#1ed760] text-[#1ed760]" : "border-white/30 text-zinc-300 hover:border-white hover:text-white"}`}
      aria-label={saved ? "Remove from favorites" : "Save to favorites"}
      title={saved ? "Remove from favorites" : "Save to favorites"}
    >
      <span className="text-xl">{saved ? "♥" : "♡"}</span>
    </button>
  );
}
