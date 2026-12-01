"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";
import { MusicIcon } from "./Icons";

function authMessage(code?: string) {
  switch (code) {
    case "auth/email-already-in-use": return "An account already exists with this email. Try signing in.";
    case "auth/invalid-credential": return "Email or password is incorrect.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/weak-password": return "Use a stronger password with at least 6 characters.";
    case "auth/too-many-requests": return "Too many attempts. Wait a moment and try again.";
    default: return "Something went wrong. Please try again.";
  }
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { user, loading, isRegistered, setDisplayName } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  useEffect(() => {
    if (!loading && isRegistered) router.replace("/dashboard");
  }, [isRegistered, loading, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || isRegistered) return;
    setBusy(true);
    setError("");
    try {
      if (register) {
        const credential = EmailAuthProvider.credential(email.trim(), password);
        const result = user?.isAnonymous
          ? await linkWithCredential(user, credential)
          : await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = name.trim().slice(0, 24);
        if (cleanName) {
          await updateProfile(result.user, { displayName: cleanName });
          setDisplayName(cleanName);
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      router.replace("/dashboard");
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String(err.code) : undefined;
      setError(authMessage(code));
      setBusy(false);
    }
  };

  if (loading || isRegistered) {
    return <div className="min-h-dvh bg-black" />;
  }

  return (
    <main className="grid min-h-dvh bg-black text-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-[#153d27] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(30,215,96,.48),transparent_32%),linear-gradient(150deg,transparent_20%,rgba(0,0,0,.78))]" />
        <Link href="/" className="relative flex items-center gap-3 text-xl font-black tracking-tight">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"><MusicIcon className="h-5 w-5" /></span>Stream
        </Link>
        <div className="relative max-w-xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[#1ed760]">Music feels better together</p>
          <h1 className="mt-4 text-6xl font-black leading-[.95] tracking-[-0.06em]">One room.<br />Every speaker.<br />Perfectly in sync.</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">Save favorites, revisit listening history, and create rooms your friends can join from anywhere.</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 flex items-center gap-2 text-lg font-black lg:hidden"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"><MusicIcon className="h-4 w-4" /></span>Stream</Link>
          <p className="text-sm font-bold text-[#1ed760]">{register ? "Create your account" : "Welcome back"}</p>
          <h2 className="mt-2 text-4xl font-black tracking-[-0.045em]">{register ? "Start your library" : "Sign in to Stream"}</h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">{register ? "Create rooms, save songs and keep your listening history." : "Pick up where you left off and get back to your rooms."}</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {register && <label className="block"><span className="mb-2 block text-sm font-bold">Display name</span><input className="spotify-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required placeholder="What should friends call you?" /></label>}
            <label className="block"><span className="mb-2 block text-sm font-bold">Email address</span><input className="spotify-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
            <label className="block"><span className="mb-2 block text-sm font-bold">Password</span><input className="spotify-input" type="password" autoComplete={register ? "new-password" : "current-password"} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="At least 6 characters" /></label>
            {error && <p role="alert" className="rounded-md border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button className="spotify-button spotify-button-primary w-full" disabled={busy}>{busy ? (register ? "Creating account…" : "Signing in…") : (register ? "Create account" : "Sign in")}</button>
          </form>

          <p className="mt-8 border-t border-white/10 pt-6 text-center text-sm text-zinc-400">
            {register ? "Already have an account?" : "New to Stream?"}{" "}
            <Link href={register ? "/login" : "/register"} className="font-bold text-white underline decoration-zinc-600 underline-offset-4 hover:decoration-white">{register ? "Sign in" : "Create an account"}</Link>
          </p>
          <p className="mt-5 text-center text-xs leading-relaxed text-zinc-500">Invited to a room? Open the invite link directly—guests can listen without creating an account.</p>
        </div>
      </section>
    </main>
  );
}
