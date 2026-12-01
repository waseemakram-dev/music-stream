"use client";

import { useRef, useState } from "react";
import { addTrackToQueue, DuplicateTrackError } from "@/lib/rooms";

interface SearchResult {
  videoId: string;
  title: string;
  thumbnail: string;
  channel: string;
}

const API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

/** YouTube titles come back HTML-escaped (&amp; etc.) — decode them. */
function decodeHtml(s: string): string {
  if (typeof document === "undefined") return s;
  const txt = document.createElement("textarea");
  txt.innerHTML = s;
  return txt.value;
}

async function searchYouTube(query: string): Promise<SearchResult[]> {
  const url =
    `https://www.googleapis.com/youtube/v3/search` +
    `?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(query)}&key=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error("YouTube rejected the key — check it and the API quota.");
    }
    throw new Error("Search failed — check your connection and try again.");
  }
  const data = await res.json();
  return (data.items ?? [])
    .filter((item: { id?: { videoId?: string } }) => item.id?.videoId)
    .map(
      (item: {
        id: { videoId: string };
        snippet: {
          title: string;
          channelTitle: string;
          thumbnails?: { medium?: { url: string }; default?: { url: string } };
        };
      }) => ({
        videoId: item.id.videoId,
        title: decodeHtml(item.snippet.title),
        thumbnail:
          item.snippet.thumbnails?.medium?.url ??
          item.snippet.thumbnails?.default?.url ??
          `https://i.ytimg.com/vi/${item.id.videoId}/hqdefault.jpg`,
        channel: decodeHtml(item.snippet.channelTitle ?? ""),
      })
    );
}

interface Props {
  code: string;
  uid: string;
  displayName: string;
}

/**
 * Search YouTube by name and add a result to the queue in one tap.
 * Needs NEXT_PUBLIC_YOUTUBE_API_KEY in .env.local (YouTube Data API v3).
 */
export default function SearchBox({ code, uid, displayName }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [addingId, setAddingId] = useState<string | null>(null);
  const addingIdsRef = useRef(new Set<string>());

  if (!API_KEY) {
    return (
      <p className="rounded-lg bg-white/5 px-4 py-3 text-xs leading-relaxed text-zinc-400">
        🔍 Search is off — add{" "}
        <code className="text-zinc-200">NEXT_PUBLIC_YOUTUBE_API_KEY</code> to
        your <code className="text-zinc-200">.env.local</code> (YouTube Data
        API v3 key) and restart the dev server to turn it on. Pasting links
        below still works without it.
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError("");
    setSearching(true);
    setSearched(true);
    try {
      setResults(await searchYouTube(query.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const add = async (r: SearchResult) => {
    if (addingIdsRef.current.has(r.videoId) || addedIds.has(r.videoId)) return;
    addingIdsRef.current.add(r.videoId);
    setError("");
    setAddingId(r.videoId);
    try {
      await addTrackToQueue(code, {
        videoId: r.videoId,
        title: r.title,
        thumbnail: r.thumbnail,
        author: r.channel,
        addedBy: uid,
        addedByName: displayName,
      });
      setAddedIds((previous) => new Set(previous).add(r.videoId));
    } catch (err) {
      if (err instanceof DuplicateTrackError) {
        setAddedIds((previous) => new Set(previous).add(r.videoId));
        setError("That song is already playing or in the queue.");
      } else {
        setError("Couldn't add that track — try again.");
      }
    } finally {
      addingIdsRef.current.delete(r.videoId);
      setAddingId(null);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search YouTube — song or artist name…"
          className="spotify-input min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={searching || !query.trim()}
          className="spotify-button spotify-button-secondary shrink-0"
        >
          {searching ? "Searching…" : "🔍 Search"}
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      {results.length > 0 && (
        <ol className="mt-3 flex flex-col">
          {results.map((r) => {
            const added = addedIds.has(r.videoId);
            return (
              <li
                key={r.videoId}
                className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-white/[0.07]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.thumbnail}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded-md object-cover shadow-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {r.title}
                  </p>
                  <p className="truncate text-xs text-zinc-400">{r.channel}</p>
                </div>
                <button
                  type="button"
                  disabled={added || addingId === r.videoId}
                  onClick={() => add(r)}
                  className="spotify-button spotify-button-primary shrink-0 px-4 py-2 text-xs"
                >
                  {added ? "✓ Added" : addingId === r.videoId ? "Adding…" : "+ Add"}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {searched && !searching && results.length === 0 && !error && (
        <p className="mt-2 text-xs text-zinc-500">
          No results — try a different search.
        </p>
      )}
    </div>
  );
}
