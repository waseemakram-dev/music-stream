import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 py-8 first:border-t-0 first:pt-0">
      <h2 className="text-xl font-extrabold tracking-tight text-white">{title}</h2>
      <div className="mt-3 space-y-4 text-base leading-7 text-zinc-300">{children}</div>
    </section>
  );
}

export default function LegalPage({
  label,
  title,
  intro,
  children,
}: {
  label: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-black text-white">
      <nav className="flex h-20 items-center justify-between border-b border-white/10 px-5 sm:px-10">
        <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-tight">
          <Image src="/stream-logo.png" alt="Stream" width={40} height={40} className="rounded-full" />
          Stream
        </Link>
        <div className="flex items-center gap-4 text-sm font-bold text-zinc-400">
          <Link href="/privacy" className="transition hover:text-white">Privacy</Link>
          <Link href="/terms" className="transition hover:text-white">Terms</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <header className="mb-10">
          <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-[#1ed760]">{label}</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.045em] sm:text-6xl">{title}</h1>
          <p className="mt-5 text-lg leading-8 text-zinc-300">{intro}</p>
          <p className="mt-4 text-sm text-zinc-500">Last updated: December 1, 2026</p>
        </header>

        <article>{children}</article>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-8 text-sm text-zinc-500">
          <p>© 2026 Stream</p>
          <Link href="/" className="font-bold text-white hover:underline">Return to Stream</Link>
        </footer>
      </div>
    </main>
  );
}
