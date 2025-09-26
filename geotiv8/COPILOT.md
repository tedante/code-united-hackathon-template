Project: Geotiv8 — AI vs You
Goal: One-page Next.js app where user pastes an image URL → AI guesses location → user clicks the map to place their own pin → show distance + score. Supports challenge links ?img=&lat=&lng= and works with mock fallback if no AI key.

Tech & constraints

Next.js 15 (App Router, /src), TypeScript.

TailwindCSS (dark mode class), our theme tokens below.

Map: react-leaflet + leaflet.

AI: API route /api/ai/geo that calls Gemini 1.5 Flash if GEMINI_API_KEY exists; else returns mock guesses (keyword-based).

No DB/auth. Keep everything client-side except the AI route.

Target: mobile-friendly, 60fps interactions, no blocking network work on initial load.

Must-have features

AI Guess: POST /api/ai/geo with { imageUrl } ⇒ { label, lat, lng, confidence, rationale }.

User Guess: click map to place a second marker.

Scoring: Haversine distance; score 0..5000 (closer = higher); “Hot/Cold” text.

Challenge Mode: read ?img=&lat=&lng= from URL; optional inputs to set answer and auto-generate a sharable link.

Mock Fallback: deterministic keyword mock (paris/eiffel, bali, shibuya/tokyo, else singapore).

DX: strict types, small components, clear comments, zero console warnings.

Repo layout

src/
app/
api/ai/geo/route.ts
leaflet.css
globals.css
page.tsx
components/
GeoMap.tsx
public/
marker-icon.png
marker-icon-2x.png
marker-shadow.png

Tasks

Generate all files above using the theme spec below.

Ensure GeoMap supports props: lat,lng,label,confidence, enableUserGuess, userGuess, onUserGuess.

Implement Haversine + scoring utils in page.tsx.

Implement AI handler with JSON extraction (supports fenced JSON blocks).

Add example image buttons (Bali/Shibuya/Eiffel).

Add ESLint-safe imports for dynamic react-leaflet components and fix marker icon URLs via public/ assets.

Env

.env.local: GEMINI_API_KEY=... (optional)

Install

npx create-next-app@latest geolitez --typescript --eslint --tailwind --app --src-dir
cd geolitez
npm i react-leaflet leaflet

Acceptance criteria

Paste an Unsplash image URL → click AI Guess → see AI marker + confidence.

Click map → see user marker + distance/score vs AI; if ?lat&lng present, also score vs answer.

Works without GEMINI_API_KEY (mock).

Lighthouse mobile perf ≥ 85, zero runtime errors.

Theme (give this to Copilot too)

Brand: GeoLite AI
Vibe: NewsFlashAI style — clean, modern, indigo/blue accents, great in dark mode.

Palette (Tailwind)

Primary: indigo-600 (hover indigo-700)

Text: slate-900 / slate-100 (dark)

Surface: light white → gradient from-indigo-50 to-white; dark from-slate-900 to-slate-950

Border: slate-200 light / slate-700 dark

Muted text: slate-500–600

Layout & components

Cards: rounded-2xl shadow p-5 bg-white dark:bg-slate-900

Buttons: rounded-xl px-5 py-3 bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50

Inputs: rounded-xl border px-4 py-3 bg-white dark:bg-slate-800 dark:border-slate-700

Headline: text-3xl font-bold tracking-tight

Map box: height h-[380px], rounded-xl, Leaflet CSS in app/leaflet.css

Page bg: min-h-screen bg-gradient-to-b from-indigo-50 to-white dark:from-slate-900 dark:to-slate-950

Tailwind config addition (optional but nice)

// tailwind.config.ts
import type { Config } from "tailwindcss";
const config: Config = {
darkMode: "class",
content: ["./src/**/*.{ts,tsx}"],
theme: {
extend: {
borderRadius: { '2xl': '1rem' },
boxShadow: { 'card': '0 8px 30px rgba(0,0,0,0.06)' },
}
}
};
export default config;

Class patterns Copilot should reuse

Page wrap: max-w-5xl mx-auto p-6

Section title: text-sm font-medium mb-2 opacity-70

Muted note: text-xs text-slate-500

Grid: grid grid-cols-1 md:grid-cols-2 gap-6

Micro-animations (optional)

Add transition-all to buttons/inputs.

On result cards, animate-[fadeIn_300ms_ease] (or simple opacity-0 data-[loaded=true]:opacity-100).

Copilot follow-up prompts (paste one by one)

Create the project files

Generate all files for GeoLite AI per the project spec and theme. Include /api/ai/geo/route.ts, components/GeoMap.tsx, app/page.tsx, app/leaflet.css, and copy Leaflet marker images into public/.

Add Drag & Drop Upload (optional)

Replace image URL input with both URL input and drag-and-drop (base64 upload). If a file is dropped, upload to an anonymous host or use URL.createObjectURL and pass that object URL to the AI route (still supports URL strings). Keep same UI style.

Add Streak & Leaderboard (local)

Track a local “You vs AI” win if your score ≥ AI’s score vs answer. Save to localStorage as {wins, rounds, bestScore} and render a small streak pill in the header.

Hardening

Add input validation, try/catch around AI fetch, and a tiny JSON extractor that accepts fenced code blocks. Ensure no unhandled promise rejections.

Polish for demo

Add a top-right dark mode toggle and remember choice in localStorage. Ensure mobile layout is perfect (buttons full-width on small screens).

One-liner you can tell judges

“Paste any photo, and GeoLite AI races me to guess where it was taken. I drop my pin, the AI drops theirs, and we get instant distance + score with a shareable challenge link.”

If you want, I can also give you a single-file page.tsx version (no components) for speed, or a drag-drop variant ready for Copilot to extend.
