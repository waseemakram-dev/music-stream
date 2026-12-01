"use client";

import { useRef, useState } from "react";
import Script from "next/script";
import { importFavoriteTracks, type LibraryTrack } from "@/lib/library";
import { MusicIcon } from "./Icons";
import { createRoom, roomRef } from "@/lib/rooms";
import { serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "./AuthProvider";
import { useRouter } from "next/navigation";
import { loadYouTubeApi } from "@/lib/youtube";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const YOUTUBE_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";

interface TokenResponse {
  access_token?: string;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
            error_callback?: () => void;
          }) => TokenClient;
        };
      };
    };
  }
}

interface YouTubePlaylist {
  id: string;
  title: string;
  thumbnail: string;
  itemCount?: number;
  kind: "likes" | "playlist";
}

interface ChannelResponse {
  items?: Array<{
    contentDetails?: { relatedPlaylists?: { likes?: string } };
  }>;
}

interface PlaylistsResponse {
  nextPageToken?: string;
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      thumbnails?: { medium?: { url: string }; default?: { url: string } };
    };
    contentDetails?: { itemCount?: number };
  }>;
}

interface PlaylistItemsResponse {
  nextPageToken?: string;
  items?: Array<{
    snippet?: {
      title?: string;
      videoOwnerChannelTitle?: string;
      thumbnails?: { medium?: { url: string }; default?: { url: string } };
      resourceId?: { videoId?: string };
    };
    contentDetails?: { videoId?: string };
  }>;
}

async function youtubeRequest<T>(path: string, accessToken: string): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15_000);
  let response: Response;
  try {
    response = await fetch(`https://www.googleapis.com/youtube/v3/${path}${accessToken ? "" : `&key=${process.env.NEXT_PUBLIC_YOUTUBE_API_KEY || ""}`}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("YouTube took too long to respond. Try again or use a normal playlist link.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message = data?.error?.message;
    throw new Error(message || "YouTube could not complete this request.");
  }
  return response.json() as Promise<T>;
}

async function loadPlaylists(accessToken: string): Promise<YouTubePlaylist[]> {
  const channels = await youtubeRequest<ChannelResponse>(
    "channels?part=contentDetails&mine=true",
    accessToken
  );
  const likesId = channels.items?.[0]?.contentDetails?.relatedPlaylists?.likes;
  const playlists: YouTubePlaylist[] = [];

  if (likesId) {
    playlists.push({
      id: likesId,
      title: "Liked videos",
      thumbnail: "",
      kind: "likes",
    });
  }

  let pageToken = "";
  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "";
    const page = await youtubeRequest<PlaylistsResponse>(
      `playlists?part=snippet,contentDetails&mine=true&maxResults=50${tokenParam}`,
      accessToken
    );
    for (const item of page.items ?? []) {
      playlists.push({
        id: item.id,
        title: item.snippet?.title || "Untitled playlist",
        thumbnail:
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          "",
        itemCount: item.contentDetails?.itemCount,
        kind: "playlist",
      });
    }
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  return playlists;
}

async function loadPlaylistTracks(playlistId: string, accessToken: string) {
  const tracks: LibraryTrack[] = [];
  let pageToken = "";

  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "";
    const page = await youtubeRequest<PlaylistItemsResponse>(
      `playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}${tokenParam}`,
      accessToken
    );
    for (const item of page.items ?? []) {
      const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
      if (!videoId || !item.snippet?.title || item.snippet.title === "Private video" || item.snippet.title === "Deleted video") continue;
      tracks.push({
        videoId,
        title: item.snippet.title,
        author: item.snippet.videoOwnerChannelTitle || "YouTube",
        thumbnail:
          item.snippet.thumbnails?.medium?.url ||
          item.snippet.thumbnails?.default?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      });
    }
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  return tracks;
}

async function loadMixTracks(playlistId: string, container: HTMLDivElement): Promise<LibraryTrack[]> {
  const YT = await loadYouTubeApi();
  return new Promise((resolve, reject) => {
    const playerRef = { current: undefined as YT.Player | undefined };
    let settled = false;
    let poll: number | undefined;
    const timeout = window.setTimeout(() => finish(new Error("YouTube could not load this Mix in the player.")), 15_000);
    function finish(error?: Error, ids?: string[]) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (poll !== undefined) window.clearInterval(poll);
      if (error) { playerRef.current?.destroy(); reject(error); return; }
      Promise.all((ids ?? []).map(async (videoId) => {
        const { fetchVideoMeta } = await import("@/lib/youtube");
        const meta = await fetchVideoMeta(videoId);
        return { videoId, ...meta };
      })).then(resolve, reject).finally(() => playerRef.current?.destroy());
    }
    const target = document.createElement("div");
    container.appendChild(target);
    playerRef.current = new YT.Player(target, {
      width: 240, height: 200,
      playerVars: { origin: window.location.origin, enablejsapi: 1 },
      events: {
        onReady: (event) => {
          event.target.cuePlaylist({ list: playlistId, listType: "playlist" });
          poll = window.setInterval(() => {
            const ids = event.target.getPlaylist();
            if (ids?.length) finish(undefined, ids);
          }, 500);
        },
        onError: () => finish(new Error("YouTube did not make this Mix available in the embedded player.")),
      },
    });
  });
}

export default function YouTubeImport({ uid }: { uid: string }) {
  const router = useRouter();
  const { displayName } = useAuth();
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [preview, setPreview] = useState<LibraryTrack[]>([]);
  const actionRef = useRef(false);
  const mixPlayerRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [importingId, setImportingId] = useState<string | null>(null);
  const accessTokenRef = useRef("");

  const fetchLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (actionRef.current) return;
    actionRef.current = true;
    setImportingId("link"); setError(""); setMessage(""); setPreview([]);
    try {
      const url = new URL(playlistUrl);
      if (!["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"].includes(url.hostname)) throw new Error("Paste a YouTube playlist link.");
      const id = url.searchParams.get("list");
      if (!id) throw new Error("Copy a playlist link containing list=.");
      let tracks: LibraryTrack[];
      try {
        if (/^RD/i.test(id)) {
          if (!mixPlayerRef.current) throw new Error("Mix player is unavailable.");
          tracks = await loadMixTracks(id, mixPlayerRef.current);
        } else tracks = await loadPlaylistTracks(id, accessTokenRef.current);
      }
      catch { throw new Error(id.startsWith("RD") ? "YouTube does not expose this Mix through its API. Save its songs to a normal playlist and paste that link." : "Playlist unavailable. Check visibility or connect its owner's Google account."); }
      const unique = Array.from(new Map(tracks.map((track) => [track.videoId, track])).values());
      if (!unique.length) throw new Error("No accessible tracks. YouTube-generated Mixes may be unavailable through the API.");
      setPreview(unique); setMessage(`${unique.length} available tracks fetched.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn't fetch playlist."); }
    finally { actionRef.current = false; setImportingId(null); }
  };

  const handlePreview = async (play: boolean) => {
    if (actionRef.current || !preview.length) return;
    actionRef.current = true; setImportingId("preview"); setError("");
    try {
      if (play) {
        if (preview.length > 500) throw new Error("Room limit is 500 tracks. Save all tracks to favorites or choose a smaller playlist.");
        const code = await createRoom(uid, displayName, "Imported playlist");
        const [first, ...rest] = preview;
        await updateDoc(roomRef(code), {
          current: { ...first, status: "playing", position: 0, updatedAt: serverTimestamp() },
          queue: rest.map((track) => ({ ...track, addedBy: uid, addedByName: displayName })),
        });
        router.push(`/room/${code}`);
      } else {
        await importFavoriteTracks(uid, preview);
        setMessage(`${preview.length} tracks saved to favorites.`);
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Operation failed."); }
    finally { actionRef.current = false; setImportingId(null); }
  };

  const connect = () => {
    if (!CLIENT_ID) {
      setError("Google OAuth client ID is missing from the deployment.");
      return;
    }
    if (!scriptReady || !window.google) {
      setError("Google connection is still loading. Try again in a moment.");
      return;
    }
    setConnecting(true);
    setError("");
    setMessage("");
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: YOUTUBE_SCOPE,
      callback: async (response) => {
        if (!response.access_token) {
          setError("YouTube permission was not granted.");
          setConnecting(false);
          return;
        }
        accessTokenRef.current = response.access_token;
        try {
          const sources = await loadPlaylists(response.access_token);
          setPlaylists(sources);
          setMessage(sources.length ? "YouTube connected. Choose what to import." : "Connected, but no playlists were found.");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Couldn't load your YouTube library.");
        } finally {
          setConnecting(false);
        }
      },
      error_callback: () => {
        setError("Google closed or blocked the permission window.");
        setConnecting(false);
      },
    });
    client.requestAccessToken({ prompt: "consent" });
  };

  const importPlaylist = async (playlist: YouTubePlaylist) => {
    const token = accessTokenRef.current;
    if (!token) {
      setError("Your YouTube session expired. Connect again.");
      return;
    }
    setImportingId(playlist.id);
    setError("");
    setMessage("");
    try {
      const tracks = await loadPlaylistTracks(playlist.id, token);
      const imported = await importFavoriteTracks(uid, tracks);
      setMessage(
        imported
          ? `${imported} songs imported from ${playlist.title}.`
          : `No available videos were found in ${playlist.title}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't import this playlist.");
    } finally {
      setImportingId(null);
    }
  };

  return (
    <section className="mt-9 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#301515] via-[#181818] to-[#121212]">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setError("Google authorization could not load.")}
      />
      <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ff0033] text-white">
            <MusicIcon className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-300">YouTube library</p>
            <h2 className="mt-1 text-2xl font-extrabold">Bring your music with you</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">Connect once to import liked videos or any playlist into your Stream favorites. Your Google access token is not stored.</p>
          </div>
        </div>
        <button type="button" onClick={connect} disabled={connecting || !scriptReady} className="spotify-button spotify-button-secondary shrink-0">
          {connecting ? "Connecting…" : playlists.length ? "Reconnect YouTube" : "Connect YouTube"}
        </button>
      </div>

      {(error || message) && <div className={`mx-6 mb-5 rounded-lg px-4 py-3 text-sm sm:mx-7 ${error ? "bg-red-500/10 text-red-300" : "bg-[#1ed760]/10 text-[#66e993]"}`}>{error || message}</div>}

      <div className="border-t border-white/10 p-6">
        <div ref={mixPlayerRef} aria-label="YouTube Mix preview player" />
        <h3 className="mb-3 font-bold">Import a playlist link</h3>
        <form onSubmit={fetchLink} className="flex flex-col gap-3 sm:flex-row">
          <input aria-label="YouTube playlist URL" type="url" required value={playlistUrl} onChange={(event) => setPlaylistUrl(event.target.value)} placeholder="https://www.youtube.com/playlist?list=…" className="spotify-input flex-1" />
          <button disabled={!!importingId} className="spotify-button spotify-button-primary">{importingId === "link" ? "Fetching…" : "Fetch tracks"}</button>
        </form>
        <p className="mt-2 text-sm text-zinc-400">Public and unlisted playlists work by link. Connect YouTube for private playlists. Some generated Mixes are unavailable.</p>
        {preview.length > 0 && <div className="mt-4"><div className="flex flex-wrap gap-3"><button disabled={!!importingId} onClick={() => handlePreview(false)} className="spotify-button spotify-button-secondary">Save all to favorites</button><button disabled={!!importingId} onClick={() => handlePreview(true)} className="spotify-button spotify-button-primary">Play in a new room</button></div><ol className="mt-4 max-h-64 overflow-y-auto">{preview.map((track, index) => <li key={track.videoId} className="truncate py-2 text-sm text-zinc-300">{index + 1}. {track.title}</li>)}</ol></div>}
      </div>
      {playlists.length > 0 && (
        <div className="border-t border-white/10 p-4 sm:p-6">
          <div className="grid gap-2 md:grid-cols-2">
            {playlists.map((playlist) => (
              <div key={playlist.id} className="flex items-center gap-3 rounded-lg p-3 transition hover:bg-white/[0.06]">
                {playlist.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={playlist.thumbnail} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-[#ff0033] text-xl">♥</span>
                )}
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{playlist.title}</p><p className="text-xs text-zinc-400">{playlist.kind === "likes" ? "Your liked videos" : `${playlist.itemCount ?? 0} videos`}</p></div>
                <button type="button" disabled={!!importingId} onClick={() => importPlaylist(playlist)} className="rounded-full border border-white/30 px-4 py-2 text-xs font-bold transition hover:border-white disabled:opacity-40">{importingId === playlist.id ? "Importing…" : "Import"}</button>
              </div>
            ))}
          </div>
          <p className="mt-3 px-3 text-xs text-zinc-500">All available videos are fetched across playlist pages. Existing favorites are kept without duplicates.</p>
        </div>
      )}
    </section>
  );
}
