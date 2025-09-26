"use client";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
const GeoMap = dynamic(() => import("./components/GeoMap"), { ssr: false });

type Guess = {
  label: string;
  lat: number;
  lng: number;
  confidence: number;
  rationale?: string;
};
const EXAMPLES = [
  {
    name: "Bali Temple",
    url: "https://images.unsplash.com/photo-1537996194471-e657df975ab4",
  },
  {
    name: "Shibuya Crossing",
    url: "https://images.unsplash.com/photo-1508057198894-247b23fe5ade",
  },
  {
    name: "Eiffel Tower",
    url: "https://images.unsplash.com/photo-1549144511-f099e773c147",
  },
];

const R = 6371;
const haversineKm = (
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
) => {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180,
    dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
};
const scoreFromKm = (km: number) =>
  Math.max(0, Math.round(5000 - Math.sqrt(km) * 220));
const hotCold = (km: number) =>
  km < 25
    ? "🔥 Red hot!"
    : km < 100
    ? "🌶️ Spicy close"
    : km < 400
    ? "🙂 Warm"
    : km < 1200
    ? "🧊 Cool"
    : "🥶 Ice cold";

export default function Home() {
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [guess, setGuess] = useState<Guess | null>(null);
  const [err, setErr] = useState("");
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [userGuess, setUserGuess] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [answer, setAnswer] = useState<{ lat: number; lng: number } | null>(
    null
  );

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const img = p.get("img");
    const lat = p.get("lat");
    const lng = p.get("lng");
    if (img) setImageUrl(img);
    if (lat && lng) setAnswer({ lat: parseFloat(lat), lng: parseFloat(lng) });
  }, []);
  // Close modal on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMapModalOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function onGuess() {
    setLoading(true);
    setErr("");
    setGuess(null);
    setUserGuess(null);
    try {
      const res = await fetch("/api/ai/geo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        if (typeof data === "object" && data !== null) {
          const obj = data as Record<string, unknown>;
          // legacy shape: { error: "message" }
          if (typeof obj.error === "string") {
            throw new Error(String(obj.error));
          }
          // new shape: { error: true, reason: "message" }
          if (obj.error === true && typeof obj.reason === "string") {
            throw new Error(String(obj.reason));
          }
        }
        throw new Error("Failed");
      }
      const json = data as Guess;
      setGuess(json);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed";
      setErr(message);
    } finally {
      setLoading(false);
    }
  }
  function pick(url: string) {
    setImageUrl(url);
    setGuess(null);
    setErr("");
    setUserGuess(null);
  }

  const aiVsYou = useMemo(() => {
    if (!guess || !userGuess) return null;
    const km = haversineKm(userGuess, { lat: guess.lat, lng: guess.lng });
    return { km, score: scoreFromKm(km), label: hotCold(km) };
  }, [guess, userGuess]);

  const youVsAnswer = useMemo(() => {
    if (!answer || !userGuess) return null;
    const km = haversineKm(userGuess, answer);
    return { km, score: scoreFromKm(km), label: hotCold(km) };
  }, [answer, userGuess]);

  const aiVsAnswer = useMemo(() => {
    if (!answer || !guess) return null;
    const km = haversineKm({ lat: guess.lat, lng: guess.lng }, answer);
    return { km, score: scoreFromKm(km), label: hotCold(km) };
  }, [answer, guess]);

  const challengeLink = useMemo(() => {
    if (!imageUrl || !answer) return "";
    const u = new URL(location.href);
    u.searchParams.set("img", imageUrl);
    u.searchParams.set("lat", String(answer.lat));
    u.searchParams.set("lng", String(answer.lng));
    return u.toString();
  }, [imageUrl, answer]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight">
          Geotiv8 — AI vs You
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mt-2 text-sm sm:text-base">
          Paste an image URL → AI guesses → you click the map to drop your pin.
          Compare scores.
        </p>

        <div className="mt-6 flex gap-2 max-sm:flex-col">
          <input
            className="flex-1 border rounded-xl px-4 py-3 bg-white dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            placeholder="https://… (image URL)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
          <button
            onClick={onGuess}
            disabled={loading || !imageUrl}
            className="px-5 py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-all"
          >
            {loading ? "Guessing…" : "AI Guess"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.url}
              onClick={() => pick(ex.url)}
              className="px-3 py-2 rounded-lg border hover:bg-indigo-50 dark:hover:bg-slate-800 transition-all"
            >
              Use: {ex.name}
            </button>
          ))}
          <a
            className="underline text-indigo-600 ml-auto"
            href="https://unsplash.com"
            target="_blank"
            rel="noreferrer"
          >
            Find images
          </a>
        </div>

        {imageUrl && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow">
              <div className="text-sm font-medium mb-2 opacity-70">
                Your Image
              </div>
              <Image
                src={imageUrl}
                alt="preview"
                className="w-full h-60 sm:h-72 md:h-80 object-cover rounded-xl"
                width={400}
                height={320}
                unoptimized
              />
              <div className="mt-3">
                <div className="text-xs opacity-70 mb-1">
                  Optional: set a true answer (lat,lng) to create a shareable
                  challenge.
                </div>
                <div className="flex gap-2">
                  <input
                    className="w-1/2 border rounded-lg px-3 py-2"
                    placeholder="Lat (e.g., -8.4095)"
                    onChange={(e) =>
                      setAnswer((a) => ({
                        lat: parseFloat(e.target.value || "0"),
                        lng: a?.lng ?? 0,
                      }))
                    }
                  />
                  <input
                    className="w-1/2 border rounded-lg px-3 py-2"
                    placeholder="Lng (e.g., 115.1889)"
                    onChange={(e) =>
                      setAnswer((a) => ({
                        lat: a?.lat ?? 0,
                        lng: parseFloat(e.target.value || "0"),
                      }))
                    }
                  />
                </div>
                {challengeLink && (
                  <div className="mt-2 text-xs">
                    Share challenge:{" "}
                    <a
                      className="text-indigo-600 underline break-all"
                      href={challengeLink}
                      target="_blank"
                    >
                      Open link
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-medium opacity-70">
                  Map — click to place <b>Your</b> pin
                </div>
                <button
                  type="button"
                  onClick={() => setMapModalOpen(true)}
                  className="text-xs px-3 py-1 rounded-lg border hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                >
                  Open full map
                </button>
              </div>
              {!mapModalOpen && (
                <>
                  {guess ? (
                    <GeoMap
                      lat={guess.lat}
                      lng={guess.lng}
                      label={guess.label}
                      confidence={guess.confidence}
                      rationale={guess.rationale}
                      showAiGuess={!!userGuess}
                      enableUserGuess
                      userGuess={userGuess}
                      onUserGuess={(lat, lng) => setUserGuess({ lat, lng })}
                      mapHeight={"380px"}
                      mapHeightMobile={"300px"}
                    />
                  ) : (
                    <div
                      style={{ height: "300px" }}
                      className="rounded-xl grid place-items-center text-slate-500"
                    >
                      Run AI Guess first
                    </div>
                  )}
                </>
              )}
            </div>
            {mapModalOpen && (
              <div
                className="fixed inset-0 z-50"
                role="dialog"
                aria-modal="true"
              >
                <div
                  className="absolute inset-0 bg-black/50"
                  onClick={() => setMapModalOpen(false)}
                />
                <div className="absolute inset-0 p-2 sm:p-4 md:p-6">
                  <div className="mx-auto max-w-6xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl h-full flex flex-col">
                    <div className="flex items-center justify-between p-2 sm:p-3 border-b dark:border-slate-700">
                      <div className="text-sm font-medium opacity-70">
                        Full Map — click to place Your pin
                      </div>
                      <button
                        type="button"
                        onClick={() => setMapModalOpen(false)}
                        className="text-xs px-3 py-1 rounded-lg border hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                        aria-label="Close full map"
                      >
                        Close
                      </button>
                    </div>
                    <div
                      className="flex-1 p-1 sm:p-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <GeoMap
                        lat={guess?.lat ?? 0}
                        lng={guess?.lng ?? 0}
                        label={guess?.label ?? ""}
                        confidence={guess?.confidence ?? 0.9}
                        rationale={guess?.rationale}
                        showAiGuess={!!userGuess}
                        enableUserGuess
                        userGuess={userGuess}
                        onUserGuess={(lat, lng) => setUserGuess({ lat, lng })}
                        mapHeight={"80vh"}
                        mapHeightMobile={"70vh"}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {err && <p className="text-red-600 mt-4">{err}</p>}
        {guess && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {userGuess && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow">
                <h2 className="text-lg font-semibold">AI Guess</h2>
                <p className="text-slate-600 dark:text-slate-300">
                  {guess.label}
                </p>
                <p className="text-sm opacity-75">
                  Conf: {(guess.confidence * 100).toFixed(0)}%
                </p>
                {guess.rationale && (
                  <p className="mt-1 text-xs opacity-70 leading-snug">
                    Reason: {guess.rationale}
                  </p>
                )}
              </div>
            )}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow">
              <h2 className="text-lg font-semibold">You vs AI</h2>
              {userGuess && aiVsYou ? (
                <>
                  <p>
                    Distance: <b>{aiVsYou.km.toFixed(0)} km</b> —{" "}
                    {aiVsYou.label}
                  </p>
                  <p>
                    Score: <b>{aiVsYou.score}</b> / 5000
                  </p>
                </>
              ) : (
                <p className="opacity-70">Click the map to place your pin.</p>
              )}
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow">
              <h2 className="text-lg font-semibold">Challenge Mode</h2>
              {answer ? (
                <>
                  {userGuess && youVsAnswer ? (
                    <>
                      <p>
                        Your distance to answer:{" "}
                        <b>{youVsAnswer.km.toFixed(0)} km</b> —{" "}
                        {youVsAnswer.label}
                      </p>
                      <p>
                        Your score: <b>{youVsAnswer.score}</b> / 5000
                      </p>
                    </>
                  ) : (
                    <p className="opacity-70">
                      Set answer (lat,lng), then click map to guess.
                    </p>
                  )}
                  {aiVsAnswer && (
                    <p className="mt-2 text-sm opacity-80">
                      AI distance to answer:{" "}
                      <b>{aiVsAnswer.km.toFixed(0)} km</b> — AI score{" "}
                      <b>{aiVsAnswer.score}</b>
                    </p>
                  )}
                </>
              ) : (
                <p className="opacity-70">
                  Provide answer coords to enable scoring vs truth.
                </p>
              )}
            </div>
          </div>
        )}

        <footer className="mt-10 text-xs text-slate-500">
          Hackathon Project by Fathirachmann
        </footer>
      </div>
    </main>
  );
}
