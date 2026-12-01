"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HomeIcon, MusicIcon, PlusIcon } from "./Icons";
import { useAuth } from "./AuthProvider";

interface RecentRoom {
  code: string;
  name: string;
}

export function getRecentRooms(): RecentRoom[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("stream-recent-rooms") ?? "[]");
  } catch {
    return [];
  }
}

export function saveRecentRoom(code: string, name: string) {
  const list = getRecentRooms().filter((r) => r.code !== code);
  list.unshift({ code, name });
  localStorage.setItem(
    "stream-recent-rooms",
    JSON.stringify(list.slice(0, 8))
  );
}

function Sidebar() {
  const { isRegistered, displayName, logout } = useAuth();
  const [recent, setRecent] = useState<RecentRoom[]>([]);
  useEffect(() => {
    queueMicrotask(() => setRecent(getRecentRooms()));
  }, []);

  return (
    <aside className="hidden w-[272px] shrink-0 flex-col gap-2 bg-black p-2 pr-0 md:flex">
      <div className="flex flex-col gap-2 rounded-lg bg-[#121212] p-4">
        <Link href="/" className="mb-3 flex items-center gap-3 px-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black">
            <MusicIcon className="h-5 w-5" />
          </span>
          <span className="text-xl font-extrabold tracking-[-0.04em] text-white">
            Stream
          </span>
        </Link>

        <nav className="flex flex-col gap-1 text-sm font-bold">
          <Link href={isRegistered ? "/dashboard" : "/"} className="sidebar-link">
            <HomeIcon className="h-5 w-5" />
            Home
          </Link>
          <Link href={isRegistered ? "/dashboard#create" : "/register"} className="sidebar-link">
            <PlusIcon className="h-5 w-5" />
            Create a room
          </Link>
        </nav>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-[#121212] p-3">
        <div className="flex items-center gap-3 px-2 py-2 text-sm font-bold text-zinc-300">
          <span className="flex h-8 w-8 items-center justify-center rounded bg-[#282828]">
            <MusicIcon className="h-4 w-4" />
          </span>
          Your rooms
        </div>
        <div className="mt-2 min-h-0 overflow-y-auto">
          {recent.length > 0 ? (
            <div className="flex flex-col gap-1">
            {recent.map((r) => (
              <Link
                key={r.code}
                href={`/room/${r.code}`}
                className="group flex items-center gap-3 rounded-md p-2 transition hover:bg-[#242424]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#1ed760] to-[#064b27] text-black shadow-lg">
                  <MusicIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-white">{r.name}</span>
                  <span className="block text-xs text-zinc-400">Room · {r.code}</span>
                </span>
              </Link>
            ))}
            </div>
          ) : (
            <div className="rounded-lg bg-[#242424] p-4">
              <p className="text-sm font-bold">Create your first room</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">Invite friends and keep every speaker in sync.</p>
            </div>
          )}
        </div>
        <div className="mt-auto border-t border-white/10 pt-3">
          {isRegistered ? (
            <div className="flex items-center gap-3 px-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1ed760] text-sm font-black text-black">{displayName.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{displayName}</span>
              <button type="button" onClick={() => logout()} className="text-xs font-semibold text-zinc-400 hover:text-white">Log out</button>
            </div>
          ) : (
            <Link href="/register" className="spotify-button spotify-button-secondary w-full text-xs">Create account</Link>
          )}
        </div>
      </div>
    </aside>
  );
}

interface ShellProps {
  children: ReactNode;
  playerBar?: ReactNode;
}

/** Spotify-style shell: dark sidebar, scrolling content, bottom player bar. */
export default function AppShell({ children, playerBar }: ShellProps) {
  const { isRegistered } = useAuth();
  return (
    <div className="flex h-dvh overflow-hidden bg-black text-white">
      <Sidebar />
      <main
        className={`app-main min-w-0 flex-1 overflow-y-auto ${
          playerBar ? "pb-28" : ""
        }`}
      >
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#101010]/85 px-4 backdrop-blur-md md:hidden">
          <Link href={isRegistered ? "/dashboard" : "/"} className="flex items-center gap-2 font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black"><MusicIcon className="h-4 w-4" /></span>
            Stream
          </Link>
          <Link href={isRegistered ? "/dashboard#create" : "/register"} className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black">{isRegistered ? "New room" : "Sign up"}</Link>
        </div>
        {children}
      </main>
      {playerBar}
    </div>
  );
}
