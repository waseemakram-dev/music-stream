"use client";

import { useRef, useState } from "react";
import { extractVideoId, fetchVideoMeta } from "@/lib/youtube";
import { addTrackToQueue, DuplicateTrackError } from "@/lib/rooms";

interface Props {
  code: string;
  uid: string;
  displayName: string;
}

/** Paste a YouTube link — anyone in the room can add to the queue. */
export default function AddTrack({ code, uid, displayName }: Props) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError("");
    setSuccess("");
    const videoId = extractVideoId(url);
    if (!videoId) {
      setError("That doesn't look like a YouTube link — paste a full video URL.");
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      const meta = await fetchVideoMeta(videoId);
      await addTrackToQueue(code, {
        videoId,
        title: meta.title,
        thumbnail: meta.thumbnail,
        author: meta.author,
        addedBy: uid,
        addedByName: displayName,
      });
      setUrl("");
      setSuccess("Added to the room");
    } catch (err) {
      setError(
        err instanceof DuplicateTrackError
          ? "This song is already playing or in the queue."
          : "Couldn't add that track — check your connection and try again."
      );
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a YouTube link — watch?v=… or youtu.be/…"
          className="spotify-input min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={busy || !url.trim()}
          className="spotify-button spotify-button-primary shrink-0"
        >
          {busy ? "Adding…" : "Add to queue"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      {success && !error && (
        <p className="mt-2 text-xs font-medium text-[#1ed760]">✓ {success}</p>
      )}
    </form>
  );
}
