/** YouTube helpers: URL parsing, metadata (no API key), IFrame API loader. */

declare global {
  interface Window {
    YT?: typeof YT;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Raw 11-char video id
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      return id.length === 11 ? id : null;
    }
    if (
      host === "youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const v = url.searchParams.get("v");
      if (v && v.length === 11) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      // /shorts/<id>, /live/<id>, /embed/<id>, /v/<id>
      if (
        ["shorts", "live", "embed", "v"].includes(parts[0] ?? "") &&
        parts[1]?.length === 11
      ) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export interface VideoMeta {
  title: string;
  thumbnail: string;
  author: string;
}

/** No API key needed — YouTube's public oEmbed endpoint. */
export async function fetchVideoMeta(videoId: string): Promise<VideoMeta> {
  const fallback: VideoMeta = {
    title: "YouTube video",
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    author: "",
  };
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    );
    if (!res.ok) return fallback;
    const data = await res.json();
    return {
      title: data.title ?? fallback.title,
      thumbnail: data.thumbnail_url ?? fallback.thumbnail,
      author: data.author_name ?? "",
    };
  } catch {
    return fallback;
  }
}

let ytApiPromise: Promise<typeof YT> | null = null;

/** Loads the YouTube IFrame API once and resolves with the YT namespace. */
export function loadYouTubeApi(): Promise<typeof YT> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube API is client-only"));
  }
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    tag.onerror = () => reject(new Error("Failed to load YouTube API"));
    const first = document.getElementsByTagName("script")[0];
    first.parentNode?.insertBefore(tag, first);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    // Safety net: API sometimes loads before the callback is set
    const check = setInterval(() => {
      if (window.YT?.Player) {
        clearInterval(check);
        resolve(window.YT);
      }
    }, 200);
    setTimeout(() => clearInterval(check), 15000);
  });
  return ytApiPromise;
}
