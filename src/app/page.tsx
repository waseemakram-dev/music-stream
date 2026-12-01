"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { HeadphonesIcon, MusicIcon, UsersIcon } from "@/components/Icons";

export default function HomePage() {
  const { isRegistered, loading } = useAuth();

  return (
    <main className="min-h-dvh overflow-hidden bg-black text-white">
      <nav className="absolute inset-x-0 top-0 z-20 flex h-20 items-center justify-between border-b border-white/10 px-5 sm:px-10">
        <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-tight"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"><MusicIcon className="h-5 w-5" /></span>Stream</Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {!loading && isRegistered ? (
            <Link href="/dashboard" className="spotify-button spotify-button-secondary">Open dashboard</Link>
          ) : (
            <><Link href="/login" className="hidden px-4 py-2 text-sm font-bold text-zinc-300 hover:text-white sm:block">Log in</Link><Link href="/register" className="spotify-button spotify-button-secondary">Sign up</Link></>
          )}
        </div>
      </nav>

      <section className="relative flex min-h-[88dvh] w-full items-end px-5 pb-14 pt-32 sm:px-10 sm:pb-20 lg:px-16">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_25%,rgba(30,215,96,.55),transparent_24%),radial-gradient(circle_at_90%_70%,rgba(80,56,160,.48),transparent_28%),linear-gradient(120deg,#0b2416_0%,#0d0d0d_55%,#000_100%)]" />
        <div className="absolute right-[8%] top-[18%] hidden aspect-square w-[32vw] max-w-[470px] rotate-6 items-center justify-center rounded-[12%] bg-gradient-to-br from-[#1ed760] via-[#14a64c] to-[#063a1c] shadow-[0_40px_100px_rgba(0,0,0,.65)] lg:flex">
          <MusicIcon className="h-40 w-40 text-black/75" />
          <div className="absolute -bottom-8 -left-12 flex w-64 items-center gap-3 rounded-lg bg-[#181818]/95 p-3 shadow-2xl backdrop-blur"><span className="flex h-11 w-11 items-center justify-center rounded bg-[#5038a0]"><HeadphonesIcon className="h-5 w-5" /></span><span><span className="block text-sm font-bold">Everyone is in sync</span><span className="text-xs text-zinc-400">Live listening room</span></span></div>
        </div>
        <div className="relative max-w-4xl">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-[#1ed760]">Listen together, live</p>
          <h1 className="mt-5 text-5xl font-black leading-[.9] tracking-[-0.065em] sm:text-7xl lg:text-[7.5rem]">Your music.<br />Their speakers.<br />One moment.</h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-xl">Create a room, invite your friends and control one shared queue. Every play, pause and seek lands at the same time.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href={isRegistered ? "/dashboard" : "/register"} className="spotify-button spotify-button-primary px-7">{isRegistered ? "Go to dashboard" : "Create free account"}</Link><Link href="/login" className="spotify-button border border-white/40 bg-black/20 px-7 text-white hover:border-white">Log in</Link></div>
        </div>
      </section>

      <section className="grid w-full border-y border-white/10 bg-[#121212] md:grid-cols-3">
        {[
          { icon: UsersIcon, title: "Room-first listening", text: "Invite anyone with a link. Guests can listen instantly without an account." },
          { icon: HeadphonesIcon, title: "Actually synchronized", text: "Playback, seeking and track changes stay aligned across every listener." },
          { icon: MusicIcon, title: "A library that remembers", text: "Account holders can save favorites and revisit recently played songs." },
        ].map(({ icon: Icon, title, text }, index) => <article key={title} className={`p-8 sm:p-10 ${index ? "border-t border-white/10 md:border-l md:border-t-0" : ""}`}><Icon className="h-8 w-8 text-[#1ed760]" /><h2 className="mt-6 text-xl font-extrabold">{title}</h2><p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">{text}</p></article>)}
      </section>

      <section className="w-full bg-[#1ed760] px-5 py-16 text-center text-black sm:px-10 sm:py-24"><h2 className="text-4xl font-black tracking-[-0.05em] sm:text-6xl">Bring everyone into the same song.</h2><p className="mx-auto mt-4 max-w-xl text-base font-medium text-black/70">Create your account, open a room and send one invite link.</p><Link href={isRegistered ? "/dashboard" : "/register"} className="spotify-button mt-8 bg-black px-8 text-white">{isRegistered ? "Open dashboard" : "Get started"}</Link></section>

      <footer className="flex w-full flex-col items-center justify-between gap-4 border-t border-white/10 bg-black px-5 py-8 text-sm text-zinc-500 sm:flex-row sm:px-10">
        <p>© 2026 Stream. Listen together.</p>
        <div className="flex items-center gap-6 font-semibold"><Link href="/privacy" className="hover:text-white">Privacy Policy</Link><Link href="/terms" className="hover:text-white">Terms of Service</Link></div>
      </footer>
    </main>
  );
}
