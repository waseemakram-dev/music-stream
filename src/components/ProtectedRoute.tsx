"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { MusicIcon } from "./Icons";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { loading, isRegistered } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isRegistered) router.replace("/login?next=/dashboard");
  }, [isRegistered, loading, router]);

  if (loading || !isRegistered) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-black text-white">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-[#1ed760] text-black">
            <MusicIcon className="h-7 w-7" />
          </span>
          <p className="mt-4 text-sm font-semibold text-zinc-400">Opening your dashboard…</p>
        </div>
      </main>
    );
  }

  return children;
}
