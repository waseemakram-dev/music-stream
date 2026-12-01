# Stream — Listen Together

A Next.js app where friends listen to the same YouTube song, in sync, in a
room. Audio only — the video stays hidden. The host controls who can touch
the music.

## Features

- **Rooms** — create a room (6-letter code) or join with a code / invite link
- **Synced playback** — play, pause, seek and track changes are shared through
  Firestore, so everyone hears the same moment (drift-corrected every 3s)
- **YouTube, audio only** — paste any YouTube link; title + thumbnail come
  from the public oEmbed endpoint, no API key needed
- **Roles & permissions** — Host (room creator), DJ (can play/pause/seek/
  change songs), Listener (listen only). The host promotes, demotes and
  removes members from the member list
- **Queue** — anyone can add songs; DJs can play a queued song now or remove it
- **YouTube search (optional)** — search by song/artist name and add a
  result to the queue in one tap. Needs `NEXT_PUBLIC_YOUTUBE_API_KEY` in
  `.env.local` (Google Cloud Console → YouTube Data API v3 → Credentials →
  Create credentials → API key). Each search costs 100 quota units; the free
  default quota is 10,000/day. Without the key, search stays off and pasting
  links still works.
- **Spotify-style UI** — dark theme, sidebar, bottom player bar, per-listener
  volume

## Setup

1. **Firebase** — the project is already configured in `.env.local`
   (project `stream-2b352`). In the Firebase console:
   - Firestore Database → create database (production mode)
   - Firestore Database → Rules → paste the contents of `firestore.rules`
     and Publish
   - Authentication → Sign-in method → enable **Anonymous** (already on)
     and **Email/Password** (already on; used later for accounts)
2. **Run**
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:3000
3. **Deploy** — push to GitHub and import in Vercel (free). Add the same
   `NEXT_PUBLIC_FIREBASE_*` values from `.env.local` as environment
   variables in Vercel.

## How sync works

Each room is one Firestore document (`rooms/{CODE}`) with a `current` track
(`videoId`, `status`, `position`, `updatedAt`) plus a `queue` array and a
`members` map. Clients listen with `onSnapshot`. When the shared state says
"playing", each client computes the target position as
`position + (now - updatedAt)` and seeks if it drifted more than 3 seconds.
Only Host/DJ clients write playback state.

## Notes

- Browsers block autoplay with sound, so a new joiner taps **"Tap to join
  the music"** once — after that, sync is automatic.
- Hiding the YouTube video while playing audio is a grey area in YouTube's
  Terms of Service — the player is collapsed to 1×1px, not removed.
- Optional next step: YouTube Data API key for in-app search (paste a song
  name instead of a link).
