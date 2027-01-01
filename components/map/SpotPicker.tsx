'use client';

import { useEffect, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import type { LatLng } from '@/lib/types';
import 'leaflet/dist/leaflet.css';

/** Kochi, for a map with nothing else to start from. */
export const KOCHI_CENTRE: LatLng = { lat: 9.9816, lng: 76.2999 };

/** Map pictures; another provider can be set with NEXT_PUBLIC_MAP_TILES (needs {z}/{x}/{y}). */
const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_CREDIT =
  process.env.NEXT_PUBLIC_MAP_TILES_CREDIT ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

interface SpotPickerProps {
  /** The chosen spot; undefined until one is picked. */
  value?: LatLng;
  /** Where the map opens when nothing is picked yet. */
  start?: LatLng;
  onChange: (spot: LatLng) => void;
  /** Text on the locate button. */
  locateLabel?: string;
  /** Shown under the map. */
  hint?: string;
  /** Accessible name of the map. */
  label: string;
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * A small map with one draggable pin. Tapping the map moves the pin there; "Use my location" asks
 * the phone for its spot. Leaflet loads only in the browser, when the picker is shown.
 */
export function SpotPicker({ value, start, onChange, locateLabel = 'Use my location', hint, label }: SpotPickerProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Make the map once.
  useEffect(() => {
    let cancelled = false;
    let map: import('leaflet').Map | null = null;
    void import('leaflet').then((L) => {
      if (cancelled || !boxRef.current) return;
      const centre = value ?? start ?? KOCHI_CENTRE;
      map = L.map(boxRef.current, { zoomControl: true, attributionControl: true }).setView(
        [centre.lat, centre.lng],
        value ? 16 : 13,
      );
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_CREDIT }).addTo(map);
      const icon = L.divIcon({
        className: 'spot-pin',
        html: '<span class="spot-pin__head"></span><span class="spot-pin__tip"></span>',
        iconSize: [28, 36],
        iconAnchor: [14, 34],
      });
      const marker = L.marker([centre.lat, centre.lng], { draggable: true, icon, keyboard: true, title: label });
      const pick = (lat: number, lng: number) => {
        marker.setLatLng([lat, lng]);
        if (!map?.hasLayer(marker)) marker.addTo(map!);
        onChangeRef.current({ lat: round6(lat), lng: round6(lng) });
      };
      marker.on('dragend', () => {
        const at = marker.getLatLng();
        pick(at.lat, at.lng);
      });
      map.on('click', (e: import('leaflet').LeafletMouseEvent) => pick(e.latlng.lat, e.latlng.lng));
      if (value) marker.addTo(map);
      mapRef.current = map;
      markerRef.current = marker;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is made once; later value changes move the pin below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow a value set from outside (the locate button, a saved spot).
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!ready || !map || !marker || !value) return;
    const at = marker.getLatLng();
    if (Math.abs(at.lat - value.lat) > 1e-7 || Math.abs(at.lng - value.lng) > 1e-7 || !map.hasLayer(marker)) {
      marker.setLatLng([value.lat, value.lng]);
      if (!map.hasLayer(marker)) marker.addTo(map);
      map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16));
    }
  }, [ready, value]);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setLocateError('This phone did not share its location. Drag the pin or tap the map instead.');
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChangeRef.current({ lat: round6(pos.coords.latitude), lng: round6(pos.coords.longitude) });
      },
      () => {
        setLocating(false);
        setLocateError('Could not get your location. Drag the pin or tap the map instead.');
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  return (
    <div className="space-y-1.5">
      <div
        ref={boxRef}
        role="application"
        aria-label={label}
        data-testid="spot-picker"
        data-lenis-prevent
        className="spot-picker h-52 w-full overflow-hidden rounded-[var(--radius-tile)] border border-ink/20 bg-butter/40"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-cream px-3 py-1.5 text-xs font-medium text-ink hover:bg-butter disabled:opacity-60"
        >
          <LocateFixed className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          {locating ? 'Finding you…' : locateLabel}
        </button>
        {hint && <span className="text-[11px] text-ink/70">{hint}</span>}
      </div>
      {locateError && <p className="text-[11px] font-medium text-accent">{locateError}</p>}
    </div>
  );
}
