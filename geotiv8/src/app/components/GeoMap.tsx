"use client";
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  Popup,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "@/app/leaflet.css";

type Props = {
  lat: number;
  lng: number;
  label: string;
  confidence: number;
  rationale?: string;
  showAiGuess?: boolean;
  enableUserGuess?: boolean;
  userGuess?: { lat: number; lng: number } | null;
  onUserGuess?: (lat: number, lng: number) => void;
  mapHeight?: string; // e.g., '380px', '70vh'
  mapHeightMobile?: string; // e.g., '300px', '60vh'
};

function ClickCatcher({
  onPick,
}: {
  onPick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function GeoMap({
  lat,
  lng,
  label,
  confidence,
  rationale,
  showAiGuess,
  enableUserGuess,
  userGuess,
  onUserGuess,
  mapHeight = "380px",
  mapHeightMobile,
}: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [isSmall, setIsSmall] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsSmall("matches" in e ? e.matches : (e as MediaQueryList).matches);
    };
    handler(mq);
    mq.addEventListener?.(
      "change",
      handler as (e: MediaQueryListEvent) => void
    );
    return () =>
      mq.removeEventListener?.(
        "change",
        handler as (e: MediaQueryListEvent) => void
      );
  }, []);
  const radiusMeters = Math.max(500, Math.round((1 - confidence) * 1200000));

  useEffect(() => {
    (async () => {
      const L = await import("leaflet");
      const defaultProto = L.Icon.Default.prototype as unknown as {
        _getIconUrl?: unknown;
      };
      delete defaultProto._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "/marker-icon-2x.png",
        iconUrl: "/marker-icon.png",
        shadowUrl: "/marker-shadow.png",
      });
    })();
  }, []);

  // Avoid rendering Leaflet until after mount to prevent DOM access errors
  if (!mounted) {
    return (
      <div className="h-[380px] rounded-xl grid place-items-center text-slate-500">
        Loading map…
      </div>
    );
  }

  // Default to a world view; only focus the AI guess after user chooses a location
  const defaultCenter: [number, number] = [20, 0];
  const defaultZoom = 2;
  const mapCenter: [number, number] = showAiGuess ? [lat, lng] : defaultCenter;
  const mapZoom = showAiGuess ? 5 : defaultZoom;

  function SizeInvalidator({ deps }: { deps: unknown[] }) {
    const map = useMap();
    useEffect(() => {
      const id = setTimeout(() => map.invalidateSize(), 0);
      return () => clearTimeout(id);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return null;
  }

  const resolvedHeight =
    isSmall && mapHeightMobile ? mapHeightMobile : mapHeight;

  return (
    <MapContainer
      center={mapCenter}
      zoom={mapZoom}
      scrollWheelZoom
      style={{ height: resolvedHeight, width: "100%", borderRadius: "1rem" }}
    >
      <SizeInvalidator deps={[resolvedHeight, showAiGuess]} />
      <TileLayer
        attribution="&copy; OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {showAiGuess && (
        <>
          <Marker position={[lat, lng]}>
            <Popup>
              <b>{label}</b>
              <br />
              AI confidence: {(confidence * 100).toFixed(0)}%
              {rationale && (
                <>
                  <br />
                  <span className="text-xs opacity-80">{rationale}</span>
                </>
              )}
            </Popup>
          </Marker>
          <Circle center={[lat, lng]} radius={radiusMeters} />
        </>
      )}
      {userGuess && (
        <Marker position={[userGuess.lat, userGuess.lng]}>
          <Popup>
            <b>Your guess</b>
          </Popup>
        </Marker>
      )}
      {enableUserGuess && <ClickCatcher onPick={onUserGuess} />}
    </MapContainer>
  );
}
