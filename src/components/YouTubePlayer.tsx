"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { loadYouTubeApi } from "@/lib/youtube";
import type { CurrentTrack } from "@/lib/rooms";

export interface PlayerHandle {
  play: () => void;
  pause: () => void;
  seekTo: (sec: number) => void;
  setVolume: (v: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
}

interface Props {
  current: CurrentTrack;
  onEnded: () => void;
  onLocalStateChange?: (state: number) => void;
}

/** Where the track should be right now, from the shared Firestore state. */
function targetPosition(current: CurrentTrack): number {
  if (current.status !== "playing" || !current.updatedAt) {
    return current.position;
  }
  const elapsed = (Date.now() - current.updatedAt.toMillis()) / 1000;
  return Math.max(0, current.position + elapsed);
}

/**
 * Hidden YouTube player (audio-only). It never renders video — the iframe is
 * 1x1px and transparent. It follows the shared room state from Firestore:
 * when the host/DJ plays, pauses or seeks, every client does the same.
 */
const YouTubePlayer = forwardRef<PlayerHandle, Props>(function YouTubePlayer(
  { current, onEnded, onLocalStateChange },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const ytRef = useRef<typeof YT | null>(null);
  const readyRef = useRef(false);
  const loadedVideoRef = useRef<string | null>(null);

  // Latest props for use inside player callbacks (avoids stale closures).
  const latestRef = useRef({ current, onEnded, onLocalStateChange });
  latestRef.current = { current, onEnded, onLocalStateChange };

  const updatedAtMs = current.updatedAt?.toMillis() ?? 0;

  // The YT.Player object exists before its API methods do (between
  // construction and onReady), so every call guards the method itself —
  // otherwise the PlayerBar's 500ms poll throws "getDuration is not a function".
  function withPlayer<T>(fn: (p: YT.Player) => T, fallback: T): T {
    const p = playerRef.current;
    if (!p) return fallback;
    try {
      return fn(p);
    } catch {
      return fallback;
    }
  }

  useImperativeHandle(ref, () => ({
    play: () => withPlayer((p) => p.playVideo(), undefined),
    pause: () => withPlayer((p) => p.pauseVideo(), undefined),
    seekTo: (sec: number) => withPlayer((p) => p.seekTo(sec, true), undefined),
    setVolume: (v: number) => withPlayer((p) => p.setVolume(v), undefined),
    getCurrentTime: () => withPlayer<number>((p) => p.getCurrentTime(), 0),
    getDuration: () => withPlayer<number>((p) => p.getDuration(), 0),
    getPlayerState: () => withPlayer<number>((p) => p.getPlayerState(), -1),
  }));

  // Create the player once.
  useEffect(() => {
    let cancelled = false;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) return;
        ytRef.current = YT;
        playerRef.current = new YT.Player(containerRef.current, {
          height: "1",
          width: "1",
          playerVars: {
            autoplay: 0,
            controls: 0,
            enablejsapi: 1,
            origin: window.location.origin,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
          },
          events: {
            onReady: (e) => {
              readyRef.current = true;
              // Debug/E2E hook: lets automated tests read player state.
              (
                window as unknown as { __ytPlayer?: YT.Player }
              ).__ytPlayer = e.target;
              syncFromSharedState();
            },
            onStateChange: (e) => {
              latestRef.current.onLocalStateChange?.(e.data);
              if (e.data === YT.PlayerState.ENDED) {
                latestRef.current.onEnded();
              }
            },
          },
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      try {
        if (playerRef.current && typeof playerRef.current.destroy === "function") {
          playerRef.current.destroy();
        }
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  function syncFromSharedState() {
    const player = playerRef.current;
    const YT = ytRef.current;
    if (!player || !readyRef.current || !YT) return;
    const cur = latestRef.current.current;
    if (!cur.videoId) {
      if (loadedVideoRef.current) {
        try {
          player.stopVideo();
        } catch {
          // ignore
        }
        loadedVideoRef.current = null;
      }
      return;
    }
    const target = targetPosition(cur);
    if (loadedVideoRef.current !== cur.videoId) {
      loadedVideoRef.current = cur.videoId;
      try {
        if (cur.status === "playing") {
          player.loadVideoById({ videoId: cur.videoId, startSeconds: target });
        } else {
          player.cueVideoById({ videoId: cur.videoId, startSeconds: target });
        }
      } catch {
        // ignore — retry on next state change
      }
      return;
    }
    try {
      const state = player.getPlayerState();
      if (cur.status === "playing") {
        if (Math.abs(player.getCurrentTime() - target) > 3) {
          player.seekTo(target, true);
        }
        if (state !== YT.PlayerState.PLAYING) player.playVideo();
      } else {
        if (state === YT.PlayerState.PLAYING) player.pauseVideo();
        if (Math.abs(player.getCurrentTime() - cur.position) > 1.5) {
          player.seekTo(cur.position, true);
        }
      }
    } catch {
      // ignore transient player errors
    }
  }

  // Follow shared state changes (play / pause / seek / new track).
  useEffect(() => {
    syncFromSharedState();
  }, [current.videoId, current.status, current.position, updatedAtMs]);

  // Drift correction while playing (clocks and buffering diverge over time).
  useEffect(() => {
    if (current.status !== "playing" || !current.videoId) return;
    const id = setInterval(syncFromSharedState, 3000);
    return () => clearInterval(id);
  }, [current.status, current.videoId]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
    >
      <div ref={containerRef} />
    </div>
  );
});

export default YouTubePlayer;
