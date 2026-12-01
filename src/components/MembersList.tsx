"use client";

import { setMemberRole, removeMember, type Member, type Role } from "@/lib/rooms";

interface Props {
  code: string;
  members: Record<string, Member>;
  hostId: string;
  myUid: string;
  isHost: boolean;
}

const ROLE_LABEL: Record<Role, string> = {
  host: "Host",
  dj: "DJ",
  listener: "Listener",
};

function isOnline(m: Member): boolean {
  if (!m.lastSeen) return false;
  return Date.now() - m.lastSeen.toMillis() < 90_000;
}

/** Member list. The host can promote/demote anyone or remove them. */
export default function MembersList({
  code,
  members,
  hostId,
  myUid,
  isHost,
}: Props) {
  const entries = Object.entries(members).sort(([, a], [, b]) => {
    const rank = (r: Role) => (r === "host" ? 0 : r === "dj" ? 1 : 2);
    return rank(a.role) - rank(b.role);
  });

  return (
    <ul className="flex flex-col gap-1">
      {entries.map(([uid, m]) => {
        const online = isOnline(m);
        return (
          <li
            key={uid}
            className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-white/[0.07]"
          >
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 text-sm font-bold text-white">
              {m.name.charAt(0).toUpperCase()}
              <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#181818] ${online ? "bg-[#1ed760]" : "bg-zinc-600"}`} title={online ? "Online" : "Away"} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {m.name}
                {uid === myUid ? " (you)" : ""}
              </p>
              <p className="text-xs text-zinc-400">
                {ROLE_LABEL[m.role]}
                {uid === hostId ? " · room creator" : ""}
              </p>
            </div>
            {isHost && uid !== myUid && (
              <div className="flex shrink-0 items-center gap-1">
                {m.role !== "dj" && (
                  <button
                    type="button"
                    onClick={() => setMemberRole(code, uid, "dj")}
                    title="Make DJ — can play, pause, seek and change songs"
                    className="rounded-full bg-white px-2.5 py-1.5 text-[11px] font-bold text-black hover:scale-105"
                  >
                    Make DJ
                  </button>
                )}
                {m.role === "dj" && (
                  <button
                    type="button"
                    onClick={() => setMemberRole(code, uid, "listener")}
                    title="Back to listener — listen only"
                    className="rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    Listener
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeMember(code, uid)}
                  title="Remove from room"
                  className="rounded-full px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-red-400"
                >
                  ✕
                </button>
              </div>
            )}
          </li>
        );
      })}
      {entries.length === 0 && (
        <li className="py-4 text-center text-sm text-zinc-500">
          No one here yet.
        </li>
      )}
    </ul>
  );
}
